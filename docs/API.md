# POST /api/leads · Batch 3E

[ADR 0003](adr/0003-leads.md). Formulir mengirim POST setelah verifikasi bila kunci publik tersedia saat build. Gunakan data sintetis saja. Origin wajib sama persis dengan origin URL permintaan. Kirim JSON UTF-8 tanpa kompresi, maksimal 8192 byte termasuk seluruh metadata. Respons aplikasi memakai no-store dan UUID baru untuk setiap permintaan.

```json
{
  "submissionId": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Contoh Pengguna",
  "email": "user@example.com",
  "serviceInterest": "website-otomasi",
  "message": "Saya ingin membahas situs bisnis.",
  "privacyAcknowledged": true,
  "turnstileToken": "contoh"
}
```

UUID v4 per pengiriman logis. Nama 2–100, pesan 10–1500, token 1–2048 karakter setelah trim. Persetujuan wajib boolean true. Minimal satu kontak valid. Email ASCII dengan domain bertitik sampai 254 karakter, atau telepon sampai 24 karakter dengan awalan 0 atau 62 untuk Indonesia atau + internasional. Spasi, tanda kurung dan tanda hubung dihapus, hasil 8–15 digit di luar tanda +. Kedua kontak divalidasi jika diisi.

Opsional dan nullable meliputi businessName (150), serviceInterest (strategi, kreatif-sosial, website-otomasi, pertumbuhan-terpadu), sourcePath (/kontak), utmSource, utmMedium dan utmCampaign (masing-masing 100). budgetRange hanya null atau tidak dikirim. Kunci lain ditolak. Versi privasi dan waktu persetujuan akan ditetapkan server.

```json
{
  "ok": false,
  "code": "VALIDATION",
  "requestId": "ee66da6a-58ee-489d-b52a-f0a033766cbc",
  "fieldErrors": { "email": "contact_required" }
}
```

| HTTP | Kode aktif   | Kondisi                                                                          |
| ---- | ------------ | -------------------------------------------------------------------------------- |
| 405  | METHOD       | Selain POST, Allow POST                                                          |
| 403  | ORIGIN       | Origin hilang atau berbeda                                                       |
| 415  | MEDIA_TYPE   | Selain application/json dengan charset UTF-8 opsional, atau ada Content-Encoding |
| 413  | TOO_LARGE    | Batas byte terlampaui                                                            |
| 400  | INVALID_JSON | Gagal membaca UTF-8 atau JSON                                                    |
| 422  | VALIDATION   | Kesalahan bidang atau struktur form                                              |
| 403  | BOT          | Token ditolak, hostname atau action salah                                        |
| 429  | RATE_LIMIT   | Kuota habis, Retry-After dalam detik                                             |
| 409  | CONFLICT     | UUID sama dengan data berbeda                                                    |
| 503  | UNAVAILABLE  | Konfigurasi, alamat tepercaya atau penyedia tidak tersedia                       |

fieldErrors kosong di luar 422. Jangan log isi permintaan, kontak atau token. Perlakukan pesan sebagai teks biasa dan gunakan parameter DB serta escaping saat ditampilkan.

## Verifikasi Worker 3C

[ADR 0005](adr/0005-abuse.md). Rute membaca binding cloudflare:workers. Tanpa konfigurasi lengkap, permintaan yang lolos validasi menerima 503. Konfigurasi lengkap mengaktifkan jalur penyimpanan sehingga hanya boleh disiapkan di staging terbatas setelah persetujuan migrasi. Tanpa kunci publik, formulir hanya memeriksa isian lokal. Notifikasi terhubung di server.

Origin dan URL permintaan harus cocok dengan PUBLIC_SITE_URL (origin HTTPS tanpa path). Worker menggunakan CF-Connecting-IP dari Cloudflare. Setiap payload yang valid memakai kuota sebelum verifikasi, termasuk token ditolak dan pengiriman ulang. Setelah lima percobaan dalam jendela tetap 600 detik UTC, tunggu sesuai Retry-After (1–600 detik). Jika waktu Worker dan database berbeda jendela, ulangi setelah 503 dengan UUID yang sama.

Siteverify menerima secret dan response melalui POST tanpa IP. Batas waktu 3 detik. Hostname harus cocok dan widget harus memakai action `lead_submit`. Token gagal atau sudah digunakan memerlukan token baru. Gunakan token baru untuk setiap retry, termasuk setelah timeout. Simpan TURNSTILE_SECRET_KEY dan LEAD_RATE_SECRET sebagai rahasia Worker berbeda. Gunakan minimal 32 byte acak untuk rahasia HMAC, dikodekan sebagai teks. PUBLIC_TURNSTILE_SITE_KEY hanya untuk widget mendatang.

Adaptor server mengirim POST ke `/rest/v1/rpc/capture_lead` dengan `payload` hasil normalisasi dan `policy_version` dari konfigurasi tepercaya. Gunakan SUPABASE_URL HTTPS pada subdomain supabase.co, SUPABASE_SERVICE_ROLE_KEY berupa JWT service_role lama dan LEAD_PRIVACY_VERSION dari kebijakan yang disetujui. Ketiganya hanya di server. Jangan gunakan kunci sb_secret sebagai Bearer. RPC pembatas memakai endpoint /rest/v1/rpc/consume_lead_attempt dengan bucket_key dan window_id. Batas waktu 4 detik, tanpa redirect. Timeout bisa terjadi sesudah commit. Ulangi dengan UUID yang sama.

RPC mengembalikan created beserta UUID internal, retry atau conflict. Klien tidak memperoleh ID internal. Perubahan versi privasi juga menghasilkan konflik. Kode kesalahan internal BOT (403), RATE_LIMIT (429), CONFLICT (409) dan UNAVAILABLE (503).

Verifikasi batas laju (429 dengan Retry-After bila tersedia) dan Turnstile (403 jika ditolak, 503 bila penyedia gagal) pada setiap percobaan. Gunakan token baru jika kedaluwarsa. Setelah insert tahan lama, balas 201 dengan `{ "ok": true, "requestId": "..." }`. Bila submissionId sudah ada, bandingkan bidang ternormalisasi tanpa token dan waktu server. Balas 200 untuk data identik tanpa mengirim ulang email, 409 untuk konflik. Kegagalan penyimpanan menghasilkan 503. Kegagalan email setelah insert memerlukan rekonsiliasi operator dan tidak membatalkan keberhasilan.

## Notifikasi 3D

Worker memerlukan RESEND_API_KEY, LEAD_FROM_EMAIL dan LEAD_NOTIFICATION_EMAIL. Gunakan alamat tunggal tanpa nama tampilan. Konfigurasi tidak lengkap menahan capture sebelum penyimpanan. Sesudah insert baru, Worker menunggu klaim, permintaan Resend (maksimal 3 detik) dan pencatatan hasil (maksimal 4 detik per RPC). Kegagalan di tahap ini tidak mengubah 201. Respons publik tidak memuat UUID internal atau status email. Tidak ada endpoint retry publik. Lihat [panduan operator](RUNBOOK.md).

## Formulir 3E

[ADR 0007](adr/0007-contact.md). Kunci publik dibaca saat build halaman statis. Ketiadaannya mempertahankan mode “Periksa isian” tanpa mengunduh skrip Cloudflare. Kunci publik tidak memberi akses ke penyimpanan. Worker tetap mewajibkan konfigurasi server lengkap, Origin, kuota dan token yang sesuai.

“Kirim isian uji” memvalidasi bidang dan konfirmasi privasi, lalu memuat widget compact dengan action lead_submit. Batas waktu lokal 12 detik untuk skrip, 120 detik untuk tantangan dan 25 detik untuk POST. Percobaan baru selalu meminta token baru. Pengiriman ganda diblokir selama proses. Respons 200 atau 201 harus memuat ok bernilai true dan requestId sebelum formulir dikosongkan.

Jika pengiriman belum terkonfirmasi, coba lagi di tab yang sama tanpa mengubah isian. UUID disimpan dalam memori halaman. Perubahan nilai sesudah trim, pengiriman baru sesudah 409 atau pemuatan ulang halaman dapat membuat UUID baru. Hindari memuat ulang saat hasil belum pasti. Kode 422 menautkan kesalahan ke bidang yang dikenali tanpa menampilkan teks mentah dari server. Kode 429 menunda tombol sesuai Retry-After dalam detik, dengan waktu bawaan 60 detik.
