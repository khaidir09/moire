# ADR 0004 · Penyimpanan prospek · 23 Desember 2026

Batch 3A disetujui. Rencana 3B untuk FR05 dan fondasi FR12.

1. Pertahankan draf 3A sebagai pembanding. Tinjau hak bawaan, data kontak dan batas kolom. Siapkan migrasi transaksional dengan RPC khusus server.
2. Jalankan hanya pada klaster PostgreSQL sementara, melalui soket privat. Uji T03/T04/T06/T09/T10 dengan data sintetis dan peran lokal yang meniru izin Supabase.
3. Hubungkan adaptor HTTP server ke layanan setelah verifikasi. Uji kontrak dan T07 dengan respons terkendali. Biarkan rute publik tertutup sampai verifikasi bot, batas laju dan versi privasi disetujui.

Gunakan fungsi SECURITY INVOKER dengan search_path kosong. Unik submission_id menentukan pemenang insert bersamaan. Di READ COMMITTED, pernyataan berikutnya membaca hasil transaksi pemenang dan membandingkan semua bidang bisnis termasuk versi privasi secara null-safe. Kegagalan ambigu dapat dicoba lagi dengan UUID yang sama. Jangan memperbarui baris pada retry. Simpan status pending untuk rekonsiliasi.

Referensi [fungsi Supabase](https://supabase.com/docs/guides/database/functions), [RPC PostgREST](https://docs.postgrest.org/en/stable/references/api/functions.html), [kunci API](https://supabase.com/docs/guides/api/api-keys).
