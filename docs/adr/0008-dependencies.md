# ADR 0008 · Remediasi dependensi Batch 3G

3F disetujui. Rencana lokal per 23 Desember 2026.

1. Batasi override pada SVGO 4.1.0 di jalur Astro. Metadata registry masih meminta css-select ^6 dan css-what ^7. css-select 7 menerima domutils ^4.0.2 dan css-what ^8.0.0. Kunci hasil resolusi dan periksa semua tingkat audit.
2. Karena perubahan mayor melampaui rentang deklarasi SVGO, uji selektor SVG dan hasil optimasi bersama seluruh CI dari kandidat Git bersih. Pertahankan ambang audit, kebijakan umur paket dan stack.
3. Tinjau ulang saat SVGO berubah. Hapus override ketika versi bawaan sudah aman dan uji regresi lulus. Siapkan indeks lokal tanpa push atau aktivasi layanan.
