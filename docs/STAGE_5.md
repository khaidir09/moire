# Stage 5 · Hardening

23 Desember 2026 · Dimulai atas permintaan pengguna sebelum gerbang Stage 3 dan Stage 4 terpenuhi. Basis 588bc22. Aktif di [staging](STAGING.md#stage-5--deployment-hardening-23-desember-2026), dengan pemeriksaan setelah login dikonfirmasi penguji. [Skenario Stage 3 yang ditunda](STAGE_3.md#status-gerbang-staging) dan [keputusan Stage 4](STAGE_4.md#yang-masih-diperlukan) tetap menahan rilis.

## Batch 5A · Header keamanan dan CSP

Satu sumber di `src/config/headers.ts` dipakai dua jalur. Build menulis `_headers` untuk aset statis. `src/middleware.ts` memasang header yang sama pada respons Worker (404 dan `/api/leads`), karena [Cloudflare tidak menerapkan `_headers` pada respons Worker](https://developers.cloudflare.com/workers/static-assets/headers/).

- CSP tanpa `unsafe-inline`. Skrip dan gaya selalu menjadi berkas terpisah. `pnpm staging:build` gagal jika HTML memuat skrip, gaya atau penangan peristiwa inline. Asal eksternal hanya `challenges.cloudflare.com` untuk skrip dan frame. Vendor baru wajib ditambahkan di sumber ini.
- Server dev tidak memasang CSP karena hot reload memakai gaya dan skrip inline. Uji CSP memakai hasil build.
- HSTS belum dipasang sampai domain produksi terverifikasi (D01).

**PASS lokal**: widget Turnstile asli dengan kunci uji publik Cloudflare, mode otomatis dan interaktif, tanpa pelanggaran CSP. CSP langsung ditegakkan di lokal, mode report-only tidak dipakai. **PASS staging** menurut konfirmasi penguji. Satu-satunya blokir yang dilaporkan adalah [skrip Cloudflare Web Analytics](STAGING.md#stage-5--deployment-hardening-23-desember-2026), yang memang belum disetujui.

## Batch 5B · Aksesibilitas

Temuan yang diperbaiki:

- Garis fokus putih tidak pernah berlaku karena gaya global mengalahkan utilitas Tailwind. Kontrasnya hanya 1:1 sampai 2,8:1 pada tombol di latar gelap, biru dan hijau. Kini minimal 3:1.
- Pesan kesalahan formulir memakai `aria-errormessage` yang tidak valid menurut axe. Kini memakai `aria-describedby` tanpa menghapus petunjuk isian.
- Judul privasi melebar melewati layar 320 px saat jarak teks diperbesar.

**PASS lokal** untuk aturan axe WCAG 2.2 AA pada halaman, menu terbuka, FAQ terbuka dan formulir salah isi. Penguji mengonfirmasi formulir staging berjalan di iPhone. **NOT VERIFIED** untuk pembaca layar dan Safari desktop.

## Batch 5C · Kinerja

Lighthouse 13.9.1, profil seluler bawaan, pratinjau lokal.

| Halaman            | Kinerja | Aksesibilitas | LCP    | CLS   |
| ------------------ | ------- | ------------- | ------ | ----- |
| /                  | 100     | 100           | 1,07 s | 0,005 |
| /layanan/          | 100     | 100           | 0,91 s | 0,024 |
| /layanan/strategi/ | 100     | 100           | 0,91 s | 0,040 |
| /tentang/          | 100     | 100           | 0,91 s | 0,021 |
| /kontak/           | 100     | 100           | 0,92 s | 0,013 |
| /privasi/          | 99      | 100           | 0,91 s | 0,063 |

Nilai adalah median tiga kali jalan, diukur sebelum favicon ditambahkan. SEO bernilai 63 pada pratinjau karena noindex yang disengaja. Pada build sementara dengan domain contoh, SEO bernilai 100 untuk beranda, kontak dan detail strategi (satu kali jalan).

Uji smoke menahan regresi: JavaScript ≤100 KiB dan total ≤800 KiB per halaman. Saat ini paling besar sekitar 4 KiB dan 36 KiB terkompresi, tidak termasuk Turnstile yang dimuat setelah tombol kirim ditekan. **NOT VERIFIED** untuk data lapangan dan p95 API di staging.

Favicon titik biru mengikuti penanda di header dan menghilangkan 404 `/favicon.ico`. Ganti setelah logo disetujui (D01).

## Batch 5D · Persetujuan pelacakan

FR10 dan T12. Tidak ada analitik, sehingga spanduk persetujuan tidak ditampilkan. Uji smoke memastikan halaman tidak memanggil pihak ketiga dan tidak menulis cookie atau penyimpanan lokal. Uji lokal tidak mencakup skrip yang disisipkan Cloudflare. Di staging skrip tersebut diblokir CSP. Skenario persetujuan diberikan **NOT VERIFIED** sampai D05 memutuskan analitik.

## Yang masih diperlukan

1. Pemeriksaan dengan satu pembaca layar, misalnya VoiceOver di iPhone.
2. D05, pendiri: keputusan analitik, termasuk Cloudflare Web Analytics, GA4 atau Clarity.
3. Sisa T05 serta T06, T07, T08 dan T10 di staging.
