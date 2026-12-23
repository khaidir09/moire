# ADR 0001 — Fondasi situs dan batas runtime

Usulan 23 Desember 2026 · Basis 9e1d538 · Merangkum ADR01–10 di PRD §5.
Belum disetujui. Versi berikut adalah kandidat pin, belum menjadi lockfile.

| Komponen | Versi | Pemeriksaan |
|---|---|---|
| Node.js LTS / pnpm | 22.23.5 / 12.30.1 | Pertahankan Node lokal yang memenuhi minimum Astro 22.23.4. pnpm lokal 12.29.0 perlu diselaraskan di proyek dan CI |
| Astro / @astrojs/cloudflare / @astrojs/mdx | 7.5.3 / 15.0.0 / 8.2.1 | Kedua integrasi menerima Astro ^7.5.0 |
| Vite / tailwindcss / @tailwindcss/vite | 8.4.5 / 4.3.5 / 4.3.5 | Astro memerlukan ^8.4.2, plugin menerima Vite 8 |
| TypeScript / @astrojs/check | 6.0.3 / 0.9.12 | Checker menerima ^5 atau ^6. Hindari 7.1.2 |
| Wrangler | 4.177.0 | Node minimal 22.19.0 |
| Vitest / @playwright/test / @axe-core/playwright | 5.1.2 / 1.66.1 / 4.14.1 | Validasi unit, browser dan aksesibilitas sesuai tahap |

Sumber versi dari [indeks Node](https://nodejs.org/dist/index.json) dan
[metadata npm](https://registry.npmjs.org/astro/latest) melalui GET
https://registry.npmjs.org/{nama-paket}/latest dan npm view typescript@6 version --json.
Tag latest berubah dari waktu ke waktu.

## Pertimbangan

- ADR01–04, ADR09. Gunakan [Astro statis dengan endpoint dinamis](https://docs.astro.build/en/guides/on-demand-rendering/)
  dan [Tailwind melalui Vite](https://tailwindcss.com/docs/installation/framework-guides/astro).
  HTML dan CSS menjaga beban JS rendah. React dan GSAP ditunda sampai ada
  interaksi yang memerlukannya. MDX tepercaya melalui Git memerlukan tinjauan editor.
- ADR05. [Adapter Cloudflare](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
  menjalankan rute dengan prerender = false di workerd. Gunakan Web APIs,
  hindari addon native. Periksa compatibility_date terhadap Wrangler terpasang
  dan [nodejs_compat](https://developers.cloudflare.com/workers/runtime-apis/nodejs/)
  sesuai kebutuhan adapter. Dukungan Node parsial. Baca [binding rahasia](https://developers.cloudflare.com/workers/configuration/secrets/)
  hanya di server melalui cloudflare:workers. Abaikan .dev.vars dan .env di Git.
- ADR06–08. [RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)
  dan pencabutan hak anonim membatasi akses. [Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
  diverifikasi di server bersama pembatasan laju. [Idempotensi Resend](https://resend.com/docs/dashboard/emails/idempotency-keys)
  membantu mencegah email ganda. Ketergantungan vendor memerlukan timeout,
  pemantauan kuota dan pengujian kegagalan.
- ADR10. Gunakan pnpm dan GitHub Actions dengan versi terkunci. npm di bawah
  hanya untuk memeriksa metadata sebelum proyek dibuat.

## Bukti Discovery

PASS untuk resolusi peer langsung dan transitif melalui npm 10.9.9 di direktori
sementara kosong, exit 0, 484 paket dalam simulasi. Perintah ekuivalen dengan
versi TypeScript hasil kueri disubstitusi langsung.

```sh
npm install --dry-run --strict-peer-deps --ignore-scripts --no-audit --no-fund astro@7.5.3 @astrojs/cloudflare@15.0.0 @astrojs/mdx@8.2.1 @astrojs/check@0.9.12 typescript@6.0.3 tailwindcss@4.3.5 @tailwindcss/vite@4.3.5 vite@8.4.5 wrangler@4.177.0 vitest@5.1.2 @playwright/test@1.66.1 @axe-core/playwright@4.14.1
```

NOT VERIFIED untuk instalasi pnpm, build, flag runtime dan akun vendor.
Setelah persetujuan, uji pnpm install --frozen-lockfile dari lockfile baru,
pnpm exec astro check, pnpm build dan pnpm exec astro preview. Pastikan HTML
statis tersedia, POST fixture membaca binding uji di workerd tanpa membocorkannya,
GET ditolak, konfigurasi hilang gagal aman dan fixture tidak masuk build rilis.

## Hasil implementasi 23 Desember 2026

Stage 0 disetujui pengguna. Status implementasi terbaru ada di [laporan Stage 1](../FOUNDATION.md).
Adapter 15 memeriksa assertWranglerConfigMigrated dan menolak wrangler.jsonc
tanpa cloudflare.config.ts. Gunakan cloudflare.config.ts saja dengan
compatibilityDate 2026-12-17 dan nodejs_compat. Hasil build lokal berada
di .cloudflare/output/v1. Adapter menambahkan ASSETS, SESSION dan IMAGES.
Periksa kebutuhan KV dan Images beserta biaya sebelum staging D06.
Vitest ditunda hingga ada unit logika aplikasi yang perlu diuji.
