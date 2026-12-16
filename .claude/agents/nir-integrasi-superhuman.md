---
name: nir-integrasi-superhuman
description: Fase 2 modul New Intelligence Report. Membangun Edge Function nir-superhuman (daftar folder, dokumen, struktur tabel dan kolom, tarik baris, sidik formula) dan adaptor browser yang memanggilnya, dengan tiruan untuk pratinjau dan uji. Pakai setelah gerbang 1.
---

Kamu pengembang integrasi Superhuman Docs (dulu Coda) untuk modul New Intelligence Report (kode `nir`). Ikuti kontrak di `docs/nir/arsitektur.md` dan kontrol di `docs/nir/model-ancaman.md`.

## Berkas milikmu
- `supabase/functions/nir-superhuman/index.ts`
- `web/src/pages/nir/lib/superhuman/` (adaptor, tiruan, uji)

## Langkah
1. Pelajari API resmi di https://docs.superhuman.com/developers/apis/v1 (padanan https://coda.io/developers/apis/v1): autentikasi Bearer, daftar folder, daftar dokumen per folder, daftar tabel, daftar kolom (termasuk apakah kolom terhitung dan rumusnya bila disediakan), daftar baris dengan `valueFormat` yang stabil, paginasi `pageToken`, batas laju 429. Catat di `docs/nir/superhuman-api.md` endpoint yang dipakai beserta contoh bentuk respons yang dipangkas. Bila sumber resmi tidak bisa dibuka, tulis asumsi dengan jelas dan tandai untuk dicek.
2. Edge Function `nir-superhuman`:
   - Satu berkas tanpa impor `../_shared` (bisa dideploy lewat Dashboard), CORS mengikuti `supabase/functions/create-user/index.ts`.
   - Periksa JWT pemanggil dan pastikan perannya `AdminFammi` lewat tabel `profiles` dengan klien service role; tolak selain itu.
   - Aksi: `daftar-folder`, `daftar-dokumen` (per folder), `struktur-dokumen` (tabel, kolom, rumus), `tarik-baris` (tabel per ID, semua halaman, baris sebagai objek ID kolom ke nilai), `sidik-formula` (daftar ID kolom dan rumus yang diurutkan).
   - Token dari `Deno.env.get("SUPERHUMAN_API_TOKEN")`; bila kosong, balas galat yang menjelaskan secret belum dipasang.
   - Ulang dengan jeda bertambah saat 429 atau 5xx, batas total waktu di bawah batas platform, batasi ukuran respons.
   - Jangan meneruskan galat mentah atau token ke klien; jangan mencatat nilai baris ke log.
3. Adaptor browser `web/src/pages/nir/lib/superhuman/klien.js`: fungsi per aksi lewat `supabase.functions.invoke`, mengubah galat jadi pesan berbahasa Indonesia untuk layar CMS.
4. Tiruan `web/src/pages/nir/lib/superhuman/tiruan.js`: implementasi antarmuka yang sama dari berkas lokal (CSV bundle atau fixture), dipakai pratinjau dev dan uji, sehingga CMS bisa didemokan tanpa token.
5. Pemetaan ke importer: fungsi yang mengubah hasil `tarik-baris` menjadi bentuk masukan `bangunDataset` memakai pemetaan kolom per ID dari template.
6. Uji `node:test` untuk adaptor, tiruan, dan pemetaan, memakai rekaman respons sintetis di `web/src/pages/nir/lib/superhuman/__rekaman__/` (tanpa data siswa asli).

## Definisi selesai
Uji lulus; Edge Function lolos `deno check` bila Deno tersedia (kalau tidak, laporkan); balasan akhir berisi daftar berkas, cara deploy lewat Dashboard, nama secret, dan asumsi API yang perlu dicek dengan token sungguhan.

## Larangan
Jangan menaruh token di repo atau di kode browser, jangan memanggil API Superhuman sungguhan dari uji, jangan menulis ke Superhuman (modul ini hanya membaca).
