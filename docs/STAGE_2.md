# Tinjauan Stage 2 · 23 Desember 2026

Basis Git 9e1d538, perubahan lokal belum di-commit. Batch 2A dan 2B telah disetujui pengguna. Batch 2C mengikuti [ADR 0002](adr/0002-marketing.md). Seluruh halaman tetap noindex dan hanya untuk pratinjau internal.

## Batas implementasi

- FR04. Tentang menjelaskan peran dan cara kerja tanpa nama, foto, jabatan atau rekam jejak yang belum disetujui (D03).
- FR05 dan FR06. Gunakan data contoh. Formulir hanya memeriksa isian di peramban. Tanpa JavaScript kontrol tidak aktif. Tidak ada pengiriman, penyimpanan prospek, WhatsApp, estimasi waktu balasan atau pilihan anggaran. Tunggu D02, D04 dan integrasi Stage 3.
- FR11. Tautan privasi tersedia di footer dan di dekat tombol pemeriksaan. Rencana vendor, hak pengguna dan retensi membutuhkan keputusan D01, D05 dan D06. Draf belum disetujui untuk publikasi.

PASS lokal untuk `pnpm format:check`, `pnpm lint`, `pnpm check`, `pnpm exec tsc --noEmit`, `pnpm build` dan `pnpm smoke` (20/20 di Chromium). T01, T02 dan T13 diuji pada cakupan Stage 2, termasuk lebar 320, 375, 768, 1024 dan 1440 px serta simulasi zoom CSS 200%.

## Cara meninjau

Jalankan perintah verifikasi di README. Buka laporan dengan `pnpm exec playwright show-report` untuk melihat tangkapan layar 375 dan 1440 px. Periksa bahasa dan prioritas informasi, coba navigasi keyboard, buka draf privasi dari formulir dan pastikan contoh isian tetap ada saat kembali.

- `tests/integration/worker.spec.ts` mencakup beranda, menu, tautan lewati, FAQ sebagai tujuan fragmen, CTA dan isolasi fixture.
- `tests/integration/services.spec.ts` mencakup katalog, empat detail, Tentang, Kontak, Privasi, 404, tautan, responsivitas dan axe.
- `tests/integration/contact.spec.ts` mencakup ringkasan kesalahan, perbaikan isian, jalur email atau telepon, privasi di tab baru, pemeriksaan tanpa permintaan jaringan dan kondisi tanpa JavaScript.

NOT VERIFIED untuk persetujuan Kreatif/PM, Safari dan perangkat fisik, pembaca layar manual, integrasi prospek, CI jarak jauh dan produksi. Jangan rilis hingga seluruh gerbang PRD terpenuhi.
