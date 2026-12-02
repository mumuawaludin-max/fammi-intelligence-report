/**
 * Data gim "Sekolah Proteksi" (Tahap 0, prototipe demo). Konsep: docs/konsep-gamifikasi-safety-crisis.md.
 *
 * Gim ini TAMBAHAN di aplikasi remaja dan aplikasi orang tua, tidak menggantikan fitur yang ada.
 * Peta gim adalah peta SATU sekolah: tempat-tempat yang sering jadi lokasi perundungan (gerbang,
 * kantin, lorong, toilet, dan seterusnya), berujung di Sekolah PROTEKSI. Setelah sekolah sendiri
 * aman, pemain memilih sekolah sekitar untuk diselamatkan. Pemain punya karakter yang naik level
 * dari XP misi, seperti gim RPG, tanpa papan peringkat antaranak.
 *
 * Semua nama sekolah dan kawasan FIKSI: dirangkai dari kata di NAMA_FIKSI menurut daerah yang dipilih
 * pemain, supaya tidak pernah terbaca sebagai sekolah sungguhan. Tokoh fiktif sengaja tidak memakai
 * nama data contoh lain di prototipe (Raka, Kirana, Bu Rina, Bu Laras).
 */

/** Ukuran sekolah pemain. Nanti dibaca dari data sekolah (jumlah saja). */
export const SEKOLAH_GIM = { siswa: 427 };

/**
 * Profil pemain. Remaja (Kirana, SMP kelas 8B) dan orang tua (Ibu Dewi, ibu Kirana) adalah SATU
 * keluarga yang dipasangkan (keputusan pemilik produk 2026-12-02): keduanya main di sekolah Kirana,
 * di peta yang sama, dengan karakter, level, dan misi masing-masing. Raka (adik Kirana, SD) tetap
 * anak yang di-screening di aplikasi orang tua; checklist Raka jadi misi personal Ibu Dewi.
 * `tempat` = urutan tempat rawan di jalur peta, dari gerbang sampai ujung. `misi` = id misi minggu
 * ini, `penolong` = id skenario Misi Penolong.
 */
export const PROFIL = {
  remaja: {
    id: "remaja",
    pemain: "Kirana",
    jenjang: "SMP",
    kelasku: "8B",
    sebut: { kamu: "kamu", sekolah: "sekolahmu", teman: "teman sekolahmu" },
    tempat: ["gerbang", "lapangan", "kantin", "lorong", "toilet", "tangga", "kelas", "grup"],
    misi: ["penolong-kantin", "praktik-ajak", "tonton-jurus", "renungkan-diterima"],
    penolong: "penolong-kantin",
  },
  ortu: {
    id: "ortu",
    pemain: "Ibu Dewi",
    anak: "Kirana",
    jenjang: "SMP",
    kelasku: "8B",
    sebut: { kamu: "Ibu", sekolah: "sekolah Kirana", teman: "keluarga dan siswa lain" },
    tempat: ["gerbang", "lapangan", "kantin", "lorong", "toilet", "tangga", "kelas", "grup"],
    misi: ["penolong-rumah", "studi-diam", "studi-grup", "praktik-bekal", "tonton-ortu", "renungkan-bekal"],
    penolong: "penolong-rumah",
  },
};

/**
 * Pilihan daerah asli di onboarding. Dipakai hanya untuk merangkai dunia fiksi; nama aslinya tidak
 * pernah tampil di gim. Di produk nanti daftar ini dibaca dari data wilayah.
 */
export const DAERAH = [
  { kota: "Kota Bandung", kecamatan: ["Coblong", "Sukajadi", "Antapani", "Buahbatu"] },
  { kota: "Kabupaten Bandung", kecamatan: ["Katapang", "Soreang", "Margahayu", "Baleendah"] },
  { kota: "Kota Bekasi", kecamatan: ["Bekasi Timur", "Jatiasih", "Pondok Gede"] },
  { kota: "Kota Surabaya", kecamatan: ["Wonokromo", "Rungkut", "Tegalsari"] },
  { kota: "Kota Makassar", kecamatan: ["Panakkukang", "Tamalate", "Rappocini"] },
];

/**
 * Kata untuk merangkai nama fiksi. Dua kata dari kolom berbeda, misalnya "Pijar Ilalang". Dipilih
 * karena jarang dipakai berpasangan sebagai nama sekolah, dan di layar selalu ada tanda "nama fiksi".
 */
export const NAMA_FIKSI = {
  depan: ["Lentera", "Embun", "Kenari", "Pijar", "Rimbun", "Teduh", "Ranting", "Awan", "Cemara", "Seroja"],
  belakang: ["Ilalang", "Senja", "Kelana", "Nirmala", "Bayu", "Purnama", "Selasih", "Tirta", "Gemintang", "Lazuardi"],
};

/* ---------- karakter ---------- */

/** Empat kekuatan karakter. Tiap jenis misi menambah satu kekuatan. */
export const STAT = {
  berani: { id: "berani", label: "Berani" },
  peduli: { id: "peduli", label: "Peduli" },
  waspada: { id: "waspada", label: "Waspada" },
  tenang: { id: "tenang", label: "Tenang" },
};
export const STAT_IDS = Object.keys(STAT);
/** Batas tampilan bilah kekuatan. */
export const STAT_MAKS = 60;

/**
 * Enam penjaga. Pemain memilih satu sebagai karakternya; sisanya menjaga tempat yang sudah
 * berperisai. `peran` = peran karakter (seperti role di gim), `stat` = kekuatan bawaan yang tumbuh
 * lebih cepat, `jurus` = Jurus Penolong yang diajarkannya ("cekaman" = cek aman dulu), `tips` = isi
 * jurus yang terbuka di tingkat 1, 2, dan 3.
 */
export const PENJAGA = {
  rangkul: {
    id: "rangkul", nama: "Rangkul", peran: "Pendamping", stat: "peduli", jurus: "temani", namaJurus: "Temani",
    wujud: "Makhluk bundar jingga berlengan panjang", ket: "Nggak pernah ninggalin teman sendirian.",
    tips: ["Duduk di sebelahnya. Kehadiranmu sudah cukup.", "Tanya \"Mau aku temani ke mana?\" Biar dia yang pilih.", "Besoknya sapa lagi. Ditemani sekali belum cukup."],
  },
  teduh: {
    id: "teduh", nama: "Teduh", peran: "Penenang", stat: "tenang", jurus: "cekaman", namaJurus: "Cek aman",
    wujud: "Awan biru kecil berdaun", ket: "Berpikir jernih sebelum bertindak.",
    tips: ["Sebelum menolong, cek: ada yang terluka? Kamu aman?", "Kalau pelakunya lebih kuat atau ramai, panggil orang dewasa dulu.", "Tarik napas empat hitungan. Kepala dingin, langkah tepat."],
  },
  lincah: {
    id: "lincah", nama: "Lincah", peran: "Pengalih", stat: "berani", jurus: "alihkan", namaJurus: "Alihkan",
    wujud: "Tupai hijau yang tidak pernah diam", ket: "Bikin suasana pecah tanpa bikin ribut.",
    tips: ["Panggil nama korban dengan alasan biasa, misalnya dicari guru.", "Ajak penonton pergi bareng. Tanpa penonton, ejekan berhenti.", "Sesudah suasana pecah, cek korbannya di tempat yang tenang."],
  },
  siaga: {
    id: "siaga", nama: "Siaga", peran: "Pengamat", stat: "waspada", jurus: "bukti", namaJurus: "Simpan bukti",
    wujud: "Burung hantu kecil pembawa lentera", ket: "Melihat yang orang lain lewatkan.",
    tips: ["Kalau kejadiannya online, screenshot dulu, jangan disebar.", "Catat tanggal, jam, dan tempat. Ingatan cepat kabur.", "Serahkan bukti ke Guru BK lewat Lapor Aman, bukan ke grup."],
  },
  sigap: {
    id: "sigap", nama: "Sigap", peran: "Pembela", stat: "berani", jurus: "bicara", namaJurus: "Bicara",
    wujud: "Robot kecil beransel", ket: "Berani bilang \"udah, cukup\" dengan tenang.",
    tips: ["Bicara pendek dan tenang: \"Udah, nggak lucu.\"", "Ajak satu teman bicara bareng. Suara berdua lebih didengar.", "Bicara soal perbuatannya, bukan orangnya. Jangan mempermalukan balik."],
  },
  gema: {
    id: "gema", nama: "Gema", peran: "Pemanggil", stat: "peduli", jurus: "panggil", namaJurus: "Panggil",
    wujud: "Lonceng ungu kecil yang bisa bicara", ket: "Tahu kapan harus memanggil bantuan.",
    tips: ["Panggil orang dewasa terdekat: guru piket, satpam, wali kelas.", "Sebut apa yang terjadi, di mana, dan siapa yang perlu ditolong.", "Nggak ada orang dewasa? Pakai Lapor Aman. Bisa tanpa nama."],
  },
};
export const PENJAGA_IDS = Object.keys(PENJAGA);

/** Gelar menurut level. Level hanya dibandingkan dengan diri sendiri: tidak ada papan peringkat. */
export const GELAR = [
  { dari: 1, nama: "Tunas" },
  { dari: 5, nama: "Perintis" },
  { dari: 10, nama: "Pelindung" },
  { dari: 15, nama: "Mercusuar" },
  { dari: 20, nama: "Legenda Proteksi" },
];
export const LEVEL_MAKS = 20;
/** Level saat wujud karakter berubah (kecil, penuh, bercahaya) dan jurus naik tingkat. */
export const EVOLUSI = [
  { dari: 1, wujud: 2, jurus: 1, nama: "Wujud kecil" },
  { dari: 5, wujud: 3, jurus: 2, nama: "Wujud penuh" },
  { dari: 10, wujud: 4, jurus: 3, nama: "Wujud bercahaya" },
];
/** XP untuk naik dari level L ke L+1: makin tinggi makin panjang. */
export const xpNaik = (level) => 60 + 30 * (level - 1);

/* ---------- dunia ---------- */

/** Bayangan = wujud rasa takut, bukan wujud anak tertentu. */
export const BAYANGAN = {
  sepi: { id: "sepi", nama: "Si Sepi", takut: "Takut sendirian" },
  gelisah: { id: "gelisah", nama: "Si Gelisah", takut: "Cemas dan takut ditertawakan" },
  cap: { id: "cap", nama: "Si Cap", takut: "Takut dicap nakal" },
  gelap: { id: "gelap", nama: "Si Gelap", takut: "Takut dihadang di tempat sepi" },
  diam: { id: "diam", nama: "Si Diam", takut: "Takut ikut jadi sasaran kalau menolong" },
  bungkam: { id: "bungkam", nama: "Si Bungkam", takut: "Takut cerita, takut dianggap ngadu" },
  asing: { id: "asing", nama: "Si Asing", takut: "Merasa asing di tempat baru" },
  bingung: { id: "bingung", nama: "Si Bingung", takut: "Nggak tahu harus minta tolong ke mana" },
  rahasia: { id: "rahasia", nama: "Si Rahasia", takut: "Menyimpan masalah sendirian" },
};

/** Empat tingkat perisai; 0 = belum berperisai (tempat masih berkabut). */
export const TINGKAT = [
  { n: 0, nama: "Berkabut" },
  { n: 1, nama: "Perisai Standar" },
  { n: 2, nama: "Perisai Berbingkai" },
  { n: 3, nama: "Perisai Berlambang" },
  { n: 4, nama: "Perisai Bercahaya" },
];
export const TINGKAT_MAKS = TINGKAT.length - 1;

/**
 * Tempat rawan perundungan di sekolah. `rawan` = yang sering terjadi di sana, `cerita` = korban dan
 * kutipannya sebelum dan sesudah tempat itu terlindungi (sekolah SMP keluarga pemain),
 * `barang` = yang terpasang di tingkat Berbingkai, Berlambang, dan Bercahaya.
 */
export const TEMPAT = {
  gerbang: {
    id: "gerbang", nama: "Gerbang", bayangan: "asing", penjaga: "siaga",
    rawan: "Anak baru disuruh jongkok dan diteriaki saat MPLS.",
    cerita: { korban: "Fajar, 13", sebelum: "Hari pertama aku udah pengin pindah lagi.", sesudah: "MPLS tahun ini nggak ada yang disuruh jongkok." },
    barang: ["Guru menyambut tiap pagi", "Papan sambut dan pos jaga", "Layar sapa pagi"],
  },
  lapangan: {
    id: "lapangan", nama: "Lapangan", bayangan: "cap", penjaga: "lincah",
    rawan: "Diteriaki dan nggak pernah dipilih masuk tim.",
    cerita: { korban: "Bayu, 13", sebelum: "Aku dicap nakal karena nggak bisa diam.", sesudah: "Sekarang aku dipilih masuk tim. Nggak ada yang teriak lagi." },
    barang: ["Garis lintasan gerak", "Peneduh dan rambu titik kumpul", "Papan jadwal main bergilir"],
  },
  kantin: {
    id: "kantin", nama: "Kantin", bayangan: "sepi", penjaga: "rangkul",
    rawan: "Diusir dari meja dan makan sendirian.",
    cerita: { korban: "Nia, 14", sebelum: "Aku makan sendirian tiap istirahat.", sesudah: "Sekarang aku ditunggu teman di bangku." },
    barang: ["Bangku teman", "Papan \"Ayo gabung\"", "Meja panjang dengan jadwal makan bareng"],
  },
  lorong: {
    id: "lorong", nama: "Lorong", bayangan: "diam", penjaga: "sigap",
    rawan: "Didorong dan dipalak saat lewat, yang lihat pura-pura nggak tahu.",
    cerita: { korban: "Ojan, 12", sebelum: "Aku muter jauh biar nggak lewat lorong itu.", sesudah: "Kak Putra sekarang nungguin aku di ujung lorong." },
    barang: ["Lampu dan cermin sudut", "Poster cara menolong teman", "Jalur jaga kakak kelas"],
  },
  toilet: {
    id: "toilet", nama: "Toilet", bayangan: "gelap", penjaga: "gema",
    rawan: "Dihadang dan dikunci dari luar.",
    cerita: { korban: "Dara, 13", sebelum: "Aku nahan ke toilet sampai pulang.", sesudah: "Ada Pak Darto di ujung lorong. Aku berani lewat." },
    barang: ["Lampu dan kursi guru piket", "Kunci yang hanya bisa dari dalam", "Tombol bantuan ke ruang guru"],
  },
  tangga: {
    id: "tangga", nama: "Tangga belakang", bayangan: "bungkam", penjaga: "siaga",
    rawan: "Dipalak uang jajan, lalu diancam supaya nggak cerita.",
    cerita: { korban: "Raihan, 12", sebelum: "Uang jajanku diminta terus. Aku takut cerita.", sesudah: "Aku cerita ke Guru BK. Tangga itu sekarang dijaga." },
    barang: ["Lampu tangga", "Jadwal guru jaga", "Kotak cerita di bawah tangga"],
  },
  kelas: {
    id: "kelas", nama: "Ruang kelas", bayangan: "gelisah", penjaga: "teduh",
    rawan: "Diketawain tiap salah jawab, dikasih julukan.",
    cerita: { korban: "Laila, 14", sebelum: "Tiap ujian aku nangis dan diketawain.", sesudah: "Ada yang bilang \"udah, nggak lucu\". Kelas langsung diam." },
    barang: ["Sudut tenang: bantal dan jam pasir", "Peta teman pendamping", "Lampu suasana dengan panduan napas"],
  },
  grup: {
    id: "grup", nama: "Grup kelas", bayangan: "rahasia", penjaga: "gema", online: true,
    rawan: "Foto diedit lalu disebar, dikeluarin dari grup.",
    cerita: { korban: "Wulan, 14", sebelum: "Fotoku disebar. Aku nggak berani bilang Ibu.", sesudah: "Kami lapor bareng. Fotonya dihapus, aku masuk sekolah lagi." },
    barang: ["Aturan grup yang disepakati", "Admin grup dari kelas", "Tombol lapor langsung dari grup"],
  },
};
export const TEMPAT_IDS = Object.keys(TEMPAT);

/**
 * Warga sekolah pemain yang punya akun: siswa dan orang tua. Sekolah PROTEKSI baru BENAR-BENAR
 * menyala kalau semua tempat terlindungi DAN paling sedikit 80% siswa sudah menjalankan misi;
 * kalau 80% orang tua juga sudah, sekolahnya mendapat skin keluarga yang jauh lebih megah
 * (keputusan pemilik produk 2026-12-02). Angka awal dan pertumbuhan mingguan = data contoh demo.
 */
export const WARGA = { siswa: SEKOLAH_GIM.siswa, ortu: 409 };
export const WARGA_AWAL = { siswa: 293, ortu: 241 };
export const MINGGUAN_WARGA = { siswa: 29, ortu: 37 };
export const AMBANG_WARGA = 0.8;

/**
 * Hadiah misi personal (tindak lanjut hasil Screening HEART), sama untuk remaja dan orang tua:
 * tiap butir yang dicentang memberi keping dan XP sekali seminggu, dan bila SEMUA butir personal
 * selesai ada bonus sekali seminggu (masukan pemilik produk 2026-12-02).
 */
export const HADIAH_PRIBADI = { keping: 2, xp: 20, bonusKeping: 5, bonusXp: 50 };
/** Kekuatan yang tumbuh dari misi personal, menurut aspek HEART-nya. */
export const STAT_ASPEK = { hiperaktivitas: "waspada", emosional: "tenang", agresi: "tenang", relasi: "peduli", tolong: "peduli" };

/** Keping untuk satu tingkat perisai: satu keping per tiga siswa sekolah. */
export const dasarTempat = (siswa) => Math.ceil(siswa / 3);

/**
 * Keadaan awal demo sekolah pemain (keping per tempat): gerbang dan lapangan sudah terang, kantin
 * tinggal sedikit lagi. Remaja dan orang tua berbagi peta yang sama.
 */
export const KEPING_AWAL = { gerbang: 168, lapangan: 311, kantin: 131, lorong: 97, toilet: 74, tangga: 52, kelas: 118, grup: 41 };

/**
 * Sekolah sekitar di kawasan pemain. Nama tampilnya dirangkai dunia() dari NAMA_FIKSI (selalu
 * fiksi). `jenjang` "lain" = jenjang yang berbeda dari sekolah pemain, "sama" = sama. `terang` =
 * berapa tempat yang sudah terlindungi di awal demo.
 */
export const SEKOLAH_SEKITAR = [
  { id: "cendekia", jenjang: "SMA", siswa: 643, terang: 8 },
  { id: "bina", jenjang: "lain", siswa: 381, terang: 3 },
  { id: "mutiara", jenjang: "sama", siswa: 512, terang: 1 },
];
export const SEKOLAH_IDS = ["kita", ...SEKOLAH_SEKITAR.map((s) => s.id)];

/**
 * Titik di peta sekolah (kanvas 360 x 640): delapan tempat bergantian kiri dan kanan dari gerbang di
 * bawah sampai ujung, Sekolah PROTEKSI, di atas. Urutan sama dengan PROFIL.tempat.
 */
export const JALUR = [
  { x: 200, y: 556 },
  { x: 92, y: 493 },
  { x: 268, y: 430 },
  { x: 92, y: 367 },
  { x: 268, y: 304 },
  { x: 92, y: 241 },
  { x: 268, y: 178 },
  { x: 100, y: 115 },
];
export const UJUNG = { x: 228, y: 52 };

/**
 * Prolog lima panel per profil. `adegan` menentukan gambar panel (lihat AdeganProlog), `bayangan`
 * bayangan yang muncul, `tokoh` pembicara. Kalimat dibuat pendek: satu panel, satu gagasan.
 */
export const PROLOG = {
  remaja: [
    { id: "p1", adegan: "pagi", teks: "Pagi ini sekolahmu berkabut. Anak-anak jalan cepat, kepala menunduk." },
    { id: "p2", adegan: "bayangan", bayangan: ["sepi", "bungkam"], teks: "Di kantin ada bayangan duduk sendirian. Di tangga belakang, satu lagi menutup mulutnya." },
    { id: "p3", adegan: "darto", tokoh: "Pak Darto, penjaga sekolah", teks: "\"Kabut ini tebal tiap ada anak disakiti, dan yang lihat milih diam.\"" },
    { id: "p4", adegan: "keping", tokoh: "Pak Darto", teks: "\"Kamu nggak perlu jadi pahlawan. Cukup jadi penolong. Tiap kebaikan kecil jadi satu keping.\"" },
    { id: "p5", adegan: "perisai", tokoh: "Pak Darto", teks: "\"Tempa kepingnya jadi perisai. Kalau semua tempat terlindungi, sekolahmu jadi Sekolah PROTEKSI.\"" },
  ],
  ortu: [
    { id: "p1", adegan: "pagi", teks: "Pagi ini sekolah Kirana berkabut. Anak-anak masuk dengan kepala menunduk." },
    { id: "p2", adegan: "bayangan", bayangan: ["sepi", "bungkam"], teks: "Di kantin ada bayangan duduk sendirian. Di tangga belakang, satu lagi menutup mulutnya." },
    { id: "p3", adegan: "darto", tokoh: "Pak Darto, penjaga sekolah", teks: "\"Kabut ini tebal tiap ada anak disakiti dan tidak ada yang tahu, termasuk orang tuanya.\"" },
    { id: "p4", adegan: "keping", tokoh: "Pak Darto", teks: "\"Orang tua yang mau mendengar itu penolong. Tiap kebiasaan baik di rumah jadi satu keping.\"" },
    { id: "p5", adegan: "perisai", tokoh: "Pak Darto", teks: "\"Tempa kepingnya jadi perisai. Kalau semua tempat terlindungi, sekolah Kirana jadi Sekolah PROTEKSI.\"" },
  ],
};

/**
 * Walkthrough "Kenapa ikut gerakan Sekolah PROTEKSI": tampil sekali di awal, sesudahnya dibuka lewat
 * tombol info. Tiap langkah menjelaskan satu alasan dan manfaatnya di dunia nyata, bukan cuma aturan
 * gim. `gambar` = ilustrasi (lihat GimTur.jsx). Langkah terakhir berisi cara main.
 */
export const TUR = {
  remaja: [
    {
      id: "rawan", gambar: "rawan", judul: "Perundungan sering terjadi di tempat yang jarang diawasi",
      isi: "Kantin, lorong, toilet, sampai grup kelas. Di peta gim, tempat-tempat itulah yang berkabut.",
      manfaat: "Kamu jadi tahu titik rawan di sekolahmu sendiri dan bisa lebih waspada.",
    },
    {
      id: "penonton", gambar: "penonton", judul: "Yang paling sering ada di sana adalah teman yang melihat",
      isi: "Kebanyakan kejadian punya penonton. Saat satu penonton berani menolong dengan aman, kejadiannya lebih cepat berhenti.",
      manfaat: "Kamu belajar Lima Jurus Penolong: cara menolong teman tanpa membahayakan diri.",
    },
    {
      id: "latihan", gambar: "latihan", judul: "Tiap misi adalah latihan yang kepakai di dunia nyata",
      isi: "Misi personal dari hasil Screening HEART-mu melatih dirimu sendiri. Misi Dunia Proteksi melatih caramu menolong orang lain.",
      manfaat: "Lebih tenang saat panik, lebih berani bersuara, dan lebih peduli. Kebiasaan ini kebawa sampai dewasa.",
    },
    {
      id: "bersama", gambar: "bersama", judul: "Sekolah aman kalau warganya bergerak bareng",
      isi: "Sekolah PROTEKSI menyala saat 80% siswa menjalankan misi. Kalau 80% orang tua ikut, sekolahmu dapat skin keluarga. Kamu berpasangan dengan ibumu.",
      manfaat: "Lingkungan yang saling peduli bikin semua orang, termasuk kamu, lebih aman tiap hari.",
    },
    { id: "cara", gambar: "cara", judul: "Cara main", isi: "Tiga langkah, tiap minggu.", manfaat: null },
  ],
  ortu: [
    {
      id: "rawan", gambar: "rawan", judul: "Banyak anak memilih diam saat dirundung",
      isi: "Kejadiannya sering di tempat yang jarang diawasi: kantin, lorong, toilet, dan grup kelas. Di gim, tempat itu yang berkabut.",
      manfaat: "Ibu mengenali tempat rawan dan tanda-tanda anak yang sedang tidak baik-baik saja.",
    },
    {
      id: "penonton", gambar: "penonton", judul: "Respons pertama di rumah menentukan anak mau cerita lagi atau tidak",
      isi: "Misi Ibu berisi studi kasus di rumah: cara mendengar, menanggapi, dan membantu anak mengambil langkah.",
      manfaat: "Ibu terlatih merespons dengan tenang, tanpa menghakimi, sehingga anak merasa aman bercerita.",
    },
    {
      id: "latihan", gambar: "latihan", judul: "Anak yang dibekali lebih siap menghadapi perundungan",
      isi: "Checklist Raka dari hasil Screening HEART adalah misi personal Ibu. Misi pengasuhan melatih cara membekali Kirana dan Raka.",
      manfaat: "Anak punya kata-kata untuk menolak, keberanian menolong temannya, dan tahu ke mana harus bercerita.",
    },
    {
      id: "bersama", gambar: "bersama", judul: "Sekolah aman kalau keluarga ikut bergerak",
      isi: "Sekolah PROTEKSI menyala saat 80% siswa menjalankan misi. Kalau 80% orang tua ikut, sekolah Kirana dapat skin keluarga. Ibu berpasangan dengan Kirana.",
      manfaat: "Sekolah dan rumah memakai bahasa yang sama, jadi anak mendapat dukungan yang konsisten.",
    },
    { id: "cara", gambar: "cara", judul: "Cara main", isi: "Tiga langkah, setiap minggu.", manfaat: null },
  ],
};

/** Hadiah sambutan dari Screening HEART yang sudah diisi (dipakai di langkah pertama). */
export const SAMBUTAN = { keping: 3, xp: 30 };

/** Kekuatan yang bertambah per jenis misi. */
export const STAT_MISI = {
  "Misi Penolong": { stat: "berani", n: 3 },
  Praktikkan: { stat: "peduli", n: 3 },
  "Tonton dan Jawab": { stat: "waspada", n: 2 },
  "Jawab dan Renungkan": { stat: "tenang", n: 2 },
  "Studi Kasus": { stat: "waspada", n: 2 },
};

/**
 * Semua misi Dunia Proteksi (terpisah dari misi personal hasil Screening HEART). PROFIL.misi memilih
 * misi tiap profil. Misi orang tua seluruhnya tentang PENGASUHAN (masukan pemilik produk 2026-12-02):
 * bagaimana Ibu merespons di rumah dan membekali anak. "Studi Kasus" = satu kejadian di rumah dengan
 * pilihan respons; tiap pilihan dijelaskan, dan misi selesai saat respons yang tepat dipilih.
 */
export const MISI_GIM = [
  { id: "penolong-kantin", profil: "remaja", jenis: "Misi Penolong", judul: "Nia diusir dari meja", ket: "Kamu ada di sana. Pilih cara nolong yang aman.", keping: 6, xp: 80 },
  { id: "praktik-ajak", profil: "remaja", jenis: "Praktikkan", judul: "Ajak yang sendirian", ket: "Ajak satu teman yang sering sendirian makan bareng.", keping: 5, xp: 60 },
  {
    id: "tonton-jurus", profil: "remaja", jenis: "Tonton dan Jawab", judul: "Lima jurus penolong", ket: "Tonton 2 menit, lalu jawab satu pertanyaan.",
    tanya: "Kalau pelakunya kakak kelas, jurus apa yang paling aman?", durasi: "2:14", keping: 3, xp: 35,
  },
  { id: "renungkan-diterima", profil: "remaja", jenis: "Jawab dan Renungkan", judul: "Kapan kamu ngerasa diterima?", ket: "Tulis satu momen kamu ngerasa diterima teman.", keping: 4, xp: 45 },
  { id: "penolong-rumah", profil: "ortu", jenis: "Misi Penolong", judul: "Kirana cerita soal temannya", ket: "Kirana lihat temannya dikunci di toilet. Bantu ia dengan langkah yang tepat.", keping: 6, xp: 80 },
  {
    id: "studi-diam", profil: "ortu", jenis: "Studi Kasus", judul: "Raka pulang lalu diam saja", ket: "Baca kejadiannya, lalu pilih respons Ibu di rumah.", keping: 4, xp: 50,
    kasus: "Sepulang sekolah Raka langsung masuk kamar. Saat makan malam ia bilang tidak lapar, bekalnya masih utuh, dan ia menolak ditanya soal sekolah.",
    tanya: "Apa yang paling tepat Ibu lakukan malam ini?",
    pilihan: [
      { id: "a", teks: "Duduk di dekatnya dan bilang Ibu siap mendengar kapan pun ia mau cerita.", tepat: true, alasan: "Anak lebih mudah bercerita saat merasa aman. Kehadiran tanpa desakan membuka pintu." },
      { id: "b", teks: "Tanya terus sampai ia mau cerita, supaya cepat tahu masalahnya.", tepat: false, alasan: "Desakan membuat anak merasa diinterogasi, lalu menutup diri." },
      { id: "c", teks: "Biarkan saja, nanti juga cerita sendiri.", tepat: false, alasan: "Anak yang dirundung sering diam karena takut. Ia perlu tahu Ibu siap mendengar." },
      { id: "d", teks: "Malam ini juga menelepon wali kelas.", tepat: false, alasan: "Belum jelas apa yang terjadi. Dengarkan Raka dulu, lalu kabari sekolah lewat Lapor Aman bila perlu." },
    ],
  },
  {
    id: "studi-grup", profil: "ortu", jenis: "Studi Kasus", judul: "Kirana ikut menertawakan di grup", ket: "Ibu melihat pesan Kirana di grup kelas. Pilih respons Ibu.", keping: 4, xp: 50,
    kasus: "Ada foto teman Kirana yang diedit jadi lucu di grup kelas. Kirana membalas dengan emotikon tertawa. Saat Ibu bertanya, ia bilang \"Semua juga ketawa, Bu.\"",
    tanya: "Respons mana yang paling membekali Kirana?",
    pilihan: [
      { id: "a", teks: "Ajak Kirana membayangkan perasaan temannya, lalu bicarakan apa yang bisa ia lakukan sekarang.", tepat: true, alasan: "Anak belajar empati dan langkah nyata: berhenti ikut, menghapus balasan, dan menemani temannya." },
      { id: "b", teks: "Sita ponselnya seminggu tanpa penjelasan.", tepat: false, alasan: "Hukuman tanpa percakapan tidak mengajarkan apa pun, dan anak jadi menyembunyikan hal serupa." },
      { id: "c", teks: "Biarkan, itu cuma bercanda antarteman.", tepat: false, alasan: "Bagi yang difoto, itu bisa sangat menyakitkan. Ikut tertawa membuat perundungan terasa wajar." },
      { id: "d", teks: "Marahi Kirana di depan adiknya.", tepat: false, alasan: "Dipermalukan membuat anak defensif. Bicarakan berdua dengan tenang." },
    ],
  },
  { id: "praktik-bekal", profil: "ortu", jenis: "Praktikkan", judul: "Bekali kalimat menolak", ket: "Main peran 5 menit: latih anak berkata \"Berhenti, aku nggak suka\" dengan suara tegas.", keping: 5, xp: 60 },
  {
    id: "tonton-ortu", profil: "ortu", jenis: "Tonton dan Jawab", judul: "Saat anak cerita dirundung", ket: "Tonton 3 menit, lalu jawab satu pertanyaan.",
    tanya: "Apa hal pertama yang Ibu lakukan saat anak bercerita?", durasi: "3:07", keping: 3, xp: 35,
  },
  { id: "renungkan-bekal", profil: "ortu", jenis: "Jawab dan Renungkan", judul: "Bekal apa yang Ibu berikan?", ket: "Tulis satu hal yang Ibu lakukan minggu ini supaya anak berani bercerita.", keping: 4, xp: 45 },
];

/** XP tambahan dari kejadian di peta. */
export const XP_BONUS = { tempatTerang: 40, sekolahProteksi: 150 };

/** Reaksi wajah sebagai bukti kartu Praktikkan (warna sama dengan wajah perasaan di aplikasi orang tua). */
export const REAKSI = [
  { id: "senang", label: "Seneng", isi: "#FFD66B", mulut: "M8 14 Q12 18 16 14" },
  { id: "biasa", label: "Biasa", isi: "#FFE7A8", mulut: "M8.5 15 L15.5 15" },
  { id: "canggung", label: "Canggung", isi: "#A9C9F7", mulut: "M8 16 Q12 13.5 16 16" },
];

/** Panjang bukti tertulis paling sedikit (isian lebih pendek tidak dihitung). */
export const BUKTI_MIN = 8;

/* ---------- Misi Penolong ---------- */

/** Lima Jurus Penolong untuk remaja. `penjaga` = penjaga yang mengajarkannya. */
export const JURUS = [
  { id: "alihkan", nama: "Alihkan", penjaga: "lincah", contoh: "\"Nia, dicariin Bu Sekar tuh!\"" },
  { id: "bicara", nama: "Bicara", penjaga: "sigap", contoh: "\"Udah, nggak lucu.\" Bareng Putra." },
  { id: "panggil", nama: "Panggil", penjaga: "gema", contoh: "Panggil guru piket" },
  { id: "bukti", nama: "Simpan bukti", penjaga: "siaga", contoh: "Simpan buktinya, jangan disebar" },
  { id: "temani", nama: "Temani", penjaga: "rangkul", contoh: "\"Duduk bareng aku, yuk.\"" },
];
export const JURUS_IDS = JURUS.map((j) => j.id);

/** Pilihan yang tidak aman tetap tampil supaya pemain tahu kenapa tidak dipakai. */
export const PILIHAN_TIDAK_AMAN = [
  { id: "tawa", label: "Ikut ketawa biar aman", alasan: "Yang lain jadi makin yakin ini wajar. Nia makin sendirian." },
  { id: "rekam", label: "Rekam lalu sebar", alasan: "Nia malu dua kali, dan videonya bisa nyebar ke mana-mana." },
  { id: "balas", label: "Permalukan Sasa balik", alasan: "Kabutnya cuma pindah ke Sasa. Kita nolong Nia, bukan balas dendam." },
];

/** Lima Langkah Orang Tua saat anak bercerita. Tiap penjaga mengajarkan satu langkah. */
export const LANGKAH_ORTU = [
  { id: "dengar", nama: "Dengar sampai selesai", penjaga: "rangkul", contoh: "\"Terus, Nadia gimana?\"" },
  { id: "hargai", nama: "Hargai ceritanya", penjaga: "gema", contoh: "\"Makasih udah cerita ke Ibu.\"" },
  { id: "bantu", nama: "Bantu pilih langkah", penjaga: "sigap", contoh: "Ajak Kirana pilih: temani Nadia atau panggil guru" },
  { id: "kabari", nama: "Kabari wali kelas", penjaga: "siaga", contoh: "Kirim lewat Lapor Aman" },
  { id: "tanya", nama: "Tanya lagi besok", penjaga: "lincah", contoh: "\"Besok cerita lagi, ya.\"" },
];

/**
 * Skenario Misi Penolong per adegan. `langkah` = pilihan yang tepat, `tidakAman` = pilihan yang
 * hanya dijelaskan, `aturan` = syarat tuntas (semua `wajib` dan paling sedikit satu `salahSatu`).
 */
export const SKENARIO = {
  "penolong-kantin": {
    id: "penolong-kantin",
    adegan: "kantin",
    judul: "Misi Penolong · Kantin",
    judulLangkah: "Lima Jurus Penolong",
    petunjukPilih: "Ketuk jurus yang mau kamu pakai. Boleh lebih dari satu.",
    catatanIsi: "Isinya pengucilan dan ejekan.",
    korban: "Nia, 14",
    kejadian: [
      "Jam istirahat. Nia bawa nampan ke meja tengah.",
      "Sasa menaruh tas di kursi kosong. \"Kursi ini udah ada yang punya.\" Dua temannya ketawa.",
      "Beberapa anak ikut ketawa. Putra di sebelahmu kelihatan pengin nolong, tapi ragu.",
    ],
    cekAman: "Cek dulu: nggak ada yang terluka, Sasa seangkatan, dan Putra ada di dekatmu. Aman buat nolong.",
    langkah: JURUS,
    tidakAman: PILIHAN_TIDAK_AMAN,
    aturan: { wajib: ["temani"], salahSatu: ["alihkan", "bicara", "panggil"] },
    syarat: [
      { label: "Hentikan kejadiannya", ids: ["alihkan", "bicara", "panggil"] },
      { label: "Temani Nia", ids: ["temani"] },
    ],
    petunjuk: { kurangWajib: "Jangan lupa temani Nia sesudahnya.", kurangSalahSatu: "Sasa dan yang ketawa masih di sana. Hentikan dulu." },
    akibat: {
      alihkan: "Suasana pecah. Sasa kehilangan penonton, Nia bisa pergi.",
      bicara: "Kamu dan Putra bilang dengan tenang. Yang ketawa berhenti.",
      panggil: "Guru piket datang dan ngajak Sasa ngobrol. Pelakunya ditangani orang dewasa.",
      bukti: "Kejadiannya nggak di HP, jadi nggak ada bukti yang perlu disimpan. Jurus ini buat grup obrolan.",
      temani: "Nia duduk bareng kamu. Ia senyum kecil.",
    },
    kerumunan: [
      { id: "penyorak", sebelum: "ketawa", sesudah: "berhenti" },
      { id: "diam", sebelum: "diam", sesudah: "mendekat" },
      { id: "putra", sebelum: "ragu", sesudah: "ikut nolong" },
    ],
    suaraKorban: "Aku cuma pengin ada yang duduk di sebelahku.",
    pemulihan: "Ternyata Sasa takut ditinggal gengnya kalau nggak ikut. Minggu depan ia ngajak Nia duduk, walau canggung.",
    refleksi: "Kalau ini kejadian di sekolahmu, jurus mana yang paling mungkin kamu pakai?",
    tombolLanjut: "Hentikan kejadiannya, lalu temani Nia",
  },
  "penolong-rumah": {
    id: "penolong-rumah",
    adegan: "rumah",
    judul: "Misi Penolong · Di rumah",
    judulLangkah: "Lima Langkah Orang Tua",
    petunjukPilih: "Ketuk langkah yang ingin Ibu lakukan. Boleh lebih dari satu.",
    catatanIsi: "Isinya anak yang melihat temannya dikunci di toilet.",
    korban: "Kirana, 14",
    kejadian: [
      "Makan malam. Kirana diam dari tadi, nasinya belum habis.",
      "\"Bu, tadi Nadia dikunci di toilet sama anak kelas sebelah. Aku cuma lihat.\"",
      "Kirana menunduk. Ia kelihatan takut dimarahi karena diam saja.",
    ],
    cekAman: "Tarik napas dulu. Kirana aman di rumah. Yang ia butuhkan sekarang: didengar, bukan dinasihati.",
    langkah: LANGKAH_ORTU,
    tidakAman: [
      { id: "telepon", label: "Langsung telepon orang tua pelaku", alasan: "Bisa bikin suasana panas. Biar sekolah yang menengahi." },
      { id: "cuek", label: "Bilang \"Jangan ikut campur\"", alasan: "Kirana belajar bahwa diam itu aman. Lain kali ia tidak cerita lagi." },
      { id: "salahkan", label: "Tanya \"Kenapa kamu diam saja?\"", alasan: "Kirana merasa disalahkan, lalu enggan cerita lagi." },
    ],
    aturan: { wajib: ["dengar"], salahSatu: ["bantu", "kabari"] },
    syarat: [
      { label: "Dengarkan Kirana", ids: ["dengar"] },
      { label: "Bantu Kirana bertindak", ids: ["bantu", "kabari"] },
    ],
    petunjuk: { kurangWajib: "Mulai dari mendengar sampai Kirana selesai cerita.", kurangSalahSatu: "Kirana sudah tenang. Sekarang bantu ia ambil langkah." },
    akibat: {
      dengar: "Kirana cerita sampai habis. Bahunya mulai turun.",
      hargai: "Kirana senyum kecil. Ia tahu cerita ke Ibu itu benar.",
      bantu: "Kirana memilih menemani Nadia besok saat istirahat.",
      kabari: "Wali kelas membalas: besok guru piket berjaga di dekat toilet.",
      tanya: "Kirana janji cerita lagi besok sepulang sekolah.",
    },
    kerumunan: [],
    suaraKorban: "Aku kira Ibu bakal marah. Ternyata enggak.",
    pemulihan: "Besoknya guru piket berjaga di dekat toilet. Nadia nggak sendirian lagi.",
    refleksi: "Kalau anak Ibu cerita hal serupa, langkah mana yang paling sulit Ibu lakukan?",
    tombolLanjut: "Dengarkan dulu, lalu bantu Kirana bertindak",
  },
};
export const PENOLONG_KANTIN = SKENARIO["penolong-kantin"];

/**
 * Pertumbuhan seminggu dari warga sekolah (demo: tombol Lanjut ke minggu depan): pecahan dari keping
 * satu tingkat yang masuk ke tiap tempat. Sekolah pemain dan sekolah yang sedang dibantu bergerak
 * cepat; sekolah sekitar yang belum dibantu hampir diam, karena itulah mereka butuh bantuan.
 */
export const MINGGUAN = { bergerak: 0.25, diam: 0.04 };

/** Keping dan XP dari laporan yang dinilai dibuat dengan itikad baik (setelah dibaca Guru BK). */
export const HADIAH_LAPOR = { keping: 4, xp: 50, stat: "berani", n: 2 };

export const LENCANA = {
  kepingPertama: { id: "kepingPertama", nama: "Keping Pertama", ket: "Menempa perisai pertamamu" },
  pengusirKabut: { id: "pengusirKabut", nama: "Pengusir Kabut", ket: "Kepingmu menerangi satu tempat" },
  penolong: { id: "penolong", nama: "Penolong", ket: "Menuntaskan Misi Penolong" },
  beraniBersuara: { id: "beraniBersuara", nama: "Berani Bersuara", ket: "Mengirim Lapor Aman. Cuma kamu yang bisa lihat" },
  tetanggaBaik: { id: "tetanggaBaik", nama: "Tetangga Baik", ket: "Membantu sekolah sekitar" },
};
