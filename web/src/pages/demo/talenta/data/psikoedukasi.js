/**
 * Materi psikoedukasi dan agenda Zoom contoh untuk demo Talent & Life Design. Semua fiktif.
 * `hari` pada agenda adalah selisih hari dari tanggal mulai demo (lihat keadaan.js).
 */

export const MATERI = [
  {
    id: "umpan-balik",
    judul: "Memberi umpan balik pada karya anak",
    menit: 4,
    tahap: "Sesuai tahap misi sekarang",
    pembuka: "Saat anak menunjukkan karyanya, ia sedang menunggu tahu apakah usahanya terlihat. Tanggapan pertama ortu menentukan apakah ia mau mencoba lagi.",
    isi: [
      "Mulai dari yang Anda pahami, bukan dari yang kurang. Ceritakan kembali isi karyanya dengan kata-kata Anda sendiri.",
      "Ajukan satu pertanyaan spesifik tentang satu bagian. Satu pertanyaan memberi anak arah, daftar koreksi membuatnya berhenti.",
      "Biarkan anak yang memutuskan bagian mana yang diperbaiki. Keputusan itu bagian dari latihannya.",
    ],
    coba: [
      "Baca satu bagian karya bersama anak.",
      "Ucapkan: “Aku paham bagian ini. Apa yang terjadi sebelum itu?”",
      "Tunggu jawabannya tanpa menyela.",
    ],
  },
  {
    id: "pilihan-berbeda",
    judul: "Saat pilihan anak berbeda dengan harapan ortu",
    menit: 5,
    tahap: "Sesuai hasil screening",
    pembuka: "Hasil anak dan pengamatan ortu bisa menunjuk arah yang berbeda. Perbedaan itu bahan percakapan, bukan tanda ada yang keliru.",
    isi: [
      "Anak menjawab dari apa yang ia rasakan, ortu mengamati dari apa yang terlihat. Keduanya sah dan saling melengkapi.",
      "Cari kegiatan yang memuat kedua arah. Satu fokus untuk dicoba dulu lebih berguna daripada perdebatan tentang siapa yang benar.",
      "Sepakati waktu untuk melihat lagi. Screening ulang enam bulan kemudian memberi kesempatan membaca perubahan.",
    ],
    coba: [
      "Tanyakan apa yang paling anak nikmati dari pilihannya.",
      "Sampaikan satu pengamatan Anda dengan contoh kejadian.",
      "Pilih satu fokus untuk dicoba selama satu misi.",
    ],
  },
  {
    id: "tanpa-label",
    judul: "Membaca hasil screening tanpa memberi label",
    menit: 3,
    tahap: "Materi dasar",
    pembuka: "Screening adalah titik awal untuk mencoba, bukan keputusan tentang masa depan anak.",
    isi: [
      "Hasil menunjukkan arah yang sedang kuat saat ini. Minat anak masih bisa bergeser seiring pengalaman.",
      "Hindari kalimat “kamu memang anak yang ...”. Ganti dengan “akhir-akhir ini kamu sering ...”.",
      "Pakai hasil untuk memilih kegiatan yang layak dicoba, lalu lihat apa yang anak rasakan saat menjalaninya.",
    ],
    coba: [
      "Sebutkan satu hal dari hasil yang membuat Anda penasaran.",
      "Tanyakan pendapat anak tentang hasilnya.",
    ],
  },
];

export function cariMateri(id) {
  return MATERI.find((m) => m.id === id) || null;
}

/** Agenda bulanan pada demo. Pertemuan dua minggu sekali adalah opsi jadwal program. */
export const AGENDA = [
  {
    id: "zoom-1",
    hari: 12,
    jam: "19.30 WIB",
    judul: "Memberi umpan balik pada karya anak",
    pemateri: "Psikolog pendamping Fammi",
    ringkas: "Latihan memberi satu tanggapan spesifik, memakai contoh karya dari peserta.",
  },
  {
    id: "zoom-2",
    hari: 42,
    jam: "19.30 WIB",
    judul: "Mendampingi saat anak ingin berhenti di tengah misi",
    pemateri: "Psikolog pendamping Fammi",
    ringkas: "Membedakan bosan, buntu, dan lelah, lalu memilih dukungan yang sesuai.",
  },
  {
    id: "zoom-3",
    hari: 72,
    jam: "19.30 WIB",
    judul: "Membaca perkembangan dari portofolio",
    pemateri: "Psikolog pendamping Fammi",
    ringkas: "Melihat perubahan karya bersama anak dan menyepakati langkah berikutnya.",
  },
];

export const CATATAN_JADWAL = "Jadwal bulanan. Opsi lain: dua minggu sekali.";

/** Contoh jalannya satu sesi interaktif, dibuka dari agenda. */
export const SESI_CONTOH = {
  judul: "Contoh sesi: memberi umpan balik pada karya anak",
  durasi: "60 menit lewat Zoom",
  bagian: [
    { menit: "10 menit", judul: "Situasi dari rumah", isi: "Tiga ortu menceritakan saat anak menunjukkan karya. Contoh: anak berhenti menggambar sesudah dikoreksi." },
    { menit: "20 menit", judul: "Latihan berpasangan", isi: "Peserta berlatih mengganti koreksi dengan satu pertanyaan spesifik, memakai karya contoh." },
    { menit: "20 menit", judul: "Tanya jawab dengan psikolog", isi: "Membahas situasi nyata yang dibawa peserta dan pilihan kalimat yang bisa dipakai." },
    { menit: "10 menit", judul: "Yang dibawa pulang", isi: "Tiap ortu menulis satu kalimat yang akan dicoba minggu ini dan mencatatnya di Perkembangan Anak." },
  ],
  polling: {
    tanya: "Apa yang biasanya Anda ucapkan pertama kali saat anak menunjukkan karya?",
    pilihan: [
      { label: "Memuji hasilnya", persen: 46 },
      { label: "Menunjukkan yang kurang", persen: 31 },
      { label: "Bertanya tentang prosesnya", persen: 23 },
    ],
  },
};
