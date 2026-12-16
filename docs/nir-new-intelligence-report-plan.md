# Rencana Pengembangan Modul New Intelligence Report (`nir`)

Disusun 16 Desember 2026. Dokumen ini adalah peta kerja end-to-end dari analisis sampai siap dipush ke `master` dan didemokan ke pemilik produk. Definisi tiap agen ada di `.claude/agents/nir-*.md`.

## 1. Tujuan dan definisi selesai

Modul New Intelligence Report mengubah hasil penilaian karakter di Superhuman Docs menjadi tiga keluaran: PDF per siswa, rapor web untuk orang tua, dan dashboard pembagian rapor untuk wali kelas. Mesinnya satu; perbedaan antarsekolah diatur lewat template berversi di CMS. Sekolah pertama: SMA Telkom Bandung, periode November 2026 (1.099 siswa, 31 kelas).

Modul dianggap selesai bila semua butir ini terpenuhi:

1. Semua fitur di bagian 3 berjalan di dev server dan build produksi.
2. Importer menghasilkan angka yang sama persis dengan bundle "Paket Programmer" (bagian 8 panduan formula): Terbaik 516, Perlu Perhatian 109, Belum Lengkap 7, PDF ditahan 1, tindak lanjut 680, dan lima siswa contoh.
3. Template variasi (3 karakter, skala 5 tingkat, tindak lanjut 2 tahap) lolos uji tanpa mengubah kode.
4. `npm test`, `npm run lint`, dan `npm run build` hijau.
5. Tinjauan keamanan tidak menyisakan temuan berat atau sedang yang belum ditutup.
6. Migration, Edge Function, secret, dan rute publik punya runbook pemasangan.
7. CLAUDE.md memuat pengecualian modul ini (palet, font Archivo, rute publik tanpa login).
8. Branch `feat/nir-new-intelligence-report` siap digabung, dan demo end-to-end sudah ditunjukkan ke pemilik produk. Push ke `master` hanya setelah pemilik produk menyetujui.

### Status definisi selesai (17 Desember 2026, fase 6)

Diperbarui setiap putaran fase 5 dan sekali di fase 6. "Terpenuhi" hanya dipakai bila buktinya bisa dijalankan ulang dari branch.

| Butir | Status | Bukti atau yang kurang |
|---|---|---|
| 1. Fitur jalan di dev dan build produksi | sebagian | Gerbang 3 (pratinjau tiap layar) dan Gerbang 4 (build produksi lulus, `/r/` terbuka di `vite preview`) dilaporkan orkestrator; `vite build` dilaporkan lulus lagi di fase 6. Belum dijalankan terhadap database produksi: menunggu migration, runbook V1 sampai V5, dan setup pertama SMA Telkom Bandung (`docs/nir/runbook-pemasangan.md` bagian 7). |
| 2. Angka sama dengan bundle | terpenuhi | `web/scripts/nir/bundle.test.js` bagian A dan B: Terbaik 516, Perlu Perhatian 109, Belum Lengkap 7, PDF ditahan 1, tindak lanjut 680, lima siswa contoh. Uji dilewati bila `web/nir-data-lokal/` tidak ada. |
| 3. Template variasi tanpa ubah kode | terpenuhi | Fixture `variasi-a` dan `variasi-b` lulus di `npm test`. |
| 4. `npm test`, `npm run lint`, `npm run build` hijau | sebagian | `npm test` 637 lulus, 0 gagal (diperiksa ulang 17 Desember 2026 di fase 6). Uji Deno Edge Function (`deno test` di `docs/nir/runbook-pemasangan.md` V2.0) 14 lulus; uji ini di luar `npm test` karena butuh Deno, jadi wajib dijalankan terpisah sebelum deploy dan di daftar periksa PR. ESLint pada berkas `nir` dan berkas yang disentuh branch ini: 0 galat, 2 peringatan lama (`App.jsx`, `EditSchoolDialog.jsx`). `npm run lint` seluruh repo BELUM hijau: 23 galat di 9 berkas di luar `nir` (`pages/karakter`, `pages/ypt`, `pages/admin/store/CmsStore.jsx`, `web/bundel`), semuanya sudah ada sebelum kerja `nir` dan tidak berubah di branch ini. Butuh keputusan: perbaiki di branch terpisah, atau batasi butir 4 pada berkas `nir` dan berkas yang disentuh. `npm run build` lulus (Gerbang 4). |
| 5. Tinjauan keamanan bersih | terpenuhi menurut laporan orkestrator | Fase 5 ditutup orkestrator. Temuan putaran 4 (D8a: ringkasan `buka_gagal` per klien per menit, masa simpan 14 hari) dan rute `/r/` satu segmen di `.htaccess` sudah masuk migration, kode, dan dokumen. |
| 6. Runbook pemasangan | terpenuhi (dokumen) | `docs/nir/runbook-pemasangan.md` (migration, Edge Function lewat Dashboard, secret, V1 sampai V5, setup pertama SMA Telkom Bandung, pembatalan) dan `docs/nir/panduan-admin.md`. Pelaksanaannya di produksi belum; itu tugas pemilik produk dan bagian dari butir 1 dan 8. |
| 7. Pengecualian di CLAUDE.md | terpenuhi (belum di-commit) | Entri "Pengecualian yang disengaja (11)", termasuk A4a. Dokumen modul: `docs/nir-new-intelligence-report.md`. |
| 8. Siap digabung dan demo | belum | Isian wizard untuk aturan kunci kelas dan tabel acuan sudah ditambahkan (2026-12-17). Menunggu keputusan butir 4, commit bertahap fase 6, dan demo Gerbang 6. |

## 2. Keputusan yang sudah terkunci

| Topik | Keputusan | Tanggal |
|---|---|---|
| Nama modul | New Intelligence Report, kode `nir` | 16 Des 2026 |
| Sumber data | Superhuman Docs lewat API (token di secret server); CSV ekspor tetap diterima sebagai jalur cadangan | 16 Des 2026 |
| Duplikasi | mesin satu, template laporan berversi per jenis instrumen, penarikan per periode | 16 Des 2026 |
| Acuan nilai | `GRAND PERSEN` dan `TOTAL Kx PERSEN` apa adanya dari Superhuman | 16 Des 2026 |
| Aturan turunan | R1 sampai R16 panduan formula, nilainya jadi parameter template | 16 Des 2026 |
| Orang tua | tanpa akun; tautan unik acak yang tetap per siswa, saringan periode di halaman | 16 Des 2026 |
| QR | dibuat otomatis dari tautan tetap siswa | 16 Des 2026 |
| Identitas siswa | disimpan di FIR, dicocokkan lewat nama per sekolah dengan antrian konfirmasi (Superhuman tidak punya NIS) | 16 Des 2026 |
| Akun wali kelas | dibuat saat terbit, PIN 6 angka acak (`create-user`) | 16 Des 2026 |
| Font | Archivo (pengecualian dari Google Sans Flex) | 16 Des 2026 |
| Ikon | Material Design Icons varian Filled | 16 Des 2026 |
| Tindak lanjut | master per (indikator, kategori), jumlah tahap bebas, wajib disetujui sebelum tayang | 16 Des 2026 |
| Master dari Excel sekolah | baris dari Excel database tindak lanjut sekolah langsung disetujui saat diunggah (A4a); baris yang diketik atau disunting di CMS tetap menunggu persetujuan | 17 Des 2026 |
| Log kegagalan tautan | satu baris ringkasan `buka_gagal` per (klien, menit), disimpan 14 hari; kejadian lain 90 hari (D8a) | 17 Des 2026 |
| Ambang tahan PDF | parameter template `aturan.tahan_pdf.proporsi_dinilai_kurang_dari`, bawaan 0,5 (A1) | 16 Des 2026 |

## 3. Cakupan fitur versi pertama

**CMS Admin Fammi**
- Integrasi Superhuman: status koneksi, uji koneksi.
- Template Laporan: wizard pemetaan kolom per ID, karakter dan rubrik dari tabel Setup, skala kategori, aturan, master tindak lanjut, sidik formula, uji ekstrem layout, versi.
- Pengaturan sekolah: aktifkan modul, pilih template dan versi, identitas, data wali kelas per kelas.
- Penarikan periode: pilih folder, cocokkan dokumen ke jenjang, tarik, validasi, pencocokan identitas, Draf, pratinjau, Terbitkan.
- Akun wali kelas: dibuat saat terbit, ekspor Excel, reset PIN.
- Tautan orang tua: ganti tautan, nonaktifkan siswa lulus atau pindah.
- Persetujuan master tindak lanjut.

**Dashboard wali kelas** (login, responsif): kelasnya sendiri, saringan periode, ringkasan, tabel dengan cari dan 20 baris per halaman, badge, Kirim via WhatsApp dengan template tersimpan, salin link, unduh PDF, Download All ZIP.

**PDF A4 satu halaman** dengan QR otomatis.

**Rapor web orang tua** (tanpa login, `fammi.id/r/<token>`): saringan periode, ringkasan, Berita Baik, kartu karakter, perlu perhatian dengan tindak lanjut bertahap, arti penilaian.

**Di luar cakupan**: penilai ganda, grafik tren, nomor WhatsApp orang tua, tampilan Kepala Sekolah dan Yayasan, penarikan terjadwal.

## 4. Arsitektur ringkas

```
Superhuman Docs ──API──> Edge Function nir-superhuman (token di secret, hanya AdminFammi)
                                │ baris mentah + struktur kolom + sidik formula
                                v
CMS (browser AdminFammi) ── importer murni: bangunDataset(sumber, template) ──> validasi + pencocokan identitas
                                │ tulis lewat RLS AdminFammi
                                v
Postgres: nir_template, nir_sekolah, nir_periode, nir_kelas, nir_murid, nir_murid_alias,
          nir_siswa_periode, nir_tindak_lanjut, nir_template_wa, nir_akses_log
                                │
          ┌─────────────────────┼──────────────────────────┐
          v                     v                          v
 Dashboard wali kelas     Rapor web orang tua         PDF + QR (browser)
 (RLS per kelas)          (fungsi security definer     (dari data yang sama,
                           nir_rapor_publik(token))     tidak disimpan di server)
```

Prinsip yang dijaga semua agen:
- Jalur baca tidak menghitung. Semua turunan dihitung importer di CMS (jalur unggah), seperti pola Rapor Assa'adah.
- Tidak ada angka 4, 16, 80, 75, atau nama karakter di komponen React. Semuanya dari template atau dataset.
- Setiap periode menyimpan salinan versi template yang dipakainya.
- Data siswa asli hanya di `web/nir-data-lokal/` (gitignored).

Pembagian berkas (supaya agen yang berjalan paralel tidak saling menimpa):

| Pemilik | Berkas |
|---|---|
| nir-database | `supabase/migrations/20261216*_nir_*.sql`, `web/scripts/nir/migration.test.js`, `docs/nir/rollback.sql` |
| nir-integrasi-superhuman | `supabase/functions/nir-superhuman/`, `web/src/pages/nir/lib/superhuman/` |
| nir-mesin | `web/src/pages/nir/lib/` selain `superhuman/`, `web/scripts/nir/` selain `migration.test.js` dan `rute.test.js` (milik orkestrator) |
| nir-ui-rapor | `web/src/pages/nir/rapor/`, `web/src/pages/nir/walas/`, `web/src/pages/nir/bersama/`, `web/src/pages/nir/nirTokens.module.css` |
| nir-pdf-qr | `web/src/pages/nir/pdf/` |
| nir-cms | `web/src/pages/admin/screens/nir/` |
| Orkestrator (sesi utama) | `App.jsx`, `main.jsx`, `lib/auth.js`, `admin/components/Sidebar.jsx`, `AdminCmsPage.jsx`, `public/.htaccess`, `vercel.json`, `package.json`, `.gitignore`, CLAUDE.md |

## 5. Fase kerja dan gerbang

Setiap fase berakhir di gerbang. Orkestrator (sesi utama Claude) membaca hasil fase, memeriksa definisi selesainya, lalu memutuskan lanjut atau memperbaiki dulu. Keputusan yang hanya bisa diambil pemilik produk diajukan di gerbang, bukan di tengah fase.

### Fase 0. Persiapan (pemilik produk dan orkestrator)
- Pemilik produk: taruh isi bundle "Paket Programmer" di `web/nir-data-lokal/` (folder `2_data_masukan`, `3_data_siap_pakai`, dan `1_panduan` cukup).
- Pemilik produk: siapkan token API Superhuman yang hanya membaca (boleh menyusul; jalur CSV dipakai sampai token ada).
- Pemilik produk: tentukan database untuk uji end-to-end (lihat bagian 7).
- Orkestrator: buat branch `feat/nir-new-intelligence-report` dari `origin/master` (master lokal tertinggal 31 commit), tambahkan `nir-data-lokal/` ke `web/.gitignore`.
- **Gerbang 0**: bundle terbaca, branch siap.

### Fase 1. Analisis dan desain
Agen: `nir-analis`, `nir-arsitek`, `nir-keamanan` (mode model ancaman). Analis dan model ancaman berjalan paralel; arsitek mulai setelah analis selesai.
- `nir-analis`: kontrak dataset, spesifikasi template generik, fixture variasi, angka kunci uji.
- `nir-arsitek`: skema tabel, RLS, fungsi publik, alur Edge Function, rute, kontrak antarmodul, urutan migration.
- `nir-keamanan`: model ancaman dan daftar kontrol wajib, dipakai arsitek dan semua pengembang.
- Hasil: `docs/nir/analisis.md`, `docs/nir/arsitektur.md`, `docs/nir/model-ancaman.md`, fixture di `web/src/pages/nir/lib/__fixtures__/` (data sintetis, tanpa nama asli).
- **Gerbang 1**: orkestrator memeriksa kontrak lengkap dan konsisten. Hal yang mengubah perilaku produk diajukan ke pemilik produk.

### Fase 2. Fondasi (paralel, berkas terpisah)
Agen: `nir-database`, `nir-mesin`, `nir-integrasi-superhuman`.
- Migration dan RLS, importer murni beserta ujinya, Edge Function dan adaptor Superhuman.
- **Gerbang 2**: `npm test` hijau termasuk uji angka bundle; migration lolos tinjauan statis `nir-keamanan`.

### Fase 3. Antarmuka (paralel, berkas terpisah)
Agen: `nir-ui-rapor`, `nir-pdf-qr`, `nir-cms`.
- Komponen rapor web dan dashboard wali kelas, PDF dan QR, layar CMS. Semua layar punya pratinjau dev (`?preview=nir-...`) dengan Supabase tiruan di memori.
- **Gerbang 3**: pratinjau tiap layar terbuka tanpa galat konsol, data contoh dan data bundle tampil benar.

### Fase 4. Integrasi (orkestrator)
- Daftarkan modul `nir` di `App.jsx` (shell wali kelas), rute publik `/r/:token` di `main.jsx`, `vercel.json`, dan `.htaccess` sekaligus, menu CMS, dependensi baru di `package.json`.
- **Gerbang 4**: build produksi jalan, rute publik terbuka di `vite preview`.

### Fase 5. Verifikasi (berulang sampai bersih)
Agen: `nir-keamanan` (mode tinjauan), `nir-qa`, `nir-penjaga-aturan`.
- Ketiganya menilai branch dari sudut berbeda. Temuan dikumpulkan, digandakan dihapus, lalu diverifikasi oleh agen yang mencoba membantahnya. Temuan yang bertahan diperbaiki oleh agen pemilik berkasnya.
- Putaran diulang sampai dua putaran berturut-turut tidak menghasilkan temuan baru.
- **Gerbang 5**: definisi selesai butir 2 sampai 5 terpenuhi.

### Fase 6. Dokumentasi dan rilis
Agen: `nir-dokumentasi`, `nir-rilis`.
- Dokumen modul, runbook pemasangan, panduan admin, catatan CLAUDE.md, entri memori.
- Commit bertahap di branch, PR ke `master` berisi ringkasan dan daftar periksa pemasangan.
- **Gerbang 6**: orkestrator mendemokan alur lengkap ke pemilik produk (bagian 8). Push dan merge hanya setelah pemilik produk setuju.

## 6. Daftar agen

| Agen | Fase | Peran singkat | Mengubah berkas? |
|---|---|---|---|
| `nir-analis` | 1 | membedah bundle dan panduan jadi kontrak dataset, spesifikasi template, fixture | ya, hanya `docs/nir/` dan fixture |
| `nir-arsitek` | 1 | skema, RLS, fungsi publik, kontrak antarmodul | ya, hanya `docs/nir/` |
| `nir-keamanan` | 1, 2, 5 | model ancaman, tinjauan migration, tinjauan keamanan akhir | tidak |
| `nir-database` | 2 | migration, RLS, fungsi SQL, uji statis SQL | ya |
| `nir-mesin` | 2 | importer murni, validasi, pencocokan identitas, uji | ya |
| `nir-integrasi-superhuman` | 2 | Edge Function dan adaptor API Superhuman | ya |
| `nir-ui-rapor` | 3 | rapor web orang tua, dashboard wali kelas, token tampilan | ya |
| `nir-pdf-qr` | 3 | PDF A4 satu halaman, QR, ZIP | ya |
| `nir-cms` | 3 | layar Admin Fammi | ya |
| `nir-qa` | 5 | uji otomatis, uji di browser, responsif, aksesibilitas | tidak (melaporkan) |
| `nir-penjaga-aturan` | 5 | kepatuhan CLAUDE.md, aturan tulisan, konsistensi rute | tidak (melaporkan) |
| `nir-dokumentasi` | 6 | dokumen modul, runbook, CLAUDE.md, panduan admin | ya |
| `nir-rilis` | 6 | commit, PR, daftar periksa rilis | ya, git saja |

## 7. Lingkungan uji dan hal yang butuh tangan pemilik produk

Supabase CLI tidak terpasang, dan migration selama ini dijalankan lewat SQL Editor. Karena itu:

1. **Tanpa database**: seluruh alur bisa diuji dan didemokan di dev server lewat pratinjau dengan Supabase tiruan di memori, memakai data bundle dari `web/nir-data-lokal/`. Ini jalur demo bawaan.
2. **Dengan database**: untuk uji end-to-end sungguhan (login wali kelas, tautan publik, RLS), migration harus dijalankan pemilik produk di SQL Editor dan Edge Function `nir-superhuman` dideploy lewat Dashboard. Disarankan memakai proyek Supabase terpisah atau branch database, bukan produksi. Bila hanya ada produksi, migration modul ini hanya menambah tabel baru `nir_*` dan satu nilai baru di check constraint `school_modules`, sehingga tidak mengubah data modul lain; runbook tetap memuat langkah membatalkannya.
3. **Token Superhuman**: disimpan pemilik produk sebagai secret `SUPERHUMAN_API_TOKEN`. Agen tidak pernah melihat atau menulis nilainya.

## 8. Skenario demo ke pemilik produk

1. CMS, Template Laporan: buat template dari dokumen kelas X (atau CSV), tunjukkan pemetaan kolom, karakter dan rubrik terbaca, sidik formula tersimpan, uji ekstrem lolos.
2. CMS, Penarikan periode: pilih folder (atau unggah 3 CSV), validasi menampilkan 1.099 siswa, 31 kelas, 7 Belum Lengkap, 1 PDF ditahan; antrian identitas kosong untuk periode pertama.
3. Simulasi periode kedua dengan ejaan nama diubah: antrian konfirmasi muncul, alias tersimpan, tautan siswa tetap sama.
4. Terbitkan: akun wali kelas dibuat, Excel username dan PIN terunduh.
5. Login wali kelas X-9: ringkasan 95,60%, badge siswa S5 (Perlu Perhatian dan Belum Lengkap, PDF Ditahan), Kirim via WhatsApp dengan placeholder dijaga, salin link, Download All 35 PDF. Login wali kelas X-1: unduh PDF siswa S1 dengan QR.
6. Pindai QR atau buka tautan: rapor web S1 di ukuran ponsel, saringan periode, tindak lanjut 3 tahap.
7. Ganti tautan S1: tautan lama menampilkan "tautan tidak berlaku".
8. Template variasi (3 karakter, skala 5 tingkat, 2 tahap): tampilan PDF, web, dan dashboard ikut menyesuaikan tanpa ubah kode.

Label S1 sampai S5 merujuk `docs/nir/angka-kunci.md`; nama aslinya hanya ada di `web/nir-data-lokal/uji/angka-kunci-siswa.json` (gitignored).

## 9. Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| API Superhuman berbeda dari dokumentasi publik, atau batas laju ketat | adaptor dengan jeda dan ulang saat 429; jalur CSV cadangan; rekaman respons dipakai di uji |
| Rumus sekolah berubah diam-diam | sidik formula per kolom dan cek silang angka; terbit diblokir bila berubah |
| Tautan publik bocor | token acak 128 bit, ganti tautan, nonaktifkan, batas pembukaan, noindex, satu tautan satu siswa |
| PDF lewat satu halaman pada template baru | batas Top N dan perlu perhatian dikunci mesin, uji ekstrem di wizard |
| Data siswa masuk repo | folder `nir-data-lokal/` gitignored, uji yang memastikan fixture tidak memuat nama dari bundle, pemeriksaan `git diff` sebelum commit |
| Tindak lanjut tayang tanpa ditinjau | hanya baris master berstatus `disetujui` yang dibaca fungsi publik dan dashboard |
| Agen paralel saling menimpa | pembagian berkas di bagian 4, berkas bersama hanya disentuh orkestrator |

## 10. Cara menjalankan

Rencana ini dijalankan sebagai rangkaian workflow, satu per fase, dengan agen dari `.claude/agents/`. Orkestrator membaca hasil setiap fase sebelum memulai fase berikutnya, sehingga koreksi bisa masuk di antara fase. Perkiraan: fase 1 sampai 3 paling berat; fase 5 berulang sampai bersih.
