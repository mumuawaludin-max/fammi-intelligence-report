/**
 * Konten halaman Profil Fammi (company profile empat layanan).
 *
 * FASE 1: kerangka. Judul section sudah final, isi paragraf masih placeholder
 * bertanda [ ... ] dan akan diganti copy final di Fase 2. Semua tautan luar
 * memakai placeholder di LINKS sampai pemilik produk mengisi nilainya.
 *
 * Halaman ini berdiri sendiri, tidak membaca Supabase dan tidak menyentuh
 * sesi login. Jangan mengimpor apa pun dari lib/auth atau hooks data modul.
 */

// TODO(pemilik produk): isi semua tautan ini sebelum tayang.
export const LINKS = {
  wa: "#todo-link-wa",            // [LINK-WA]
  fijDaftar: "#todo-link-fij",    // [LINK-FIJ-DAFTAR]
  cwPage: "#todo-link-cw",        // [LINK-CW-PAGE]
  email: "#todo-email-kontak",    // [EMAIL-KONTAK]
  instagram: "#todo-link-ig",     // [LINK-IG]
  youtube: "#todo-link-yt",       // [LINK-YT]
  linkedin: "#todo-link-li",      // [LINK-LI]
};

export const NAV = {
  layanan: [
    { id: "prevention", label: "Prevention" },
    { id: "report", label: "Report" },
    { id: "journey", label: "Journey", segeraHadir: true },
    { id: "culture-wellbeing", label: "Culture & Wellbeing" },
  ],
  lainnya: [
    { id: "cerita", label: "Cerita Pengguna" },
    { id: "cara-kerja", label: "Cara Kami Bekerja" },
    { id: "faq", label: "FAQ" },
  ],
  cta: "Hubungi Tim Fammi",
};

export const HERO = {
  eyebrow: "FAMMI | KONSULTAN PENDIDIKAN DAN PSIKOLOGI SEKOLAH",
  headline: { sebelum: "Satu ekosistem untuk ", aksen: "memahami siswa", sesudah: ", menguatkan guru, dan menenangkan orang tua." },
  sub: "[Placeholder subheadline hero, diisi di Fase 2]",
  ctaPrimer: "Hubungi Tim Fammi",
  ctaSekunder: "Lihat Empat Layanan",
  gambar: "IMG-HERO",
};

export const TRUST = {
  headline: { sebelum: "Dipercaya ", aksen: "sekolah dan lembaga", sesudah: " di berbagai kota Indonesia." },
  sub: "[Placeholder subcopy trust strip, diisi di Fase 2]",
  // Slot logo menunggu konfirmasi Checkpoint 0; sementara dua belas kotak placeholder.
  logos: Array.from({ length: 12 }, (_, i) => `LOGO-${String(i + 1).padStart(2, "0")}`),
  linkCerita: "Lihat cerita pengguna",
};

export const LAYANAN = {
  headline: { sebelum: "Empat layanan, ", aksen: "satu data", sesudah: " siswa dan guru yang saling melengkapi." },
  intro: "[Placeholder intro section layanan, diisi di Fase 2]",
  items: [
    {
      id: "prevention",
      eyebrow: "LAYANAN 01",
      nama: "Fammi Intelligence Prevention & Crisis Management System for School",
      tagline: "Cegah sebelum terjadi, tangani sebelum membesar.",
      paragraf: ["[Placeholder paragraf 1]", "[Placeholder paragraf 2]"],
      poinBernomor: true,
      poin: ["[Langkah 1]", "[Langkah 2]", "[Langkah 3]", "[Langkah 4]"],
      cta: { label: "Mulai dari Crisis Readiness", href: LINKS.wa },
      gambar: "IMG-LAYANAN-1",
    },
    {
      id: "report",
      eyebrow: "LAYANAN 02",
      nama: "Fammi Intelligence Report",
      tagline: "Perkembangan siswa, terbaca lebih jelas.",
      paragraf: ["[Placeholder paragraf 1]", "[Placeholder paragraf 2]"],
      poin: ["[Poin 1]", "[Poin 2]", "[Poin 3]", "[Poin 4]"],
      cta: { label: "Jadwalkan Demo", href: LINKS.wa },
      gambar: "IMG-LAYANAN-2",
    },
    {
      id: "journey",
      eyebrow: "LAYANAN 03",
      segeraHadir: true,
      nama: "Fammi Intelligence Journey",
      tagline: "Minat dan bakat anak, dipetakan lalu didampingi.",
      paragraf: ["[Placeholder paragraf 1]", "[Placeholder paragraf 2]"],
      poin: ["[Poin 1]", "[Poin 2]", "[Poin 3]"],
      cta: { label: "Daftar sebagai sekolah uji coba pertama", href: LINKS.fijDaftar },
      gambar: "IMG-LAYANAN-3",
    },
    {
      id: "culture-wellbeing",
      eyebrow: "LAYANAN 04",
      nama: "Fammi Intelligence Culture & Wellbeing Development",
      tagline: "Menjaga performa tim dimulai dari memahami manusianya.",
      paragraf: ["[Placeholder paragraf 1]", "[Placeholder paragraf 2]"],
      poin: ["[Poin 1]", "[Poin 2]", "[Poin 3]"],
      cta: { label: "Lihat Program Lengkap", href: LINKS.cwPage },
      gambar: "IMG-LAYANAN-4",
    },
  ],
};

export const MANFAAT = {
  headline: { sebelum: "Satu platform, manfaat untuk ", aksen: "setiap peran", sesudah: "." },
  kartu: [
    { judul: "Yayasan", isi: "[Placeholder manfaat yayasan]", gambar: "IMG-KARTU-YAYASAN" },
    { judul: "Kepala Sekolah", isi: "[Placeholder manfaat kepala sekolah]", gambar: "IMG-KARTU-KEPSEK" },
    { judul: "Guru, Wali Kelas, dan BK", isi: "[Placeholder manfaat guru]", gambar: "IMG-KARTU-GURU" },
    { judul: "Orang Tua", isi: "[Placeholder manfaat orang tua]", gambar: "IMG-KARTU-ORTU" },
  ],
};

// TODO(pemilik produk): angka dan label menunggu konfirmasi Checkpoint 0.
// Jangan mengisi dari sumber lain. Selama null, blok menampilkan placeholder.
export const ANGKA = {
  headline: { sebelum: "Rekam jejak yang ", aksen: "bisa diperiksa", sesudah: "." },
  blok: [
    { angka: null, label: "[LABEL-1]", placeholder: "[ANGKA-1]" },
    { angka: null, label: "[LABEL-2]", placeholder: "[ANGKA-2]" },
    { angka: null, label: "[LABEL-3]", placeholder: "[ANGKA-3]" },
  ],
};

// Testimoni menunggu konfirmasi Checkpoint 0 (sumber: content/fammi-ly-extract.md).
export const CERITA = {
  headline: { sebelum: "Apa kata sekolah dan orang tua yang ", aksen: "sudah memakainya", sesudah: "." },
  utama: { kutipan: "[Testimoni utama, menunggu konfirmasi]", nama: "[Nama]", jabatan: "[Jabatan]", lembaga: "[Lembaga]", foto: null },
  kartu: [
    { kutipan: "[Testimoni 2, menunggu konfirmasi]", nama: "[Nama]", jabatan: "[Jabatan]", lembaga: "[Lembaga]" },
    { kutipan: "[Testimoni 3, menunggu konfirmasi]", nama: "[Nama]", jabatan: "[Jabatan]", lembaga: "[Lembaga]" },
    { kutipan: "[Testimoni 4, menunggu konfirmasi]", nama: "[Nama]", jabatan: "[Jabatan]", lembaga: "[Lembaga]" },
  ],
};

export const CARA_KERJA = {
  headline: { sebelum: "Tiga prinsip yang berlaku di ", aksen: "semua layanan", sesudah: " Fammi." },
  intro: "[Placeholder intro dua kalimat, diisi di Fase 2]",
  kartu: [
    { judul: "Berbasis bukti", isi: "[Placeholder]", gambar: "IMG-PRINSIP-1" },
    { judul: "Privasi berlapis", isi: "[Placeholder]", gambar: "IMG-PRINSIP-2" },
    { judul: "Laporan untuk dipakai", isi: "[Placeholder]", gambar: "IMG-PRINSIP-3" },
  ],
};

export const FAQ = {
  headline: "Pertanyaan yang sering diajukan",
  items: [
    { t: "Kami harus mulai dari layanan yang mana?", j: "[Jawaban, diisi di Fase 2]" },
    { t: "Apakah harus memakai semua layanan sekaligus?", j: "[Jawaban, diisi di Fase 2]" },
    { t: "Apakah ini menambah beban guru?", j: "[Jawaban, diisi di Fase 2]" },
    { t: "Bagaimana keamanan data siswa dan guru?", j: "[Jawaban, diisi di Fase 2]" },
    { t: "Apakah cocok untuk sekolah kecil?", j: "[Jawaban, diisi di Fase 2]" },
    { t: "Berapa biayanya?", j: "[Jawaban, diisi di Fase 2]" },
  ],
};

export const PENUTUP = {
  headline: { sebelum: "Mulai dari satu percakapan tentang ", aksen: "sekolah Anda", sesudah: "." },
  sub: "[Placeholder subcopy penutup, diisi di Fase 2]",
  cta: "Hubungi Tim Fammi",
};

export const FOOTER = {
  perusahaan: "PT Fammi Edutech Indonesia, Bandung",
  email: "[EMAIL-KONTAK]",
  wa: "[LINK-WA]",
  sosial: [
    { label: "Instagram", handle: "@fammimenemani", href: LINKS.instagram, ikon: "ig" },
    { label: "YouTube", handle: "Fammi Official", href: LINKS.youtube, ikon: "yt" },
    { label: "LinkedIn", handle: "Fammi", href: LINKS.linkedin, ikon: "li" },
  ],
  privasi: "Seluruh data dikelola dengan prinsip privasi berlapis: laporan individu privat, laporan pimpinan agregat tanpa nama.",
  copyright: "© 2026 PT Fammi Edutech Indonesia",
};

export const META = {
  title: "Profil Fammi | Konsultan Pendidikan dan Psikologi Sekolah",
  description: "Empat layanan Fammi untuk sekolah dan keluarga: pencegahan perundungan, rapor karakter dan akademik digital, pengembangan minat bakat, serta budaya kerja dan kesejahteraan guru.",
};
