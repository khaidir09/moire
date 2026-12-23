# Layanan internal · Batch 2B

Mengikuti ADR 0002 dan ADR04 PRD. Urutan implementasi dan verifikasi adalah katalog, detail statis dan pemulihan 404. Pertahankan tipografi Manrope dan palet beranda. Katalog menyandingkan masalah dan layanan, detail memisahkan hasil dari batas pekerjaan.

Satu berkas JSON per layanan di src/content/services. Gunakan nama berkas sebagai slug kebab-case unik. Isi order, title, description, problem, deliverables, exclusions, steps dan draft sesuai src/content.config.ts. Gunakan draft true untuk menyembunyikan entri dari semua halaman. Nilai false hanya memasukkan usulan ke pratinjau internal. Tinjau melalui Git dan jalankan pnpm check, pnpm build dan pnpm smoke (FR03, FR07, T01, T02, T13). Jangan terbitkan sebelum persetujuan PM dan Kreatif serta gerbang rilis PRD.
