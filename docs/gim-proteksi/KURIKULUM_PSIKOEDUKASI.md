# Kurikulum Psikoedukasi Gim Sekolah PROTEKSI

| | |
|---|---|
| Versi | 0.1 (draf, belum ditinjau tim keilmuan Fammi) |
| Tanggal | 4 Desember 2026 |
| Pemilik | Tim Fammi |
| Untuk | Penulis konten, peninjau keilmuan dan bahasa, product designer |
| Dokumen pasangan | [PEDOMAN_DUNIA_DAN_KONTEN.md](PEDOMAN_DUNIA_DAN_KONTEN.md): dunia gim, format JSON, alur produksi |

Dokumen ini menjawab tiga pertanyaan: **apa yang diajarkan**, **dalam urutan apa**, dan **seperti apa isinya**. Semua naskah di sini berstatus draf. Setiap butir baru boleh tayang sesudah melewati pemeriksa konten dan dua peninjau tim Fammi (Pedoman Bab 9).

---

## Daftar isi

0. [Ringkasan satu halaman](#0-ringkasan-satu-halaman)
1. [Tujuan belajar](#1-tujuan-belajar)
2. [Landasan keilmuan](#2-landasan-keilmuan)
3. [Struktur kurikulum](#3-struktur-kurikulum)
4. [Isi per unit](#4-isi-per-unit)
5. [Gaya copy](#5-gaya-copy)
6. [Minggu penutup musim](#6-minggu-penutup-musim)
7. [Ruang aman dan garis merah](#7-ruang-aman-dan-garis-merah)
8. [Rencana produksi](#8-rencana-produksi)
9. [Yang perlu diputuskan tim Fammi](#9-yang-perlu-diputuskan-tim-fammi)

---

## 0. Ringkasan satu halaman

```mermaid
mindmap
  root((Kurikulum Sekolah PROTEKSI))
    Musim 1 Kenali
      Gerbang
      Lapangan
      Bercanda atau perundungan
    Musim 2 Tolong
      Kantin
      Lorong
      Lima Jurus Penolong
    Musim 3 Suarakan
      Toilet
      Tangga belakang
      Lapor bukan ngadu
    Musim 4 Jaga
      Ruang kelas
      Grup kelas
      Tenang dan jejak digital
    Remaja
      Cek aman dulu
      Alihkan Bicara Panggil Simpan bukti Temani
    Orang tua
      Dengar Hargai Bantu pilih Kabari Tanya lagi
      Bekal kalimat untuk anak
    Keluarga
      Ngobrol Berdua tiap minggu
```

| Angka | Nilai |
|---|---|
| Lama | 1 tahun ajaran, 36 minggu |
| Musim | 4, masing-masing 9 minggu |
| Unit | 8, satu per tempat di peta, masing-masing 4 minggu |
| Minggu penutup | 4, satu di akhir tiap musim |
| Slot per minggu | Remaja 4 misi, orang tua 6 misi (termasuk Ngobrol Berdua) |
| Bank konten satu tahun | 320 butir unit + isi 4 minggu penutup |
| Konten unggulan yang ditulis lengkap di dokumen ini | 8 Misi Penolong remaja (1 di antaranya sudah ada di prototipe), 1 Misi Penolong orang tua, 7 Studi Kasus orang tua, 1 Ngobrol Berdua |

**Satu kalimat per musim:**

| Musim | Remaja belajar | Orang tua belajar |
|---|---|---|
| 1 Kenali | Membedakan bercanda dari perundungan, dan berhenti ikut menyoraki | Melihat tanda kecil dan bertanya tanpa menginterogasi |
| 2 Tolong | Cek aman, lalu menolong dengan Lima Jurus | Mendengar sampai selesai dan membantu anak memilih langkah |
| 3 Suarakan | Memanggil orang dewasa dan melapor, juga saat diancam | Merespons saat anak jadi korban atau pelaku, bersama sekolah |
| 4 Jaga | Tetap tenang, simpan bukti tanpa menyebar, memberi kesempatan berubah | Mendampingi tekanan ujian dan menyepakati aturan gawai keluarga |

---

## 1. Tujuan belajar

Setiap butir konten menyebut minimal satu kode tujuan di kolom `tujuan` (Pedoman 8.3). Kode **R** untuk remaja, **O** untuk orang tua, angka pertama nomor musim.

### 1.1 Remaja

| Kode | Tujuan belajar | Tanda di gim bahwa tujuannya tercapai |
|---|---|---|
| R1.1 | Membedakan bercanda, konflik, dan perundungan | Memilih jawaban tepat di Studi Kasus "bercanda atau bukan" |
| R1.2 | Mengenali tempat dan saat rawan di sekolah sendiri | Menyebut satu tempat rawan di Renungkan |
| R1.3 | Menamai perasaan sendiri dan perasaan korban | Mengisi Renungkan perasaan |
| R1.4 | Berhenti ikut menyoraki atau memanggil julukan | Tidak memilih pilihan tidak aman "ikut ketawa" |
| R2.1 | Cek aman sebelum menolong | Menuntaskan Misi Penolong tanpa memilih pilihan berbahaya |
| R2.2 | Memakai Alihkan dan Temani | Memakai keduanya di Misi Penolong |
| R2.3 | Memakai Bicara dengan tenang dan tidak sendirian | Memilih Bicara saat ada calon penolong |
| R2.4 | Mengajak calon penolong lain | Menyelesaikan Praktikkan bersama teman |
| R3.1 | Memanggil orang dewasa saat ada bahaya atau pelaku lebih kuat | Memilih Panggil saat cek aman menunjukkan bahaya |
| R3.2 | Membedakan melapor dari mengadu | Memilih jawaban tepat di Studi Kasus |
| R3.3 | Memakai Lapor Aman untuk diri sendiri atau teman, termasuk tanpa nama | Menuntaskan misi Lapor Aman latihan |
| R3.4 | Tidak menyimpan rahasia yang membuat teman terus disakiti | Tidak memilih "janji nggak bilang siapa-siapa" |
| R4.1 | Menenangkan diri saat cemas atau ditertawakan | Mencoba latihan napas di Praktikkan |
| R4.2 | Tidak menertawakan kesalahan teman dan menyokong teman yang cemas | Memakai Temani di Misi Penolong kelas |
| R4.3 | Menyimpan bukti tanpa meneruskan, keluar dari obrolan yang mengejek | Memakai Simpan bukti di Misi Penolong grup |
| R4.4 | Berpikir sebelum mengirim, memahami jejak digital | Memilih jawaban tepat di Studi Kasus daring |
| R4.5 | Memberi kesempatan berubah tanpa memaksa korban berbaikan | Memahami pemulihan di minggu penutup |

### 1.2 Orang tua

| Kode | Tujuan belajar | Tanda di gim bahwa tujuannya tercapai |
|---|---|---|
| O1.1 | Mengenali tanda anak yang sedang tidak baik-baik saja | Memilih respons tepat di Studi Kasus tanda |
| O1.2 | Membangun kebiasaan bertanya sehari-hari tanpa menginterogasi | Menuntaskan Praktikkan "tiga pertanyaan kecil" |
| O1.3 | Tidak melabeli anak (nakal, cengeng, lebay) | Memilih respons tepat di Studi Kasus label |
| O1.4 | Mengenal jalur sekolah: wali kelas, Guru BK, Lapor Aman | Menuntaskan Praktikkan kenalan dengan wali kelas |
| O2.1 | Mendengar sampai selesai dan menghargai cerita anak | Menuntaskan Misi Penolong rumah |
| O2.2 | Membantu anak memilih langkah, tidak mengambil alih | Memilih Bantu pilih langkah di Misi Penolong rumah |
| O2.3 | Membekali anak kalimat menolak dan menolong | Menuntaskan Praktikkan main peran |
| O2.4 | Merespons anak yang melihat tapi diam, tanpa menyalahkan | Tidak memilih "kenapa kamu diam aja?" |
| O3.1 | Merespons saat anak jadi korban: percaya, tidak menyalahkan, melapor bersama anak | Memilih respons tepat di Studi Kasus korban |
| O3.2 | Bekerja sama dengan sekolah, tidak langsung menghubungi orang tua pelaku | Tidak memilih pilihan "telepon orang tua pelaku" |
| O3.3 | Merespons saat anak menjadi pelaku: tenang, mencari tahu, pemulihan bersama sekolah | Memilih respons tepat di Studi Kasus pelaku |
| O3.4 | Mengenali tanda pemalakan | Memilih respons tepat di Studi Kasus tanda |
| O4.1 | Mendampingi tekanan ujian tanpa menambah tekanan | Memilih respons tepat di Studi Kasus nilai |
| O4.2 | Menyepakati aturan gawai bersama anak | Menuntaskan Praktikkan kesepakatan gawai |
| O4.3 | Tidak meneruskan foto atau kabar anak lain di grup orang tua | Memilih respons tepat di Studi Kasus grup orang tua |
| O4.4 | Menjaga kebiasaan bercerita selama libur | Menuntaskan Ngobrol Berdua penutup |

---

## 2. Landasan keilmuan

Bab ini menjelaskan kenapa kurikulum disusun seperti ini. Rujukan di 2.9 perlu diperiksa tim keilmuan Fammi sebelum dikutip di materi resmi.

### 2.1 Apa itu perundungan

Perundungan punya tiga ciri sekaligus:
1. **Sengaja** menyakiti atau mempermalukan.
2. **Berulang**, atau berpotensi berulang.
3. Ada **ketimpangan kekuatan**: umur, jumlah, ukuran tubuh, posisi sosial, atau kendali atas informasi (foto, rahasia).

| | Bercanda | Konflik | Perundungan |
|---|---|---|---|
| Siapa yang tertawa | Semua pihak | Tidak ada | Hanya satu pihak |
| Kekuatan | Setara | Setara | Timpang |
| Saat ada yang keberatan | Berhenti | Dibicarakan atau berlanjut | Makin menjadi |
| Berulang | Tidak ke orang yang sama | Kadang | Ya, ke orang yang sama |
| Yang dibutuhkan | Tidak ada | Menyelesaikan baik-baik | Pertolongan penonton dan orang dewasa |

```mermaid
flowchart TD
  A["Ada yang ditertawakan<br/>atau disakiti"] --> B{"Semua pihak ikut tertawa<br/>dan kekuatannya setara?"}
  B -- ya --> C{"Berhenti saat ada<br/>yang keberatan?"}
  C -- ya --> D["Bercanda"]
  C -- tidak --> E
  B -- tidak --> E{"Sengaja atau<br/>diulang-ulang?"}
  E -- tidak --> H["Konflik: tetap perlu<br/>diselesaikan baik-baik"]
  E -- ya --> F{"Ada yang lebih kuat:<br/>umur, jumlah, posisi?"}
  F -- tidak --> H
  F -- ya --> G["Perundungan:<br/>tolong dan panggil orang dewasa"]
```

Bagan ini menjadi isi Tonton dan Jawab pertama (Unit 1, minggu 1) dan dasar beberapa Studi Kasus.

### 2.2 Enam peran dalam satu kejadian

Riset peran partisipan menunjukkan bahwa perundungan hampir selalu melibatkan lebih dari dua orang. Gim memakai peran ini untuk menyusun kerumunan di panggung.

| Peran | Yang ia lakukan | Di panggung gim | Yang dilatih |
|---|---|---|---|
| Pelaku | Memulai | `pelaku` | Tidak diperankan pemain. Selalu punya alasan dan jalan pemulihan |
| Pengikut | Ikut membantu pelaku | `pengikut` | Mundur saat ada yang menolong |
| Penyorak | Tertawa, bersorak, memberi stiker | `penyorak` | R1.4: berhenti ikut menyoraki |
| Penonton diam | Melihat lalu pergi | `penonton_diam` | R2.4: ikut mendekat ke korban |
| Pembela | Menolong korban | `pemain`, `calon_penolong` | Lima Jurus Penolong |
| Korban | Disakiti | `korban` | Tidak diperankan pemain. Suaranya selalu didengar di akhir |

Pesan utama untuk remaja: **kebanyakan orang di sekitar kejadian bukan pelaku dan bukan korban, melainkan penonton.** Di posisi itulah pilihan paling mudah dilatih, dan satu penonton yang bergerak bisa mengubah kerumunan.

### 2.3 Lima tahap penonton bertindak

Model lima tahap intervensi penonton menjelaskan kenapa orang yang melihat sering tidak menolong: mereka harus melewati lima tahap, dan bisa tersangkut di tiap tahap. **Bayangan di gim adalah wujud hambatan di tiap tahap**, dan setiap musim kurikulum membuka satu atau dua tahap.

```mermaid
flowchart LR
  subgraph M1["Musim 1 Kenali"]
    T1["1 Menyadari<br/>ada kejadian"] --> T2["2 Menafsirkan<br/>ini bukan bercanda"]
  end
  subgraph M2["Musim 2 Tolong"]
    T3["3 Merasa<br/>ikut bertanggung jawab"] --> T4["4 Tahu<br/>cara menolong"]
  end
  subgraph M3["Musim 3 dan 4: Suarakan, Jaga"]
    T5["5 Bertindak<br/>di situasi sulit"]
  end
  T2 --> T3
  T4 --> T5
  H1(["Si Asing, Si Gelap:<br/>nggak lihat, tempat sepi"]) -.-> T1
  H2(["Si Cap:<br/>dikira pantas, dikira bercanda"]) -.-> T2
  H3(["Si Diam, Si Sepi:<br/>takut jadi sasaran, bukan urusanku"]) -.-> T3
  H4(["Si Bingung:<br/>nggak tahu caranya"]) -.-> T4
  H5(["Si Bungkam, Si Rahasia, Si Gelisah:<br/>takut dianggap ngadu, panik"]) -.-> T5
```

| Tahap | Hambatan yang sering muncul | Bayangan | Isi kurikulum |
|---|---|---|---|
| 1 Menyadari | Kejadian di tempat sepi atau di HP, tidak terlihat | Si Asing, Si Gelap | Peta tempat rawan, tanda-tanda |
| 2 Menafsirkan | "Cuma bercanda", "dia memang nakal" | Si Cap | Tiga ciri perundungan, label |
| 3 Bertanggung jawab | "Banyak yang lihat, pasti ada yang nolong", takut jadi sasaran | Si Diam, Si Sepi | Satu orang mengubah kerumunan |
| 4 Tahu caranya | Tidak tahu harus berbuat apa | Si Bingung | Cek aman dan Lima Jurus |
| 5 Bertindak | Takut dianggap mengadu, diancam, panik | Si Bungkam, Si Rahasia, Si Gelisah | Lapor Aman, menenangkan diri, simpan bukti |

### 2.4 Lima Jurus Penolong

Lima Jurus Penolong disusun dari lima cara penonton menolong yang dipakai luas di pelatihan intervensi penonton, ditambah langkah cek aman di depannya.

| Jurus gim | Cara menolong (padanan) | Penjaga | Kapan dipakai | Kapan tidak |
|---|---|---|---|---|
| Cek aman | Menilai situasi lebih dulu | Teduh | Selalu, sebelum jurus lain | |
| Alihkan | Distract: memecah suasana | Lincah | Pelaku seangkatan, suasana bisa dipecah | Saat ada yang terkunci atau terluka |
| Panggil | Delegate: meminta bantuan orang dewasa | Gema | Ada bahaya, pelaku lebih kuat, kamu sendirian, kejadian berulang | Tidak ada larangan, selalu boleh |
| Simpan bukti | Document: mencatat dan menyimpan bukti | Siaga | Kejadian di HP, pemalakan berulang | Jangan merekam korban yang sedang dipermalukan |
| Temani | Delay: mendatangi korban sesudahnya | Rangkul | Hampir selalu, sebagai penutup | |
| Bicara | Direct: menegur langsung | Sigap | Aman, pelaku seangkatan, tidak sendirian | Pelaku lebih tua, lebih kuat, atau ramai |

```mermaid
flowchart TD
  A["Kamu melihat kejadian"] --> W{"Di HP atau di grup?"}
  W -- ya --> SB["Simpan bukti,<br/>jangan teruskan"] --> LA["Lapor Aman"] --> T
  W -- tidak --> B{"Ada yang terluka,<br/>terkunci, atau terancam?"}
  B -- ya --> P["Panggil orang dewasa sekarang"]
  B -- tidak --> C{"Pelaku lebih tua,<br/>lebih kuat, atau ramai?"}
  C -- ya --> P
  C -- tidak --> D{"Ada teman<br/>yang mau ikut?"}
  D -- tidak --> E["Alihkan, atau Panggil"]
  D -- ya --> F["Alihkan, atau Bicara bareng"]
  P & E & F --> T["Temani korban sesudahnya"]
```

### 2.5 Lima Langkah Orang Tua

Lima Langkah Orang Tua mengikuti pelatihan emosi oleh orang tua (emotion coaching), ditambah dua langkah yang menyambungkan rumah dengan sekolah.

| Langkah gim | Dasar | Yang dilakukan orang tua | Yang sering keliru |
|---|---|---|---|
| Dengar sampai selesai | Menyadari emosi anak, mendengar dengan empati | Diam, mengangguk, bertanya "terus?" | Memotong dengan nasihat |
| Hargai ceritanya | Melihat cerita anak sebagai kesempatan untuk dekat | "Makasih udah cerita." | "Kenapa baru bilang sekarang?" |
| Bantu pilih langkah | Menamai perasaan dan memecahkan masalah bersama | Menawarkan dua atau tiga pilihan, anak memilih | Mengambil alih: "Biar Ibu yang urus." |
| Kabari wali kelas | Keselarasan rumah dan sekolah | Lapor Aman, atau pesan ke wali kelas | Menelepon orang tua pelaku |
| Tanya lagi besok | Tindak lanjut | "Besok cerita lagi ya." | Menganggap satu percakapan cukup |

```mermaid
flowchart LR
  S["Anak mulai bercerita"] --> D["Dengar<br/>sampai selesai"] --> H["Hargai<br/>ceritanya"] --> B["Bantu<br/>pilih langkah"]
  B --> K{"Ada kejadian yang<br/>sekolah perlu tahu?"}
  K -- ya --> W["Kabari<br/>wali kelas"] --> T["Tanya<br/>lagi besok"]
  K -- tidak --> T
  T -. "besoknya" .-> S
```

### 2.6 Empat kekuatan karakter dan kompetensi sosial-emosional

| Kekuatan di gim | Kompetensi sosial-emosional | Tumbuh dari |
|---|---|---|
| Tenang | Mengelola diri | Jawab dan Renungkan, misi personal Emosional dan Agresi |
| Waspada | Kesadaran sosial dan kesadaran diri | Studi Kasus, Tonton dan Jawab |
| Peduli | Keterampilan berelasi | Praktikkan, misi personal Relasi dan Tolong Menolong |
| Berani | Mengambil keputusan yang bertanggung jawab | Misi Penolong, Lapor Aman |

### 2.7 Kaitan dengan Screening HEART

Misi personal datang dari rekomendasi hasil Screening HEART dan tidak diatur kurikulum ini. Kurikulum hanya menunjukkan unit mana yang paling dekat dengan tiap aspek, supaya penulis bisa menyambungkan contoh.

| Aspek HEART | Unit paling dekat | Bayangan | Kekuatan |
|---|---|---|---|
| Hiperaktivitas | Lapangan | Si Cap | Waspada |
| Emosional | Ruang kelas | Si Gelisah | Tenang |
| Agresi | Lorong, Tangga belakang | Si Diam, Si Bungkam | Tenang |
| Relasi Pertemanan | Kantin, Gerbang | Si Sepi, Si Asing | Peduli |
| Tolong Menolong | Semua unit (Lima Jurus) | | Peduli |

Bahasa hasil selalu "terindikasi", tidak pernah diagnosis (Pedoman 4.3).

### 2.8 Kaitan dengan aturan pencegahan kekerasan di sekolah

Aturan pencegahan dan penanganan kekerasan di satuan pendidikan menyebut beberapa bentuk kekerasan. Tabel ini menunjukkan mana yang masuk gim dan mana yang sengaja tidak.

| Bentuk kekerasan | Di gim | Di mana |
|---|---|---|
| Kekerasan fisik | Hanya tersirat (didorong, dihadang, dikunci) | Lorong, toilet |
| Kekerasan psikis | Ya | Lapangan, kelas, tangga (ancaman) |
| Perundungan | Ya, inti kurikulum | Semua unit |
| Kekerasan seksual | **Tidak** | Hanya lewat Lapor Aman dan Guru BK (bab 7) |
| Diskriminasi dan intoleransi | Belum. Usulan musim lanjutan, perlu keputusan tim Fammi | |
| Kebijakan yang mengandung kekerasan | Ya, lewat perpeloncoan MPLS | Gerbang |

### 2.9 Rujukan

Perlu diperiksa dan dilengkapi tim keilmuan Fammi sebelum dikutip di materi resmi.

- Dan Olweus, karya tentang perundungan di sekolah dan program pencegahan berbasis sekolah: definisi tiga ciri.
- Christina Salmivalli dan rekan (1996), peran partisipan dalam perundungan; program KiVa (Finlandia) yang berbasis penonton.
- Bibb Latané dan John Darley (1970), model lima tahap intervensi penonton.
- Lima cara penonton menolong (Distract, Delegate, Document, Delay, Direct) dari pelatihan intervensi penonton organisasi Right To Be.
- John Gottman, pelatihan emosi oleh orang tua (emotion coaching).
- CASEL, lima kompetensi sosial-emosional.
- Urie Bronfenbrenner, teori sistem ekologi: keselarasan rumah dan sekolah.
- Praktik restoratif di sekolah: pemulihan tanpa mempermalukan.
- Permendikbudristek Nomor 46 Tahun 2023 tentang Pencegahan dan Penanganan Kekerasan di Lingkungan Satuan Pendidikan.
- Permendikbud Nomor 18 Tahun 2016 tentang Pengenalan Lingkungan Sekolah bagi Siswa Baru (larangan perpeloncoan).
- Kerangka Tindak Lanjut Keilmuan FIR (`docs/Kerangka_Tindak_Lanjut_Keilmuan_FIR.md`): bukan diagnosis, berbasis kekuatan, keselarasan rumah dan sekolah.

---

## 3. Struktur kurikulum

### 3.1 Satu tahun ajaran

```mermaid
timeline
  title Satu tahun ajaran Sekolah PROTEKSI
  section Semester 1
    Juli sampai September : Musim 1 Kenali : Unit 1 Gerbang : Unit 2 Lapangan : Minggu 9 penutup
    Oktober sampai Desember : Musim 2 Tolong : Unit 3 Kantin : Unit 4 Lorong : Minggu 18 penutup
  section Semester 2
    Januari sampai Maret : Musim 3 Suarakan : Unit 5 Toilet : Unit 6 Tangga belakang : Minggu 27 penutup
    April sampai Juni : Musim 4 Jaga : Unit 7 Ruang kelas : Unit 8 Grup kelas : Minggu 36 penutup
```

| Musim | Bulan | Minggu | Unit | Tahap penonton | Peristiwa sekolah yang diikuti |
|---|---|---|---|---|---|
| 1 Kenali | Jul sampai Sep | 1 sampai 9 | Gerbang (1 sampai 4), Lapangan (5 sampai 8) | 1 dan 2 | MPLS, siswa baru, olahraga dan lomba 17-an |
| 2 Tolong | Okt sampai Des | 10 sampai 18 | Kantin (10 sampai 13), Lorong (14 sampai 17) | 3 dan 4 | Kelompok pertemanan mulai terbentuk, ujian tengah semester |
| 3 Suarakan | Jan sampai Mar | 19 sampai 27 | Toilet (19 sampai 22), Tangga belakang (23 sampai 26) | 5 | Semester baru, kegiatan sore |
| 4 Jaga | Apr sampai Jun | 28 sampai 36 | Ruang kelas (28 sampai 31), Grup kelas (32 sampai 35) | 5 | Ujian akhir, libur panjang, persiapan menyambut siswa baru |

Urutan unit sama dengan urutan tempat di peta gim (`PROFIL.tempat`). Keping dari misi tetap ditempa di tempat berkabut berikutnya di jalur, jadi sekolah yang terlambat mulai tidak tertinggal cerita.

### 3.2 Tema

Kolom `tema` di amplop JSON memakai daftar ini.

| Id tema | Arti | Unit utama |
|---|---|---|
| `perpeloncoan` | Senior mengerjai siswa baru atas nama tradisi | Gerbang |
| `label_negatif` | Julukan dan cap yang diulang | Lapangan |
| `pengucilan` | Tidak diajak, diusir, didiamkan | Kantin |
| `fisik_palak` | Didorong, dipalak, barang diambil | Lorong |
| `tempat_sepi` | Dihadang atau dikunci di tempat yang jarang diawasi | Toilet |
| `ancaman_diam` | Diancam supaya tidak bercerita | Tangga belakang |
| `ejekan_kelas` | Ditertawakan saat salah, ditirukan | Ruang kelas |
| `perundungan_daring` | Foto diedit, disebar, dikeluarkan dari grup | Grup kelas |
| `emosi_anak` | Perasaan anak dan cara menenangkan | Lintas unit |
| `jalur_lapor` | Lapor Aman, wali kelas, Guru BK | Lintas unit |
| `pemulihan` | Pelaku berubah, korban tidak dipaksa berbaikan | Minggu penutup |
| `pengasuhan_digital` | Aturan gawai keluarga, grup orang tua | Grup kelas |

### 3.3 Spiral: tiap jurus muncul lagi dengan situasi lebih sulit

| Jurus atau langkah | Musim 1 | Musim 2 | Musim 3 | Musim 4 |
|---|---|---|---|---|
| Cek aman | Dikenalkan (gerbang, ada kakak kelas) | Dilatih tiap Misi Penolong | Saat ada bahaya dan ancaman | Di HP |
| Alihkan | Dikenalkan (lapangan) | Dilatih (kantin, lorong) | Batasnya: tidak cukup saat ada yang terkunci | Batasnya: di grup cuma menunda |
| Bicara | Diperlihatkan oleh calon penolong | Dilatih berdua | Tidak dipakai ke pelaku yang lebih kuat | Dilatih di grup dan di kelas |
| Panggil | Dikenalkan (kakak kelas) | Dilatih | **Fokus**: panggil, lapor, tanpa nama | Lapor Aman dengan bukti |
| Simpan bukti | Disebut | Catat jam dan tempat | Catatan pemalakan | **Fokus**: tangkapan layar tanpa menyebar |
| Temani | Sapa anak baru | **Fokus** (kantin) | Temani yang diancam | Temani daring |
| Dengar sampai selesai | Pertanyaan kecil | **Fokus** | Saat anak jadi korban | Saat anak cemas ujian |
| Hargai ceritanya | Dikenalkan | Dilatih | Saat cerita sulit didengar | Dilatih |
| Bantu pilih langkah | | **Fokus** | Melapor bersama anak | Kesepakatan gawai |
| Kabari wali kelas | Kenalan dengan wali kelas | Dilatih | **Fokus**: jalur sekolah, bukan orang tua pelaku | Grup orang tua |
| Tanya lagi besok | Kebiasaan harian | Dilatih | Pemantauan sesudah lapor | Libur panjang |

### 3.4 Anatomi satu unit

Setiap unit berjalan empat minggu dengan pola yang sama, supaya pemain hafal ritmenya dan penulis tahu slot mana yang harus diisi.

```mermaid
flowchart LR
  W1["Minggu 1: Kenali<br/>Studi Kasus utama<br/>Tonton dan Jawab"] --> W2["Minggu 2: Coba<br/>Misi Penolong tingkat 1"]
  W2 --> W3["Minggu 3: Pahami<br/>Studi Kasus utama<br/>Tonton dan Jawab"]
  W3 --> W4["Minggu 4: Uji<br/>Misi Penolong tingkat 2"]
  W1 & W2 & W3 & W4 -.-> R["Tiap minggu juga:<br/>Praktikkan di dunia nyata<br/>Jawab dan Renungkan<br/>Ngobrol Berdua"]
```

### 3.5 Slot mingguan

**Remaja: 4 misi per minggu.**

| Slot | Minggu 1 | Minggu 2 | Minggu 3 | Minggu 4 |
|---|---|---|---|---|
| Utama | Studi Kasus | Misi Penolong tingkat 1 | Studi Kasus | Misi Penolong tingkat 2 |
| Tambahan | Tonton dan Jawab | Studi Kasus | Tonton dan Jawab | Studi Kasus |
| Praktikkan | ya | ya | ya | ya |
| Renungkan | ya | ya | ya | ya |

**Orang tua: 6 misi per minggu.**

| Slot | Minggu 1 | Minggu 2 | Minggu 3 | Minggu 4 |
|---|---|---|---|---|
| Utama | Studi Kasus | Misi Penolong rumah | Studi Kasus | Studi Kasus |
| Studi Kasus | ya | ya | ya | ya |
| Praktikkan | ya | ya | ya | ya |
| Tambahan | Tonton dan Jawab | Praktikkan (bekal) | Tonton dan Jawab | Praktikkan (bekal) |
| Renungkan | ya | ya | ya | ya |
| Ngobrol Berdua | ya | ya | ya | ya |

```mermaid
pie title Bank konten satu tahun per jenis (320 butir)
  "Studi Kasus" : 88
  "Praktikkan" : 80
  "Jawab dan Renungkan" : 64
  "Tonton dan Jawab" : 32
  "Ngobrol Berdua" : 32
  "Misi Penolong" : 24
```

| Per unit | Misi Penolong | Studi Kasus | Praktikkan | Renungkan | Tonton | Ngobrol Berdua | Jumlah |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Remaja | 2 | 4 | 4 | 4 | 2 | | 16 |
| Orang tua | 1 | 7 | 6 | 4 | 2 | 4 | 24 |
| Satu tahun (8 unit) | 24 | 88 | 80 | 64 | 32 | 32 | **320** |

Ngobrol Berdua tercatat di profil orang tua tetapi tampil di kedua aplikasi. Sampai mesinnya dibangun (Pedoman 5.7), slot ini kosong dan orang tua mendapat 5 misi.

### 3.6 Ngobrol Berdua

```mermaid
sequenceDiagram
  actor O as Orang tua
  participant A as Aplikasi
  actor R as Remaja
  A->>O: Topik minggu ini dan pertanyaan pembuka
  A->>R: Topik yang sama dan satu pertanyaan untuk orang tua
  O->>R: Ngobrol sekitar 10 menit, kapan saja minggu ini
  O->>A: Sudah, dan satu hal yang didengar (pribadi)
  R->>A: Sudah, dan satu hal yang didengar (pribadi)
  A-->>O: Keping untuk keduanya
  A-->>R: Keping untuk keduanya
```

Topik Ngobrol Berdua selalu umum dan memakai tokoh gim. Tujuannya membuka kebiasaan ngobrol, bukan menginterogasi kejadian di sekolah anak sendiri.

### 3.7 Penyesuaian jenjang

| Jenjang | Unit yang paling berubah | Contoh penyesuaian |
|---|---|---|
| SMP (bawaan) | | Semua naskah di dokumen ini |
| SMA | Gerbang, Tangga, Grup kelas | Korban dan pelaku 15 sampai 17 tahun. Gerbang: perpeloncoan di kegiatan organisasi siswa. Grup kelas: akun anonim dan konten pribadi. Bahasa sedikit lebih dewasa, tetap santai |
| Orang tua, anak TK dan SD | Semua unit | Kasus memakai tanda anak kecil: tidak mau sekolah, bekal utuh, menahan ke toilet, menangis sebelum berangkat. Bekal kalimat lebih pendek. Tokoh fiksi: Bu Sari dan Dimas (9) |
| Orang tua, anak SMP dan SMA | Semua unit | Kasus di kamar, di HP, di grup. Langkah lebih menekankan menghargai pilihan anak. Tokoh fiksi: Pak Hendra dan Salsa (13), Bu Wati dan Rafi (14) |

### 3.8 Tokoh

| Unit | Korban | Pelaku dan alasannya | Calon penolong | Orang dewasa |
|---|---|---|---|---|
| Gerbang | Fajar, 13, siswa baru | Kak Bima, 15: dulu digituin waktu MPLS, mengira itu tradisi | Kak Tasya, 15, pengurus OSIS | Pak Darto, guru piket |
| Lapangan | Bayu, 13, sulit diam | Doni, 13: ikut-ikutan, tidak ada yang mulai berhenti | Melati, 13 | Guru olahraga |
| Kantin | Nia, 14 | Sasa, 14: takut ditinggal gengnya | Putra, 14 | Guru piket, Bu Sekar |
| Lorong | Ojan, 12, adik kelas | Gilang, 14: pernah dipalak waktu kelas 7, mengira sekarang gilirannya | Kak Putra, 15 | Guru piket |
| Toilet | Dara, 13 | Mita, 13: mengira itu lelucon | | Pak Darto |
| Tangga belakang | Raihan, 12 | Kak Rendi, 15: uang jajannya sendiri dipotong di rumah dan malu bercerita | | Guru BK |
| Ruang kelas | Laila, 14, mudah cemas | Riko, 14: mengira cuma bercanda | Teman sebangku pemain | Bu guru matematika |
| Grup kelas | Wulan, 14 | Riko lewat akun tanpa nama: tidak membayangkan fotonya menyebar | Dua teman di grup | Guru BK |

Keluarga fiksi untuk misi orang tua (Pedoman 4.5): **Bu Sari dan Dimas (9, SD)**, **Pak Hendra dan Salsa (13, SMP)**, **Bu Wati dan Rafi (14, SMP)**. Nama keluarga pemain (`{anak}`) hanya dipakai bila anak bercerita, melihat, atau menolong.

---

## 4. Isi per unit

**Cara membaca.** Tiap unit berisi:
- kartu unit: tujuan, pesan kunci, garis merah;
- rencana empat minggu: judul semua butir;
- konten unggulan yang ditulis lengkap dan siap diubah menjadi JSON.

Singkatan di rencana mingguan: **MP** Misi Penolong, **SK** Studi Kasus, **PR** Praktikkan, **TJ** Tonton dan Jawab, **RN** Jawab dan Renungkan, **NB** Ngobrol Berdua. Tanda **(lengkap)** berarti naskahnya ada di bawah tabel.

---

### Unit 1 · Gerbang

**Musim 1 Kenali, minggu 1 sampai 4.** Bayangan Si Asing, penjaga Siaga.

| | |
|---|---|
| Kejadian inti | Hari ketiga MPLS, Fajar telat dan disuruh jongkok di gerbang oleh Kak Bima. Kakak kelas lain bersorak |
| Tema | `perpeloncoan` |
| Tujuan remaja | R1.1, R1.2, R1.3 |
| Tujuan orang tua | O1.1, O1.2, O1.4 |
| Pesan kunci remaja | 1. Tradisi yang bikin orang takut tetap perundungan. 2. Anak baru belum tahu siapa yang bisa dipercaya, dan sapaanmu bisa jadi yang pertama. 3. Kakak kelas mengerjai adik kelas? Itu urusan orang dewasa. Panggil. |
| Pesan kunci orang tua | 1. Di minggu pertama sekolah, perhatikan perubahan kecil. 2. "Tadi duduk sebelah siapa?" lebih mudah dijawab daripada "Gimana sekolahnya?". 3. Kenali wali kelas dan Lapor Aman sebelum ada masalah. |
| Garis merah | Tidak menggambarkan hukuman fisik (push up, dipukul). Cukup jongkok dan sorakan |

**Rencana empat minggu**

| Minggu | Remaja | Orang tua |
|---|---|---|
| 1 | **SK** Disuruh jongkok, katanya tradisi<br>**TJ** Tiga ciri perundungan<br>**PR** Sapa satu adik kelas<br>**RN** Hari pertamamu dulu gimana? | **SK** Minggu pertama yang "biasa aja" (lengkap)<br>**SK** Pertanyaan yang bikin anak mau cerita<br>**PR** Tiga pertanyaan kecil sepulang sekolah<br>**TJ** Tanda anak sedang tidak baik-baik saja<br>**RN** Apa yang Ibu ingat dari hari pertama sekolah?<br>**NB** Hari pertama yang kita ingat |
| 2 | **MP** Fajar di gerbang (lengkap)<br>**SK** Julukan buat anak baru<br>**PR** Tunjukkan jalan ke anak baru<br>**RN** Kalau kamu jadi Fajar, kamu pengin ada yang ngapain? | **MP** {anak} cerita adik kelas dikerjai<br>**SK** Grup orang tua ramai soal MPLS<br>**PR** Kenalan dengan wali kelas<br>**PR** Latih kalimat "Aku nggak mau, Kak"<br>**RN** Siapa orang dewasa yang {anak} percaya di sekolah?<br>**NB** Siapa yang pertama kamu kenal di sekolah? |
| 3 | **SK** "Dulu kami juga digituin"<br>**TJ** Kenapa yang lihat sering diam<br>**PR** Ajak anak baru gabung waktu istirahat<br>**RN** Tempat paling sepi di sekolahmu | **SK** Anak minta pindah sekolah<br>**SK** Bekal yang selalu utuh<br>**PR** Tanya satu nama teman baru<br>**TJ** Kenapa anak tidak bercerita<br>**RN** Kapan terakhir {anak} bercerita panjang?<br>**NB** Tradisi sekolah yang kita suka dan tidak |
| 4 | **MP** Kakak kelas di parkiran (tingkat 2, Panggil wajib)<br>**SK** Video MPLS jadi bahan ketawa<br>**PR** Tulis satu kalimat sapaan buat adik kelas<br>**RN** Siapa yang bikin kamu ngerasa aman di sekolah? | **SK** Ternyata anak ikut mengerjai adik kelas (Bu Wati dan Rafi)<br>**SK** Anak menangis sebelum berangkat (Bu Sari dan Dimas)<br>**PR** Simpan Lapor Aman di layar utama ponsel<br>**PR** Main peran: menolak disuruh-suruh senior<br>**RN** Hal kecil apa yang membuat {anak} betah di sekolah?<br>**NB** Orang baru yang pernah menolong kita |

#### Unggulan remaja · Misi Penolong "Fajar di gerbang"

| Kolom | Isi |
|---|---|
| Id | `mp-gerbang-fajar-1` |
| Tingkat | 1 |
| Catatan isi | Isinya perpeloncoan saat MPLS. |
| Judul | Fajar di gerbang |
| Ket | Kamu kakak kelasnya. Pilih cara nolong yang aman. |
| Panel 1 | Hari ketiga MPLS. Fajar telat lima menit, napasnya ngos-ngosan. |
| Panel 2 | Kak Bima menahannya di gerbang. "Telat? Jongkok sampai bel. Tradisi." |
| Panel 3 | Kakak kelas lain bersorak. Kak Tasya di sebelahmu kelihatan nggak nyaman. |
| Cek aman | Cek dulu: Kak Bima kelas 9 dan temannya banyak. Jangan hadapi sendiri. Panggil orang dewasa. |
| Wajib | Panggil, Temani |
| Salah satu | (tidak ada) |
| Syarat di layar | "Panggil orang dewasa" (Panggil) · "Temani Fajar" (Temani) |

| Jurus | Contoh kalimat | Akibat |
|---|---|---|
| Alihkan | "Fajar, dicari panitia di aula." | Fajar bisa berdiri, tapi Kak Bima masih di gerbang buat anak berikutnya. Panggil orang dewasa juga. |
| Bicara | "Udah, Kak." | Kamu bilang sendirian, Kak Bima balik menatapmu. Ke kakak kelas yang ramai, bicara bukan jurus pertama. |
| Panggil | Lari ke ruang guru | Kamu dan Kak Tasya memanggil Pak Darto. Guru piket datang. Sorakan berhenti. |
| Simpan bukti | Ingat jam dan tempatnya | Kejadiannya bukan di HP. Yang paling dibutuhkan sekarang orang dewasa. |
| Temani | "Kalau ada apa-apa, cari aku di 8B." | Kamu antar Fajar ke kelasnya. Ia mengangguk pelan. |

| Pilihan tidak aman | Alasan |
|---|---|
| Ikut bersorak biar dianggap kompak | Sorakan bikin Kak Bima merasa didukung, dan Fajar makin sendirian. |
| Rekam buat status | Fajar malu dua kali. Videonya bisa beredar bertahun-tahun. |
| Tantang Kak Bima | Kamu bisa terluka dan ikut dianggap pelaku. |

| Kolom | Isi |
|---|---|
| Petunjuk bila kurang | Belum panggil: "Kak Bima masih di gerbang. Orang dewasa perlu tahu." · Belum temani: "Jangan lupa Fajar sesudahnya." |
| Suara korban | Aku nggak tahu siapa yang bisa dipercaya di sekolah baru. |
| Pemulihan | Kak Bima dulu digituin waktu MPLS dan mengira itu tradisi. Guru menanganinya, dan ia ikut menyusun MPLS tanpa jongkok untuk tahun depan. |
| Refleksi | Ada "tradisi" di sekolahmu yang bikin orang takut? |
| Tombol | Panggil orang dewasa, lalu temani Fajar |

**Panggung:** latar `gerbang`. Fajar `tengah` (sedih). Kak Bima `kiri`, jumlah 2 (ketawa). Penyorak `kanan`, jumlah 2 (ketawa). Kak Tasya `depan_kanan` (ragu). Pak Darto `pojok_kanan` (biasa). Kamu `depan`. Reaksi Panggil: Pak Darto kaget lalu `geser` ke tengah, Kak Bima kaget. Reaksi Temani: Fajar senang, kamu `geser` ke samping Fajar. Butuh kata kerja usulan `pergi` untuk Kak Bima yang dibawa guru.

> **Catatan copy.** Kata "Tradisi." di panel 2 sengaja berdiri sendiri, karena itu kata yang dipakai pelaku dan dipatahkan pesan kunci 1. Akibat Bicara ditulis jujur (tidak berhasil) supaya pemain belajar batas jurus, bukan dihukum.

#### Unggulan orang tua · Studi Kasus "Minggu pertama yang 'biasa aja'"

| Kolom | Isi |
|---|---|
| Id | `sk-ortu-gerbang-biasa-aja` |
| Usia anak | SD, SMP |
| Peran anak | umum (`{anak}` boleh) |
| Tujuan | O1.1, O1.2 |
| Kasus | Minggu pertama di sekolah baru. Tiap ditanya, {anak} menjawab "biasa aja". Ia tidur lebih cepat dari biasanya, dan pagi ini bilang perutnya sakit. |
| Pertanyaan | Apa langkah pertama yang paling tepat? |

| Pilihan | Tepat | Alasan |
|---|:-:|---|
| Mengajak ngobrol santai sambil melakukan hal lain, misalnya memasak bersama, dan bertanya hal kecil: "Tadi duduk sebelah siapa?" | ya | Pertanyaan kecil di suasana santai lebih mudah dijawab. {kamu} mendapat gambaran tanpa membuat anak merasa diperiksa. |
| Bilang, "Semua anak baru juga begitu, nanti juga terbiasa." | | Niatnya menenangkan, tapi anak bisa menangkap pesan bahwa perasaannya tidak penting. |
| Langsung menghubungi wali kelas dan meminta anak dipantau. | | Belum jelas apa yang terjadi. Dengarkan anak dulu. Bila ada kejadian, kabari lewat Lapor Aman. |
| Mengizinkan tidak masuk sekolah sampai perutnya membaik. | | Sakit perut bisa tanda cemas. Tidak masuk tanpa tahu sebabnya hanya menunda masalahnya. |

| Kolom | Isi |
|---|---|
| Bekal kalimat | "Tadi duduk sebelah siapa?" |

> **Catatan copy.** Tiga tanda di kasus (jawaban pendek, tidur cepat, sakit perut) sengaja tidak dramatis, karena tanda yang biasa itulah yang sering terlewat. Bekal kalimat diulang dari pilihan tepat supaya orang tua membawa pulang satu kalimat yang bisa langsung dipakai.

---

### Unit 2 · Lapangan

**Musim 1 Kenali, minggu 5 sampai 8.** Bayangan Si Cap, penjaga Lincah.

| | |
|---|---|
| Kejadian inti | Bayu tidak pernah dipilih masuk tim dan diteriaki "nakal" setiap salah |
| Tema | `label_negatif` |
| Tujuan remaja | R1.1, R1.3, R1.4 |
| Tujuan orang tua | O1.3, O1.1 |
| Pesan kunci remaja | 1. Julukan yang diulang-ulang bikin orang lain ikut percaya. 2. Nggak bisa diam bukan berarti nakal. 3. Berhenti ikut manggil julukan itu sudah termasuk menolong. |
| Pesan kunci orang tua | 1. Label menempel lebih lama dari kejadiannya. 2. Sebut perbuatannya, bukan orangnya: "Tadi kamu memotong antrean", bukan "Kamu nakal". 3. Anak yang sering dicap butuh satu orang dewasa yang melihat kebaikannya. |
| Garis merah | Tidak menyebut Bayu dengan istilah klinis (hiperaktif, ADHD). Cukup "sulit diam" |

**Rencana empat minggu**

| Minggu | Remaja | Orang tua |
|---|---|---|
| 5 | **SK** "Si nakal" cuma bercanda?<br>**TJ** Julukan dan cap: kenapa susah lepas<br>**PR** Panggil satu teman pakai nama aslinya<br>**RN** Julukan apa yang pernah bikin kamu nggak nyaman? | **SK** Laporan dari guru olahraga (Bu Sari dan Dimas) (lengkap)<br>**SK** "Kakaknya pintar, adiknya kok begini"<br>**PR** Sebut satu kebaikan anak setiap hari<br>**TJ** Label dan cara menggantinya<br>**RN** Label apa yang dulu menempel pada Ibu?<br>**NB** Julukan di sekolah kita dulu |
| 6 | **MP** Bayu nggak pernah dipilih (lengkap)<br>**SK** Pilih tim yang adil<br>**PR** Ajak yang jarang dipilih masuk timmu<br>**RN** Kapan kamu pernah ngerasa ditinggal? | **MP** {anak} cerita temannya diteriaki di lapangan<br>**SK** Anak pulang marah karena kalah lomba<br>**PR** Ganti satu label dengan kalimat perbuatan<br>**PR** Main bareng 15 menit tanpa ponsel<br>**RN** Kalimat apa yang ingin Ibu dengar waktu kecil?<br>**NB** Permainan yang adil buat semua |
| 7 | **SK** Bayu dicap, kelas ikut-ikutan<br>**TJ** Satu orang yang berhenti<br>**PR** Puji satu hal yang dilakukan teman yang sering dicap<br>**RN** Hal baik apa dari dirimu yang jarang dilihat orang? | **SK** Wali kelas menyebut anak "sulit diatur"<br>**SK** Anak memanggil temannya dengan julukan<br>**PR** Tanya {anak}: "Teman yang paling lucu siapa? Kenapa?"<br>**TJ** Bicara dengan guru tanpa membela berlebihan<br>**RN** Kebaikan {anak} yang jarang dilihat orang lain<br>**NB** Kalau kita salah, maunya ditanggapi gimana? |
| 8 | **MP** Lomba 17-an yang kebablasan (tingkat 2)<br>**SK** Ejekan di kolom komentar foto lomba<br>**PR** Ajak satu teman yang kalah ngobrol sesudah lomba<br>**RN** Gimana rasanya kalau kamu yang kalah dan diketawain? | **SK** Anak ternyata ikut meneriaki temannya (Pak Hendra dan Salsa)<br>**SK** Anak bilang, "Aku memang bodoh"<br>**PR** Main peran: menghentikan julukan dengan satu kalimat<br>**PR** Tulis tiga kekuatan {anak} di kertas tempel<br>**RN** Apa yang Ibu lakukan saat {anak} kalah?<br>**NB** Menang dan kalah di keluarga kita |

#### Unggulan remaja · Misi Penolong "Bayu nggak pernah dipilih"

| Kolom | Isi |
|---|---|
| Id | `mp-lapangan-bayu-1` |
| Tingkat | 1 |
| Catatan isi | Isinya julukan dan diteriaki teman. |
| Judul | Bayu nggak pernah dipilih |
| Ket | Kamu salah satu kaptennya. Pilih cara nolong yang aman. |
| Panel 1 | Pelajaran olahraga. Dua kapten memilih tim bergiliran. |
| Panel 2 | Tinggal Bayu. Doni teriak, "Jangan dia, nakal. Nanti kalah." Beberapa anak ketawa. |
| Panel 3 | Bayu menendang rumput pelan sambil menunduk. Melati di dekatmu nggak ikut ketawa. |
| Cek aman | Cek dulu: nggak ada yang terluka, Doni seangkatan, dan Pak guru ada di pinggir lapangan. Aman buat nolong. |
| Wajib | Temani |
| Salah satu | Alihkan, Bicara, Panggil |
| Syarat di layar | "Hentikan teriakannya" (Alihkan, Bicara, Panggil) · "Temani Bayu" (Temani) |

| Jurus | Contoh kalimat | Akibat |
|---|---|---|
| Alihkan | "Bayu, ke timku aja. Kita kurang satu." | Suasana pindah ke permainan. Doni kehilangan penonton. |
| Bicara | "Udah, nggak usah teriak gitu." Bareng Melati. | Kamu dan Melati bilang dengan tenang. Doni berhenti. |
| Panggil | Minta Pak guru mengatur tim | Pak guru membagi tim pakai undian. Pilih-pilihan berhenti. |
| Simpan bukti | | Nggak ada yang perlu direkam. Jurus ini buat kejadian di HP. |
| Temani | "Tadi umpanmu bagus." | Sesudah main, kamu duduk bareng Bayu. Ia senyum sedikit. |

| Pilihan tidak aman | Alasan |
|---|---|
| Ikut manggil "si nakal" biar akrab | Julukan yang diulang bikin semua orang ikut percaya. |
| Bilang ke Bayu, "Makanya diam dong." | Bayu disalahkan atas perlakuan orang lain. |
| Teriaki Doni balik di depan semua | Kabutnya cuma pindah ke Doni. |

| Kolom | Isi |
|---|---|
| Suara korban | Satu orang aja yang berhenti manggil aku nakal, itu udah cukup. |
| Pemulihan | Doni ikut-ikutan karena nggak ada yang mulai berhenti. Bersama wali kelas, kelas menyusun aturan baru: tim dipilih pakai undian. |
| Refleksi | Julukan apa yang sering kamu dengar di kelasmu? Siapa yang mungkin nggak suka? |
| Tombol | Hentikan teriakannya, lalu temani Bayu |

**Panggung:** latar `lapangan`. Bayu `tengah` (sedih). Doni `kiri`, jumlah 2 (ketawa). Penyorak `kanan`, jumlah 2 (ketawa). Melati `depan_kanan` (ragu). Guru olahraga `pojok_kanan` (biasa). Kamu `depan`. Reaksi Alihkan: Bayu `geser` ke samping kamu, senang. Reaksi Bicara: Doni ragu, penyorak memudar.

> **Catatan copy.** Pemain dijadikan kapten di `ket` supaya Alihkan terasa masuk akal (kapten memang bisa memilih). Suara korban memakai "satu orang aja" untuk menurunkan beban: menolong tidak harus besar.

#### Unggulan orang tua · Studi Kasus "Laporan dari guru olahraga"

| Kolom | Isi |
|---|---|
| Id | `sk-ortu-lapangan-dicap-nakal` |
| Usia anak | SD |
| Peran anak | korban (tokoh fiksi: Bu Sari dan Dimas) |
| Tujuan | O1.3, O1.1 |
| Kasus | Guru olahraga mengirim pesan: Dimas sulit diam saat antre dan sering ditegur. Malamnya Dimas bilang, "Teman-teman manggil aku si nakal." |
| Pertanyaan | Kalimat mana yang paling membantu Dimas malam ini? |

| Pilihan | Tepat | Alasan |
|---|:-:|---|
| "Pasti nggak enak dipanggil begitu. Cerita dong, kejadiannya gimana?" | ya | Bu Sari menamai perasaannya dan membuka cerita. Soal sulit diam bisa dibahas sesudah Dimas merasa didengar. |
| "Makanya jangan bikin ulah, jadi dipanggil nakal, kan." | | Dimas belajar bahwa julukan itu pantas ia terima. |
| "Udah, nggak usah didengar." | | Niatnya menguatkan, tapi ceritanya berhenti di situ. Bu Sari belum tahu seberapa sering ini terjadi. |
| "Besok Ibu marahi teman-temanmu." | | Dimas bisa makin dijauhi, dan masalah sebenarnya belum terungkap. |

| Kolom | Isi |
|---|---|
| Bekal kalimat | "Kamu bukan anak nakal. Tadi kamu susah antre, dan itu bisa kita latih bareng." |

> **Catatan copy.** Pilihan keliru kedua sengaja diambil dari kalimat yang sering terucap orang tua yang lelah, supaya pembaca mengenali dirinya tanpa merasa dihakimi. Bekal kalimat memisahkan orang dari perbuatannya, inti pesan kunci 2.

---

### Unit 3 · Kantin

**Musim 2 Tolong, minggu 10 sampai 13.** Bayangan Si Sepi, penjaga Rangkul.

| | |
|---|---|
| Kejadian inti | Nia diusir dari meja oleh Sasa dan dua temannya, lalu makan sendirian |
| Tema | `pengucilan` |
| Tujuan remaja | R2.1, R2.2, R2.4 |
| Tujuan orang tua | O2.1, O2.2 |
| Pesan kunci remaja | 1. Dikucilkan nggak pakai pukulan, tapi sakitnya nyata. 2. Duduk di sebelahnya sudah termasuk menolong. 3. Satu yang mulai, yang lain ikut. |
| Pesan kunci orang tua | 1. "Tadi istirahat sama siapa?" dijawab lebih jujur daripada "Kamu punya teman?". 2. Dengar sampai selesai sebelum memberi saran. 3. Membantu anak menemukan satu teman lebih berguna daripada menyuruhnya "cari teman yang banyak". |
| Garis merah | Tidak menyalahkan korban ("mungkin kamu yang aneh") |

**Rencana empat minggu**

| Minggu | Remaja | Orang tua |
|---|---|---|
| 10 | **SK** Grup makan yang pindah meja<br>**TJ** Lima jurus penolong<br>**PR** Ajak yang sendirian makan bareng<br>**RN** Kapan kamu ngerasa diterima? | **SK** Salsa makan di kelas sekarang (Pak Hendra dan Salsa) (lengkap)<br>**SK** {anak} pulang lalu diam saja<br>**PR** Tanya "Tadi istirahat sama siapa?" tiga kali seminggu<br>**TJ** Saat anak cerita dirundung<br>**RN** Bekal apa yang Ibu berikan minggu ini?<br>**NB** Kursi kosong di kantin (lengkap) |
| 11 | **MP** Nia diusir dari meja (lengkap, sudah ada di prototipe)<br>**SK** "Kursi ini udah ada yang punya"<br>**PR** Tunggu satu teman sebelum ke kantin<br>**RN** Siapa yang biasanya kamu tunggu? | **MP** {anak} cerita soal teman yang makan sendirian<br>**SK** Anak minta uang jajan lebih supaya diajak geng<br>**PR** Bantu {anak} memilih satu teman untuk diajak main<br>**PR** Main peran: mengajak teman baru bergabung<br>**RN** Teman masa kecil Ibu yang paling diingat<br>**NB** Teman yang selalu nungguin |
| 12 | **SK** Sasa takut ditinggal gengnya<br>**TJ** Kenapa penonton menunggu orang lain<br>**PR** Ajak satu teman ikut menyapa yang sendirian<br>**RN** Kapan kamu ikut-ikutan padahal nggak mau? | **SK** Anak bilang, "Nggak apa-apa kok sendirian"<br>**SK** Anak dikeluarkan dari grup main<br>**PR** Undang satu teman {anak} ke rumah<br>**TJ** Membantu anak berteman tanpa mengatur<br>**RN** Bagaimana Ibu tahu {anak} punya teman dekat?<br>**NB** Ikut-ikutan: pernah nggak? |
| 13 | **MP** Kursi yang disimpan buat geng (tingkat 2, pengikut lebih banyak)<br>**SK** Ulang tahun yang nggak diundang<br>**PR** Duduk di meja yang beda minggu ini<br>**RN** Apa yang bikin kamu berani duduk di samping orang baru? | **SK** Anak ternyata yang menyuruh teman pindah meja (Bu Wati dan Rafi)<br>**SK** Undangan ulang tahun hanya untuk sebagian kelas<br>**PR** Ceritakan pada {anak} saat Ibu pernah merasa sendirian<br>**PR** Latih kalimat "Boleh aku duduk di sini?"<br>**RN** Apa yang Ibu pelajari dari cerita {anak} minggu ini?<br>**NB** Pesta yang semua diundang |

#### Unggulan remaja · Misi Penolong "Nia diusir dari meja"

Sudah ditulis dan dimainkan di prototipe (`SKENARIO["penolong-kantin"]` di `gimData.js`). Versi JSON-nya menjadi contoh lengkap di Pedoman 8.4 dan 8.5. Saat dipindahkan ke bank konten, id-nya menjadi `mp-kantin-nia-1`.

#### Unggulan orang tua · Studi Kasus "Salsa makan di kelas sekarang"

| Kolom | Isi |
|---|---|
| Id | `sk-ortu-kantin-salsa-sendiri` |
| Usia anak | SMP |
| Peran anak | korban (tokoh fiksi: Pak Hendra dan Salsa) |
| Tujuan | O2.1, O2.2 |
| Kasus | Salsa cerita sambil lalu, "Aku makan di kelas aja sekarang. Di kantin nggak ada tempat." Pak Hendra baru tahu teman-teman dekatnya pindah meja tanpa mengajak Salsa. |
| Pertanyaan | Apa yang paling tepat Pak Hendra lakukan? |

| Pilihan | Tepat | Alasan |
|---|:-:|---|
| Bertanya dengan tenang sejak kapan dan bagaimana perasaannya, lalu bersama Salsa memikirkan satu teman yang mungkin mau diajak. | ya | Salsa didengar dulu, lalu dibantu memilih langkah kecil yang bisa ia lakukan sendiri. |
| "Cari teman lain aja, kan banyak." | | Kedengarannya mudah, tapi Salsa merasa masalahnya diremehkan. |
| Menelepon orang tua teman-temannya malam ini. | | Bisa membuat Salsa makin dijauhi. Bila berlanjut, kabari wali kelas lewat Lapor Aman. |
| "Mungkin kamu ada salah ke mereka?" | | Salsa merasa disalahkan dan berhenti bercerita. |

| Kolom | Isi |
|---|---|
| Bekal kalimat | "Dari teman-teman sekelas, siapa yang paling enak diajak ngobrol?" |

#### Unggulan keluarga · Ngobrol Berdua "Kursi kosong di kantin"

| Kolom | Isi |
|---|---|
| Id | `nb-kantin-kursi-kosong` |
| Tujuan | R1.3, O1.2 |
| Topik | Pernah lihat teman makan sendirian? |
| Pertanyaan pembuka untuk orang tua | 1. Di sekolahmu, ada yang sering sendirian waktu istirahat? 2. Menurutmu kenapa? 3. Kalau kamu mau ngajak dia, enaknya gimana? |
| Pertanyaan remaja untuk orang tua | Waktu sekolah dulu, Ibu pernah ngerasa sendirian? |
| Catatan masing-masing | Satu hal yang kamu dengar dari dia. |
| Tombol | Tandai sudah ngobrol |

> **Catatan copy.** Pertanyaan pembuka bergerak dari mengamati, ke memahami, lalu ke bertindak. Dengan urutan itu, anak tidak langsung ditanya "kamu sendiri gimana?". Pertanyaan untuk orang tua membalik arah, supaya obrolan terasa dua arah, bukan sesi tanya jawab.

---

### Unit 4 · Lorong

**Musim 2 Tolong, minggu 14 sampai 17.** Bayangan Si Diam, penjaga Sigap.

| | |
|---|---|
| Kejadian inti | Gilang menyenggol Ojan sampai bukunya jatuh lalu meminta uang. Yang lewat pura-pura tidak lihat |
| Tema | `fisik_palak` |
| Tujuan remaja | R2.1, R2.3, R2.4 |
| Tujuan orang tua | O2.3, O2.4 |
| Pesan kunci remaja | 1. Pura-pura nggak lihat bikin pelaku merasa aman. 2. Bicara paling kuat kalau berdua dan tenang. 3. Pelakunya lebih tua atau lebih kuat? Panggil orang dewasa. |
| Pesan kunci orang tua | 1. Anak yang melihat tapi diam juga butuh didengar, bukan dimarahi. 2. Bekali anak satu kalimat pendek untuk menolak. 3. Latihan di rumah membuat kalimat itu keluar saat dibutuhkan. |
| Garis merah | Kontak fisik hanya "menyenggol" dan "buku jatuh". Tidak ada pukulan |

**Rencana empat minggu**

| Minggu | Remaja | Orang tua |
|---|---|---|
| 14 | **SK** "Bukan urusanku"<br>**TJ** Bicara: pendek, tenang, berdua<br>**PR** Latih "Udah, nggak lucu" di depan cermin<br>**RN** Apa yang bikin kamu ragu buat nolong? | **SK** {anak} melihat dan merasa bersalah<br>**SK** "Kenapa kamu diam aja?"<br>**PR** Bekali kalimat menolak (main peran 5 menit)<br>**TJ** Anak penonton: membantu tanpa menyalahkan<br>**RN** Kapan Ibu pernah diam saat melihat sesuatu yang salah?<br>**NB** Pernah pura-pura nggak lihat? |
| 15 | **MP** Ojan di lorong (lengkap)<br>**SK** Dipalak "pinjem dulu"<br>**PR** Jalan bareng adik kelas lewat tempat rawan<br>**RN** Siapa teman yang bisa kamu ajak nolong? | **MP** {anak} melihat adik kelas dipalak (lengkap)<br>**SK** Uang jajan selalu habis sebelum siang (Bu Sari dan Dimas)<br>**PR** Latih "Nggak, itu punyaku" dengan suara tegas<br>**PR** Sepakati satu orang dewasa di sekolah untuk dicari<br>**RN** Kalimat apa yang ingin Ibu bekalkan ke {anak}?<br>**NB** Kalau ada yang minta paksa, kita jawab apa? |
| 16 | **SK** Satu orang yang mulai<br>**TJ** Kerumunan bisa berubah<br>**PR** Ajak satu teman jadi "berdua" minggu ini<br>**RN** Kapan kamu pernah ditolong orang yang nggak kamu sangka? | **SK** Anak ingin membalas<br>**SK** Anak pulang dengan baju kotor dan diam<br>**PR** Tanya "Tadi lewat mana aja di sekolah?"<br>**TJ** Membekali anak tanpa menakut-nakuti<br>**RN** Hal apa yang membuat {anak} berani?<br>**NB** Berani itu kayak gimana? |
| 17 | **MP** Kakak kelas di tikungan tangga (tingkat 2, Panggil wajib)<br>**SK** Dipaksa bawain tas senior<br>**PR** Hafalkan tempat guru piket berjaga<br>**RN** Jurus mana yang paling cocok buat kamu? | **SK** Anak dipaksa bawakan barang senior (Pak Hendra dan Salsa)<br>**SK** Anak ternyata ikut memalak (Bu Wati dan Rafi)<br>**PR** Main peran: meminta tolong ke guru piket<br>**PR** Puji keberanian kecil {anak} minggu ini<br>**RN** Langkah mana yang paling sulit Ibu lakukan?<br>**NB** Orang dewasa yang bisa dicari di sekolah |

#### Unggulan remaja · Misi Penolong "Ojan di lorong"

| Kolom | Isi |
|---|---|
| Id | `mp-lorong-ojan-1` |
| Tingkat | 1 |
| Catatan isi | Isinya disenggol dan dipalak. |
| Judul | Ojan di lorong |
| Ket | Kamu lewat di situ. Pilih cara nolong yang aman. |
| Panel 1 | Pergantian jam. Lorong lantai dua ramai. |
| Panel 2 | Gilang menyenggol Ojan sampai bukunya jatuh. "Pinjem dua ribu, besok diganti." Ojan nggak berani jawab. |
| Panel 3 | Dua anak lewat dan pura-pura nggak lihat. Kak Putra baru keluar kelas di ujung lorong. |
| Cek aman | Cek dulu: Gilang seangkatanmu dan sendirian, nggak ada yang terluka, Kak Putra dekat. Aman buat nolong, asal nggak sendirian. |
| Wajib | Temani |
| Salah satu | Alihkan, Bicara, Panggil |
| Syarat di layar | "Hentikan pemalakannya" (Alihkan, Bicara, Panggil) · "Temani Ojan" (Temani) |

| Jurus | Contoh kalimat | Akibat |
|---|---|---|
| Alihkan | "Ojan, dipanggil wali kelasmu tuh." | Ojan memungut bukunya dan pergi. Gilang kehilangan kesempatan. |
| Bicara | "Lang, udah." Bareng Kak Putra. | Kamu dan Kak Putra bilang dengan tenang. Gilang mundur. |
| Panggil | Lapor ke guru piket di tangga | Guru datang dan bicara dengan Gilang. |
| Simpan bukti | Ingat jam dan tempatnya | Bukan di HP, tapi jam dan tempatnya berguna saat cerita ke guru. |
| Temani | "Besok lewat sini bareng aku aja." | Kamu antar Ojan ke kelasnya. |

| Pilihan tidak aman | Alasan |
|---|---|
| Pura-pura nggak lihat, toh bukan urusanmu | Ojan mengira nggak ada yang peduli. Gilang makin berani. |
| Kasih uangmu ke Gilang biar selesai | Kelihatannya cepat, tapi pemalakan jadi kebiasaan. |
| Dorong Gilang balik | Kamu bisa terluka dan ikut dianggap pelaku. |

| Kolom | Isi |
|---|---|
| Suara korban | Aku nggak minta dibela. Aku cuma nggak mau lewat sini sendirian. |
| Pemulihan | Gilang pernah dipalak waktu kelas 7 dan mengira sekarang gilirannya. Bersama Guru BK ia mengembalikan uang Ojan dan minta maaf. |
| Refleksi | Pernah pura-pura nggak lihat? Apa yang bikin kamu ragu waktu itu? |
| Tombol | Hentikan pemalakannya, lalu temani Ojan |

**Panggung:** latar `lorong`. Ojan `tengah` (sedih), Gilang `kiri` (biasa), penonton diam `kanan`, jumlah 2 (ragu), Kak Putra `pojok_kanan` lalu `geser` ke `depan_kanan` saat Bicara, guru piket `pojok_kiri`. Butuh kata kerja usulan `menunduk` (Ojan memungut buku).

> **Catatan copy.** "Pinjem dua ribu, besok diganti" dipilih karena pemalakan jarang terdengar seperti pemalakan. Pemain belajar mengenali bentuk yang halus. Pilihan "kasih uangmu" ditulis sebagai godaan yang masuk akal, bukan pilihan bodoh.

#### Unggulan orang tua · Misi Penolong rumah "{anak} melihat adik kelas dipalak"

| Kolom | Isi |
|---|---|
| Id | `mp-ortu-lorong-melihat-1` |
| Peran anak | penonton (`{anak}` boleh) |
| Tujuan | O2.1, O2.4 |
| Catatan isi | Isinya anak yang melihat adik kelas dipalak. |
| Judul | {anak} lihat adik kelas dipalak |
| Ket | {anak} merasa bersalah karena diam. Bantu ia dengan langkah yang tepat. |
| Panel 1 | Makan malam. {anak} cerita sambil lalu soal lorong sekolah. |
| Panel 2 | "Tadi adik kelas dipalak dua ribu di lorong. Aku lihat doang, Bu." |
| Panel 3 | {anak} menunduk. Ia takut dianggap pengecut karena diam. |
| Cek aman | {anak} aman di rumah. Ia butuh didengar dulu, bukan dinilai. |
| Wajib | Dengar sampai selesai |
| Salah satu | Bantu pilih langkah, Kabari wali kelas |

| Langkah | Contoh | Akibat |
|---|---|---|
| Dengar sampai selesai | "Terus, adik kelasnya gimana?" | {anak} menceritakan semuanya: lorongnya, jamnya, siapa saja yang lewat. |
| Hargai ceritanya | "Makasih udah cerita. Kamu lihat dan ingat, itu sudah langkah pertama." | Bahu {anak} turun. |
| Bantu pilih langkah | Ajak {anak} memilih: jalan bareng adik kelas itu, atau cerita ke guru piket | {anak} memilih besok mengajak adik kelas itu jalan bareng. |
| Kabari wali kelas | Kirim Lapor Aman bersama {anak} | Sekolah menambah guru jaga di lorong. |
| Tanya lagi besok | "Besok cerita lagi ya, gimana lorongnya." | {anak} mengangguk. |

| Pilihan tidak aman | Alasan |
|---|---|
| Bilang, "Kenapa kamu diam aja? Harusnya dibela." | {anak} merasa disalahkan dan lain kali memilih tidak cerita. |
| Malam ini juga menelepon orang tua anak yang memalak | Bisa memanaskan suasana dan membuat {anak} dicap tukang ngadu. Biar sekolah yang menengahi. |
| "Jangan ikut campur, nanti kamu yang kena." | {anak} belajar bahwa diam itu pilihan paling aman. |

| Kolom | Isi |
|---|---|
| Suara anak | Aku kira bakal dimarahi karena diam. |
| Pemulihan | Besoknya guru piket berjaga di lorong. Adik kelas itu jalan bareng {anak} ke kantin. |
| Refleksi | Saat anak bercerita, langkah mana yang paling sulit {kamu} lakukan? |
| Tombol | Dengarkan dulu, lalu bantu {anak} bertindak |

---

### Unit 5 · Toilet

**Musim 3 Suarakan, minggu 19 sampai 22.** Bayangan Si Gelap, penjaga Gema.

| | |
|---|---|
| Kejadian inti | Mita dan dua temannya mengganjal pintu toilet tempat Dara berada, lalu menghalangi jalan |
| Tema | `tempat_sepi` |
| Tujuan remaja | R3.1, R3.3 |
| Tujuan orang tua | O3.1, O3.2 |
| Pesan kunci remaja | 1. Ada yang terkunci atau terancam? Panggil orang dewasa, jangan tunggu. 2. Memanggil itu menolong, bukan mengadu. 3. Nggak ada orang dewasa dekat? Pakai Lapor Aman, bisa tanpa nama. |
| Pesan kunci orang tua | 1. Anak yang menahan ke toilet sampai pulang bisa sedang menghindari sesuatu. 2. Saat anak jadi korban: percaya dulu, jangan salahkan. 3. Laporkan bersama anak, bukan diam-diam di belakangnya. |
| Garis merah | Adegan dari lorong depan toilet, tidak dari dalam bilik. Tidak ada unsur tubuh atau pakaian. Topik pelecehan tidak masuk gim (bab 7) |

**Rencana empat minggu**

| Minggu | Remaja | Orang tua |
|---|---|---|
| 19 | **SK** "Bercanda doang, jangan lebay"<br>**TJ** Panggil: kapan dan ke siapa<br>**PR** Cari tahu di mana guru piket berjaga saat istirahat<br>**RN** Orang dewasa di sekolah yang paling gampang kamu datangi | **SK** Menahan ke toilet sampai pulang (Bu Sari dan Dimas) (lengkap)<br>**SK** Anak bilang toilet sekolah "serem"<br>**PR** Tanya "Di sekolah, tempat mana yang paling kamu suka dan nggak suka?"<br>**TJ** Saat anak jadi korban: percaya dulu<br>**RN** Kalau {anak} cerita hal sulit, apa reaksi pertama Ibu?<br>**NB** Tempat favorit dan tempat yang kita hindari |
| 20 | **MP** Pintu toilet yang diganjal (lengkap)<br>**SK** Pergi dulu, nanti juga dibuka?<br>**PR** Coba buka Lapor Aman dan baca pilihannya<br>**RN** Apa yang bikin orang takut dianggap ngadu? | **MP** {anak} cerita temannya dikunci di toilet (sudah ada di prototipe)<br>**SK** Anak minta dijemput lebih awal setiap hari<br>**PR** Buka Lapor Aman bersama {anak} dan baca isinya<br>**PR** Latih "Aku mau keluar, minggir" dengan suara tegas<br>**RN** Siapa saja yang bisa {anak} cari bila butuh bantuan?<br>**NB** Bedanya ngadu dan minta tolong |
| 21 | **SK** Lapor untuk teman, tanpa nama<br>**TJ** Apa yang terjadi sesudah Lapor Aman dikirim<br>**PR** Ajak satu teman ke toilet bareng waktu istirahat<br>**RN** Kapan kamu pernah minta tolong dan berhasil? | **SK** Anak memohon "Jangan bilang ke sekolah"<br>**SK** Guru BK menghubungi soal kejadian di toilet<br>**PR** Sepakati dengan {anak}: kabar sulit boleh disampaikan kapan saja<br>**TJ** Bekerja sama dengan sekolah sesudah laporan<br>**RN** Apa yang Ibu harapkan dari sekolah saat anak melapor?<br>**NB** Rahasia yang boleh dan yang nggak boleh disimpan |
| 22 | **MP** Ditahan di gudang olahraga (tingkat 2, Panggil wajib)<br>**SK** Video "prank" kunci pintu<br>**PR** Simpan Lapor Aman di layar utama HP<br>**RN** Kalau kamu yang terkunci, kamu pengin temanmu ngapain? | **SK** Anak ternyata ikut mengunci temannya (Bu Wati dan Rafi)<br>**SK** Orang tua lain minta ikut menekan sekolah<br>**PR** Main peran: anak melaporkan kejadian ke guru<br>**PR** Tanya lagi besok setelah anak bercerita<br>**RN** Apa yang membuat {anak} percaya pada Ibu?<br>**NB** Prank yang lucu dan yang menyakiti |

#### Unggulan remaja · Misi Penolong "Pintu toilet yang diganjal"

| Kolom | Isi |
|---|---|
| Id | `mp-toilet-dara-1` |
| Tingkat | 1 |
| Catatan isi | Isinya anak yang dikunci di toilet. |
| Judul | Pintu toilet yang diganjal |
| Ket | Kamu dengar ketukan dari dalam. Pilih cara nolong yang aman. |
| Panel 1 | Jam istirahat hampir habis. Lorong ke toilet sepi. |
| Panel 2 | Dari dalam ada yang mengetuk. "Buka dong, plis." Pintunya diganjal sapu dari luar. |
| Panel 3 | Mita bersandar di pintu. "Bercanda doang, jangan lebay." Dua temannya menghalangi jalan. |
| Cek aman | Cek dulu: ada yang terkunci dan bisa panik, mereka bertiga, dan kamu sendirian. Panggil orang dewasa, lalu temani Dara. |
| Wajib | Panggil, Temani |
| Salah satu | (tidak ada) |
| Syarat di layar | "Panggil orang dewasa" (Panggil) · "Temani Dara" (Temani) |

| Jurus | Contoh kalimat | Akibat |
|---|---|---|
| Alihkan | "Bu Sekar mau ke sini." | Mita dan temannya pergi, tapi pintunya masih terganjal. Dara butuh orang dewasa. |
| Bicara | "Buka, nggak lucu." | Mita malah tertawa. Sendirian melawan bertiga, bicara belum cukup. |
| Panggil | Lari ke Pak Darto | Pak Darto membuka pintu. Guru piket bicara dengan Mita dan temannya. |
| Simpan bukti | | Nggak perlu foto pintunya. Yang dibutuhkan sekarang orang dewasa. |
| Temani | "Mau aku temani ke UKS atau ke kelas?" | Kamu menunggu Dara keluar. Tangannya masih gemetar, tapi ia nggak sendirian. |

| Pilihan tidak aman | Alasan |
|---|---|
| Dorong Mita supaya minggir | Lantai toilet licin. Ada yang bisa jatuh, dan kamu ikut kena masalah. |
| Rekam Dara saat keluar | Dara malu dua kali. |
| Pergi aja, nanti juga dibuka | Dara bisa terkunci sampai jam pulang dan mengira nggak ada yang peduli. |

| Kolom | Isi |
|---|---|
| Suara korban | Tolong jangan cuma lewat. |
| Pemulihan | Mita mengira itu lelucon. Setelah ngobrol dengan Guru BK, ia minta maaf ke Dara dan ikut membuat poster "Toilet aman". Dara boleh memilih belum mau ngobrol dengan Mita. |
| Refleksi | Tempat mana di sekolahmu yang paling jarang dilewati guru? |
| Tombol | Panggil orang dewasa, lalu temani Dara |

**Panggung:** latar `lorong` depan toilet (bukan bilik). Pintu sebagai benda di `tengah`, Dara tidak terlihat sampai pintu dibuka. Mita `kiri`, jumlah 3 (ketawa). Pak Darto `pojok_kanan`. Kamu `depan`. Reaksi Panggil: Pak Darto `geser` ke tengah, Mita kaget, pintu terbuka, Dara muncul (sedih lalu biasa). Butuh dukungan benda `pintu` di panggung, usulan baru.

> **Catatan copy.** Kalimat Mita "jangan lebay" dipasang di panel 3 supaya Studi Kasus minggu 19 ("Bercanda doang, jangan lebay") langsung tersambung. Suara korban dipendekkan menjadi empat kata karena adegannya paling tegang di seluruh kurikulum.

#### Unggulan orang tua · Studi Kasus "Menahan ke toilet sampai pulang"

| Kolom | Isi |
|---|---|
| Id | `sk-ortu-toilet-menahan` |
| Usia anak | TK, SD |
| Peran anak | korban (tokoh fiksi: Bu Sari dan Dimas) |
| Tujuan | O3.1, O3.2 |
| Kasus | Dua minggu ini Dimas selalu langsung ke kamar mandi begitu sampai rumah. Bu Sari baru tahu ia menahan buang air sejak pagi. Saat ditanya, Dimas bilang, "Toilet sekolah serem." |
| Pertanyaan | Apa yang sebaiknya Bu Sari lakukan? |

| Pilihan | Tepat | Alasan |
|---|:-:|---|
| Bertanya pelan apa yang membuat toilet terasa seram, mendengarkan sampai selesai, lalu bersama Dimas mengabari wali kelas lewat Lapor Aman. | ya | Bu Sari percaya dulu pada cerita Dimas, lalu mengajaknya ikut melapor, sehingga Dimas tahu ia tidak sendirian. |
| "Masa anak laki-laki takut toilet?" | | Dimas merasa diejek di rumah juga, lalu berhenti bercerita. |
| Menyuruh Dimas minum lebih sedikit supaya tidak perlu ke toilet. | | Masalahnya bukan minumnya. Menahan buang air juga tidak baik untuk tubuh, dan penyebabnya belum ditangani. |
| Datang ke sekolah besok dan memeriksa toilet sendiri. | | Niatnya baik, tapi pengawasan di sekolah wewenang sekolah. Kabari wali kelas supaya penjagaan diatur. |

| Kolom | Isi |
|---|---|
| Bekal kalimat | "Kamu nggak salah. Kita kasih tahu sekolah bareng, ya." |

---

### Unit 6 · Tangga belakang

**Musim 3 Suarakan, minggu 23 sampai 26.** Bayangan Si Bungkam, penjaga Siaga.

| | |
|---|---|
| Kejadian inti | Raihan dipalak Kak Rendi setiap hari di tangga belakang, lalu diancam supaya tidak bercerita |
| Tema | `ancaman_diam` |
| Tujuan remaja | R3.2, R3.3, R3.4 |
| Tujuan orang tua | O3.3, O3.4 |
| Pesan kunci remaja | 1. Ngadu itu supaya orang kena masalah. Lapor itu supaya orang aman. 2. Ancaman "jangan bilang siapa-siapa" justru tanda kamu harus bilang ke orang dewasa. 3. Lapor Aman bisa tanpa nama. |
| Pesan kunci orang tua | 1. Uang jajan yang selalu habis atau barang yang hilang bisa jadi tanda pemalakan. 2. Bila anak ternyata pelaku, tetap tenang dan cari tahu alasannya. 3. Pemulihan bersama sekolah lebih berguna daripada hukuman yang mempermalukan. |
| Garis merah | Ancaman disebut tanpa rincian kekerasan ("aku bakal dicari"), tidak ada senjata |

**Rencana empat minggu**

| Minggu | Remaja | Orang tua |
|---|---|---|
| 23 | **SK** Ngadu atau minta tolong?<br>**TJ** Bedanya ngadu dan lapor<br>**PR** Tulis bedanya ngadu dan lapor dengan kata-katamu<br>**RN** Pernah takut dianggap tukang ngadu? | **SK** Uang jajan habis, barang sering hilang<br>**SK** Anak tiba-tiba minta uang lebih<br>**PR** Tanya "Uang jajanmu tadi buat apa aja?" tanpa curiga<br>**TJ** Tanda pemalakan yang sering terlewat<br>**RN** Bagaimana Ibu biasa bereaksi saat anak minta uang lebih?<br>**NB** Ngadu atau minta tolong? |
| 24 | **MP** Rahasia Raihan (lengkap)<br>**SK** "Jangan bilang siapa-siapa ya"<br>**PR** Catat tiga orang dewasa yang kamu percaya<br>**RN** Rahasia mana yang boleh disimpan? | **MP** {anak} dititipi rahasia temannya yang diancam<br>**SK** Anak minta "jangan bilang Ayah"<br>**PR** Latih "Ini bukan rahasia yang harus dijaga" bersama {anak}<br>**PR** Buat daftar orang dewasa yang dipercaya bersama {anak}<br>**RN** Rahasia apa yang dulu Ibu simpan sendirian?<br>**NB** Rahasia baik dan rahasia buruk |
| 25 | **SK** Bukti yang membantu<br>**TJ** Simpan bukti: catat kapan, di mana, siapa<br>**PR** Tunggu temanmu di tempat rawan sepulang sekolah<br>**RN** Apa yang kamu rasakan sesudah membantu seseorang? | **SK** Kabar dari sekolah: anak Bapak memalak adik kelas (Bu Wati dan Rafi) (lengkap)<br>**SK** Anak marah karena laporannya "nggak ditindaklanjuti"<br>**PR** Tanya sekolah tahap laporan lewat Laporanku<br>**TJ** Saat anak menjadi pelaku<br>**RN** Bagaimana Ibu memisahkan marah pada perbuatan dan sayang pada anak?<br>**NB** Kalau kita salah, gimana memperbaikinya? |
| 26 | **MP** Ancaman lewat pesan pribadi (tingkat 2)<br>**SK** Pelaku minta maaf, korban belum siap<br>**PR** Kirim Lapor Aman latihan (mode coba)<br>**RN** Kenapa korban boleh belum siap memaafkan? | **SK** Orang tua pelaku menghubungi langsung<br>**SK** Anak korban tidak mau masuk sekolah<br>**PR** Ikuti satu pertemuan atau pesan dari sekolah sampai selesai<br>**PR** Puji anak yang sudah berani bercerita<br>**RN** Apa yang berubah sejak {anak} lebih sering bercerita?<br>**NB** Minta maaf yang sungguh-sungguh |

#### Unggulan remaja · Misi Penolong "Rahasia Raihan"

Misi Penolong yang berbeda: kejadiannya sudah lewat, dan yang ditolong adalah teman yang baru bercerita.

| Kolom | Isi |
|---|---|
| Id | `mp-tangga-raihan-1` |
| Tingkat | 1 |
| Catatan isi | Isinya pemalakan dan ancaman. |
| Judul | Rahasia Raihan |
| Ket | Raihan cuma cerita ke kamu. Pilih cara nolong yang aman. |
| Panel 1 | Pulang sekolah. Raihan duduk di tangga belakang, nggak jajan lagi hari ini. |
| Panel 2 | "Uangku diminta Kak Rendi tiap hari. Katanya kalau aku cerita, aku bakal dicari." |
| Panel 3 | "Jangan bilang siapa-siapa ya. Plis." Raihan kelihatan takut. |
| Cek aman | Cek dulu: Kak Rendi kelas 9 dan mengancam. Ini bukan buat dihadapi sendiri. Orang dewasa harus tahu. |
| Wajib | Panggil, Temani |
| Salah satu | (tidak ada). Simpan bukti dianjurkan |
| Syarat di layar | "Lapor bareng Raihan" (Panggil) · "Temani Raihan" (Temani) |

| Jurus | Contoh kalimat | Akibat |
|---|---|---|
| Alihkan | | Nggak ada kejadian yang perlu dipecah sekarang. Raihan butuh ditemani dan dibantu cerita. |
| Bicara | Mendatangi Kak Rendi | Kalau kamu datangi sendirian, kamu dan Raihan bisa jadi sasaran. Serahkan ke orang dewasa. |
| Panggil | "Kita lapor bareng, bisa tanpa nama." | Kalian kirim Lapor Aman dari HP-mu. Raihan menarik napas panjang. |
| Simpan bukti | "Kita catat dulu, ya." | Kamu bantu Raihan mencatat kapan, di mana, dan berapa. Laporannya jadi lebih jelas. |
| Temani | "Besok pulang bareng aku." | Raihan mengangguk. Ia nggak sendirian lagi. |

| Pilihan tidak aman | Alasan |
|---|---|
| Janji nggak bilang siapa-siapa | Rahasia yang bikin teman terus disakiti bukan rahasia yang harus dijaga. |
| Kumpulkan teman buat nyerang Kak Rendi | Bisa ada yang terluka, dan masalahnya jadi perkelahian. |
| Ceritain ke grup kelas | Raihan malu, kabarnya menyebar, dan Kak Rendi bisa membalas. |

| Kolom | Isi |
|---|---|
| Suara korban | Aku kira lapor itu ngadu. Ternyata lapor itu minta tolong. |
| Pemulihan | Guru BK bicara dengan Kak Rendi dan orang tuanya. Uang jajan Kak Rendi sendiri ternyata sering dipotong di rumah, dan ia malu bercerita. Ia mengembalikan uang Raihan. Tangga belakang sekarang dijaga, dan ada kotak cerita di bawahnya. |
| Refleksi | Apa bedanya ngadu sama minta tolong, menurutmu? |
| Tombol | Lapor bareng Raihan, lalu temani dia |

**Panggung:** latar `tangga`. Raihan `tengah` (sedih, usulan `menunduk`). Kamu `depan_kiri`. Bayangan Si Bungkam di latar, mengecil saat Panggil dipakai. Tidak ada pelaku di panggung. Reaksi Panggil dan Simpan bukti: panggung `layar_ponsel` kecil menampilkan formulir Lapor Aman (usulan).

> **Catatan copy.** Suara korban memakai pola "Aku kira... Ternyata..." supaya pesan kunci 1 keluar dari mulut korban, bukan dari ceramah. Pilihan tidak aman pertama ("janji nggak bilang") paling mungkin dipilih remaja yang setia kawan, jadi alasannya ditulis tanpa menyalahkan kesetiaan itu.

#### Unggulan orang tua · Studi Kasus "Kabar dari sekolah: Rafi memalak adik kelas"

| Kolom | Isi |
|---|---|
| Id | `sk-ortu-tangga-anak-pelaku` |
| Usia anak | SMP |
| Peran anak | pelaku (tokoh fiksi: Bu Wati dan Rafi) |
| Tujuan | O3.3, O3.2 |
| Kasus | Wali kelas mengabari: Rafi tercatat beberapa kali meminta uang adik kelas di tangga belakang. Bu Wati teringat, beberapa minggu ini Rafi lebih sering membeli voucher gim. |
| Pertanyaan | Apa langkah pertama Bu Wati? |

| Pilihan | Tepat | Alasan |
|---|:-:|---|
| Menunggu suasana tenang, bertanya pada Rafi apa yang terjadi dan apa alasannya tanpa membentak, lalu menyepakati pertemuan dengan sekolah. | ya | Rafi lebih mungkin jujur saat tidak diserang. Alasannya penting untuk pemulihan, dan sekolah ikut menengahi. |
| Membalas wali kelas, "Anak saya tidak mungkin begitu." | | Rafi belajar bahwa perbuatannya tidak punya akibat, dan kerja sama dengan sekolah terputus. |
| Menghukum Rafi di depan adik-adiknya supaya jera. | | Dipermalukan membuat anak defensif, dan alasan di balik perbuatannya tidak pernah terungkap. |
| Mengganti uang adik kelas itu diam-diam dan menganggap selesai. | | Kerugiannya tertutup, tapi Rafi tidak belajar apa-apa, dan adik kelas itu belum tentu merasa aman. |

| Kolom | Isi |
|---|---|
| Bekal kalimat | "Ibu marah sama perbuatannya, bukan sama kamu. Ceritakan dari awal." |

> **Catatan copy.** Kasus ini paling berat bagi orang tua, jadi pilihan tepat ditulis sebagai urutan tiga langkah yang tenang (tunggu, tanya, sepakati), bukan kalimat moral. Detail voucher gim membantu orang tua melihat bahwa tanda pelaku juga ada di rumah.

---

### Unit 7 · Ruang kelas

**Musim 4 Jaga, minggu 28 sampai 31.** Bayangan Si Gelisah, penjaga Teduh.

| | |
|---|---|
| Kejadian inti | Laila salah menjawab di papan tulis. Riko menirukan suaranya yang gemetar, separuh kelas tertawa |
| Tema | `ejekan_kelas`, `emosi_anak` |
| Tujuan remaja | R4.1, R4.2 |
| Tujuan orang tua | O4.1 |
| Pesan kunci remaja | 1. Salah jawab itu bagian dari belajar, bukan bahan tontonan. 2. Tarik napas empat hitungan sebelum bereaksi. 3. "Udah, nggak lucu" dari satu orang bisa bikin satu kelas diam. |
| Pesan kunci orang tua | 1. Tekanan ujian paling ringan saat anak tahu nilainya bukan ukuran sayang orang tua. 2. Tanya perasaannya, bukan cuma nilainya. 3. Ajari cara menenangkan diri saat suasana tenang, bukan saat panik. |
| Garis merah | Tidak memakai kata klinis untuk cemas. Tidak membandingkan nilai antaranak |

**Rencana empat minggu**

| Minggu | Remaja | Orang tua |
|---|---|---|
| 28 | **SK** Ditirukan waktu nangis<br>**TJ** Napas empat hitungan<br>**PR** Coba napas empat hitungan sebelum ulangan<br>**RN** Apa yang biasanya kamu lakukan biar tenang waktu deg-degan? | **SK** Nilai ulangan di bawah KKM (lengkap)<br>**SK** "Kakak dulu nilainya bagus terus"<br>**PR** Tanya "Bagian mana yang paling bikin deg-degan?"<br>**TJ** Cemas ujian: tanda dan cara menemani<br>**RN** Kalimat apa yang dulu menenangkan Ibu sebelum ujian?<br>**NB** Cara kita masing-masing menenangkan diri |
| 29 | **MP** Laila salah jawab (lengkap)<br>**SK** Julukan gara-gara salah jawab<br>**PR** Tawari belajar bareng teman yang kesulitan<br>**RN** Kapan kamu pernah salah dan ada yang bikin kamu tenang? | **MP** {anak} cerita temannya ditertawakan di kelas<br>**SK** Anak tidak mau maju ke depan kelas<br>**PR** Latih napas empat hitungan bersama {anak}<br>**PR** Ganti "Berapa nilainya?" dengan "Gimana rasanya?"<br>**RN** Apa yang Ibu lakukan saat {anak} gagal?<br>**NB** Salah yang paling kita ingat |
| 30 | **SK** Sudut tenang: kabur atau istirahat?<br>**TJ** Perasaan bukan kelemahan<br>**PR** Tulis satu kalimat penyemangat buat diri sendiri<br>**RN** Perasaan apa yang paling sering kamu rasakan minggu ini? | **SK** Anak begadang belajar dan sakit kepala<br>**SK** Anak menangis karena takut mengecewakan<br>**PR** Buat jadwal istirahat belajar bersama<br>**TJ** Memuji usaha, bukan hanya hasil<br>**RN** Apa arti nilai bagus bagi Ibu?<br>**NB** Kalau nilai jelek, kita takut apa? |
| 31 | **MP** Grup belajar yang meninggalkan satu orang (tingkat 2)<br>**SK** Contekan dan ancaman "nanti kubilangin"<br>**PR** Ajak satu teman istirahat sejenak waktu belajar<br>**RN** Apa yang kamu butuhkan dari teman waktu ujian? | **SK** Anak ikut menertawakan teman yang salah jawab (Pak Hendra dan Salsa)<br>**SK** Orang tua lain membandingkan nilai di grup<br>**PR** Sepakati "tidak membahas nilai saat makan malam"<br>**PR** Tulis pesan penyemangat di kotak bekal<br>**RN** Bagaimana Ibu ingin {anak} mengingat masa ujiannya?<br>**NB** Liburan nanti mau ngapain bareng? |

#### Unggulan remaja · Misi Penolong "Laila salah jawab"

| Kolom | Isi |
|---|---|
| Id | `mp-kelas-laila-1` |
| Tingkat | 1 |
| Catatan isi | Isinya ditertawakan dan ditirukan di kelas. |
| Judul | Laila salah jawab |
| Ket | Kamu sekelas dengannya. Pilih cara nolong yang aman. |
| Panel 1 | Pelajaran matematika. Laila maju mengerjakan soal di papan. |
| Panel 2 | Jawabannya salah. Riko menirukan suaranya yang gemetar, "Hiks, aku nggak bisa." Separuh kelas ketawa. |
| Panel 3 | Mata Laila berkaca-kaca. Bu guru sedang menulis di meja dan belum sadar. |
| Cek aman | Cek dulu: nggak ada yang terluka, Riko seangkatan, dan ada guru di kelas. Tarik napas, lalu pilih jurus. |
| Wajib | Temani |
| Salah satu | Alihkan, Bicara, Panggil |
| Syarat di layar | "Hentikan tawanya" (Alihkan, Bicara, Panggil) · "Temani Laila" (Temani) |

| Jurus | Contoh kalimat | Akibat |
|---|---|---|
| Alihkan | "Bu, saya juga bingung soal yang ini." | Perhatian kelas pindah ke soal. Laila bisa kembali ke bangkunya. |
| Bicara | "Udah, nggak lucu." | Kamu bilang pelan tapi jelas. Teman sebangkumu mengangguk. Tawa berhenti. |
| Panggil | Angkat tangan, panggil Bu guru | Bu guru menoleh dan mengingatkan kelas. Riko diam. |
| Simpan bukti | | Nggak ada yang perlu disimpan. Jurus ini buat kejadian di HP. |
| Temani | "Soal tadi emang susah. Belajar bareng, yuk." | Sesudah kelas kamu menghampiri Laila. Ia mengusap matanya dan tersenyum kecil. |

| Pilihan tidak aman | Alasan |
|---|---|
| Ikut ketawa biar suasana cair | Laila makin malu, dan Riko merasa leluconnya berhasil. |
| Tirukan Riko balik | Kabutnya cuma pindah ke Riko. |
| Bisikin Laila, "Jangan nangis, nanti makin diketawain." | Laila merasa perasaannya yang salah, padahal yang salah perbuatan Riko. |

| Kolom | Isi |
|---|---|
| Suara korban | Aku cuma pengin salah tanpa ditonton. |
| Pemulihan | Riko kira itu cuma bercanda. Saat diajak membayangkan dirinya di depan kelas, ia diam lama. Sesudah pelajaran ia minta maaf ke Laila. |
| Refleksi | Apa yang biasanya kamu lakukan biar tenang waktu deg-degan? |
| Tombol | Hentikan tawanya, lalu temani Laila |

**Panggung:** latar `kelas`. Laila `tengah` dekat papan (sedih). Riko `kiri` (ketawa). Penyorak `kanan` dan `belakang`, jumlah 3 (ketawa). Teman sebangku `depan_kanan` (ragu). Bu guru `pojok_kiri` (biasa, membelakangi). Kamu `depan`. Butuh variasi ekspresi `biasa` dengan pose membelakangi untuk Bu guru (usulan).

> **Catatan copy.** Contoh Alihkan "saya juga bingung soal yang ini" sengaja memakai pengakuan diri sendiri. Remaja melihat bahwa menolong bisa sesederhana menanggung sedikit malu bersama.

#### Unggulan orang tua · Studi Kasus "Nilai ulangan di bawah KKM"

| Kolom | Isi |
|---|---|
| Id | `sk-ortu-kelas-nilai-kkm` |
| Usia anak | SD, SMP, SMA |
| Peran anak | umum (`{anak}` boleh) |
| Tujuan | O4.1 |
| Kasus | {anak} menunjukkan ulangan matematika bernilai 55 dengan wajah tegang. "Aku udah belajar, Bu. Tapi pas ujian kepalaku kosong." |
| Pertanyaan | Tanggapan mana yang paling membantu? |

| Pilihan | Tepat | Alasan |
|---|:-:|---|
| "Kepala kosong waktu ujian itu bikin panik, ya. Kita lihat bareng bagian mana yang bikin bingung." | ya | Perasaannya dinamai dulu, lalu nilainya dibahas sebagai bahan belajar, bukan vonis. |
| "Kurang belajar itu namanya." | | Anak yang sudah berusaha merasa tidak dipercaya, dan cemasnya bertambah di ujian berikutnya. |
| "Nggak apa-apa, nilai nggak penting." | | Niatnya menenangkan, tapi anak tetap tidak tahu cara menghadapi panik. |
| Langsung mendaftarkan les tambahan tiga kali seminggu. | | Sumber masalahnya belum jelas. Jadwal yang makin padat bisa menambah tekanan. |

| Kolom | Isi |
|---|---|
| Bekal kalimat | "Tarik napas bareng: empat hitungan masuk, empat hitungan keluar." |

---

### Unit 8 · Grup kelas

**Musim 4 Jaga, minggu 32 sampai 35.** Bayangan Si Rahasia, penjaga Gema. Panggung jenis `layar_ponsel`.

| | |
|---|---|
| Kejadian inti | Akun tanpa nama mengirim foto Wulan yang diedit ke grup kelas. Stiker tawa berdatangan, fotonya diteruskan ke grup lain |
| Tema | `perundungan_daring`, `pengasuhan_digital` |
| Tujuan remaja | R4.3, R4.4, R4.5 |
| Tujuan orang tua | O4.2, O4.3, O4.4 |
| Pesan kunci remaja | 1. Jangan teruskan. Tiap terusan menambah orang yang melihat. 2. Simpan bukti, jangan sebar. Serahkan lewat Lapor Aman. 3. Stiker tawa juga ikut menyoraki. |
| Pesan kunci orang tua | 1. Anak lebih mau cerita soal HP kalau tahu HP-nya tidak langsung disita. 2. Buat kesepakatan gawai bersama, bukan aturan sepihak. 3. Di grup orang tua, jangan teruskan foto anak lain. |
| Garis merah | Foto yang diedit hanya "dibuat lucu" (wajah, latar). Tidak ada foto pribadi, tubuh, atau pakaian. Topik foto intim tidak masuk gim (bab 7) |

**Rencana empat minggu**

| Minggu | Remaja | Orang tua |
|---|---|---|
| 32 | **SK** Cuma kirim stiker<br>**TJ** Jejak digital: yang terkirim susah ditarik<br>**PR** Cek pengaturan privasi akunmu<br>**RN** Pernah nyesel kirim sesuatu? | **SK** Ponsel disita, anak berhenti cerita<br>**SK** Anak tidak mau lepas HP saat makan<br>**PR** Tanya "Grup kelasmu lagi ramai soal apa?"<br>**TJ** Perundungan daring: tanda dan langkah<br>**RN** Kebiasaan HP Ibu yang ditiru {anak}<br>**NB** Aplikasi favorit kita masing-masing |
| 33 | **MP** Foto Wulan di grup (lengkap)<br>**SK** Teruskan sambil bilang "kasihan"?<br>**PR** Keluar dari satu obrolan yang suka mengejek<br>**RN** Sebelum kirim sesuatu, apa yang bisa kamu tanyakan ke diri sendiri? | **MP** {anak} melihat foto temannya disebar<br>**SK** Anak ikut menertawakan di grup (Pak Hendra dan Salsa) (lengkap)<br>**PR** Buat kesepakatan gawai keluarga bersama {anak}<br>**PR** Latih cara menyimpan tangkapan layar tanpa menyebar<br>**RN** Aturan gawai mana yang paling sulit Ibu jalankan sendiri?<br>**NB** Aturan HP yang adil buat semua |
| 34 | **SK** Akun tanpa nama<br>**TJ** Simpan bukti di HP: langkah demi langkah<br>**PR** Tulis satu pesan dukungan buat teman yang lagi diejek<br>**RN** Apa bedanya ngobrol langsung dan lewat chat? | **SK** Foto anak lain beredar di grup orang tua<br>**SK** Anak menerima pesan tidak menyenangkan malam hari<br>**PR** Sepakati jam HP istirahat di malam hari<br>**TJ** Menjaga grup orang tua tetap aman<br>**RN** Apa yang Ibu lakukan saat menerima kabar heboh di grup?<br>**NB** Pesan yang bikin kita senang dan sedih |
| 35 | **MP** Dikeluarkan dari grup (tingkat 2, pemulihan pelaku)<br>**SK** Pelaku minta maaf lewat chat<br>**PR** Ajak teman bikin aturan grup kelas<br>**RN** Apa yang ingin kamu jaga selama libur? | **SK** Anak dikeluarkan dari grup kelas (Bu Sari dan Dimas)<br>**SK** Libur panjang: anak seharian di kamar<br>**PR** Rencanakan satu kegiatan libur tanpa layar<br>**PR** Tanya lagi kabar teman-teman {anak} selama libur<br>**RN** Kebiasaan bercerita apa yang ingin Ibu jaga selama libur?<br>**NB** Rencana libur kita |

#### Unggulan remaja · Misi Penolong "Foto Wulan di grup"

| Kolom | Isi |
|---|---|
| Id | `mp-grup-wulan-1` |
| Tingkat | 2 (ruang digital) |
| Catatan isi | Isinya foto yang diedit dan disebar di grup. |
| Judul | Foto Wulan di grup |
| Ket | Kamu ada di grup itu. Pilih cara nolong yang aman. |
| Panel 1 | Malam Minggu. Grup kelas 8B tiba-tiba ramai. |
| Panel 2 | Akun tanpa nama mengirim foto Wulan yang diedit jadi lucu. Belasan stiker tawa menyusul. |
| Panel 3 | Wulan keluar dari grup. Beberapa anak meneruskan fotonya ke grup lain. |
| Cek aman | Cek dulu: kamu aman di rumah, tapi fotonya terus menyebar. Jangan ikut meneruskan. Simpan bukti, lalu kabari orang dewasa. |
| Wajib | Simpan bukti, Panggil |
| Salah satu | Temani, Bicara |
| Syarat di layar | "Simpan bukti dan lapor" (Simpan bukti, Panggil) · "Dukung Wulan" (Temani, Bicara) |

| Jurus | Contoh kalimat | Akibat |
|---|---|---|
| Alihkan | Kirim topik lain ke grup | Obrolan sempat pindah, tapi fotonya masih ada di sana. |
| Bicara | "Hapus fotonya. Ini nggak lucu." | Dua teman ikut setuju. Stiker berhenti. |
| Panggil | Kirim Lapor Aman, lalu kasih tahu ibumu | Laporan masuk ke Guru BK bersama tangkapan layar. |
| Simpan bukti | Screenshot pesan dan nama akunnya | Kamu simpan tanpa meneruskan ke siapa pun. |
| Temani | "Aku lihat. Aku udah lapor. Kamu nggak sendirian." | Wulan membalas satu kata: "Makasih." |

| Pilihan tidak aman | Alasan |
|---|---|
| Kirim stiker tawa biar nggak dianggap sok suci | Stiker tawa ikut menyoraki, dan Wulan melihat namamu di sana. |
| Teruskan ke grup lain sambil bilang "kasihan" | Niatnya simpati, tapi fotonya dilihat lebih banyak orang. |
| Cari tahu pemilik akun lalu umumkan di grup | Bisa salah orang, dan grup jadi ajang menghakimi. Serahkan ke sekolah. |

| Kolom | Isi |
|---|---|
| Suara korban | Tolong jangan diteruskan. Bilang ke aku kalau kamu lihat. |
| Pemulihan | Akun itu ternyata milik Riko. Bersama Guru BK ia menghapus fotonya, minta maaf, dan belajar soal jejak digital. Wulan memilih sendiri kapan siap masuk grup lagi. |
| Refleksi | Sebelum kirim sesuatu ke grup, apa yang bisa kamu tanyakan ke diri sendiri? |
| Tombol | Simpan bukti dan lapor, lalu dukung Wulan |

**Panggung:** jenis `layar_ponsel`. Pesan berurutan: akun tanpa nama (foto disamarkan, tidak pernah menampilkan wajah), deretan stiker tawa dari beberapa nama, notifikasi "Wulan keluar". Reaksi Bicara: pesan pemain muncul, dua balasan "setuju", stiker berhenti. Reaksi Temani: pindah ke obrolan pribadi dengan Wulan. Seluruh panggung ini kata kerja usulan.

> **Catatan copy.** Pilihan tidak aman "biar nggak dianggap sok suci" memakai alasan yang memang sering terlintas di kepala remaja. Menyebutnya terang-terangan membuat pemain merasa dimengerti, lalu alasannya mematahkan kekhawatiran itu dengan akibat yang konkret ("Wulan melihat namamu di sana").

#### Unggulan orang tua · Studi Kasus "Salsa ikut menertawakan di grup"

Versi JSON dari Studi Kasus `studi-grup` di prototipe, dengan tokoh diganti keluarga fiksi (Pedoman 4.5).

| Kolom | Isi |
|---|---|
| Id | `sk-ortu-grup-ikut-tertawa` |
| Usia anak | SMP, SMA |
| Peran anak | pelaku atau penyorak (tokoh fiksi: Pak Hendra dan Salsa) |
| Tujuan | O4.2, O3.3 |
| Kasus | Ada foto teman Salsa yang diedit jadi lucu di grup kelas. Salsa membalas dengan stiker tertawa. Saat Pak Hendra bertanya, ia bilang, "Semua juga ketawa, Yah." |
| Pertanyaan | Respons mana yang paling membekali Salsa? |

| Pilihan | Tepat | Alasan |
|---|:-:|---|
| Mengajak Salsa membayangkan perasaan temannya, lalu membicarakan apa yang bisa ia lakukan sekarang. | ya | Salsa belajar empati dan langkah nyata: berhenti ikut, menghapus balasannya, dan menyapa temannya. |
| Menyita ponselnya seminggu tanpa penjelasan. | | Hukuman tanpa percakapan tidak mengajarkan apa pun, dan Salsa jadi menyembunyikan hal serupa. |
| "Biarin, cuma bercanda antarteman." | | Bagi yang difoto, itu bisa menyakitkan. Ikut tertawa membuat perundungan terasa biasa. |
| Memarahi Salsa di depan adiknya. | | Dipermalukan membuat anak defensif. Bicarakan berdua dengan tenang. |

| Kolom | Isi |
|---|---|
| Bekal kalimat | "Kalau fotomu yang diedit begitu, kamu mau teman-temanmu ngapain?" |

---

## 5. Gaya copy

Bab ini menerapkan prinsip copywriting ke konten psikoedukasi. Tujuannya bukan menjual, tetapi membuat pemain **paham dalam satu kali baca dan tahu apa yang harus dilakukan**.

### 5.1 Tujuh prinsip

| Prinsip | Artinya di gim ini | Sebelum | Sesudah |
|---|---|---|---|
| Jelas dulu, baru menarik | Pemain membaca di sela istirahat, di layar kecil. Satu kali baca harus paham | "Jadilah cahaya bagi sahabatmu yang sedang redup." | "Ajak satu teman yang sering sendirian makan bareng." |
| Tunjukkan akibat, bukan pujian | Ganjaran terbaik adalah melihat korban lega | "Hebat, kamu pahlawan sejati." | "Nia duduk bareng kamu. Ia senyum kecil." |
| Spesifik | Nama, tempat, jam, angka kecil yang nyata | "Seseorang dirundung di sekolah." | "Jam istirahat. Nia bawa nampan ke meja tengah." |
| Bahasa pemain | Kata yang dipakai remaja dan orang tua sendiri (5.3) | "Lakukan intervensi sebagai bystander." | "Kamu lihat kejadiannya. Pilih cara nolong yang aman." |
| Satu gagasan per kartu | Satu misi, satu perilaku. Satu panel, satu kejadian | Misi yang mengajarkan lapor, empati, dan jejak digital sekaligus | "Simpan bukti, jangan sebar." |
| Tombol = kata kerja + hasil | Pemain tahu apa yang terjadi bila menekan | "Lanjut" | "Panggil orang dewasa, lalu temani Fajar" |
| Jujur | Tidak ada statistik karangan, testimoni palsu, atau janji yang tidak bisa ditepati | "9 dari 10 anak pernah dirundung." | (tidak ditulis tanpa sumber yang disetujui tim keilmuan) |

Aturan tambahan:
- **Tanpa tanda seru.** Tenang lebih meyakinkan daripada keras.
- **Pertanyaan sebagai pembuka.** Topik Ngobrol Berdua dan Renungkan dibuka dengan pertanyaan yang bisa dijawab dari pengalaman sendiri ("Pernah lihat teman makan sendirian?").
- **Pilihan keliru yang masuk akal.** Pilihan keliru ditulis dari kalimat yang memang sering diucapkan atau dipikirkan pemain. Pembaca harus bisa mengenali dirinya di sana tanpa merasa bodoh.
- **Alasan, bukan ceramah.** Alasan pilihan keliru menyebut akibat konkret, bukan nilai moral ("Dimas belajar bahwa julukan itu pantas ia terima", bukan "Itu sikap yang tidak baik").

### 5.2 Rumus judul

| Rumus | Dipakai untuk | Contoh |
|---|---|---|
| Nama + kejadian | Misi Penolong, Studi Kasus | Nia diusir dari meja · Rahasia Raihan |
| Kutipan yang sering terdengar | Studi Kasus "bercanda atau bukan" | "Bercanda doang, jangan lebay" · "Dulu kami juga digituin" |
| Kata kerja + sasaran | Praktikkan | Ajak yang sendirian · Sapa satu adik kelas |
| Pertanyaan pribadi | Renungkan, Ngobrol Berdua | Kapan kamu ngerasa diterima? · Pernah pura-pura nggak lihat? |
| Konsep dalam kata sehari-hari | Tonton dan Jawab | Bedanya ngadu dan lapor · Napas empat hitungan |

Judul paling banyak 40 karakter (Pedoman 8.8). Tidak memakai titik dua kecuali di judul adegan sistem ("Misi Penolong · Kantin").

### 5.3 Bank kata

| Makna | Remaja | Orang tua | Hindari di keduanya |
|---|---|---|---|
| Menolong | nolong, bantuin | membantu, mendampingi | intervensi |
| Yang melihat | yang lihat, penonton | anak yang melihat | bystander, saksi |
| Pelaku | (sebut namanya) | anak yang merundung | si jahat, pembully |
| Melapor | lapor, kasih tahu | mengabari, melapor | mengadu, eskalasi |
| Perasaan buruk | nggak enak, takut, malu, deg-degan | sedih, cemas, takut, malu | trauma, depresi, gangguan |
| Bercanda | bercanda, iseng | bercanda | |
| Sulit diam | susah diam, nggak bisa diam | sulit diam | hiperaktif, ADHD |
| Tidak | nggak | tidak | |
| Sudah | udah | sudah | |
| Bersama | bareng | bersama | |

### 5.4 Alternatif nama dan kalimat kunci

Untuk diputuskan tim Fammi. Pilihan pertama adalah rekomendasi.

**Nama empat musim**

| Opsi | Nama | Alasan |
|---|---|---|
| A (rekomendasi) | Kenali · Tolong · Suarakan · Jaga | Empat kata kerja pendek. Urutannya mengikuti lima tahap penonton dan mudah diingat remaja maupun orang tua |
| B | Lihat · Dekati · Bersuara · Lindungi | Lebih puitis. Tapi "Dekati" bisa terbaca sebagai mendekati pelaku |
| C | Musim Kabut · Musim Jurus · Musim Lonceng · Musim Perisai | Lebih kuat di dunia gim. Tapi tujuan belajarnya tidak terbaca dari nama |

**Kalimat pembuka kartu Misi Sekolah PROTEKSI**

| Opsi | Remaja | Orang tua | Alasan |
|---|---|---|---|
| A (rekomendasi) | Kabut di {tempat} masih tebal. Misi minggu ini bisa menipiskannya. | Kabut di {tempat} masih tebal. Misi Ibu minggu ini ikut menipiskannya. | Menyambungkan misi dengan peta. Tanpa tanda seru |
| B | Minggu ini kita belajar nolong di {tempat}. | Minggu ini Ibu belajar mendampingi soal {tempat}. | Paling jelas, tapi kurang terasa gim |
| C | Si {bayangan} masih nongkrong di {tempat}. | Si {bayangan} masih ada di {tempat}. | Paling hidup, tapi bayangan bisa terasa jadi lawan |

**Kalimat di layar sesudah misi tuntas**

| Opsi | Remaja | Orang tua |
|---|---|---|
| A (rekomendasi) | Kepingmu masuk. Kabut di {tempat} sedikit menipis. | Keping Ibu masuk. Kabut di {tempat} sedikit menipis. |
| B | Satu keping lagi buat {sekolah}. | Satu keping lagi untuk {sekolah}. |
| C | Misi tuntas. Lanjut tempa perisai? | Misi selesai. Lanjut menempa perisai? |

### 5.5 Pemeriksaan sebelum diajukan

Lima pertanyaan untuk setiap butir, selain daftar periksa Pedoman Lampiran A:

1. Bisa dipahami dalam satu kali baca di layar ponsel?
2. Ada satu perilaku yang jelas untuk dilakukan?
3. Akibatnya ditunjukkan, bukan dipuji?
4. Pemain bisa mengenali dirinya di pilihan yang keliru tanpa merasa bodoh?
5. Masih benar bila dibaca anak yang sedang menjadi korban?

Pertanyaan kelima paling penting. Setiap kalimat dibaca juga oleh anak yang sedang mengalaminya.

---

## 6. Minggu penutup musim

Minggu 9, 18, 27, dan 36 tidak membuka tempat baru. Isinya **Ujian Perisai**: bayangan mencoba kembali ke tempat yang sudah dibahas, dan perisai menahannya bila tempatnya sudah terang. Minggu ini juga menjadi rekap dan adegan pemulihan.

| Minggu | Ujian Perisai | Remaja | Orang tua | Ngobrol Berdua besar |
|---|---|---|---|---|
| 9 | Si Asing mendekati siswa pindahan di gerbang, Si Cap di lapangan saat lomba | **SK** Kuis musim: 5 kasus mini<br>**MP** Pemulihan tingkat 3: Kak Bima menyusun MPLS baru<br>**RN** Hal paling berguna dari musim ini<br>**PR** Ulangi satu Praktikkan favorit | **SK** Kuis musim: 5 kasus mini<br>**PR** Ulangi satu kebiasaan bertanya<br>**RN** Apa yang berubah dari cara Ibu bertanya? | Apa yang kita pelajari soal hari pertama dan julukan? |
| 18 | Si Sepi di kantin saat ujian tengah semester, Si Diam di lorong | **SK** Kuis musim<br>**MP** Pemulihan tingkat 3: Sasa mengajak Nia duduk, canggung<br>**RN** Jurus mana yang paling sering kamu pakai di dunia nyata?<br>**PR** Ulangi satu Praktikkan favorit | **SK** Kuis musim<br>**PR** Ulangi Lima Langkah di satu obrolan<br>**RN** Langkah mana yang kini paling mudah? | Satu orang yang mulai bisa mengubah kerumunan |
| 27 | Si Gelap di toilet saat kegiatan sore, Si Bungkam di grup saat libur | **SK** Kuis musim<br>**MP** Pemulihan tingkat 3: Kak Rendi ikut menjaga tangga<br>**RN** Siapa orang dewasa yang kamu percaya sekarang?<br>**PR** Ajak teman mengenal Lapor Aman | **SK** Kuis musim<br>**PR** Tinjau kembali daftar orang dewasa yang dipercaya<br>**RN** Bagaimana Ibu dan sekolah bekerja sama musim ini? | Lapor itu minta tolong |
| 36 | Si Gelisah saat ujian akhir, Si Rahasia di grup saat libur | **SK** Kuis tahunan<br>**MP** Pemulihan tingkat 3: Riko dan jejak digital<br>**RN** Pesan untuk adik kelas yang masuk tahun depan<br>**PR** Siapkan sapaan untuk siswa baru | **SK** Kuis tahunan<br>**PR** Rencana bercerita selama libur<br>**RN** Hal yang ingin Ibu teruskan tahun depan | Satu tahun Sekolah PROTEKSI di keluarga kita |

Pesan untuk adik kelas di minggu 36 menutup siklus: remaja yang dulu belajar di Gerbang kini menyiapkan sambutan untuk siswa baru di MPLS berikutnya.

Kuis musim memakai kasus mini dari Studi Kasus musim itu, dengan pilihan diacak. Kuis tidak dinilai dan tidak memberi peringkat. Keping masuk saat semua soal dijawab.

---

## 7. Ruang aman dan garis merah

### 7.1 Yang selalu ada di setiap misi

```mermaid
flowchart LR
  A["Catatan isi<br/>+ tombol Lewati"] --> B["Isi misi"] --> C["Tautan:<br/>Kalau ini terjadi padamu"]
  C --> D["Lapor Aman<br/>bisa tanpa nama"]
  C --> E["Cerita ke Guru BK"]
```

- Catatan isi dan tombol Lewati di awal Misi Penolong dan Studi Kasus berat. Melewati tidak mengurangi apa pun.
- Tautan "Kalau ini terjadi padamu" di akhir setiap misi, membuka Lapor Aman dan Cerita di aplikasi.
- Tidak ada nomor telepon atau nomor layanan di mana pun.
- Jawaban Renungkan dan catatan Ngobrol Berdua hanya terlihat pemiliknya.

### 7.2 Garis merah

| Topik | Di gim | Ditangani di |
|---|---|---|
| Kekerasan seksual, pelecehan, foto intim | Tidak pernah | Lapor Aman, Guru BK |
| Kekerasan oleh orang dewasa (guru, keluarga) | Tidak pernah | Lapor Aman, Guru BK |
| Menyakiti diri, keinginan mengakhiri hidup | Tidak pernah | Lapor Aman, Guru BK |
| Kekerasan fisik berat, senjata | Tidak pernah. Hanya tersirat ringan (didorong, disenggol) | Lapor Aman |
| Narkoba, rokok, minuman keras | Tidak pernah | Di luar modul ini |
| Perundungan berbasis agama, suku, disabilitas | Belum. Perlu kajian tim keilmuan sebelum masuk kurikulum | |
| Pacaran dan relasi romantis | Tidak di SMP. Untuk SMA perlu keputusan tim Fammi | |

### 7.3 Saat pemain menulis hal yang mengkhawatirkan

Jawaban Renungkan bersifat pribadi dan tidak dibaca siapa pun, termasuk sekolah. Karena itu:
- setiap layar Renungkan menampilkan tautan Lapor Aman dan Cerita;
- pertanyaan Renungkan tidak pernah mengajak menceritakan pengalaman menjadi korban secara rinci (Pedoman 5.6).

Apakah perlu deteksi kata tertentu yang memunculkan ajakan Lapor Aman lebih menonjol, tanpa membuka isi jawaban ke siapa pun, adalah keputusan terbuka (bab 9).

---

## 8. Rencana produksi

### 8.1 Urutan kerja

```mermaid
flowchart LR
  A["Musim 1<br/>Gerbang, Lapangan"] --> B["Musim 2<br/>Kantin, Lorong"] --> C["Musim 3<br/>Toilet, Tangga"] --> D["Musim 4<br/>Kelas, Grup"]
  A -.-> P1["Prasyarat: mesin panggung,<br/>pemeriksa konten"]
  C -.-> P2["Prasyarat: benda pintu,<br/>kata kerja menunduk"]
  D -.-> P3["Prasyarat: panggung<br/>layar_ponsel"]
```

Satu musim harus selesai ditinjau 2 minggu sebelum minggu pertamanya. Untuk tahun ajaran yang mulai Juli, Musim 1 selesai paling lambat pertengahan Juni.

### 8.2 Keadaan bank konten

| Unit | Butir dibutuhkan | Ditulis lengkap di dokumen ini | Judul saja | Disetujui |
|---|:-:|:-:|:-:|:-:|
| 1 Gerbang | 40 | 2 | 38 | 0 |
| 2 Lapangan | 40 | 2 | 38 | 0 |
| 3 Kantin | 40 | 3 (1 sudah di prototipe) | 37 | 0 |
| 4 Lorong | 40 | 2 | 38 | 0 |
| 5 Toilet | 40 | 2 (MP orang tua sudah di prototipe) | 38 | 0 |
| 6 Tangga belakang | 40 | 2 | 38 | 0 |
| 7 Ruang kelas | 40 | 2 | 38 | 0 |
| 8 Grup kelas | 40 | 2 (SK orang tua dari prototipe) | 38 | 0 |
| Minggu penutup | sekitar 28 | 0 | semua | 0 |
| **Jumlah** | **sekitar 348** | **17** | | **0** |

Video Tonton dan Jawab yang perlu diproduksi: 16 untuk remaja dan 16 untuk orang tua.

### 8.3 Pembagian kerja yang disarankan

| Peran | Beban satu musim (80 butir + penutup) |
|---|---|
| Penulis konten | 2 orang, sekitar 4 minggu |
| Peninjau keilmuan | Sekitar 2 hari kerja per musim |
| Peninjau bahasa | Sekitar 1 hari kerja per musim |
| Product designer | Naskah panggung 4 Misi Penolong remaja + 2 orang tua, sekitar 1 minggu |
| Produksi video | 8 video per musim |

Angka ini perkiraan awal untuk perencanaan, bukan ukuran yang sudah diuji.

---

## 9. Yang perlu diputuskan tim Fammi

1. **Nama musim**: opsi A, B, atau C (5.4).
2. **Kalimat pembuka dan penutup misi**: opsi di 5.4.
3. **Ngobrol Berdua**: dibangun sebelum Musim 1, atau slotnya kosong dulu?
4. **Keluarga fiksi untuk kasus berat**: setuju dengan aturan `{anak}` hanya untuk anak yang bercerita, melihat, atau menolong (Pedoman 4.5)?
5. **Topik yang belum masuk**: perundungan berbasis agama, suku, dan disabilitas; relasi romantis untuk SMA.
6. **Deteksi kata di Renungkan** (7.3): perlu atau tidak, dan bagaimana menjaga privasinya.
7. **Rujukan keilmuan** (2.9): siapa di tim Fammi yang memformalkan kutipannya.
8. **Sekolah yang mulai di tengah tahun**: mulai dari musim berjalan, atau dari Musim 1 dengan jadwal dipadatkan?
9. **Video**: diproduksi tim Fammi sendiri, atau sebagian memakai video Fammi yang sudah ada?
