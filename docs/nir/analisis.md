# Analisis data modul New Intelligence Report (`nir`)

Fase 1, agen `nir-analis`, 16 Des 2026. Masukan: bundle "Paket Programmer" SMA Telkom Bandung di `web/nir-data-lokal/` (panduan formula R1-R16, alur data Superhuman, tiga CSV ekspor, sheet `KELENGKAPAN PDF`, sheet tindak lanjut, `laporan_karakter.json`, `hitung_rapor_karakter.py`, arsip struktur tabel dan formula).

Diperbarui 16 Des 2026 untuk keputusan gerbang 1 (`docs/nir/keputusan-gerbang-1.md`): A1-A7, C2, C5, C8, C10-C13, dan bentuk sidik tabel acuan C4 di template. Bila dokumen ini bertentangan dengan keputusan itu, keputusan yang berlaku.

Dokumen ini berisi kontrak dataset (bagian 1), spesifikasi template (2), template SMA Telkom Bandung (3), kasus tepi (4), fixture sintetis (5), selisih dengan skrip Python (6), dan daftar keputusan (7). Angka kunci uji ada di `docs/nir/angka-kunci.md`.

Istilah: **mesin** = importer murni `bangunDataset(sumber, template, opsi)` milik `nir-mesin`. **S** = Superhuman (API atau CSV ekspor). **T** = template. **K** = kelengkapan periode (bagian 1.7). **M** = mesin. **A** = admin di CMS. **TL** = master tindak lanjut.

Temuan data yang membentuk kontrak ini:

- Nilai dari API Superhuman berupa angka presisi penuh (`0.7857142857142857`) atau teks berkoma (`"1,0"`) di kolom yang sama jenisnya. CSV ekspor menulis `78.5714%` (GRAND, TOTAL) dan `"0,50"` (indikator). Persen tampil dan rata-rata kelas dari kedua bentuk sama persis untuk 1099 siswa dan 31 kelas.
- ID tabel dan ID kolom yang dipakai (`Approval Individu` dan 21 kolom nilai) sama di dokumen X, XI, dan XII.
- Kolom `Kelas` di Superhuman bertipe teks kaya; adaptor wajib mengubahnya ke teks biasa.
- Rumus `TOTAL Kx PERSEN` menyaring baris lewat `Nama`, jadi dua siswa bernama sama dalam satu dokumen akan saling mencampur nilai karakter.
- Sheet tindak lanjut sekolah lain punya kolom tambahan (`Semester`, `Bulan`, `Pembiasaan`, `Deskripsi Rubrik`) sehingga posisi kolom tahap berbeda. Pembacaan wajib lewat judul kolom, bukan posisi.
- Seri antarkarakter sering: 914 dari 1099 siswa punya minimal dua karakter bernilai sama, 624 di antaranya seri tepat di batas Top 3. Seri Berita Baik terjadi pada 1069 siswa. Urutan semua karakter berbeda dari urutan instrumen pada 602 siswa.

---

## 1. Kontrak dataset

Satu dataset = satu periode satu sekolah, hasil `bangunDataset`. Semua turunan dihitung mesin di jalur unggah, termasuk bendera yang menentukan warna dan badge (C8); jalur baca (rapor web, dashboard, PDF) hanya menampilkan dan tidak membandingkan ambang. Jumlah karakter, indikator, tingkat skala, dan tahap tindak lanjut selalu dibaca dari template; tidak ada angka 4, 16, 80, 75, atau 3 yang tertanam di kode.

Satuan: `nilai` selalu pecahan 0 sampai 1 (atau `null` bila belum dinilai dan template memakai `belum_dinilai_dalam_rata: "abaikan"`). `persen` selalu bilangan bulat 0 sampai 100 hasil half-up, atau `null`.

### 1.1 Per siswa per periode (`siswa[]`)

Kolom **Publik** menandai kunci di `KUNCI_DATA_PUBLIK` (dibaca orang tua lewat `nir_rapor_publik`). Kunci lain hanya untuk dashboard wali kelas, CMS, atau uji.

| Kolom | Tipe | Pengisi | Aturan | Publik | Keterangan |
|---|---|---|---|---|---|
| `kunci_sumber` | text | M | 1.4 | | `kelas_kunci + "\|" + kunci_nama`, unik per periode. Dipakai pencocokan identitas dan uji; tidak pernah tampil dan tidak dipakai di tautan. Kolom tabel, dibuang dari `data` |
| `murid_id` | uuid | M + A | 1.8 | | identitas tetap lintas periode. Kolom tabel |
| `jenjang` | text | M dari S | `sumber.jenjang` | | contoh `X`, `XI`, `7` |
| `kelas_kunci` | text | M dari S | 1.4 | | contoh `X\|1`, `XI\|MIGEO\|1` |
| `nama_sumber` | text | S | | | nama apa adanya setelah trim dan spasi tunggal |
| `nama` | text | M | aturan 0.4 panduan | ya | Title Case untuk tampil |
| `no` | int | M | R15 | | urut nama tampil per kelas, perbandingan code point, mulai 1 |
| `nilai_akhir` | numeric 0..1 / null | S (cara `kolom`) atau M (cara `rata_karakter`) | R1 | | apa adanya dari sumber, tidak dibulatkan (A6) |
| `nilai_akhir_persen` | int / null | M | R1 | ya | half-up, lihat 1.5. `null` berarti siswa belum dinilai sama sekali (A3); tampilan menulis `tampilan.label.nilai_belum_dinilai` |
| `nilai_tercapai` | bool / null | M | C8 | | `nilai_akhir_persen >= aturan.ambang_warna_bar_dashboard`; `null` bila `nilai_akhir_persen` null. Warna bar Nilai di dashboard |
| `karakter[]` | array, urut instrumen | M | R2, R7 | ya | tiap butir: `kode` text, `nilai` numeric/null, `persen` int/null, `jumlah_indikator` int, `jumlah_dinilai` int, `tercapai` bool (`nilai >= ambang_tercapai_karakter`, false bila null). `tercapai` menentukan warna bar karakter |
| `indikator[]` | array, urut instrumen | M | R3 sampai R6 | ya | tiap butir: `kode`, `karakter`, `nilai` numeric/null, `persen` int/null, `kategori` (kode tingkat skala), `tercapai`, `perlu_perhatian`, `belum_dinilai` (tiga bendera disalin dari tingkat). Pada `nol`, indikator belum dinilai bernilai 0 dan persen 0; pada `abaikan`, null |
| `urutan_karakter` | text[] (semua karakter) | M | R8, C2 | ya | semua kode karakter: yang bernilai urut nilai turun, seri dipecah urutan instrumen (toleransi 1e-9), lalu yang bernilai null menurut urutan instrumen. Urutan kartu "Pencapaian per Karakter" di web |
| `top_karakter` | text[] (0..`top_n`) | M | R8 | ya | awalan `urutan_karakter` yang bernilai, dipotong `top_n` |
| `karakter_tercapai` | int | M | R7 | ya | |
| `total_karakter` | int | T | | ya | |
| `indikator_tercapai` | int | M | R5 | ya | dari bendera `tercapai` tingkat skala |
| `total_indikator` | int | T | | ya | |
| `perlu_perhatian` | text[] | M | R6, R10 | ya | semua indikator perlu perhatian, urut nilai naik, seri pakai urutan instrumen |
| `jumlah_perlu_perhatian` | int | M | R6 | | panjang `perlu_perhatian` |
| `perlu_perhatian_pdf` | text[] | M | R10 | | `perlu_perhatian` dipotong `maks_perlu_perhatian_pdf` |
| `berita_baik` | text / null | M | R9, A2 | ya | kode indikator; lihat aturan `berita_baik_wajib_tercapai` di 2.5 |
| `indikator_belum_dinilai` | text[] | M | R11 | | |
| `penilaian_belum_lengkap` | bool | M | R11 | ya | sama dengan badge Belum Lengkap |
| `pdf_ditahan` | bool | M + A | `aturan.tahan_pdf`, A1 | | otomatis dari aturan, admin boleh membatalkan atau menahan manual per siswa. Kolom tabel |
| `alasan_tahan` | text / null | M + A | A1 | | `tanpa_nilai_akhir` (diperiksa lebih dulu), `proporsi_dinilai`, atau `manual`. Kolom tabel |
| `badge_terbaik` | bool | M | R12 | | |
| `badge_perlu_perhatian` | bool | M | R13 | | `nilai_akhir_persen < badge.perlu_perhatian_di_bawah_persen`; false bila null (A3) |
| `badge` | text[] | M | R11-R13, C8 | | kode badge yang tampil, urutan tetap `terbaik`, `perlu_perhatian`, `belum_lengkap`; label dari `tampilan.label.badge_<kode>` |
| `tindak_lanjut` | array `{indikator, kategori}` | M | R16, A4, A5 | ya | hanya kunci; teks tahap dibaca dari master TL `disetujui` terbaru (A5). Urutan sama dengan `perlu_perhatian` |

Teks karakter dan indikator tidak disalin per siswa; tampilan mengambilnya dari salinan template yang disimpan di periode.

Invarian yang diuji: `top_karakter` sama dengan awalan bernilai `urutan_karakter`; `badge` konsisten dengan tiga bendera `badge_*`/`penilaian_belum_lengkap`; `nilai_tercapai` tidak pernah true bila `nilai_akhir_persen` null.

### 1.2 Per kelas per periode (`kelas[]`)

| Kolom | Tipe | Pengisi | Aturan | Keterangan |
|---|---|---|---|---|
| `jenjang` | text | M | | |
| `kelas_kunci` | text | M | 1.4 | |
| `kelas_label` | text | K | 1.7 | contoh `Kelas X - 1` |
| `urutan` | int | M | | urut jenjang (`sumber.jenjang.urutan`), lalu urutan alami label (angka dibandingkan sebagai angka); hanya kelas yang punya siswa |
| `wali_kelas` | text | K | 1.7 | per periode (C5) |
| `total_siswa` | int | M | | semua siswa termasuk yang tanpa nilai |
| `jumlah_bernilai` | int | M | | siswa dengan `nilai_akhir` bukan null |
| `rata_rata` | numeric | M | R14, A3 | rata-rata `nilai_akhir` siswa bernilai, belum dibulatkan |
| `rata_rata_persen` | numeric(5,2) | M | R14 | half-up 2 desimal dari `rata_rata x 100`; tampil dengan koma (`83,62%`) |
| `persen_tertinggi` | int / null | M | R12 | |
| `jumlah_terbaik` | int | M | R12 | |
| `jumlah_perlu_perhatian` | int | M | R13 | |
| `jumlah_belum_lengkap` | int | M | R11 | |
| `jumlah_pdf_ditahan`, `jumlah_pdf` | int | M | | nilai saat draf. Dashboard menghitung ulang dari kolom `pdf_ditahan` (C15) |
| `jumlah_tindak_lanjut`, `jumlah_siswa_tindak_lanjut` | int | M | R16 | |

Kepala sekolah, tempat, dan tanggal tanda tangan tidak lagi per kelas; ketiganya isian periode (1.3, C5).

### 1.3 Per periode (`periode`)

| Kolom | Tipe | Pengisi | Keterangan |
|---|---|---|---|
| `label` | text | K (A) | contoh `November 2026` |
| `sekolah_nama` | text | A | dari Pengaturan sekolah (`opsi.sekolah_nama`), bukan dari `Basic Data` Superhuman |
| `tempat`, `tanggal`, `kepala_sekolah` | text | K | isian periode (C5); `tanggal` = tanggal tanda tangan berupa teks tampil |
| `template` | jsonb | T | salinan utuh template beserta `kode` dan `versi` yang dipakai |
| `sumber` | jsonb | M | jalur (`superhuman`/`csv`), dokumen atau berkas per jenjang, waktu tarik |
| `sidik_formula_hasil` | jsonb | M | per peran dan per `tabel_acuan.<tabel_id>`: `cocok`, `berubah`, atau `tidak_diperiksa` |
| `jumlah_siswa`, `jumlah_kelas` | int | M | |
| `jumlah_terbaik`, `jumlah_perlu_perhatian`, `jumlah_belum_lengkap`, `jumlah_pdf_ditahan`, `jumlah_pdf` | int | M | |
| `jumlah_tindak_lanjut`, `jumlah_siswa_tindak_lanjut` | int | M | |
| `tindak_lanjut_per_kategori` | jsonb `{kode_tingkat: int}` | M | hanya kategori yang muncul |
| `per_jenjang` | jsonb `{jenjang: {siswa, kelas, siswa_tindak_lanjut}}` | M | |
| `kunci_tindak_lanjut_terpakai` | text[] | M | A4: semua pasangan `indikator\|kategori` yang dipakai minimal satu siswa, urut indikator menurut instrumen lalu tingkat menurut skala. Dibandingkan dengan master saat terbit |
| `validasi` | jsonb `{galat[], peringatan[]}` | M | galat memblokir simpan Draf; lihat 1.6 |
| `status` | text | A | `draf` atau `terbit` |

### 1.4 Normalisasi kunci

- **Kunci kelas** (aturan 0.5 panduan, `kunci_kelas()` skrip): buang setiap teks di `sumber.kelas.buang_teks`, pecah dengan regex `sumber.kelas.pemisah`, buang token kosong, ubah ke huruf besar bila `huruf_besar`, ganti token lewat `sinonim`, gabung dengan `|`. `Kelas X-1` dan `Kelas X - 1 - SMA Telkom Bandung` menjadi `X|1`; `Kelas XI MIGO 1` dan `Kelas XI - MIGEO - 1 - SMA Telkom Bandung` menjadi `XI|MIGEO|1`. Pencocokan selalu persamaan kunci utuh, tidak pernah potongan teks. Fungsi ini idempoten, jadi `kunci` di kelengkapan boleh sudah berbentuk kunci.
- Bila `token_pertama_wajib_jenjang`, token pertama kunci kelas wajib sama dengan jenjang dokumen; selisih menjadi galat.
- **Kunci nama**: trim, spasi beruntun jadi satu, huruf besar, apostrof tipografis (`’`, `‘`) jadi `'`. Nama tampil tetap memakai karakter aslinya.
- **Title Case**: trim dan spasi tunggal dulu, lalu setiap potongan yang dipisah spasi, `-`, atau `.` diberi huruf kapital di depan dan huruf kecil sisanya; huruf setelah apostrof tetap kecil (`Rif'at`, `Nur’aini`). Untuk nama orang di kelengkapan (`nama_orang: "title_case_gelar_utuh"`), bagian setelah koma pertama (gelar) dibiarkan apa adanya.

### 1.5 Pembacaan nilai dan pembulatan

`sumber.format_nilai`:

- `otomatis` (Telkom, sama dengan `angka()` skrip): trim; kosong berarti sel kosong; buang `%`, koma jadi titik; bila ada `%` bagi 100; bila hasil lebih dari 1,0000001 bagi 100. Akibatnya `"1"` dibaca 100%, `"75"` dibaca 75%.
- `persen_0_100`: angka 0 sampai 100, selalu dibagi 100. `"1"` dibaca 1%.
- `kode_tingkat`: sel berisi `kode_sel` tingkat skala (`M`, `B`, `MB`), dibandingkan setelah trim dan huruf besar; nilai diambil dari tingkat itu.
- Teks yang tidak bisa dibaca atau kode tingkat tak dikenal menjadi galat `nilai_tak_terbaca`; nilai di luar 0 sampai 1 setelah dibaca menjadi `nilai_di_luar_skala`. Keduanya dengan alamat dokumen, baris, dan kolom.
- Skala diskret: nilai indikator dipakai apa adanya (0,7549 tetap 0,7549 dan tampil 75%); kategorinya tingkat yang `nilai`-nya berjarak paling jauh `toleransi`. Tanpa tingkat yang cocok: `nilai_di_luar_skala`, tidak dibulatkan ke tingkat terdekat.
- Nilai dipakai apa adanya per jalur (A6): API presisi penuh, CSV empat desimal persen. Uji bundle berjangkar pada CSV.

Pembulatan (aturan 0.2 panduan): half-up, sekali, di langkah terakhir. Mesin membulatkan dari nilai desimal yang tertulis, bukan dari hasil kali float. `0.285 * 100` di JavaScript (dan Python) menghasilkan `28.499999999999996`, jadi `Math.round(x * 100)` memberi 28 padahal 28,5 harus menjadi 29. Cara yang disarankan: bersihkan derau float dengan `Number(x.toFixed(10))`, lalu geser desimal lewat notasi eksponen (`Math.round(Number(v + "e" + d))`). Vektor uji ada di `vektor-uji.json` bagian `pembulatan`.

Perbandingan nilai untuk seri (urutan karakter, Top N, Berita Baik, urutan perlu perhatian) memakai toleransi 1e-9, karena rata-rata yang secara matematis sama bisa berbeda di bit terakhir: `(0.2 + 0.2 + 0.2) / 3 = 0.20000000000000004` sedangkan karakter berindikator satu bernilai `0.2`.

### 1.6 Validasi

Isu ditulis `{kode, pesan, lokasi}`. Fixture menyebut isu sebagai `kode` atau `kode:detail`; aturannya di 5.2.

| Kode | Jenis | Detail di fixture | Pemicu |
|---|---|---|---|
| `kolom_tidak_ada` | galat | judul atau id kolom | kolom template tidak ada di sumber |
| `jenjang_tak_terbaca` | galat | petunjuk jenjang (judul dokumen atau nama berkas) | pola jenjang tidak cocok |
| `jenjang_kelas_tidak_cocok` | galat | kunci kelas | token pertama kunci kelas beda dari jenjang dokumen |
| `kelas_tanpa_kelengkapan` | galat | kunci kelas | kelas di sumber tanpa baris kelengkapan |
| `nilai_tak_terbaca` | galat | judul kolom | 1.5 |
| `nilai_di_luar_skala` | galat | judul kolom | 1.5 |
| `sel_kosong` | galat | judul kolom | sel kosong pada skala `sel_kosong: "galat"` |
| `cek_silang_gagal` | galat | judul kolom | nilai karakter atau nilai akhir dari kolom beda dari rata-rata turunannya lebih dari `cek_silang.toleransi` |
| `nama_ganda` | galat | kunci nama | kunci nama sama dua kali dalam satu dokumen, walau beda kelas |
| `kunci_sumber_ganda` | galat | kunci sumber | |
| `tahap_tanpa_awalan` | galat | nomor baris sheet | sel tahap tanpa awalan `Tahap n:` (atau nomor salah) bila `awalan_wajib` |
| `indikator_master_tak_dikenal`, `kategori_master_tak_dikenal` | galat | nomor baris sheet | teks indikator atau label rubrik master tidak ada di template |
| `kelengkapan_tidak_seragam` | galat | label kelas | tempat, tanggal, atau kepala sekolah beda antarbaris sheet kelengkapan (C5) |
| `kelas_tanpa_siswa` | peringatan | kunci kelas | kelas di kelengkapan tanpa siswa; kelas tidak dibuat |
| `sidik_tidak_diperiksa` | peringatan | | jalur CSV |
| `sidik_berubah` | peringatan, blokir terbit | peran | |
| `siswa_tanpa_nilai` | peringatan | kunci sumber | `nilai_akhir` null (A3) |
| `tahan_pdf_otomatis` | peringatan | kunci sumber | A1 |
| `pindah_kelas` | peringatan | murid_id | A7 |
| `murid_tidak_muncul` | peringatan | murid_id | murid periode lalu yang tidak dicocokkan dan tidak diusulkan di antrian |
| `murid_nonaktif_muncul` | peringatan | murid_id | |

Blokir terbit (bukan Draf): `sidik_berubah`, antrian identitas belum kosong, kelas tanpa akun wali kelas (D3), dan `tindak_lanjut_belum_disetujui`: ada kunci di `periode.kunci_tindak_lanjut_terpakai` yang belum punya master `disetujui`. Layar Periode menyebut kunci itu satu per satu (A4).

### 1.7 Kelengkapan periode (C5)

Satu bentuk untuk jalur xlsx dan cms, dipakai `bangunDataset` lewat `sumber.kelengkapan`:

```json
{ "periode": { "label": "November 2026", "tempat": "Bandung", "tanggal": "23 Desember 2026", "kepala_sekolah": "Hj. Sri Contoh, M.Pd." },
  "kelas": [ { "kunci": "X|1", "label": "Kelas X - 1", "wali_kelas": "Ratna Fiktif, S.Pd." } ] }
```

- Isian periode diisi admin saat memulai draf (`nir_mulai_draf`). `nir_sekolah` hanya menyimpan nilai bawaan untuk mengisi formulir, jadi rapor periode lama tidak ikut berubah saat bawaan disunting.
- Jalur xlsx: `bacaKelengkapan(barisSheet, template)` membaca kolom `sumber.kelengkapan.kolom`, membuang `label_kelas_buang_akhiran` dari label, menerapkan `nama_orang` ke wali kelas dan kepala sekolah, mengosongkan `periode.label`, dan memberi galat `kelengkapan_tidak_seragam` bila tempat, tanggal, atau kepala sekolah beda antarbaris. Di bundle ketiganya seragam di semua baris.
- Jalur cms: admin mengisi bentuk yang sama langsung.

### 1.8 Identitas lintas periode (A7, C3)

`cocokkanIdentitas` mengikuti aturan arsitektur bagian 9.1: kunci nama persis dengan satu kandidat dicocokkan otomatis (kelas berbeda memberi `pindah_kelas`, A7); kandidat ganda atau tanpa kandidat persis masuk antrian; siswa tanpa kandidat dianggap baru hanya bila sekolah belum punya periode terbit, selain itu masuk antrian dengan usulan boleh kosong dan bisa diputuskan lewat aksi massal "jadikan siswa baru". Murid tanpa `nir_siswa_periode` tidak pernah jadi kandidat. Fixture `telkom-sintetis-p2.hasil.json` menguji semuanya.

---

## 2. Spesifikasi template laporan

Template adalah satu dokumen JSON berversi (`skema: "nir-template/1"`). Template tidak menyimpan data siswa, nama wali kelas, atau teks tindak lanjut. Tiga contoh lengkap ada di `web/src/pages/nir/lib/__fixtures__/template-*.json`.

### 2.1 Kepala

| Kunci | Tipe | Wajib | Arti |
|---|---|---|---|
| `skema` | `"nir-template/1"` | ya | versi bentuk dokumen |
| `kode` | text slug | ya | identitas jenis instrumen, tetap antarversi |
| `nama` | text | ya | |
| `versi` | int | ya | naik setiap kali isi berubah; periode menyimpan salinan versi yang dipakai |
| `catatan` | text | tidak | |

### 2.2 `sumber`

| Kunci | Tipe | Arti |
|---|---|---|
| `jalur` | `("superhuman"\|"csv")[]` | jalur unggah yang didukung |
| `tabel_siswa` | `{nama, id, view_setara[]}` / null | tabel Superhuman satu baris per siswa; `view_setara` boleh dipakai karena isi baris dan kolomnya sama |
| `kolom.nama`, `kolom.kelas`, `kolom.jenjang` | `{id, judul, teks_kaya?}` / null | `id` = ID kolom Superhuman (jalur API), `judul` = judul kolom (jalur CSV). `teks_kaya: true` berarti adaptor wajib mengubah ke teks biasa |
| `kolom.nilai_akhir` | `{id, judul}` / null | null berarti nilai akhir dihitung mesin (`aturan.nilai_akhir.cara` wajib `rata_karakter`) |
| `kolom.karakter` | `{kode_karakter: {id, judul}}` | boleh kosong bila `aturan.nilai_karakter.cara = "rata_indikator"` |
| `kolom.indikator` | `{kode_indikator: {id, judul}}` | wajib satu entri per indikator instrumen |
| `format_nilai` | `"otomatis"\|"persen_0_100"\|"kode_tingkat"` | lihat 1.5 |
| `jenjang` | `{cara, pola[], urutan}` | `cara`: `dokumen` (regex bergrup `jenjang` pada judul dokumen Superhuman atau nama berkas CSV), `pola_kelas` (regex pada kunci kelas), `kolom` (dari `kolom.jenjang`). `urutan`: daftar eksplisit atau `"alami"` |
| `kelas` | `{buang_teks[], pemisah, sinonim{}, huruf_besar, token_pertama_wajib_jenjang}` | lihat 1.4 |
| `nama_siswa` | `{kunci[], tampil}` | langkah normalisasi kunci nama dan cara tampil |
| `kelengkapan` | `{jalur: "xlsx", sheet, kolom{kelas, wali_kelas, kepala_sekolah, tempat, tanggal}, label_kelas_buang_akhiran, nama_orang}` atau `{jalur: "cms"}` | sumber isian periode dan wali kelas, lihat 1.7 |
| `tindak_lanjut` | `{jalur: "xlsx", sheet, kolom{indikator, kategori, tahap[]}, cocok_indikator, awalan_tahap, awalan_wajib}` atau `{jalur: "cms", cocok_indikator}` | cara mengimpor master TL. `cocok_indikator`: `teks_persis` (kolom indikator berisi teks rubrik) atau `kode`. `awalan_tahap` memakai `{n}` untuk nomor tahap. Kategori dicocokkan dengan `label_sumber` tingkat skala |
| `tabel_setup` | `{karakter{id, kolom}, rubrik{id, kolom}}` / null | tabel Superhuman yang dibaca wizard CMS (`instrumenDariSetup`) untuk mengisi `instrumen` |

### 2.3 `instrumen`

`karakter[]` berurutan; urutan ini sumber kebenaran untuk pemecah seri, urutan kartu, dan urutan kolom. Tiap karakter: `kode` (text unik, bebas format, tidak pernah di-parse atau dibandingkan sebagai teks untuk mengurutkan), `nama` (tampil), `nama_sumber` (nama di tabel Setup, dipakai mencocokkan), `indikator[]` berurutan dengan `kode` (unik se-instrumen) dan `teks`.

### 2.4 `skala`

| Kunci | Tipe | Arti |
|---|---|---|
| `jenis` | `"diskret"\|"rentang"` | diskret: nilai harus berjarak paling jauh `toleransi` dari salah satu `tingkat.nilai`. Rentang: tingkat dipilih dari `min` terbesar yang tidak melebihi nilai |
| `toleransi` | numeric | hanya untuk diskret; Telkom 0,005 (setara `round(v, 2)` di skrip) |
| `sel_kosong` | `"belum_dinilai"\|"galat"` | arti sel kosong |
| `tingkat[]` | array | urut dari tertinggi. Tiap tingkat: `kode` (kunci master TL), `nilai` (diskret; `null` untuk tingkat belum dinilai yang berasal dari sel kosong), `min` (rentang), `kode_sel` (format `kode_tingkat`), `label`, `label_sumber` (label kategori di sheet TL sumber), `warna` (`hijau`, `merah`, `ungu`, `abu`, dipetakan ke token modul), `tercapai`, `perlu_perhatian`, `belum_dinilai` (bool), `keterangan` |

`keterangan` adalah teks Arti Penilaian di web (C13), mis. "Nilai 75% · tercapai". Legenda menampilkan tingkat yang `keterangan`-nya tidak null, urut skala, dengan `label` sebagai pil. Tingkat belum dinilai di Telkom ber-`keterangan` null sehingga tidak tampil, sesuai prototipe.

Aturan konsistensi yang diperiksa saat template disimpan: tepat satu tingkat `belum_dinilai`; tidak ada tingkat yang `tercapai` dan `perlu_perhatian` sekaligus; tingkat belum dinilai tidak `tercapai` dan tidak `perlu_perhatian`; `kode` unik. Tingkat yang tidak tercapai dan tidak perlu perhatian (netral, mis. `cukup`) boleh ada.

### 2.5 `aturan`

| Kunci | Tipe | Telkom | Arti |
|---|---|---|---|
| `nilai_akhir.cara` | `"kolom"\|"rata_karakter"` | kolom | R1 |
| `nilai_karakter.cara` | `"kolom"\|"rata_indikator"` | kolom | R2 |
| `belum_dinilai_dalam_rata` | `"nol"\|"abaikan"` | nol | `nol`: belum dinilai dihitung 0 (Superhuman). `abaikan`: dikeluarkan dari rata-rata; karakter tanpa indikator dinilai bernilai null; siswa tanpa karakter bernilai berarti `nilai_akhir` null dan siswa itu keluar dari rata-rata kelas, Terbaik, dan Perlu Perhatian (A3) |
| `cek_silang` | `{aktif, toleransi}` | aktif, 0,0001 | membandingkan kolom sumber dengan rata-rata turunannya |
| `ambang_tercapai_karakter` | numeric 0..1 | 0,75 | R7. Indikator tercapai memakai bendera tingkat (R5) |
| `badge.perlu_perhatian_di_bawah_persen` | int | 80 | R13, pada persen tampil |
| `badge.terbaik` | `"persen_tampil_tertinggi_kelas"` | | R12, boleh lebih dari satu |
| `badge.belum_lengkap` | `"ada_indikator_belum_dinilai"` | | R11 |
| `ambang_warna_bar_dashboard` | int | 80 | dipakai mesin untuk `nilai_tercapai` (C8); tampilan hanya membaca bendera |
| `top_n` | int | 3 | R8 |
| `maks_perlu_perhatian_pdf` | int | 3 | R10 |
| `berita_baik.cara` | `"indikator_tertinggi_karakter_teratas"` | | R9: indikator bernilai tertinggi di karakter pertama `top_karakter`, hanya indikator yang sudah dinilai |
| `berita_baik_wajib_tercapai` | bool, bawaan `true` | `false` | A2. `true`: kandidat juga harus `tercapai`; bila tidak ada, `berita_baik` null dan tampil `berita_baik_tidak_ada`. `false`: perilaku skrip (indikator teratas walau belum tercapai). Kunci boleh tidak ditulis; artinya `true` |
| `pemecah_seri` | `"urutan_instrumen"` | | R8, R9, R10 |
| `urutan_perlu_perhatian` | `"nilai_naik"` | | R10 |
| `urutan_siswa` | `"nama_tampil_codepoint"` | | R15; bukan `localeCompare` |
| `pembulatan` | `{cara: "half_up", desimal_persen: 0, desimal_rata_kelas: 2, pemisah_desimal: ","}` | | aturan 0.2 |
| `tahan_pdf` | `{proporsi_dinilai_kurang_dari, tanpa_nilai_akhir, manual}` | 0,5; true; true | A1: tahan otomatis bila indikator yang dinilai kurang dari proporsi ini atau nilai akhir null; `manual: true` berarti admin boleh membatalkan atau menahan per siswa |
| `per_halaman_dashboard` | int | 20 | |

### 2.6 `tindak_lanjut`

| Kunci | Tipe | Arti |
|---|---|---|
| `aktif` | bool | false menyembunyikan seluruh bagian tindak lanjut |
| `kunci` | `["indikator", "kategori"]` | master satu baris per pasangan |
| `untuk` | `"perlu_perhatian"` | kategori yang memicu tindak lanjut |
| `jumlah_tahap` | int | panjang wajib array tahap di master |
| `wajib_disetujui` | bool | hanya master berstatus `disetujui` yang dibaca jalur publik dan dashboard; teks mengikuti versi disetujui terbaru (A5). Kunci terpakai tanpa master disetujui memblokir terbit (A4) |

### 2.7 `tampilan`

`judul_pdf`, `judul_web`, `sapaan` ("Ananda"), `label{}` (semua teks tetap di PDF, web, dan dashboard, dengan placeholder `{n}`, `{x}`, `{sapaan}`, `{periode}`, `{tempat}`, `{tanggal}`; termasuk `nilai_belum_dinilai` untuk siswa tanpa nilai, A3), `berita_baik_kalimat` (placeholder `{indikator}`), `berita_baik_olah_teks` (`huruf_pertama_kecil`, `buang_titik_akhir`), `berita_baik_belum_dinilai` (dipakai bila `top_karakter` kosong atau karakter teratas punya `jumlah_dinilai` 0), `berita_baik_tidak_ada` (dipakai bila `berita_baik` null karena tidak ada kandidat yang tercapai), `format_kelas`, `nama_berkas_pdf`, `pesan_wa_bawaan`, `placeholder_wa_wajib[]`. Nama sekolah, logo, palet, dan font tidak di template; nama sekolah dan logo dari Pengaturan sekolah, palet dan font dari token modul.

`buang_titik_akhir` membuang semua titik dan spasi di ujung teks (seperti `rstrip('.')` skrip PDF). `huruf_pertama_kecil` mengecilkan huruf pertama saja, jadi template yang indikatornya berawalan nama diri atau akronim (mis. "Al-Qur'an") sebaiknya tidak memakai langkah ini.

**Nama berkas PDF (C10).** `nama_berkas_pdf` diisi `{nama}` (nama tampil), lalu `namaBerkasAman`: buang akhiran `.pdf`, simpan hanya huruf A-Z a-z, angka, spasi, `.`, `_`, `-` (daftar putih panduan bagian 3, sama dengan `nama_file_pdf()` skrip), buang spasi dan titik di awal serta spasi di akhir, tambahkan `.pdf`. Hasil kosong memakai cadangan. Apostrof lurus maupun tipografis ikut terbuang (`Muhammad Rif'at` menjadi `Laporan Karakter Muhammad Rifat.pdf`). Nama entri ZIP yang kembar diberi akhiran ` (2)`, ` (3)` sebelum `.pdf` (K28). Di bundle hasilnya sama dengan kolom `Nama File PDF` rekap Python untuk 1099 dari 1099 siswa.

### 2.8 `sidik_formula`

`{algoritma: "sha256", normalisasi: "hapus_semua_spasi", diambil_dari, kolom{peran: {id, ringkas?, sha256}}, tabel_acuan: SidikTabelAcuan[]}`. Peran memakai bentuk `nilai_akhir`, `karakter.<kode>`, `indikator.<kode>`. Sidik kolom = sha256 heksadesimal dari teks formula kolom setelah semua karakter spasi putih dihapus. Saat menarik periode, adaptor menghitung ulang sidik tiap kolom yang dipetakan; beda berarti `sidik_berubah` dan terbit diblokir sampai admin meninjau dan menaikkan versi template.

`tabel_acuan` memeriksa isi tabel konstanta (`Nilai Karakter`, `Kode Penilaian Approval Guru`) karena perubahan isinya tidak mengubah teks formula. Bentuknya satu untuk Edge Function, sumber, dan template (C4): `{tabel_id, nama, sha256, jumlah_baris, kolom_ids, harapan?}`, dibandingkan lewat `tabel_id`. `harapan` hanya catatan manusia (nilai yang diharapkan), tidak dibandingkan. `sha256: null` di template berarti sidik isi belum direkam; wizard CMS mengisinya dari respons `sidik-formula` saat versi template diaktifkan. Sampai sidik itu direkam, statusnya mengikuti jalur (arsitektur bagian 6, C4): di jalur API tabel tersebut berstatus `berubah`, jadi `sidik_berubah` muncul dan terbit diblokir; di jalur CSV statusnya `tidak_diperiksa` (peringatan `sidik_tidak_diperiksa`, tidak memblokir). Hal yang sama berlaku untuk sidik kolom Telkom yang diambil dari arsip MCP: jalur API melaporkan `sidik_berubah` sampai wizard menangkap ulang sidik lewat API dan menyimpannya sebagai versi template baru. Algoritma sidik isi tabel milik `nir-integrasi-superhuman`. Jalur CSV tidak punya formula maupun isi tabel acuan, jadi seluruh sidiknya `tidak_diperiksa`.

### 2.9 Batas atas yang dikunci mesin

Nilai ini konstanta mesin, bukan isi template. Template yang melanggar ditolak saat disimpan, dan wizard menjalankan uji ekstrem (`datasetEkstrem`, teks terpanjang di semua slot) sebelum versi diaktifkan.

| Batas | Nilai | Alasan |
|---|---|---|
| `top_n` | 1 sampai 3 | kartu Top di PDF berbagi baris dengan Berita Baik |
| `maks_perlu_perhatian_pdf` | 1 sampai 3 | tiap baris PDF memakan dua baris teks |
| jumlah karakter | 1 sampai 8 | kartu web dan baris "x dari N" |
| indikator per karakter | 1 sampai 10 | |
| total indikator | 1 sampai 40 | |
| tingkat skala selain belum dinilai | 2 sampai 6 | legenda Arti Penilaian dua kolom |
| `jumlah_tahap` | 1 sampai 5 | |
| panjang nama karakter | 40 karakter | satu baris di kartu Top PDF; Telkom terpanjang 32 |
| panjang teks indikator | 140 karakter (120 sampai 2026-12-17) | kalimat biasa sepanjang 140 tetap muat di PDF untuk 6 sampai 8 karakter; Telkom terpanjang 76, rubrik PAUD pertama 131 |
| panjang label tingkat | 20 karakter | label kecil di kanan baris PDF |
| panjang `keterangan` tingkat | 40 karakter | satu baris di legenda dua kolom |
| panjang nama siswa tampil | 60 karakter | Telkom terpanjang 39 |
| panjang nama wali kelas dan kepala sekolah | 50 karakter | kotak tanda tangan; Telkom terpanjang 37 |

---

## 3. Template SMA Telkom Bandung

Isi lengkap: `web/src/pages/nir/lib/__fixtures__/template-telkom.json` (kode `mcp-karakter-bulanan-walas`, versi 1). Bagian ini menjelaskan asal tiap nilai.

### 3.1 Pemetaan kolom (tabel `Approval Individu`, `grid-eelVGU_scS`)

ID kolom sama di dokumen X, XI, dan XII (dicek dari `ai_cols.json` ketiga dokumen). View setara: `PAGE 5 - Kelas Proses - Level 1` (`table-TMfTLs9QUr`), `Level 2` (`table-WNp1f-4vJZ`), `Data Siswa untuk Guru` (`table-Utc5ucMhRX`); ketiganya memakai ID kolom yang sama.

| Peran | Judul (CSV) | ID kolom |
|---|---|---|
| nama | `Nama` | `c-qzKoC-0slD` |
| kelas (teks kaya) | `Kelas` | `c-VPxUiY8v7H` |
| nilai_akhir | `GRAND PERSEN` | `c-q_W8hsYmZC` |
| karakter K1 sampai K4 | `TOTAL K1 PERSEN` ... `TOTAL K4 PERSEN` | `c-L0yzZDXA0N`, `c-XWzC7FYM7A`, `c-zaZ9WkqTmb`, `c-Gn7Ua2tDWe` |
| indikator K1P1 sampai K4P7 | `PERSENK1P1` ... `PERSENK4P7` | 16 ID di template |

Tabel Setup: `Karakter` (`grid-eSKPTavSVI`) dan `Rubrik Penilaian Guru` (`grid-lh_364yAay`, kolom `Kode Indikator`, `Indikator`, `Kode Karakter`). Tabel acuan: `Nilai Karakter` (`grid-0C5mHQ-CQb`, 2 baris, empat kolom nilai) dan `Kode Penilaian Approval Guru` (`grid-S7SyAKL0Wb`, 5 baris, kolom `Kode` dan `Nilai`), dari `catalog.json` arsip; `sha256` keduanya null sampai direkam wizard; selama itu jalur API melaporkan `sidik_berubah` (terbit diblokir) dan jalur CSV `tidak_diperiksa` (2.8).

### 3.2 Instrumen dan skala

Empat karakter berurutan K1 Empati (3), K2 Inisiatif (3), K3 Resiliensi (3, `nama_sumber` "Resilience"), K4 7 Kebiasaan Anak Indonesia Hebat (7); 16 teks indikator dari konstanta `RUBRIK` skrip, sama dengan tabel Rubrik. Skala diskret: Konsisten Muncul 1 dan Sering Muncul 0,75 (hijau, tercapai), Kadang Muncul 0,5 dan Belum Muncul 0,25 (merah, perlu perhatian), Belum Dinilai 0 (abu). `label_sumber` tingkat (`KONSISTEN MUNCUL`, `SERING MUNCUL`, `KADANG MUNCUL`, `BELUM MUNCUL`) mencocokkan kolom `Rubrik` sheet tindak lanjut.

Arti Penilaian (C13), dari panduan bagian 4 dan legenda `web_siswa_template.html`: "Nilai 100% · tercapai", "Nilai 75% · tercapai", "Nilai 50% · perlu perhatian", "Nilai 25% · perlu perhatian". Belum Dinilai tanpa keterangan.

### 3.3 Jenjang, kelas, kelengkapan

- Jenjang dari judul dokumen `MCP - SMA Telkom Bandung (X) - Bulanan Wali Kelas (NOV)` lewat `\((?<jenjang>XII|XI|X)\)`, atau dari nama berkas `X.csv` lewat `(?<jenjang>XII|XI|X)\.csv$`. Urutan alternatif XII, XI, X disengaja supaya `XI` tidak terbaca `X`.
- Kelas: buang `SMA Telkom Bandung` dan `Kelas`, pecah di spasi dan tanda hubung, sinonim **MIGO = MIGEO**, token pertama wajib sama dengan jenjang.
- Kelengkapan dari sheet `KELENGKAPAN PDF` lewat `bacaKelengkapan` (1.7): kolom Kelas dan Wali Kelas menjadi `kelas[]`; Tempat, Tanggal, dan Kepala Sekolah menjadi isian periode (seragam di semua baris bundle); kolom Logo diabaikan. Label kelas = isi kolom Kelas tanpa akhiran ` - SMA Telkom Bandung`. Label periode (`November 2026`) diisi admin. Sheet lain di berkas (`INDIKATOR-MAPPING`, `DATASOURCE`, `DATA`) diabaikan.
- Tindak lanjut dari sheet `SMA Telkom Bandung` (bukan sheet SMK), kolom `Indikator` dicocokkan persis dengan teks rubrik, `Rubrik` dengan `label_sumber`, tiga kolom `Tindak Lanjut 1-3` menjadi tahap 1 sampai 3 setelah awalan `Tahap n:` dibuang. 64 baris dibaca; 23 kunci (dari 32 kadang dan belum) yang dipakai siswa, dan ke-23 kunci itu wajib disetujui sebelum terbit (A4). Sejak keputusan A4a (2026-12-17) baris dari Excel ini langsung disetujui saat diunggah lewat layar Tindak Lanjut CMS, jadi A4 hanya menahan kunci yang belum punya master disetujui sama sekali.

### 3.4 Aturan dan tampilan

Ambang badge 80 pada persen tampil (dashboard saja), ambang tercapai 0,75, Top 3, perlu perhatian PDF 3, `berita_baik_wajib_tercapai: false` (perilaku skrip dipertahankan, A2), pembulatan half-up, 20 baris per halaman. Semua label PDF, web, dan dashboard dari bagian 3 sampai 5 panduan disalin ke `tampilan.label`. Pesan WhatsApp bawaan disalin dari panduan tanpa baris `[USERNAME]` dan `[PASSWORD]` (bagian 6 butir 8).

### 3.5 Pengecualian dari panduan bagian 7 dan 10

| Hal | Penanganan di template atau mesin |
|---|---|
| Siswa dengan 15 dari 16 indikator Belum Dinilai (S5 di angka kunci) | PDF ditahan otomatis lewat `tahan_pdf.proporsi_dinilai_kurang_dari: 0,5` (A1); hanya siswa ini yang kena dari 1099, dengan `alasan_tahan: proporsi_dinilai`. Admin tetap bisa melepas atau menahan manual |
| Enam siswa lain dengan 1 atau 2 indikator Belum Dinilai | nilai apa adanya dari Superhuman (`belum_dinilai_dalam_rata: "nol"`), badge Belum Lengkap, PDF tetap dibuat |
| Indikator Belum Dinilai | tidak tercapai, tidak perlu perhatian, persen tampil `–` di web |
| MASTER KELAS mencampur X-1 ke X-10 dan X-11 (temuan 10.1) | mesin tidak membaca MASTER KELAS maupun halaman Export; rata-rata kelas dihitung ulang dari `GRAND PERSEN` dengan kunci kelas persis |
| Kolom approval `GURU...` di XI dan XII berbeda dari skor otomatis (10.2) | nilai mengikuti `PERSEN`, `TOTAL`, `GRAND` yang berbasis approval; skor otomatis `HAK`/`APK` tidak dibaca |
| Pencocokan nama berbasis potongan teks di Superhuman (10.3) | hanya memengaruhi skor otomatis yang tidak dibaca; mesin sendiri mencocokkan kelas dan nama secara persis |
| Penilaian XI SOSHUM 3 terkirim dua kali (10.4) | tidak berdampak; Raw Data tidak dibaca |
| Satu siswa di dua kategori (10.5) | Superhuman mengambil yang tertinggi; mesin memakai hasil itu apa adanya |
| Sisa template sekolah lain, `Basic Data` masih "SMK" dan April (10.6) | nama sekolah dari Pengaturan sekolah; `Basic Data`, `ARRAY K5`, dan judul kolom "K1-Melaksanakan wudhu..." tidak dibaca |
| Nama karakter K3 "Resilience" di Superhuman | tampil "Resiliensi"; `nama_sumber` dipakai untuk mencocokkan tabel Setup |
| Periode dan tanggal | label periode diisi admin (`November 2026`); tempat dan tanggal tanda tangan dari kelengkapan (`Bandung`, `23 Desember 2026`) sebagai isian periode |

---

## 4. Kasus tepi yang wajib diuji

Kolom "Contoh" menyebut fixture sintetis (bagian 5), bagian `vektor-uji.json`, atau fixture periode kedua (`p2`).

| # | Kasus | Perilaku yang diharapkan | Contoh |
|---|---|---|---|
| 1 | Seri di Top N dan urutan karakter | seri dipecah urutan instrumen, bukan kode atau abjad; berlaku juga untuk `urutan_karakter` penuh | Telkom: Nayara (K2 = K3 = 0,75, K2 menang), Eka (K1 = K2 = K3), Al Fariz (K1 = K4 = 1). A: Danu (DIS = TJ = PED; urutan abjad kode akan memilih DIS, PED). Bundle: S2 |
| 2 | Seri karena derau float | rata-rata yang secara matematis sama dianggap seri | B: Cahya, `(0.2+0.2+0.2)/3 = 0.20000000000000004` melawan MAN 0,2; tanpa toleransi Top 3 jadi REL, GR, MAN, harus REL, MAN, GR |
| 3 | Seri Berita Baik | indikator pertama menurut urutan instrumen | Telkom: Nayara (K4P1, K4P2, K4P5 = 1, hasil K4P1), Syifa (K3P1). A: Danu |
| 4 | Semua indikator 0 (`nol`) | nilai 0%, Belum Lengkap, badge Perlu Perhatian, Berita Baik kosong dengan kalimat belum lengkap, Top N tetap terisi K1, K2, K3, PDF ditahan (`proporsi_dinilai`) | Telkom: Adi-Putra Wira |
| 5 | Semua sel kosong (`abaikan`, A3) | `nilai_akhir` null, `nilai_tercapai` null, tidak ikut rata-rata kelas, tidak Terbaik, tidak Perlu Perhatian, `badge` hanya `belum_lengkap`, `urutan_karakter` = urutan instrumen, Top N kosong, PDF ditahan (`tanpa_nilai_akhir`), peringatan `siswa_tanpa_nilai`, Nilai tampil "Belum Dinilai" | A: Elvina, B: Dewi |
| 6 | Nilai tepat di ambang | 79,76% tampil 80%, `nilai_tercapai` true, tidak Perlu Perhatian; karakter 0,75 tercapai; nilai tepat di batas `min` masuk tingkat atas; 0,7549 di skala diskret masuk Sering | Telkom: Nayara 79,7619%. Bundle: 13 siswa C4. A: 85, 70, 55, 40. B: MAN 0,8 tercapai. `vektor-uji.json` `tingkat_skala` |
| 7 | Nilai .5 | half-up | Telkom: 87,5 jadi 88 (Al Fariz), 62,5 jadi 63 (Eka). A: 28,5 jadi 29 (Bagas DIS1), 57,5 jadi 58 (Firman PED, Kezia TJ), 84,5 jadi 85 (Jovan). `pembulatan`: rata kelas 81,625 jadi 81,63 |
| 8 | Terbaik dari persen tampil | nilai mentah berbeda tetapi tampil sama, keduanya Terbaik | A: Jovan 0,845 dan Haris 0,85 tampil 85 |
| 9 | Kelas yang namanya bagian dari kelas lain | `X\|1` dan `X\|10` terpisah | Telkom: X-1 (6 siswa) dan X-10 (4 siswa); `kunci_kelas` |
| 10 | MIGO = MIGEO | `Kelas XI MIGO 1` cocok dengan `Kelas XI - MIGEO - 1 - SMA Telkom Bandung` | Telkom: 4 siswa XI |
| 11 | Spasi tak rapi di kelas | trim dan spasi beruntun tidak mengubah kunci | A: Ira (` 7B `), B: Iqbal (`8  Umar`) |
| 12 | Nama satu kata | Title Case satu kata, urutan benar | Nayara, Ira, Cahya, Jasmine |
| 13 | Tanda baca di nama | `Budi S. Hartono`, `Adi-Putra Wira`, `Muhammad Rif'at`, `Syifa Nur’aini`, `Farhan Al-Ghifari` | Telkom, B, `nama_tampil` |
| 14 | Gelar wali kelas | gelar setelah koma dibiarkan (`Budi Rekaan, s.pd.`), `HJ.` jadi `Hj.` | `nama_tampil`, `kelengkapan_xlsx` |
| 15 | Format persen campur | `0,75`, `75%`, `0.75`, `75`, `1`, `1,0`, `1.0`, `100%` semuanya terbaca benar di format `otomatis` | Telkom: Rif'at, Indra. `baca_nilai` |
| 16 | `"1"` di format berbeda | `otomatis` jadi 100%, `persen_0_100` jadi 1% | `baca_nilai` |
| 17 | Baris kosong | baris tanpa nama (termasuk baris koma saja) dilewati, tidak menjadi galat | Telkom X.csv (baris koma), XI.csv (baris kosong) |
| 18 | BOM UTF-8 dan CRLF | BOM dibuang sebelum judul kolom dibaca; CRLF sama dengan LF | Telkom X.csv (BOM, LF), XI.csv dan p2-XI.csv (tanpa BOM, CRLF) |
| 19 | Field CSV berkutip | `"0,75"` dibaca sebagai satu sel | semua CSV Telkom |
| 20 | Belum dinilai sebagian | Belum Lengkap tanpa ditahan; dengan `abaikan`, rata-rata hanya dari yang dinilai | Telkom: Syifa, Fajar. A: Cantika, Kezia. B: Bima (karakter berindikator satu jadi null dan pindah ke akhir `urutan_karakter`), Jasmine |
| 21 | Tingkat netral | tidak tercapai, tidak perlu perhatian, tanpa tindak lanjut | A: cukup. B: berkembang (Eko: badge Perlu Perhatian tetapi "Belum ada indikator yang perlu perhatian") |
| 22 | Berita Baik wajib tercapai (A2) | template tanpa kunci `berita_baik_wajib_tercapai` berperilaku `true`: karakter teratas tanpa indikator tercapai memberi `berita_baik` null dan kalimat `berita_baik_tidak_ada` | A: Bagas (kunci tidak ditulis). Telkom dan B menulis `false` |
| 23 | Ejaan berubah antarperiode | kunci nama sama setelah normalisasi (apostrof, spasi, huruf besar kecil) dicocokkan otomatis; selain itu masuk antrian dengan usulan murid paling mirip; setelah dikonfirmasi, alias disimpan dan tautan tetap | p2: `SYIFA NUR’AINI` jadi `SYIFA NUR'AINI` (otomatis), `BUDI S. HARTONO` jadi `BUDI S HARTONO` (antrian, usulan m03), `NAYARA` jadi `NAYARA PUTRI` (antrian, usulan m05) |
| 24 | Siswa pindah kelas (A7) | kunci nama unik di sekolah dan kelas berbeda: cocok otomatis dengan peringatan `pindah_kelas`; kunci tidak unik: antrian | p2: Eka pindah X-10 ke X-1 |
| 25 | Siswa hilang di periode baru | murid tetap ada, tautannya tetap berlaku untuk periode lama, tidak muncul di dashboard periode baru, peringatan `murid_tidak_muncul` | p2: Dimas |
| 25a | Siswa baru setelah ada periode terbit (C3) | tanpa kandidat masuk antrian, bukan `baru`; aksi massal "jadikan siswa baru" | p2: Wulan |
| 26 | Nama ganda dalam satu dokumen | galat `nama_ganda`, walau beda kelas, karena rumus TOTAL Superhuman menyaring lewat `Nama`; nama sama di dokumen berbeda tidak bergalat | `dataset_mini` |
| 27 | Kelas tanpa kelengkapan | galat `kelas_tanpa_kelengkapan` dengan kunci kelas | `dataset_mini` |
| 28 | Kelengkapan tanpa siswa | peringatan, kelas tidak dibuat | Telkom: `X\|2` |
| 29 | Jenjang dokumen dan kelas tidak cocok | galat `jenjang_kelas_tidak_cocok` (`Kelas XI ...` di dokumen X); nama berkas tanpa pola jenjang memberi `jenjang_tak_terbaca` | `dataset_mini` |
| 30 | Nilai diskret di luar skala | `0,6` di skala Telkom menjadi galat, tidak dibulatkan ke tingkat terdekat; teks rusak menjadi `nilai_tak_terbaca` | `dataset_mini`, `tingkat_skala` |
| 31 | Tindak lanjut sumber tanpa awalan `Tahap n:` | galat `tahap_tanpa_awalan` (perilaku skrip), termasuk nomor tahap salah; baris kosong dilewati; indikator tak dikenal bergalat | `master_tindak_lanjut` |
| 32 | Spasi ganda setelah awalan tahap | dibuang | Telkom master tahap 3, `master_tindak_lanjut` |
| 33 | Master belum disetujui (A4) | tidak pernah tampil; bila kuncinya dipakai siswa, terbit diblokir dan layar menyebut kuncinya; master menunggu yang tidak dipakai tidak memblokir | B: `KR2\|mulai_berkembang` dipakai 4 siswa, hanya `menunggu_persetujuan`. A: `DIS1\|cukup` menunggu, tidak dipakai |
| 34 | Teks indikator berawalan akronim atau nama diri | `huruf_pertama_kecil` merusak teks seperti "Al-Qur'an"; template boleh mematikan langkah itu | `berita_baik_teks` |
| 35 | Kode karakter dua digit | `K10` diurutkan setelah `K9`, `K10P10` setelah `K10P2`, karena urutan instrumen, bukan perbandingan teks | `dataset_mini` |
| 36 | Kolom Kelas teks kaya dan nilai API bertipe campur | adaptor Superhuman mengubah ke teks biasa; angka dan teks berkoma diterima | rekaman respons API |
| 37 | Nama berkas PDF beraposrof dan karakter terlarang (C10) | daftar putih panduan; nama entri ZIP kembar dibuat unik | `nama_berkas_pdf`; semua siswa fixture di `tampil.namaBerkasPdf` |
| 38 | Kelengkapan sheet tidak seragam (C5) | tempat, tanggal, atau kepala sekolah beda antarbaris: galat `kelengkapan_tidak_seragam` | `kelengkapan_xlsx` |

---

## 5. Fixture sintetis

Lokasi `web/src/pages/nir/lib/__fixtures__/`. Semua nama siswa, wali kelas, dan kepala sekolah fiktif. Teks rubrik Telkom ikut disalin karena itu isi instrumen, bukan data siswa.

### 5.1 Berkas

| Berkas | Isi |
|---|---|
| `template-telkom.json` | template SMA Telkom Bandung lengkap (bagian 3) |
| `template-variasi-a.json` | 3 karakter (DIS, TJ, PED) x 4 indikator, skala 5 tingkat berentang 0-100 dengan tingkat netral, belum dinilai = sel kosong, `abaikan`, Top 2, PDF 2, tanpa kunci `berita_baik_wajib_tercapai` (bawaan true), tindak lanjut 2 tahap, jenjang dari pola kelas, kelengkapan dan master TL dari CMS |
| `template-variasi-b.json` | 6 karakter (REL 3, MAN 2, GR 3, INT 1, NK 2, KR 2 indikator), skala 3 tingkat berkode sel (M 1, B 0,6, MB 0,2), tanpa kolom nilai karakter maupun nilai akhir (`rata_indikator` lalu `rata_karakter`), `abaikan`, ambang tercapai 0,8, badge 70, `berita_baik_wajib_tercapai: false`, tindak lanjut 1 tahap, jenjang dari kolom |
| `telkom-sintetis-X.csv`, `telkom-sintetis-XI.csv` | 10 + 4 siswa, judul kolom sama dengan ekspor asli; X.csv ber-BOM dan LF dengan satu baris koma saja, XI.csv tanpa BOM dan CRLF dengan satu baris kosong |
| `telkom-sintetis.kelengkapan.json` | kelengkapan bentuk tunggal (1.7), termasuk kelas X - 2 tanpa siswa |
| `telkom-sintetis.tindak-lanjut.json` | 32 baris sheet tindak lanjut (16 indikator x kadang, belum) dengan awalan `Tahap n:` |
| `variasi-a.csv`, `variasi-a.kelengkapan.json`, `variasi-a.tindak-lanjut.json` | 12 siswa dua kelas; master 24 baris disetujui + 1 baris menunggu yang tidak dipakai |
| `variasi-b.csv`, `variasi-b.kelengkapan.json`, `variasi-b.tindak-lanjut.json` | 12 siswa dua kelas; master 12 baris disetujui + `KR2\|mulai_berkembang` menunggu dan dipakai |
| `telkom-sintetis-p2-X.csv`, `telkom-sintetis-p2-XI.csv`, `telkom-sintetis-p2.kelengkapan.json` | periode kedua Telkom (Desember 2026): ejaan berubah, pindah kelas, siswa hilang, siswa baru |
| `*.hasil.json` (tiga periode pertama) | hasil yang diharapkan: `masukan` (berkas dan `opsi`), `periode`, semua `kelas`, semua `siswa` dengan seluruh kunci kontrak 1.1 kecuali `murid_id`, `validasi`, `terbit`, `tampil` |
| `telkom-sintetis-p2.hasil.json` | `registri` 14 murid periode pertama (id `m01` sampai `m14`, `ada_periode_terbit: true`), ringkasan `dataset`, dan harapan `identitas` untuk `cocokkanIdentitas` |
| `vektor-uji.json` | vektor uji satuan (5.5) |

### 5.2 Cara membandingkan

- Untuk tiap objek di `*.hasil.json`, setiap kunci yang ada di fixture wajib sama dengan keluaran; kunci keluaran yang tidak ada di fixture tidak diuji. Array dibandingkan panjang dan per elemen dengan aturan yang sama, jadi `karakter[]` dan `indikator[]` diuji per butir.
- Angka pecahan (`nilai`, `nilai_akhir`, `rata_rata`) ditulis 6 desimal dan dibandingkan dengan toleransi 0,000001. Bilangan bulat dan `rata_rata_persen` dibandingkan persis.
- `siswa[]` fixture diurut per kelas lalu `no`; uji mencari siswa lewat `kunci_sumber`, bukan posisi.
- Isu ditulis `kode` atau `kode:detail`. Sebuah isu cocok bila `isu.kode` sama dan, bila ada detail, detail itu sama dengan salah satu nilai di `isu.lokasi`. Karena itu `lokasi` perlu memuat kunci `kelas`, `kunci_nama`, `label_kelas`, dan `murid_id` di samping `dokumen`, `baris`, `kolom`, `kunci_sumber` (tambahan untuk typedef `Isu` arsitektur 9.1). `peringatan_wajib_ada` dan `galat_wajib_ada` adalah himpunan bagian; `galat: []` berarti tidak boleh ada galat.
- `terbit.kunci_belum_disetujui` = `periode.kunci_tindak_lanjut_terpakai` dikurangi kunci yang punya master `disetujui` di berkas `masukan.tindak_lanjut` (baris sheet Telkom dianggap sudah disetujui). Dipakai uji penghalang `tindak_lanjut_belum_disetujui`.
- Identitas (`p2`): urutan `cocok` dan `antrian` tidak diuji; `usulan_pertama` dibandingkan dengan `usulan[0].murid_id`, dan `null` berarti usulan tidak diuji. Skor kemiripan tidak diuji.

### 5.3 Bagian `tampil` (C11)

Kunci yang bukan kolom dataset berada di `tampil`, tidak dibandingkan dengan keluaran `bangunDataset`, dan diuji lewat fungsi tampil arsitektur 9.1.

| Kunci `tampil` | Fungsi | Masukan | Pemilik uji |
|---|---|---|---|
| `formatPersen[]` | `formatPersen(masukan, aturan.pembulatan)` | `rata_rata_persen` kelas (2 desimal) dan persen bulat | nir-mesin |
| `kalimatBeritaBaik[]` | `kalimatBeritaBaik(siswa, templateTampil)` | siswa dengan `kunci_sumber` itu | nir-mesin |
| `namaBerkasPdf[]` | `namaBerkasPdf(template, { nama })` dengan `namaBerkasAman` | `nama` tampil | nir-pdf-qr |
| `isiLabel[]` | `isiLabel(template.tampilan.label[label], nilai)` | | nir-mesin |
| `teks_tindak_lanjut[]` | `bacaMasterTindakLanjut` (Telkom) atau baris master CMS, lalu peta `'indikator\|kategori' -> tahap` | kunci master | nir-mesin |

Berkas lokal `web/nir-data-lokal/uji/angka-kunci-siswa.json` memakai pola yang sama: kunci di luar kontrak ada di `tampil` tiap siswa.

### 5.4 Cara hitung tangan

- **Telkom**: nilai indikator dirancang dalam perempat (q = 4, 3, 2, 1, 0). Jumlah q per karakter s1, s2, s3 (maks 12) dan s4 (maks 28), sehingga `GRAND = 7(s1+s2+s3) + 3 s4` per 336. Contoh ambang: s1+s2+s3 = 28, s4 = 24 memberi 268/336 = 79,7619% (tampil 80). Contoh .5: 30 dan 28 memberi 294/336 = 87,5%. Nilai TOTAL dan GRAND di CSV ditulis 4 desimal persen seperti ekspor asli; cek silang lolos dalam toleransi 0,0001.
- **Variasi A**: nilai indikator dalam 0-100, nilai karakter dan nilai akhir di CSV ditulis sumber dengan 2 desimal (mis. 28,375 ditulis 28,38). Rata-rata kelas dihitung dari angka CSV itu: 7A = 4,4579 / 6 = 74,2983, tampil 74,30.
- **Variasi B**: nilai karakter berpenyebut 3, 2, atau 1 dari kelipatan 0,2, sehingga nilai akhir siswa berpenyebut 90 (6 karakter) atau 75 (5 karakter). Contoh Arimbi: 73/90 = 81,11%, tampil 81. Penyebut ini tidak pernah menghasilkan tepat .5, jadi kasus .5 ada di variasi A.
- **Periode kedua**: nilai siswa lama disalin dari periode pertama, siswa baru bernilai 1 di semua indikator, jadi ringkasan periode sama dengan periode pertama kecuali susunan kelas.

Pengecekan: nilai lama yang ditulis tangan dibandingkan dengan pembangkit (implementasi pertama, mengikuti bagian 1 dan 2) dengan 0 selisih. Seluruh isi `*.hasil.json`, `telkom-sintetis-p2.hasil.json`, dan `vektor-uji.json` lalu dicek implementasi kedua yang ditulis terpisah dengan aritmetika pecahan eksak (BigInt), bukan float: 0 selisih. Uji mutasi (tujuh nilai diubah sengaja, termasuk urutan seri dan `K10P10`) tertangkap semua. Implementasi pertama terhadap bundle asli mencocokkan Top 3, persen, badge, Berita Baik, PDF ditahan, dan nomor urut 1099 siswa dengan `laporan_karakter.json`, dan nama berkas PDF dengan rekap Python.

### 5.5 `vektor-uji.json`

| Bagian | Kasus | Fungsi |
|---|---|---|
| `baca_nilai` | 15, 16 | pembaca nilai sel (1.5) |
| `tingkat_skala` | 6, 30 | pemilihan tingkat skala |
| `pembulatan` | 6, 7 | persen tampil dan rata-rata kelas |
| `kunci_kelas`, `kunci_nama`, `nama_tampil` | 9 sampai 14, 23 | normalisasi 1.4 |
| `nama_berkas_pdf` | 37 | `namaBerkasPdf`, `namaBerkasAman`, nama entri ZIP |
| `berita_baik_teks` | 34 | olah teks Berita Baik |
| `master_tindak_lanjut` | 31, 32 | `bacaMasterTindakLanjut` |
| `kelengkapan_xlsx` | 38 | `bacaKelengkapan` |
| `dataset_mini` | 26, 27, 29, 30, 35 | `bangunDataset` dengan CSV sebaris; `ganti_template` mengganti nilai di jalur bertitik secara utuh, bukan digabung |

### 5.6 Nama fiktif (C12, K30)

Semua nama di folder fixture dibandingkan dengan 1099 nama bundle (nama lengkap dinormalkan dan dua kata depan) serta nama wali kelas dan kepala sekolah bundle: 0 kecocokan. Satu nama di `variasi-b.csv` yang dua kata depannya sama dengan siswa bundle sudah diganti (`ARIMBI KENCANA`). Uji K30 cukup mencocokkan nama lengkap yang dinormalkan (huruf besar, spasi tunggal, apostrof lurus); nama fiktif yang hanya berbagi kata depan dengan siswa asli tidak dihitung bocor.

Isi uji yang disarankan untuk `nir-mesin`: `bangunDataset` per fixture lalu bandingkan menurut 5.2; fungsi tampil menurut 5.3; vektor menurut 5.5; dan satu uji yang memastikan tidak ada nama dari `web/nir-data-lokal` di folder fixture.

---

## 6. Selisih perilaku yang disengaja dengan `hitung_rapor_karakter.py`

| # | Skrip Python | Mesin `nir` | Dampak pada bundle |
|---|---|---|---|
| 1 | `id` = 10 heksa pertama `sha1("{jenjang}\|{Kelas}\|{Nama}")`, bisa ditebak dari nama dan berubah bila ejaan atau kelas berubah | token acak per murid, tetap lintas periode, bisa diganti (D1). `kunci_sumber` hanya untuk pencocokan dan uji | semua tautan berbeda dari contoh bundle; uji tidak membandingkan `id` |
| 2 | rata-rata kelas `round(rata * 100, 2)`: half-even pada nilai biner | half-up 2 desimal setelah derau float dibersihkan (aturan 0.2 panduan) | 0 dari 31 kelas berbeda; vektor 81,625 memberi 81,63 (skrip 81,62) |
| 3 | persen `Decimal(str(x * 100))` half-up: perkalian float lebih dulu, jadi 0,285 memberi 28 dan 0,575 memberi 57 | half-up dari nilai desimal yang tertulis: 29 dan 58 | 0; nilai Telkom kelipatan 1/8 atau tidak pernah tepat .5 |
| 4 | `json.dump(..., open(out, 'w'))` tanpa encoding: di Windows memakai cp1252 dan gagal atau merusak karakter seperti `’` (ada 1 nama di bundle) | semua baca dan tulis berkas memakai UTF-8 eksplisit; BOM dibuang saat membaca | tidak ada perbedaan angka |
| 5 | perlu perhatian `0 < v < 0,75` (skrip) atau `0 < R3 ≤ 0,5` (panduan R6) | bendera `perlu_perhatian` tingkat skala | sama untuk nilai diskret Telkom |
| 6 | seri dibandingkan dengan persamaan float persis; web memakai `localeCompare` kode karakter | toleransi 1e-9 dan urutan instrumen | sama untuk Telkom; berbeda bila kode `K10` atau rata-rata berderau |
| 7 | `PDF_DITAHAN` daftar nama tertanam di kode | aturan `tahan_pdf` (A1) plus ubah manual admin | hasil sama: 1 siswa |
| 8 | pesan WhatsApp mewajibkan `[USERNAME]` dan `[PASSWORD]` | hanya `[NAMA_SISWA]` dan `[LINK_LAPORAN]`, karena orang tua tidak punya akun | template pesan bawaan lebih pendek dua baris |
| 9 | teks tindak lanjut disalin ke tiap siswa | siswa hanya menyimpan kunci; teks dibaca dari master `disetujui` terbaru (A5) | 680 kunci, 23 kunci master terpakai |
| 10 | kolom sheet tindak lanjut dibaca menurut posisi (C, D, E sampai G) | menurut judul kolom | sama untuk sheet SMA; sheet sekolah lain bergeser kolomnya |
| 11 | kelas di sumber tanpa baris kelengkapan memunculkan `KeyError` | galat validasi dengan kunci kelas | tidak terjadi di bundle |
| 12 | kunci kelas tidak diubah ke huruf besar dan tidak memeriksa jenjang | huruf besar dan token pertama wajib sama dengan jenjang | sama untuk bundle |
| 13 | tidak mengenal siswa tanpa nilai | siswa dengan `nilai_akhir` null keluar dari rata-rata, Terbaik, dan Perlu Perhatian (A3) | tidak terjadi di bundle (`nol`) |
| 14 | rata-rata dashboard prototipe dihitung ulang di browser; warna bar dibandingkan dengan 80 di browser | dibaca dari `rata_rata_persen` dan bendera `nilai_tercapai` hasil mesin (C8) | sama |
| 15 | tempat, tanggal, kepala sekolah disalin per siswa dari baris kelas | isian periode; sheet yang tidak seragam bergalat (C5) | sama; bundle seragam |

---

## 7. Keputusan

Pertanyaan terbuka fase 1 sudah diputuskan di gerbang 1 dan diterapkan di dokumen ini serta fixture:

| No | Keputusan | Diterapkan di |
|---|---|---|
| A1 | PDF ditahan otomatis bila indikator dinilai kurang dari 50%, admin bisa membatalkan per siswa | 1.1 `pdf_ditahan`, `alasan_tahan`; 2.5 `tahan_pdf`; 3.5 |
| A2 | Telkom mempertahankan perilaku skrip; template baru memakai `berita_baik_wajib_tercapai`, bawaan `true` | 2.5; template Telkom dan B `false`, A tanpa kunci; kasus 22 |
| A3 | siswa tanpa nilai keluar dari rata-rata, Terbaik, Perlu Perhatian, tampil "Belum Dinilai" | 1.1, 1.2, 2.5, 2.7 `label.nilai_belum_dinilai`; kasus 5 |
| A4 | kunci terpakai tanpa master disetujui memblokir terbit, layar menyebut kuncinya | 1.3 `kunci_tindak_lanjut_terpakai`, 1.6; `terbit` di fixture; kasus 33 |
| A5 | teks tindak lanjut mengikuti master disetujui terbaru | 1.1, 2.6, 6 butir 9 |
| A6 | nilai apa adanya per jalur, uji bundle berjangkar pada CSV | 1.5 |
| A7 | pindah kelas dicocokkan otomatis bila nama unik, dengan peringatan | 1.8; kasus 24; fixture p2 |
| C2 | `urutan_karakter` | 1.1; semua `*.hasil.json`; berkas lokal |
| C4 | bentuk sidik tabel acuan (bagian yang menyentuh template) | 2.8, 3.1, `template-telkom.json` |
| C5 | kelengkapan periode satu bentuk | 1.2, 1.3, 1.7; tiga `*.kelengkapan.json`; `kelengkapan_xlsx` |
| C8 | bendera `nilai_tercapai` dan `badge` | 1.1, 2.5 |
| C10 | nama berkas PDF daftar putih | 2.7; `nama_berkas_pdf`; `tampil.namaBerkasPdf` |
| C11 | kunci di luar kontrak di bagian `tampil` | 5.2, 5.3 |
| C12 | fixture periode kedua, vektor uji, kunci terpakai yang hanya punya master menunggu, ganti nama mirip | 5.1, 5.5, 5.6; kasus 23-35 |
| C13 | keterangan skala Telkom | 2.4, 3.2 |

Tidak ada keputusan produk baru dari analis. Dua hal teknis untuk agen lain: typedef `Isu.lokasi` perlu kunci tambahan (5.2), dan `sha256` tabel acuan Telkom masih null sampai direkam wizard, sehingga jalur API Telkom terblokir `sidik_berubah` sampai wizard menangkap sidik lewat API (2.8).
