// Seluruh teks landing page Asesmen PROTEK Pra Nikah (fammi.id/pranikah), satu tempat supaya mudah
// disunting. Produk B2C: laporan pribadi yang hanya bisa dibuka pemiliknya (keputusan pemilik
// produk 2026-12-11). Kalimat pendek, sapaan "Anda", tombol diawali kata kerja.
//
// Yang masih menunggu keputusan dan sengaja belum ditulis di halaman: harga, lama pengolahan, dan
// tautan formulir isian. Begitu ada, isi TAUTAN_DAFTAR; selama kosong, tombol daftar membuka email.
// Label aspek E masih usulan sampai butirnya diadaptasi psikolog (versi pegawai: "Eksplorasi
// Tempat Kerja").

import { FOOTER as FOOTER_FAMMI, PENERBIT } from "../buku/bukuKonten.js";

export const TAUTAN_DAFTAR = null;
export const EMAIL = FOOTER_FAMMI.email;
const SUBJEK_EMAIL = "Ikut Asesmen PROTEK Pra Nikah";
export const MAILTO = `mailto:${EMAIL}?subject=${encodeURIComponent(SUBJEK_EMAIL)}`;

export const META = {
  title: "Asesmen PROTEK Pra Nikah · Fammi",
  description:
    "Asesmen kesejahteraan diri untuk calon pengantin. Enam aspek PROTEK, 42 pernyataan, dan laporan pribadi yang hanya bisa dibuka oleh Anda.",
};

export const NAV = [
  { id: "aspek", label: "Yang diukur" },
  { id: "laporan", label: "Laporan" },
  { id: "cara", label: "Cara ikut" },
  { id: "privasi", label: "Privasi" },
  { id: "tanya", label: "Tanya jawab" },
];
export const NAV_CTA = "Ikut asesmen";
export const CHIP_MEREK = "Pra Nikah";

export const HERO = {
  eyebrow: "Asesmen PROTEK · Untuk calon pengantin",
  judulTipis: "Sebelum menyiapkan pernikahan,",
  judulTebal: { sebelum: "", stabilo: "kenali diri Anda", sesudah: " dulu." },
  sub: "PROTEK membaca enam aspek kesejahteraan diri Anda lewat 42 pernyataan. Hasilnya laporan pribadi: yang sudah kuat, yang bisa dikuatkan, dan langkah kecil untuk dicoba sebelum akad.",
  ctaUtama: "Ikut asesmen",
  ctaKedua: "Lihat yang diukur",
  angka: [
    { nilai: "42", label: "pernyataan" },
    { nilai: "6", label: "aspek diri" },
    { nilai: "1", label: "pembaca: Anda" },
  ],
};

// Kartu laporan di hero. Angkanya contoh tampilan, bukan hasil siapa pun, dan diberi penanda.
export const CONTOH_LAPORAN = {
  penanda: "Contoh tampilan",
  sapa: "Halo, Nadia",
  judul: "Skor PROTEK Anda",
  kategori: "Baik",
  pct: 79,
  aspek: { p: 78, r: 86, o: 81, t: 74, e: 69, k: 83 },
  catatan: "Ketuk satu aspek untuk membaca artinya bagi Anda.",
};

export const ASPEK_INTRO = {
  eyebrow: "Yang diukur",
  judul: "Enam aspek, satu kata: PROTEK",
  sub: "Tiap aspek diukur lewat tujuh pernyataan. Laporan menjelaskan arti hasilnya untuk Anda yang akan menikah.",
};

export const ASPEK = [
  { kunci: "p", huruf: "P", label: "Penerimaan Diri", tanya: "Seberapa damai Anda dengan diri sendiri dan masa lalu, termasuk pola dari keluarga asal?" },
  { kunci: "r", huruf: "R", label: "Relasi dengan Orang Lain", tanya: "Seberapa mampu Anda membangun hubungan yang hangat dan saling percaya?" },
  { kunci: "o", huruf: "O", label: "Optimalisasi Potensi Diri", tanya: "Apakah Anda terus bertumbuh, bukan menunggu pernikahan menyelesaikan semuanya?" },
  { kunci: "t", huruf: "T", label: "Tujuan Hidup", tanya: "Apakah Anda punya arah sendiri yang bisa dipertemukan dengan arah pasangan?" },
  { kunci: "e", huruf: "E", label: "Efektif Mengelola Keseharian", tanya: "Seberapa siap Anda mengatur waktu, uang, dan urusan rumah sehari-hari?" },
  { kunci: "k", huruf: "K", label: "Kemandirian Personal", tanya: "Bisakah Anda mengambil keputusan dengan tenang, tanpa selalu menunggu persetujuan orang lain?" },
];

export const KESIAPAN = {
  judul: "Ditambah pertanyaan kesiapan menikah",
  topik: ["Komunikasi dan konflik", "Keuangan", "Peran dalam rumah tangga", "Keluarga besar", "Rencana anak"],
};

export const LAPORAN = {
  eyebrow: "Laporan Anda",
  judul: "Yang Anda baca setelah hasil terbit",
  sub: "Laporan dibuka di ponsel atau laptop, dengan panduan singkat saat pertama kali dibuka.",
  isi: [
    { ikon: "skor", judul: "Skor enam aspek", isi: "Persentase dan kategori tiap aspek, terbaca dalam satu layar." },
    { ikon: "arti", judul: "Artinya untuk Anda", isi: "Penjelasan tiap aspek sesuai pola jawaban Anda, termasuk aspek yang sudah kuat." },
    { ikon: "kuat", judul: "Yang kuat dan yang bisa dikuatkan", isi: "Pernyataan dengan skor tertinggi dan terendah Anda." },
    { ikon: "langkah", judul: "Langkah kecil", isi: "Dua sampai tiga hal yang bisa dicoba dalam beberapa minggu ke depan." },
    { ikon: "refleksi", judul: "Pertanyaan refleksi", isi: "Bahan renungan pribadi, atau bahan obrolan dengan calon pasangan bila Anda mau." },
  ],
};

export const CARA = {
  eyebrow: "Cara ikut",
  judul: "Empat langkah sampai laporan terbuka",
  langkah: [
    { judul: "Isi asesmen", isi: "Jawab pernyataan PROTEK dan pertanyaan kesiapan menikah. Tidak ada jawaban benar atau salah." },
    { judul: "Diolah tim ahli Fammi", isi: "Jawaban Anda dinilai, lalu laporannya disusun dan ditinjau tim ahli Fammi." },
    { judul: "Terima akun pribadi", isi: "Anda dikabari saat laporan siap, beserta akun untuk membukanya." },
    { judul: "Baca di fammi.id/pranikah", isi: "Masuk dengan akun Anda dan baca laporannya kapan saja." },
  ],
};

export const PRIVASI = {
  eyebrow: "Privasi",
  judul: "Laporan ini hanya untuk Anda",
  poin: [
    { judul: "Dibuka lewat akun Anda", isi: "Laporan hanya terbuka untuk akun pribadi Anda." },
    { judul: "Tanpa akses pihak lain", isi: "Penyelenggara kelas pranikah, keluarga, dan calon pasangan tidak bisa membukanya. Anda yang memutuskan mau menunjukkannya atau tidak." },
    { judul: "Fammi memakai rekap tanpa nama", isi: "Tim ahli Fammi membaca jawaban untuk menyusun dan meninjau laporan. Selebihnya Fammi hanya memakai rekap tanpa nama untuk memperbaiki asesmen." },
    { judul: "Bukan diagnosis", isi: "Laporan menggambarkan jawaban Anda saat mengisi. Laporan ini bukan diagnosis dan bukan penentu jadi atau tidaknya menikah." },
  ],
};

export const TANYA = {
  eyebrow: "Tanya jawab",
  judul: "Yang sering ditanyakan",
  daftar: [
    { t: "Apakah ini tes kecocokan dengan calon pasangan?", j: "Bukan. PROTEK membaca kesiapan diri Anda sendiri. Tidak ada skor cocok atau tidak cocok." },
    { t: "Apakah calon pasangan harus ikut?", j: "Tidak harus. Asesmen ini untuk satu orang. Bila calon pasangan ikut, masing-masing mendapat laporan sendiri." },
    { t: "Bagaimana jika skor saya rendah?", j: "Skor rendah di satu aspek berarti aspek itu bisa dikuatkan, bukan tanda Anda tidak siap menikah. Laporan memberi langkah kecil untuk mulai." },
    { t: "Apakah ini pemeriksaan psikologis?", j: "Bukan. Bila Anda merasa butuh bantuan profesional, laporan ini bisa jadi bahan awal saat berbicara dengan psikolog." },
    { t: "Kapan laporan bisa dibaca?", j: "Setelah jawaban Anda selesai diolah dan ditinjau. Anda dikabari saat akun dan laporan siap." },
  ],
};

export const IKUT = {
  judul: "Siap mengenali diri sebelum menikah?",
  sub: "Tulis ke tim Fammi untuk mendapatkan tautan asesmen dan informasi biaya.",
  cta: "Tanya cara ikut",
  ctaDaftar: "Daftar asesmen",
  sudahAkun: "Sudah mengisi? Halaman masuk laporan dibuka di sini saat laporan Anda siap.",
};

export const FOOTER = {
  slogan: FOOTER_FAMMI.slogan,
  alamat: FOOTER_FAMMI.alamat,
  pt: PENERBIT,
  kolomHalaman: "Halaman ini",
  kolomKontak: "Kontak",
  email: EMAIL,
  situs: FOOTER_FAMMI.situs,
  hakCipta: (tahun) => `© ${tahun} ${PENERBIT}.`,
  penutup: "Fammi · Asesmen PROTEK Pra Nikah",
};
