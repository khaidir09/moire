# ADR 0009 · Kandidat Git dan staging terbatas

Batch 3G disetujui. Rencana 3H per 23 Desember 2026.

1. Cocokkan indeks dengan pohon 3G, baca status origin dan pin CI tanpa menulis ke GitHub. Gunakan pohon Git sebagai identitas kandidat sebelum commit.
2. Pisahkan daftar variabel build, binding Worker dan rahasia dalam templat kosong yang tidak dimuat aplikasi. Uji bahwa templat tidak membuka penyimpanan. Pembatasan jaringan memerlukan verifikasi terpisah di Cloudflare.
3. Ekspor indeks ke direktori kosong, pindai rahasia dan jalankan ulang CI lokal. Tahan publikasi kode, konfigurasi penyedia dan deployment sampai ada persetujuan terkait.
