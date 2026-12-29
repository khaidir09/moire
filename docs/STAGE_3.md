# Batch 3F · Audit Stage 3 · 23 Desember 2026

**Keputusan audit lokal 3F — tahan aktivasi.** Persetujuan 3E mencakup dasar audit. Gerbang Stage 3 di [MASTER_PRD](../MASTER_PRD.md) membutuhkan sembilan hasil lulus di staging. Saat ini 0/9 terverifikasi. Tidak ada migrasi jarak jauh, perubahan binding, pengiriman email nyata atau deployment.

## Batas dan hasil pemeriksaan

Basis HEAD `9e1d538` hanya melacak .gitattributes dan MASTER_PRD.md. Hasil berikut mencakup berkas kerja yang belum dilacak. Checkout HEAD tidak dapat mereproduksi hasil ini. Acuan desain adalah ADR 0003–0007. Audit tidak mengubah keputusan tersebut.

| Perintah                                            | Hasil lokal                                                                                                                                                             |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`, `pnpm check`                           | Lulus, Astro 0 galat, peringatan dan hint                                                                                                                               |
| `pnpm test`                                         | 42/42                                                                                                                                                                   |
| `pnpm test:db`                                      | Tiga migrasi di PostgreSQL sementara, konkurensi, hak akses, kuota dan pemulihan notifikasi lulus                                                                       |
| `pnpm build`, `pnpm smoke`                          | Build lulus, 23/23                                                                                                                                                      |
| `pnpm test:contact`                                 | 4/4 Chromium                                                                                                                                                            |
| `gitleaks dir --redact /tmp/scan3f.yt1SY7rW/source` | v8.30.1, checksum sesuai CI, nol temuan pada salinan sumber dari `git ls-files -co --exclude-standard`. Tidak mencakup riwayat, berkas diabaikan atau konfigurasi cloud |
| `pnpm audit --audit-level high`                     | **Gagal**, exit 1, 2 high dan 7 moderate                                                                                                                                |

Sandbox awal menolak spawn proses dan soket lokal. Unit, PostgreSQL, build dan kontak lulus setelah dijalankan ulang di luar sandbox. CI jarak jauh belum diverifikasi.

**Penghambat CI saat 3F (ditangani di 3G).** Lockfile memuat domutils 3.2.2 melalui Astro → svgo → css-select. Registry melaporkan [removeSubsets](https://github.com/advisories/GHSA-42h4-gpjh-8xhf) dan [getFeed](https://github.com/advisories/GHSA-67qx-9g9r-35qr), keduanya diperbaiki mulai 4.1.0. Belum ada bukti fungsi itu menerima input prospek. Engineering perlu meninjau jalur dependensi dan tujuh temuan sedang, memperbarui rantai paket yang kompatibel dalam perubahan terpisah, lalu mengulang audit dan CI tanpa menurunkan ambang.

## Integrasi dan keamanan

- FR05/FR11/FR13. Formulir memerlukan kunci publik saat build. Rute `src/pages/api/leads.ts` memanggil `handleLead` dan `createGate`. Handler memeriksa metode, origin, JSON, batas aliran 8192 byte dan skema. Respons memakai no-store dan nosniff. Gunakan [payload API](API.md) dengan `website-otomasi`. Contoh PRD `website-development` tidak sesuai enum aktif dan akan menghasilkan 422. Selaraskan contoh melalui persetujuan perubahan PRD.
- `src/server/protection.ts` mengharuskan konfigurasi email juga sebelum penyimpanan aktif. Konfigurasi tidak lengkap menghasilkan 503 untuk isian valid. Hilangnya kunci widget pada build hanya menutup UI. Binding server lengkap tetap membuka jalur POST dengan verifikasi. Batasi akses ke seluruh host termasuk API dan alamat alternatif sejak awal.
- Kuota RPC berbasis HMAC dan jendela waktu mendahului Siteverify. Periksa ingress tepercaya untuk CF-Connecting-IP, origin HTTPS, hostname dan action lead_submit. Permintaan rusak sebelum validasi tidak mengonsumsi kuota. Periksa mitigasi tepi dan jaringan bersama sesuai [SECURITY](SECURITY.md).
- FR12. Setelah commit, gagal kirim email tetap memungkinkan sukses. Log aplikasi untuk kegagalan notifikasi memakai requestId dan kategori. Periksa juga log platform. Operator harus memeriksa antrean karena proses bisa terputus sebelum log tercatat. Ikuti [RUNBOOK](RUNBOOK.md) sebelum retry.
- Bukti browser sukses memakai handler Node, SQL nyata lewat peran lokal dan penyedia simulasi. Smoke Worker mencakup jalur penolakan dan fixture dev. Rantai Worker → PostgREST → penyedia nyata belum diuji.

## Matriks ketertelusuran

Semua baris berstatus **belum diuji di staging**. Jalur bukti relatif terhadap `tests/`. Untuk tiap ID catat revisi, lingkungan, waktu, pemeriksa, hasil aktual dibanding harapan, requestId bila ada, selisih jumlah baris dan bukti tersanitasi. Gunakan data sintetis dan token baru kecuali saat menguji replay. Pisahkan jendela kuota agar 429 tidak menutupi kasus lain.

| ID  | Bukti lokal lulus                                                                                 | Syarat lulus staging                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T03 | contact/submit.spec.ts, unit/storage.test.ts                                                      | Kirim lewat widget nyata, 201, satu baris tetap terbaca oleh operator, UI sukses setelah konfirmasi                                                                |
| T04 | unit/leads.test.ts, integration/leads.spec.ts                                                     | Kontak kosong atau tidak valid 422, body lebih dari 8192 byte 413, nol insert                                                                                      |
| T05 | unit/protection.test.ts, integration/leads.spec.ts                                                | Origin asing, token salah, kedaluwarsa, replay, hostname atau action salah ditolak 403, nol insert                                                                 |
| T06 | database/run.sh menghasilkan 1 created dan 9 retry, contact/submit.spec.ts menguji respons hilang | UUID sama secara paralel dalam kuota menghasilkan satu 201, sisanya 200, satu baris dan satu notifikasi. Ubah payload dengan UUID sama untuk 409                   |
| T07 | unit/storage.test.ts, contact/submit.spec.ts memakai simulasi 503                                 | Gangguan RPC penyimpanan terkontrol menghasilkan 503 tanpa sukses palsu. Isian bertahan, pulihkan layanan dan ulangi dengan UUID sama sampai tepat satu baris      |
| T08 | database/notifications.sql, unit/operator.test.ts, contact/submit.spec.ts                         | Tolak email setelah insert, 201 tetap berlaku, failed atau pending terlihat, rekonsiliasi dan retry operator sesuai runbook hingga sent tanpa duplikasi            |
| T09 | database/access.sql, limits.sql, notifications.sql                                                | Lewat Data API dengan akses anon, baca, ubah, hapus dan RPC privat ditolak atau tidak menjangkau data. Operator memastikan baris uji utuh                          |
| T10 | database/access.sql menyimpan string sebagai teks, integration/leads.spec.ts, Gitleaks            | Periksa tampilan operator, UI, log, email dan bundle. Tidak ada eksekusi, perubahan SQL tak diinginkan, kebocoran data atau rahasia. Pindai ulang kandidat         |
| T14 | database/run.sh menghasilkan 5 izin dan 5 blokir, unit/protection.test.ts                         | Dalam satu jendela 600 detik dan alamat sama, percobaan keenam 429 dengan Retry-After sebelum Siteverify atau insert. Periksa pemulihan setelah pergantian jendela |

## Urutan aktivasi yang diusulkan

1. **Kandidat lokal — lihat pembaruan 3G.** Engineering menyelesaikan audit dependensi, memastikan sumber, migrasi, lockfile dan workflow masuk revisi yang ditinjau tanpa rahasia. Jalankan CI termasuk instalasi terkunci dan pemindaian pada revisi tersebut.
2. **Staging tertutup — menunggu D06.** Engineering konfirmasi akun, region, biaya, kuota, domain uji, pembatasan akses, proyek dan rahasia terpisah, operator ber-MFA serta inbox uji. Setelah izin staging, uji penolakan akses luar dan Worker tanpa binding. Pastikan fixture dev tidak tersedia, HTTPS, CSP report-only untuk widget, kebijakan frame, referrer, permissions, nosniff dan log tanpa detail sensitif. HSTS setelah verifikasi domain.
3. **Database staging — tiga migrasi dan T09 lulus.** Lihat [hasil staging](STAGING.md). Backup dan uji pemulihan masih perlu diverifikasi sebelum menerima data nyata.
4. **Integrasi sintetis — menunggu izin aktivasi penyedia.** Siapkan pengirim terverifikasi, inbox uji, versi pemberitahuan uji, pasangan kunci widget dan origin yang konsisten. Aktifkan binding lengkap hanya di staging tertutup. Jalankan seluruh matriks, periksa monitoring dan dokumentasikan persetujuan hasil. Jika gagal, hentikan aktivasi, tutup akses, nonaktifkan binding server, rekonsiliasi baris dan pulihkan Worker kompatibel bila perlu. Jangan membalik migrasi secara destruktif.
5. **Pengunjung nyata — tetap ditahan.** D04 memerlukan PM menetapkan WhatsApp resmi (FR06), inbox, penanggung jawab dan SLA. D05 memerlukan pendiri menyetujui pemberitahuan, retensi, vendor dan persetujuan analitik. Tetapkan kontak eskalasi serta uji pemulihan. Bukti Stage 3 tetap terpisah dari D01–D03, tahap lanjutan dan persetujuan produksi pendiri.

## Batch 3G

23 Desember 2026 · HEAD dasar `9e1d538`. Kandidat lokal berisi 83 berkas di indeks, termasuk 81 tambahan terhadap HEAD dari seluruh tahap. Tidak ada commit atau push. `git checkout-index --all --prefix="$d/"` mengekspor indeks ke direktori sementara kosong. Validasi memakai Node 22.23.5 dan pnpm 12.30.1 dengan cache lokal tersedia.

**PASS keamanan lokal.** [ADR 0008](adr/0008-dependencies.md) membatasi override pada SVGO 4.1.0. Setelah `pnpm install --no-frozen-lockfile`, `pnpm why domutils` dan `pnpm why css-what` menunjukkan domutils 4.1.2 melalui css-select 7.0.0 serta css-what 8.1.0 pada kedua jalur. Sembilan temuan 3F hilang tanpa pengecualian audit. Uji baru `tests/unit/svgo.test.mjs` memeriksa penerapan gaya pada elemen yang cocok dan mempertahankan elemen lain. Override lintas versi mayor tetap memerlukan tinjauan saat upgrade.

| Pemeriksaan kandidat                                                                | Hasil                                                      |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `git diff --cached --check`, `gitleaks dir --redact .` pada ekspor untuk pemindaian | PASS, nol temuan rahasia                                   |
| `pnpm install --frozen-lockfile`, `pnpm audit --audit-level high`, `pnpm audit`     | PASS, nol kerentanan diketahui                             |
| `pnpm format:check`, `pnpm lint`, `pnpm check`, `pnpm exec tsc --noEmit`            | PASS                                                       |
| `pnpm test`, `pnpm test:db`, `pnpm build`                                           | PASS, 43/43 unit, tiga kelompok PostgreSQL, build berhasil |
| `pnpm exec playwright install chromium`, `pnpm smoke`, `pnpm test:contact`          | PASS, 23/23 smoke dan 4/4 kontak                           |

**NOT VERIFIED** untuk runner GitHub, instalasi paket OS dengan --with-deps, unggah artefak dan staging. Chromium memakai dependensi OS yang sudah tersedia. Setelah pengujian, hanya README dan laporan ini diperbarui lalu format dan pemindaian diulang. Tinjau kandidat sebelum commit dan jalankan CI jarak jauh pada revisi yang disetujui. D04–D06 dan seluruh bukti staging tetap terbuka.

## Batch 3I · Bagian pertama

23 Desember 2026 · [Bukti CI dan audit kesiapan](STAGING.md). Main lokal disinkronkan ke commit merge `666272b`. CI GitHub terverifikasi pada revisi tersebut. Pengujian lokal 3I lulus 46/46, termasuk pemeriksaan templat dan penolakan masukan tidak valid. T03–T10 dan T14 tetap menunggu verifikasi staging.

## Batch 3I · Bagian kedua

23 Desember 2026 · PASS lokal untuk pemeriksaan format, lint, Astro, TypeScript, 48/48 unit, build biasa dan staging terpisah, 23/23 smoke dan 4/4 kontak. Workerd, Chromium dan PostgreSQL sementara berjalan lokal. Pengujian pengalihan Access menggunakan simulasi. [Aktivasi Cloudflare](STAGING.md#batch-3i-bagian-kedua--cloudflare-access) sudah mencapai tahap verifikasi konfigurasi Access melalui API. Worker dan DNS sudah aktif. [Pengujian anonim](STAGING.md#bukti-deployment-dan-pengujian-23-desember-2026) lulus 6/6. Uji identitas dan integrasi belum terverifikasi. CI revisi ini belum dijalankan di GitHub.

## Batch 3I · Bagian ketiga dan keempat

23 Desember 2026 · [Catatan staging](STAGING.md) mencakup ketiga migrasi Supabase, hasil T09 dan aktivasi integrasi sintetis. Penguji mengonfirmasi penerimaan email dari uji backend. Setelah perbaikan interaksi Turnstile, 5/5 tes formulir lokal lulus dengan penyedia simulasi. Pengiriman dari browser berizin dengan widget asli masih perlu diuji ulang.

## Status gerbang staging

23 Desember 2026 · **4/9 lulus, T05 sebagian. Gerbang Stage 3 belum terpenuhi.** Status ini menggantikan hitungan 0/9 pada audit 3F.

| ID           | Status staging                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| T03          | PASS, [uji browser dan satu baris baru](STAGING.md#uji-end-to-end-browser-23-desember-2026)                     |
| T09          | PASS, [uji Data API](STAGING.md#batch-3i-bagian-ketiga--supabase-staging)                                       |
| T04, T14     | PASS, [uji jaringan dan nol insert](STAGING.md#uji-penolakan-dan-batas-laju-23-desember-2026)                   |
| T05          | SEBAGIAN, origin asing dan token salah lulus. Token kedaluwarsa, replay, hostname dan action salah NOT VERIFIED |
| T06–T08, T10 | NOT VERIFIED                                                                                                    |

**Ditunda atas permintaan pengguna, 23 Desember 2026.** Sisa T05 serta T06, T07, T08 dan T10 belum diuji di staging. Penundaan ini tidak meluluskan gerbang. Semuanya wajib lulus sebelum rilis atau menerima data nyata.

T06 dan T05 untuk token kedaluwarsa, replay dan action salah dapat dijalankan dengan `scripts/staging-duplicates.js`. Tempel skrip di konsol halaman kontak staging, tutup DevTools, lalu klik Mulai. Skrip lulus uji lokal dengan SQL nyata dan penyedia simulasi. Uji ini menambah satu prospek sintetis dan mengirim satu email ke inbox uji.
