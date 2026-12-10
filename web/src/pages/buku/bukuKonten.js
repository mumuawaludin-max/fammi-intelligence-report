// Seluruh teks halaman Fammi Penerbit (fammi.id/buku), satu tempat supaya mudah disunting.
// Disunting 2026-12-10 dengan panduan copywriting, copy-editing, dan ux-copy: kalimat pendek,
// tombol diawali kata kerja, istilah tetap (judul, seri, bagian, baca, unduh), sapaan "Anda".
// Data judul buku TIDAK di sini: dibaca dari tabel buku/buku_seri (migration 20261210100000).

export const META = {
  title: "Buku Fammi · Bacaan singkat untuk orang tua dan pendidik",
  description:
    "Ebook Fammi tentang komunikasi anak, perundungan, dan pubertas. Cukup dibaca sekali duduk, langsung di browser, lengkap dengan panduan praktik.",
};

export const NAV = [
  { id: "katalog", label: "Katalog" },
  { id: "seri", label: "Seri" },
  { id: "cara", label: "Cara membaca" },
  { id: "profil", label: "Tentang penerbit" },
];
export const NAV_KONTAK = "Kontak";
export const NAV_CTA = "Lihat katalog";

export const HERO = {
  eyebrow: "Fammi Penerbit · Buku pengasuhan dan pendidikan",
  judulTipis: "Bacaan singkat untuk",
  judulTebal: { sebelum: "", stabilo: "obrolan penting", sesudah: " bersama anak." },
  sub: "Komunikasi, perundungan, dan pubertas, dibahas dalam ebook yang cukup dibaca sekali duduk. Tiap judul memuat panduan praktik dan kuis untuk dicoba bersama anak, di rumah maupun di kelas.",
  ctaUtama: "Lihat semua judul",
  ctaKedua: "Tentang penerbit",
  angka: { judul: "Judul terbit", seri: "Seri", format: "Baca di browser" },
};

export const KATALOG = {
  eyebrow: "Katalog",
  judul: "Semua judul Fammi",
  sub: "Baca langsung di halaman ini, atau buka detailnya untuk melihat sinopsis dan info terbitan.",
  cariLabel: "Cari judul",
  cariPlaceholder: "Cari judul atau topik, mis. pubertas",
  semua: "Semua",
  jumlah: (n) => `${n} judul`,
  galat: { judul: "Katalog gagal dimuat", isi: "Periksa koneksi internet Anda, lalu muat ulang halaman.", aksi: "Muat ulang" },
  kosong: { judul: "Belum ada judul yang terbit", isi: "Judul pertama sedang disiapkan. Kunjungi lagi dalam beberapa hari." },
  takCocok: {
    judul: (cari) => (cari ? `Tidak ada judul untuk “${cari}”` : "Tidak ada judul di seri ini"),
    isi: "Coba kata lain, misalnya bullying atau pubertas.",
    aksi: "Lihat semua judul",
  },
};

export const KARTU = {
  baca: "Baca",
  detail: "Lihat detail",
  pdfMenyusul: "PDF menyusul",
  isbnAda: (isbn) => `ISBN ${isbn}`,
};

export const SERI = {
  eyebrow: "Seri",
  judul: "Satu topik, beberapa bagian",
  sub: "Tiap seri membahas satu topik secara berurutan. Mulai dari bagian 1, lalu lanjutkan ke bagian berikutnya.",
  jumlah: (n) => `${n} judul`,
  aksi: "Lihat judulnya",
};

export const CARA = {
  eyebrow: "Cara membaca",
  judul: "Mulai membaca dalam tiga langkah",
  langkah: [
    { judul: "Pilih judul", isi: "Buka halaman buku untuk membaca sinopsis dan info terbitannya." },
    { judul: "Baca di browser", isi: "Buku terbuka di halaman ini. Tanpa aplikasi dan tanpa daftar akun." },
    { judul: "Simpan offline", isi: "Simpan judulnya di perangkat, lalu baca lagi kapan saja walau tanpa internet." },
  ],
};

export const PROFIL = {
  eyebrow: "Tentang penerbit",
  judul: "Tentang Fammi",
  paragraf: [
    "Fammi adalah mitra edukasi dan kesejahteraan keluarga (educational & wellbeing partner) yang dikelola PT Fammi Indonesia Edutech di Kota Bandung, Jawa Barat. Fammi mendampingi orang tua, sekolah, dan pendidik lewat konten belajar, asesmen, dan program pendampingan tumbuh kembang anak.",
    "Buku Fammi disusun tim konten Fammi dan membahas pengasuhan positif, komunikasi keluarga, kesehatan dan keselamatan anak, serta masa pubertas. Bahasanya sederhana, dan tiap judul memuat latihan yang bisa langsung dipraktikkan di rumah maupun di sekolah.",
  ],
  visiLabel: "Visi",
  visi: "Menjadi mitra edukasi dan kesejahteraan bagi setiap keluarga Indonesia.",
  misiLabel: "Misi penerbitan",
  misi: "Menghadirkan bacaan praktis berbasis ilmu psikologi dan pendidikan yang mudah diakses orang tua dan pendidik.",
  identitasJudul: "Identitas penerbit",
  identitas: [
    { label: "Nama penerbit", nilai: "Fammi" },
    { label: "Badan hukum", nilai: "PT Fammi Indonesia Edutech" },
    { label: "Lini terbitan (imprint)", nilai: "Seri Ebook Premium Fammi" },
    { label: "Jenis terbitan", nilai: "Buku elektronik (PDF) nonfiksi" },
    { label: "Situs resmi", nilai: "fammi.ly", href: "https://fammi.ly" },
  ],
};

export const DETAIL = {
  remah: "Katalog",
  baca: "Baca sekarang",
  salin: "Salin tautan",
  tersalin: "Tautan tersalin",
  pdfMenyusul: "PDF menyusul",
  lainEyebrow: (seri) => seri || "Seri",
  lainJudul: "Bagian lain di seri ini",
  rincian: {
    penulis: "Penulis", penerbit: "Penerbit", seri: "Seri", format: "Format", halaman: "Jumlah halaman",
    tahun: "Tahun terbit", isbn: "ISBN", harga: "Harga",
  },
  seriBagian: (nama, bagian) => (bagian ? `${nama}, bagian ${bagian}` : nama),
  halaman: (n) => `${n} halaman`,
  tidakAda: {
    judul: "Judul tidak ditemukan",
    isi: "Tautannya mungkin salah ketik, atau judul ini belum terbit.",
    aksi: "Kembali ke katalog",
  },
};

export const PEMBACA = {
  membuka: "Membuka buku…",
  memuat: (persen) => (persen ? `Membuka buku · ${persen}%` : "Membuka buku…"),
  belumAda: { judul: "PDF judul ini belum tersedia", isi: "Kami sedang menyiapkannya. Coba buka lagi nanti." },
  gagal: { judul: "Buku gagal dibuka", isi: "Periksa koneksi internet Anda, lalu coba lagi.", aksi: "Coba lagi" },
  offline: {
    judul: "Buku ini belum disimpan offline",
    isi: "Sambungkan internet untuk membacanya. Simpan offline supaya lain kali bisa dibaca tanpa internet.",
  },
  akhir: "Anda sudah sampai di akhir buku.",
  tutupBuku: "Tutup buku",
  mode: {
    label: "Cara membaca",
    buku: "Buku",
    memanjang: "Memanjang",
    keterangan: {
      buku: "Dibalik seperti buku",
      memanjang: "Halaman berderet ke bawah",
    },
  },
  sebelumnya: "Halaman sebelumnya",
  berikutnya: "Halaman berikutnya",
  suaraNyala: "Matikan suara halaman",
  suaraMati: "Nyalakan suara halaman",
  petunjukBalik: "Geser atau ketuk tepi halaman untuk membalik",
};

/** Simpan offline: buku disimpan di dalam aplikasi, bukan diunduh sebagai berkas. */
// Pratinjau judul Draf untuk Admin Fammi (?pratinjau=1 dari Admin CMS > Katalog Buku).
export const PRATINJAU = {
  banner: "Pratinjau admin: judul berstatus Draf ikut tampil dan belum terlihat oleh pengunjung.",
};

export const OFFLINE = {
  simpan: "Simpan offline",
  simpanPanjang: "Simpan untuk dibaca offline",
  menyimpan: (persen) => `Menyimpan ${persen}%`,
  batal: "Batalkan penyimpanan",
  tersimpan: "Tersimpan offline",
  tersimpanUkuran: (ukuran) => `Tersimpan offline · ${ukuran}`,
  versiLama: "Ada versi baru",
  perbarui: "Perbarui salinan",
  hapus: "Hapus dari perangkat",
  galat: { gagal: "Gagal menyimpan. Coba lagi", penuh: "Memori perangkat penuh" },
  lencana: "Tersimpan",
  chip: "Tersimpan",
  menuLabel: "Pilihan buku tersimpan",
  banner: "Anda sedang offline. Buku yang tersimpan tetap bisa dibaca.",
  perluInternet: "Perlu internet",
};

export const PENERBIT = "PT Fammi Indonesia Edutech";

export const FOOTER = {
  slogan: "educational & wellbeing partner",
  alamat: [
    "Jl. Naripan No.53, Desa/Kelurahan Kebon Pisang,",
    "Kec. Sumur Bandung, Kota Bandung, Provinsi Jawa Barat,",
    "Kode Pos 40112",
  ],
  kolomPenerbit: "Penerbit",
  kolomKontak: "Kontak",
  email: "care@fammi.ly",
  situs: { label: "fammi.ly", href: "https://fammi.ly" },
  hakCipta: (tahun) => `© ${tahun} ${PENERBIT}. Hak cipta dilindungi undang-undang.`,
  penutup: "Fammi · Penerbit buku pendidikan dan pengasuhan",
};
