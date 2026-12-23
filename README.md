# Fondasi situs agensi

Batch 3I · [Persiapan staging](docs/STAGING.md) · [Audit Stage 3](docs/STAGE_3.md) · [Formulir kontak](docs/adr/0007-contact.md) · [Panduan operator](docs/RUNBOOK.md) · [Kontrak API](docs/API.md) · [Database](docs/DATABASE.md) · [Status Stage 2](docs/STAGE_2.md). Beranda, [katalog dan detail layanan](docs/CONTENT_GUIDE.md) di /layanan, halaman 404, `/tentang`, `/kontak` dan `/privasi` tersedia untuk tinjauan lokal. Contoh visual Stage 1 tersedia di /sistem-visual hanya saat dev. Lihat [ADR 0002](docs/adr/0002-marketing.md). Identitas bisnis dan kontak masih kosong. Jangan publikasikan build ini. Tag noindex tidak membatasi akses.

## Menjalankan proyek

Gunakan Node.js 22.23.5 dan Corepack. Perintah pnpm mengikuti packageManager di package.json (12.30.1). Tidak perlu akun vendor atau berkas rahasia untuk tahap ini.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Buka http://localhost:4321. Untuk pratinjau hasil build jalankan `pnpm build` lalu `pnpm preview`. Hentikan server latar belakang dengan `pnpm dev stop` atau `pnpm preview stop` jika dijalankan dalam mode background.

## Verifikasi

```sh
pnpm format:check
pnpm lint
pnpm check
pnpm exec tsc --noEmit
pnpm test
pnpm test:db
pnpm audit --audit-level high
pnpm build
pnpm exec playwright install chromium
pnpm smoke
pnpm test:contact
pnpm exec playwright show-report
```

Playwright memakai port lokal 15431–15433. Laporan menyertakan gambar 375 dan 1440 px. Uji mengakses build statis dan dua server dev workerd terpisah. Hanya proses dev pengujian yang mendaftarkan /__probe melalui WORKER_SMOKE. Jangan gunakan nama PROBE untuk rahasia. Tanpa binding lengkap, endpoint prospek menolak penyimpanan. Migrasi hanya diuji di PostgreSQL sementara.

Konfigurasi publik ada di src/config/site.ts. Jangan masukkan rahasia ke variabel PUBLIC_. Nama variabel tahap berikutnya tersedia di .env.example. Manrope Variable disajikan lokal dari @fontsource-variable/manrope (SIL OFL 1.1).

Lihat [PRD](MASTER_PRD.md), [Discovery](docs/DISCOVERY.md), [ADR](docs/adr/0001-foundation.md) dan [hasil Stage 1](docs/FOUNDATION.md).

## Bukti Batch 3A · 23 Desember 2026

Basis 9e1d538 dengan perubahan lokal belum di-commit. [ADR 0003](docs/adr/0003-leads.md). PASS lokal untuk format, lint, Astro check, TypeScript, Vitest (20/20), build dan Playwright (21/21). T04 mencakup batas byte aliran dan validasi. T05 terbatas pada Origin, T07 pada respons 503 tanpa integrasi, T10 pada respons tanpa pantulan input dan pemeriksaan nama binding privat di aset publik.

NOT VERIFIED untuk migrasi, RLS, Turnstile, pembatasan laju, insert, idempotensi, notifikasi, pemulihan operator, pemindaian rahasia lengkap dan staging. Stage 3 masih berlangsung.

## Bukti Batch 3B · 23 Desember 2026

Basis 9e1d538, perubahan lokal belum di-commit. [ADR 0004](docs/adr/0004-storage.md). Untuk test:db pasang PostgreSQL 16 lengkap di Linux dan gunakan akun non-root. Lihat [lingkungan pengujian](docs/DATABASE.md).

- PASS lokal untuk format, lint, Astro check, TypeScript, Vitest (23/23), build dan Playwright (21/21).
- PASS pada PostgreSQL 16.16 sementara untuk penyimpanan T03, constraint T04, konkurensi T06 (1 insert dan 9 retry), konflik seluruh bidang, hak akses dan RLS T09 serta penyimpanan teks T10.
- Simulasi HTTP menguji respons adaptor, termasuk kegagalan T07. Keputusan verifikator T05/T14 disimulasikan.
- NOT VERIFIED untuk Supabase melalui jaringan, autentikasi peran riil, Turnstile, batas laju, notifikasi, alur formulir menyeluruh, CI jarak jauh dan deployment.

## Bukti Batch 3C · 23 Desember 2026

Basis 9e1d538 dengan perubahan lokal belum di-commit. [ADR 0005](docs/adr/0005-abuse.md) dan [pengamanan Worker](docs/SECURITY.md).

- PASS lokal untuk format, lint, Astro check, TypeScript, Vitest (34/34), PostgreSQL sementara, build dan Playwright (22/22).
- T05 dan T07 menggunakan simulasi HTTP Siteverify dan Supabase. Worker lokal menguji domain dengan binding sintetis serta kegagalan tanpa konfigurasi. T14 menggunakan PostgreSQL asli untuk batas konkuren dan simulasi HTTP untuk Retry-After.
- NOT VERIFIED untuk penyedia dan kredensial nyata, ingress Cloudflare, notifikasi, formulir menyeluruh, CI jarak jauh dan deployment.

## Bukti Batch 3D · 23 Desember 2026

Basis 9e1d538 dengan perubahan lokal belum di-commit. [ADR 0006](docs/adr/0006-notifications.md). FR12 dan T08 diuji dengan data sintetis. PASS lokal untuk format, lint, Astro check, TypeScript, Vitest (42/42), PostgreSQL sementara, build dan Playwright (23/23). Worker lokal dan proses CLI menggunakan transport simulasi. Perintah operator ada di [runbook](docs/RUNBOOK.md).

NOT VERIFIED untuk gateway Supabase, Resend nyata, SPF/DKIM, penerimaan inbox, peringatan operasional, staging, CI jarak jauh dan produksi.

## Bukti Batch 3E · 23 Desember 2026

Basis 9e1d538, perubahan lokal belum di-commit. PASS lokal untuk format, lint, Astro check, TypeScript, Vitest (42/42), PostgreSQL sementara, build, Playwright smoke (23/23) dan test:contact (4/4). Gunakan `pnpm exec playwright show-report playwright-report/contact` untuk melihat hasil serta tangkapan layar pemulihan 320 px dan sukses 375 px.

- T03/T06/T08 mencakup Chromium, handler aplikasi, satu baris PostgreSQL dan satu percobaan notifikasi saat respons pertama terputus. T04/T05/T07/T14 menguji pemulihan isian, kegagalan skrip, 403, 409, 413, 422, 429 dan 503. T13 mencakup fokus keyboard, axe dan lebar seluler.
- Tanpa PUBLIC_TURNSTILE_SITE_KEY gunakan pratinjau lokal. Gunakan hanya data sintetis di lingkungan uji. Lihat [batas simulasi](docs/SECURITY.md) dan [perilaku formulir](docs/API.md).
- NOT VERIFIED untuk widget dan gateway penyedia nyata, pembaca layar manual, Safari, perangkat fisik, kontak alternatif, CI jarak jauh dan staging. Stage 3 belum memenuhi gerbang rilis.

## Batch 3F · Audit Stage 3

**Aktivasi ditahan.** Lihat [matriks T03–T10/T14 dan urutan verifikasi staging](docs/STAGE_3.md). Pada 3F audit dependensi gagal pada ambang high. Seluruh skenario staging masih menunggu bukti.

## Batch 3G · Keamanan dependensi

Audit penuh lokal kembali bersih setelah [override terbatas untuk SVGO](docs/adr/0008-dependencies.md). Lihat [hasil CI lokal dan batas verifikasi](docs/STAGE_3.md#batch-3g). Aktivasi staging masih ditahan.

## Batch 3H · Kandidat dan preflight

Lihat [hasil pemeriksaan GitHub dan persiapan staging](docs/STAGING.md). Templat kosong hanya untuk pemetaan konfigurasi. CI main lulus setelah merge PR #1. Status aktivasi terbaru tercatat pada bagian 3I.

## Batch 3I · Staging terbatas

Gunakan [panduan pemeriksaan offline](docs/STAGING.md) untuk menyiapkan enam nilai nonrahasia dengan `pnpm --silent staging:check --template`. Hasil pemeriksaan tidak mengaktifkan integrasi.

### Cloudflare staging

Integrasi sintetis aktif di balik Cloudflare Access. Enam uji anonim lulus. Pengiriman melalui browser dengan Turnstile asli lulus pada 23 Desember 2026 (T03). T04, T09 dan T14 juga lulus. Sisa T05 serta T06–T08 dan T10 masih menunggu bukti staging. Lihat [bukti deployment dan batas verifikasi](docs/STAGING.md). Jalankan `pnpm staging:build` untuk membangun ulang pratinjau secara lokal tanpa deployment.

## Batch 4A · Metadata dan pengindeksan

Situs tetap noindex sampai domain disetujui dan gerbang rilis terpenuhi. Lihat [aturan pengindeksan dan keputusan yang diperlukan](docs/STAGE_4.md). Sisa uji Stage 3 ditunda dan tetap menahan rilis.

## Stage 5 · Hardening

Header keamanan, CSP, perbaikan aksesibilitas serta batas ukuran halaman sudah diuji secara lokal dan dikonfirmasi penguji di staging. Lihat [bukti dan sisa pekerjaan](docs/STAGE_5.md).

## Stage 6 · Persiapan rilis

Rilis ditahan. Lihat [daftar periksa](docs/STAGE_6.md), [deployment dan pemulihan](docs/DEPLOYMENT.md), [arsitektur](docs/ARCHITECTURE.md), [pengembangan](docs/DEVELOPMENT.md) dan [changelog](CHANGELOG.md).
