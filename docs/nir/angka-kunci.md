# Angka kunci uji modul `nir` (bundle SMA Telkom Bandung, November 2026)

Sumber: bagian 8 `web/nir-data-lokal/1_panduan/rapor-karakter-panduan-formula.md`, dicek ulang terhadap `3_data_siap_pakai/laporan_karakter.json` pada 16 Des 2026 (tanpa selisih). Diperbarui hari yang sama untuk keputusan gerbang 1 (`docs/nir/keputusan-gerbang-1.md`): A1, A3, A4, A5, A6, C2, C5, C8, C10, C11.

Uji yang memakai daftar ini membaca `web/nir-data-lokal/` dan wajib dilewati (`skip`) bila folder itu tidak ada, seperti pola `scripts/assaadah/hitung-rapor.test.js`. Dokumen ini sengaja tidak memuat nama, nilai, atau baris siswa asli. Asersi per siswa (nama, kunci, nilai) ada di `web/nir-data-lokal/uji/angka-kunci-siswa.json` (gitignored) dan dirujuk di sini lewat label S1 sampai S5.

Masukan uji: `X.csv` (jenjang X), `XI.csv` (XI), `XII.csv` (XII) sebagai jangkar (A6: nilai CSV empat desimal, bukan arsip API), sheet `KELENGKAPAN PDF` lewat `bacaKelengkapan` (bentuk tunggal C5), sheet tindak lanjut `SMA Telkom Bandung`, template `web/src/pages/nir/lib/__fixtures__/template-telkom.json`.

Kunci siswa di uji: `kunci_sumber = kunci_kelas + "|" + nama sumber huruf besar` (aturan lengkap di `analisis.md` bagian 1.4), contoh bentuk `X|1|NAMA SISWA`, `XI|MIGEO|1|NAMA SISWA`.

## A. Total sekolah

| # | Asersi | Nilai |
|---|---|---|
| A1 | jumlah siswa | 1099 |
| A2 | jumlah kelas | 31 |
| A3 | siswa per jenjang X / XI / XII | 386 / 360 / 353 |
| A4 | kelas per jenjang X / XI / XII | 11 / 10 / 10 |
| A5 | badge Terbaik (jumlah seluruh kelas) | 516 (X 163, XI 271, XII 82) |
| A6 | badge Perlu Perhatian dashboard | 109 (X 45, XI 35, XII 29) |
| A7 | Belum Lengkap | 7 (X 6, XI 1, XII 0) |
| A8 | PDF ditahan | 1, otomatis lewat `aturan.tahan_pdf.proporsi_dinilai_kurang_dari` 0,5 (A1), `alasan_tahan: proporsi_dinilai`, peringatan `tahan_pdf_otomatis` 1 |
| A9 | PDF yang dibuat bila semua dicetak | 1098 |
| A10 | galat validasi | 0 |
| A11 | kunci kelas dari Superhuman yang tidak ketemu di kelengkapan | 0 (MIGO harus cocok dengan MIGEO) |
| A12 | urutan kelas | X-1 ... X-11, lalu XI MIGEO 1-3, MISOS 1-4, SOSHUM 1-3, lalu XII dengan pola yang sama (urutan alami label kelengkapan) |
| A13 | `nilai_tercapai` (C8) | true 990, false 109; false tepat pada 109 siswa ber-badge Perlu Perhatian |
| A14 | kombinasi `badge` (C8) | `terbaik` 516, `perlu_perhatian` 108, `perlu_perhatian` + `belum_lengkap` 1, `belum_lengkap` 6, kosong 468 |
| A15 | `urutan_karakter` (C2) | 4 kode di 1099 siswa; awalan sama dengan `top_karakter` di 1099 siswa; berbeda dari urutan instrumen di 602 siswa |
| A16 | siswa tanpa nilai (A3) | 0; tidak ada `nilai_akhir_persen` null, tidak ada peringatan `siswa_tanpa_nilai` |
| A17 | isian periode dari kelengkapan (C5) | tempat, tanggal, kepala sekolah seragam di semua baris sheet; galat `kelengkapan_tidak_seragam` 0; `periode.label` kosong sampai diisi admin |

## B. Tindak lanjut

| # | Asersi | Nilai |
|---|---|---|
| B1 | total pasangan (siswa, indikator perlu perhatian) | 680 |
| B2 | per kategori | kadang 633, belum 47 |
| B3 | siswa yang punya minimal satu tindak lanjut | 255 (X 108, XI 46, XII 101) |
| B4 | tindak lanjut per jenjang | X 288, XI 221, XII 171 |
| B5 | tiap pasangan punya master berstatus disetujui dengan tepat 3 tahap | 680 dari 680 |
| B6 | `periode.kunci_tindak_lanjut_terpakai` (A4) | 23 kunci dari 32 kunci kadang dan belum |
| B6a | penghalang terbit (A4) | dengan baris sheet dianggap disetujui: `kunci_belum_disetujui` kosong; bila salah satu dari 23 kunci belum disetujui, terbit diblokir dan kunci itu disebut |
| B7 | baris master yang dibaca dari sheet `SMA Telkom Bandung` | 64 (16 indikator x 4 rubrik), tiap sel tahap diawali `Tahap n:` |
| B8 | teks tahap tersimpan tanpa awalan `Tahap n: ` | semua |
| B9 | `siswa.tindak_lanjut` hanya berisi `{indikator, kategori}` (A5) | 680 butir; teks tahap dibaca dari master disetujui terbaru |

## C. Empat kelas

| # | Kelas (kunci) | Siswa | Rata-rata tampil | Halaman dashboard | Terbaik | Perlu Perhatian | Belum Lengkap | Lain |
|---|---|---|---|---|---|---|---|---|
| C1 | `X\|1` | 36 | 83,62% | 1 dari 2 | 1 siswa, persen tertinggi 99 | 12 | 0 | |
| C2 | `X\|9` | 36 | 95,60% | 1 dari 2 | 30 siswa, persen tertinggi 100 | 1 (S5) | 6 | PDF ditahan 1, Download All berisi 35 PDF |
| C3 | `XI\|SOSHUM\|2` | 36 | 72,41% | 1 dari 2 | 1 siswa, persen tertinggi 99 | 31 | 0 | |
| C4 | `XII\|MISOS\|3` | 36 | 76,93% | 1 dari 2 | 13 siswa, persen tertinggi 80 | 23 | 0 | ke-13 siswa Terbaik bernilai mentah 79,76% dan tampil 80%: Terbaik, bukan Perlu Perhatian |

Nama siswa Terbaik di C1 dan C3, siswa Perlu Perhatian di C2, dan enam siswa Belum Lengkap di C2 ada di bagian `kelas_contoh_nama` berkas lokal.

## D. Lima siswa contoh

Nilai yang diharapkan tiap siswa ada di berkas lokal. Tabel ini hanya menyebut apa yang diuji.

| Label | Kelas | Yang diuji |
|---|---|---|
| S1 | `X\|1` | nilai akhir, `urutan_karakter`, `nilai_tercapai` false, `badge` `[perlu_perhatian]`, 4 nilai karakter, 16 persen indikator, karakter dan indikator tercapai, 2 indikator perlu perhatian beserta urutannya, Top 3 dengan seri dua karakter (kode lebih awal menang), Berita Baik dan kalimatnya, badge Perlu Perhatian karena persen tampil di bawah 80, bukan Terbaik, 2 tindak lanjut kategori kadang masing-masing 3 tahap, nama tampil Title Case, nomor urut, nama berkas PDF |
| S2 | `X\|1` | `urutan_karakter` dengan seri, `nilai_tercapai` true, `badge` kosong, seri dua karakter di Top 3 (karakter dengan urutan instrumen lebih awal menang), semua karakter dan indikator tercapai, perlu perhatian kosong dan kalimat "Belum ada indikator yang perlu perhatian." |
| S3 | `XII\|MISOS\|3` | `urutan_karakter`, 10 indikator perlu perhatian dengan 3 yang tampil di PDF, Top 3 yang semuanya belum tercapai (bar merah), Berita Baik dari karakter teratas walau belum tercapai |
| S4 | `XI\|MISOS\|4` | satu indikator Belum Dinilai, tidak dihitung tercapai maupun perlu perhatian, Belum Lengkap (`badge` `[belum_lengkap]`), PDF tidak ditahan karena 15 dari 16 indikator dinilai |
| S5 | `X\|9` | 15 dari 16 indikator Belum Dinilai, PDF ditahan dengan `alasan_tahan: proporsi_dinilai`, karakter satu-satunya yang dinilai di depan `urutan_karakter`, badge Perlu Perhatian dan Belum Lengkap sekaligus, perlu perhatian 0 |

## E. Asersi tambahan yang ikut dicek ulang

| # | Asersi | Nilai |
|---|---|---|
| E1 | setiap `nilai_akhir` sama dengan rata-rata 4 nilai karakter (toleransi 0,0001) | 1099 dari 1099 |
| E2 | setiap nilai karakter sama dengan rata-rata indikatornya (toleransi 0,0001) | 4396 dari 4396 |
| E3 | nilai indikator hanya 1; 0,75; 0,5; 0,25; 0 | ya |
| E4 | persen tampil siswa dan karakter dari nilai presisi penuh (arsip API) sama dengan dari CSV 4 desimal | 0 selisih |
| E5 | rata-rata kelas half-up sama dengan `round()` skrip Python untuk 31 kelas | 0 selisih |
| E6 | kombinasi format nilai di CSV | `78.5714%` (GRAND dan TOTAL), `1,0` dan `0,50` (indikator), `0` tanpa pemisah |
| E7 | nama siswa unik di tiap dokumen | ya (nama ganda akan merusak rumus TOTAL di Superhuman, lihat analisis bagian 4) |
| E8 | `kunci_sumber` unik se-sekolah | 1099 kunci unik |
| E9 | nama berkas PDF lewat daftar putih (C10) sama dengan kolom `Nama File PDF` rekap Python | 1099 dari 1099; 7 nama berubah karena karakter di luar daftar putih; 0 nama kembar per kelas |

## F. Fixture sintetis

Angka kunci fixture sintetis (tanpa data asli) ditulis di masing-masing `*.hasil.json` di `web/src/pages/nir/lib/__fixtures__/`; kunci di luar kontrak dataset ada di bagian `tampil` (C11). Ringkasnya:

| Fixture | Siswa | Kelas | Terbaik | Perlu Perhatian | Belum Lengkap | PDF ditahan | Tindak lanjut | Terbit |
|---|---|---|---|---|---|---|---|---|
| Telkom sintetis | 14 | 3 | 6 | 5 | 3 | 1 | 20 (kadang 16, belum 4), 17 kunci | boleh |
| Variasi A | 12 | 2 | 4 | 4 | 3 | 1 | 16 (kurang 12, sangat_kurang 4), 12 kunci | boleh (`DIS1\|cukup` menunggu, tidak dipakai) |
| Variasi B | 12 | 2 | 3 | 5 | 3 | 1 | 29 (mulai_berkembang), 13 kunci | diblokir: `KR2\|mulai_berkembang` hanya menunggu persetujuan |
| Telkom sintetis periode 2 | 14 | 3 | 6 | 5 | 3 | 1 | 20 | identitas: 10 cocok persis, 1 `pindah_kelas`, 3 antrian (2 ejaan berubah, 1 siswa baru), 1 `murid_tidak_muncul` |
