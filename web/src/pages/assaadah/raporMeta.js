/**
 * Registri halaman Rapor Yayasan Islam Assa'adah (kanvas desain pemilik produk "Slide Yayasan v2",
 * 2026-12-10). Urutan di sini = urutan halaman 1/9 sampai 9/9 dan urutan tombol di dock bawah.
 *
 * `dock` mengelompokkan halaman ke tombol dock: halaman dengan nilai dock sama berbagi satu tombol
 * (Karakter TKIT, Karakter SDIT, dan Akademik di bawah satu tombol tren, ditandai tiga titik).
 * `pemisah` memasang garis pemisah sesudah tombol itu, mengikuti desain.
 */
export const HALAMAN = [
  { id: "ringkasan", kode: "A1", label: "Gambaran Umum", dock: "ringkasan", ikon: "ringkasan", pemisah: true },
  { id: "karakter-tk", kode: "B1", label: "Karakter TKIT", dock: "karakter", ikon: "tren" },
  { id: "karakter-sd", kode: "B2", label: "Karakter SDIT", dock: "karakter", ikon: "tren" },
  { id: "akademik", kode: "B3", label: "Akademik", dock: "karakter", ikon: "tren" },
  { id: "keluarga", kode: "C1", label: "Keluarga", dock: "keluarga", ikon: "keluarga" },
  { id: "unit", kode: "D1", label: "Unit dan Guru", dock: "unit", ikon: "toga", pemisah: true },
  { id: "risiko", kode: "E1", label: "Risiko", dock: "risiko", ikon: "lonceng", nada: "bahaya" },
  { id: "strategis", kode: "F1", label: "Nilai Strategis", dock: "strategis", ikon: "piala", nada: "aman", pemisah: true },
  { id: "keputusan", kode: "G1", label: "Keputusan", dock: "keputusan", ikon: "ceklis" },
];

export const HALAMAN_IDS = HALAMAN.map((h) => h.id);

const MENURUT_ID = new Map(HALAMAN.map((h, i) => [h.id, { ...h, indeks: i }]));

/** Halaman untuk id ini (dengan indeksnya), atau null bila id tidak dikenal. */
export function cariHalaman(id) {
  return typeof id === "string" && MENURUT_ID.has(id) ? MENURUT_ID.get(id) : null;
}

/** Id halaman yang sah; masukan lain jatuh ke halaman pertama. */
export function halamanSah(id) {
  return cariHalaman(id) ? id : HALAMAN_IDS[0];
}

/** Tombol dock: satu per kelompok, urut kemunculan, membawa daftar halaman anggotanya. */
export function tombolDock() {
  const urut = [];
  const per = new Map();
  for (const h of HALAMAN) {
    if (!per.has(h.dock)) {
      const tombol = { id: h.dock, ikon: h.ikon, nada: h.nada ?? null, halaman: [], pemisah: false };
      per.set(h.dock, tombol);
      urut.push(tombol);
    }
    const tombol = per.get(h.dock);
    tombol.halaman.push(h.id);
    if (h.pemisah) tombol.pemisah = true;
  }
  return urut;
}

/** Nada yang dikenal untuk angka, chip, dan batang. Data dengan nada lain jatuh ke "ungu". */
export const NADA = ["ungu", "aman", "perhatian", "bahaya", "netral", "emas"];

/** Nada batang: nada biasa ditambah tingkat ungu dan kuning muda dari desain. */
export const NADA_BATANG = [...NADA, "ungu-sedang", "ungu-muda", "perhatian-muda"];

/** Penjelasan cadangan tombol (i) untuk data contoh, yang angkanya disalin dari desain tanpa dihitung. */
export const INFO_CONTOH = {
  cara: "Angka contoh dari kanvas desain. Belum dihitung dari berkas sekolah.",
  sumber: "Kanvas desain \"Slide Yayasan v2\".",
};
