# Tahap 0 — Rencana MVP

23 Desember 2026 · Basis 9e1d538 · Usulan untuk persetujuan PM dan Engineering.
Acuan [MASTER_PRD](../MASTER_PRD.md) §4, §16–21 dan [ADR](adr/0001-foundation.md).
Repositori awal hanya memuat PRD dan .gitattributes. Belum ada aplikasi.

## Hasil yang dituju

Pemilik bisnis dan manajer pemasaran di Kalimantan Selatan dapat menilai layanan,
memeriksa bukti yang diizinkan dan mengajukan konsultasi dalam bahasa Indonesia.
Operator menilai dan menindaklanjuti prospek secara manual. Ukur baseline 30 hari
setelah peluncuran. Klik WhatsApp hanya sinyal minat. Target konversi masih usulan.

MVP mencakup beranda, tentang, daftar dan detail layanan, kontak, privasi, 404,
robots, sitemap dan POST /api/leads. Sembunyikan portofolio dan insight sampai
konten disetujui. Tunda industri, paket, CMS, portal, autentikasi publik, CRM,
billing dan n8n. Bahasa Inggris kini tersedia di /en. Pelacak opsional tetap mati.

## Keputusan terbuka

Ringkasan §1 berikut tidak mengubah register resmi.

| ID | Pemilik | Yang perlu dikonfirmasi | Tahap terdampak |
|---|---|---|---|
| D01 | Pendiri | Nama, logo, domain, badan hukum | Identitas publik dan peluncuran |
| D02 | PM | Sektor prioritas, posisi, cakupan, harga | Persetujuan konten |
| D03 | Kreatif | Bio, hak foto dan izin karya | Publikasi bukti dan tim |
| D04 | PM | WhatsApp, inbox, penanggung jawab dan SLA | Integrasi prospek |
| D05 | Pendiri | Privasi, retensi, persetujuan analitik, vendor | Peluncuran |
| D06 | Engineering | Akun, wilayah, biaya dan kuota vendor | Staging dan produksi |

Asumsi untuk persetujuan awal adalah pratinjau lokal berlabel internal,
konfigurasi bisnis kosong dan tanpa pengiriman data. Semua D01–D06 wajib
selesai sebelum rilis. Persetujuan tahap 0 belum diterima.

## Struktur dan aliran data yang direncanakan

- src/pages dan layouts menyusun rute dari components/{ui,layout,sections},
  styles/global.css dan config/site.ts. Aset di src/assets atau public.
- src/content.config.ts memvalidasi src/content/services. Tambahkan koleksi
  opsional saat diperlukan. Build statis tidak membaca basis data prospek.
- src/pages/api/leads.ts memanggil src/features/leads untuk validasi dan
  orkestrasi. Hanya src/server mengakses rahasia dan vendor.
- supabase/migrations untuk SQL yang ditinjau terpisah, tests/{unit,integration,e2e}
  untuk bukti, .github/workflows/ci.yml untuk pemeriksaan PR. Buat saat digunakan.

Form → POST satu origin → batas 8 KiB, tipe JSON, skema, pembatasan laju
dan Turnstile → insert unik submission_id → Resend → catat status notifikasi.
Berikan 201 setelah penyimpanan, 200 untuk pengulangan identik yang diverifikasi
dan 409 bila isi berbeda. Kegagalan email mempertahankan baris untuk rekonsiliasi
operator melalui dasbor terbatas dengan MFA. Tanpa akses baca anonim atau PII di log.

## Urutan dan bukti penerimaan

| Tahap | Pekerjaan | Kriteria keluar |
|---|---|---|
| 0 | Discovery dan ADR | Persetujuan PM + Engineering |
| 1 | Fondasi lokal dan CI | Instalasi terkunci, lint, format, Astro check, build dan uji workerd lulus |
| 2 | Halaman inti, navigasi dan UI kontak | FR01–04, FR11, FR13 sesuai cakupan UI. T01–02, T13, keyboard, 320–1440 px, zoom 200%, tinjauan Kreatif |
| 3 | SQL, RLS, API, WhatsApp dan notifikasi | FR05–06, FR12. T03–T10 dan T14 lulus di staging, termasuk konkurensi dan pemulihan |
| 4 | Konten, metadata dan pengindeksan | FR07–09. T01 dan T11, izin aset dan persetujuan PM/Kreatif |
| 5 | Keamanan, aksesibilitas, performa dan persetujuan | FR10–11, FR13. T10, T12–14, axe, pemeriksaan manual, median 3 Lighthouse sesuai §13, tanpa temuan tinggi/kritis |
| 6 | Rilis dan latihan pemulihan | T15, D01–06, persetujuan pendiri, smoke produksi, monitoring dan rollback |
| 7 | Dokumentasi dan serah terima | Bukti FR01–13 dan T01–15, akses, runbook, backlog, penerimaan tertulis |

### Batch 1A yang dimintakan persetujuan

1. Pin Node/pnpm, siapkan manifest dan lockfile, TypeScript strict, Astro,
   Cloudflare, Tailwind, .gitignore dan .env.example berisi nama saja.
2. Buat konfigurasi bertipe, token sementara dan satu pratinjau lokal minimal.
   Uji endpoint dinamis lewat fixture terisolasi tanpa membuka API prospek.
3. Periksa instalasi terkunci, Astro check, build dan smoke workerd sesuai ADR.
   Batch 1B melengkapi lint, format dan CI sebelum keluar dari tahap 1.

Status seluruh FR dan T01–T15 adalah **NOT VERIFIED**. Belum ada rilis atau migrasi.
