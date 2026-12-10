// Seluruh teks landing page Screening PROTEK Pra Nikah (fammi.id/pranikah), satu tempat supaya
// mudah disunting. Ditulis ulang 2026-12-11 dengan panduan copywriting, marketing-psychology, dan
// copy-editing: yang dijual bukan tesnya, melainkan hasilnya bagi calon pengantin (peta diri dan
// pegangan tindak lanjut untuk memulai rumah tangga). Kalimat pendek, sapaan "Anda", tombol
// diawali kata kerja. Tidak ada testimoni, angka pengguna, atau klaim yang belum bisa dibuktikan.
//
// Produk B2C, konsep sama dengan laporan pegawai modul wa: screening diisi di luar FIR, diolah tim
// ahli Fammi, lalu laporan pribadi dibaca pemiliknya (keputusan pemilik produk 2026-12-11).
// Yang masih menunggu keputusan dan sengaja belum ditulis: harga, lama pengolahan, dan tautan
// formulir. Begitu ada, isi TAUTAN_DAFTAR; selama kosong, tombol daftar membuka email.
// Label aspek E masih usulan sampai butirnya diadaptasi psikolog (versi pegawai: "Eksplorasi
// Tempat Kerja").

import { FOOTER as FOOTER_FAMMI, PENERBIT } from "../buku/bukuKonten.js";

export const TAUTAN_DAFTAR = null;
export const EMAIL = FOOTER_FAMMI.email;
const SUBJEK_EMAIL = "Ikut Screening PROTEK Pra Nikah";
export const MAILTO = `mailto:${EMAIL}?subject=${encodeURIComponent(SUBJEK_EMAIL)}`;

export const META = {
  title: "Screening PROTEK Pra Nikah · Fammi",
  description:
    "Kenali enam sisi diri Anda sebelum menikah. Laporan pribadi berisi penjelasan dan langkah tindak lanjut yang bisa langsung dipraktikkan. Hanya Anda yang membacanya.",
};

export const NAV = [
  { id: "manfaat", label: "Manfaat" },
  { id: "cara", label: "Cara kerja" },
  { id: "aspek", label: "Yang diukur" },
  { id: "beda", label: "Bedanya" },
  { id: "tanya", label: "Tanya jawab" },
];
export const NAV_CTA = "Ikut screening";
export const CHIP_MEREK = "Pra Nikah";

export const HERO = {
  eyebrow: "Screening PROTEK · Untuk calon pengantin",
  judulTipis: "Kenali yang Anda bawa ke pernikahan,",
  judulTebal: { sebelum: "", stabilo: "sebelum hari H.", sesudah: "" },
  sub: "Screening PROTEK membaca enam sisi diri Anda, lalu memberi pegangan langkah demi langkah untuk memulai rumah tangga dengan lebih tenang.",
  ctaUtama: "Ikut screening",
  ctaKedua: "Lihat cara kerjanya",
  poin: [
    "Tahu sisi diri yang kuat dan yang rawan",
    "Dapat langkah tindak lanjut yang jelas",
    "Hanya Anda yang membaca hasilnya",
  ],
};

// Angka di semua cuplikan laporan adalah contoh tampilan, bukan hasil siapa pun, dan selalu
// diberi penanda.
export const PENANDA_CONTOH = "Contoh tampilan";

export const CONTOH_LAPORAN = {
  penanda: PENANDA_CONTOH,
  sapa: "Halo, Nadia",
  judul: "Skor PROTEK Anda",
  kategori: "Baik",
  pct: 79,
  aspek: { p: 78, r: 86, o: 81, t: 74, e: 69, k: 83 },
  catatan: "Ketuk satu aspek untuk membaca artinya bagi Anda.",
};

// Dua kartu kecil yang melayang di samping kartu laporan di hero.
export const KARTU_HERO = {
  arti: {
    label: "Artinya untuk Anda",
    isi: "Anda mudah percaya pada orang dekat. Saat berbeda pendapat, Anda cenderung diam dulu.",
  },
  langkah: {
    label: "Langkah minggu ini",
    isi: "Sampaikan satu kebutuhan dengan kalimat \"saya\".",
  },
};

export const MASALAH = {
  eyebrow: "Kenapa sebelum menikah",
  judul: "Persiapan menikah sering berhenti di hari H",
  sub: "Berbulan-bulan habis untuk gedung, seragam, dan berkas. Setelah resepsi selesai, yang tinggal adalah dua orang dengan kebiasaan masing-masing.",
  poin: [
    { judul: "Pola lama ikut terbawa", isi: "Cara keluarga Anda bertengkar, berdamai, dan mengatur uang bisa terulang tanpa disadari." },
    { judul: "Reaksi diri baru terlihat saat serumah", isi: "Cara Anda bereaksi saat lelah atau tertekan sering baru tampak setelah tinggal bersama." },
    { judul: "Ingin siap, tapi bingung mulai dari mana", isi: "Niatnya ada. Yang belum ada adalah gambaran bagian diri mana yang perlu disiapkan." },
  ],
};

export const MANFAAT = {
  eyebrow: "Yang Anda dapat",
  judul: "Bukan sekadar skor. Pegangan untuk memulai rumah tangga.",
  isi: [
    { ikon: "peta", judul: "Peta diri yang jujur", isi: "Tahu sisi mana yang sudah kuat dan bisa Anda andalkan saat rumah tangga diuji." },
    { ikon: "rawan", judul: "Titik rawan terlihat lebih awal", isi: "Bagian yang perlu disiapkan terlihat sekarang, saat masih ada waktu untuk memperbaikinya." },
    { ikon: "langkah", judul: "Langkah kecil yang bisa langsung dicoba", isi: "Tiap hasil disertai tindakan konkret untuk beberapa minggu ke depan, bukan nasihat umum." },
    { ikon: "obrolan", judul: "Bahan obrolan dengan calon pasangan", isi: "Pertanyaan refleksi yang bisa Anda bawa saat bicara berdua, bila Anda mau." },
  ],
};

export const CARA = {
  eyebrow: "Cara kerja",
  judul: "Tiga langkah, dari mengisi sampai punya pegangan",
  sub: "Ketuk tiap langkah untuk melihat tampilannya.",
  langkah: [
    { judul: "Isi screening", isi: "Jawab 42 pernyataan PROTEK dan pertanyaan kesiapan menikah dari ponsel. Tidak ada jawaban benar atau salah." },
    { judul: "Terima hasil screening", isi: "Tim ahli Fammi mengolah dan meninjau jawaban Anda. Laporannya Anda buka lewat akun pribadi di fammi.id/pranikah." },
    { judul: "Pegang tindak lanjutnya", isi: "Tiap aspek disertai penjelasan dan langkah kecil. Inilah pegangan yang Anda bawa ke rumah tangga." },
  ],
};

// Isi layar ponsel di bagian Cara kerja. Urutan layar mengikuti urutan langkah; langkah 2
// menampilkan tiga cuplikan laporan bergantian (salinan bentuk laporan pegawai modul wa).
export const LAYAR = {
  isi: {
    judul: "Screening PROTEK",
    ke: 12,
    total: 42,
    pernyataan: [
      "Saya merasa nyaman dengan diri saya apa adanya.",
      "Saya mudah menceritakan isi hati kepada orang dekat.",
    ],
    skalaKiri: "Sangat tidak sesuai",
    skalaKanan: "Sangat sesuai",
  },
  arti: {
    huruf: "R",
    label: "Relasi dengan Orang Lain",
    pct: 86,
    kategori: "Baik",
    arti: "Anda mudah percaya pada orang dekat dan senang berbagi waktu. Saat berbeda pendapat, Anda cenderung diam dulu supaya suasana tetap baik.",
    langkah: "Sebelum menikah, latih menyampaikan ketidaksetujuan kecil dengan tenang, supaya tidak menumpuk jadi diam yang panjang.",
  },
  kuatPerlu: {
    kuat: [
      { teks: "Punya orang untuk diajak bicara saat sulit", pct: 92 },
      { teks: "Menikmati kebersamaan dengan keluarga", pct: 89 },
      { teks: "Mudah memaafkan orang dekat", pct: 86 },
    ],
    perlu: [
      { teks: "Tetap tenang saat rencana berubah", pct: 54 },
      { teks: "Menyampaikan kebutuhan tanpa menunggu ditanya", pct: 58 },
      { teks: "Mengatur pengeluaran bulanan", pct: 61 },
    ],
  },
  langkah: {
    judul: "Langkah kecil yang bisa dicoba",
    daftar: [
      { jangka: "Minggu ini", judul: "Tulis tiga hal yang membuat Anda tenang saat tertekan", alasan: "Kenalkan ke calon pasangan sebelum konflik pertama." },
      { jangka: "Dua minggu", judul: "Sampaikan satu kebutuhan dengan kalimat \"saya\"", alasan: "Melatih bicara sebelum kecewa menumpuk." },
      { jangka: "Sebulan", judul: "Susun anggaran bulanan sederhana", alasan: "Menguatkan aspek Efektif Mengelola Keseharian." },
    ],
    refleksi: "Kebiasaan keluarga mana yang ingin Anda teruskan, dan mana yang ingin Anda ubah?",
  },
};

export const ASPEK_INTRO = {
  eyebrow: "Yang diukur",
  judul: "Enam sisi diri yang menopang rumah tangga",
  sub: "Tiap sisi diukur lewat tujuh pernyataan, lalu dijelaskan artinya untuk Anda yang akan menikah.",
};

export const ASPEK = [
  { kunci: "p", huruf: "P", label: "Penerimaan Diri", manfaat: "Merasa cukup dengan diri sendiri, tanpa menggantungkannya pada pasangan." },
  { kunci: "r", huruf: "R", label: "Relasi dengan Orang Lain", manfaat: "Hubungan yang hangat dan saling percaya jadi bekal saat berbeda pendapat." },
  { kunci: "o", huruf: "O", label: "Optimalisasi Potensi Diri", manfaat: "Terus bertumbuh, bukan menunggu pernikahan menyelesaikan semuanya." },
  { kunci: "t", huruf: "T", label: "Tujuan Hidup", manfaat: "Arah hidup sendiri memudahkan Anda menyusun arah bersama." },
  { kunci: "e", huruf: "E", label: "Efektif Mengelola Keseharian", manfaat: "Mengatur waktu, uang, dan urusan rumah dengan lebih tenang." },
  { kunci: "k", huruf: "K", label: "Kemandirian Personal", manfaat: "Mengambil keputusan dengan tenang, tanpa selalu menunggu persetujuan orang lain." },
];

export const KESIAPAN = {
  judul: "Ditambah pertanyaan kesiapan menikah",
  topik: ["Komunikasi dan konflik", "Keuangan", "Peran dalam rumah tangga", "Keluarga besar", "Rencana anak"],
};

export const BEDA = {
  eyebrow: "Bedanya",
  judul: "Bukan tes cocok-cocokan",
  sub: "Rumah tangga yang sehat dimulai dari dua orang yang mengenal dirinya. Karena itu screening ini membaca kesiapan Anda, bukan menebak kecocokan.",
  kolom: ["Tes kecocokan pada umumnya", "Screening PROTEK"],
  baris: [
    { aspek: "Yang dibaca", biasa: "Seberapa cocok Anda berdua", protek: "Seberapa siap diri Anda" },
    { aspek: "Hasilnya", biasa: "Skor atau label kepribadian", protek: "Penjelasan per aspek dan langkah tindak lanjut" },
    { aspek: "Disusun", biasa: "Umumnya dihitung otomatis", protek: "Diolah dan ditinjau tim ahli Fammi" },
    { aspek: "Setelah hasil keluar", biasa: "Selesai di angka", protek: "Ada pegangan untuk dipraktikkan" },
  ],
  bukti: "Kerangka PROTEK juga dipakai Fammi untuk asesmen kesejahteraan pegawai di lembaga pendidikan.",
};

export const PRIVASI = {
  eyebrow: "Privasi",
  judul: "Hasilnya hanya untuk Anda",
  poin: [
    { judul: "Dibuka lewat akun Anda", isi: "Laporan hanya terbuka untuk akun pribadi Anda." },
    { judul: "Tanpa akses pihak lain", isi: "Penyelenggara kelas pranikah, keluarga, dan calon pasangan tidak bisa membukanya. Anda yang memutuskan mau menunjukkannya atau tidak." },
    { judul: "Fammi memakai rekap tanpa nama", isi: "Tim ahli Fammi membaca jawaban untuk menyusun dan meninjau laporan. Selebihnya Fammi hanya memakai rekap tanpa nama untuk memperbaiki screening." },
    { judul: "Bukan diagnosis", isi: "Laporan menggambarkan jawaban Anda saat mengisi. Laporan ini bukan diagnosis dan bukan penentu jadi atau tidaknya menikah." },
  ],
};

export const TANYA = {
  eyebrow: "Tanya jawab",
  judul: "Yang sering ditanyakan",
  daftar: [
    { t: "Apakah ini tes kecocokan dengan calon pasangan?", j: "Bukan. Screening PROTEK membaca kesiapan diri Anda sendiri. Tidak ada skor cocok atau tidak cocok." },
    { t: "Apakah calon pasangan harus ikut?", j: "Tidak harus. Screening ini untuk satu orang. Bila calon pasangan ikut, masing-masing mendapat laporan sendiri." },
    { t: "Bagaimana jika skor saya rendah?", j: "Skor rendah di satu aspek berarti aspek itu bisa dikuatkan, bukan tanda Anda tidak siap menikah. Laporan memberi langkah kecil untuk mulai." },
    { t: "Apakah ini pemeriksaan psikologis?", j: "Bukan. Bila Anda merasa butuh bantuan profesional, laporan ini bisa jadi bahan awal saat berbicara dengan psikolog." },
    { t: "Kapan laporan bisa dibaca?", j: "Setelah jawaban Anda selesai diolah dan ditinjau tim ahli Fammi. Anda dikabari saat akun dan laporan siap." },
    { t: "Berapa biayanya?", j: "Tulis ke tim Fammi lewat tombol di bawah. Kami kirimkan informasi biaya dan tautan screening." },
  ],
};

export const IKUT = {
  judul: "Mulai rumah tangga dengan pegangan yang jelas",
  sub: "Isi screening, terima laporan pribadi, lalu bawa langkah tindak lanjutnya ke kehidupan berdua.",
  cta: "Tanya cara ikut",
  ctaDaftar: "Ikut screening",
  jaminan: ["Hanya Anda yang membaca hasilnya", "Ditinjau tim ahli Fammi", "Bukan diagnosis"],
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
  penutup: "Fammi · Screening PROTEK Pra Nikah",
};
