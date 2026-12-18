# Panduan Admin Fammi: Rapor Karakter (NIR)

Pekerjaan rutin di Admin CMS > Rapor Karakter (NIR) sesudah modul terpasang. Pemasangan, Edge Function, secret, pemeriksaan keamanan, dan setup sekolah pertama ada di `docs/nir/runbook-pemasangan.md`. Penjelasan modul ada di `docs/nir-new-intelligence-report.md`.

Contoh siswa di dokumen ini memakai label S1 sampai S5. Jangan menulis nama siswa asli di tiket, chat, atau dokumen.

## 1. Peta layar

Menu Rapor Karakter (NIR) punya enam tab:

| Tab | Isi |
|---|---|
| Integrasi Superhuman | status koneksi dan tombol Uji koneksi |
| Template Laporan | daftar template per kode beserta versinya, wizard Template baru, Uji teks terpanjang, Aktifkan, Arsipkan, Versi baru dari ini |
| Sekolah | modul aktif atau mati, template dan versi, kode akun wali kelas, identitas, isian bawaan periode, wali kelas per kelas, logo |
| Penarikan Periode | daftar periode sekolah, Tarik periode baru (Sumber, Kelengkapan, Validasi, Identitas, Pratinjau, Simpan draf, Terbitkan), Tarik ulang, Tarik terbit |
| Tindak Lanjut | master tindak lanjut per template dan cakupan, unggah Excel, sunting, setujui, tolak |
| Akun & Tautan | siswa dan tautan (salin, ganti, nonaktifkan, tahan PDF, alias nama), akun wali kelas dan Reset PIN |

Tab Penarikan Periode dan Akun & Tautan hanya menampilkan sekolah yang sudah diatur di tab Sekolah.

## 2. Penarikan bulanan

Dikerjakan tiap bulan sesudah wali kelas selesai menilai di Superhuman.

1. Pastikan sekolah sudah menutup penilaian bulan itu di Superhuman. Penarikan sebelum itu menghasilkan banyak "Belum Dinilai".
2. Bila sekolah mengirim Excel tindak lanjut yang diperbarui, unggah dulu di tab Tindak Lanjut (bagian 7). Kunci yang teksnya berubah menjadi versi baru dan langsung disetujui.
3. Tab Penarikan Periode, pilih sekolah, tekan Tarik periode baru. Tombol ini mati bila belum ada satu pun template aktif.
4. **Sumber.** Bila ada lebih dari satu template aktif, pilih Template; bawaannya template sekolah dari tab Sekolah (sekolah dengan dua rubrik, lihat bagian 3a). Superhuman: pilih folder, lalu dokumen tiap jenjang bulan itu; periksa jenjang yang terbaca dari judul dokumen. CSV (cadangan): unggah satu berkas per jenjang, lalu Baca berkas.
5. **Kelengkapan.** Unggah Excel kelengkapan bulan itu, atau pakai isian bawaan sekolah. Isi Label periode (mis. "Desember 2026"); label yang sama dengan periode lain ditolak. Periksa kota, tanggal tanda tangan, kepala sekolah, dan wali kelas tiap kelas. "Simpan sebagai bawaan sekolah" menyimpan isian ini untuk bulan berikutnya. Tekan Bangun dan validasi.
6. **Validasi.** Galat harus nol. Baca peringatan:
   - "Formula di Superhuman berubah": terbit akan diblokir. Jangan diakali. Tanyakan ke sekolah apa yang diubah, lalu ikuti bagian 4.
   - `sidik_tidak_diperiksa`: wajar di jalur CSV.
   - Tindak lanjut belum disetujui: buka tab Tindak Lanjut lewat tautan di pesan itu, setujui kunci yang disebut, lalu kembali.
   - PDF ditahan otomatis: siswa dengan indikator dinilai kurang dari ambang template (`aturan.tahan_pdf.proporsi_dinilai_kurang_dari`, Telkom 0,5). Biasanya karena guru belum menilai; tanyakan ke sekolah sebelum melepasnya.
7. **Identitas.** Tekan Cocokkan identitas. Di tengah tahun ajaran hampir semua siswa masuk "Cocok". Antrean "Perlu konfirmasi" dibahas di bagian 5.
8. **Pratinjau.** Buka rapor web dan PDF beberapa siswa, terutama yang Belum Lengkap dan yang PDF-nya ditahan. "Tahan PDF siswa ini" dan "Lepas tahan PDF" mengubah tahan per siswa.
9. **Simpan draf.** Draf belum terlihat wali kelas maupun orang tua. Bila simpan terputus, tekan "Ulangi simpan"; penyimpanan aman diulang.
10. **Terbitkan.** Tabel "Akun wali kelas" menandai tiap kelas: sudah terikat (wali kelas yang sama dengan bulan lalu), akun lama dipakai, atau akun baru. Bila ada akun baru (wali kelas berganti), tekan "Buat N akun wali kelas", lalu Unduh Excel username dan PIN. PIN hanya tampil sekali di layar itu (lihat runbook RA5). Tekan Ikat akun dan terbitkan.
11. Beri tahu wali kelas bahwa rapor bulan itu sudah terbit. Di dashboard mereka, saringan Periode bawaan menunjuk periode terbaru. Tautan orang tua tidak berubah: orang tua yang sudah punya tautan langsung melihat periode baru di saringan periode halaman rapornya.

Terbit yang salah ditarik lewat Tarik terbit di daftar periode. Periode kembali ke draf, bisa ditarik ulang (Tarik ulang) lalu diterbitkan lagi.

## 3. Menambah sekolah dengan template yang sama

Dipakai bila sekolah baru memakai instrumen, rumus, dan struktur dokumen Superhuman yang sama persis dengan sekolah yang sudah jalan (mis. sekolah Telkom lain dengan dokumen MCP yang sama). Bila ada yang berbeda, ikuti bagian 4.

1. Pastikan sekolahnya ada di Admin CMS > Sekolah & Modul. Tambahkan di sana bila belum.
2. Periksa tiga isian template yang menyebut nama sekolah. Pada template Telkom: akhiran label kelas ` - SMA Telkom Bandung` (Sumber pendukung), nama sheet kelengkapan `KELENGKAPAN PDF`, dan nama sheet tindak lanjut `SMA Telkom Bandung`. Bila berkas sekolah baru memakai nama sheet lain, minta sekolah menamai sheet-nya sama, atau taruh sheet itu paling depan (CMS memakai sheet pertama bila nama yang diminta tidak ada). Akhiran label kelas yang menyebut nama sekolah lama diganti lewat Versi baru dari ini, langkah Sumber pendukung. Aturan kunci kelas (teks yang dibuang, sinonim) belum punya isian di wizard; lihat keterbatasan di runbook bagian 7.
3. Tab Sekolah, pilih sekolah baru. Tekan Aktifkan modul.
4. Pilih template dan versi aktif yang sama. Isi Kode akun wali kelas yang belum dipakai sekolah lain (2 sampai 12 huruf kecil atau angka). Kode ini dikunci sesudah tersimpan karena menjadi awalan username.
5. Isi nama tampil sekolah, isian bawaan periode, dan wali kelas per kelas (unggah sheet kelengkapan atau ketik). Unggah logo PNG bila ada. Simpan.
6. Tindak lanjut: di tab Tindak Lanjut pilih template yang sama dan Cakupan.
   - Bila sekolah punya database tindak lanjut sendiri, pilih "Khusus <nama sekolah>" dan unggah Excel-nya. Baris khusus sekolah selalu didahulukan dari baris Umum.
   - Bila sekolah memakai master yang sama, tidak perlu unggah apa pun asalkan master itu tersimpan di cakupan "Umum". Master yang tersimpan sebagai "Khusus SMA Telkom Bandung" TIDAK berlaku untuk sekolah lain.
7. Jalankan V5 runbook untuk sekolah ini (wajib tiap sekolah sebelum terbit pertama), lalu penarikan pertama seperti bagian 2. Pada periode pertama semua siswa masuk "Baru".

## 3a. Sekolah dengan lebih dari satu rubrik

Contoh: PAUD dengan rubrik KB dan TK A di satu dokumen Superhuman, dan rubrik TK B di dokumen lain dengan jumlah indikator berbeda. Satu template hanya memuat satu daftar indikator, jadi tiap rubrik punya template sendiri dan ditarik sebagai periode sendiri. Template ditetapkan per periode; template di tab Sekolah hanya bawaan yang terpilih saat penarikan dibuka.

1. Buat satu template per rubrik (bagian 4), mis. kode `pauda-kbtka` dan `pauda-tkb`, lalu aktifkan keduanya. Di tab Sekolah pilih salah satunya sebagai bawaan.
2. Unggah master tindak lanjut per template di tab Tindak Lanjut, cakupan "Umum" (template itu memang khusus sekolah ini).
3. Tiap bulan, tarik dua periode. Di langkah Sumber pilih Template, lalu beri kode berakhiran dan label yang berbeda, mis. `2026-11-kbtka` "November 2026 KB dan TK A" dan `2026-11-tkb` "November 2026 TK B". Kode yang sudah dipakai template lain ditolak, karena menyimpan draf berkode sama menimpa periode itu.
4. Saat menarik satu rubrik, siswa rubrik lain muncul di kelompok "Hilang" pada langkah Identitas. Itu wajar dan tidak mengubah tautan mereka.
5. "Simpan sebagai bawaan sekolah" di langkah Kelengkapan menyimpan semua kelas di tabel, termasuk kelas rubrik lain yang tertulis "tanpa siswa, diabaikan", jadi wali kelas rubrik lain tidak terhapus.
6. Wali kelas yang memegang kelas di kedua rubrik memakai satu akun. Dashboard-nya menampilkan kedua periode; wali kelas lain hanya melihat periode yang memuat kelasnya. Orang tua hanya melihat periode yang memuat anaknya.

## 3b. Tren perkembangan bulan ke bulan

Untuk sekolah yang gurunya menilai tiap bulan (mis. KB dan TK Ashfiya). Sakelarnya per sekolah: tab Sekolah, kartu "Tren perkembangan", tombol Tampilkan tren atau Sembunyikan tren. Perubahan langsung tersimpan dan langsung berlaku di semua tautan orang tua sekolah itu.

Saat menyala, rapor web orang tua:

- selalu membuka bulan terakhir, tanpa pemilih periode;
- memuat bagian Tren: grafik garis bulan ke bulan untuk Pencapaian atau satu karakter (dipilih lewat chip). Mengetuk titik atau nama bulan membuka rincian bulan itu (nilai akhir dan persen tiap karakter);
- menampilkan rencana tindak lanjut hanya untuk bulan terakhir. Fungsi publik tidak mengirim tindak lanjut bulan lain sama sekali.

Grafik hanya muncul bila anak punya paling sedikit dua periode terbit bertemplate sama dengan periode terbarunya; bulan yang belum ditarik tidak tampil sebagai titik. Untuk sekolah berrubrik lebih dari satu (3a), tiap anak hanya melihat bulan-bulan rubriknya sendiri. PDF dan dashboard wali kelas tidak berubah. Bulan lalu yang belum pernah ditarik bisa diisi lewat runbook 7f.

## 4. Membuat template baru

### 4.1 Kapan template baru dibutuhkan

| Keadaan | Tindakan |
|---|---|
| Sekolah baru dengan dokumen Superhuman yang sama | tidak perlu, bagian 3 |
| Pesan WhatsApp bawaan, judul, atau label tampilan berubah | Versi baru dari ini, ubah di langkah Tampilan |
| Ambang (badge, tahan PDF, Top N) berubah atas permintaan sekolah | Versi baru dari ini, ubah di langkah Skala dan aturan |
| Kolom di Superhuman dipindah atau diganti id-nya, rumus tetap | Versi baru dari ini, Usulkan otomatis di langkah Pemetaan kolom, rekam ulang sidik |
| Validasi menyebut "Formula di Superhuman berubah" | analisis ulang (4.2), lalu versi baru |
| Instrumen lain: jumlah karakter, indikator, skala, rumus nilai akhir, atau arti sel kosong berbeda | analisis ulang (4.2), lalu template baru dengan kode baru |

Versi aktif tidak bisa disunting. Setiap perubahan menjadi versi baru; periode lama tetap memakai versi yang dipakainya saat drafnya dibuat, dan sekolah baru pindah ke versi baru lewat tab Sekolah.

### 4.2 Analisis ulang bersama Claude lewat MCP

Template menyimpan aturan hitung sebagai parameter, jadi yang perlu dipastikan sebelum membuat template adalah arti angka di dokumen sekolah. Buka percakapan Claude dengan MCP Superhuman tersambung, arahkan ke satu dokumen jenjang, lalu minta Claude memeriksa butir berikut terhadap rumus kolomnya, bukan terhadap tampilan angka saja:

1. **Nilai akhir.** Kolom mana yang menjadi nilai akhir (Telkom: `GRAND PERSEN`), dan apakah rumusnya rata-rata karakter atau rata-rata indikator. Isian: Nilai akhir kolom atau rata-rata karakter.
2. **Nilai karakter.** Kolom per karakter (Telkom: `TOTAL Kx PERSEN`) dan apakah rumusnya menyaring baris lewat nama siswa (dua siswa bernama sama dalam satu dokumen akan bercampur nilainya).
3. **Skala.** Daftar tingkat, nilai tiap tingkat, teks yang tertulis di sel (label sumber), mana yang tercapai, mana yang perlu perhatian.
4. **Sel kosong.** Apakah sel kosong berarti belum dinilai, dan apakah belum dinilai dihitung nol di rata-rata (Telkom: nol) atau dikeluarkan.
5. **Karakter dan indikator.** Tabel Setup mana yang memuat karakter dan rubrik, dan urutannya. Batas mesin: 1 sampai 8 karakter, 1 sampai 10 indikator per karakter, total paling banyak 40, nama karakter paling panjang 40 huruf, teks indikator 140 huruf.
6. **Jenjang dan kelas.** Dari mana jenjang dibaca (judul dokumen, nama berkas, atau awal label kelas), bentuk tulisan kelas di data dan di sheet kelengkapan, dan singkatan yang berbeda antara keduanya (Telkom: `MIGO` di data, `MIGEO` di kelengkapan).
7. **Tabel acuan.** Tabel lain yang dibaca rumus nilai (Telkom: Nilai Karakter, Kode Penilaian Approval Guru). Perubahan isinya mengubah nilai tanpa mengubah rumus kolom.
8. **Tindak lanjut.** Sheet dan judul kolom indikator, kategori, dan tahap di Excel sekolah; jumlah tahap; awalan tahap yang harus dibuang ("Tahap 1:"); apakah indikator dicocokkan lewat teks persis atau kode.
9. **Cek silang.** Bandingkan nilai akhir sumber dengan rata-rata karakternya untuk beberapa siswa (S1 sampai S5). Selisih di atas 0,0001 berarti rumus tidak seperti dugaan.

Catat hasil analisis di `docs/nir/` (bukan nama siswa), lalu buat template lewat wizard (runbook bagian 7 langkah 2, tabel "Nilai Telkom di wizard" sebagai contoh isian). Aturan kunci kelas (teks yang dibuang, sinonim) diisi di langkah Sumber pendukung dan diperiksa lewat isian Coba label kelas; tabel acuan dicentang di langkah Sidik formula.

### 4.3 Sebelum mengaktifkan

1. Uji teks terpanjang lolos. Template tidak bisa diaktifkan tanpanya.
2. Pratinjau dengan data contoh menampilkan jumlah siswa yang masuk akal dan tanpa galat.
3. Jalur Superhuman: sidik formula terekam untuk semua kolom nilai.
4. Bila instrumen baru: setidaknya satu periode dibandingkan dengan rekap sekolah sendiri sebelum diterbitkan.

## 5. Antrean identitas di awal tahun ajaran

Superhuman tidak menyimpan NIS atau NISN, jadi FIR mengenali siswa lintas periode lewat nama per sekolah. Pada penarikan pertama tahun ajaran baru, kelas naik dan siswa baru masuk, sehingga langkah Identitas menampilkan empat kelompok:

| Kelompok | Arti | Tindakan |
|---|---|---|
| Cocok | nama sama, lewat alias, atau pindah kelas dengan nama unik di sekolah | tidak perlu, tautan siswa tetap |
| Perlu konfirmasi | lebih dari satu calon, calon sudah dipakai siswa lain, ejaan mirip, nama satu kata, atau tanpa calon | putuskan per baris |
| Baru | belum ada di registri sekolah | tidak perlu, tautan baru dibuat saat terbit |
| Hilang | ada di registri tetapi tidak ada di periode ini | tidak perlu di langkah ini; lihat bagian 8 bila lulus atau pindah |

Cara memutuskan antrean:

1. Buka tab Perlu konfirmasi. Tiap baris menampilkan alasan dan calon dari registri beserta kelas terakhirnya.
2. Bila calon adalah siswa yang sama (mis. S2 naik dari X ke XI dan ejaannya sedikit berbeda), pilih calon itu. Keputusan disimpan sebagai alias, jadi bulan berikutnya ejaan itu langsung cocok dan tautan orang tua tetap sama.
3. Bila tidak ada calon yang benar, pilih "siswa baru". Siswa itu mendapat tautan baru; tautan lama milik calon tidak berubah.
4. Untuk siswa baru kelas X yang memang belum pernah ada, tekan "Jadikan siswa baru (N tanpa usulan)" untuk semua baris tanpa usulan sekaligus.
5. Calon yang sudah dipakai siswa lain tidak bisa dipilih dua kali. Bila dua siswa bernama sama di satu sekolah, minta sekolah membedakan nama di Superhuman (rumus `TOTAL Kx PERSEN` menyaring lewat nama, jadi nilai keduanya juga tercampur).
6. Tombol Pratinjau baru menyala setelah semua baris diputuskan.

Tanda yang perlu ditanyakan ke sekolah: jumlah "Baru" jauh lebih banyak dari jumlah siswa baru yang dilaporkan sekolah (biasanya ejaan nama diubah massal), atau jumlah "Hilang" lebih banyak dari lulusan (dokumen satu jenjang belum ikut ditarik).

## 6. Mengganti tautan yang bocor

Tautan `fammi.id/r/<token>` tetap per siswa dan berlaku untuk semua periode. Ganti bila tautan atau PDF ber-QR tersebar ke pihak yang tidak berhak (mis. terkirim ke grup kelas).

1. Tab Akun & Tautan, cari siswanya.
2. Tekan Ganti, baca dialognya, lalu Ganti tautan. Tautan dan QR lama langsung mati, termasuk yang sudah tercetak di PDF. Pembuka tautan lama melihat "tautan tidak berlaku", sama dengan tautan yang tidak pernah ada.
3. Tekan Salin untuk tautan baru dan kirim ke orang tua lewat wali kelas, secara pribadi.
4. Wali kelas juga bisa mengganti tautan siswa kelasnya sendiri dari dashboard (Kelola tautan > Ganti Tautan), dengan akibat yang sama.
5. PDF lama memuat QR tautan lama. Wali kelas mengunduh PDF baru dari dashboard bila orang tua butuh berkasnya.

Bila banyak tautan bocor sekaligus, atau ada dugaan penyapuan tautan, ikuti pembatalan sebagian di runbook bagian 9.1 dan bawa ke pemilik produk.

## 7. Master tindak lanjut

- **Tarik dari Google Sheet** (template dengan sumber master `xlsx`): cara paling cepat setiap kali tim konten menambah atau mengubah baris di spreadsheet master. Tempel link spreadsheet sekali di kartu "Tarik dari Google Sheet" (link Google Sheet atau berkas Excel di Drive sama-sama bisa), lalu tekan tombolnya. Link disimpan per template dan cakupan, jadi berikutnya cukup tekan tombol. Dialog menampilkan daftar kunci yang baru atau berubah sebelum apa pun ditulis; sesudah Tulis dan setujui, teks baru langsung tampil di rapor orang tua, termasuk periode yang sudah terbit, tanpa menarik ulang periode. Aturannya sama dengan Unggah Excel di bawah. Spreadsheet wajib dibagikan "Siapa saja yang memiliki link" sebagai Pelihat. Spreadsheet master berisi satu tab per sekolah: yang dibaca hanya tab yang namanya sama dengan nama sheet tindak lanjut di template (tertulis di kartu, mis. "Sheet SMA Telkom Bandung"). Bila tab itu tidak ada, tarikan berhenti tanpa menulis apa pun dan menyebut tab yang tersedia; berbeda dari unggah berkas Excel, tarikan tidak pernah membaca tab pertama sebagai cadangan, karena banyak sekolah memakai teks indikator yang sama. Tidak ada sinkron otomatis terjadwal: suntingan di spreadsheet baru sampai ke orang tua sesudah admin menekan tombol dan melihat daftarnya (keputusan pemilik produk 2026-12-17).
- **Unggah Excel** (template dengan sumber master `xlsx`): baris dari Excel database tindak lanjut sekolah langsung disetujui saat diunggah (keputusan pemilik produk 2026-12-17). Dialognya berjudul "Tulis dan setujui N tindak lanjut?". Kunci yang tidak berubah dilewati, baris yang indikator atau kategorinya tidak dipakai tindak lanjut di template dilewati dengan pemberitahuan, dan baris yang jumlah tahapnya berbeda dari template menggagalkan unggahan.
- **Semua indikator atau hanya perlu perhatian.** Isian "Tindak lanjut untuk" di langkah Sumber pendukung wizard template (`tindak_lanjut.untuk`). "Semua indikator" (bawaan template baru, dan template Telkom sejak versi 2, keputusan pemilik produk 2026-12-17): setiap indikator yang sudah dinilai mendapat tindak lanjut, jadi master wajib memuat keempat rubrik. Rubrik perlu perhatian (Belum dan Kadang Muncul) tampil sebagai panduan penguatan: tautan "Lihat panduan penguatan" di kartu karakter menuju bagian Perilaku yang Perlu Perhatian, dengan tombol "Panduan Penguatan 3 Tahap". Rubrik lain (Sering dan Konsisten Muncul) tampil sebagai praktik baik: "Lihat praktik baik" membuka "Panduan Menjaga Konsistensi" langsung di dalam kartu karakter, di bawah indikatornya. Teks keempatnya label template (`lihat_tindak_lanjut`, `ringkas_tindak_lanjut`, `lihat_praktik_baik`, `ringkas_praktik_baik`). "Hanya indikator perlu perhatian" mempertahankan perilaku lama. Penggolongan positif atau penguatan mengikuti tanda perlu perhatian di skala, jadi skala lain (mis. Belum/Mulai Berkembang) ikut tanpa kode baru.
- **Sunting di CMS**: tombol Sunting atau Isi per kunci menyimpan versi baru berstatus menunggu persetujuan. Versi yang sudah disetujui tetap dipakai sampai versi baru disetujui lewat Setujui. Tolak meminta catatan.
- Rapor orang tua dan dashboard hanya menampilkan versi yang disetujui. Terbit terblokir selama ada siswa yang butuh tindak lanjut dari kunci tanpa versi disetujui.
- Bila unggahan berhasil ditulis tetapi persetujuannya gagal (mis. koneksi putus), baris itu tertinggal menunggu. Pilih "Pilih semua menunggu", lalu Setujui.

## 8. Menonaktifkan siswa lulus atau pindah

Siswa yang lulus atau pindah tidak otomatis nonaktif; tautannya tetap membuka rapor periode yang pernah ia terima. Nonaktifkan bila sekolah meminta tautan itu dimatikan.

1. Tab Akun & Tautan, pilih sekolah, cari siswanya (siswa di kelompok "Hilang" pada penarikan terakhir biasanya calon).
2. Tekan Nonaktifkan, pilih alasan: Lulus, Pindah sekolah, atau Lainnya. Tekan "Nonaktifkan <nama>".
3. Tautan siswa itu langsung "tidak berlaku". Data dan periodenya tetap tersimpan.
4. Aktifkan membalikkan keadaan; tautannya sama dengan sebelum dinonaktifkan.

Untuk satu angkatan lulus, ulangi per siswa. Mematikan modul sekolah (tab Sekolah) mematikan semua tautan sekolah itu sekaligus, termasuk siswa yang masih aktif, jadi jangan dipakai untuk kelulusan.

## 9. Akun wali kelas

- Username `<kode akun>.<nama-wali-kelas>`, PIN 6 angka. Wali kelas masuk di `https://fammi.id` seperti akun FIR lain dan langsung masuk dashboard Rapor Karakter.
- PIN tidak disimpan di mana pun. Wali kelas yang lupa PIN: tab Akun & Tautan > kartu Akun wali kelas, centang akunnya, Reset PIN, lalu unduh Excel PIN baru. PIN lama langsung mati.
- Akun wali kelas yang dulu dipakai modul lain (chip "akun dipakai modul lain") akan masuk dashboard Rapor Karakter secara eksklusif sesudah diikat; pastikan ke sekolah dulu (runbook V5.3).
- Kirim username dan PIN secara pribadi. Excel PIN berisi akses ke nilai dan tautan seluruh kelas.
- Wali kelas bisa mengganti namanya sendiri lewat tombol pensil di kotak Kelas (atau menu > Ubah Nama). Nama baru langsung dipakai rapor web dan PDF semua kelasnya, termasuk periode yang sudah terbit. Bila kelas punya dua wali kelas, yang diubah hanya nama wali kelas pertama (pemilik akun).

## 10. Akun kepala sekolah

- Satu akun per sekolah, dibuat di tab Akun & Tautan > kartu "Akun kepala sekolah". Username `<kode akun>.kepsek`, PIN 6 angka yang tampil sekali; unduh Excel PIN saat itu juga.
- Kepala sekolah masuk di `https://fammi.id` dan melihat dashboard sederhana: nama di rapor (bisa diubah), tanda tangan digital (unggah foto, latar putih dibuang otomatis), dan daftar periode terbit. Ia tidak melihat nilai siswa.
- Tanda tangan kepala sekolah dicetak di kolom Kepala Sekolah pada setiap PDF yang diunduh wali kelas sekolah itu. Rapor web orang tua tidak menampilkan tanda tangan.
- Akun ini berperan WaliKelas dengan cakupan `nir:kepsek`, bukan KepalaSekolah, supaya tidak membuka data modul lain sekolah itu.
