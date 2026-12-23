# Pengamanan prospek · Batch 3C

Formulir tanpa kunci publik tetap dalam pratinjau. Kunci publik mengaktifkan pengiriman uji. Jangan mengisi binding lengkap pada lingkungan publik. Aktifkan penyedia hanya setelah persetujuan terpisah dan pengujian staging terbatas.

- Gunakan Worker secrets terpisah untuk tiap lingkungan. Jangan menaruh nilai privat dalam PUBLIC_, berkas konfigurasi, log atau laporan. WORKER_SMOKE hanya untuk pengujian lokal. Lihat [kontrak konfigurasi](API.md).
- Pastikan trafik berasal dari ingress Cloudflare yang menimpa CF-Connecting-IP. Hindari akses langsung ke origin serta subrequest dari Worker yang tidak tepercaya. Jangan gunakan X-Forwarded-For sebagai pengganti. Uji aturan jaringan bersama, IPv6 dan domain staging yang diizinkan widget.
- Batas lima percobaan berlaku setelah validasi skema. Permintaan rusak dan serangan terdistribusi tetap memerlukan mitigasi di tepi jaringan. Pastikan kuota dan biaya sebelum peluncuran. Lihat [masa hidup penghitung](DATABASE.md).
- T05 dan T14 di staging memerlukan fixture sintetis, token baru untuk setiap percobaan dan pengamatan baris oleh operator. Konfirmasi token kedaluwarsa, replay dan hostname salah tidak menambah prospek. Percobaan keenam harus menghasilkan 429 tanpa panggilan Siteverify atau insert. Periksa pemulihan kuota setelah pergantian jendela.
- Saat terjadi insiden, hentikan penerimaan melalui penonaktifan binding server, laporkan kepada penanggung jawab teknis lewat saluran privat dan rotasi rahasia yang terdampak. Rotasi rahasia HMAC mengatur ulang kuota. Gunakan ID permintaan, waktu, status dan kategori kesalahan untuk investigasi. Jangan menyalin data kontak atau token. Kontak eskalasi resmi masih menunggu konfirmasi.

## Pemeriksaan kontak 3E

Pastikan domain widget sesuai PUBLIC_SITE_URL dan kunci publik pada build sesuai rahasia di Worker lingkungan yang sama. Verifikasi izin skrip dan frame challenges.cloudflare.com saat menguji CSP. Tanpa JavaScript atau jika widget terblokir, tidak ada pengiriman. D04 masih menahan kanal kontak alternatif. D05 menahan pemrosesan data pengunjung sesungguhnya.

`pnpm test:contact` membuat klaster PostgreSQL privat dengan migrasi proyek. Chromium memakai skrip widget sintetis melalui intersepsi Playwright. Untuk menguji penyimpanan, Playwright meneruskan POST ke handleLead di Node dengan origin dan IP sintetis. Transport uji memanggil fungsi SQL nyata sebagai service_role serta menyimulasikan Siteverify dan Resend. Skenario kegagalan antarmuka menyimulasikan kode HTTP. Skenario tanpa binding memanggil Worker lokal secara langsung. Tidak ada sakelar HTTP untuk melewati proteksi server. Verifikasi staging melalui jaringan masih diperlukan.

## Header keamanan

Ubah CSP dan header lain hanya di `src/config/headers.ts`. Lihat [Stage 5](STAGE_5.md#batch-5a--header-keamanan-dan-csp).
