# New Intelligence Report (modul `nir`)

Rapor karakter bulanan dari hasil penilaian wali kelas di Superhuman Docs. Satu penarikan per periode menghasilkan tiga keluaran dari data yang sama:

- **Rapor web orang tua** di `fammi.id/r/<token>`, tanpa akun dan tanpa login, satu tautan tetap per siswa dengan saringan periode.
- **Dashboard wali kelas** untuk membagikan rapor: kelasnya sendiri, badge, Kirim via WhatsApp, salin tautan, PDF per siswa, dan ZIP sekelas.
- **PDF A4 satu halaman** per siswa dengan QR ke tautan rapor web, dibuat di browser wali kelas.

Sekolah pertama: SMA Telkom Bandung, periode November 2026 (1.099 siswa, 31 kelas, tiga jenjang). Modul dibangun supaya sekolah lain bisa dipakai tanpa kode baru: perbedaan antarsekolah ada di Template Laporan berversi yang diatur di Admin CMS.

Dokumen ini menjelaskan keadaan sekarang. Rencana kerja dan status definisi selesai ada di `docs/nir-new-intelligence-report-plan.md`. Rincian teknis di `docs/nir/`: `analisis.md` (kontrak dataset, spesifikasi template, template Telkom), `arsitektur.md` (skema, RLS, fungsi, rute, kontrak antarmodul), `model-ancaman.md` (K01 sampai K34), `keputusan-gerbang-1.md`, `superhuman-api.md`, `angka-kunci.md`, `bersama.md`, `runbook-pemasangan.md`, `panduan-admin.md`, `rollback.sql`.

## Alur data

```
Superhuman Docs ──API──► Edge Function nir-superhuman (secret SUPERHUMAN_API_TOKEN, hanya AdminFammi, hanya baca)
      │ CSV ekspor (jalur cadangan)        │ baris mentah, struktur kolom, sidik formula
      ▼                                    ▼
Admin CMS > Rapor Karakter (NIR), di browser Admin Fammi
  bangunDataset(sumber, template)  ──► validasi ──► cocokkanIdentitas ──► pratinjau
      + Excel kelengkapan (wali kelas, kepala sekolah, tempat, tanggal)
      + master tindak lanjut (Excel sekolah, langsung disetujui; atau diketik lalu disetujui)
      │ nir_mulai_draf, nir_simpan_draf_batch, nir_tutup_draf      (draf)
      │ create-user, nir_ikat_walas, nir_terbitkan                 (terbit)
      ▼
Postgres nir_* (RLS)
      ├─► dashboard wali kelas (RLS per kelas lewat walas_profile_id) ──► PDF + QR + ZIP (browser)
      └─► nir_rapor_publik(token) (satu-satunya fungsi untuk anon) ──► fammi.id/r/<token>
```

- **Mesin murni** di `web/src/pages/nir/lib/`. `bangunDataset` menghitung semua turunan (persen tampil, rata-rata kelas, Top karakter, Berita Baik, perlu perhatian, badge, tahan PDF) dari aturan template. Mesin jalan di CMS saat penarikan; hasilnya disimpan final di `nir_siswa_periode` dan `nir_kelas`. Rapor web, dashboard, dan PDF hanya membaca, sesuai butir 3 CLAUDE.md.
- **Acuan nilai**: `GRAND PERSEN` dan `TOTAL Kx PERSEN` dipakai apa adanya dari Superhuman. Aturan turunan R1 sampai R16 panduan formula sekolah menjadi parameter template.
- **Sidik formula**: template merekam sha256 rumus tiap kolom nilai (dan tabel acuan bila didaftarkan). Penarikan lewat API membandingkannya; rumus berubah memblokir terbit. Jalur CSV tidak membawa rumus, jadi diberi peringatan `sidik_tidak_diperiksa`.
- **Identitas siswa** disimpan FIR (`nir_murid`) karena Superhuman tidak punya NIS atau NISN. Siswa dicocokkan lewat nama per sekolah (`lib/identitas.js`): cocok, perlu konfirmasi, baru, hilang. Keputusan admin disimpan sebagai alias, jadi tautan siswa tetap sama lintas periode.
- **Wizard template** (`lib/wizard.js`): `instrumenDariSetup` membaca karakter dan rubrik dari tabel Setup dokumen, `usulkanPemetaan` (tombol Usulkan otomatis) mengusulkan kolom berurutan dari id kolom template lama, judul persis, judul bawaan, lalu judul mirip. Judul bawaan (`JUDUL_BAWAAN`, dasar `judul_bawaan`) hanya dipakai template baru tanpa judul acuan: Nama, Kelas, Jenjang, `GRAND PERSEN`, `TOTAL Kx PERSEN`, dan judul indikator yang berakhir dengan kodenya, dan hanya bila tepat satu kolom cocok; layar menandainya "tebakan dari judul, periksa". `datasetEkstrem` mengisi setiap slot dengan teks terpanjang yang mungkin untuk Uji teks terpanjang; template tidak bisa diaktifkan sebelum lolos.
- **Tindak lanjut** dibaca dari master per (indikator, kategori) berversi. Hanya versi `disetujui` yang tampil. Terbit terblokir selama siswa butuh tindak lanjut dari kunci tanpa versi disetujui.

## Peran dan layar

Modul tidak menambah peran. Orang tua tidak punya akun.

| Siapa | Masuk | Layar | Melihat |
|---|---|---|---|
| Admin Fammi | akun FIR | Admin CMS > Rapor Karakter (NIR): Integrasi Superhuman, Template Laporan, Sekolah, Penarikan Periode, Tindak Lanjut, Akun & Tautan (`pages/admin/screens/nir/`) | semua sekolah, draf dan terbit |
| Wali kelas (`WaliKelas`) | username `<kode akun>.<nama-wali-kelas>` dan PIN 6 angka | `pages/nir/walas/NirWalasApp.jsx`, eksklusif bila akun terikat (`session.nir` dari `nir_saya()`) | kelas yang ia pegang di periode terbit; token hanya siswa yang periode terbit terbarunya ada di kelasnya |
| Orang tua | tanpa akun, tautan `fammi.id/r/<token>` | `pages/nir/rapor/RuteRapor.jsx` (publik, lazy di `main.jsx`) | rapor satu siswa, semua periode terbit, saringan periode |

**Dashboard wali kelas**: saringan periode, ringkasan kelas, cari nama, 20 baris per halaman (`aturan.per_halaman_dashboard`), badge Terbaik, Perlu Perhatian, Belum Lengkap, PDF Ditahan. Per siswa: Kirim via WhatsApp (`wa.me` tanpa nomor, pesan dari template milik wali kelas atau pesan bawaan template, placeholder `[NAMA_SISWA]` dan `[LINK_LAPORAN]` wajib), Salin tautan rapor, Kelola tautan (ganti), unduh PDF. Download All membuat satu ZIP berisi PDF sekelas tanpa siswa yang ditahan. PDF dibuat di browser (`pages/nir/pdf/`, pdf-lib + fontkit, qrcode-generator, fflate, dimuat saat tombol ditekan) dan tidak disimpan di server.

**Rapor web orang tua**: ringkasan, Berita Baik, kartu karakter, perilaku yang perlu perhatian dengan tindak lanjut bertahap, arti penilaian. Halaman tidak menulis apa pun ke localStorage, sessionStorage, IndexedDB, atau Cache Storage, dan tautan keluar memakai `rel="noopener noreferrer"`.

**PDF ditahan** otomatis bila proporsi indikator yang dinilai kurang dari `aturan.tahan_pdf.proporsi_dinilai_kurang_dari` (bawaan dan Telkom 0,5) atau nilai akhir kosong. Admin bisa menahan atau melepas per siswa, juga sesudah terbit.

**Tampilan**: palet Figma pemilik produk lewat `--nir-*` di `pages/nir/nirTokens.module.css`, font Google Sans Flex (sama dengan seluruh aplikasi, juga di PDF), ikon Material Filled. Layar CMS tetap memakai token FIR dan pola Katalog Buku. Rinciannya di CLAUDE.md, "Pengecualian yang disengaja (11)".

## Tabel dan RLS

Migration `20261216100000_nir_tabel.sql`, `20261216110000_nir_rls.sql`, `20261216120000_nir_fungsi.sql`, dijalankan berurutan. Semua tabel ber-RLS dan hak bawaan `anon`/`authenticated` dicabut lalu diberi ulang seperlunya.

| Tabel | Isi | Dibaca |
|---|---|---|
| `nir_template` | template berversi; versi aktif dan arsip terkunci (trigger) | Admin |
| `nir_sekolah` | pengaturan sekolah, template terpilih, kode akun, identitas, kelengkapan bawaan, peta akun wali kelas | Admin |
| `nir_periode`, `nir_periode_admin` | periode, status, salinan template tampil dan utuh, kelengkapan, validasi | Admin; wali kelas (`nir_periode` terbit yang memuat kelasnya) |
| `nir_kelas` | kelas per periode, wali kelas, ringkasan | Admin; wali kelas (kelasnya, periode terbit) |
| `nir_murid`, `nir_murid_alias` | identitas tetap per sekolah, token, aktif; ejaan lain | Admin; wali kelas (`nir_murid` siswa kelasnya pada periode terbit terbaru) |
| `nir_siswa_periode` | dataset siap tampil per siswa per periode | Admin; wali kelas (kelasnya, periode terbit) |
| `nir_tindak_lanjut` | master berversi, status `menunggu_persetujuan`/`disetujui`/`ditolak`/`diganti` | Admin; wali kelas (baris `disetujui` template periodenya) |
| `nir_template_wa` | pesan WhatsApp per akun wali kelas | wali kelas pemilik; Admin |
| `nir_akses_log` | jejak kejadian, klien sebagai HMAC IP, tanpa nama dan token | Admin |
| `nir_laju_klien`, `nir_rahasia` | penghitung pembatas laju, kunci HMAC | tidak ada (tanpa policy, tanpa grant) |

Status (periode, master tindak lanjut, aktif murid), token, dan pengikatan wali kelas hanya berubah lewat fungsi SECURITY DEFINER, tidak lewat grant kolom. Satu-satunya fungsi untuk `anon` adalah `nir_rapor_publik(token)`: `search_path` kosong, keluaran daftar putih, galat seragam `tidak_berlaku`/`batas_laju`, pembatas laju tiga lapis (per klien, global dan ember bersama, per murid per klien) dengan alamat klien hanya dari `cf-connecting-ip`. Log disimpan 90 hari; ringkasan kegagalan buka tautan (`buka_gagal` satu baris per klien per menit, `gagal_tanpa_ip` satu baris per menit) 14 hari.

Rute `/r/:token` ada di `web/vercel.json` dan `web/public/.htaccess` (aturan satu segmen `^r/[^/]+/?$`) beserta lima header (noindex, `Referrer-Policy: no-referrer`, larangan bingkai dua bentuk, `Cache-Control: no-store`), dijaga `web/scripts/nir/rute.test.js`.

## Keputusan terkunci

| Tanggal | Keputusan |
|---|---|
| 2026-12-16 | Nama modul New Intelligence Report, kode `nir`. |
| 2026-12-16 | Sumber data Superhuman Docs lewat API dengan token di secret server; CSV ekspor tetap diterima sebagai jalur cadangan. |
| 2026-12-16 | Satu mesin, template laporan berversi per jenis instrumen, penarikan per periode. Setiap periode menyimpan salinan versi template yang dipakainya. |
| 2026-12-16 | `GRAND PERSEN` dan `TOTAL Kx PERSEN` dipakai apa adanya; R1 sampai R16 menjadi parameter template. |
| 2026-12-16 | Orang tua tanpa akun; tautan acak tetap per siswa (16 byte, base64url 22 karakter) di `/r/<token>`, saringan periode di halaman, QR dari tautan itu (D1). |
| 2026-12-16 | Identitas siswa disimpan FIR, dicocokkan lewat nama per sekolah dengan antrean konfirmasi. Siswa pindah kelas dengan nama unik di sekolah dicocokkan otomatis dengan peringatan (A7). |
| 2026-12-16 | Akun wali kelas dibuat saat terbit, PIN 6 angka tanpa CAPTCHA (D7); username `<kode akun>.<nama-wali-kelas>` (D5); akun WaliKelas lama dengan username sama dipakai ulang dan diikat (D4). Terbit diblokir bila ada kelas tanpa akun (D3). |
| 2026-12-17 | Font kembali Google Sans Flex (web dan PDF); PDF perlu perhatian tanpa persen; dua wali kelas per kelas; logo sekolah wajib. |
| 2026-12-16 | Font Archivo (pengecualian dari Google Sans Flex, dicabut 2026-12-17), ikon Material Design varian Filled. |
| 2026-12-16 | Tindak lanjut: master per (indikator, kategori), jumlah tahap bebas 1 sampai 5, wajib disetujui sebelum tayang; teks mengikuti versi disetujui terbaru (A5, D2). Terbit diblokir bila siswa butuh kunci tanpa versi disetujui (A4). |
| 2026-12-16 | PDF ditahan otomatis di bawah ambang template, bawaan 0,5, admin bisa membatalkan per siswa (A1). |
| 2026-12-16 | Berita Baik Telkom mengikuti skrip sekolah (indikator teratas walau belum tercapai); template baru memilih lewat `berita_baik_wajib_tercapai`, bawaan `true` (A2). |
| 2026-12-16 | Mematikan modul untuk satu sekolah mematikan semua tautan orang tua sekolah itu (D6). Log akses 90 hari (D8). |
| 2026-12-17 | Master tindak lanjut dari Excel database tindak lanjut sekolah langsung disetujui saat diunggah, lewat `nir_setujui_tindak_lanjut` (peninjau dan waktu tercatat). Baris yang diketik atau disunting di CMS tetap menunggu persetujuan (A4a). |
| 2026-12-17 | Kegagalan buka tautan dicatat satu baris ringkasan per (klien, menit) dan disimpan 14 hari (D8a). |

Keputusan bertanda "bawaan, bisa diubah pemilik produk" di `docs/nir/keputusan-gerbang-1.md` (A1, D4, D8a) tetap berlaku sampai pemilik produk mengubahnya.

## Keputusan terbuka

Aturan kunci kelas (teks yang dibuang, sinonim, potongan pertama wajib jenjang) diisi di langkah Sumber pendukung wizard, dengan isian "Coba label kelas" yang menampilkan kuncinya langsung; tabel acuan sidik dipilih lewat centang di langkah Sidik formula (ditambahkan 2026-12-17).

1. **Lint seluruh repo.** `npm run lint` masih 23 galat di 9 berkas di luar `nir` yang sudah ada sebelum branch ini; berkas `nir` dan berkas yang disentuh branch 0 galat. Perlu keputusan: perbaiki di branch terpisah, atau batasi definisi selesai pada berkas `nir`.
2. **Header IP di produksi (RA10).** Belum diketahui apakah Supabase meneruskan `cf-connecting-ip` ke PostgREST. Bila tidak, semua pengunjung berbagi satu ember pembatas laju. Diperiksa lewat runbook V4.
3. **Header `/r/` di LiteSpeed Hostinger (RA4).** Bergantung pada `Header ... env=`; hanya bisa dipastikan dengan `curl -I` sesudah rilis (runbook V3).
4. **Policy modul lain untuk akun wali kelas (RA2).** Policy `mi_input`, `karakter_summary`, `schools`, `school_modules`, `profiles` di produksi tidak ada di repo. Wajib diperiksa per sekolah sebelum terbit pertama (runbook V5).
5. **Asumsi API Superhuman A1 sampai A13** (`docs/nir/superhuman-api.md` bagian 5) belum diuji dengan token sungguhan. Sidik template Telkom memang perlu direkam ulang lewat API karena teks formula REST berbeda dari arsip MCP (A8).
6. **Di luar cakupan versi pertama**: penilai ganda, grafik tren, nomor WhatsApp orang tua, tampilan Kepala Sekolah dan Yayasan, penarikan terjadwal.

## Menjalankan

```bash
cd web
npm test              # 637 uji, termasuk angka bundle bila web/nir-data-lokal/ ada
npm run nir:hitung    # bangun dataset dari bundle lokal
npm run dev
```

**`npm run nir:hitung`** (`web/scripts/nir/hitung.mjs`) membaca bundle "Paket Programmer" di `web/nir-data-lokal/2_data_masukan` (CSV per jenjang, sheet `KELENGKAPAN PDF`, sheet tindak lanjut) dengan template Telkom, lalu menulis `web/nir-data-lokal/hasil/dataset.json`. Layar terminal hanya mencetak jumlah: siswa, kelas, Terbaik, Perlu Perhatian, Belum Lengkap, PDF ditahan, kunci tindak lanjut, galat, peringatan. Untuk bundle November 2026 angkanya 1.099, 31, 516, 109, 7, 1, dengan 680 tindak lanjut. Sheet master bundle tidak membawa status, jadi teks tindak lanjut tidak ditulis kecuali dijalankan `npm run nir:hitung -- --master-disetujui` (penanda eksplisit untuk demo lokal, tercatat di keluaran). Perintah ini alat lokal; ia tidak menulis ke Supabase dan tidak dipakai jalur produksi.

**Uji Edge Function** butuh Deno dan tidak ikut `npm test`:

```bash
deno check supabase/functions/nir-superhuman/index.ts
deno test --allow-read --allow-env supabase/functions/nir-superhuman/index.test.ts
```

**Pratinjau dev** (hanya `npm run dev`, Supabase tiruan di memori, tidak masuk build produksi):

| Alamat | Isi | Parameter |
|---|---|---|
| `?preview=nir-rapor` | rapor web orang tua | `&data=`, `&siswa=<nomor urut atau kunci>`, `&keadaan=tidak-berlaku\|batas-laju\|memuat\|gagal` |
| `?preview=nir-walas` | dashboard wali kelas | `&data=`, `&kelas=<nomor urut akun wali kelas, mulai 1>` |
| `?preview=nir-pdf` | PDF satu siswa | `&data=`, `&siswa=`, `&ekstrem=1` (teks terpanjang) |
| `?preview=nir-cms` | seluruh CMS dari template sampai terbit | `&data=`, `&mulai=awal\|siap`, `&layar=integrasi\|template\|sekolah\|periode\|tindak-lanjut\|akun` |

`&data=` menerima `telkom` (fixture sintetis template Telkom, dua periode), `variasi-a` (tiga karakter, skala lima tingkat, dua tahap), `variasi-b` (enam karakter, skala tiga tingkat, satu tahap), dan `bundle` (data asli dari `web/nir-data-lokal/` lewat plugin dev `/__nir-bundle/`, hanya dari loopback). Pratinjau tidak pernah mengubah status master: baris yang belum disetujui dibuang sebelum ditanam, kecuali `nir-cms&mulai=siap&data=variasi-b`, yang sengaja menyisakan satu baris menunggu supaya terbit terblokir.

**Pemasangan ke produksi** dan setup SMA Telkom Bandung: `docs/nir/runbook-pemasangan.md`. Pekerjaan admin bulanan: `docs/nir/panduan-admin.md`.

## Data lokal

- `web/nir-data-lokal/` berisi bundle asli SMA Telkom Bandung (nama siswa, nilai) dan hasil `nir:hitung`. Folder ini ada di `web/.gitignore` dan tidak boleh di-commit. Nama asli label S1 sampai S5 di `docs/nir/angka-kunci.md` hanya ada di `web/nir-data-lokal/uji/angka-kunci-siswa.json`.
- Uji yang membaca bundle (`web/scripts/nir/bundle.test.js`) dilewati bila folder itu tidak ada.
- Fixture di `web/src/pages/nir/lib/__fixtures__/` memakai nama sintetis. `web/scripts/nir/fixtureTanpaNamaAsli.test.js` memastikan tidak ada nama dari bundle di kode, fixture, `docs/nir/`, dan rencana induk.
- Excel username dan PIN dari CMS dan PDF dari dashboard diunduh ke komputer pengguna, tidak disimpan di server. Jangan menaruhnya di folder repo.
