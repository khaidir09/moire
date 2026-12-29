# Stage 4 · Konten dan SEO

23 Desember 2026 · Dimulai atas permintaan pengguna sebelum gerbang Stage 3 terpenuhi. [Skenario Stage 3 yang ditunda](STAGE_3.md#status-gerbang-staging) tetap wajib lulus sebelum rilis.

## Batch 4A · Metadata dan pengindeksan

Status pengindeksan ditentukan oleh `brand` dan `publicUrl` di `src/config/site.ts`. Nama POLARU sudah diisi. Domain `https://polaru.id` diisi pada 26 Desember 2026.

| Kondisi                                                      | Hasil                                                                                                             |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Selain `pnpm release:build`, atau publicUrl kosong           | Semua halaman noindex, robots.txt menutup seluruh situs, sitemap tanpa URL                                        |
| publicUrl dan brand terisi                                   | Canonical dan Open Graph aktif, robots.txt menutup /api/ saja, sitemap memuat halaman dan layanan yang tidak draf |
| publicUrl tanpa brand atau whatsapp, atau bukan origin HTTPS | Build gagal                                                                                                       |

Mengisi kedua nilai membuka situs untuk mesin pencari pada build produksi berikutnya. Jangan isi sebelum gerbang rilis terpenuhi. Canonical memakai garis miring di akhir karena alamat tanpa garis miring dialihkan dengan 307. Halaman 404 selalu noindex. Deskripsi wajib diisi pada setiap halaman dan diperiksa oleh `pnpm check`. Halaman statis baru perlu ditambahkan ke `src/pages/sitemap.xml.ts`. Versi `/en` ditambahkan otomatis di sana, dan setiap halaman menautkan kedua bahasa dengan hreflang.

**PASS lokal** untuk format, lint, Astro check, TypeScript, 55/55 unit, build staging, build biasa dan 24/24 smoke. Mode rilis diperiksa manual pada salinan sementara dengan identitas contoh dan satu layanan draf. Layanan draf memberi 404 dan tidak muncul di sitemap.

**NOT VERIFIED** untuk domain nyata, pratinjau tautan di media sosial dan persetujuan PM atau Kreatif. Perubahan belum di-deploy ke staging.

## Batch 4B · WhatsApp

FR06. Nomor resmi dari pengguna disimpan di `site.whatsapp` dengan format 628 tanpa tanda baca. Tautan muncul di Kontak dan ajakan di beranda, tetap berfungsi tanpa JavaScript, serta berisi pesan umum tanpa isian formulir. Nomor kosong menyembunyikan tautan dan menggagalkan build rilis. Tidak ada janji waktu balasan. Draf privasi menjelaskan bahwa percakapan diproses oleh WhatsApp.

**NOT VERIFIED** untuk membuka percakapan pada perangkat nyata.

## Yang masih diperlukan

- **D01, pendiri** — nama merek POLARU ditetapkan pengguna pada 23 Desember 2026. Logo, domain dan badan hukum masih terbuka. Ketersediaan domain dan merek dagang belum diperiksa. Diperlukan untuk judul, gambar sosial dan data terstruktur.
- **D02, PM** — empat layanan dikonfirmasi pengguna pada 23 Desember 2026. Persetujuan naskah, harga dan sektor prioritas masih terbuka.
- **D03, Kreatif** — belum tersedia menurut pengguna. Bio tim, foto dan izin portofolio. Portofolio tetap tidak ditampilkan sampai ada karya yang diizinkan.
- **D04, PM** — nomor WhatsApp resmi diterima. Inbox produksi, penanggung jawab balasan dan SLA masih terbuka.
- **Naskah rilis** — ganti teks pratinjau pada Kontak, Privasi (D05) dan ajakan di beranda.
