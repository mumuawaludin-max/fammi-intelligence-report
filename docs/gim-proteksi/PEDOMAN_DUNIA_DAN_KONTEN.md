# Pedoman Dunia dan Konten Gim Sekolah PROTEKSI

| | |
|---|---|
| Versi | 0.1 (draf) |
| Tanggal | 4 Desember 2026 |
| Pemilik | Tim Fammi |
| Untuk | Developer, product designer, penulis konten psikoedukasi, peninjau |
| Dokumen pasangan | [KURIKULUM_PSIKOEDUKASI.md](KURIKULUM_PSIKOEDUKASI.md): isi pelajaran, urutan per musim, dan konten per tempat |
| Kode gim | `web/src/pages/demo/proteksi/gim/` |

Pedoman ini satu-satunya sumber kebenaran tentang tiga hal: apa isi dunia gim, aturan apa yang tidak boleh dilanggar, dan bagaimana satu misi dibuat sampai tayang. Kurikulum menjawab *apa yang diajarkan*. Pedoman ini menjawab *bagaimana konten itu ditulis, ditinjau, dan dimuat*.

---

## Daftar isi

0. [Cara memakai pedoman ini](#0-cara-memakai-pedoman-ini)
1. [Kenapa gim ini ada](#1-kenapa-gim-ini-ada)
2. [Dunia](#2-dunia)
3. [Dasar keilmuan](#3-dasar-keilmuan)
4. [Pemain dan nada](#4-pemain-dan-nada)
5. [Katalog jenis konten](#5-katalog-jenis-konten)
6. [Panggung dan naskah adegan](#6-panggung-dan-naskah-adegan)
7. [Progresi dan hadiah](#7-progresi-dan-hadiah)
8. [Kontrak data](#8-kontrak-data)
9. [Alur produksi](#9-alur-produksi)
10. [Kalender dan bank konten](#10-kalender-dan-bank-konten)
11. [Ukur dan perbaiki](#11-ukur-dan-perbaiki)
12. [Lampiran](#12-lampiran)

---

## 0. Cara memakai pedoman ini

### 0.1 Peta baca per peran

```mermaid
flowchart LR
  P["Penulis konten"] --> B1["1 Kenapa"] & B2["2 Dunia"] & B4["4 Nada"] & B5["5 Jenis konten"] & B9["9 Alur produksi"]
  R["Peninjau tim Fammi"] --> B1 & B3["3 Keilmuan"] & B4 & B9 & L["12 Daftar periksa"]
  D["Product designer"] --> B2 & B5 & B6["6 Panggung"] & B7["7 Hadiah"] & B11["11 Ukur"]
  V["Developer"] --> B6 & B7 & B8["8 Kontrak data"] & B9
```

| Bab | Penulis | Peninjau | Designer | Developer |
|---|:-:|:-:|:-:|:-:|
| 1. Kenapa gim ini ada | wajib | wajib | wajib | wajib |
| 2. Dunia | wajib | wajib | wajib | baca |
| 3. Dasar keilmuan | baca | wajib | baca | |
| 4. Pemain dan nada | wajib | wajib | baca | |
| 5. Katalog jenis konten | wajib | wajib | wajib | baca |
| 6. Panggung dan naskah adegan | wajib untuk Misi Penolong | baca | wajib | wajib |
| 7. Progresi dan hadiah | baca | | wajib | wajib |
| 8. Kontrak data | baca 8.3 dan 8.7 | | baca | wajib |
| 9. Alur produksi | wajib | wajib | wajib | wajib |
| 10. Kalender dan bank konten | wajib | baca | baca | |
| 11. Ukur dan perbaiki | baca | baca | wajib | baca |
| 12. Lampiran | sesuai peran | sesuai peran | sesuai peran | sesuai peran |

### 0.2 Tiga pintu cepat

**Saya penulis, mau membuat Studi Kasus pertama.**
1. Baca Bab 1 dan Bab 4 (sekitar 15 menit).
2. Buka unit tempatnya di Kurikulum Bab 4 untuk melihat tujuan belajar dan pesan kunci.
3. Isi Lembar Naskah (Lampiran B). Belum perlu menulis JSON.
4. Jalankan daftar periksa penulis (Lampiran A), lalu ajukan.

**Saya designer, mau menambah kata kerja gerak baru.**
1. Baca Bab 6.2 sampai 6.4.
2. Pastikan gerakan itu belum bisa dibuat dari kosakata yang ada.
3. Ikuti alur permintaan di 6.5.

**Saya developer, mau memuat paket musim baru.**
1. Baca Bab 8 seluruhnya.
2. Jalankan pemeriksa konten (9.4) pada paketnya.
3. Paket hanya dimuat bila semua butirnya berstatus `disetujui`.

### 0.3 Tanda aturan

Setiap aturan di pedoman ini diberi satu tanda:

- **[Otomatis]**: diperiksa skrip. Konten yang melanggar tidak bisa diajukan.
- **[Peninjau]**: tidak bisa diperiksa skrip, dijaga peninjau tim Fammi.

### 0.4 Keadaan sekarang dan arah

| | Sekarang (prototipe, 2026-12) | Arah |
|---|---|---|
| Tempat konten | Konstanta JavaScript di `gim/gimData.js`, bercampur dengan angka hadiah | Berkas JSON di `konten/`, terpisah dari kode (Bab 8) |
| Adegan Misi Penolong | Komponen React tulisan tangan (`AdeganKantin`, `AdeganRumah` di `AdeganGim.jsx`) | Naskah `panggung` di JSON, dimainkan satu mesin panggung (Bab 6) |
| Jumlah misi | 10 (4 remaja, 6 orang tua), satu minggu | Bank 300+ butir untuk satu tahun ajaran (Kurikulum) |
| Tinjauan | Belum tercatat | Status, penulis, dan peninjau tercatat di tiap butir (Bab 9) |

---

## 1. Kenapa gim ini ada

### 1.1 Masalahnya

Perundungan di sekolah jarang terjadi tanpa saksi. Hampir selalu ada teman yang melihat, dan kebanyakan memilih diam karena takut, bingung, atau mengira itu bukan urusannya. Di rumah, anak sering tidak bercerita karena takut dimarahi, takut dianggap mengadu, atau karena respons pertama orang tuanya membuatnya menutup diri.

Gim Sekolah PROTEKSI melatih dua kelompok itu, remaja yang melihat dan orang tua yang mendengar, lewat latihan pendek tiap minggu yang terhubung ke tindakan nyata di aplikasi (Lapor Aman, Cerita, checklist).

### 1.2 Perilaku yang ingin dibentuk

| Pemain | Perilaku nyata yang dituju | Dilatih lewat |
|---|---|---|
| Remaja | Mengenali perundungan dan membedakannya dari bercanda | Studi Kasus, Tonton dan Jawab |
| Remaja | Cek aman sebelum menolong | Misi Penolong (langkah Teduh) |
| Remaja | Menolong dengan cara yang aman: alihkan, bicara, panggil, simpan bukti, temani | Misi Penolong, Praktikkan |
| Remaja | Melapor atau bercerita ke orang dewasa, untuk diri sendiri atau teman | Jurus Panggil, Lapor Aman di aplikasi |
| Remaja | Mengenali dan menenangkan perasaan sendiri | Jawab dan Renungkan, misi personal |
| Orang tua | Mendengar sampai selesai tanpa langsung menghakimi | Misi Penolong rumah, Studi Kasus |
| Orang tua | Membantu anak memilih langkah, bukan mengambil alih | Studi Kasus, Praktikkan |
| Orang tua | Bekerja sama dengan sekolah lewat jalur yang benar | Lima Langkah Orang Tua (Kabari), Lapor Aman |
| Orang tua | Membekali anak kata-kata untuk menolak dan menolong | Praktikkan, Ngobrol Berdua |

### 1.3 Batasnya

- **Bukan diagnosis.** Gim tidak menilai kondisi siapa pun. Hasil Screening HEART hanya dipakai untuk memilih misi personal.
- **Bukan terapi.** Gim melatih kebiasaan. Anak yang sedang mengalami kejadian serius diarahkan ke Lapor Aman dan Guru BK, bukan ke misi.
- **Bukan pengganti Lapor Aman.** Jurus Panggil di gim sengaja dibuat mirip Lapor Aman supaya pemain tahu langkah yang sama berlaku di dunia nyata.
- **Bukan lomba.** Tidak ada papan peringkat antaranak, antarkelas, atau antarsekolah.

### 1.4 Lingkaran utama

```mermaid
flowchart LR
  A["Misi minggu ini"] --> B["Keping, XP, kekuatan"]
  B --> C["Tempa perisai<br/>di tempat berkabut"]
  C --> D["Tempat terang"]
  D --> E{"Semua tempat terang<br/>dan 80% siswa ikut?"}
  E -- ya --> F["Sekolah PROTEKSI menyala"]
  E -- belum --> A
  A -. "latihan yang sama" .-> N["Tindakan nyata:<br/>menolong teman, Lapor Aman,<br/>bercerita ke orang tua"]
  N -. "Lapor Aman dibaca Guru BK" .-> B
```

Dunia gim dan dunia nyata saling menyambung: tiap misi melatih satu perilaku nyata, dan beberapa tindakan nyata (Lapor Aman yang sudah dibaca Guru BK, checklist personal) memberi keping di gim.

---

## 2. Dunia

### 2.1 Cerita besar

Sekolah pemain berkabut. Kabut menebal setiap ada anak yang disakiti dan yang melihat memilih diam. Di tiap tempat rawan ada **bayangan**, wujud rasa takut yang dirasakan anak di sana. Pemain bukan pahlawan yang melawan, melainkan **penolong**. Tiap kebaikan kecil menjadi satu keping. Keping ditempa menjadi perisai, dan cahaya perisai membuat bayangan mengecil menjadi kunang-kunang. Bila semua tempat terlindungi dan cukup banyak warga ikut bergerak, sekolah itu menjadi **Sekolah PROTEKSI**.

Remaja dan orang tua satu keluarga bermain di peta sekolah yang sama, masing-masing dengan karakter dan misinya sendiri.

```mermaid
mindmap
  root((Dunia Sekolah PROTEKSI))
    Peta satu sekolah
      Gerbang
      Lapangan
      Kantin
      Lorong
      Toilet
      Tangga belakang
      Ruang kelas
      Grup kelas
      Ujung peta Sekolah PROTEKSI
    Bayangan rasa takut
      Si Asing
      Si Cap
      Si Sepi
      Si Diam
      Si Gelap
      Si Bungkam
      Si Gelisah
      Si Rahasia
      Si Bingung
    Enam penjaga
      Rangkul Pendamping
      Teduh Penenang
      Lincah Pengalih
      Siaga Pengamat
      Sigap Pembela
      Gema Pemanggil
    Pemain
      Remaja penonton yang menolong
      Orang tua yang mendengar
      Satu keluarga satu peta
    Benda
      Keping
      Perisai empat tingkat
      Lencana
    Tokoh tetap
      Pak Darto penjaga sekolah
      Korban dan pelaku per tempat
      Calon penolong di kerumunan
```

### 2.2 Tempat

Urutan di peta mengikuti `PROFIL.tempat`, dari bawah ke atas.

| Urutan | Id | Nama | Bayangan | Penjaga | Yang sering terjadi | Korban fiksi |
|:-:|---|---|---|---|---|---|
| 1 | `gerbang` | Gerbang | Si Asing | Siaga | Anak baru disuruh jongkok dan diteriaki saat MPLS | Fajar, 13 |
| 2 | `lapangan` | Lapangan | Si Cap | Lincah | Diteriaki, dicap nakal, tidak pernah dipilih masuk tim | Bayu, 13 |
| 3 | `kantin` | Kantin | Si Sepi | Rangkul | Diusir dari meja, makan sendirian | Nia, 14 |
| 4 | `lorong` | Lorong | Si Diam | Sigap | Didorong dan dipalak, yang lihat pura-pura tidak tahu | Ojan, 12 |
| 5 | `toilet` | Toilet | Si Gelap | Gema | Dihadang dan dikunci dari luar | Dara, 13 |
| 6 | `tangga` | Tangga belakang | Si Bungkam | Siaga | Dipalak uang jajan lalu diancam supaya tidak cerita | Raihan, 12 |
| 7 | `kelas` | Ruang kelas | Si Gelisah | Teduh | Ditertawakan tiap salah jawab, diberi julukan | Laila, 14 |
| 8 | `grup` | Grup kelas (daring) | Si Rahasia | Gema | Foto diedit lalu disebar, dikeluarkan dari grup | Wulan, 14 |

Menambah tempat bukan pekerjaan penulis. Tempat baru butuh ilustrasi ruangan (`RuangTempat.jsx`), titik peta (`JALUR`), latar panggung, dan pemeriksaan ulang label peta di lebar 288 sampai 448 px. Ajukan lewat product designer.

### 2.3 Bayangan

Bayangan adalah wujud **rasa takut**, tidak pernah wujud anak tertentu. Bayangan tidak dikalahkan dengan kekerasan; cahaya perisai membuatnya mengecil.

| Id | Nama | Rasa takut yang diwakilinya | Kaitan dengan hambatan menolong (Kurikulum 2.3) |
|---|---|---|---|
| `asing` | Si Asing | Merasa asing di tempat baru | Tidak tahu siapa yang bisa dipercaya |
| `cap` | Si Cap | Takut dicap nakal | Label membuat anak dijauhi dan kejadian dianggap pantas |
| `sepi` | Si Sepi | Takut sendirian | Korban terisolasi, penonton tidak mendekat |
| `diam` | Si Diam | Takut ikut jadi sasaran bila menolong | Penonton tidak merasa aman untuk bertindak |
| `gelap` | Si Gelap | Takut dihadang di tempat sepi | Tidak ada orang dewasa yang melihat |
| `bungkam` | Si Bungkam | Takut cerita, takut dianggap mengadu | Melapor dianggap salah |
| `gelisah` | Si Gelisah | Cemas, takut ditertawakan | Perasaan sendiri mengambil alih |
| `rahasia` | Si Rahasia | Menyimpan masalah sendirian | Tidak bercerita ke orang tua |
| `bingung` | Si Bingung | Tidak tahu harus minta tolong ke mana | Tidak tahu cara menolong |

### 2.4 Penjaga dan perannya

Pemain memilih satu penjaga sebagai karakternya. Peran penjaga meniru peran di gim RPG, tetapi tiap peran adalah perilaku menolong yang nyata.

| Id | Nama | Peran | Kekuatan bawaan | Mengajarkan | Wujud |
|---|---|---|---|---|---|
| `rangkul` | Rangkul | Pendamping | Peduli | Jurus **Temani**, langkah **Dengar sampai selesai** | Makhluk bundar jingga berlengan panjang |
| `teduh` | Teduh | Penenang | Tenang | **Cek aman** sebelum menolong | Awan biru kecil berdaun |
| `lincah` | Lincah | Pengalih | Berani | Jurus **Alihkan**, langkah **Tanya lagi besok** | Tupai hijau yang tidak pernah diam |
| `siaga` | Siaga | Pengamat | Waspada | Jurus **Simpan bukti**, langkah **Kabari wali kelas** | Burung hantu kecil pembawa lentera |
| `sigap` | Sigap | Pembela | Berani | Jurus **Bicara**, langkah **Bantu pilih langkah** | Robot kecil beransel |
| `gema` | Gema | Pemanggil | Peduli | Jurus **Panggil**, langkah **Hargai ceritanya** | Lonceng ungu kecil yang bisa bicara |

Tiap penjaga punya tiga tips jurus yang terbuka di wujud kecil, wujud penuh, dan wujud bercahaya (level 1, 5, 10). Tips ditulis penulis konten dan ditinjau seperti misi.

### 2.5 Lima Jurus Penolong dan Lima Langkah Orang Tua

**Remaja: Cek aman dulu, lalu Lima Jurus Penolong.**

| Urutan | Jurus | Artinya | Contoh |
|:-:|---|---|---|
| 0 | Cek aman (Teduh) | Ada yang terluka? Pelaku lebih kuat atau lebih tua? Kamu sendirian? Bila ya, Panggil wajib dipakai | "Cek dulu: nggak ada yang terluka, Sasa seangkatan, Putra ada di dekatmu." |
| 1 | Alihkan (Lincah) | Memecah suasana tanpa berhadapan langsung | "Nia, dicariin Bu Sekar tuh." |
| 2 | Bicara (Sigap) | Menegur singkat dan tenang, hanya bila aman dan tidak sendirian | "Udah, nggak lucu." bersama satu teman |
| 3 | Panggil (Gema) | Memanggil orang dewasa atau memakai Lapor Aman | Panggil guru piket |
| 4 | Simpan bukti (Siaga) | Menyimpan tangkapan layar tanpa meneruskannya | Screenshot, jangan disebar, serahkan lewat Lapor Aman |
| 5 | Temani (Rangkul) | Mendatangi korban sesudahnya | "Duduk bareng aku, yuk." |

**Orang tua: Lima Langkah Orang Tua saat anak bercerita.**

| Urutan | Langkah | Artinya | Contoh |
|:-:|---|---|---|
| 1 | Dengar sampai selesai | Tidak memotong, tidak langsung menasihati | "Terus, Nadia gimana?" |
| 2 | Hargai ceritanya | Berterima kasih karena anak mau bercerita | "Makasih udah cerita ke Ibu." |
| 3 | Bantu pilih langkah | Anak yang memilih, orang tua membantu menimbang | Ajak anak memilih: temani temannya atau panggil guru |
| 4 | Kabari wali kelas | Lewat jalur sekolah, bukan langsung ke orang tua pelaku | Kirim lewat Lapor Aman |
| 5 | Tanya lagi besok | Tindak lanjut, satu percakapan tidak cukup | "Besok cerita lagi, ya." |

Jurus dan langkah adalah **kosakata tetap**. Penulis memakainya, tidak mengganti namanya. Jurus keenam atau langkah keenam hanya boleh ditambah lewat keputusan tim Fammi (Lampiran D).

### 2.6 Tokoh tetap

| Kelompok | Tokoh | Aturan |
|---|---|---|
| Keluarga pemain (demo) | Kirana (remaja, SMP 8B), Ibu Dewi (ibunya), Raka (adik, SD 2B) | Di produk, nama ini diganti nama pemain dan anaknya lewat placeholder (8.7). Jangan dipakai sebagai korban atau pelaku |
| Orang dewasa sekolah | Pak Darto (penjaga sekolah, pembawa cerita), Bu Sekar (guru), guru piket, Guru BK, wali kelas | Guru BK dan wali kelas tidak diberi nama di gim |
| Korban per tempat | Fajar, Bayu, Nia, Ojan, Dara, Raihan, Laila, Wulan | Satu korban utama per tempat, konsisten di semua misi tempat itu |
| Pelaku per tempat | Lihat Kurikulum Bab 4 | Selalu anak biasa dengan alasan yang terbuka belakangan dan jalan pemulihan |
| Calon penolong | Putra (kantin, lorong), dan satu per tempat di Kurikulum | Tokoh yang ikut menolong setelah pemain bergerak |

Aturan nama:
- **[Otomatis]** Nama tokoh hanya dari daftar tokoh resmi (`konten/dunia/tokoh.json`). Nama baru ditambahkan ke daftar dulu, lalu ditinjau.
- **[Otomatis]** Nama data contoh dasbor sekolah (Bu Rina, Bu Laras, Bu Hartini) tidak boleh muncul di konten gim.
- **[Peninjau]** Nama tokoh tidak boleh sama dengan nama tokoh publik atau kasus yang pernah ramai diberitakan.
- **[Otomatis]** Nama sekolah selalu fiksi, dirangkai dari `NAMA_FIKSI`, dan selalu tampil dengan tanda "nama fiksi".

### 2.7 Aturan dunia

| Aturan | Tanda |
|---|---|
| Yang seram hanya rasa takut (bayangan). Pelaku tidak pernah digambar atau disebut sebagai bayangan, monster, atau makhluk | [Peninjau], dan [Otomatis] untuk naskah panggung |
| Pemain tidak pernah memerankan korban atau pelaku. Pemain selalu penonton yang menolong (remaja) atau orang tua yang mendengar | [Otomatis] lewat skema panggung |
| Pemain tidak pernah menghukum pelaku. Pemulihan selalu melibatkan orang dewasa, dan korban tidak pernah dipaksa berbaikan | [Peninjau] |
| Tidak ada kekerasan grafis. Kekerasan fisik hanya tersirat (tas yang ditarik, tubuh yang terdorong ke dinding), tanpa pukulan yang diperlihatkan | [Peninjau] |
| Tidak ada kekerasan seksual, kekerasan oleh orang dewasa, atau menyakiti diri di dalam gim. Topik ini hanya lewat Lapor Aman dan Guru BK | [Otomatis] daftar kata, [Peninjau] |
| Tidak ada papan peringkat. Level hanya dibandingkan dengan diri sendiri | [Otomatis] |
| Lapor Aman diberi rekognisi tenang (lencana pribadi), tanpa konfeti dan tanpa angka | [Peninjau] |
| Setiap adegan perundungan punya catatan isi dan tombol Lewati. Melewati tidak mengurangi apa pun | [Otomatis] |
| Setiap misi berakhir dengan tautan "Kalau ini terjadi padamu" ke Lapor Aman dan Cerita, tanpa nomor telepon | [Otomatis] (mesin yang menambahkan) |

---

## 3. Dasar keilmuan

Rincian landasan keilmuan, pemetaan ke tahap belajar, dan rujukan ada di Kurikulum Bab 2. Ringkasan untuk semua peran:

| Kerangka | Dipakai untuk | Wujud di gim |
|---|---|---|
| Definisi perundungan: sengaja, berulang, ada ketimpangan kekuatan | Membedakan perundungan dari bercanda dan konflik | Studi Kasus "bercanda atau bukan?" |
| Lima tahap penonton bertindak: menyadari, menafsirkan, merasa bertanggung jawab, tahu caranya, bertindak | Urutan musim kurikulum | Musim 1 sampai 4 |
| Peran partisipan dalam perundungan: pelaku, pengikut, penyorak, penonton diam, pembela, korban | Susunan kerumunan di panggung | Kerumunan yang berubah saat pemain menolong |
| Lima cara penonton menolong (Distract, Delegate, Document, Delay, Direct) | Lima Jurus Penolong | Alihkan, Panggil, Simpan bukti, Temani, Bicara |
| Pelatihan emosi oleh orang tua (emotion coaching) | Lima Langkah Orang Tua | Misi Penolong rumah, Studi Kasus |
| Kompetensi sosial-emosional | Empat kekuatan karakter | Berani, Peduli, Waspada, Tenang |
| Screening HEART | Misi personal | Lima aspek: Hiperaktivitas, Emosional, Agresi, Relasi Pertemanan, Tolong Menolong |
| Pencegahan dan penanganan kekerasan di satuan pendidikan | Batas topik dan jalur lapor | Lapor Aman, Guru BK |

**[Peninjau]** Setiap misi menyebut tujuan belajarnya (kode dari Kurikulum, misalnya `R2.3`). Misi tanpa tujuan belajar tidak bisa disetujui.

---

## 4. Pemain dan nada

### 4.1 Dua profil

| | Remaja | Orang tua |
|---|---|---|
| Siapa | Siswa SMP (bawaan) dan SMA | Ayah, ibu, atau wali dari anak TK sampai SMP |
| Posisi di cerita | Penonton yang menolong di sekolah | Orang dewasa yang mendengar dan membekali di rumah |
| Sebutan diri | "kamu" | "Ibu" atau "Bapak" (dipilih saat onboarding) |
| Sebutan sekolah | "sekolahmu" | "sekolah {anak}" |
| Nada | Santai, pendek, kalimat sehari-hari | Sopan, hangat, kalimat lengkap |
| Kata yang dipakai | nggak, udah, bareng, cek, kepakai | tidak, sudah, bersama, Masukkan |
| Kata yang tidak dipakai | Bahasa resmi kaku ("Silakan melakukan...") | Bahasa gaul ("Masukin", "nggak") |
| Contoh | "Ngerasa nggak aman? Lapor aja, bisa tanpa nama." | "Ibu bisa mengirim laporan tanpa nama lewat Lapor Aman." |

**[Peninjau]** Satu misi untuk satu profil. Misi orang tua bukan salinan misi remaja dengan kata ganti diubah, karena tujuan belajarnya berbeda.

### 4.2 Kalimat yang dipakai dan yang dihindari

| Hindari | Pakai | Alasan |
|---|---|---|
| "Kamu harus berani melawan!" | "Cek aman dulu. Kalau pelakunya lebih kuat, panggil orang dewasa." | Keselamatan pemain lebih dulu |
| "Pelaku itu jahat." | "Sasa ikut-ikutan karena takut ditinggal gengnya." | Tidak melabeli anak |
| "Anak Ibu mengalami trauma." | "Anak terlihat belum siap bercerita." | Bukan diagnosis |
| "Laporkan pelaku ke polisi." | "Kabari sekolah lewat Lapor Aman." | Jalur sesuai kewenangan sekolah |
| "Kalau kamu diam, kamu sama jahatnya." | "Diam itu wajar saat takut. Ada cara menolong yang aman." | Tidak mempermalukan pemain |
| "Hebat! Kamu pahlawan sejati!!!" | "Nia duduk bareng kamu. Ia senyum kecil." | Tunjukkan akibat, bukan pujian berlebihan |
| "Hubungi kami untuk konsultasi." | (tidak ditulis) | Gim tidak menawarkan layanan atas nama Fammi |

### 4.3 Bahasa bukan diagnosis

- **[Otomatis]** Kata yang dilarang di teks tampilan: gangguan, trauma, depresi, gejala, diagnosis, sakit jiwa, kelainan, ADHD, nama gangguan klinis lain.
- **[Peninjau]** Bila perlu menyebut keadaan anak, pakai kata yang menggambarkan perilaku yang terlihat ("terlihat murung", "tidak mau makan") atau "terindikasi" untuk hasil Screening.
- Istilah tampilan selalu **Screening** (Screening HEART), bukan "skrining" atau "cek diri".
- Label status Screening: **Aman / Perlu Diperhatikan / Perlu Perhatian Lebih**.

### 4.4 Istilah teknis yang dilarang di teks tampilan

**[Otomatis]**

| Jangan | Pakai |
|---|---|
| triage | cek awal, menunggu dicek |
| SLA | batas waktu, terlambat, tepat waktu |
| eskalasi | diteruskan ke |
| penugasan | bagi tugas |
| respon | tanggapan |
| buddy | teman pendamping |
| observasi | pengamatan |
| kronologi | catat kejadian |
| tutup kasus | selesaikan kasus |
| bystander | penonton, yang melihat |
| bully (kata benda) | pelaku, yang merundung |

### 4.5 Nama anak pemain di misi orang tua

Misi orang tua bisa memakai nama anak pemain lewat placeholder `{anak}`. Karena nama itu nama anak sungguhan, ada aturannya:

| Situasi di misi | Pakai | Alasan |
|---|---|---|
| Anak bercerita, anak melihat kejadian, anak menolong | `{anak}` | Membuat latihan terasa dekat |
| Anak menjadi korban | Tokoh keluarga fiksi (mis. "Bu Sari dan Dimas") | Tidak menanam bayangan buruk tentang anak sendiri |
| Anak ikut menyoraki atau menjadi pelaku | Tokoh keluarga fiksi | Tidak terbaca sebagai tuduhan pada anak sendiri |

**[Otomatis]** Skema menolak `{anak}` di misi yang ditandai `peran_anak: "korban"` atau `"pelaku"`.

Catatan: demo sekarang memakai Kirana dan Raka untuk dua Studi Kasus orang tua, termasuk Kirana yang ikut menertawakan di grup. Saat konten dipindahkan ke JSON, kasus itu diganti tokoh keluarga fiksi.

### 4.6 Penyesuaian jenjang

| Jenjang | Yang berubah |
|---|---|
| SMP (bawaan) | Konten dasar kurikulum |
| SMA | Lebih banyak ruang digital, relasi kakak dan adik kelas, kepanitiaan dan organisasi siswa. Tokoh korban dan pelaku berusia 15 sampai 17. Bahasa sedikit lebih dewasa |
| Orang tua, anak TK dan SD | Studi Kasus memakai situasi anak kecil (bekal tidak dimakan, tidak mau sekolah, menangis). Bekal kalimat lebih pendek |
| Orang tua, anak SMP dan SMA | Situasi remaja (grup kelas, ponsel, diam di kamar). Langkah lebih menekankan menghargai pilihan anak |

Penanda di JSON: `jenjang` untuk remaja, `usia_anak` untuk orang tua (8.3).

---

## 5. Katalog jenis konten

### 5.1 Ringkasan

| Jenis | Id JSON | Profil | Durasi | Bentuk | Kekuatan yang tumbuh | Biaya produksi |
|---|---|---|---|---|---|---|
| Misi Penolong | `misi_penolong` | Remaja, orang tua | 3 menit | Adegan beranimasi, pilih jurus atau langkah | Berani | Tinggi (naskah panggung) |
| Studi Kasus | `studi_kasus` | Remaja, orang tua | 2 menit | Kasus teks, pilih satu respons, baca penjelasan | Waspada | Rendah |
| Praktikkan | `praktikkan` | Remaja, orang tua | Satu tindakan nyata dalam seminggu | Tugas, bukti reaksi wajah dan satu kalimat | Peduli | Rendah |
| Tonton dan Jawab | `tonton_jawab` | Remaja, orang tua | 2 sampai 3 menit | Video pendek lalu satu pertanyaan | Waspada | Sedang (produksi video) |
| Jawab dan Renungkan | `renungkan` | Remaja, orang tua | 2 menit | Satu pertanyaan, jawaban hanya terlihat pemiliknya | Tenang | Rendah |
| Ngobrol Berdua | `ngobrol_berdua` | Keluarga (remaja dan orang tua) | 10 menit | Topik obrolan, keduanya menandai selesai | Peduli | Rendah. **Jenis baru, mesinnya belum dibangun** |

```mermaid
quadrantChart
  title Biaya produksi dan kekuatan latihan
  x-axis Biaya rendah --> Biaya tinggi
  y-axis Latihan ringan --> Latihan kuat
  quadrant-1 Andalan mahal
  quadrant-2 Andalan murah
  quadrant-3 Pelengkap
  quadrant-4 Pakai seperlunya
  Misi Penolong: [0.85, 0.88]
  Studi Kasus: [0.22, 0.7]
  Praktikkan: [0.15, 0.82]
  Ngobrol Berdua: [0.2, 0.75]
  Tonton dan Jawab: [0.62, 0.42]
  Renungkan: [0.12, 0.38]
```

Artinya untuk produksi: **Studi Kasus, Praktikkan, dan Ngobrol Berdua** menjadi tulang punggung mingguan karena murah dan kuat. **Misi Penolong** dipakai sebagai konten andalan, dua per tempat per profil. **Tonton dan Jawab** dibatasi karena butuh produksi video.

### 5.2 Misi Penolong

- **Tujuan:** melatih urutan menolong di satu kejadian: cek aman, hentikan kejadiannya, temani korban.
- **Struktur:** catatan isi, kejadian 3 panel, cek aman, pilih jurus (boleh lebih dari satu), akibat tiap jurus, syarat tuntas, suara korban, pemulihan, refleksi.
- **Aturan:**
  - **[Otomatis]** Tepat tiga panel kejadian.
  - **[Otomatis]** Ada 2 sampai 3 pilihan tidak aman, masing-masing dengan alasan.
  - **[Otomatis]** Semua jurus atau langkah punya `akibat`, termasuk yang tidak cocok untuk kejadian itu (jelaskan kenapa tidak cocok, seperti Simpan bukti di kantin).
  - **[Otomatis]** `aturan.wajib` dan `aturan.salah_satu` hanya berisi id jurus atau langkah yang ada.
  - **[Peninjau]** Remaja: bila cek aman menyebut pelaku lebih kuat, lebih tua, atau ada yang terluka, `panggil` wajib masuk `aturan.wajib`.
  - **[Peninjau]** Pemulihan pelaku tidak membenarkan perbuatannya dan melibatkan orang dewasa.
- **Tingkat:** level 1 kejadian ringan seangkatan; level 2 melibatkan kakak kelas, ruang digital, atau ancaman; level 3 adegan pemulihan.
- **Kesalahan umum:** pelaku digambarkan jahat tanpa alasan; korban berterima kasih berlebihan; satu jurus dibuat "jawaban benar" padahal beberapa jurus sama baiknya.

### 5.3 Studi Kasus

- **Tujuan:** melatih penilaian situasi dan pilihan respons.
- **Struktur:** kasus (2 sampai 3 kalimat), pertanyaan, 3 sampai 4 pilihan, alasan tiap pilihan, bekal kalimat (opsional).
- **Aturan:**
  - **[Otomatis]** Tepat satu pilihan `tepat: true`.
  - **[Otomatis]** Setiap pilihan punya `alasan`.
  - **[Peninjau]** Pilihan keliru harus masuk akal: pilihan yang memang sering diambil orang, bukan pilihan konyol. Sebaran jawabannya dipakai untuk membaca miskonsepsi (Bab 11).
  - **[Peninjau]** Alasan pilihan keliru tidak menyalahkan pemain. Jelaskan akibatnya.
  - Misi selesai saat pemain memilih respons yang tepat. Pilihan keliru membuka penjelasan, lalu pemain boleh memilih lagi.

### 5.4 Praktikkan

- **Tujuan:** memindahkan latihan ke dunia nyata.
- **Struktur:** satu tindakan nyata yang bisa dilakukan minggu ini, contoh kalimat, bukti (reaksi wajah: Seneng, Biasa, Canggung, dan satu kalimat minimal 8 karakter).
- **Aturan:**
  - **[Peninjau]** Tindakannya kecil, aman, dan tidak menuntut pemain menghadapi pelaku.
  - **[Peninjau]** Tidak menyuruh pemain mengawasi atau mencatat teman tertentu.
  - Reaksi "Canggung" diterima sama dengan "Seneng". Keping untuk mencoba, bukan untuk hasil.

### 5.5 Tonton dan Jawab

- **Tujuan:** memperkenalkan konsep baru dengan contoh visual.
- **Struktur:** brief video (durasi paling lama 3 menit, 3 poin isi, contoh adegan), satu pertanyaan pilihan ganda dengan alasan.
- **Aturan:**
  - **[Otomatis]** Video dari kanal Fammi lewat youtube-nocookie. Tidak ada tautan ke pihak lain.
  - **[Peninjau]** Pertanyaan bisa dijawab dari isi video.

### 5.6 Jawab dan Renungkan

- **Tujuan:** menamai perasaan dan menghubungkan latihan dengan pengalaman sendiri.
- **Struktur:** satu pertanyaan, isian bebas, opsional contoh jawaban sebagai pemantik.
- **Aturan:**
  - **[Otomatis]** Jawaban hanya terlihat pemiliknya. Tidak pernah dikirim ke sekolah, dasbor, atau keluarga.
  - **[Peninjau]** Pertanyaan tidak menggali pengalaman menjadi korban secara rinci. Contoh yang boleh: "Kapan kamu ngerasa diterima teman?" Contoh yang tidak boleh: "Ceritakan saat kamu dirundung."
  - Layar Renungkan selalu menampilkan tautan Lapor Aman dan Cerita (mesin yang menambahkan).

### 5.7 Ngobrol Berdua (jenis baru)

- **Tujuan:** menyambungkan bahasa sekolah dan rumah. Remaja dan orang tua membicarakan satu topik yang sama.
- **Struktur:** topik, 2 sampai 3 pertanyaan pembuka untuk orang tua, 1 sampai 2 pertanyaan untuk remaja, satu hal yang dicatat masing-masing.
- **Aturan:**
  - **[Peninjau]** Topiknya umum (pertemanan, perasaan, kejadian di berita fiksi), bukan interogasi kejadian di sekolah.
  - Selesai saat keduanya menekan "Sudah". Isi catatannya pribadi untuk tiap orang.
- **Perlu dibangun:** layar, pasangan tanda selesai, hadiah. Sampai mesinnya siap, Ngobrol Berdua ditulis di bank konten tetapi belum dimuat.

---

## 6. Panggung dan naskah adegan

### 6.1 Masalah yang diselesaikan

Sekarang tiap Misi Penolong adalah satu komponen React. Posisi tokoh dan aturan ekspresinya ditulis di kode, misalnya:

```js
// AdeganGim.jsx, AdeganKantin
const ekspresiSasa = berhenti ? (pilihan.bicara || pilihan.panggil ? "kaget" : "ragu") : "ketawa";
const ekspresiNia = pilihan.temani ? "senang" : berhenti ? "ragu" : "sedih";
```

Akibatnya satu Misi Penolong baru berarti satu komponen baru. Targetnya: penulis menulis **naskah panggung** di JSON, dan satu **mesin panggung** memainkannya memakai perangkat animasi yang sudah ada.

```mermaid
flowchart LR
  subgraph Penulis
    N["Naskah panggung<br/>JSON"]
  end
  subgraph Designer["Designer dan developer"]
    K["Perangkat: rig tokoh,<br/>latar tempat, efek"]
    M["Mesin panggung"]
  end
  N --> M
  K --> M
  M --> L["Adegan di layar"]
  N -. "kata kerja belum ada" .-> Q["Permintaan<br/>kata kerja baru"] --> K
```

### 6.2 Perangkat yang sudah ada

| Perangkat | Berkas | Yang bisa dilakukan |
|---|---|---|
| Rig `Orang` | `AdeganGim.jsx` | Napas, kedip dengan jeda berbeda per tokoh, goyang kepala, enam ekspresi, squash and stretch saat ekspresi berganti, label nama, tinggi, warna baju dan rambut |
| Rig `Penjaga` | `GambarGim.jsx` | Enam penjaga, tiga wujud, ekspresi |
| `JurusMuncul` | `AdeganGim.jsx` | Penjaga pengajar jurus melompat keluar dengan percikan |
| `Balon` | `AdeganGim.jsx` | Balon kata yang membungkus baris, tidak pernah dipotong |
| Panggung goyang | `gim.module.css` | Reaksi untuk pilihan tidak aman |
| Latar dan kabut | `AdeganGim.jsx`, `RuangTempat.jsx` | Latar per tempat, kabut yang menipis |
| `BayanganAdegan` | `AdeganGim.jsx` | Bayangan rasa takut di latar |
| `AdeganSesudah` | `AdeganGim.jsx` | Adegan penutup bersama |

### 6.3 Kosakata panggung

**Slot.** Penulis menulis posisi sebagai slot. Mesin yang menghitung koordinat supaya tokoh tidak bertumpuk di layar 288 sampai 448 px.

```
 ┌──────────────────────────────────────────────┐
 │  pojok_kiri          belakang        pojok_kanan │
 │                                               │
 │  kiri            tengah             kanan     │
 │                                               │
 │          depan_kiri      depan     depan_kanan │
 └──────────────────────────────────────────────┘
```

| Slot | Biasanya untuk |
|---|---|
| `tengah` | Korban |
| `kiri` | Pelaku dan pengikut (boleh `jumlah` 1 sampai 3) |
| `kanan` | Kerumunan: penyorak, penonton diam |
| `belakang` | Kerumunan tambahan |
| `pojok_kiri`, `pojok_kanan` | Orang dewasa (guru piket, Pak Darto) |
| `depan` | Pemain ("Kamu") |
| `depan_kiri`, `depan_kanan` | Calon penolong di samping pemain |

**Peran pemeran.** `korban`, `pelaku`, `pengikut`, `penyorak`, `penonton_diam`, `calon_penolong`, `dewasa`, `pemain`, `anak` (adegan rumah).

**[Otomatis]** Tepat satu `pemain` per panggung. `pelaku` tidak boleh memakai rig bayangan.

**Ekspresi.** `biasa`, `senang`, `ketawa`, `sedih`, `kaget`, `ragu`.

**Kata kerja gerak.**

| Kata kerja | Keadaan | Contoh pakai |
|---|---|---|
| `geser` ke slot lain | Ada | Pemain pindah ke samping korban saat Temani |
| `ekspresi` | Ada | Pelaku `kaget` saat Panggil |
| `warna` (pudar/terang) | Ada | Penyorak memudar lalu terang setelah berhenti |
| `balon` | Ada | Contoh kalimat jurus |
| `goyang_panggung` | Ada | Pilihan tidak aman |
| `jurus_muncul` | Ada | Otomatis saat jurus dipilih |
| `pergi` (keluar panggung) | Usulan | Pelaku pergi setelah diajak guru |
| `menunduk` | Usulan | Korban menunduk, Si Bungkam |
| `ulurkan_tangan` | Usulan | Temani, menolong berdiri |
| `tarik_tas` | Usulan | Perundungan fisik tersirat |
| `layar_ponsel` (panggung jenis chat) | Usulan | Semua kejadian di Grup kelas |

**Efek panggung.** `kabut_menipis`, `bayangan_mengecil`, `kunang_kunang`, `goyang_panggung`.

### 6.4 Alur Misi Penolong di layar

```mermaid
flowchart TD
  A["Catatan isi dan tombol Lewati"] --> B["Kejadian: 3 panel"]
  B --> C["Teduh: cek aman"]
  C --> D["Pilih jurus atau langkah"]
  D --> E{"Pilihan aman?"}
  E -- "tidak aman" --> F["Panggung goyang,<br/>penjaga menjelaskan"] --> D
  E -- "aman" --> G["Akibat: tokoh bereaksi,<br/>kerumunan berubah"]
  G --> H{"Syarat tuntas?"}
  H -- belum --> I["Petunjuk: yang masih kurang"] --> D
  H -- sudah --> J["Suara korban"]
  J --> K["Pemulihan pelaku"]
  K --> L["Refleksi, hanya terlihat pemain"]
  L --> M["Hadiah, lalu tautan<br/>Kalau ini terjadi padamu"]
```

### 6.5 Meminta kata kerja gerak baru

```mermaid
sequenceDiagram
  actor P as Penulis
  participant D as Product designer
  participant V as Developer
  participant R as Peninjau tim Fammi
  P->>D: Naskah butuh gerakan "tarik_tas"
  D->>D: Cek: bisa dibuat dari kosakata yang ada?
  alt bisa
    D-->>P: Pakai gabungan geser dan ekspresi
  else belum bisa
    D->>R: Sketsa gerakan (kekerasan tersirat, tanpa pukulan)
    R-->>D: Disetujui atau diubah
    D->>V: Spesifikasi gerakan untuk rig Orang
    V->>V: Tambah ke rig dan ke skema panggung
    V-->>P: Kata kerja tersedia untuk semua naskah
  end
```

Satu kata kerja yang sudah dibuat bisa dipakai semua naskah sesudahnya tanpa kode tambahan.

### 6.6 Aturan visual adegan

- Gradien dan blur boleh di dalam gim (logam, bara, kabut), tidak di luar gim.
- Tokoh anak memakai proporsi yang sama. Pelaku tidak digambar lebih gelap, lebih besar, atau lebih seram dari tokoh lain.
- Bayangan bergaya datar dengan mata kecil yang terlihat kesepian, bukan mengancam.
- Tempat sensitif (toilet) digambarkan dari lorong di depannya, tidak dari dalam bilik.
- Kejadian daring memakai panggung `layar_ponsel` (gelembung chat, stiker), bukan menggambar orang memegang ponsel.

---

## 7. Progresi dan hadiah

### 7.1 Alur nilai

```mermaid
flowchart LR
  M["Misi Sekolah PROTEKSI"] --> K["Keping"] & X["XP"] & S["Kekuatan karakter"]
  P["Misi personal<br/>dari Screening HEART"] --> K & X & S
  L["Lapor Aman<br/>sudah dibaca Guru BK"] --> K & X
  K --> T["Tempa di tempat<br/>berkabut berikutnya"] --> TT["Tempat terang"]
  X --> LV["Level, gelar, wujud"]
  TT --> SP["Sekolah PROTEKSI<br/>menyala"]
  W["80% siswa ikut"] --> SP
  O["80% orang tua ikut"] --> SK["Skin keluarga"]
  SP --> SK
```

### 7.2 Angka sekarang

| Hal | Nilai | Di kode |
|---|---|---|
| Misi Penolong | 6 keping, 80 XP, Berani +3 | `MISI_GIM`, `STAT_MISI` |
| Praktikkan | 5 keping, 60 XP, Peduli +3 | |
| Studi Kasus | 4 keping, 50 XP, Waspada +2 | |
| Jawab dan Renungkan | 4 keping, 45 XP, Tenang +2 | |
| Tonton dan Jawab | 3 keping, 35 XP, Waspada +2 | |
| Misi personal per butir | 2 keping, 20 XP, sekali seminggu | `HADIAH_PRIBADI` |
| Bonus semua misi personal selesai | 5 keping, 50 XP, sekali seminggu | `HADIAH_PRIBADI` |
| Lapor Aman (setelah dibaca Guru BK) | 4 keping, 50 XP, Berani +2 | `HADIAH_LAPOR` |
| XP naik level | 60 + 30 × (level - 1), maks level 20 | `xpNaik`, `LEVEL_MAKS` |
| Gelar | Tunas 1, Perintis 5, Pelindung 10, Mercusuar 15, Legenda Proteksi 20 | `GELAR` |
| Ambang warga | 80% siswa, 80% orang tua | `AMBANG_WARGA` |

### 7.3 Siapa yang boleh mengubah

| Hal | Penulis | Designer | Developer | Pemilik produk |
|---|:-:|:-:|:-:|:-:|
| Teks misi, tips, prolog | ubah | tinjau | | |
| Keping dan XP per jenis | | usul | terapkan | putuskan |
| Ambang 80%, level, gelar | | usul | terapkan | putuskan |
| Jenis misi baru | usul | rancang | bangun | putuskan |

**[Otomatis]** JSON konten tidak punya kolom `keping` atau `xp`. Hadiah dihitung mesin dari `jenis`. Ini mencegah tiap penulis memberi angka sendiri.

### 7.4 Yang tidak diberi hadiah

Mood harian, hasil Screening dan perubahannya, membuka aplikasi, dan isi jawaban Renungkan. Keping untuk mencoba dan menuntaskan, bukan untuk menjawab benar.

---

## 8. Kontrak data

### 8.1 Susunan berkas

```
konten/
  skema/
    amplop.schema.json          kolom yang sama untuk semua butir
    misi_penolong.schema.json
    studi_kasus.schema.json
    praktikkan.schema.json
    tonton_jawab.schema.json
    renungkan.schema.json
    ngobrol_berdua.schema.json
    panggung.schema.json
    dunia.schema.json
  dunia/
    tempat.json  penjaga.json  jurus.json  langkah_ortu.json
    bayangan.json  tokoh.json  tujuan_belajar.json
  bingkai/
    prolog.json  tur.json  lencana.json
  paket/
    2027-M1/                    satu folder per musim
      remaja/*.json
      ortu/*.json
      keluarga/*.json           Ngobrol Berdua
    2027-M2/ ...
  pensiun.json                  id yang pernah dipakai dan tidak boleh dipakai ulang
```

Satu berkas berisi satu butir konten. Nama berkas sama dengan `id`.

### 8.2 Relasi antardata

```mermaid
erDiagram
  BUTIR_KONTEN }o--|| TEMPAT : "terjadi di"
  BUTIR_KONTEN }o--o{ TUJUAN_BELAJAR : "melatih"
  BUTIR_KONTEN }o--o{ ASPEK_HEART : "terkait"
  BUTIR_KONTEN ||--o| PANGGUNG : "punya, bila Misi Penolong"
  PANGGUNG }o--o{ TOKOH : "memakai"
  PANGGUNG }o--o{ JURUS : "menawarkan"
  JURUS }o--|| PENJAGA : "diajarkan"
  TEMPAT }o--|| BAYANGAN : "dihuni"
  TEMPAT }o--|| PENJAGA : "dijaga"
  BUTIR_KONTEN }o--|| MUSIM : "tayang di"
```

### 8.3 Amplop

Kolom yang sama untuk semua jenis.

| Kolom | Tipe | Wajib | Keterangan |
|---|---|:-:|---|
| `id` | string | ya | Huruf kecil dan tanda hubung. Permanen. Awalan menurut jenis: `mp-`, `sk-`, `pr-`, `tj-`, `rn-`, `nb-` |
| `versi` | bilangan | ya | Naik 1 tiap revisi teks yang sudah disetujui |
| `jenis` | enum | ya | `misi_penolong`, `studi_kasus`, `praktikkan`, `tonton_jawab`, `renungkan`, `ngobrol_berdua` |
| `profil` | enum | ya | `remaja`, `ortu`, `keluarga` |
| `jenjang` | string[] | remaja | `SMP`, `SMA` |
| `usia_anak` | string[] | ortu | `TK`, `SD`, `SMP`, `SMA` |
| `tempat` | id | ya | Id dari `dunia/tempat.json`, atau `rumah` untuk misi orang tua |
| `tema` | enum | ya | Lihat Kurikulum 3.2 |
| `tujuan` | string[] | ya | Kode tujuan belajar, misalnya `["R2.3"]` |
| `aspek_heart` | string[] | tidak | `hiperaktivitas`, `emosional`, `agresi`, `relasi`, `tolong` |
| `peran_anak` | enum | ortu | `bercerita`, `penonton`, `korban`, `pelaku`, `umum` (aturan 4.5) |
| `tingkat` | 1, 2, 3 | Misi Penolong | 1 ringan, 2 kakak kelas, digital, atau ancaman, 3 pemulihan |
| `durasi_menit` | bilangan | ya | Perkiraan |
| `catatan_isi` | string | Misi Penolong, Studi Kasus | Satu kalimat, tampil sebelum adegan |
| `tayang` | objek | ya | `{ "musim": "2027-M1", "minggu": 3 }` |
| `status` | enum | ya | `draf`, `ditinjau`, `disetujui`, `pensiun` |
| `penulis` | string | ya | Kode orang di tim Fammi, bukan nama lengkap |
| `peninjau_keilmuan` | string | saat disetujui | Wajib berbeda dari `penulis` |
| `peninjau_bahasa` | string | saat disetujui | Wajib berbeda dari `penulis` |
| `disetujui_pada` | tanggal | saat disetujui | ISO 8601 |
| `rujukan` | string | tidak | Dasar keilmuan singkat |
| `isi` | objek | ya | Bentuknya menurut `jenis` (8.4) |
| `panggung` | objek | Misi Penolong | Naskah adegan (8.5) |

Contoh amplop:

```json
{
  "id": "sk-ortu-anak-diam-pulang",
  "versi": 1,
  "jenis": "studi_kasus",
  "profil": "ortu",
  "usia_anak": ["SD"],
  "tempat": "rumah",
  "tema": "emosi_anak",
  "tujuan": ["O1.2", "O2.1"],
  "aspek_heart": ["emosional"],
  "peran_anak": "bercerita",
  "durasi_menit": 2,
  "catatan_isi": "Anak pulang sekolah dan tidak mau bercerita.",
  "tayang": { "musim": "2027-M1", "minggu": 1 },
  "status": "disetujui",
  "penulis": "kf-02",
  "peninjau_keilmuan": "kf-psi-01",
  "peninjau_bahasa": "kf-05",
  "disetujui_pada": "2027-06-20",
  "rujukan": "Pelatihan emosi oleh orang tua, langkah mendengar",
  "isi": { }
}
```

### 8.4 Isi per jenis

**Studi Kasus**

```json
"isi": {
  "judul": "{anak} pulang lalu diam saja",
  "ket": "Baca kejadiannya, lalu pilih respons {kamu} di rumah.",
  "kasus": "Sepulang sekolah {anak} langsung masuk kamar. Saat makan malam ia bilang tidak lapar, bekalnya masih utuh, dan ia menolak ditanya soal sekolah.",
  "tanya": "Apa yang paling tepat {kamu} lakukan malam ini?",
  "pilihan": [
    { "id": "a", "teks": "Duduk di dekatnya dan bilang {kamu} siap mendengar kapan pun ia mau cerita.", "tepat": true,
      "alasan": "Anak lebih mudah bercerita saat merasa aman. Kehadiran tanpa desakan membuka pintu." },
    { "id": "b", "teks": "Tanya terus sampai ia mau cerita, supaya cepat tahu masalahnya.", "tepat": false,
      "alasan": "Desakan membuat anak merasa diinterogasi, lalu menutup diri." },
    { "id": "c", "teks": "Biarkan saja, nanti juga cerita sendiri.", "tepat": false,
      "alasan": "Anak yang dirundung sering diam karena takut. Ia perlu tahu {kamu} siap mendengar." }
  ],
  "bekal": "\"Ibu di sini. Cerita kapan saja kamu siap.\""
}
```

**Misi Penolong** (bagian `isi`; adegannya di `panggung`, 8.5)

```json
"isi": {
  "judul": "Nia diusir dari meja",
  "ket": "Kamu ada di sana. Pilih cara nolong yang aman.",
  "korban": { "tokoh": "nia" },
  "kejadian": [
    "Jam istirahat. Nia bawa nampan ke meja tengah.",
    "Sasa menaruh tas di kursi kosong. \"Kursi ini udah ada yang punya.\" Dua temannya ketawa.",
    "Beberapa anak ikut ketawa. Putra di sebelahmu kelihatan pengin nolong, tapi ragu."
  ],
  "cek_aman": "Cek dulu: nggak ada yang terluka, Sasa seangkatan, dan Putra ada di dekatmu. Aman buat nolong.",
  "pilihan_langkah": "jurus",
  "aturan": { "wajib": ["temani"], "salah_satu": ["alihkan", "bicara", "panggil"] },
  "syarat": [
    { "label": "Hentikan kejadiannya", "ids": ["alihkan", "bicara", "panggil"] },
    { "label": "Temani Nia", "ids": ["temani"] }
  ],
  "petunjuk": {
    "kurang_wajib": "Jangan lupa temani Nia sesudahnya.",
    "kurang_salah_satu": "Sasa dan yang ketawa masih di sana. Hentikan dulu."
  },
  "contoh": {
    "alihkan": "\"Nia, dicariin Bu Sekar tuh.\"",
    "bicara": "\"Udah, nggak lucu.\" Bareng Putra.",
    "panggil": "Panggil guru piket",
    "bukti": "Simpan buktinya, jangan disebar",
    "temani": "\"Duduk bareng aku, yuk.\""
  },
  "akibat": {
    "alihkan": "Suasana pecah. Sasa kehilangan penonton, Nia bisa pergi.",
    "bicara": "Kamu dan Putra bilang dengan tenang. Yang ketawa berhenti.",
    "panggil": "Guru piket datang dan ngajak Sasa ngobrol. Pelakunya ditangani orang dewasa.",
    "bukti": "Kejadiannya nggak di HP, jadi nggak ada bukti yang perlu disimpan. Jurus ini buat grup obrolan.",
    "temani": "Nia duduk bareng kamu. Ia senyum kecil."
  },
  "tidak_aman": [
    { "id": "tawa", "label": "Ikut ketawa biar aman", "alasan": "Yang lain jadi makin yakin ini wajar. Nia makin sendirian." },
    { "id": "rekam", "label": "Rekam lalu sebar", "alasan": "Nia malu dua kali, dan videonya bisa nyebar ke mana-mana." },
    { "id": "balas", "label": "Permalukan Sasa balik", "alasan": "Kabutnya cuma pindah ke Sasa. Kita nolong Nia, bukan balas dendam." }
  ],
  "suara_korban": "Aku cuma pengin ada yang duduk di sebelahku.",
  "pemulihan": "Ternyata Sasa takut ditinggal gengnya kalau nggak ikut. Minggu depan ia ngajak Nia duduk, walau canggung.",
  "refleksi": "Kalau ini kejadian di sekolahmu, jurus mana yang paling mungkin kamu pakai?",
  "tombol_lanjut": "Hentikan kejadiannya, lalu temani Nia"
}
```

`pilihan_langkah` bernilai `jurus` (remaja) atau `langkah_ortu` (orang tua). Mesin mengambil daftar dan penjaganya dari `dunia/`.

**Praktikkan**

```json
"isi": {
  "judul": "Ajak yang sendirian",
  "ket": "Ajak satu teman yang sering sendirian makan bareng.",
  "contoh_kalimat": "\"Aku duduk sini ya?\"",
  "bukti": { "reaksi": true, "kalimat_min": 8, "pertanyaan": "Gimana rasanya?" }
}
```

**Tonton dan Jawab**

```json
"isi": {
  "judul": "Lima jurus penolong",
  "ket": "Tonton 2 menit, lalu jawab satu pertanyaan.",
  "video": { "youtube_id": "ISI_SETELAH_PRODUKSI", "durasi": "2:14" },
  "brief_video": ["Kenapa penonton sering diam", "Lima jurus dengan contoh", "Cek aman sebelum menolong"],
  "tanya": "Kalau pelakunya kakak kelas, jurus apa yang paling aman?",
  "pilihan": [
    { "id": "a", "teks": "Panggil guru atau pakai Lapor Aman", "tepat": true, "alasan": "Kakak kelas lebih kuat. Orang dewasa yang menangani." },
    { "id": "b", "teks": "Tegur langsung sendirian", "tepat": false, "alasan": "Kamu bisa ikut jadi sasaran." }
  ]
}
```

**Jawab dan Renungkan**

```json
"isi": {
  "judul": "Kapan kamu ngerasa diterima?",
  "tanya": "Tulis satu momen kamu ngerasa diterima teman.",
  "pemantik": ["Waktu diajak duduk bareng", "Waktu ada yang nungguin"],
  "kalimat_min": 8
}
```

**Ngobrol Berdua**

```json
"isi": {
  "judul": "Kursi kosong di kantin",
  "topik": "Pernah lihat teman makan sendirian?",
  "untuk_ortu": ["Di sekolahmu, ada yang sering sendirian?", "Menurutmu kenapa?"],
  "untuk_remaja": ["Ibu waktu sekolah dulu pernah ngerasa sendirian?"],
  "catat": "Satu hal yang kamu dengar dari dia"
}
```

### 8.5 Naskah panggung

```json
"panggung": {
  "jenis": "orang",
  "latar": "kantin",
  "pemeran": [
    { "id": "nia", "tokoh": "nia", "peran": "korban", "slot": "tengah", "awal": "sedih" },
    { "id": "sasa", "tokoh": "sasa", "peran": "pelaku", "slot": "kiri", "jumlah": 2, "awal": "ketawa" },
    { "id": "penyorak", "peran": "penyorak", "slot": "kanan", "awal": "ketawa" },
    { "id": "diam", "peran": "penonton_diam", "slot": "belakang", "awal": "ragu" },
    { "id": "putra", "tokoh": "putra", "peran": "calon_penolong", "slot": "depan_kanan", "awal": "ragu" },
    { "id": "guru", "peran": "dewasa", "label": "Guru piket", "slot": "pojok_kiri", "awal": "biasa" },
    { "id": "kamu", "peran": "pemain", "slot": "depan", "awal": "biasa" }
  ],
  "reaksi": {
    "alihkan": [{ "siapa": "sasa", "ekspresi": "ragu" }, { "siapa": "penyorak", "warna": "pudar" }],
    "bicara": [{ "siapa": "sasa", "ekspresi": "kaget" }, { "siapa": "putra", "ekspresi": "senang", "geser": "depan_kiri" }],
    "panggil": [{ "siapa": "guru", "ekspresi": "kaget" }, { "siapa": "sasa", "ekspresi": "kaget" }],
    "temani": [{ "siapa": "nia", "ekspresi": "senang" }, { "siapa": "kamu", "geser": "samping:nia" }],
    "tidak_aman": [{ "efek": "goyang_panggung" }, { "siapa": "nia", "ekspresi": "sedih" }]
  },
  "kerumunan_sesudah": [
    { "siapa": "penyorak", "ekspresi": "biasa", "warna": "terang" },
    { "siapa": "diam", "ekspresi": "senang", "geser": "kanan" },
    { "siapa": "putra", "ekspresi": "senang" }
  ],
  "sesudah": { "pemeran": ["kamu", "nia", "putra"], "ekspresi": "senang" },
  "efek_tuntas": ["kabut_menipis", "bayangan_mengecil"]
}
```

Aturan panggung:
- **[Otomatis]** `jenis` bernilai `orang` atau `layar_ponsel`.
- **[Otomatis]** Semua `siapa` merujuk `id` pemeran di panggung yang sama.
- **[Otomatis]** Semua ekspresi, slot, dan kata kerja ada di kosakata 6.3.
- **[Otomatis]** Satu slot paling banyak berisi satu pemeran (kecuali `jumlah` di slot kiri, kanan, belakang).
- Panggung `layar_ponsel` memakai `pesan` (pengirim, teks, stiker) sebagai pengganti `pemeran`; skemanya disusun saat kata kerja itu dibangun.

### 8.6 Data dunia

Contoh `dunia/tempat.json` (satu entri):

```json
{
  "id": "kantin",
  "nama": "Kantin",
  "bayangan": "sepi",
  "penjaga": "rangkul",
  "rawan": "Diusir dari meja dan makan sendirian.",
  "cerita": { "korban": "nia", "sebelum": "Aku makan sendirian tiap istirahat.", "sesudah": "Sekarang aku ditunggu teman di bangku." },
  "barang": ["Bangku teman", "Papan \"Ayo gabung\"", "Meja panjang dengan jadwal makan bareng"]
}
```

Contoh `dunia/tokoh.json` (satu entri):

```json
{ "id": "sasa", "nama": "Sasa", "usia": 14, "tempat": ["kantin"], "peran_cerita": "pelaku", "baju": "jingga",
  "alasan": "Takut ditinggal gengnya kalau tidak ikut." }
```

### 8.7 Placeholder

| Placeholder | Remaja | Orang tua | Sumber |
|---|---|---|---|
| `{kamu}` | kamu | Ibu / Bapak | Pilihan onboarding |
| `{sekolah}` | sekolahmu | sekolah {anak} | Profil |
| `{anak}` | (tidak dipakai) | Nama panggilan anak | Data keluarga. Aturan 4.5 |
| `{teman}` | teman sekolahmu | keluarga dan siswa lain | Profil |

**[Otomatis]** Placeholder yang tidak dikenal menggagalkan pemeriksaan.

### 8.8 Batas panjang teks

Angka sementara, diambil dari konten terpanjang yang sudah tampil baik di layar 288 px. Ukur ulang bila tata letak berubah.

| Kolom | Batas karakter |
|---|:-:|
| `judul` | 40 |
| `ket` | 80 |
| Satu panel `kejadian` | 100 |
| `cek_aman` | 120 |
| `tanya` | 90 |
| `pilihan[].teks` | 100 |
| `alasan`, `akibat` | 140 |
| Balon kata, `contoh` | 40 |
| `suara_korban` | 70 |
| `pemulihan` | 160 |
| Tips penjaga | 70 |

### 8.9 Id dan versi

- **[Otomatis]** `id` unik di seluruh bank dan tidak pernah dipakai ulang. Id yang pensiun dicatat di `pensiun.json`.
- Revisi kecil (salah ketik, kalimat lebih jelas) menaikkan `versi` dan wajib ditinjau ulang oleh peninjau bahasa.
- Revisi yang mengubah pilihan tepat, aturan tuntas, atau tujuan belajar wajib ditinjau ulang peninjau keilmuan.
- Jawaban pemain disimpan bersama `id` dan `versi`, jadi sebaran jawaban versi lama tidak tercampur.
- Misi tidak pernah dihapus. Misi yang tidak dipakai lagi berstatus `pensiun`, supaya angka di dasbor Gerakan tetap bisa dibaca.

### 8.10 Cara mesin memuat konten

```mermaid
flowchart LR
  A["konten/paket/*.json"] --> B["Pemeriksa konten<br/>npm run konten:cek"]
  B -- gagal --> X["Daftar kesalahan<br/>ke penulis"]
  B -- lolos --> C["Bundel paket<br/>hanya status disetujui"]
  C --> D["Mesin gim"]
  D --> E["Jadwal: musim dan minggu"]
  E --> F["Layar misi remaja<br/>dan orang tua"]
  F --> G["Jawaban dan selesai<br/>id + versi"]
  G --> H["Dasbor Gerakan<br/>hanya rekap"]
```

Tahap penyimpanan:

| Tahap | Tempat konten | Cara terbit | Kapan |
|---|---|---|---|
| 1 | JSON di repo | Pull request, digabung setelah disetujui | Sekarang, selama prototipe |
| 2 | Templat Excel per jenis, diubah skrip jadi JSON | Skrip impor, lalu pull request | Saat penulis mulai banyak |
| 3 | Tabel `sp_gim_konten` di Supabase dan layar di Admin Fammi | Disetujui di layar persetujuan, terbit tanpa deploy | Versi produksi |

Skema JSON di tahap 1 menjadi kontrak untuk tahap 2 dan 3, jadi tidak ada pekerjaan yang terbuang. Di tahap 3, kolom amplop menjadi kolom tabel, `isi` dan `panggung` disimpan sebagai `jsonb`, dan aplikasi hanya membaca baris `status = 'disetujui'`, sama dengan aturan FIR untuk tindak lanjut.

### 8.11 Peta pindah dari `gimData.js`

| Sekarang | Pindah ke | Catatan |
|---|---|---|
| `MISI_GIM` | `konten/paket/2027-M1/**` | Kolom `keping` dan `xp` dibuang, dihitung dari jenis |
| `SKENARIO` | `isi` + `panggung` Misi Penolong | `AdeganKantin` dan `AdeganRumah` menjadi naskah pertama |
| `TEMPAT`, `PENJAGA`, `JURUS`, `LANGKAH_ORTU`, `BAYANGAN` | `konten/dunia/` | |
| `PROLOG`, `TUR`, `LENCANA` | `konten/bingkai/` | |
| `PROFIL.misi` | Jadwal di `tayang` | Mesin memilih misi minggu berjalan |
| `STAT_MISI`, `HADIAH_*`, `GELAR`, `TINGKAT`, `xpNaik`, `AMBANG_WARGA` | Tetap di kode | Angka keseimbangan, bukan konten |
| `JALUR`, `UJUNG`, `NAMA_FIKSI`, `DAERAH` | Tetap di kode | Tata letak dan data wilayah |

Bukti pindah berhasil: kedua adegan yang ada diputar dari naskah tanpa perubahan visual, dan 77 uji yang ada tetap lolos.

---

## 9. Alur produksi

### 9.1 Peran di tim Fammi

Penulis dan peninjau sama-sama tim Fammi. Supaya tinjauan tetap bermakna, berlaku aturan **dua mata**: orang yang menyetujui sebuah butir tidak boleh orang yang menulisnya.

| Peran | Tugas | Syarat |
|---|---|---|
| Penulis konten | Menulis naskah dari tujuan belajar | Sudah membaca Bab 1, 2, 4, 5 |
| Peninjau keilmuan | Memastikan perilaku yang diajarkan aman dan tepat | Berlatar psikologi. Wajib untuk tema berat (fisik, ancaman, daring, toilet) |
| Peninjau bahasa | Memastikan nada, istilah, panjang teks | Paham Bab 4 |
| Product designer | Naskah panggung, kata kerja gerak, uji tampilan | |
| Developer | Pemeriksa konten, mesin panggung, pemuatan paket | |
| Pemilik produk | Memutuskan jenis baru, angka hadiah, isi kurikulum | |

| Tahap | Penulis | Peninjau keilmuan | Peninjau bahasa | Designer | Developer | Pemilik produk |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Rencana musim | K | K | | K | | **P** |
| Tulis naskah | **P** | K | | K (Misi Penolong) | | |
| Pemeriksaan otomatis | **P** | | | | B | |
| Pratinjau | **P** | | | K | B | |
| Tinjauan keilmuan | | **P** | | | | I |
| Tinjauan bahasa | | | **P** | | | |
| Setujui | | **P** | **P** | | | I |
| Terbitkan paket | | | | | **P** | I |
| Baca data dan revisi | **P** | K | | K | | I |

P = pelaksana, K = dikonsultasikan, B = membantu, I = diberi tahu.

### 9.2 Alur

```mermaid
flowchart TD
  subgraph Penulis
    A["Pilih tujuan belajar<br/>dari Kurikulum"] --> B["Tulis Lembar Naskah"]
    B --> C["Ubah jadi JSON<br/>atau isi templat"]
  end
  subgraph Mesin
    C --> D["Pemeriksa konten"]
    D -- gagal --> B
    D -- lolos --> E["Pratinjau di gim<br/>?konten=draf"]
  end
  subgraph Peninjau["Peninjau tim Fammi"]
    E --> F["Tinjauan keilmuan"]
    F -- "perlu ubah" --> B
    F -- ok --> G["Tinjauan bahasa"]
    G -- "perlu ubah" --> B
    G -- ok --> H["Disetujui"]
  end
  subgraph Developer
    H --> I["Masuk paket musim"]
    I --> J["Terbit sesuai jadwal"]
  end
  J --> K["Data 4 minggu pertama"]
  K -- "perlu revisi" --> B
```

### 9.3 Status

```mermaid
stateDiagram-v2
  [*] --> draf
  draf --> ditinjau : lolos pemeriksa, diajukan
  ditinjau --> draf : perlu ubah
  ditinjau --> disetujui : dua peninjau setuju
  disetujui --> ditinjau : revisi teks, versi naik
  disetujui --> pensiun : tidak dipakai lagi
  pensiun --> [*]
```

Gim hanya memuat butir `disetujui`. Butir `draf` dan `ditinjau` hanya tampil di pratinjau dengan penanda.

### 9.4 Pemeriksa konten

`npm run konten:cek` menjalankan aturan bertanda [Otomatis]. Ringkasannya:

| Kelompok | Yang diperiksa |
|---|---|
| Skema | Kolom wajib, tipe, enum, id dari `dunia/` |
| Id | Unik, tidak ada di `pensiun.json`, awalan sesuai jenis |
| Studi Kasus | Tepat satu pilihan tepat, semua pilihan punya alasan, 3 sampai 4 pilihan |
| Misi Penolong | 3 panel, 2 sampai 3 pilihan tidak aman, semua jurus punya akibat, aturan merujuk id yang ada |
| Panggung | Satu pemain, `siapa` valid, kosakata valid, pelaku bukan bayangan |
| Bahasa | Kata diagnosis, istilah teknis terlarang, istilah lama Screening, emoji, em-dash, tanda seru |
| Keamanan | Nomor telepon dan nomor layanan, tautan luar, nama data contoh dasbor, kata tawaran layanan ("konsultasi dengan kami", "hubungi tim") |
| Nama | Tokoh hanya dari daftar resmi, `{anak}` tidak dipakai di `peran_anak` korban atau pelaku |
| Panjang | Batas 8.8 |
| Nada orang tua | Kata gaul (nggak, udah, Masukin) di profil `ortu` |
| Tinjauan | `peninjau_keilmuan` dan `peninjau_bahasa` terisi dan berbeda dari `penulis` saat `disetujui` |

Aturan bahasa yang sama sudah sebagian ada di uji prototipe (`Kasus.test.js`, `skriningData.test.js`, `gim.test.js`). Pemeriksa konten memakai daftar kata yang sama supaya tidak ada dua daftar yang berbeda.

### 9.5 Selesai berarti

Sebuah butir dianggap selesai bila:

- [ ] Lolos `konten:cek` tanpa peringatan.
- [ ] Sudah dilihat di pratinjau pada lebar 360 px, tidak ada teks terpotong.
- [ ] Menyebut minimal satu tujuan belajar.
- [ ] Disetujui peninjau keilmuan dan peninjau bahasa, keduanya bukan penulis.
- [ ] Untuk Misi Penolong: adegan diputar sampai tuntas dan setiap pilihan tidak aman sudah dicoba.
- [ ] Terjadwal di satu musim dan minggu.

### 9.6 Gemini sebagai pembantu draf

Gemini boleh dipakai untuk:
- membuat variasi kasus dari satu brief;
- mengusulkan pilihan keliru yang masuk akal dan alasannya;
- menyesuaikan Studi Kasus ke jenjang lain.

Aturannya:
- Dipanggil lewat Edge Function, tidak dari browser.
- Hasilnya selalu `status: "draf"` dengan `penulis` diisi kode penulis tim Fammi yang memintanya.
- Hasil Gemini melewati pemeriksa dan dua peninjau seperti tulisan manusia.
- Tidak ada jalur dari Gemini langsung ke pemain.

---

## 10. Kalender dan bank konten

Rinciannya ada di Kurikulum Bab 3. Ringkasnya:

| Hal | Ketentuan |
|---|---|
| Satu tahun ajaran | 4 musim × 9 minggu = 36 minggu |
| Satu musim | 2 tempat, masing-masing 4 minggu, ditambah 1 minggu penutup |
| Slot per minggu | Remaja 4 misi, orang tua 6 misi (termasuk Ngobrol Berdua bila sudah dibangun) |
| Bank minimal sebelum musim dibuka | Seluruh butir musim itu berstatus `disetujui` 2 minggu sebelum minggu pertamanya |
| Rotasi | Butir boleh tayang ulang di tahun berikutnya. Misi Penolong yang sama tidak tayang dua kali dalam satu tahun ajaran |

**Matriks cakupan** dibuat otomatis dari bank konten untuk melihat celah. Contoh potongan:

| Tempat | Remaja Misi Penolong | Remaja Studi Kasus | Ortu Studi Kasus | Ortu Praktikkan | Ngobrol Berdua |
|---|:-:|:-:|:-:|:-:|:-:|
| Gerbang | 2/2 | 2/2 | 2/2 | 4/4 | 1/2 |
| Lapangan | 1/2 | 2/2 | 1/2 | 2/4 | 0/2 |
| Kantin | 1/2 | 1/2 | 2/2 | 1/4 | 0/2 |

Angka = butir `disetujui` / target. Sel yang belum penuh menjadi daftar kerja penulis.

---

## 11. Ukur dan perbaiki

### 11.1 Yang diukur

| Ukuran | Sumber | Tanda perlu ditinjau | Tindakan |
|---|---|---|---|
| Tingkat selesai per misi | Pemantauan Misi Sekolah PROTEKSI di dasbor Gerakan | Di bawah separuh rata-rata misi sejenis | Sederhanakan, perpendek, atau ganti contoh |
| Sebaran jawaban Studi Kasus | Rekap jawaban per pilihan | Satu pilihan keliru dipilih lebih dari 40% | Pertajam alasannya, dan jadikan topik misi minggu berikutnya |
| Pilihan tidak aman di Misi Penolong | Rekap pilihan | Satu pilihan tidak aman dipilih lebih dari 30% | Tambah Studi Kasus atau video tentang hal itu |
| Misi yang dilewati | Tombol Lewati | Lebih dari 20% melewati | Tinjau ulang intensitas adegan |
| "Bermanfaat?" satu ketukan | Akhir misi | Kurang dari separuh menjawab ya | Diskusikan di rapat konten |
| Lapor Aman sesudah musim tertentu | Data Kasus (jumlah saja) | Naik atau turun tajam | Dibaca bersama Guru BK, bukan disimpulkan sendiri |

Angka ambang di tabel ini titik awal diskusi tim Fammi, bukan keputusan.

### 11.2 Lingkaran perbaikan

```mermaid
flowchart LR
  A["Misi tayang"] --> B["Data 4 minggu"]
  B --> C["Rapat konten bulanan"]
  C --> D{"Masalahnya di mana?"}
  D -- "teks sulit" --> E["Revisi teks, versi naik"]
  D -- "miskonsepsi umum" --> F["Butir baru untuk<br/>minggu berikutnya"]
  D -- "adegan terlalu berat" --> G["Turunkan tingkat<br/>atau ganti panggung"]
  E & F & G --> A
```

### 11.3 Batas privasi

- Semua ukuran hanya rekap tanpa identitas. Tidak ada laporan per anak tentang misi gim.
- Jawaban Renungkan dan catatan Ngobrol Berdua tidak pernah diukur.
- Level, karakter, keping, dan mood tidak pernah tampil di dasbor sekolah.
- Rekap per kelas hanya tampil bila pengisinya cukup banyak supaya tidak bisa ditebak (ambangnya diputuskan tim Fammi).

---

## 12. Lampiran

### A. Daftar periksa per peran

**Penulis, sebelum mengajukan**
- [ ] Tujuan belajar dipilih dari Kurikulum dan ditulis di `tujuan`.
- [ ] Tempat, tokoh, jurus, dan langkah memakai id dari dunia.
- [ ] Nada sesuai profil (4.1). Tidak ada kata gaul di misi orang tua.
- [ ] Tidak ada kata diagnosis, istilah teknis, nomor, atau tawaran layanan.
- [ ] Pelaku punya alasan dan jalan pemulihan.
- [ ] Pilihan keliru masuk akal dan alasannya tidak menyalahkan.
- [ ] `{anak}` hanya di misi `peran_anak` bercerita, penonton, atau umum.
- [ ] Lolos `konten:cek`.

**Peninjau keilmuan**
- [ ] Perilaku yang diajarkan aman untuk pemain. Tidak ada dorongan menghadapi pelaku yang lebih kuat sendirian.
- [ ] Cek aman benar: bila ada bahaya, Panggil wajib.
- [ ] Respons yang ditandai tepat memang tepat untuk usia dan situasinya.
- [ ] Tidak ada label pada anak, termasuk pada pelaku.
- [ ] Topik tidak menyentuh garis merah (kekerasan seksual, kekerasan oleh orang dewasa, menyakiti diri).
- [ ] Renungkan tidak menggali pengalaman korban secara rinci.
- [ ] Untuk orang tua: langkah sesuai jalur sekolah (Lapor Aman, wali kelas), tidak menyarankan menghubungi orang tua pelaku secara langsung.

**Peninjau bahasa**
- [ ] Kalimat pendek, satu gagasan per kalimat.
- [ ] Tombol diawali kata kerja.
- [ ] Istilah konsisten dengan glosarium.
- [ ] Tidak ada hiperbola, pujian berlebihan, atau tanda seru.
- [ ] Teks tidak terpotong di pratinjau 360 px.

**Product designer (Misi Penolong)**
- [ ] Semua slot terisi wajar, tidak ada tokoh bertumpuk.
- [ ] Setiap jurus punya reaksi panggung yang terlihat.
- [ ] Pelaku tidak tampak lebih seram dari tokoh lain.
- [ ] Kata kerja baru sudah diajukan lewat 6.5.

**Developer**
- [ ] Paket hanya berisi butir `disetujui`.
- [ ] Tidak ada id yang bertabrakan dengan `pensiun.json`.
- [ ] Uji prototipe tetap lolos.

### B. Lembar Naskah (untuk penulis, sebelum JSON)

Penulis boleh menulis di lembar ini, lalu developer atau skrip mengubahnya menjadi JSON.

**Lembar Studi Kasus**

| Kolom | Isi |
|---|---|
| Profil | remaja / ortu |
| Jenjang atau usia anak | |
| Tempat | |
| Tujuan belajar | |
| Peran anak (ortu) | bercerita / penonton / korban / pelaku / umum |
| Judul (maks 40) | |
| Kasus (2 sampai 3 kalimat) | |
| Pertanyaan | |
| Pilihan A + tepat? + alasan | |
| Pilihan B + tepat? + alasan | |
| Pilihan C + tepat? + alasan | |
| Pilihan D (opsional) | |
| Bekal kalimat (opsional) | |

**Lembar Misi Penolong**

| Kolom | Isi |
|---|---|
| Profil, tempat, tingkat | |
| Tujuan belajar | |
| Catatan isi | |
| Korban, pelaku, calon penolong, orang dewasa | |
| Panel 1, 2, 3 | |
| Cek aman | |
| Jurus wajib / salah satu | |
| Akibat tiap jurus (lima) | |
| Contoh kalimat tiap jurus | |
| Pilihan tidak aman (2 sampai 3) + alasan | |
| Suara korban | |
| Pemulihan pelaku | |
| Refleksi | |
| Posisi dan ekspresi awal tiap tokoh | |
| Reaksi tiap jurus (siapa berubah jadi apa) | |

### C. Glosarium

| Istilah | Arti di gim | Di data |
|---|---|---|
| Keping | Satuan kebaikan dari misi, ditempa jadi perisai | `keping` |
| Perisai | Pelindung tempat, empat tingkat: Standar, Berbingkai, Berlambang, Bercahaya | `TINGKAT` |
| Tempat terang | Tempat yang sudah berperisai | |
| Sekolah PROTEKSI | Ujung peta. Menyala bila semua tempat terang dan 80% siswa ikut | `UJUNG` |
| Skin keluarga | Tampilan Sekolah PROTEKSI bila 80% orang tua juga ikut | |
| Bayangan | Wujud rasa takut di satu tempat | `bayangan` |
| Penjaga | Karakter pemain dan penjaga tempat | `penjaga` |
| Jurus | Cara menolong untuk remaja | `jurus` |
| Langkah | Cara merespons untuk orang tua | `langkah_ortu` |
| Misi Sekolah PROTEKSI | Misi dunia gim, sama untuk semua pemain satu profil | |
| Misi personal | Tindak lanjut hasil Screening HEART, berbeda per anak | |
| Warga | Siswa dan orang tua berakun di sekolah itu | `WARGA` |
| Tempa | Mini-gim memasang keping ke perisai | |
| Musim | 9 minggu kurikulum dengan dua tempat | `tayang.musim` |
| Tujuan belajar | Kode perilaku yang dilatih, dari Kurikulum | `tujuan` |

### D. Catatan keputusan

| Tanggal | Keputusan | Alasan | Sumber |
|---|---|---|---|
| 2026-12-02 | Peta = tempat rawan di satu sekolah, bukan peta kota | Lebih dekat dengan pengalaman siswa | Pemilik produk, revisi 2 |
| 2026-12-02 | Pelaku tidak pernah jadi bayangan | Yang seram hanya rasa takut | Pemilik produk |
| 2026-12-02 | Tanpa papan peringkat antaranak | Tidak menciptakan lomba | Pemilik produk |
| 2026-12-02 | Remaja dan orang tua satu keluarga di satu peta | Sekolah dan rumah memakai bahasa yang sama | Pemilik produk, revisi 4 |
| 2026-12-02 | Misi orang tua seluruhnya tentang pengasuhan | Peran orang tua ada di rumah | Pemilik produk, revisi 5 |
| 2026-12-02 | Misi personal remaja dan orang tua dihitung sama | Adil untuk kedua profil | Pemilik produk, revisi 5 |
| 2026-12-02 | Gradien dan blur boleh di dalam gim | Visual realistis | Pemilik produk |
| 2026-12-04 | Penulis dan peninjau konten gim adalah tim Fammi | Mutu dan nada dijaga satu tim | Pemilik produk |
| 2026-12-04 | Konten dipisah dari kode, hadiah tidak ditulis penulis | Bank konten bisa tumbuh tanpa merusak ekonomi gim | Usulan pedoman ini |

### E. Keputusan terbuka

1. Kapan pindah dari tahap 1 (JSON di repo) ke tahap 2 (templat Excel) dan tahap 3 (CMS)?
2. Ngobrol Berdua: kapan mesinnya dibangun, dan berapa hadiahnya?
3. Ambang ukuran di 11.1 dan ambang jumlah pengisi untuk rekap per kelas.
4. Apakah sekolah boleh mengusulkan topik (bukan menulis misi) lewat Guru BK?
5. Alat animasi jangka panjang: tetap SVG dan `motion`, atau pindah ke Rive saat ada animator khusus.
6. Bahasa daerah: perlu versi bahasa lain atau tidak.
