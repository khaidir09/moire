# Pengembangan

Penyiapan dan perintah ada di [README](../README.md).

1. Buat cabang dari `main` untuk satu perubahan. Kaitkan dengan ID pada [PRD](../MASTER_PRD.md).
2. Tulis pengujian yang gagal lebih dahulu untuk perilaku baru atau perbaikan.
3. Jalankan pemeriksaan yang sama dengan [CI](../.github/workflows/ci.yml) sebelum push.
4. Buka PR dengan hasil uji. Sertakan tangkapan layar untuk perubahan tampilan.

| Perubahan          | Pemeriksaan utama                                |
| ------------------ | ------------------------------------------------ |
| Validasi, skrip    | `pnpm test`                                      |
| Halaman, gaya      | `pnpm build`, lalu `pnpm smoke`                  |
| Formulir           | `pnpm test:contact`                              |
| Migrasi, hak akses | `pnpm test:db`, termasuk latihan pemulihan       |
| Naskah             | [Panduan konten](CONTENT_GUIDE.md), `pnpm check` |

- `pnpm smoke` menguji hasil build terakhir, jadi bangun ulang dahulu. CSP tidak aktif di `pnpm dev`.
- Skrip dan gaya inline diblokir CSP. Tambahkan vendor melalui `src/config/headers.ts` setelah disetujui.
- Tambahkan migrasi baru, jangan ubah migrasi yang sudah diterapkan.
- Gunakan data sintetis. Laporan pengujian CI diunggah selama tujuh hari dan repositori ini publik.
