/**
 * Hasil screening contoh per skenario demo Talent & Life Design.
 *
 * Angka di sini final dan fiktif: prototipe tidak menghitung skor dari jawaban. Tiap skenario
 * membawa profil keluarga, hasil dua putaran (putaran kedua dipakai saat screening ulang), dan
 * rekomendasi misi. Label Sejalan/Berbeda dibaca dari `arahUtama` anak dan ortu. Teks memakai `{anak}`
 * dan `{ortu}`; nama sebenarnya diisi saat dibaca (hasilUntuk di keadaan.js).
 */

export const SKENARIO = {
  berbeda: {
    id: "berbeda",
    label: "Nara, SMP · arah berbeda",
    anak: { nama: "Nara", usia: 13, jenjang: "smp", kelas: "7 Melati", inisial: "NA" },
    ortu: { nama: "Ibu Dina", sapaan: "Ibu", inisial: "DN" },
    putaran: [
      {
        anak: { praktis: 44, cari: 78, kreatif: 86, sosial: 58, memimpin: 40, menata: 36 },
        ortu: { praktis: 38, cari: 76, kreatif: 62, sosial: 84, memimpin: 52, menata: 45 },
        arahUtama: { anak: "kreatif", ortu: "sosial" },
        tampakKeduanya: ["cari"],
        bigFive: {
          anak: { keterbukaan: 82, ketekunan: 61, ekstraversi: 48, keramahan: 74, ketenangan: 57 },
          ortu: { keterbukaan: 76, ketekunan: 66, ekstraversi: 58, keramahan: 81, ketenangan: 60 },
        },
        cuplikan: "{anak} menunjukkan ketertarikan kuat pada aktivitas kreatif, terutama saat ia bisa mewujudkan idenya sendiri.",
        ceritaAnak: "{anak} memilih kegiatan menggambar dan mencari tahu.",
        ceritaOrtu: "{ortu} melihat {anak} sering membantu adiknya dan senang menjelaskan hal baru.",
        bahanObrolan: [
          "{anak}, apa yang paling kamu nikmati saat menggambar?",
          "Ibu melihat {anak} senang menjelaskan. Menurut {anak}, kapan menjelaskan terasa seru?",
          "Kegiatan apa yang memakai gambar sekaligus menjelaskan sesuatu?",
        ],
        misi: ["komik-sains", "eksperimen-mini"],
      },
      {
        anak: { praktis: 46, cari: 84, kreatif: 88, sosial: 66, memimpin: 44, menata: 40 },
        ortu: { praktis: 40, cari: 80, kreatif: 76, sosial: 83, memimpin: 54, menata: 46 },
        arahUtama: { anak: "kreatif", ortu: "sosial" },
        tampakKeduanya: ["cari", "kreatif"],
        bigFive: {
          anak: { keterbukaan: 85, ketekunan: 68, ekstraversi: 52, keramahan: 76, ketenangan: 61 },
          ortu: { keterbukaan: 80, ketekunan: 71, ekstraversi: 60, keramahan: 82, ketenangan: 63 },
        },
        cuplikan: "Minat kreatif {anak} bertahan, dan kini lebih sering dipakai untuk menjelaskan sesuatu kepada orang lain.",
        ceritaAnak: "{anak} masih memilih menggambar, dan kini menambahkan menjelaskan lewat gambar.",
        ceritaOrtu: "{ortu} mulai melihat {anak} menggambar untuk menjelaskan pelajaran kepada adiknya.",
        bahanObrolan: [
          "Apa yang berubah dari cara {anak} menggambar sejak misi pertama?",
          "Bagian misi mana yang ingin diulang, dan mana yang ingin diganti?",
        ],
        misi: ["komik-sains", "eksperimen-mini"],
      },
    ],
  },

  selaras: {
    id: "selaras",
    label: "Nara, SMP · arah sejalan",
    anak: { nama: "Nara", usia: 13, jenjang: "smp", kelas: "7 Melati", inisial: "NA" },
    ortu: { nama: "Ibu Dina", sapaan: "Ibu", inisial: "DN" },
    putaran: [
      {
        anak: { praktis: 44, cari: 78, kreatif: 86, sosial: 58, memimpin: 40, menata: 36 },
        ortu: { praktis: 40, cari: 74, kreatif: 82, sosial: 66, memimpin: 46, menata: 42 },
        arahUtama: { anak: "kreatif", ortu: "kreatif" },
        tampakKeduanya: ["kreatif", "cari"],
        bigFive: {
          anak: { keterbukaan: 82, ketekunan: 61, ekstraversi: 48, keramahan: 74, ketenangan: 57 },
          ortu: { keterbukaan: 80, ketekunan: 64, ekstraversi: 50, keramahan: 76, ketenangan: 58 },
        },
        cuplikan: "{anak} menunjukkan ketertarikan kuat pada aktivitas kreatif, dan pengamatan di rumah menunjukkan hal yang sama.",
        ceritaAnak: "{anak} memilih kegiatan menggambar dan mencari tahu.",
        ceritaOrtu: "{ortu} sering melihat {anak} menggambar dan membuat karya di waktu luang.",
        bahanObrolan: [
          "{anak}, karya mana yang paling kamu banggakan sejauh ini?",
          "Hal baru apa yang ingin dicoba dengan gambar?",
        ],
        misi: ["komik-sains"],
      },
      {
        anak: { praktis: 46, cari: 82, kreatif: 89, sosial: 62, memimpin: 42, menata: 40 },
        ortu: { praktis: 42, cari: 78, kreatif: 86, sosial: 68, memimpin: 48, menata: 44 },
        arahUtama: { anak: "kreatif", ortu: "kreatif" },
        tampakKeduanya: ["kreatif", "cari"],
        bigFive: {
          anak: { keterbukaan: 85, ketekunan: 68, ekstraversi: 50, keramahan: 76, ketenangan: 61 },
          ortu: { keterbukaan: 82, ketekunan: 70, ekstraversi: 52, keramahan: 78, ketenangan: 62 },
        },
        cuplikan: "Arah kreatif {anak} makin terlihat, dengan ketekunan yang naik sejak misi berjalan.",
        ceritaAnak: "{anak} memilih menggambar dan menambahkan membuat komik.",
        ceritaOrtu: "{ortu} melihat {anak} menyelesaikan karya sampai tuntas lebih sering.",
        bahanObrolan: ["Bagian misi mana yang ingin diulang, dan mana yang ingin diganti?"],
        misi: ["komik-sains"],
      },
    ],
  },

  sd: {
    id: "sd",
    label: "Damar, SD · form ortu saja",
    anak: { nama: "Damar", usia: 10, jenjang: "sd", kelas: "4 Anggrek", inisial: "DM" },
    ortu: { nama: "Ibu Dina", sapaan: "Ibu", inisial: "DN" },
    putaran: [
      {
        anak: null,
        ortu: { praktis: 82, cari: 72, kreatif: 55, sosial: 60, memimpin: 42, menata: 48 },
        arahUtama: { anak: null, ortu: "praktis" },
        tampakKeduanya: [],
        bigFive: {
          anak: null,
          ortu: { keterbukaan: 70, ketekunan: 64, ekstraversi: 62, keramahan: 72, ketenangan: 58 },
        },
        cuplikan: "Menurut pengamatan ortu, {anak} paling bersemangat saat merakit dan memperbaiki benda.",
        ceritaAnak: null,
        ceritaOrtu: "{ortu} melihat {anak} betah membongkar mainan dan merakitnya kembali.",
        bahanObrolan: [
          "{anak}, benda apa yang paling ingin kamu buat sendiri?",
          "Kalau membuat sesuatu, bagian mana yang paling seru?",
        ],
        misi: ["rakit-alat"],
      },
      {
        anak: null,
        ortu: { praktis: 85, cari: 78, kreatif: 58, sosial: 62, memimpin: 46, menata: 54 },
        arahUtama: { anak: null, ortu: "praktis" },
        tampakKeduanya: [],
        bigFive: {
          anak: null,
          ortu: { keterbukaan: 73, ketekunan: 70, ekstraversi: 63, keramahan: 73, ketenangan: 60 },
        },
        cuplikan: "Minat praktis {anak} bertahan, dan ia makin sering bertanya cara kerja benda yang dirakitnya.",
        ceritaAnak: null,
        ceritaOrtu: "{ortu} melihat {anak} mulai mencatat langkah sebelum merakit.",
        bahanObrolan: ["Benda apa yang ingin {anak} buat berikutnya?"],
        misi: ["rakit-alat"],
      },
    ],
  },
};

export const SKENARIO_IDS = Object.keys(SKENARIO);

export function cariSkenario(id) {
  return Object.prototype.hasOwnProperty.call(SKENARIO, id) ? SKENARIO[id] : SKENARIO.berbeda;
}

/** Hasil putaran ke-n (mulai 1). Putaran di atas data yang tersedia memakai putaran terakhir. */
export function hasilPutaran(skenarioId, ke) {
  const daftar = cariSkenario(skenarioId).putaran;
  return daftar[Math.min(Math.max(ke, 1), daftar.length) - 1];
}

/** "sejalan" | "berbeda" | "ortu" (TK/SD, hanya pengamatan ortu). */
export function labelArah(hasil) {
  if (!hasil.arahUtama.anak) return "ortu";
  return hasil.arahUtama.anak === hasil.arahUtama.ortu ? "sejalan" : "berbeda";
}
