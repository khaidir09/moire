# ADR 0003 · Batas Batch 3A · 23 Desember 2026

Stage 2 disetujui. Rencana FR05 dan FR12 setelah persetujuan Batch 3A oleh pengguna.

1. Tinjau draf satu tabel di luar jalur migrasi otomatis. Jangan jalankan SQL.
2. Pisahkan validasi murni dari pembatasan HTTP di Worker. Uji T04, sebagian T05, T07 dan T10 dengan data sintetis.
3. Pertahankan pratinjau Kontak. Tolak permintaan valid dengan 503 hingga integrasi lengkap. Uji regresi Stage 2.

Asumsi sementara memakai empat slug katalog, hanya /kontak, tanpa anggaran (D02). D04 menahan tujuan notifikasi, D05 versi privasi dan retensi, D06 akses penyedia. Sebelum aktivasi, kunci Origin ke domain D01, pasang pembatasan laju dan Turnstile, lalu layanan penyimpanan dan notifikasi. Tidak ada perubahan keputusan produk.

Referensi [Astro](https://docs.astro.build/en/guides/endpoints/), [Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security), [Vitest](https://vitest.dev/guide/).
