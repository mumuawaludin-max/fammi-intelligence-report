/**
 * Data layar Gerakan PROTEKSI (dasbor sekolah) prototipe Sekolah Proteksi, 2026-12-03.
 *
 * Laporan sisi sekolah untuk proses bisnis yang dijalankan aplikasi remaja dan orang tua:
 *   - gim Sekolah PROTEKSI: tempat rawan yang sudah terang, dan syarat sekolah menyala (semua tempat
 *     terang DAN 80% siswa menjalankan misi; 80% orang tua juga = skin keluarga). Angkanya dibaca
 *     dari keadaan gim keluarga di konteks (gim/gimAturan.js), jadi sama persis dengan yang dilihat
 *     Kirana dan Ibu Dewi di ponsel, dan ikut bergerak saat keduanya main;
 *   - dua jenis misi: misi personal (tindak lanjut hasil Screening HEART: misi Kirana, checklist
 *     rumah Raka) dan Misi Sekolah PROTEKSI (misi peta). Misi orang tua seluruhnya pengasuhan;
 *   - Lapor Aman dari aplikasi keluarga, yang masuk antrean cek awal di layar Kasus.
 *
 * Sekolah hanya menerima ringkasan: level, karakter, keping, jawaban renungan, dan mood remaja
 * TIDAK pernah tampil di sini. Sekolah contoh adalah satu yayasan TK sampai SMP: screening HEART
 * anak mencakup TK A sampai kelas 4 (288 anak), sedangkan gerakan dihitung dari seluruh warga yang
 * punya akun aplikasi (siswa dan orang tua). Semua angka selain yang dibaca dari konteks = contoh.
 */
import { AMBANG_WARGA, MISI_GIM, PROFIL, TEMPAT, WARGA } from "../gim/gimData.js";
import { lihat, ringkasSekolah, tingkatTempat, urutanTempat } from "../gim/gimAturan.js";
import { ANAK_2B, HEART } from "../bersama/heart.js";
import { MISI, MISI_JAGA } from "./remajaData.js";
import { TUGAS_RUMAH, rutinOrtu } from "./orangTuaData.js";

const persen = (n, dari) => (dari ? Math.round((n / dari) * 100) : 0);
const AMBANG_PERSEN = Math.round(AMBANG_WARGA * 100);

/** Label status Sekolah PROTEKSI per skin gim. */
export const STATUS_GERAKAN = {
  redup: { label: "Belum menyala", nada: "o" },
  nyala: { label: "Menyala", nada: "ok" },
  keluarga: { label: "Menyala bersama keluarga", nada: "ok" },
};

/** Satu kelompok warga (siswa atau orang tua) terhadap ambang 80%. */
function kelompok(n, dari) {
  const target = Math.ceil(AMBANG_WARGA * dari);
  return { n, dari, persen: persen(n, dari), target, kurang: Math.max(0, target - n), cukup: n >= target };
}

/**
 * Ringkasan gerakan sekolah dari keadaan gim keluarga (konteks `keluarga`). Dunia gim dibagi kedua
 * pemain, jadi cukup dibaca dari sudut pandang remaja.
 */
export function ringkasGerakan(keluarga) {
  const s = lihat(keluarga, "remaja");
  const r = ringkasSekolah(s, "kita");
  const w = r.warga;
  const tempat = urutanTempat(s).map((id) => ({ id, nama: TEMPAT[id].nama, terang: tingkatTempat(s, id, "kita") >= 1 }));
  const siswa = kelompok(w.nSiswa, w.totalSiswa);
  const ortu = kelompok(w.nOrtu, w.totalOrtu);
  return { skin: r.skin, status: STATUS_GERAKAN[r.skin], siswa, ortu, tempat, terang: r.terang, total: r.total, berkabut: r.berkabut };
}

/** Satu kalimat: apa yang masih kurang supaya Sekolah PROTEKSI menyala (atau naik ke skin keluarga). */
export function kalimatGerakan(g) {
  if (g.skin === "keluarga") return "Sekolah PROTEKSI menyala bersama keluarga. Jaga supaya misi tetap berjalan tiap minggu.";
  if (g.skin === "nyala") return `Sekolah PROTEKSI menyala. Kurang ${g.ortu.kurang} orang tua lagi untuk mencapai ${AMBANG_PERSEN}%.`;
  const kurang = [];
  if (g.berkabut > 0) kurang.push(`${g.berkabut} tempat masih berkabut`);
  if (!g.siswa.cukup) kurang.push(`kurang ${g.siswa.kurang} siswa untuk ${AMBANG_PERSEN}%`);
  const teks = kurang.join(", ");
  return `${teks.charAt(0).toUpperCase()}${teks.slice(1)}.`;
}

// ── Misi personal dan Misi Sekolah PROTEKSI minggu ini ──────────────────────────────────────────

/**
 * Angka contoh seluruh sekolah minggu ini, di luar Kirana dan Ibu Dewi (keduanya ditambahkan hidup
 * dari konteks). `butir`/`selesai` = butir misi personal. Jumlah Misi Sekolah PROTEKSI dihitung dari
 * pemantauan per misi di bawah (pantauMisiDunia), jadi kedua angka selalu sama.
 */
const MISI_SEKOLAH = {
  siswa: { butir: 1046, selesai: 652 },
  ortu: { butir: 931, selesai: 508 },
};

/** Misi personal Kirana: misi aspek yang perlu dijaga ditambah misi menjaga aspek yang sudah Aman. */
export const MISI_PERSONAL_KIRANA = [...MISI, ...MISI_JAGA];

/** Checklist rumah Ibu Dewi untuk Raka, sama dengan menu Checklist aplikasi orang tua. */
export function rutinRaka(tambahan = []) {
  const tambahanRaka = tambahan.filter((c) => c.anak === "Raka Pratama" && c.oleh === "ortu");
  return rutinOrtu([...TUGAS_RUMAH, ...tambahanRaka]);
}

/** Kemajuan misi minggu ini: personal (butir selesai) dan Misi Sekolah PROTEKSI, siswa dan orang tua. */
export function misiMingguIni({ keluarga, misiRemaja = {}, centang = {}, tambahan = [] }) {
  const rutin = rutinRaka(tambahan);
  const pribadi = {
    siswa: { butir: MISI_PERSONAL_KIRANA.length, selesai: MISI_PERSONAL_KIRANA.filter((m) => misiRemaja[m.id]).length },
    ortu: { butir: rutin.length, selesai: rutin.filter((b) => centang[b.id]).length },
  };
  return Object.fromEntries(
    ["siswa", "ortu"].map((k) => {
      const butir = MISI_SEKOLAH[k].butir + pribadi[k].butir;
      const selesai = MISI_SEKOLAH[k].selesai + pribadi[k].selesai;
      return [k, { butir, selesai, persen: persen(selesai, butir), dunia: pantauMisiDunia(keluarga, k).total }];
    }),
  );
}

// ── Pemantauan Misi Sekolah PROTEKSI ───────────────────────────────────────────────────────────

/** Kelompok pemantauan: profil gim dan jumlah warga sekolah (penyebut persen). */
const KELOMPOK = { siswa: { profil: "remaja", dari: WARGA.siswa }, ortu: { profil: "ortu", dari: WARGA.ortu } };

/**
 * Warga yang menyelesaikan tiap misi minggu ini (contoh, di luar Kirana dan Ibu Dewi). Misi peta
 * berganti tiap minggu, jadi angkanya juga per minggu. Studi kasus sama dengan total STUDI_KASUS.
 */
const DUNIA_MINGGU_INI = {
  "penolong-kantin": 142, "praktik-ajak": 97, "tonton-jurus": 168, "renungkan-diterima": 80,
  "penolong-rumah": 96, "studi-diam": 214, "studi-grup": 187, "praktik-bekal": 58, "tonton-ortu": 131, "renungkan-bekal": 74,
};

/** Kelas 2B (orang tua saja, dari 28): penyelesaian tiap misi orang tua minggu ini, di luar Ibu Dewi. */
const DUNIA_2B = { "penolong-rumah": 6, "studi-diam": 13, "studi-grup": 11, "praktik-bekal": 3, "tonton-ortu": 8, "renungkan-bekal": 4 };

/** Judul misi untuk dasbor sekolah: tanpa nama anak keluarga contoh. */
const JUDUL_SEKOLAH = {
  "penolong-kantin": "Teman diusir dari meja kantin",
  "penolong-rumah": "Anak cerita soal temannya",
  "studi-diam": "Anak pulang lalu diam saja",
  "studi-grup": "Anak ikut menertawakan di grup",
  "renungkan-diterima": "Refleksi: saat merasa diterima teman",
  "renungkan-bekal": "Refleksi: bekal agar anak berani bercerita",
};

/** Total Misi Sekolah PROTEKSI selesai tiga minggu sebelumnya (contoh), urut lama ke baru. */
export const TREN_DUNIA = {
  minggu: ["19 Okt", "26 Okt", "2 Nov"],
  siswa: [301, 366, 428],
  ortu: [402, 517, 671],
};
export const LABEL_MINGGU_INI = "Minggu ini";

/**
 * Pemantauan penyelesaian Misi Sekolah PROTEKSI satu kelompok minggu ini. `baris` per misi, yang
 * paling jarang selesai di atas; `tren` empat minggu terakhir (minggu ini paling kanan). Misi
 * yang diselesaikan Kirana atau Ibu Dewi selama demo langsung menambah angkanya. `kelas` "2B"
 * memakai angka kelas 2B (orang tua saja, penyebut 28).
 */
export function pantauMisiDunia(keluarga, kelompok = "siswa", kelas = null) {
  const k = KELOMPOK[kelompok] || KELOMPOK.siswa;
  const pemain = lihat(keluarga, k.profil);
  const dasar = kelas === "2B" ? DUNIA_2B : DUNIA_MINGGU_INI;
  const dari = kelas === "2B" ? ANAK_2B.length : k.dari;
  const baris = PROFIL[k.profil].misi
    .map((id) => MISI_GIM.find((m) => m.id === id))
    .map((m) => {
      const selesai = (dasar[m.id] || 0) + (pemain.misiSelesai?.[m.id] ? 1 : 0);
      return { id: m.id, judul: JUDUL_SEKOLAH[m.id] || m.judul, jenis: m.jenis, selesai, dari, persen: persen(selesai, dari) };
    });
  const total = baris.reduce((n, b) => n + b.selesai, 0);
  const tren = kelas === "2B" ? null : [...TREN_DUNIA[kelompok].map((n, i) => ({ label: TREN_DUNIA.minggu[i], n })), { label: LABEL_MINGGU_INI, n: total }];
  return { baris: [...baris].sort((p, q) => p.persen - q.persen), total, tren, dari };
}

// ── Kepala Sekolah: kelas dengan orang tua paling sedikit ikut ─────────────────────────────────

/**
 * Orang tua yang sudah menjalankan misi per kelas (contoh), tiga terendah. Kelas dan walinya sama
 * dengan data screening (skriningData.js). Kelas 2B dihitung hidup lewat `kelas2B()`.
 */
export const KELAS_ORTU_RENDAH = [
  { kelas: "4A", wali: "Bu Fitri", ikut: 12, dari: 28 },
  { kelas: "1B", wali: "Pak Fajar", ikut: 14, dari: 28 },
  { kelas: "TK B2", wali: "Bu Rahma", ikut: 12, dari: 22 },
].map((k) => ({ ...k, persen: persen(k.ikut, k.dari) }));

// ── Guru BK: misi personal per aspek, studi kasus pengasuhan, laporan dari aplikasi ────────────

/**
 * Misi personal per aspek HEART (contoh seluruh sekolah, minggu ini): `keluarga` = keluarga yang
 * menjalankan misi aspek itu, `selesai` = persen butirnya yang sudah dicentang. Aspek yang paling
 * jarang diselesaikan jadi bahan Guru BK.
 */
const MISI_PER_ASPEK = {
  hiperaktivitas: { keluarga: 38, butir: 171, selesai: 109 },
  emosional: { keluarga: 61, butir: 288, selesai: 141 },
  agresi: { keluarga: 29, butir: 126, selesai: 83 },
  relasi: { keluarga: 54, butir: 247, selesai: 118 },
  tolong: { keluarga: 17, butir: 69, selesai: 51 },
};

/** Baris per aspek, ditambah butir Kirana dan checklist rumah Raka yang hidup dari konteks. */
export function misiPerAspek({ misiRemaja = {}, centang = {}, tambahan = [] }) {
  const rutin = rutinRaka(tambahan);
  return HEART.map((a) => {
    const x = MISI_PER_ASPEK[a.id];
    const milikKirana = MISI_PERSONAL_KIRANA.filter((m) => m.aspek === a.id);
    const milikRaka = rutin.filter((b) => b.aspek === a.id);
    const butir = x.butir + milikKirana.length + milikRaka.length;
    const selesai = x.selesai + milikKirana.filter((m) => misiRemaja[m.id]).length + milikRaka.filter((b) => centang[b.id]).length;
    return { id: a.id, nama: a.nama, keluarga: x.keluarga, butir, selesai, persen: persen(selesai, butir) };
  }).sort((p, q) => p.persen - q.persen);
}

/**
 * Jawaban Studi Kasus pengasuhan (Misi Sekolah PROTEKSI orang tua), contoh seluruh sekolah.
 * `pilihan` = jumlah orang tua per pilihan, id sama dengan MISI_GIM. Jawaban per orang tidak
 * pernah tampil; sekolah hanya melihat sebarannya untuk bahan pertemuan orang tua.
 */
export const STUDI_KASUS = [
  { id: "studi-diam", judul: "Anak pulang lalu diam saja", pilihan: { a: 139, b: 41, c: 22, d: 12 } },
  { id: "studi-grup", judul: "Anak ikut menertawakan di grup", pilihan: { a: 98, b: 23, c: 51, d: 15 } },
];

// ── Laporan dari aplikasi keluarga ──────────────────────────────────────────────────────────────

/** Sumber kasus yang datang dari aplikasi keluarga (Lapor Aman orang tua, aplikasi remaja). */
export const dariAplikasi = (sumber = "") => /Lapor Aman|aplikasi remaja|aplikasi orang tua/i.test(sumber);

// ── Wali kelas: orang tua kelas 2B ──────────────────────────────────────────────────────────────

/**
 * Orang tua kelas 2B yang sudah menjalankan misi minggu ini (contoh), di luar Ibu Dewi yang
 * dihitung hidup dari gim. Nama anak sama dengan daftar kelas 2B (bersama/heart.js).
 */
const IKUT_2B = new Set([
  "Aqila Zahra", "Keisha Ananda", "Naura Salsabila", "Adinda Maharani", "Alif Ramadhan", "Bilqis Aulia",
  "Cahya Kirana", "Farah Nabila", "Gibran Akbar", "Hana Safira", "Jihan Aprilia", "Lala Anindya",
  "Mikha Yohana", "Nayla Putri", "Shafa Azzahra", "Vania Larasati",
]);

/**
 * Checklist rumah minggu ini per anak yang punya tindak lanjut (contoh: [selesai, butir]); Raka
 * dihitung hidup dari centang Ibu Dewi. Anak Aman tidak punya checklist rumah dari sekolah.
 */
const CHECKLIST_2B = {
  "Aqila Zahra": [4, 5],
  "Fikri Hidayat": [1, 5],
  "Keisha Ananda": [3, 4],
  "Rizky Maulana": [0, 4],
  "Naura Salsabila": [2, 3],
  "Arka Wijaya": [1, 3],
};

/** Ringkasan gerakan kelas 2B untuk Bu Rina. */
export function kelas2B({ keluarga, centang = {}, tambahan = [] }) {
  const rutin = rutinRaka(tambahan);
  // Ibu Dewi terhitung ikut begitu menjalankan satu misi: Misi Sekolah PROTEKSI di gim, atau satu
  // butir checklist rumah (misi personal) yang dicentang.
  const dewiIkut = Boolean(lihat(keluarga, "ortu").dihitung) || rutin.some((b) => centang[b.id]);
  const ikut = (a) => (a.nama === "Raka Pratama" ? dewiIkut : IKUT_2B.has(a.nama));
  const belum = ANAK_2B.filter((a) => !ikut(a)).map((a) => a.nama);
  const checklist = ANAK_2B.filter((a) => a.status === "waspada" || a.status === "perhatian").map((a) => {
    const [selesai, butir] = a.nama === "Raka Pratama" ? [rutin.filter((b) => centang[b.id]).length, rutin.length] : CHECKLIST_2B[a.nama];
    return { nama: a.nama, status: a.status, selesai, butir, persen: persen(selesai, butir), ortuIkut: ikut(a) };
  });
  const totalButir = checklist.reduce((n, c) => n + c.butir, 0);
  const totalSelesai = checklist.reduce((n, c) => n + c.selesai, 0);
  return {
    ortu: kelompok(ANAK_2B.length - belum.length, ANAK_2B.length),
    belum,
    checklist: checklist.sort((p, q) => p.persen - q.persen),
    checklistPersen: persen(totalSelesai, totalButir),
  };
}

/** Nama panggilan orang tua di daftar wali kelas: "Orang tua Bagas". */
export const namaOrtu = (namaAnak) => `Orang tua ${namaAnak.split(" ")[0]}`;

// ── Pesan grup WhatsApp ─────────────────────────────────────────────────────────────────────────

/**
 * Pesan siap kirim ke GRUP WhatsApp (instruksi pemilik produk 2026-12-03): memakai format WhatsApp
 * (*tebal*, daftar bernomor, baris kosong antarbagian) dan dibuka lewat wa.me tanpa nomor, jadi
 * pengirim memilih grupnya sendiri. Karena dibaca seluruh grup, pesan TIDAK PERNAH menyebut nama
 * orang tua atau anak yang belum ikut; cukup angka kelas. Tanpa emoji, sama dengan aturan prototipe.
 */
export function pesanGrupWalas(k, pantau) {
  const saran = [...pantau.baris].sort((p, q) => q.persen - p.persen).slice(0, 3);
  return [
    "*Gerakan Sekolah PROTEKSI · Kelas 2B*",
    "",
    "Selamat sore, Ayah Bunda kelas 2B.",
    "",
    `Minggu ini *${k.ortu.n} dari ${k.ortu.dari} keluarga* sudah menjalankan misi di aplikasi Fammi.` +
      (k.ortu.cukup ? " Kelas kita sudah mencapai 80%, terima kasih." : ` Kelas kita butuh *${k.ortu.kurang} keluarga lagi* untuk mencapai 80%.`),
    "",
    "*Pilih satu misi, sekitar 5 menit:*",
    ...saran.map((b, n) => `${n + 1}. ${b.judul} (${b.jenis})`),
    "",
    "*Caranya:*",
    "1. Buka aplikasi Fammi, ketuk tombol PROTEKSI di tengah bawah.",
    "2. Buka tab Misi, lalu selesaikan satu misi.",
    "3. Centang satu butir checklist rumah bila ada.",
    "",
    "Terima kasih sudah ikut menjaga anak-anak kita.",
    "Bu Rina, wali kelas 2B",
  ].join("\n");
}

/** Pesan Kepala Sekolah ke grup wali kelas: angka orang tua sekolah dan kelas yang perlu didorong. */
export function pesanGrupKepsek(g) {
  return [
    "*Gerakan Sekolah PROTEKSI*",
    "",
    "Bapak Ibu wali kelas,",
    "",
    `minggu ini orang tua yang menjalankan misi baru *${g.ortu.persen}%* (${g.ortu.n} dari ${g.ortu.dari}). Sekolah PROTEKSI menyala bersama keluarga saat *80%* orang tua ikut.`,
    "",
    "*Kelas yang perlu didorong:*",
    ...KELAS_ORTU_RENDAH.map((x) => `- Kelas ${x.kelas} (${x.wali}): ${x.ikut} dari ${x.dari} orang tua`),
    "",
    "Mohon kirim ajakan di grup orang tua kelas masing-masing. Pesannya sudah tersedia di menu Gerakan, tombol *Ingatkan lewat WhatsApp*.",
    "",
    "Terima kasih.",
    "Bu Hartini, Kepala Sekolah",
  ].join("\n");
}

// ── Lencana Sekolah PROTEKSI ────────────────────────────────────────────────────────────────────

/**
 * Tiga tingkat lencana, sama dengan skin PerisaiSekolah di gim (gim/GambarGim.jsx). Dasbor sekolah
 * memakai lencana yang sama dengan yang dilihat keluarga di peta, supaya kemajuannya terasa satu.
 */
export const JALUR_LENCANA = [
  { skin: "redup", label: "Belum menyala", syarat: "Tempat rawan masih berkabut" },
  { skin: "nyala", label: "Menyala", syarat: "Semua tempat terang dan 80% siswa" },
  { skin: "keluarga", label: "Bersama keluarga", syarat: "Ditambah 80% orang tua" },
];
