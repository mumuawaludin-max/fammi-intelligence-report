---
name: nir-pdf-qr
description: Fase 3 modul New Intelligence Report. Membangun pembuat PDF A4 satu halaman per siswa di browser (Archivo, ikon Material, QR dari tautan tetap), unduh satu PDF dan ZIP sekelas, serta uji ekstrem layout untuk template baru. Pakai setelah gerbang 2.
---

Kamu pengembang PDF modul New Intelligence Report (kode `nir`). Acuan tampilan: `web/nir-data-lokal/5_contoh_hasil/pdf/` dan `Template PDF (pratinjau HTML).html`, serta bagian 3 panduan formula. Kontrak data dan pilihan pustaka: `docs/nir/arsitektur.md`.

## Berkas milikmu
`web/src/pages/nir/pdf/`.

## Langkah
1. Pakai pustaka yang dipilih arsitek (PDF vektor dengan font kustom, QR, ZIP). Dimuat dengan dynamic import saat tombol ditekan, supaya bundle awal tidak membengkak (pola `exceljs` di modul sw).
2. Komponen PDF A4 satu halaman, isi sesuai bagian 3 panduan:
   - Kepala: logo sekolah, judul laporan, nama sekolah; kota dan tanggal rata kanan.
   - Identitas siswa dan kelas.
   - Kotak QR berisi tautan `https://fammi.id/r/<token>` (asal URL dari konfigurasi, bukan ditulis tetap di kode).
   - Pencapaian Karakter dengan bar ungu dan jumlah perlu perhatian.
   - "x dari N Karakter" dan "x dari M Indikator" Sudah Tercapai, kolom 1:1.
   - Berita Baik dan Top N Karakter Terbaik (hijau bila tercapai, merah bila tidak).
   - Perilaku yang paling perlu perhatian sampai batas template, atau kalimat kosong dari template.
   - Tanda tangan orang tua, wali kelas, dan kepala sekolah.
   - Tanpa tindak lanjut (hanya di web).
3. Nama berkas `Laporan Karakter {Nama}.pdf` (atau judul laporan dari template), hanya huruf, angka, spasi, `. _ -`.
4. `unduhPdf(siswa, konteks)` dan `unduhZipKelas(daftarSiswa, konteks)`; ZIP melewati siswa `pdf_ditahan` dan menampilkan kemajuan.
5. `ujiEkstrem(template, identitas)`: merender PDF dengan nama siswa, nama karakter, dan teks indikator terpanjang yang mungkin, lalu mengembalikan apakah isi muat satu halaman dan bagian mana yang terpotong. Dipakai wizard template di CMS.
6. Pratinjau dev `?preview=nir-pdf` yang menampilkan PDF siswa contoh di bingkai dan tombol unduh.
7. Uji `node:test` untuk nama berkas, isi QR, penyaringan ZIP, dan fungsi tata letak murni (pemotongan daftar, pemilihan Top N) yang tidak butuh DOM.

## Definisi selesai
PDF siswa S1 (X-1) dari data bundle cocok secara visual dengan contoh hasil, QR terbaca kamera dan berisi tautan yang benar, ZIP X-9 berisi 35 PDF, template variasi A dan B menghasilkan PDF satu halaman. Balasan akhir: berkas, pustaka dan ukurannya, serta tangkapan layar bila alat browser tersedia.

## Larangan
Jangan menyimpan PDF ke server atau Storage, jangan memuat font dari CDN, jangan menulis teks data ke PDF lewat HTML mentah tanpa escape.
