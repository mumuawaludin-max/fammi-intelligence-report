/**
 * Registri pintu masuk dan peran prototipe Talent & Life Design. Berkas JS biasa tanpa JSX supaya
 * bisa diuji di node (demoAturan.test.js memeriksa bahwa `layar` di registri demo selalu id yang
 * ada di sini).
 *
 * Empat pintu masuk dari layar demo: keluarga (orang tua dan remaja, ponsel), wali kelas, kepala
 * sekolah, dan yayasan (desktop). Di dalam prototipe peran bisa diganti lewat Kontrol Demo.
 */

export const PERAN = [
  { id: "ortu", label: "Ortu", kelompok: "keluarga" },
  { id: "anak", label: "Anak", kelompok: "keluarga" },
  { id: "walas", label: "Wali Kelas", kelompok: "sekolah" },
  { id: "kepsek", label: "Kepala Sekolah", kelompok: "sekolah" },
  { id: "yayasan", label: "Yayasan", kelompok: "sekolah" },
];

export const PERAN_IDS = PERAN.map((p) => p.id);

export function cariPeran(id) {
  return PERAN.find((p) => p.id === id) || null;
}

/** Pintu masuk dari registri demo (`layar` pada tampilan berjenis prototipe). */
export const MASUK = [
  { id: "keluarga", peran: "ortu", label: "Orang Tua & Remaja" },
  { id: "walas", peran: "walas", label: "Wali Kelas" },
  { id: "kepsek", peran: "kepsek", label: "Kepala Sekolah" },
  { id: "yayasan", peran: "yayasan", label: "Yayasan" },
];

export const LAYAR_IDS = MASUK.map((m) => m.id);

export function cariMasuk(id) {
  return MASUK.find((m) => m.id === id) || null;
}

/** Id pintu masuk yang sah; masukan lain jatuh ke keluarga. */
export function masukSah(id) {
  return cariMasuk(id) ? id : "keluarga";
}

/** Cakupan tiap peran sekolah: wali kelas satu kelas, kepala sekolah satu sekolah, yayasan semua. */
export const CAKUPAN = {
  walas: { sekolahId: "smp", kelasId: "7-melati" },
  kepsek: { sekolahId: "smp", kelasId: null },
  yayasan: { sekolahId: null, kelasId: null },
};

/** Layar aplikasi keluarga per peran. */
export const LAYAR_KELUARGA = {
  ortu: ["kenalan", "landing", "usia", "daftar", "login", "paket", "bayar", "beranda", "screening", "hasil", "sepakat", "perkembangan", "belajar", "portofolio", "proyek", "akun"],
  anak: ["beranda", "screening", "hasil", "sepakat", "misi", "checkpoint", "proyek", "portofolio", "akun"],
};

/** Tab navigasi bawah per peran. Layar di luar daftar ini tampil tanpa navigasi bawah. */
export const TAB_KELUARGA = {
  ortu: ["beranda", "hasil", "perkembangan", "belajar", "akun"],
  anak: ["beranda", "hasil", "misi", "portofolio", "akun"],
};

/** Layar ortu yang boleh dibuka tanpa akun (jalur trial). */
export const LAYAR_TAMU = ["kenalan", "landing", "usia", "screening", "hasil", "daftar", "login"];

/** Layar yang mengatur kepalanya sendiri (alur penuh): tanpa bilah atas dan tanpa navigasi bawah. */
export const LAYAR_PENUH = ["kenalan", "landing", "usia", "daftar", "login", "bayar", "screening"];

/** Induk tiap layar untuk tombol kembali. */
export const INDUK_LAYAR = {
  usia: "landing", daftar: "landing", login: "landing", paket: "beranda", bayar: "paket",
  screening: "beranda", hasil: "beranda", sepakat: "hasil", perkembangan: "beranda", belajar: "beranda",
  portofolio: "perkembangan", misi: "beranda", checkpoint: "misi", proyek: "misi", akun: "beranda",
};

/**
 * Layar yang benar-benar tampil. Pemakaian pertama dibuka dengan layar perkenalan. Tamu hanya boleh
 * membuka layar jalur trial, dan anak tanpa akun keluarga hanya melihat kuesionernya (ia mengisi di
 * ponsel ortu). `kenal` = layar perkenalan sudah dilewati.
 */
export function layarEfektif(k, peran, layar, kenal = true) {
  if (peran === "anak") {
    if (!k.akun.masuk) return "screening";
    return LAYAR_KELUARGA.anak.includes(layar) ? layar : "beranda";
  }
  if (k.akun.masuk) {
    return !LAYAR_KELUARGA.ortu.includes(layar) || LAYAR_TAMU.includes(layar) && !["screening", "hasil"].includes(layar) ? "beranda" : layar;
  }
  if (!kenal && !k.putaran.length) return "kenalan";
  if (!LAYAR_TAMU.includes(layar) || layar === "kenalan") return "landing";
  if ((layar === "screening" || layar === "hasil") && !k.putaran.length) return "landing";
  return layar;
}

/** Tata letak satu layar: "tab" (bilah atas dan navigasi bawah), "sub" (tombol kembali), atau "penuh". */
export function tataLayar(k, peran, layar) {
  if (LAYAR_PENUH.includes(layar)) return "penuh";
  return k.akun.masuk && TAB_KELUARGA[peran].includes(layar) ? "tab" : "sub";
}

/** Wadah lembar dialog: di dalam bingkai ponsel, atau di akar prototipe untuk dashboard. */
export const ID_WADAH_LEMBAR = { ponsel: "tl-lembar-ponsel", akar: "tl-lembar-akar" };
