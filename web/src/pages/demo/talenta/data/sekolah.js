/**
 * Data sekolah contoh untuk demo Talent & Life Design: satu yayasan fiktif, tiga sekolah, enam
 * kelas, dan siswa yang sudah screening. Semua nama dan angka karangan.
 *
 * Baris siswa ditulis ringkas: [nama, arah utama, arah kedua, skor arah utama, tahap perjalanan,
 * opsi]. Skor arah lain diturunkan dari nama supaya tetap sama tiap dibuka (profilSiswa); ini
 * pembuat data contoh, bukan aturan penilaian. Tahap perjalanan: 1 screening selesai, 2 fokus
 * disepakati, 3 misi berjalan, 4 dukungan ortu tercatat, 5 portofolio terisi.
 */
import { ARAH_IDS, BIG_FIVE } from "./instrumen.js";

export const YAYASAN = { id: "ybc", nama: "Yayasan Bina Cendekia", pembina: "Ibu Sekar", inisial: "SK" };

const s = (nama, utama, kedua, kuat, tahap, opsi = {}) => ({ nama, utama, kedua, kuat, tahap, ...opsi });
const belum = (catatan, saran) => ({ perhatian: { jenis: "belum-menonjol", catatan, saran } });
const mapel = (nama, catatan, saran) => ({ perhatian: { jenis: "mapel", mapel: nama, catatan, saran } });

const DATA_SEKOLAH = [
  {
    id: "sd", nama: "SD Bina Cendekia", jenjang: "sd", kepala: "Ibu Marni", inisial: "MR",
    ekskulAda: ["pramuka", "sains", "ilustrasi"],
    kelas: [
      {
        id: "4-anggrek", nama: "4 Anggrek", wali: "Bu Wulan", inisial: "WL", jumlah: 26,
        siswa: [
          s("Damar", "praktis", "cari", 82, 3),
          s("Aisyah", "kreatif", "sosial", 80, 3),
          s("Rafi", "cari", "praktis", 78, 2),
          s("Keisha", "sosial", "kreatif", 83, 4),
          s("Fikri", "menata", "praktis", 54, 1, belum("Pengamatan ortu belum menunjukkan satu arah yang kuat.", "Tawarkan tiga kegiatan singkat berbeda selama sebulan, lalu catat mana yang ingin diulang.")),
          s("Lila", "menata", "cari", 74, 2),
          s("Nando", "cari", "praktis", 76, 3),
          s("Putri", "kreatif", "cari", 81, 5),
          s("Zidan", "memimpin", "sosial", 77, 2),
          s("Sari", "sosial", "menata", 79, 3),
          s("Tegar", "kreatif", "praktis", 75, 1),
          s("Wina", "cari", "kreatif", 80, 3, mapel("Bahasa Indonesia", "Kuat di pengamatan, masih kesulitan menuliskan hasilnya.", "Izinkan laporan berbentuk gambar berlabel sebelum beralih ke paragraf.")),
        ],
      },
      {
        id: "5-dahlia", nama: "5 Dahlia", wali: "Pak Hendra", inisial: "HD", jumlah: 27,
        siswa: [
          s("Adit", "praktis", "cari", 80, 3),
          s("Bunga", "kreatif", "sosial", 84, 4),
          s("Cahya", "sosial", "memimpin", 78, 2),
          s("Dimas", "cari", "menata", 82, 3),
          s("Elsa", "kreatif", "cari", 79, 3),
          s("Farel", "memimpin", "praktis", 75, 1),
          s("Gita", "menata", "sosial", 77, 2),
          s("Haikal", "sosial", "praktis", 51, 1, belum("Skor antar arah hampir rata.", "Libatkan dalam kegiatan kelas yang berganti peran tiap pekan.")),
          s("Intan", "sosial", "kreatif", 81, 5),
          s("Kevin", "praktis", "cari", 83, 3),
          s("Lintang", "cari", "kreatif", 76, 2),
          s("Mira", "menata", "cari", 74, 1),
        ],
      },
    ],
  },
  {
    id: "smp", nama: "SMP Bina Cendekia", jenjang: "smp", kepala: "Pak Arif", inisial: "AR",
    ekskulAda: ["pramuka", "osis", "sains", "pmr"],
    kelas: [
      {
        id: "7-melati", nama: "7 Melati", wali: "Bu Ratna", inisial: "RT", jumlah: 28,
        siswa: [
          s("Nara", "kreatif", "cari", 86, 3, { ortu: "sosial" }),
          s("Bima", "praktis", "cari", 52, 1, belum("Belum ada arah yang menonjol dari jawaban anak maupun pengamatan ortu.", "Beri kesempatan mencoba tiga kegiatan singkat: klub sains, mading, dan tutor sebaya. Catat mana yang ingin diulang.")),
          s("Salsa", "kreatif", "sosial", 80, 3, mapel("Matematika", "Minat kreatif kuat, latihan berulang membuatnya cepat berhenti.", "Pakai soal cerita bergambar dan izinkan menjelaskan jawabannya lewat sketsa.")),
          s("Raka", "cari", "menata", 84, 4),
          s("Tiara", "sosial", "memimpin", 82, 3),
          s("Gilang", "praktis", "cari", 78, 2),
          s("Hana", "menata", "cari", 76, 3),
          s("Dafa", "memimpin", "sosial", 81, 4, { ortu: "menata" }),
          s("Kirana", "kreatif", "cari", 83, 5),
          s("Yusuf", "cari", "praktis", 79, 2),
          s("Laras", "sosial", "kreatif", 77, 3),
          s("Evan", "cari", "menata", 74, 1),
        ],
      },
      {
        id: "7-kenanga", nama: "7 Kenanga", wali: "Pak Yoga", inisial: "YG", jumlah: 27,
        siswa: [
          s("Alya", "sosial", "kreatif", 85, 4),
          s("Rendi", "praktis", "cari", 82, 3),
          s("Zahra", "cari", "menata", 80, 5),
          s("Fajar", "memimpin", "sosial", 78, 3, { ortu: "praktis" }),
          s("Nadia", "kreatif", "sosial", 81, 2),
          s("Ilham", "menata", "cari", 75, 2),
          s("Sekar", "sosial", "memimpin", 79, 3),
          s("Bagas", "praktis", "memimpin", 73, 1),
          s("Citra", "kreatif", "cari", 84, 4),
          s("Rizky", "cari", "praktis", 50, 1, belum("Jawaban anak tersebar rata di semua arah.", "Ajak mengikuti dua ekskul percobaan selama satu bulan sebelum memilih.")),
          s("Maya", "menata", "sosial", 77, 3, mapel("IPA", "Rapi mencatat, ragu saat diminta menebak hasil percobaan.", "Beri lembar prediksi singkat sebelum praktikum supaya ia berani menduga.")),
          s("Arga", "cari", "kreatif", 82, 3),
        ],
      },
    ],
  },
  {
    id: "sma", nama: "SMA Bina Cendekia", jenjang: "sma", kepala: "Ibu Lestari", inisial: "LS",
    ekskulAda: ["osis", "debat", "sains", "pmr", "koding", "ilustrasi", "mading"],
    kelas: [
      {
        id: "10-cempaka", nama: "10 Cempaka", wali: "Bu Indah", inisial: "IN", jumlah: 30,
        siswa: [
          s("Anisa", "cari", "menata", 86, 4),
          s("Bayu", "memimpin", "sosial", 84, 3),
          s("Chandra", "praktis", "cari", 80, 2),
          s("Dewi", "sosial", "kreatif", 82, 3),
          s("Erlangga", "menata", "cari", 79, 2, { ortu: "memimpin" }),
          s("Fitri", "kreatif", "sosial", 85, 5),
          s("Galih", "praktis", "sosial", 55, 1, belum("Belum ada arah yang menonjol, dan ia belum memilih peminatan.", "Jadwalkan satu sesi dengan guru BK untuk memilih dua kegiatan percobaan.")),
          s("Hesti", "sosial", "memimpin", 81, 3),
          s("Irfan", "cari", "praktis", 83, 3),
          s("Jihan", "kreatif", "cari", 78, 2, mapel("Fisika", "Kuat di gagasan visual, tertinggal di hitungan.", "Minta ia menggambar peristiwanya dulu sebelum menulis rumus.")),
          s("Krisna", "memimpin", "menata", 80, 3),
          s("Lutfi", "kreatif", "praktis", 76, 1),
        ],
      },
      {
        id: "11-flamboyan", nama: "11 Flamboyan", wali: "Pak Reza", inisial: "RZ", jumlah: 29,
        siswa: [
          s("Mega", "kreatif", "cari", 87, 5),
          s("Naufal", "cari", "menata", 85, 4),
          s("Okta", "sosial", "memimpin", 80, 3),
          s("Pandu", "praktis", "cari", 82, 3),
          s("Qori", "menata", "cari", 78, 2),
          s("Rani", "sosial", "kreatif", 83, 3),
          s("Satria", "memimpin", "sosial", 86, 4, { ortu: "cari" }),
          s("Tasya", "kreatif", "sosial", 79, 2),
          s("Umar", "cari", "sosial", 53, 1, belum("Skor antar arah hampir rata pada dua screening.", "Tawarkan magang singkat di tiga unit kegiatan sekolah untuk mencari pengalaman pembanding.")),
          s("Vina", "cari", "kreatif", 81, 3),
          s("Wahyu", "cari", "praktis", 77, 1),
          s("Yola", "menata", "sosial", 75, 2),
        ],
      },
    ],
  },
];

function slug(teks) {
  return teks.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/** Sekolah, kelas, dan siswa dengan id dan rujukan induk terpasang. */
export const SEKOLAH = DATA_SEKOLAH.map((sek) => ({
  ...sek,
  kelas: sek.kelas.map((k) => ({
    ...k,
    sekolahId: sek.id,
    jenjang: sek.jenjang,
    siswa: k.siswa.map((x) => ({ ...x, id: `${k.id}.${slug(x.nama)}`, kelasId: k.id, sekolahId: sek.id, jenjang: sek.jenjang })),
  })),
}));

export const KELAS = SEKOLAH.flatMap((sek) => sek.kelas);
export const SISWA = KELAS.flatMap((k) => k.siswa);

/** Siswa yang datanya hidup dari alur keluarga di demo, per skenario. */
export const ID_SISWA_HIDUP = { nara: "7-melati.nara", damar: "4-anggrek.damar" };

export function cariSekolah(id) {
  return SEKOLAH.find((x) => x.id === id) || null;
}
export function cariKelas(id) {
  return KELAS.find((x) => x.id === id) || null;
}
export function cariSiswa(id) {
  return SISWA.find((x) => x.id === id) || null;
}
export function siswaSekolah(sekolahId) {
  return SISWA.filter((x) => x.sekolahId === sekolahId);
}

/** Jenjang TK/SD hanya memakai pengamatan ortu sebagai sumber. */
export function hanyaOrtu(jenjang) {
  return jenjang === "tk" || jenjang === "sd";
}

// Angka semu yang tetap untuk satu teks: hasilnya sama tiap dibuka.
function acak(teks, min, maks) {
  let h = 7;
  for (let i = 0; i < teks.length; i += 1) h = (h * 31 + teks.charCodeAt(i)) % 9973;
  return min + (h % (maks - min + 1));
}

function skorArah(siswa, utama, kedua, kuat, kunci) {
  const rata = siswa.perhatian?.jenis === "belum-menonjol";
  return Object.fromEntries(
    ARAH_IDS.map((id) => {
      if (id === utama) return [id, kuat];
      if (id === kedua) return [id, rata ? kuat - 3 : kuat - acak(`${siswa.id}${kunci}k`, 6, 12)];
      return [id, rata ? acak(`${siswa.id}${id}${kunci}`, 42, 50) : acak(`${siswa.id}${id}${kunci}`, 32, 56)];
    }),
  );
}

/**
 * Profil contoh satu siswa: skor enam arah dari jawaban anak (null untuk TK/SD) dan pengamatan
 * ortu, arah utama keduanya, dan ringkasan Big Five.
 */
export function profilSiswa(siswa) {
  const ortuSaja = hanyaOrtu(siswa.jenjang);
  const utamaOrtu = siswa.ortu || siswa.utama;
  const keduaOrtu = siswa.ortu ? siswa.utama : siswa.kedua;
  const bigFive = Object.fromEntries(BIG_FIVE.map((b) => [b.id, acak(`${siswa.id}${b.id}`, 48, 84)]));
  return {
    anak: ortuSaja ? null : skorArah(siswa, siswa.utama, siswa.kedua, siswa.kuat, "a"),
    ortu: skorArah(siswa, utamaOrtu, keduaOrtu, ortuSaja ? siswa.kuat : Math.max(siswa.kuat - 3, 48), "o"),
    arahUtama: { anak: ortuSaja ? null : siswa.utama, ortu: utamaOrtu },
    bigFive,
  };
}

/** Jumlah siswa per arah utama. */
export function hitungArah(daftar) {
  const hasil = Object.fromEntries(ARAH_IDS.map((id) => [id, 0]));
  for (const x of daftar) if (x.perhatian?.jenis !== "belum-menonjol") hasil[x.utama] += 1;
  return hasil;
}

/** Arah dengan siswa terbanyak, urut menurun. */
export function arahTeratas(daftar, banyak = 2) {
  const hitung = hitungArah(daftar);
  return [...ARAH_IDS].sort((a, b) => hitung[b] - hitung[a]).slice(0, banyak);
}

export const TAHAP_PERJALANAN = [
  { ke: 1, label: "Screening selesai", pendek: "Screening" },
  { ke: 2, label: "Fokus disepakati", pendek: "Fokus" },
  { ke: 3, label: "Misi berjalan", pendek: "Misi" },
  { ke: 4, label: "Dukungan ortu tercatat", pendek: "Ortu terlibat" },
  { ke: 5, label: "Portofolio terisi", pendek: "Portofolio" },
];

/** Jumlah siswa yang sudah mencapai tiap tahap perjalanan. */
export function corong(daftar) {
  return TAHAP_PERJALANAN.map((t) => ({ ...t, jumlah: daftar.filter((x) => x.tahap >= t.ke).length }));
}

export function perluPerhatian(daftar) {
  return daftar.filter((x) => x.perhatian);
}

/** Peluang eksplorasi dan dukungan per arah minat. */
export const PELUANG = {
  praktis: {
    ruang: ["Prakarya", "IPA lewat praktikum", "PJOK"],
    perhatian: ["Bahasa Indonesia saat menulis panjang"],
    ekskul: ["robotik", "pramuka"],
    kegiatan: "Proyek merakit alat peraga kelas",
    sekolah: "Beri peran teknisi alat saat praktikum.",
    rumah: "Libatkan saat memperbaiki atau merakit barang di rumah.",
    belajar: "Mulai materi dari benda nyata yang bisa dibongkar atau dirakit.",
  },
  cari: {
    ruang: ["IPA", "Matematika", "Informatika"],
    perhatian: ["Seni Budaya saat tampil di depan kelas"],
    ekskul: ["sains", "koding"],
    kegiatan: "Penelitian kecil dengan satu pertanyaan sendiri",
    sekolah: "Beri pertanyaan terbuka dan waktu untuk mencari jawabannya.",
    rumah: "Tanggapi pertanyaannya dengan mengajak mencari tahu bersama.",
    belajar: "Buka pelajaran dengan satu pertanyaan yang belum dijawab buku.",
  },
  kreatif: {
    ruang: ["Seni Budaya", "Bahasa Indonesia saat menulis kreatif", "IPA lewat proyek visual"],
    perhatian: ["Matematika saat latihan berulang"],
    ekskul: ["ilustrasi", "mading"],
    kegiatan: "Mading atau komik untuk menjelaskan pelajaran",
    sekolah: "Izinkan tugas dikumpulkan dalam bentuk gambar, poster, atau komik.",
    rumah: "Sediakan alat gambar dan satu tempat untuk memajang karya.",
    belajar: "Beri pilihan bentuk tugas: tulisan, gambar, atau poster.",
  },
  sosial: {
    ruang: ["PPKn", "IPS", "Bahasa Indonesia saat diskusi"],
    perhatian: ["Matematika saat kerja mandiri"],
    ekskul: ["pmr", "tutor"],
    kegiatan: "Tutor sebaya untuk teman sekelas",
    sekolah: "Beri peran menjelaskan ulang materi kepada kelompoknya.",
    rumah: "Minta ia menjelaskan pelajaran hari ini kepada anggota keluarga.",
    belajar: "Pakai kerja berpasangan dengan peran menjelaskan dan bertanya.",
  },
  memimpin: {
    ruang: ["IPS", "PPKn saat debat", "Proyek kelompok"],
    perhatian: ["IPA saat mencatat data dengan teliti"],
    ekskul: ["osis", "debat"],
    kegiatan: "Menjadi koordinator satu kegiatan kelas",
    sekolah: "Beri tanggung jawab mengatur pembagian tugas kelompok.",
    rumah: "Ajak merencanakan satu kegiatan keluarga dari awal sampai selesai.",
    belajar: "Beri proyek kelompok dengan target dan tenggat yang jelas.",
  },
  menata: {
    ruang: ["Matematika", "Informatika", "IPS saat mengolah data"],
    perhatian: ["Seni Budaya saat tugas bebas tanpa contoh"],
    ekskul: ["koding", "perpustakaan"],
    kegiatan: "Mengelola data atau arsip kegiatan kelas",
    sekolah: "Beri peran pencatat dan pengolah data dalam proyek.",
    rumah: "Ajak menyusun jadwal dan daftar kebutuhan keluarga.",
    belajar: "Sertakan langkah kerja dan contoh hasil yang jelas.",
  },
};

// Tiap kegiatan dipasangkan dengan satu arah minat utama supaya hitungan peminatnya mudah dibaca.
export const EKSKUL = [
  { id: "ilustrasi", label: "Klub Ilustrasi", arah: ["kreatif"] },
  { id: "mading", label: "Mading dan Jurnalistik", arah: ["kreatif"] },
  { id: "sains", label: "Klub Sains", arah: ["cari"] },
  { id: "koding", label: "Klub Koding", arah: ["menata"] },
  { id: "robotik", label: "Robotik", arah: ["praktis"] },
  { id: "pramuka", label: "Pramuka", arah: ["praktis"] },
  { id: "pmr", label: "PMR", arah: ["sosial"] },
  { id: "tutor", label: "Tutor Sebaya", arah: ["sosial"] },
  { id: "osis", label: "OSIS", arah: ["memimpin"] },
  { id: "debat", label: "Debat", arah: ["memimpin"] },
  { id: "perpustakaan", label: "Tim Perpustakaan", arah: ["menata"] },
];

export function cariEkskul(id) {
  return EKSKUL.find((e) => e.id === id) || null;
}

/** Peluang untuk satu siswa. Nara memakai contoh dari skenario demo. */
export function peluangSiswa(siswa) {
  const dasar = PELUANG[siswa.utama];
  const kedua = PELUANG[siswa.kedua];
  if (siswa.id === ID_SISWA_HIDUP.nara) {
    return {
      ruang: ["IPA lewat proyek visual", "Seni Budaya", "Bahasa Indonesia saat menulis kreatif"],
      perhatian: ["Matematika saat latihan berulang"],
      ekskul: ["ilustrasi", "mading"],
      kegiatan: ["Mading sains kelas", "Lomba poster sains tingkat sekolah"],
      sekolah: ["Izinkan laporan IPA dikumpulkan sebagai komik atau poster.", "Ajak mencoba klub ilustrasi selama satu bulan."],
      rumah: ["Baca satu panel karyanya dan ajukan satu pertanyaan spesifik.", "Sediakan waktu menggambar tanpa gangguan dua kali sepekan."],
    };
  }
  return {
    ruang: dasar.ruang,
    perhatian: siswa.perhatian?.jenis === "mapel" ? [siswa.perhatian.mapel, ...dasar.perhatian] : dasar.perhatian,
    ekskul: [...new Set([...dasar.ekskul, kedua.ekskul[0]])].slice(0, 3),
    kegiatan: [dasar.kegiatan, kedua.kegiatan],
    sekolah: [dasar.sekolah, kedua.sekolah],
    rumah: [dasar.rumah, kedua.rumah],
  };
}

/** Peran dalam kelompok proyek menurut arah minat. */
const PERAN_KELOMPOK = {
  cari: "Pengamat", menata: "Pengamat",
  kreatif: "Pembuat visual", praktis: "Pembuat visual",
  sosial: "Penyaji", memimpin: "Penyaji",
};
export const URUTAN_PERAN = ["Pengamat", "Pembuat visual", "Penyaji"];

export function peranKelompok(siswa) {
  return PERAN_KELOMPOK[siswa.utama];
}

/**
 * Contoh pengelompokan: tiap kelompok memuat tiga peran. Siswa dibagi bergiliran per peran supaya
 * tiap kelompok mendapat pengamat, pembuat visual, dan penyaji.
 */
export function susunKelompok(daftar, banyakKelompok = 4) {
  const kelompok = Array.from({ length: banyakKelompok }, (_, i) => ({ nama: `Kelompok ${i + 1}`, anggota: [] }));
  for (const peran of URUTAN_PERAN) {
    daftar.filter((x) => peranKelompok(x) === peran).forEach((x) => {
      // Kelompok dengan anggota paling sedikit mendapat giliran, supaya ukuran tetap rata.
      const tujuan = [...kelompok].sort((a, b) => a.anggota.length - b.anggota.length)[0];
      tujuan.anggota.push({ id: x.id, nama: x.nama, peran });
    });
  }
  return kelompok;
}

/** Jumlah siswa yang arah utama atau keduanya cocok dengan tiap ekskul, dan apakah ekskulnya ada. */
export function peminatEkskul(sekolah) {
  const daftar = siswaSekolah(sekolah.id).filter((x) => x.perhatian?.jenis !== "belum-menonjol");
  return EKSKUL.map((e) => ({
    ...e,
    ada: sekolah.ekskulAda.includes(e.id),
    peminat: daftar.filter((x) => e.arah.includes(x.utama)).length,
  }))
    .filter((e) => e.peminat > 0)
    .sort((a, b) => b.peminat - a.peminat);
}

/** Saran tingkat kelas: contoh khusus bila ada, lalu saran menurut dua arah terbanyak. */
const SARAN_KELAS_KHUSUS = {
  "7-melati": {
    judul: "Bentuk kelompok proyek IPA dengan tiga peran",
    isi: "Bagi kelas menjadi kelompok dengan peran pengamat, pembuat visual, dan penyaji. Tiap siswa memegang peran yang dekat dengan arah minatnya.",
  },
};

export function saranKelas(kelas) {
  const [a, b] = arahTeratas(kelas.siswa);
  const daftar = [];
  if (SARAN_KELAS_KHUSUS[kelas.id]) daftar.push({ ...SARAN_KELAS_KHUSUS[kelas.id], arah: null });
  daftar.push({ judul: "Sesuaikan pembuka pelajaran", isi: PELUANG[a].belajar, arah: a });
  daftar.push({ judul: "Beri ruang untuk arah kedua kelas", isi: PELUANG[b].belajar, arah: b });
  return daftar;
}

/** Saran tingkat sekolah dari pola lintas kelas. */
export function saranSekolah(sekolah) {
  const ekskulBaru = peminatEkskul(sekolah).find((e) => !e.ada);
  const [a] = arahTeratas(siswaSekolah(sekolah.id), 1);
  const daftar = [];
  if (ekskulBaru) {
    daftar.push({
      judul: `Buka ${ekskulBaru.label} sebagai kegiatan pilihan`,
      isi: `${ekskulBaru.peminat} siswa yang sudah screening punya arah minat yang cocok, dan kegiatan ini belum tersedia.`,
    });
  }
  daftar.push({ judul: "Jadikan arah terbanyak sebagai tema proyek lintas kelas", isi: PELUANG[a].kegiatan + " bisa dijalankan sebagai proyek bersama antar kelas satu semester." });
  daftar.push({ judul: "Dampingi siswa yang minatnya belum menonjol", isi: "Sediakan pekan mencoba kegiatan tiap awal semester, lalu pantau lewat screening ulang." });
  return daftar;
}

/** Saran tingkat yayasan dari pola lintas sekolah. */
export const SARAN_YAYASAN = [
  {
    judul: "Buka jalur kegiatan kreatif yang bersambung dari SD sampai SMA",
    isi: "Arah Kreatif dan Mencari Tahu muncul kuat di ketiga sekolah. Kegiatan yang bersambung antar jenjang menjaga minat itu tetap punya tempat.",
  },
  {
    judul: "Samakan jadwal screening ulang tiap semester",
    isi: "Jadwal yang sama di tiga sekolah membuat perubahan minat bisa dibaca lintas jenjang pada periode yang sama.",
  },
  {
    judul: "Bekali wali kelas membaca peta kelas",
    isi: "Satu sesi per semester untuk berlatih menyusun kelompok dan pilihan tugas dari peta minat bakat kelasnya.",
  },
];
