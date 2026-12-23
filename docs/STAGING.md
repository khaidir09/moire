# Batch 3I · Staging terbatas

23 Desember 2026 · **Integrasi sintetis staging aktif di balik Cloudflare Access. Lihat bagian keempat.** [PR #1](https://github.com/khaidir09/moire/pull/1) digabung pada 09.46 WITA. Job verify lulus untuk [push](https://github.com/khaidir09/moire/actions/runs/51217752133) dan [PR](https://github.com/khaidir09/moire/actions/runs/51217782497) pada `75efbd7`. Seluruh langkah [CI main](https://github.com/khaidir09/moire/actions/runs/51221631858) lulus pada `666272b825b1d877667208aa9e53ec692eabc9fa`. Artefak playwright-report tersedia saat pemeriksaan. Hasil ini berlaku untuk basis 3I. GitHub masih melaporkan main tanpa proteksi. Disarankan mewajibkan PR dan job verify.

## Pemeriksaan lokal tanpa kredensial

Jalankan dari root proyek. Simpan berkas kerja di luar repo agar alamat uji dan identitas proyek tidak ikut terpublikasi.

```sh
input=$(mktemp)
pnpm --silent staging:check --template > "$input"
echo "$input"
# Isi enam kolom pada berkas tersebut, lalu jalankan di shell yang sama
pnpm --silent staging:check < "$input"
```

Gunakan bagian build dan worker pada tabel di bawah. Perintah memeriksa origin HTTPS, format URL Supabase, versi privasi, alamat email dan keberadaan site key. Kolom tambahan termasuk rahasia ditolak. Kode keluar 1 menandakan masukan tidak valid. Templat kosong memang harus gagal. Pemeriksaan berjalan offline dan tidak memuat berkas ke aplikasi.

## Hasil audit dan keputusan yang masih diperlukan

- **D06, Engineering** — tetapkan pemilik, region, anggaran dan kuota. Catat nama Worker terpisah, hostname, penguji Access dan referensi proyek Supabase staging. Konfigurasi saat ini memakai nama dasar agency-web. WORKER_SMOKE hanya untuk pengujian lokal.
- **Cloudflare** — verifikasi pembatasan semua jalur pada langkah 1–2 di bawah sebelum memasang binding. Widget kosong hanya mengubah UI. API membaca konfigurasi runtime secara terpisah.
- **Supabase** — tetapkan backup dan persetujuan migrasi. Uji RLS dan hak akses dengan peran nyata sebelum mengizinkan penyimpanan.
- **Turnstile dan Resend** — cocokkan hostname dengan pasangan kunci, verifikasi domain pengirim dan setujui inbox sintetis. Validator lokal tidak membuktikan kepemilikan, isolasi staging, keabsahan kunci atau pengiriman.
- **D04 dan D05** — konfirmasi kontak, SLA, privasi dan retensi sebelum menerima pengunjung nyata. T09 telah lulus di staging. Lihat bagian ketiga.

## Arsip Batch 3H · Kondisi sebelum PR

23 Desember 2026 · [ADR 0009](adr/0009-staging.md) · **Aktivasi ditahan**. Belum ada perubahan infrastruktur. Templat tidak menerapkan kontrol akses.

### Kandidat dan GitHub Actions

- **PASS**. Pohon awal 3G `1c2a7a29ad3a9bbc4622902b9ea829c3fa391761` cocok. `git ls-remote --symref origin HEAD refs/heads/main` dan API cabang menunjukkan basis `9e1d5383c3f0944a699704b210670335a12f59eb`. Kandidat 3H menambahkan pemeriksaan TypeScript ke job verify, templat, pengujian dan dokumentasi. Usulan pesan commit untuk seluruh indeks adalah `feat: prepare Astro marketing site and protected lead integration for staging review`.
- **Risiko publikasi**. Saat pemeriksaan, `gh repo view` menunjukkan repositori publik. Cabang main tidak dilindungi dan API aturan cabang mengembalikan daftar kosong. Push cabang fitur juga memublikasikan kode. Tinjau hak publikasi seluruh isi termasuk PRD, dokumen, migrasi dan artefak. Setelah diizinkan, gunakan cabang tinjauan dan PR. Sarankan proteksi main dan pemeriksaan wajib verify setelah job tersedia.
- **PASS pin**. `git ls-remote` pada repositori resmi masing-masing mencocokkan seluruh SHA di [ci.yml](../.github/workflows/ci.yml) dengan tag checkout v7.0.1, setup-node v7.2.0 dan upload-artifact v7.0.2. Workflow berjalan pada push dan pull_request, hanya meminta contents read, tidak memakai rahasia penyedia dan tidak melakukan deploy. Gunakan fixture sintetis karena laporan Playwright diunggah selama tujuh hari.
- **NOT VERIFIED**. `gh api` untuk actions/workflows dan actions/runs menunjukkan nol workflow dan nol run di remote. Endpoint actions/permissions dan actions/permissions/workflow mengembalikan 403 untuk token saat ini. Status Actions tidak dapat disimpulkan. Pemilik perlu memastikan kebijakan mengizinkan Actions, tiga action yang dipatok dan runner Ubuntu 24.04. Sesudah push yang disetujui, cocokkan SHA head pada run push, periksa job verify, log, laporan dan hasil PR sebelum merge. Jangan menaruh rahasia staging dalam job PR.

## Pemetaan konfigurasi

[Templat kosong](staging.example.json) adalah inventaris untuk operator. Jangan mengisinya di Git atau mengimpornya ke aplikasi. Gunakan pengaturan terpisah per lingkungan. Jangan aktifkan WORKER_SMOKE, GA atau Clarity.

| Kelompok | Target dan syarat sebelum aktivasi                                                                                                                                                                                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| build    | PUBLIC_TURNSTILE_SITE_KEY dibaca saat build halaman kontak. Biarkan kosong untuk pratinjau. Untuk uji terintegrasi gunakan site key khusus hostname staging dan build ulang.                                                                                                                                                         |
| worker   | PUBLIC_SITE_URL adalah origin HTTPS staging, dibaca saat runtime meski berawalan PUBLIC_. SUPABASE_URL harus menunjuk proyek staging https://&lt;ref&gt;.supabase.co. LEAD_PRIVACY_VERSION berisi versi uji 1–64 karakter. LEAD_FROM_EMAIL adalah pengirim terverifikasi dan LEAD_NOTIFICATION_EMAIL hanya inbox uji yang disetujui. |
| secrets  | Simpan SUPABASE_SERVICE_ROLE_KEY proyek staging, TURNSTILE_SECRET_KEY pasangan widget, LEAD_RATE_SECRET acak minimal 32 karakter dan RESEND_API_KEY terbatas sebagai empat rahasia Worker berbeda. Jangan masukkan dalam build, log atau laporan.                                                                                    |

## Urutan verifikasi setelah otorisasi

1. **D06**. Catat pemilik, anggaran, kuota, region dan identitas proyek tanpa nilai rahasia. Siapkan Worker staging terpisah. Jangan gunakan nama Worker dasar sebagai target tanpa memverifikasi akun dan lingkungan. Batasi host dengan Cloudflare Access untuk penguji berizin saja. Tutup akses langsung dan URL alternatif termasuk workers.dev dan preview.
2. **Tanpa binding**. Verifikasi dari sesi anonim bahwa halaman dan POST /api/leads tidak mencapai aplikasi. Dari sesi berizin periksa HTTPS, header, noindex, ketiadaan /__probe dan /sistem-visual, mode pratinjau dan 503 untuk POST valid seorigin tanpa konfigurasi. Hentikan bila ada jalur publik. Noindex dan kunci widget kosong tidak mengamankan API.
3. **Database dan penyedia**. Ikuti [urutan migrasi dan matriks](STAGE_3.md) dengan izin terpisah, backup dan T09 sebelum jalur tulis. Setelah izin integrasi sintetis, cocokkan endpoint, ingress IP, hostname dan action lead_submit. Periksa CSP report-only untuk widget serta SPF/DKIM dan inbox uji. Pasang binding lengkap terakhir karena API dapat aktif terlepas dari mode UI.
4. **Gerbang Stage 3**. Uji ulang T03–T10/T14 melalui jaringan. Catat revisi, waktu, pemeriksa dan bukti tersanitasi per ID. Saat gagal, blokir akses, nonaktifkan binding server, pulihkan Worker kompatibel dan lakukan [rekonsiliasi](RUNBOOK.md). Jangan otomatis membalik migrasi. D04 dan D05 tetap diperlukan untuk pengunjung nyata.

## Batch 3I bagian kedua · Cloudflare Access

**Status 23 Desember 2026** — Aplikasi self-hosted Moire staging dan kebijakan khusus penguji telah dibuat. Token terbatas berhasil memverifikasi domain tim serta dua aplikasi lama pada hostname berbeda. Inventaris akun dan zona setelah perubahan sama, masing-masing tiga aplikasi. Kedua aplikasi lama dan tunnel tidak diubah.

Pembacaan ulang API mengonfirmasi satu tujuan pada seluruh hostname staging, satu kebijakan Allow untuk satu alamat email yang disetujui, login Cloudflare saja, sesi satu jam pada aplikasi dan kebijakan, serta tanpa bypass preflight. Sebelum deployment, hostname dan wildcard zona tidak memiliki rekaman DNS.

### Bukti deployment dan pengujian 23 Desember 2026

Sekitar 11.10 WITA, Worker `agency-web-staging` versi `e0e7f0c1-38f9-4937-97d5-afba245675cf` aktif dari build lokal cabang review/stage-3i berbasis 666272b dengan perubahan belum di-commit. Wrangler memakai konfigurasi lokal sementara di `.cloudflare/moire-staging.json` karena CLI tidak mendeteksi bundel Astro secara otomatis. Main module `bundle/entry.mjs` dan semua modul mjs diunggah tanpa bundling ulang bersama direktori assets dari `.cloudflare/output/v1/workers/default`. Hanya ASSETS yang terikat. Domain khusus dipasang terpisah setelah pemeriksaan Access dan penutupan URL alternatif. API mengonfirmasi satu domain aktif, satu rekaman AAAA melalui proksi dan preview nonaktif.

| Pemeriksaan                                    | Hasil                                                                                                 |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| HTTPS anonim melalui pnpm staging:access       | 6/6 dialihkan ke login tim, termasuk CSS, kontak dan POST /api/leads                                  |
| HTTP beranda, HTTPS beranda, halaman login     | 301 ke HTTPS, 302 ke tim Access, 200 pada halaman login                                               |
| GET anonim /layanan/, /privasi/ dan /api/leads | 302 ke login Access                                                                                   |
| workers.dev dan URL versi                      | Keduanya 404, pengaturan keduanya nonaktif                                                            |
| Salinan lokal bundel melalui Wrangler          | Beranda dan kontak 200 dalam mode pratinjau, /__probe dan /sistem-visual 404, POST sintetis valid 503 |

Pengujian salinan lokal tidak membuktikan respons setelah autentikasi di staging. Pengguna mengonfirmasi login berhasil dan situs staging dapat dibuka pada 23 Desember 2026. Penolakan identitas lain dan log Access masih perlu diverifikasi. Jangan pasang binding integrasi sebelum pemeriksaan selesai.

Sesi OAuth Wrangler sebelumnya tidak menampilkan inventaris lengkap. Untuk pemeriksaan selanjutnya, gunakan token terbatas di luar repo. Jangan simpan email penguji, ID akun, token atau URL otorisasi dalam repositori.

### Build lokal

Jalankan `pnpm staging:build`. Perintah ini hanya membangun dan memeriksa artefak lokal. Nama Worker adalah `agency-web-staging`. Pemeriksa menolak domain, pemicu, binding selain ASSETS, widget aktif dan nama Worker yang keliru. Build biasa tetap memakai agency-web. Kedua build menonaktifkan workersDev dan previewUrls, sesi KV dan binding Images. Optimasi gambar dilakukan saat build. Jangan gunakan hasil build biasa untuk staging. Build berikutnya menimpa direktori keluaran.

Konfigurasi lokal tidak mencabut akses ke deployment lama. Periksa [pengaturan Worker](https://developers.cloudflare.com/cf/projects/cloudflare-config/) serta [URL versi](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/) di akun tujuan.

### Urutan aktivasi terbatas

1. Jika sesi berakhir, autentikasi lokal dengan `pnpm exec wrangler login --device`, lalu cocokkan `pnpm exec wrangler whoami` dengan akun D06. Pastikan izin untuk Zero Trust Access, Workers dan zona. Periksa apakah nama Worker, DNS atau hostname sudah digunakan. Jangan menimpa layanan lain.
2. Sebelum menghubungkan domain, buat [aplikasi Access self-hosted](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/) untuk satu hostname staging tanpa path. Buat satu kebijakan Allow dengan Include → Emails untuk alamat penguji yang disetujui. Pilih penyedia identitas yang disetujui. Usulan masa sesi satu jam. Hindari Everyone, Bypass, pengecualian path publik dan aplikasi lain yang lebih spesifik. Uji kebijakan untuk identitas di dalam dan di luar daftar.
3. Setelah kebijakan aktif, gunakan Worker baru tanpa integrasi dan hubungkan hanya hostname tersebut. Pastikan tidak ada rute wildcard, workers.dev, URL versi, preview cabang, domain alternatif atau service binding masuk. Periksa ulang pengaturan sesudah setiap deployment. Build lokal tidak memasang kebijakan ini.
4. Dari mesin tanpa sesi Access, gunakan build yang sama dengan deployment. Ganti kedua contoh di bawah dengan origin dan domain tim yang sudah dikonfirmasi.

```sh
pnpm staging:access https://staging.example.org tim-contoh.cloudflareaccess.com
```

Pemeriksaan mengirim GET untuk beranda, kontak, satu CSS dari build, /__probe dan /sistem-visual, lalu POST JSON kosong ke /api/leads. Tidak ada cookie atau pengalihan yang diikuti. Hanya pengalihan ke login tim yang diharapkan diterima. HTTP 403, kegagalan DNS atau login langsung ke IdP perlu diperiksa manual. Jangan melonggarkan kebijakan agar tes lulus.

5. Cocokkan hasil dengan log Access. Uji login penguji berizin dan identitas di luar daftar secara terpisah. Pastikan penguji berizin melihat pratinjau, kedua jalur khusus dev memberi 404 dan POST sintetis valid memberi 503. Periksa URL alternatif dari sesi anonim. Catat waktu, revisi, hasil dan pemeriksa tanpa cookie, token atau URL login lengkap.
6. Jika aplikasi dapat diakses tanpa izin, lepas rute atau domain Worker dahulu, pertahankan Access dan verifikasi ulang penutupan. Tahan integrasi hingga seluruh jalur lulus.

## Batch 3I bagian ketiga · Supabase staging

23 Desember 2026 · **Migrasi lokal, migrasi staging dan T09 lulus.** PostgreSQL 16 sementara lulus `pnpm test:db` untuk ketiga migrasi, termasuk konkurensi, RLS, hak akses, pembatasan dan notifikasi. Login Cloudflare Access terpisah dari sesi Supabase CLI.

Proyek Free terpisah `moire-staging` di Singapura memakai PostgreSQL 17.12. CLI menandai cabang utama proyek ini sebagai production. Cocokkan referensi dengan dashboard sebelum menjalankan perintah. Inventaris awal menunjukkan skema aplikasi kosong dan nol pengguna Auth. Tidak ada dump sebelum migrasi atau uji pemulihan. Verifikasi backup dan pemulihan sebelum menyimpan data nyata.

Ketiga versi 20261223000100, 20261223000200 dan 20261223000300 cocok dengan riwayat remote. Simulasi ulang tidak menemukan migrasi tertunda. Pemeriksaan SQL lulus untuk RLS dan hak akses.

T09 melalui Data API menghasilkan delapan 401 untuk anon dan delapan 403 untuk authenticated, semuanya SQLSTATE 42501. Cakupan per peran meliputi SELECT, INSERT, UPDATE, DELETE serta empat RPC. Dengan service_role, capture_lead menghasilkan created lalu retry untuk input identik setelah pengujian. Setelah pembersihan, leads, attempts dan auth.users masing-masing berisi nol baris. Binding Worker tetap nonaktif.

### Prosedur untuk proyek staging kosong

1. Jalankan `npx supabase login` lalu `npx supabase projects list`. Cocokkan organisasi, region dan referensi proyek staging terisolasi. Pastikan cadangan dan prosedur pemulihan sesuai [DATABASE](DATABASE.md).
2. Jalankan `npx supabase link --project-ref "$STAGING_PROJECT_REF"`, lalu `npx supabase migration list --remote` dan `npx supabase db push --remote --dry-run`. Untuk proyek kosong hanya boleh muncul 20261223000100, 20261223000200 dan 20261223000300 secara berurutan. Hentikan jika riwayat menyimpang atau objek sudah ada tanpa riwayat.
3. Setelah target dan tinjauan SQL terkonfirmasi, jalankan `npx supabase db push --remote` dan periksa ulang riwayat. Jangan menerapkan draf. Jalankan [pemeriksaan baca saja](../tests/database/verify-staging.sql) di SQL Editor proyek yang sama sebagai operator. Pemeriksaan ini juga dijalankan pada klaster lokal sebelum pengujian data.
4. Uji T09 melalui Data API memakai peran anon dan authenticated sesuai [DATABASE](DATABASE.md). Jangan menjalankan skrip fixture lokal di staging. Pertahankan Worker tanpa binding integrasi sampai pemeriksaan Access dan database selesai.

## Batch 3I bagian keempat · Integrasi sintetis

23 Desember 2026 · Versi kandidat `964dd544-51a1-42c6-8570-34162d7962f4` terunggah tanpa trafik. Saat kandidat pertama dibuat, versi pratinjau bagian kedua menerima 100% trafik. workers.dev dan URL versi nonaktif. Enam permintaan anonim dialihkan ke Access. Penolakan identitas di luar daftar dan log Access masih perlu diverifikasi.

Widget Managed dibatasi ke hostname staging. Untuk membangun kandidat, sediakan hanya site key publik melalui PUBLIC_TURNSTILE_SITE_KEY dan jalankan `pnpm staging:integration`. Jangan memakai hasil build ini untuk produksi. Cloudflare mengonfirmasi tiga binding secret_text pada kandidat untuk Supabase, Turnstile dan pembatasan. Versi privasi sintetis adalah `staging-2026-12-23`.

Kandidat pertama tidak memiliki Resend. Jangan gunakan versi ini untuk deployment.

Tes unit lulus 48/48 dan formulir lokal lulus 4/4 dengan PostgreSQL sementara serta simulasi penyedia. Uji staging masih menunggu sesi Access berizin, verifikasi Turnstile lewat browser, respons 201, satu lead sintetis, status notifikasi dan konfirmasi penerimaan di inbox uji.

### Aktivasi terbatas 23 Desember 2026

Versi `3ed96689-191f-45a7-b166-3c705654a8cb` menerima 100% trafik agency-web-staging. Empat rahasia penyedia dan pembatasan serta alamat penerima disimpan sebagai secret_text. Empat binding teks berisi origin, URL Supabase, versi privasi uji dan pengirim. Penerima diambil dari satu-satunya aturan email Allow. Enam pemeriksaan anonim lulus sebelum dan sesudah deployment. URL versi dan workers.dev tetap nonaktif. API log Access mengembalikan 403. Penolakan identitas lain belum terkonfirmasi.

Uji langsung melalui modul aplikasi ke Supabase staging dan Resend menghasilkan created, HTTP 200, sent dan retry pada pengulangan UUID. Database menunjukkan satu baris sintetis dan satu percobaan. Uji ini tidak melalui Worker atau Turnstile. Penguji mengonfirmasi penerimaan email. ID pada subjek cocok dengan satu-satunya lead di staging, hasil uji langsung pukul 12.01.28 WITA. Formulir browser menampilkan pengiriman belum terkonfirmasi dan tidak menghasilkan baris baru. Uji end-to-end browser belum lulus. Untuk pemulihan pratinjau, alihkan trafik kembali ke versi bagian kedua dan verifikasi Access serta binding.

### Perbaikan interaksi Turnstile 23 Desember 2026

Versi `244ee289-8f4d-46ab-8ef5-0988a5564467` menggantikan versi integrasi pertama pada 100% trafik staging. Nama dan tipe binding serta nilai variabel teks tetap sama. Enam pemeriksaan Access anonim lulus. Pada percobaan yang dilaporkan sebelum perbaikan, widget menunggu interaksi dan Network belum memperlihatkan POST /api/leads. Penyebab kegagalan awal setelah verifikasi belum diketahui.

Widget memakai ukuran fleksibel mulai lebar kontainer 300 px dan mode ringkas di bawahnya. Uji lokal Playwright 5/5 dengan simulasi penyedia mencakup batas waktu interaktif pada viewport 921 × 642, isian tetap tersedia dan tepat satu POST setelah percobaan ulang berhasil. Tes unit 48/48 dan Astro check lulus. Uji ulang melalui sesi Access berizin dengan widget asli masih diperlukan.

### Perbaikan fetch Worker 23 Desember 2026

Pada 15.07 WITA, Turnstile mencatat dua verifikasi Android berhasil. Pada menit yang sama Worker menerima dua permintaan tanpa subrequest. Reproduksi lokal di workerd menunjukkan bahwa mode redirect error ditolak sebelum koneksi keluar pada konfigurasi ini. Versi `b222db1d-2101-424e-8d9d-d51013d55b7c` memakai mode manual untuk Supabase, Siteverify dan Resend sehingga kredensial tidak diteruskan ke lokasi pengalihan.

Uji bundel dengan fetch asli ke server HTTP lokal menghasilkan 201 untuk enam panggilan sukses dan 503 tanpa mengikuti redirect 307 pada pembatas. Pemeriksaan Access anonim lulus 6/6 setelah deployment. Uji ulang browser berizin masih diperlukan. Kode 600010 di sisi browser merupakan kegagalan terpisah sebelum POST.

### Uji end-to-end browser 23 Desember 2026

**PASS T03** pada versi `b222db1d-2101-424e-8d9d-d51013d55b7c`, revisi `26cc3e9`. Penguji mengonfirmasi pengujian browser berhasil dan email notifikasi masuk. Pembacaan database baca saja menunjukkan satu baris baru pukul 15.37.25 WITA dengan status sent pada percobaan pertama. Total dua baris sintetis, termasuk satu dari uji langsung sebelumnya. Kode HTTP dan tampilan sukses tidak direkam terpisah.

Hasil ini menggantikan catatan sebelumnya bahwa uji browser belum lulus. Penolakan identitas di luar daftar dan log Access tetap belum terverifikasi.

### Uji penolakan dan batas laju 23 Desember 2026

**PASS T04, T14 dan sebagian T05** pada Worker versi `b222db1d-2101-424e-8d9d-d51013d55b7c`. Penguji menjalankan perintah pukul 17.42 WITA dan selesai setelah pergantian jendela pukul 18.00. Skrip uji belum di-commit saat dijalankan.

| Skenario                        | Hasil                  | requestId                                               |
| ------------------------------- | ---------------------- | ------------------------------------------------------- |
| T04 kontak kosong               | 422                    | `7394e567-252c-4817-87b7-30448fba0ae2`                  |
| T04 body 8193 byte              | 413                    | `fae98b4f-86a9-475b-a175-e3d6d628eaf5`                  |
| T05 origin asing                | 403                    | `83124bd6-3525-4c99-af3b-cdb2497b1395`                  |
| T05 token salah, lima percobaan | 403 semuanya           | percobaan kelima `42b4c620-55f3-4a5c-85b2-978bae4ebfab` |
| T14 percobaan keenam            | 429 dengan Retry-After | `d5be3aab-1ba3-44f4-a7aa-86e3796c0e61`                  |
| T14 setelah pergantian jendela  | 403, kuota pulih       | `4b7b3ecf-6d61-46f5-9211-7c75d77c52ba`                  |

Jumlah leads tetap dua sebelum dan sesudah pengujian. Penghitung tercatat 5 pada jendela 17.50 dan 1 pada jendela 18.00. Urutan 429 sebelum Siteverify dibuktikan oleh tes unit, tidak diamati langsung di staging.

Satu percobaan sebelumnya gagal karena 429 sudah muncul pada token salah keempat. Dua kuota diduga terpakai permintaan lain dari jaringan yang sama. Pemicunya belum terkonfirmasi dan tidak terulang.

#### Cara mengulang

`pnpm staging:gate` menguji T04, sebagian T05 dan T14 melalui jaringan. Seluruh permintaan memakai data sintetis dan token tidak valid sehingga tidak boleh menambah baris. Lima percobaan pertama mengharapkan 403 dan percobaan keenam 429 dengan Retry-After. Perintah menunggu jendela kuota baru di awal dan pemulihan di akhir, total 10–20 menit. Jangan mengirim formulir dari jaringan yang sama selama pengujian.

1. Login ke staging di browser, lalu salin nilai cookie `CF_Authorization` untuk hostname staging dari DevTools. Jangan membagikan nilainya atau menyimpannya di berkas. Sesi berlaku satu jam.
2. Catat jumlah baris leads, lalu jalankan perintah berikut di bash. Masukan sesi tidak ditampilkan.

```sh
read -rsp 'Sesi Access: ' CF_ACCESS_SESSION && export CF_ACCESS_SESSION
pnpm staging:gate https://staging.example.org
unset CF_ACCESS_SESSION
```

3. Pastikan jumlah baris tidak berubah. Catat waktu dan requestId tanpa cookie.

T05 untuk token kedaluwarsa, replay, hostname dan action salah memerlukan pengujian terpisah. T06, T07, T08 dan T10 masih terbuka.

## Stage 5 · Deployment hardening 23 Desember 2026

Versi `66c84298-c63a-4423-9f5e-4a27d39a8a9b` dari revisi `6aa6d62` menerima 100% trafik staging. Versi diunggah tanpa trafik lebih dahulu. Binding dan tanggal kompatibilitasnya sama dengan `b222db1d-2101-424e-8d9d-d51013d55b7c`, yang menjadi titik rollback. Enam pemeriksaan Access anonim lulus sebelum dan sesudah deployment.

Penguji mengonfirmasi pemeriksaan header di konsol dan pengiriman formulir setelah login, serta pengujian di iPhone tanpa masalah. Kode HTTP, requestId, baris database dan versi iOS tidak direkam.

Konsol mencatat satu blokir CSP, yaitu `static.cloudflareinsights.com/beacon.min.js`. Skrip Cloudflare Web Analytics ini tidak ada di kode atau hasil build. Penyisipan otomatis dari Cloudflare adalah penyebab yang paling mungkin, pengaturan zona belum diperiksa. Pertahankan blokir ini. Analitik belum disetujui (D05) dan FR10 melarang pelacak opsional tanpa persetujuan. Agar konsol bersih, pemilik zona dapat mengecualikan hostname staging di dasbor Web Analytics. Periksa hal yang sama pada domain produksi.

**NOT VERIFIED** untuk pemeriksaan ulang workers.dev dan URL versi.
