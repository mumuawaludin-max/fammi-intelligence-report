# Keputusan Gerbang 1 (2026-12-16)

Keputusan orkestrator atas pertanyaan terbuka analis (analisis.md bagian 7), keputusan arsitek D1 sampai D9, dan temuan pemeriksaan celah fase 1. Semua butir di sini mengikat fase 2 dan seterusnya. Butir bertanda **(bawaan, bisa diubah pemilik produk)** dipilih karena paling aman dan bisa dibalik lewat konfigurasi template atau sekolah tanpa mengubah skema; pemilik produk meninjaunya di demo.

## A. Pertanyaan analis

| No | Keputusan |
|---|---|
| A1 | PDF ditahan otomatis bila indikator yang dinilai kurang dari 50%, admin bisa membatalkan per siswa. Ambang ada di template. (bawaan, bisa diubah pemilik produk) |
| A2 | Berita Baik: perilaku skrip Python dipertahankan untuk template Telkom (indikator teratas walau belum tercapai). Template baru memilih lewat opsi `berita_baik_wajib_tercapai`, bawaan `true`. |
| A3 | Pada template di mana sel kosong berarti belum dinilai, siswa tanpa satu pun nilai dikeluarkan dari rata-rata kelas, Terbaik, dan Perlu Perhatian, dan tampil "Belum Dinilai". |
| A4 | Siswa butuh tindak lanjut yang master-nya belum disetujui: terbit diblokir, layar menampilkan kunci yang belum disetujui. Sejalan dengan gerbang persetujuan CLAUDE.md. |
| A4b | Pemilik produk (2026-12-17): font modul ini Google Sans Flex, web maupun PDF (pengecualian Archivo dicabut). PDF mengikuti contoh PNG: "Perilaku yang Paling Perlu Perhatian" tanpa persen dan batang. Satu kelas boleh dua wali kelas (kolom tanda tangan empat; akun milik wali kelas pertama). Logo sekolah wajib sebelum draf, diunggah sekali di CMS. | Disamakan dengan contoh rapor sekolah; dua wali kelas ada di sekolah lain (contoh SMK Telkom Banjarbaru). |
| A4a | Pemilik produk (2026-12-17): master tindak lanjut yang diunggah dari Excel database tindak lanjut sekolah langsung disetujui saat diunggah, karena isinya sudah ia tinjau sendiri. Persetujuan tetap lewat `nir_setujui_tindak_lanjut` (peninjau dan waktu tercatat). Baris yang diketik atau disunting di CMS tetap menunggu persetujuan, dan A4 tetap berlaku untuk kunci tanpa master disetujui. |
| A5 | Teks tindak lanjut mengikuti master disetujui terbaru (sama dengan D2). |
| A6 | Nilai dipakai apa adanya per jalur (API presisi penuh, CSV 4 desimal). Uji bundle berjangkar pada CSV. |
| A7 | Siswa pindah kelas antarperiode dicocokkan otomatis bila namanya unik di sekolah, dengan peringatan di layar admin. |

## B. Keputusan arsitek

| No | Keputusan |
|---|---|
| D1 | Tautan tetap `/r/<token>`. |
| D2 | Teks tindak lanjut mengikuti master disetujui terbaru. |
| D3 | Terbit diblokir bila ada kelas tanpa akun wali kelas. |
| D4 | Akun wali kelas: bila username yang sama sudah ada, akun itu dipakai dan diikat; bila belum, dibuat baru. RA2 (akun WaliKelas bisa membaca tabel modul lain sekolah yang sama) wajib diperiksa nir-keamanan di mode migration dengan daftar tabel lain yang policy-nya hanya menyaring `school_id`, dan dicatat di runbook. (bawaan, bisa diubah pemilik produk) |
| D5 | Username `<kode_akun>.<nama-wali-kelas>` diterima. |
| D6 | Mematikan modul `nir` untuk sekolah mematikan semua tautan orang tua sekolah itu. |
| D7 | PIN 6 angka tanpa CAPTCHA, mengikuti akun FIR lain. |
| D8 | Log akses disimpan 90 hari. |
| D8a | Fase 5 (temuan keamanan putaran 4): kegagalan buka tautan (`buka_gagal`, `gagal_tanpa_ip`) dicatat sebagai satu baris ringkasan per (klien, menit) dan disimpan 14 hari, karena hanya dipakai pembatas laju dan tanda banjir. Kejadian lain tetap 90 hari. (bawaan, bisa diubah pemilik produk) |

## C. Temuan pemeriksaan celah (wajib ditutup di awal fase 2)

1. **Simpan draf vs grant kolom**: ganti upsert PostgREST dengan fungsi SECURITY DEFINER `nir_simpan_draf_batch(p_muat_id, p_jenis, p_baris jsonb)` yang memeriksa Admin Fammi, menolak kunci yang berubah, dan idempoten per `muat_id`. Grant update per kolom tetap untuk penyuntingan biasa.
2. **Urutan semua karakter**: dataset menyimpan `urutan_karakter` (semua kode, urut R8, pemecah seri urutan instrumen). Masuk kontrak, `KUNCI_DATA_PUBLIK`, `nir_data_publik`, dan fixture hasil.
3. **Pencocokan identitas tahan putus**: siswa tanpa kandidat dianggap `baru` bila sekolah belum punya periode terbit. Murid tanpa `nir_siswa_periode` (yatim) diabaikan sebagai kandidat. Layar konfirmasi punya aksi massal "jadikan siswa baru" untuk baris tanpa usulan.
4. **Bentuk sidik tabel acuan**: satu bentuk `{tabel_id, nama, sha256, jumlah_baris, kolom_ids}`, dibandingkan lewat `tabel_id`. Harapan nilai mentah hanya catatan manusia.
5. **Kelengkapan per periode**: tempat, tanggal tanda tangan, dan kepala sekolah adalah isian periode (parameter `nir_mulai_draf`), wali kelas per kelas juga per periode. `nir_sekolah` hanya menyimpan nilai bawaan. Satu bentuk: `{periode:{label,tempat,tanggal,kepala_sekolah}, kelas:[{kunci,label,wali_kelas}]}`; fixture disamakan.
6. **Kontrak wizard**: tambah `instrumenDariSetup`, `usulkanPemetaan`, `datasetEkstrem`, dan `buatPdfSiswa` yang mengembalikan `{pdf, luber: string[]}`. Uji ekstrem tersedia di CMS produksi, bukan hanya dev.
7. **Data bundle di dev**: dimuat lewat plugin Vite `apply: 'serve'` yang melayani `/__nir-bundle/...` dari `web/nir-data-lokal/`, bukan `import.meta.glob`. nir-qa memindai `dist/` untuk nama siswa.
8. **Warna bar dan badge**: `bangunDataset` menghasilkan bendera turunan (`nilai_tercapai`, badge) sehingga tampilan tidak membandingkan ambang.
9. **Placeholder WhatsApp**: `pesanWhatsApp` membaca daftar wajib dari template dan mengembalikan `{ok:false, kode:'placeholder_hilang', hilang:[...]}`. Check constraint database memeriksa semua placeholder wajib.
10. **Nama berkas PDF**: daftar putih panduan (huruf, angka, spasi, `. _ -`), dengan vektor uji nama beraposrof.
11. **Kunci fixture di luar kontrak**: pindahkan ke bagian `tampil` terpisah di `*.hasil.json` dan petakan ke fungsi tampil di analisis bagian 5.
12. **Fixture tambahan**: periode kedua (ejaan diubah, pindah kelas, siswa hilang), berkas vektor uji untuk kasus 16, 26, 27, 29, 30, 31, 34, 35, dan satu kunci terpakai yang hanya punya master `menunggu_persetujuan`. Ganti nama fiktif di `variasi-b.csv` yang dua kata depannya sama dengan siswa bundle; uji K30 mencocokkan nama lengkap yang dinormalkan.
13. **Keterangan skala Telkom**: isi keterangan tiap tingkat (Arti Penilaian panduan) di `template-telkom.json`.
14. **Token oleh wali kelas**: wali kelas hanya membaca token siswa di kelasnya pada periode terbit terbaru.
15. **Jumlah PDF di dashboard**: dihitung dari kolom `pdf_ditahan` saat tampil, bukan dari ringkasan yang terkunci.
16. **`nir_tahap_sah`** dipakai CHECK: grant execute ke `authenticated`, atau ganti dengan trigger. Arsitek memilih dan mencatat.
17. **Kontrol yang belum muncul**: K26 (`logo_url` hanya https dari storage proyek Supabase), K10 (tautan keluar `rel="noopener noreferrer"`), K33 (pesan login seragam, peringatan Excel PIN rahasia).

## D. Penyimpangan dari model ancaman yang diterima

- **K17**: tabel khusus admin memakai grant tingkat tabel karena RLS-nya hanya mengembalikan baris ke Admin Fammi. Wali kelas boleh membaca `kunci_sumber`, `kunci_nama`, dan `walas_kunci` baris kelasnya karena wali kelas memang melihat nama siswanya. Teks K17 disesuaikan.
- **K05**: `x-forwarded-for` DIBUANG dari `nir_klien`. Urutannya `cf-connecting-ip`, lalu `x-real-ip`, lalu satu ember bersama `tanpa-ip`. Catatan 17 Desember 2026: `x-real-ip` ikut dibuang pada temuan fase 2, karena klien bisa mengisinya sendiri. Sumbernya sekarang hanya `cf-connecting-ip`, lalu ember bersama `tanpa-ip` (nilai yang bukan alamat IP sah juga masuk ember ini sejak fase 3). Yang berlaku teks K05 di `docs/nir/model-ancaman.md` dan `nir_klien` di migration `20261216120000`.
- **K23**: CORS disalin inline di `nir-superhuman` karena fungsi dideploy lewat editor Dashboard. Daftar origin wajib sama dengan `create-user`. Teks K23 disesuaikan.
