# ADR 0005 · Proteksi prospek · 23 Desember 2026

Batch 3B disetujui. Urutan 3C untuk T05, T07, T14 dan T10.

1. Uji migrasi tambahan hanya di PostgreSQL sementara. Satu tabel bisnis tetap leads. Tabel teknis privat menyimpan penghitung sementara tanpa relasi ke prospek. Binding [Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) hanya menerima 10 atau 60 detik.
2. Validasi binding Worker dan origin HTTPS. Setelah validasi payload, batasi lima percobaan per jendela tetap 600 detik UTC, termasuk retry dan token gagal. Dua jendela bersebelahan dapat mengizinkan sepuluh percobaan di sekitar batas. Gunakan hanya [CF-Connecting-IP](https://developers.cloudflare.com/fundamentals/reference/http-headers/) dari ingress Cloudflare tepercaya. HMAC-SHA-256 dengan rahasia tersendiri dan nomor jendela mencegah korelasi langsung antarperiode.
3. Panggil [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) sebelum capture. Wajib hostname sesuai domain dan action lead_submit. Gagal tertutup saat konfigurasi atau penyedia bermasalah. Uji respons penyedia dengan simulasi, lalu regresi Worker. Tanpa deployment atau aktivasi formulir.

Asumsi jendela tetap perlu dievaluasi di staging, termasuk risiko jaringan bersama. D01, D04–D06 tetap terbuka.
