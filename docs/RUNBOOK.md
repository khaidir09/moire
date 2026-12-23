# Rekonsiliasi notifikasi prospek

Gunakan dashboard Supabase dan Resend milik agensi dengan MFA dan akses terbatas. Pisahkan staging dari produksi. Gunakan inbox uji untuk staging. D04 dan D06 masih terbuka. Belum ada alamat operator, jadwal pemeriksaan, jalur eskalasi resmi atau SLA yang disetujui.

## Temukan prospek yang perlu diperiksa

Periksa antrean pada awal giliran dan saat Worker mencatat kategori di bawah. Periksa juga prospek baru langsung melalui dashboard meskipun tidak ada email. Permintaan bisa terputus setelah commit sebelum Worker sempat mencatat peringatan. Jangan meminta pengunjung mengisi formulir lagi.

Jalankan kueri baca ini di SQL Editor proyek yang benar dengan akun berwenang. Hasil hanya untuk operator. Jangan salin hasil ke kanal publik.

```sql
select id, created_at, notification_status, notification_attempts,
       notification_started_at
from public.leads
where notification_status = 'failed'
   or (notification_status = 'pending'
       and coalesce(notification_started_at, created_at)
           <= now() - interval '2 minutes')
order by created_at, id;
```

| Kategori Worker        | Langkah pemeriksaan                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| notification_claim     | Baca ulang baris. Klaim dapat ditolak, sudah diambil atau belum terkonfirmasi.                    |
| notification_failed    | Periksa penolakan Resend, domain, tujuan, izin dan kuota. Perbaiki penyebab sebelum mencoba lagi. |
| notification_uncertain | Timeout, hasil ambigu atau gangguan penyedia. Periksa riwayat dahulu.                             |
| notification_update    | Periksa kesehatan RPC dan hasil Resend. Pembaruan status mungkin sudah tersimpan.                 |

Worker hanya mencatat requestId dan kategori. Cocokkan waktu kejadian dengan antrean, lalu cari UUID internal di subjek email pada riwayat Resend. requestId dan submissionId berbeda dari id prospek. Aktifkan peringatan untuk empat kategori saat menyiapkan staging. Belum ada integrasi pengiriman peringatan otomatis.

## Putuskan tindakan untuk satu baris

1. Jika sent, jangan kirim lagi. Status ini berarti API menerima pesan. Periksa bounce, suppression dan penerimaan inbox secara terpisah. Lanjutkan kualifikasi manual meski email bermasalah.
2. Jika Resend sudah menerima pesan dan baris masih pending, cocokkan proyek, tujuan, UUID, waktu dan nomor percobaan. Gunakan fungsi berikut hanya setelah ada bukti penerimaan. Ganti UUID dan nomor contoh dengan hasil kueri. Hasil false berarti keadaan berubah atau tidak cocok. Baca ulang, jangan paksa UPDATE.
3. Jika ada perbedaan bukti, riwayat tidak tersedia atau hasil belum pasti, hentikan retry dan eskalasikan ke Engineering Lead melalui kanal privat. Jangan melampirkan kontak, payload, token atau rahasia.
4. Jika pasti belum terkirim dan proses sebelumnya sudah berhenti, gunakan perintah di bagian berikut. Untuk pending tunggu setidaknya dua menit. Nomor 0 menunjukkan belum ada klaim tercatat.

```sql
select public.finish_lead_notification(
  '550e8400-e29b-41d4-a716-446655440000'::uuid, 1, 'sent'
);
```

## Retry terbatas

Hanya operator teknis yang diizinkan menggunakan kredensial backend pada mesin terkendali. Gunakan pengelola rahasia untuk memasok SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, LEAD_PRIVACY_VERSION, RESEND_API_KEY, LEAD_FROM_EMAIL dan LEAD_NOTIFICATION_EMAIL ke lingkungan proses. Jangan menaruh nilai rahasia di argumen perintah atau membagikan service_role kepada staf penjualan.

Ganti hostname, UUID internal dan jumlah percobaan saat ini. Contoh berikut menggunakan data sintetis. Perintah dengan konfigurasi nyata dapat mengirim email nyata.

```sh
pnpm notify:retry fixture.supabase.co 550e8400-e29b-41d4-a716-446655440000 1 --confirmed-unsent
```

Perintah hanya memproses satu baris. Kode keluar 0 berarti sent tercatat, 1 perlu rekonsiliasi dan 2 menunjukkan konfigurasi atau argumen ditolak. Baca ulang status setelah eksekusi. Catat waktu, operator, lingkungan dan hasil di catatan insiden terbatas. Jangan mengulang dalam loop.

Kunci Resend tetap sama per ID prospek. [Resend menyimpannya selama 24 jam](https://resend.com/docs/dashboard/emails/idempotency-keys). Perubahan pengirim, tujuan atau isi dengan kunci yang sama dapat ditolak. Sesudah 24 jam, retry bisa membuat email kedua. Jangan mengubah kunci atau mengandalkan deduplikasi sebagai bukti bahwa pengiriman aman.

## T08 di staging sebelum aktivasi

Dengan data sintetis, pastikan kredensial pengirim dibatasi, SPF dan DKIM valid, serta tujuan inbox uji telah disetujui. Simulasikan penolakan email setelah insert, pastikan respons 201, satu baris tetap tersimpan, retry formulir menghasilkan 200 tanpa email tambahan, dan antrean menampilkan kegagalan. Pulihkan penyedia dan uji satu retry operator. Periksa status sent, jumlah percobaan dan penerimaan inbox. Uji juga kegagalan pencatatan setelah Resend menerima pesan, lalu pulihkan status tanpa mengirim ulang. Simpan bukti tersanitasi.
