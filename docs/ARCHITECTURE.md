# Arsitektur

Satu proyek Astro. Halaman dibangun menjadi berkas statis. Hanya 404 dan `/api/leads` yang dijalankan Worker.

```mermaid
flowchart TD
  V[Pengunjung] --> C[Cloudflare]
  C --> S[Halaman statis]
  C --> W[Worker: /api/leads dan 404]
  W --> Q[Batas laju di Supabase]
  Q --> T[Turnstile Siteverify]
  T --> D[(public.leads di Supabase)]
  D --> E[Notifikasi Resend]
  E --> O[Operator]
  O --> D
```

| Lokasi                               | Tanggung jawab                                                       |
| ------------------------------------ | -------------------------------------------------------------------- |
| `src/pages`, `layouts`, `components` | Tampilan. Tidak membaca database                                     |
| `src/content`                        | Data layanan dengan skema wajib                                      |
| `src/config`                         | Identitas, WhatsApp, aturan pengindeksan dan header keamanan         |
| `src/features/leads`                 | Formulir, widget dan validasi yang dipakai peramban serta server     |
| `src/server`                         | Perlindungan, penyimpanan dan notifikasi. Jangan impor dari peramban |
| `src/middleware.ts`                  | Header untuk respons Worker                                          |
| `supabase/migrations`                | Skema, hak akses dan fungsi database                                 |
| `scripts`                            | Pemeriksaan build, staging, rilis dan tindakan operator              |

Prospek dianggap diterima setelah tersimpan. Kegagalan email tidak membatalkannya. Pengiriman ulang dengan UUID sama tidak menambah baris. Konfigurasi yang tidak lengkap menolak penyimpanan.

Rincian: [API](API.md), [database](DATABASE.md), [keamanan](SECURITY.md), [deployment](DEPLOYMENT.md) dan [keputusan arsitektur](adr/).
