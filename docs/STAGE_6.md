# Stage 6 · Persiapan rilis

23 Desember 2026 · **Rilis dengan formulir ditahan. Tahap 1 tanpa formulir tayang pada 26 Desember 2026.** Pengguna meminta persiapan dimulai dan melewati sementara sisa uji Stage 3. Penundaan ini tidak meluluskan gerbang. Sumber daya produksi yang ada hanya Worker `agency-web` tanpa rahasia.

## Daftar periksa rilis

| Syarat                                 | Status          | Bukti atau tindakan                                                    | Pemilik          |
| -------------------------------------- | --------------- | ---------------------------------------------------------------------- | ---------------- |
| D01 domain, logo, badan hukum          | TERBUKA         | Isi `publicUrl`, ganti favicon, tambahkan gambar sosial                | Pendiri          |
| D02 naskah dan cakupan layanan         | TERBUKA         | Empat layanan dikonfirmasi, naskah masih berlabel usulan               | PM               |
| D03 bio dan foto tim                   | TERBUKA         | FR04, atau setujui halaman Tentang tanpa profil                        | Kreatif          |
| D04 inbox, penanggung jawab, SLA       | TERBUKA         | Nomor WhatsApp sudah ada                                               | PM               |
| D05 privasi, retensi, analitik         | TERBUKA         | Naskah final dan versi privasi, periksa Cloudflare Web Analytics       | Pendiri          |
| D06 akun, anggaran, kuota              | TERBUKA         | Supabase, Turnstile, Resend dan Worker produksi terpisah dari staging  | Engineering      |
| T03, T04, T09, T14 di staging          | PASS            | [Status gerbang](STAGE_3.md#status-gerbang-staging)                    | Engineering      |
| T05 sisa, T06, T07, T08, T10           | NOT VERIFIED    | Wajib lulus sebelum formulir menerima data nyata                       | Engineering      |
| T01, T02, T11, T13                     | PASS lokal      | `pnpm smoke`                                                           | Engineering      |
| T12                                    | PASS sebagian   | Tanpa pelacak di kode, [skenario persetujuan menunggu D05](STAGE_5.md) | Engineering      |
| T15 pemulihan database                 | PASS lokal      | `pnpm test:db`, uji di Supabase masih NOT VERIFIED                     | Engineering      |
| Build tanpa teks dan setelan pratinjau | FAIL            | `pnpm release:build` menampilkan daftar yang harus diganti             | PM + Engineering |
| Pembaca layar                          | NOT VERIFIED    | Uji menu dan kesalahan formulir dengan VoiceOver                       | Engineering      |
| Peringatan dan pemantauan              | BELUM DISIAPKAN | [Empat kategori Worker](RUNBOOK.md), ketersediaan situs, kuota         | Engineering      |
| Persetujuan rilis                      | TERBUKA         | Catat tanggal, revisi dan nama pemberi persetujuan                     | Pendiri          |

Pada 26 Desember 2026 pengguna menyetujui [rilis Tahap 1 tanpa formulir](DEPLOYMENT.md#rilis-tahap-1--tanpa-formulir) sebagai perubahan cakupan FR05. Tanpa site key, `pnpm release:build` menolak halaman kontak yang memuat formulir. Syarat formulir di atas tetap berlaku untuk Tahap 2.

## Hasil persiapan

- `pnpm release:build` membangun lalu memeriksa nama Worker, binding, site key, canonical, sitemap, robots, header, kode inline dan teks pratinjau. Daftar teks tidak menggantikan peninjauan naskah.
- `pnpm release:smoke` memeriksa situs setelah rilis. Lulus terhadap Worker lokal dengan origin contoh melalui transport yang dipetakan. **NOT VERIFIED** untuk HTTPS dan domain nyata.
- Latihan pemulihan membuktikan isi prospek identik, hak akses tetap tertutup dan pengiriman ulang tetap dikenali. [Prosedur dan temuan](DEPLOYMENT.md#backup-dan-pemulihan).
