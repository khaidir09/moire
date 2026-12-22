# Penyimpanan Supabase · Batch 3B

Satu tabel public.leads menyimpan kontak dan kebutuhan, atribusi terbatas, bukti privasi, status tindak lanjut serta status dan jumlah percobaan notifikasi. Tidak ada FK. UUID submission_id unik menjadi dasar penanganan konkurensi. Dua indeks gabungan mendukung antrean berdasarkan status dan waktu. Trigger memperbarui updated_at.

RLS aktif tanpa kebijakan publik. Hak PUBLIC, anon dan authenticated dicabut. service_role melewati RLS dan mendapat EXECUTE pada capture_lead, INSERT pada kolom input serta SELECT pada input dan id. Tidak ada DELETE atau UPDATE untuk peran ini. Pencatatan notifikasi melalui RPC khusus 3D. Hak proyek lain tetap perlu ditinjau. Operator menggunakan dashboard terbatas dan MFA.

## Peninjauan 3B dan uji lokal

[Draf 3A](../supabase/drafts/001_leads.sql) disimpan untuk perbandingan. Jangan menerapkan keduanya. [Migrasi 3B](../supabase/migrations/20261223000100_leads.sql) mempersempit hak akses, memperketat pemeriksaan spasi dan menambahkan RPC dengan daftar kolom eksplisit. Data waktu, ID internal dan status menggunakan nilai bawaan DB. Token, IP, cookie dan payload mentah tidak disimpan. Anggaran tetap null. [ADR 0004](adr/0004-storage.md) menjelaskan konkurensi dan batas transaksi.

Jalankan `pnpm test:db` sebagai pengguna biasa di Linux dengan Bash, pg_config, initdb, pg_ctl dan psql PostgreSQL 16. Skrip membuat klaster UTF-8 baru di direktori sementara privat, tanpa TCP, menjalankan migrasi dan memusnahkan hanya klaster sementara itu ketika selesai. Tidak memerlukan URL atau kredensial proyek. Peran uji diberi hak bawaan luas sebelum migrasi untuk menguji pencabutan hak. [Uji akses](../tests/database/access.sql) juga memberikan izin sementara untuk menguji RLS secara independen. Ini menguji PostgreSQL lokal, bukan autentikasi JWT melalui gateway Supabase.

## Pemeriksaan sebelum penerapan

1. Konfirmasi D02, D05, D06, hak bawaan proyek, peran operator, versi privasi dan kesesuaian slug dengan katalog. Periksa aturan kontak dan normalisasi [API](API.md). Validasi aplikasi lebih ketat daripada CHECK email di DB.
2. Setelah persetujuan SQL terpisah, siapkan proyek staging terisolasi, cadangan dan uji pemulihan. Terapkan hanya migrasi bertanggal yang disetujui. Bila transaksi gagal, batalkan transaksi. Setelah commit hentikan penulisan, kembalikan Worker kompatibel dan tinjau migrasi korektif tanpa drop otomatis.
3. T03/T04/T06 dengan data sintetis. Periksa waktu, trigger, batas panjang, kontak kosong, enum, nilai negatif, duplikasi bersamaan dan konflik. Pastikan tepat satu baris untuk satu UUID dan token tidak tersimpan.
4. T09 dengan kredensial anon dan authenticated biasa. Uji SELECT, INSERT, UPDATE dan DELETE pada baris sintetis yang diketahui. Pastikan akses ditolak, lalu verifikasi lewat operator bahwa baris tetap utuh. Periksa juga hak efektif service_role dan penolakan UPDATE serta EXECUTE RPC oleh peran publik.
5. Retensi 180 hari untuk prospek tanpa konversi masih usulan. Jadwal penghapusan, pengecualian dan masa simpan cadangan menunggu persetujuan pendiri.

## Pembatasan laju · Batch 3C

[Migrasi tambahan](../supabase/migrations/20261223000200_lead_limits.sql) mengikuti migrasi leads. Skema lead_protection harus tetap di luar daftar skema yang diekspos PostgREST. Fungsi public.consume_lead_attempt memakai hak pemanggil dan hanya dapat dijalankan service_role di antara peran API. Tabel teknis attempts berisi HMAC sementara, waktu kedaluwarsa dan jumlah percobaan. Tidak ada IP atau ID prospek. UPSERT atomik mengembalikan 0 jika diizinkan atau jumlah detik untuk Retry-After.

Setelah batas waktu, kunci tidak dipakai kembali. Tiap panggilan membersihkan sampai 100 entri kedaluwarsa. Tanpa lalu lintas, entri fisik dapat bertahan hingga panggilan berikutnya. Tinjau kebutuhan pembersihan terjadwal dan masa simpan cadangan sebelum produksi. Bila mekanisme gagal, pertahankan penolakan 503 dan pulihkan RPC. Jangan melewati pembatasan atau menghapus tabel secara otomatis.

Uji T14 dengan `pnpm test:db` mencakup sepuluh sesi bersamaan, isolasi kunci, pembersihan entri lama dan hak akses. Pastikan jam database dan Worker sinkron. Uji lagi melalui gateway staging dengan akun terpisah sebelum aktivasi.

## Notifikasi · Batch 3D

[Migrasi tambahan](../supabase/migrations/20261223000300_lead_notifications.sql) menambah notification_started_at yang nullable. Klaim atomik membandingkan ID dan nomor percobaan, menaikkan notification_attempts dan mencatat waktu mulai. Angka ini menghitung klaim, termasuk proses yang berhenti sebelum menghubungi Resend. Status awal pending. Klaim aktif dilindungi dua menit. Baris failed bisa diklaim ulang setelah verifikasi operator. Hanya percobaan pending yang cocok dapat diselesaikan menjadi sent atau failed. Status sent bersifat final untuk RPC ini.

Kedua fungsi SECURITY DEFINER menggunakan search_path kosong, nama tabel eksplisit dan SQL statis. Di antara peran API hanya service_role yang menerima EXECUTE. Tidak ada hak UPDATE langsung tambahan. Sebelum staging periksa pemilik fungsi, hak efektif dan migrasi sebelumnya. Bila terjadi regresi, hentikan penulisan, pulihkan Worker kompatibel dan rekonsiliasi antrean. Jangan menghapus kolom atau prospek. Lihat [ADR 0006](adr/0006-notifications.md).
