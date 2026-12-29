# Deployment dan pemulihan

Rilis produksi hanya setelah semua baris [daftar periksa](STAGE_6.md) terpenuhi. Tahap 1 tanpa formulir sudah tayang. Rilis dengan formulir belum pernah dijalankan.

| Lingkungan | Worker               | Akses                      | Build                      |
| ---------- | -------------------- | -------------------------- | -------------------------- |
| Lokal      | –                    | localhost                  | `pnpm build`               |
| Staging    | `agency-web-staging` | Cloudflare Access          | `pnpm staging:integration` |
| Produksi   | `agency-web`         | Publik setelah persetujuan | `pnpm release:build`       |

Build berikutnya menimpa keluaran sebelumnya. Deploy segera setelah build yang sesuai, dari commit yang bersih dan lulus CI.

## Konfigurasi Wrangler

Simpan sebagai `.cloudflare/<nama>.json`. Direktori ini tidak masuk Git. Ganti `name` sesuai tabel.

```json
{
  "name": "agency-web",
  "workers_dev": false,
  "preview_urls": false,
  "compatibility_date": "2026-12-17",
  "compatibility_flags": ["nodejs_compat"],
  "main": "output/v1/workers/default/bundle/entry.mjs",
  "assets": {
    "directory": "output/v1/workers/default/assets",
    "binding": "ASSETS"
  },
  "no_bundle": true,
  "find_additional_modules": true,
  "rules": [{ "type": "ESModule", "globs": ["**/*.mjs"], "fallthrough": true }]
}
```

Samakan tanggal dan flag dengan `cloudflare.config.ts`.

## Memperbarui Worker yang sudah ada

Langkah ini dipakai di staging pada 23 Desember 2026.

```sh
WORKER=agency-web-staging
pnpm exec wrangler deployments status --name "$WORKER"   # catat versi untuk rollback
PUBLIC_TURNSTILE_SITE_KEY=... pnpm staging:integration
pnpm exec wrangler versions upload -c .cloudflare/moire-staging.json --keep-vars --strict --message "<commit>"
pnpm exec wrangler versions view <versi-baru> --name "$WORKER"   # bandingkan binding dengan versi lama
pnpm exec wrangler versions deploy <versi-baru>@100% --name "$WORKER"
```

Tanpa `--keep-vars`, variabel teks terhapus dan formulir berhenti menerima prospek. Di staging jalankan `pnpm staging:access` sebelum dan sesudahnya.

## Rilis Tahap 1 · Tanpa formulir

Disetujui pengguna pada 26 Desember 2026. `https://polaru.id` tayang dengan WhatsApp dan email sebagai kontak, tanpa formulir. Worker tidak diberi variabel atau rahasia, sehingga POST /api/leads yang valid mendapat 503 dan tidak menyimpan data.

1. Jalankan `pnpm release:build` tanpa `PUBLIC_TURNSTILE_SITE_KEY`. Hanya perintah ini yang membuka pengindeksan. `pnpm build` dan build staging tetap noindex.
2. Unggah `agency-web` tanpa domain dan rute.
3. Ekspor record DNS. Hapus hanya A, AAAA atau CNAME untuk apex dan www. Pertahankan MX dan TXT milik Zoho.
4. Hubungkan `polaru.id`, alihkan www ke apex dan aktifkan Always Use HTTPS.
5. Jalankan `pnpm release:smoke https://polaru.id`.

Untuk produksi, tambahkan `"routes": [{ "pattern": "polaru.id", "custom_domain": true }]` pada konfigurasi Wrangler.

**PASS 26 Desember 2026** pada Worker versi `1f3ba8f5-6beb-49aa-8025-278130655632`. Pemeriksaan situs lulus, HTTP dan www dialihkan dengan 301, serta MX dan SPF Zoho tetap ada. **NOT VERIFIED** untuk penerimaan email, percakapan WhatsApp dan DKIM.

Bagian berikut berlaku saat formulir diaktifkan pada Tahap 2.

## Rilis produksi pertama

1. Siapkan proyek Supabase baru. Terapkan migrasi, jalankan `tests/database/verify-staging.sql`, lalu uji backup dan pemulihan.
2. Siapkan widget Turnstile khusus domain produksi serta domain pengirim Resend dengan SPF dan DKIM. Jangan memakai kunci staging.
3. Isi `publicUrl` dan ganti teks pratinjau. Jalankan `pnpm release:build` dengan site key produksi sampai lulus.
4. Unggah Worker tanpa domain. Pasang [variabel dan rahasia](STAGING.md#pemetaan-konfigurasi) produksi, lalu periksa binding.
5. Setelah persetujuan pendiri, hubungkan domain. Aktifkan pengalihan HTTP ke HTTPS dan nonaktifkan penyisipan Web Analytics kecuali D05 menyetujuinya.
6. Jalankan `pnpm release:smoke https://domain`. Kirim satu prospek sintetis, periksa baris, email dan perintah pemulihan operator, lalu hapus prospek itu.
7. Tambahkan HSTS di `src/config/headers.ts` setelah HTTPS stabil. Mulai dengan masa berlaku pendek.

## Rollback

```sh
pnpm exec wrangler versions deploy <versi-lama>@100% --name "$WORKER"
```

Periksa kesesuaian versi lama dengan skema database dan versi privasi. Rollback Worker tidak membatalkan migrasi. Jika formulir bermasalah tetapi situs sehat, ikuti [penghentian penerimaan](SECURITY.md) dan arahkan pengunjung ke WhatsApp.

## Backup dan pemulihan

**Pulihkan data saja ke database yang sudah dimigrasikan.** Pemulihan skema penuh ke proyek dengan hak bawaan luas seperti Supabase memberi `anon` kembali hak SELECT pada `public.leads` dan EXECUTE pada fungsi status notifikasi. Hal ini terbukti pada PostgreSQL 16 lokal. RLS masih menahan pembacaan baris, tetapi fungsi tersebut melewati RLS.

1. Gunakan `pg_dump` dengan versi mayor sama atau lebih baru dari server. Berikan koneksi melalui `PGSERVICE` atau berkas kata sandi, bukan argumen perintah.

   ```sh
   pg_dump -Fc --data-only --table=public.leads -f leads.dump
   ```

2. Enkripsi berkas sebelum memindahkannya. Batasi akses dan terapkan masa simpan sesuai D05. Jangan simpan di repo.
3. Untuk pemulihan, hentikan penerimaan. Terapkan semua migrasi ke database kosong, lalu jalankan perintah ini terhadap target.

   ```sh
   pg_restore -d "$TARGET" --data-only --single-transaction --exit-on-error leads.dump
   ```

4. Cocokkan jumlah baris dan jalankan `tests/database/verify-staging.sql`. Ulangi penghapusan data yang terjadi setelah backup dibuat.
5. Ganti `SUPABASE_URL` dan kunci layanan Worker, lalu periksa antrean notifikasi sebelum membuka penerimaan.

Penghitung batas laju tidak perlu dipulihkan. Target usulan RPO 24 jam dan RTO 4 jam **NOT VERIFIED**. Kemampuan backup paket Supabase, jadwal dan enkripsi menunggu D06.
