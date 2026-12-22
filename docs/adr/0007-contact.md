# ADR 0007 · Formulir kontak · 23 Desember 2026

Batch 3D disetujui. Urutan FR05, FR11 dan FR13 untuk 3E.

1. Pertahankan Manrope, latar #f7f8f5, panel #2454d1, formulir #ffffff, teks #111827 dan tombol #c7f36b. Pertahankan dua kolom di desktop dan satu di seluler. Tempatkan verifikasi dan status dekat tombol. Ringkasan kesalahan tetap berada di atas bidang dan menerima fokus.
2. Tanpa PUBLIC_TURNSTILE_SITE_KEY, pertahankan pemeriksaan lokal. Dengan kunci build, gunakan pengiriman uji data sintetis saja. Muat [widget eksplisit](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/) sesudah isian dan persetujuan valid. Ikuti [konfigurasi callback](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/). Simpan ID pengiriman dalam memori tab dan gunakan widget baru per percobaan. Jangan menyimpan data kontak di URL, log atau penyimpanan peramban.
3. Uji Chromium dengan handler aplikasi, database sementara dan simulasi penyedia. Uji terpisah Worker tanpa konfigurasi. Tidak ada jalur bypass pada API publik. D04 menahan kontak alternatif, D05 menahan pemberitahuan final, D06 menahan penyedia nyata. Tanpa deployment.
