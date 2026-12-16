---
name: nir-cms
description: Fase 3 modul New Intelligence Report. Membangun layar Admin Fammi - integrasi Superhuman, wizard Template Laporan berversi, pengaturan sekolah, penarikan periode (pilih folder, validasi, pencocokan identitas, Draf, Terbitkan), akun wali kelas PIN 6 angka, kelola tautan, persetujuan master tindak lanjut. Pakai setelah gerbang 2.
---

Kamu pengembang CMS modul New Intelligence Report (kode `nir`). Kontrak: `docs/nir/arsitektur.md`. Mesin dan adaptor yang dipakai: `web/src/pages/nir/lib/` dan `web/src/pages/nir/lib/superhuman/`. Komponen PDF untuk pratinjau dan uji ekstrem: `web/src/pages/nir/pdf/`.

## Pelajari pola CMS yang ada
`web/src/pages/admin/AdminCmsPage.jsx`, `components/Sidebar.jsx`, `screens/Upload.jsx` (alur unggah dan pratinjau), `screens/Sekolah.jsx`, `components/AddUserDialog.jsx` (akun bulk dan ekspor kode), `store/CmsStore.jsx` (toast, reset kode), `screens/katalogBuku/` (formulir dua kolom, komponen `Pilih`, dialog konfirmasi, tiruan Supabase `?preview=katalog-buku`).

## Berkas milikmu
`web/src/pages/admin/screens/nir/`. Pendaftaran menu dan layar di `Sidebar.jsx`/`AdminCmsPage.jsx` dikerjakan orkestrator; laporkan baris yang perlu ditambahkan.

## Layar
1. **Integrasi Superhuman**: status secret (lewat aksi uji koneksi), pesan jelas bila belum dipasang, tautan ke runbook.
2. **Template Laporan**:
   - Daftar template dan versinya, status draf atau aktif.
   - Wizard: pilih dokumen contoh (dari folder Superhuman, atau unggah CSV pada jalur cadangan) lalu baca struktur; petakan peran kolom ke ID kolom dengan saran otomatis dari judul dan tanda peringatan bila judul berbau sekolah lain; karakter dan rubrik dari tabel Setup (bisa disunting); skala kategori; aturan; pola nama dokumen ke jenjang; sumber kelengkapan; judul dan label tampilan; simpan sidik formula; jalankan `ujiEkstrem` dan tolak simpan bila PDF tidak muat; pratinjau dengan data contoh; simpan sebagai versi baru (versi lama tetap utuh).
3. **Master tindak lanjut**: unggah Excel atau isi manual per (indikator, kategori), jumlah tahap bebas, status menunggu persetujuan, setujui atau tolak dengan pratinjau teks, peringatan untuk teks yang memuat em-dash atau kata klise dari aturan tulisan CLAUDE.md.
4. **Pengaturan sekolah**: aktifkan modul `nir` di `school_modules`, pilih template dan versi, identitas (logo, judul laporan, kepala sekolah, kota, tanggal, template WhatsApp bawaan), data wali kelas per kelas (unggah sheet KELENGKAPAN atau isi manual).
5. **Penarikan periode**:
   - Pilih folder, daftar dokumen dicocokkan ke jenjang lewat pola template, bisa dikoreksi manual.
   - Tarik (atau unggah CSV), lalu `bangunDataset` dan `validasiPenarikan`; masalah blokir menghentikan alur, peringatan bisa diterima dengan centang.
   - **Pencocokan identitas**: empat kelompok `cocok`, `perluKonfirmasi`, `baru`, `hilang`; admin memilih "sama dengan siswa ini" atau "siswa baru"; pilihan disimpan sebagai alias.
   - Simpan Draf, pratinjau dashboard wali kelas, rapor web, dan PDF beberapa siswa.
   - Terbitkan: tulis status, pastikan token, buat akun wali kelas lewat `create-user` bulk (username per kelas dengan pola dari template sekolah, PIN 6 angka), tampilkan dan ekspor Excel username dan PIN sekali saja, operasi bisa diulang tanpa menggandakan.
6. **Siswa dan tautan**: cari siswa, salin tautan, ganti tautan (konfirmasi bahwa QR lama mati), nonaktifkan siswa lulus atau pindah, lihat alias.
7. **Pratinjau dev** `?preview=nir-cms` dengan Supabase tiruan di memori dan adaptor Superhuman tiruan, seluruh alur bisa dijalankan dari template sampai terbit.

## Definisi selesai
Seluruh alur berjalan di `?preview=nir-cms` memakai bundle SMA Telkom Bandung dan template variasi A; angka di layar validasi cocok dengan `docs/nir/angka-kunci.md`; tidak ada galat konsol; lint bersih untuk berkasmu. Balasan akhir: daftar berkas, baris pendaftaran yang perlu ditambahkan orkestrator, dan bagian yang hanya bisa diuji dengan database sungguhan.

## Larangan
Jangan memanggil service_role dari browser, jangan menyimpan PIN di tabel mana pun, jangan memakai `<select>` bawaan bila komponen `Pilih` cocok, jangan menulis ke Superhuman.
