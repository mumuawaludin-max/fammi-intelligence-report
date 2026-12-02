/**
 * Aturan gim Sekolah Proteksi sebagai fungsi murni (diuji gim.test.js): tingkat perisai tiap tempat,
 * tempat berikutnya di jalur peta, level dan kekuatan karakter, sekolah sekitar, dan reducer
 * keadaan. Keadaan hidup di memori aplikasi (prototipe tanpa penyimpanan). Di produk nanti hitungan
 * ini ada di Postgres, React hanya membaca.
 */
import {
  AMBANG_WARGA,
  DAERAH,
  EVOLUSI,
  GELAR,
  HADIAH_LAPOR,
  HADIAH_PRIBADI,
  KEPING_AWAL,
  LENCANA,
  LEVEL_MAKS,
  MINGGUAN,
  MINGGUAN_WARGA,
  MISI_GIM,
  NAMA_FIKSI,
  PENJAGA,
  PROFIL,
  SAMBUTAN,
  SEKOLAH_GIM,
  SEKOLAH_IDS,
  SEKOLAH_SEKITAR,
  STAT_ASPEK,
  STAT_IDS,
  STAT_MISI,
  TEMPAT,
  TINGKAT,
  TINGKAT_MAKS,
  WARGA,
  WARGA_AWAL,
  XP_BONUS,
  dasarTempat,
  xpNaik,
} from "./gimData.js";

const MISI = Object.fromEntries(MISI_GIM.map((m) => [m.id, m]));
const SEKITAR = Object.fromEntries(SEKOLAH_SEKITAR.map((s) => [s.id, s]));

export const cariMisi = (id) => MISI[id] || null;
export const namaTingkat = (n) => TINGKAT[n]?.nama || TINGKAT[0].nama;
/** Nama di tengah kalimat: huruf pertama kecil, sisanya tetap ("Ruang kelas 8B" jadi "ruang kelas 8B"). */
export const namaKecil = (nama) => nama.charAt(0).toLowerCase() + nama.slice(1);

/** Profil pemain dari keadaan (remaja bila tidak disebut). */
export const profilDari = (state) => PROFIL[state.profil] || PROFIL.remaja;

/** Misi minggu ini untuk profil pemain, urut seperti di PROFIL.misi. */
export const misiProfil = (state) => profilDari(state).misi.map((id) => MISI[id]);

/** Urutan tempat di jalur peta untuk profil pemain. */
export const urutanTempat = (state) => profilDari(state).tempat;

/** Data satu tempat untuk profil pemain: nama tampil, kalimat rawan, dan cerita korban. */
export function tempatUntuk(state, id) {
  const t = TEMPAT[id];
  const p = profilDari(state);
  return {
    ...t,
    nama: id === "kelas" ? `Ruang kelas ${p.kelasku}` : t.nama,
  };
}

/** Jumlah siswa sebuah sekolah di gim. */
export const siswaSekolah = (id) => (id === "kita" ? SEKOLAH_GIM.siswa : SEKITAR[id].siswa);
/** Keping untuk satu tingkat perisai di tempat mana pun di sekolah itu. */
export const dasarSekolah = (id) => dasarTempat(siswaSekolah(id));

/** Keping yang masuk ke tiap tempat sebuah sekolah dalam seminggu dari warganya. */
export function lajuMingguan(state, sekolah) {
  const laju = sekolah === "kita" || sekolah === state.aktif ? MINGGUAN.bergerak : MINGGUAN.diam;
  return Math.round(dasarSekolah(sekolah) * laju);
}

/* ---------- dunia fiksi ---------- */

/** Angka 0..n dari teks, stabil untuk teks yang sama (memilih nama fiksi dari daerah). */
function hashTeks(teks) {
  let h = 7;
  for (const c of teks) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/**
 * Dunia fiksi dari daerah yang dipilih: nama kawasan dan nama tiap sekolah. Semua dirangkai dari dua
 * kata NAMA_FIKSI yang berbeda per tempat, sehingga tidak pernah memakai nama sekolah sungguhan.
 */
export function dunia(state) {
  const p = profilDari(state);
  // Daerah di daftar memakai urutannya (pasti berbeda satu sama lain); daerah lain memakai hash.
  const urut = DAERAH.flatMap((d) => d.kecamatan.map((k) => `${d.kota}|${k}`));
  const kunci = `${state.daerah?.kota || "-"}|${state.daerah?.kecamatan || "-"}`;
  const benih = urut.includes(kunci) ? urut.indexOf(kunci) : hashTeks(kunci);
  const { depan, belakang } = NAMA_FIKSI;
  const nama = (k) => `${depan[(benih + k * 3) % depan.length]} ${belakang[(benih * 3 + Math.floor(benih / depan.length) + k * 7) % belakang.length]}`;
  const lain = p.jenjang === "SD" ? "SMP" : "SD";
  const jenjang = (s) => (s.jenjang === "lain" ? lain : s.jenjang === "sama" ? p.jenjang : s.jenjang);
  return {
    kawasan: `Kawasan ${nama(0)}`,
    sekolah: {
      kita: `${p.jenjang} ${nama(1)}`,
      ...Object.fromEntries(SEKOLAH_SEKITAR.map((s, i) => [s.id, `${jenjang(s)} ${nama(i + 2)}`])),
    },
  };
}

/* ---------- karakter dan level ---------- */

/** Total XP untuk mencapai level `level` (level 1 = 0 XP). */
export function xpUntukLevel(level) {
  let n = 0;
  for (let l = 1; l < level; l += 1) n += xpNaik(l);
  return n;
}

/** Level dari total XP, paling tinggi LEVEL_MAKS. */
export function levelDari(xp) {
  let level = 1;
  while (level < LEVEL_MAKS && xp >= xpUntukLevel(level + 1)) level += 1;
  return level;
}

/** Gelar dan evolusi yang berlaku di sebuah level. */
export const gelarDi = (level) => [...GELAR].reverse().find((g) => level >= g.dari).nama;
export const evolusiDi = (level) => [...EVOLUSI].reverse().find((e) => level >= e.dari);

/** Ringkasan karakter: level, gelar, wujud, tingkat jurus, dan XP menuju level berikutnya. */
export function ringkasKarakter(state) {
  const level = levelDari(state.xp);
  const maks = level >= LEVEL_MAKS;
  const awal = xpUntukLevel(level);
  const perlu = maks ? 0 : xpNaik(level);
  const ev = evolusiDi(level);
  const berikut = EVOLUSI.find((e) => e.dari > level) || null;
  const gelarBerikut = GELAR.find((g) => g.dari > level) || null;
  return {
    penjaga: state.karakter ? PENJAGA[state.karakter] : null,
    level,
    gelar: gelarDi(level),
    wujud: ev.wujud,
    tingkatJurus: ev.jurus,
    xpLevel: state.xp - awal,
    xpPerlu: perlu,
    persen: maks ? 100 : Math.round(((state.xp - awal) / perlu) * 100),
    maks,
    evolusiBerikut: berikut,
    gelarBerikut,
  };
}

/** Tambah XP; catat naik level (dari level terendah yang belum ditampilkan) supaya layar bisa merayakan. */
function tambahXp(state, n) {
  const dari = levelDari(state.xp);
  const xp = state.xp + n;
  const ke = levelDari(xp);
  if (ke <= dari) return { ...state, xp };
  const s = { ...state, xp, naikLevel: { dari: state.naikLevel?.dari ?? dari, ke } };
  return tambahKabar(s, `Naik ke level ${ke}.`, "emas");
}

/** Tambah kekuatan; kekuatan bawaan karakter tumbuh satu poin lebih banyak. */
function tambahStat(state, stat, n) {
  const bonus = state.karakter && PENJAGA[state.karakter].stat === stat ? 1 : 0;
  return { ...state, stat: { ...state.stat, [stat]: state.stat[stat] + n + bonus } };
}

/* ---------- sekolah dan tempat ---------- */

/** Keping awal tiap tempat sebuah sekolah. Sekolah sekitar: `terang` tempat pertama sudah terlindungi. */
function sekolahAwal(profil, id) {
  const urut = PROFIL[profil].tempat;
  if (id === "kita") return Object.fromEntries(urut.map((t) => [t, KEPING_AWAL[t]]));
  const def = SEKITAR[id];
  const d = dasarTempat(def.siswa);
  return Object.fromEntries(
    urut.map((t, i) => {
      if (i < def.terang) return [t, d + 11 + i * 17];
      if (i === def.terang) return [t, Math.round(d * 0.78)];
      return [t, Math.min(d - 7, Math.round(d * (0.13 + 0.09 * (i - def.terang))))];
    }),
  );
}

/** Keadaan awal gim: prolog belum dilihat, belum ada karakter. `profil` = "remaja" atau "ortu". */
export function awalGim(profil = "remaja") {
  const pr = PROFIL[profil] ? profil : "remaja";
  return {
    profil: pr,
    fase: "prolog",
    karakter: null,
    daerah: null,
    minggu: 1,
    keping: 0,
    xp: 0,
    stat: Object.fromEntries(STAT_IDS.map((s) => [s, 0])),
    sekolah: Object.fromEntries(SEKOLAH_IDS.map((id) => [id, sekolahAwal(pr, id)])),
    aktif: "kita",
    misiSelesai: {},
    lencana: {},
    kabar: [],
    nKabar: 0,
    laporTertunda: 0,
    dirayakan: {},
    kawasanDirayakan: false,
    caraMainTerlihat: false,
    naikLevel: null,
    diterangi: 0,
    warga: { ...WARGA_AWAL },
    pribadiSelesai: {},
    bonusPribadi: false,
    dihitung: false,
  };
}

/** Tingkat perisai 0..4 sebuah tempat di sebuah sekolah. */
export function tingkatTempat(state, id, sekolah = state.aktif) {
  return Math.min(TINGKAT_MAKS, Math.floor(state.sekolah[sekolah][id] / dasarSekolah(sekolah)));
}

/** Kemajuan sebuah tempat menuju tingkat berikutnya. `sisa` = keping yang masih kurang. */
export function kemajuan(state, id, sekolah = state.aktif) {
  const d = dasarSekolah(sekolah);
  const keping = state.sekolah[sekolah][id];
  const tingkat = tingkatTempat(state, id, sekolah);
  const maks = tingkat >= TINGKAT_MAKS;
  const target = d * (maks ? TINGKAT_MAKS : tingkat + 1);
  const dariTingkat = d * Math.min(tingkat, TINGKAT_MAKS - (maks ? 1 : 0));
  return {
    tingkat,
    keping,
    target,
    sisa: Math.max(0, target - keping),
    maks,
    persen: maks ? 100 : Math.round(((keping - dariTingkat) / d) * 100),
    mingguan: lajuMingguan(state, sekolah),
  };
}

/** Tempat berkabut pertama di jalur peta sebuah sekolah; null bila semua sudah terlindungi. */
export function tempatBerikutnya(state, sekolah = state.aktif) {
  return urutanTempat(state).find((t) => tingkatTempat(state, t, sekolah) === 0) || null;
}

/** Ke mana keping pemain ditempa: tempat berkabut berikutnya, atau tempat dengan perisai terendah. */
export function tujuanTempa(state) {
  const depan = tempatBerikutnya(state);
  if (depan) return depan;
  const urut = urutanTempat(state).filter((t) => tingkatTempat(state, t) < TINGKAT_MAKS);
  if (!urut.length) return null;
  return urut.reduce((a, b) => (tingkatTempat(state, b) < tingkatTempat(state, a) ? b : a));
}

/** Ringkasan sebuah sekolah: tempat terlindungi, status Sekolah PROTEKSI, dan bintangnya. */
export function ringkasSekolah(state, sekolah = state.aktif) {
  const tingkat = urutanTempat(state).map((t) => tingkatTempat(state, t, sekolah));
  const terang = tingkat.filter((t) => t >= 1).length;
  const semuaTerang = terang === tingkat.length;
  // Syarat warga hanya dihitung di sekolah pemain; sekolah sekitar cukup semua tempatnya terang.
  const w = sekolah === "kita" ? persenWarga(state) : null;
  const siswaCukup = w ? w.siswa >= AMBANG_WARGA : true;
  const ortuCukup = w ? w.ortu >= AMBANG_WARGA : false;
  const proteksi = semuaTerang && siswaCukup;
  return {
    terang,
    total: tingkat.length,
    berkabut: tingkat.length - terang,
    semuaTerang,
    proteksi,
    /** "redup" = belum menyala, "nyala" = 80% siswa, "keluarga" = ditambah 80% orang tua. */
    skin: proteksi ? (ortuCukup ? "keluarga" : "nyala") : "redup",
    warga: w,
    bintang: Math.max(0, Math.min(...tingkat) - 1),
    siswa: siswaSekolah(sekolah),
  };
}

/** Persentase siswa dan orang tua sekolah pemain yang sudah menjalankan misi (0..1). */
export function persenWarga(state) {
  const w = state.warga || WARGA_AWAL;
  return {
    siswa: w.siswa / WARGA.siswa,
    ortu: w.ortu / WARGA.ortu,
    nSiswa: w.siswa,
    nOrtu: w.ortu,
    totalSiswa: WARGA.siswa,
    totalOrtu: WARGA.ortu,
  };
}

/** Pemain dihitung sekali sebagai warga yang sudah menjalankan misi (siswa atau orang tua). */
function hitungWarga(state) {
  if (state.dihitung) return state;
  const kunci = state.profil === "ortu" ? "ortu" : "siswa";
  const w = state.warga || WARGA_AWAL;
  return { ...state, dihitung: true, warga: { ...w, [kunci]: Math.min(WARGA[kunci], w[kunci] + 1) } };
}

/** Bagian pribadi pergantian minggu: misi baru, dan hadiah laporan yang sudah dibaca Guru BK. */
function mingguPribadi(state) {
  let s = { ...state, misiSelesai: {}, pribadiSelesai: {}, bonusPribadi: false };
  if (state.laporTertunda > 0) {
    const n = state.laporTertunda;
    s = { ...s, laporTertunda: 0, keping: s.keping + HADIAH_LAPOR.keping * n };
    s = tambahStat(s, HADIAH_LAPOR.stat, HADIAH_LAPOR.n * n);
    s = tambahKabar(s, `Laporanmu sudah dibaca Guru BK. +${HADIAH_LAPOR.keping * n} keping, +${HADIAH_LAPOR.xp * n} XP.`, "merah");
    s = tambahXp(s, HADIAH_LAPOR.xp * n);
  }
  return s;
}

/** Ringkasan kawasan: sekolah yang sudah Sekolah PROTEKSI. */
export function ringkasKawasan(state) {
  const proteksi = SEKOLAH_IDS.filter((id) => ringkasSekolah(state, id).proteksi).length;
  return { proteksi, total: SEKOLAH_IDS.length, kawasanProteksi: proteksi === SEKOLAH_IDS.length };
}

/** Sekolah sekitar yang masih bisa dibantu (belum Sekolah PROTEKSI). */
export const sekolahPerluBantuan = (state) => SEKOLAH_SEKITAR.filter((s) => !ringkasSekolah(state, s.id).proteksi).map((s) => s.id);

/* ---------- poster bagikan ---------- */

/** Lencana yang pribadi dan tidak pernah ikut poster. */
const LENCANA_PRIBADI = ["beraniBersuara"];

/** Isi poster bagikan dari keadaan gim: tanpa nama asli, tanpa nama sekolah, tanpa lencana pribadi. */
export function isiPoster(state) {
  const kar = ringkasKarakter(state);
  const r = ringkasSekolah(state, "kita");
  const ortu = profilDari(state).id === "ortu";
  const lencana = Object.keys(state.lencana).filter((id) => state.lencana[id] && !LENCANA_PRIBADI.includes(id)).length;
  return {
    karakter: kar.penjaga,
    wujud: kar.wujud,
    level: kar.level,
    gelar: kar.gelar,
    diterangi: state.diterangi || 0,
    xp: state.xp,
    lencana,
    sekolah: ortu
      ? r.proteksi ? "Sekolah anak saya sudah jadi Sekolah PROTEKSI" : `${r.terang} dari ${r.total} tempat di sekolah anak saya sudah aman`
      : r.proteksi ? "Sekolahku sudah jadi Sekolah PROTEKSI" : `${r.terang} dari ${r.total} tempat di sekolahku sudah aman`,
    ajakan: ortu ? "Saya ikut menjaga sekolah anak dari perundungan." : "Aku jaga sekolahku dari perundungan.",
    caption: ortu
      ? `Karakter saya sudah Lv ${kar.level} di Sekolah PROTEKSI dari Fammi. Mari jaga sekolah anak kita dari perundungan. #SekolahPROTEKSI`
      : `Karakterku udah Lv ${kar.level} di Sekolah PROTEKSI. Yuk jaga sekolah kita dari perundungan. #SekolahPROTEKSI`,
  };
}

/* ---------- Misi Penolong ---------- */

/** Jurus yang menghentikan kejadian (bukan hanya menemani sesudahnya). */
const JURUS_MENGHENTIKAN = ["alihkan", "bicara", "panggil"];

/**
 * Misi Penolong tuntas bila semua langkah `wajib` dipilih dan paling sedikit satu langkah
 * `salahSatu`. Bawaan: kantin (hentikan kejadian lewat alihkan, bicara, atau panggil, lalu temani).
 */
export function penolongTuntas(pilihan, aturan = { wajib: ["temani"], salahSatu: JURUS_MENGHENTIKAN }) {
  return aturan.wajib.every((j) => pilihan[j]) && aturan.salahSatu.some((j) => pilihan[j]);
}

/** Keadaan kerumunan menurut jurus yang sudah dipakai: "sebelum" atau "sesudah" per tokoh. */
export function kerumunanSesudah(pilihan) {
  const berhenti = JURUS_MENGHENTIKAN.some((j) => pilihan[j]);
  return {
    penyorak: berhenti ? "sesudah" : "sebelum",
    diam: berhenti ? "sesudah" : "sebelum",
    putra: pilihan.bicara || pilihan.temani ? "sesudah" : "sebelum",
  };
}

/* ---------- reducer ---------- */

function tambahKabar(state, teks, nada = "ungu") {
  const n = state.nKabar + 1;
  return { ...state, nKabar: n, kabar: [{ id: `k${n}`, teks, nada, minggu: state.minggu }, ...state.kabar].slice(0, 14) };
}

function beriLencana(state, id) {
  if (state.lencana[id]) return state;
  return tambahKabar({ ...state, lencana: { ...state.lencana, [id]: true } }, `Lencana baru: ${LENCANA[id].nama}.`, "emas");
}

/** Bonus saat sekolah yang sedang dibantu berubah jadi Sekolah PROTEKSI di antara dua keadaan. */
function bonusProteksi(lama, baru) {
  const id = baru.aktif;
  if (!ringkasSekolah(baru, id).proteksi || ringkasSekolah(lama, id).proteksi) return baru;
  return tambahXp(tambahKabar(baru, "Semua tempat terlindungi. Sekolah PROTEKSI menyala.", "emas"), XP_BONUS.sekolahProteksi);
}

/**
 * Pratinjau tempa untuk animasi: semua keping pemain masuk ke tujuanTempa. `terang` = tempat itu
 * baru saja lepas dari kabut, `naik` = tingkat perisainya naik (tempa panjang tiga pukulan).
 */
export function pratinjauTempa(state) {
  const id = tujuanTempa(state);
  if (!id || state.keping <= 0) return null;
  const sesudah = gimReducer(state, { jenis: "tempa" });
  const dari = tingkatTempat(state, id);
  const ke = tingkatTempat(sesudah, id);
  return { id, n: state.keping, dari, ke, naik: ke > dari, terang: dari === 0 && ke >= 1 };
}

export function gimReducer(state, aksi) {
  switch (aksi.jenis) {
    case "mulai": {
      if (state.fase !== "prolog") return state;
      const s = { ...state, fase: "karakter", keping: state.keping + SAMBUTAN.keping, xp: state.xp + SAMBUTAN.xp };
      return tambahKabar(s, `Screening HEART ${s.profil === "ortu" ? "Raka " : ""}sudah diisi: +${SAMBUTAN.keping} keping.`);
    }

    case "pilihKarakter": {
      if (state.fase !== "karakter" || !PENJAGA[aksi.id]) return state;
      // Daerah dipakai bersama keluarga: bila pasangan sudah memilihnya, langkah daerah dilewati.
      return tambahKabar({ ...state, karakter: aksi.id, fase: state.daerah ? "sambutan" : "daerah" }, `${PENJAGA[aksi.id].nama} jadi karaktermu.`);
    }

    case "pilihDaerah": {
      if (state.fase !== "daerah" || !aksi.kota || !aksi.kecamatan) return state;
      return { ...state, daerah: { kota: aksi.kota, kecamatan: aksi.kecamatan }, fase: "sambutan" };
    }

    case "tempa": {
      const id = tujuanTempa(state);
      if (!id || state.keping <= 0) return state;
      const sk = state.sekolah[state.aktif];
      const dari = tingkatTempat(state, id);
      let s = {
        ...state,
        fase: state.fase === "sambutan" ? "main" : state.fase,
        keping: 0,
        sekolah: { ...state.sekolah, [state.aktif]: { ...sk, [id]: sk[id] + state.keping } },
      };
      s = beriLencana(s, "kepingPertama");
      if (dari === 0 && tingkatTempat(s, id) >= 1) {
        s = { ...s, diterangi: s.diterangi + 1 };
        s = tambahKabar(s, `Kabut di ${namaKecil(tempatUntuk(s, id).nama)} hilang.`, "emas");
        s = beriLencana(tambahXp(s, XP_BONUS.tempatTerang), "pengusirKabut");
      }
      return bonusProteksi(state, s);
    }

    case "misiSelesai": {
      const m = MISI[aksi.id];
      if (!m || state.misiSelesai[aksi.id]) return state;
      const st = STAT_MISI[m.jenis];
      let s = { ...state, keping: state.keping + m.keping, misiSelesai: { ...state.misiSelesai, [aksi.id]: true } };
      s = tambahStat(s, st.stat, st.n);
      s = tambahKabar(s, `${m.judul}: +${m.keping} keping, +${m.xp} XP.`);
      s = tambahXp(s, m.xp);
      s = hitungWarga(s);
      return m.jenis === "Misi Penolong" ? beriLencana(s, "penolong") : s;
    }

    case "pribadiSelesai": {
      // Misi personal: tindak lanjut hasil Screening HEART, dicentang di aplikasi atau di gim.
      if (!aksi.id || state.pribadiSelesai[aksi.id]) return state;
      let s = { ...state, keping: state.keping + HADIAH_PRIBADI.keping, pribadiSelesai: { ...state.pribadiSelesai, [aksi.id]: true } };
      s = tambahStat(s, STAT_ASPEK[aksi.aspek] || "peduli", 1);
      s = tambahKabar(s, `Misi personal beres: +${HADIAH_PRIBADI.keping} keping, +${HADIAH_PRIBADI.xp} XP.`);
      s = tambahXp(s, HADIAH_PRIBADI.xp);
      // Bonus sekali seminggu saat semua misi personal selesai. `sisa` = butir personal yang belum
      // dicentang sesudah centang ini, dihitung aplikasi dari daftar yang sama dengan menunya.
      if (aksi.sisa === 0 && !s.bonusPribadi) {
        s = { ...s, bonusPribadi: true, keping: s.keping + HADIAH_PRIBADI.bonusKeping };
        s = tambahKabar(s, `Semua misi personal minggu ini selesai: bonus +${HADIAH_PRIBADI.bonusKeping} keping, +${HADIAH_PRIBADI.bonusXp} XP.`, "emas");
        s = tambahXp(s, HADIAH_PRIBADI.bonusXp);
      }
      return hitungWarga(s);
    }

    case "mingguPribadi":
      return mingguPribadi(state);

    case "laporTerkirim": {
      const s = tambahKabar({ ...state, laporTertunda: state.laporTertunda + 1 }, "Makasih udah berani bersuara. Keping dan XP masuk setelah Guru BK baca laporanmu.", "merah");
      return beriLencana(s, "beraniBersuara");
    }

    case "majukanMinggu": {
      const sekolah = Object.fromEntries(
        SEKOLAH_IDS.map((id) => {
          const tambah = lajuMingguan(state, id);
          return [id, Object.fromEntries(Object.entries(state.sekolah[id]).map(([t, n]) => [t, n + tambah]))];
        }),
      );
      const w = state.warga || WARGA_AWAL;
      const warga = { siswa: Math.min(WARGA.siswa, w.siswa + MINGGUAN_WARGA.siswa), ortu: Math.min(WARGA.ortu, w.ortu + MINGGUAN_WARGA.ortu) };
      let s = { ...state, minggu: state.minggu + 1, sekolah, warga };
      s = tambahKabar(s, `Minggu ${s.minggu}: warga sekolah ikut menyumbang keping. Misi baru sudah ada.`);
      s = mingguPribadi(s);
      return bonusProteksi(state, s);
    }

    case "bantuSekolah": {
      if (!SEKITAR[aksi.id] || !ringkasSekolah(state, "kita").proteksi || ringkasSekolah(state, aksi.id).proteksi) return state;
      const s = { ...state, aktif: aksi.id };
      return beriLencana(s, "tetanggaBaik");
    }

    case "pulangSekolah":
      return { ...state, aktif: "kita" };

    case "rayakan":
      return { ...state, dirayakan: { ...state.dirayakan, [aksi.id]: true } };

    case "rayakanKawasan":
      return { ...state, kawasanDirayakan: true };

    case "tutupNaikLevel":
      return { ...state, naikLevel: null };

    case "lihatCaraMain":
      return { ...state, caraMainTerlihat: true };

    case "ulang":
      return awalGim(state.profil);

    default:
      return state;
  }
}

/**
 * Satu langkah berikutnya untuk pemain, supaya selalu jelas apa yang harus dilakukan:
 * - punya keping: tempa di tempat berkabut berikutnya;
 * - sekolah yang dibantu sudah Sekolah PROTEKSI dan masih ada sekolah sekitar berkabut: bantu;
 * - belum: kerjakan misi pertama yang belum beres;
 * - semua misi beres: lanjut ke minggu depan.
 */
export function langkahBerikutnya(state) {
  if (state.fase !== "main") return null;
  const tujuan = tujuanTempa(state);
  if (state.keping > 0 && tujuan) return { jenis: "tempa", id: tujuan, n: state.keping };
  if (ringkasSekolah(state).proteksi && sekolahPerluBantuan(state).length) return { jenis: "bantu" };
  const misi = misiProfil(state).find((m) => !state.misiSelesai[m.id]);
  if (misi) return { jenis: "misi", id: misi.id, misi };
  return { jenis: "minggu" };
}

/* ---------- keluarga: remaja dan orang tua berpasangan ---------- */

/**
 * Remaja dan orang tua dalam satu keluarga dipasangkan (keputusan pemilik produk 2026-12-02).
 * Mereka berbagi DUNIA yang sama: minggu, daerah, peta sekolah, dan hitungan warga. Sisanya milik
 * masing-masing: karakter, level, keping, misi, lencana, dan sekolah sekitar yang sedang dibantu.
 * Reducer keluarga memotret keadaan satu pemain (`lihat`), menjalankan gimReducer, lalu menyimpan
 * kembali bagian bersama dan bagian pribadinya. Aksi wajib membawa `oleh` ("remaja" atau "ortu").
 */
const BERSAMA = ["minggu", "daerah", "sekolah", "warga"];
export const PASANGAN = { remaja: "ortu", ortu: "remaja" };

const pribadi = (s) => Object.fromEntries(Object.entries(s).filter(([k]) => !BERSAMA.includes(k)));
const bersama = (s) => Object.fromEntries(BERSAMA.map((k) => [k, s[k]]));

export function awalKeluarga() {
  const remaja = awalGim("remaja");
  return { ...bersama(remaja), pemain: { remaja: pribadi(remaja), ortu: pribadi(awalGim("ortu")) } };
}

/** Keadaan satu pemain seperti yang dibaca layar gim dan semua fungsi aturan di atas. */
export function lihat(kel, profil) {
  return { ...kel.pemain[profil], ...bersama(kel) };
}

function simpan(kel, profil, s) {
  return { ...kel, ...bersama(s), pemain: { ...kel.pemain, [profil]: pribadi(s) } };
}

export function keluargaReducer(kel, aksi) {
  const oleh = PROFIL[aksi.oleh] ? aksi.oleh : "remaja";
  const sebelum = lihat(kel, oleh);
  const sesudah = gimReducer(sebelum, aksi);
  if (sesudah === sebelum) return kel;
  let k = simpan(kel, oleh, sesudah);
  const lain = PASANGAN[oleh];
  // Minggu berganti untuk seluruh keluarga: pasangan juga mendapat misi baru dan hadiah laporannya.
  if (aksi.jenis === "majukanMinggu") k = simpan(k, lain, gimReducer(lihat(k, lain), { jenis: "mingguPribadi" }));
  // Sekolah PROTEKSI bisa menyala karena aksi satu pemain; pasangannya yang sudah main ikut dapat bonus.
  const pasangan = lihat(k, lain);
  if (pasangan.fase === "main") {
    const dapat = bonusProteksi(lihat(kel, lain), pasangan);
    if (dapat !== pasangan) k = simpan(k, lain, dapat);
  }
  return k;
}
