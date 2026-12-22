# ADR 0006 · Notifikasi prospek · 23 Desember 2026

Batch 3C disetujui. Rencana FR12 dan T08 berikut mengikuti alur sinkron PRD.

1. Tambahkan RPC klaim dan hasil dengan batas hak akses. Uji konkurensi dan pemulihan di klaster sementara. Tidak ada migrasi jarak jauh.
2. Kirim lewat [Resend](https://resend.com/docs/api-reference/emails/send-email) hanya sesudah insert baru. Gunakan pesan teks berisi ID internal dan petunjuk dashboard MFA. Tunggu hasil terbatas waktu. Status sent berarti diterima API, bukan bukti masuk inbox.
3. Pisahkan kegagalan notifikasi dari respons prospek. Sediakan rekonsiliasi SQL dan perintah operator satu ID dengan nomor percobaan yang diharapkan. Uji memakai transport simulasi tanpa email eksternal.

[Kunci idempotensi](https://resend.com/docs/dashboard/emails/idempotency-keys) stabil selama retry. Perlindungan Resend berlaku 24 jam. Selalu periksa riwayat sebelum retry. Klaim pending berlaku dua menit untuk mencegah tumpang tindih. Nomor percobaan mencegah hasil terlambat menimpa percobaan baru. D04 dan D06 tetap menahan aktivasi inbox dan penyedia.
