/**
 * Instrumen contoh prototipe Talent & Life Design (demo modul Minat Bakat Fammi).
 *
 * Seluruh pertanyaan, pilihan, dan nama dimensi di berkas ini DATA CONTOH. Tim psikolog Fammi yang
 * menentukan pertanyaan dan aturan penilaian produk; saat instrumen siap, ganti isi berkas ini dan
 * data/hasilContoh.js saja, layar ikut berubah. Prototipe tidak menilai jawaban: hasil yang tampil
 * dibaca dari data/hasilContoh.js menurut skenario.
 */

/** Enam arah minat (RIASEC) dengan nama sehari-hari. Warna mengikuti roda RIASEC di deck Fammi. */
export const ARAH = [
  { id: "praktis", huruf: "R", label: "Praktis", ringkas: "Senang merakit, memperbaiki, dan bekerja dengan tangan." },
  { id: "cari", huruf: "I", label: "Mencari Tahu", ringkas: "Senang bertanya, mengamati, dan mencari cara kerja sesuatu." },
  { id: "kreatif", huruf: "A", label: "Kreatif", ringkas: "Senang menggambar, menulis, dan mewujudkan ide sendiri." },
  { id: "sosial", huruf: "S", label: "Sosial", ringkas: "Senang membantu, menjelaskan, dan bekerja bersama orang lain." },
  { id: "memimpin", huruf: "E", label: "Memimpin", ringkas: "Senang mengajak, mengatur kelompok, dan mengambil inisiatif." },
  { id: "menata", huruf: "C", label: "Menata", ringkas: "Senang merapikan, mencatat, dan bekerja dengan langkah yang jelas." },
];

export const ARAH_IDS = ARAH.map((a) => a.id);

/** Sumbu enam arah minat untuk grafik jaring. */
export const SUMBU_ARAH = ARAH.map((a) => ({ id: a.id, label: a.label }));

const ARAH_MENURUT_ID = new Map(ARAH.map((a) => [a.id, a]));

export function cariArah(id) {
  return ARAH_MENURUT_ID.get(id) || null;
}

/** Lima dimensi kepribadian Big Five dengan nama sehari-hari. */
export const BIG_FIVE = [
  { id: "keterbukaan", label: "Keterbukaan", ringkas: "Tertarik pada ide dan pengalaman baru." },
  { id: "ketekunan", label: "Ketekunan", ringkas: "Menyelesaikan yang sudah dimulai." },
  { id: "ekstraversi", label: "Ekstraversi", ringkas: "Mendapat energi dari bertemu orang." },
  { id: "keramahan", label: "Keramahan", ringkas: "Peduli dan mudah bekerja sama." },
  { id: "ketenangan", label: "Ketenangan", ringkas: "Tetap tenang saat ada tekanan." },
];

/** Jenjang menentukan siapa yang mengisi: TK dan SD hanya ortu, SMP dan SMA anak dan ortu. */
export const JENJANG = [
  { id: "tk", label: "TK", usia: "4-6 tahun", form: ["ortu"] },
  { id: "sd", label: "SD", usia: "7-12 tahun", form: ["ortu"] },
  { id: "smp", label: "SMP", usia: "13-15 tahun", form: ["ortu", "anak"] },
  { id: "sma", label: "SMA", usia: "16-18 tahun", form: ["ortu", "anak"] },
];

export function cariJenjang(id) {
  return JENJANG.find((j) => j.id === id) || null;
}

export const SKALA = ["Jarang", "Kadang", "Sering", "Hampir selalu"];

/** Pilihan untuk pertanyaan "pilih kegiatan" (paling banyak dua). */
export const KEGIATAN = [
  { id: "gambar", label: "Menggambar", arah: "kreatif" },
  { id: "tahu", label: "Mencari tahu", arah: "cari" },
  { id: "bantu", label: "Membantu teman", arah: "sosial" },
  { id: "rakit", label: "Merakit benda", arah: "praktis" },
  { id: "ajak", label: "Memimpin kelompok", arah: "memimpin" },
  { id: "rapi", label: "Merapikan catatan", arah: "menata" },
];

/**
 * Pertanyaan contoh per form. jenis "skala" dijawab dengan indeks SKALA, jenis "pilih" dengan
 * daftar id KEGIATAN. `contoh` adalah jawaban skenario demo, dipakai tombol "Isi jawaban contoh".
 */
export const PERTANYAAN = {
  anak: [
    { id: "a1", jenis: "skala", teks: "Aku suka menggambar atau membuat sesuatu dari ideku sendiri.", contoh: 3 },
    { id: "a2", jenis: "skala", teks: "Kalau ada hal baru, aku ingin tahu cara kerjanya.", contoh: 3 },
    { id: "a3", jenis: "skala", teks: "Aku senang membantu teman yang sedang kesulitan.", contoh: 2 },
    { id: "a4", jenis: "skala", teks: "Aku suka merakit atau memperbaiki barang.", contoh: 1 },
    { id: "a5", jenis: "skala", teks: "Aku sering mengajak teman memulai sesuatu.", contoh: 1 },
    { id: "a6", jenis: "skala", teks: "Aku nyaman kalau barang dan jadwalku tertata.", contoh: 1 },
    { id: "a7", jenis: "skala", teks: "Aku mau mencoba lagi walau tadi belum berhasil.", contoh: 2 },
    { id: "a8", jenis: "pilih", teks: "Kegiatan mana yang paling ingin kamu lakukan akhir pekan ini?", contoh: ["gambar", "tahu"] },
  ],
  ortu: [
    { id: "o1", jenis: "skala", teks: "Anak saya mengisi waktu luang dengan menggambar atau membuat karya.", contoh: 2 },
    { id: "o2", jenis: "skala", teks: "Anak saya banyak bertanya tentang cara kerja sesuatu.", contoh: 3 },
    { id: "o3", jenis: "skala", teks: "Anak saya membantu adik atau temannya tanpa diminta.", contoh: 3 },
    { id: "o4", jenis: "skala", teks: "Anak saya senang menjelaskan hal baru kepada orang lain.", contoh: 3 },
    { id: "o5", jenis: "skala", teks: "Anak saya mengajak teman atau saudara memulai kegiatan.", contoh: 2 },
    { id: "o6", jenis: "skala", teks: "Anak saya merapikan barang atau catatannya tanpa disuruh.", contoh: 1 },
    { id: "o7", jenis: "skala", teks: "Anak saya mencoba lagi sesudah gagal pada percobaan pertama.", contoh: 2 },
    { id: "o8", jenis: "pilih", teks: "Kegiatan mana yang paling sering Anda lihat pada anak?", contoh: ["bantu", "tahu"] },
  ],
};

/** Pertanyaan tambahan pada screening ulang, tentang pengalaman dan pengamatan terbaru. */
export const PERTANYAAN_ULANG = {
  anak: { id: "au", jenis: "skala", teks: "Setelah menjalani misi, aku makin yakin dengan hal yang aku suka.", contoh: 3 },
  ortu: { id: "ou", jenis: "skala", teks: "Sejak menjalani misi, anak saya lebih sering memulai kegiatannya sendiri.", contoh: 2 },
};

/** Daftar pertanyaan satu form pada putaran tertentu (putaran kedua dan seterusnya dapat tambahan). */
export function pertanyaanForm(peran, putaranKe) {
  const dasar = PERTANYAAN[peran] || [];
  return putaranKe > 1 && PERTANYAAN_ULANG[peran] ? [...dasar, PERTANYAAN_ULANG[peran]] : dasar;
}

/** Screening diulang setiap enam bulan, terlepas dari durasi pendampingan. */
export const HARI_SCREENING_ULANG = 182;
