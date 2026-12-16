// Pemuat bundle data lokal untuk pratinjau dev (arsitektur 8.4, RA12). Satu-satunya pemuat bundle,
// dipakai SemaiPreview.js dan NirCmsPreview.jsx. Hanya diimpor berkas *Preview yang didaftarkan
// main.jsx di blok dev, jadi tidak pernah masuk build produksi.
//
// Tidak ada nama berkas atau nama sekolah di sini. Berkas dipilih dari /__nir-bundle/daftar:
//   - semua *.csv menjadi dokumen ekspor (petunjuk jenjang = nama berkas tanpa folder);
//   - tiap *.xlsx dibuka, lalu dipilih menurut nama sheet template: berkas yang memuat
//     `template.sumber.kelengkapan.sheet` menjadi kelengkapan, yang memuat
//     `template.sumber.tindak_lanjut.sheet` menjadi master tindak lanjut.
// Sheet yang dicari ada di lebih dari satu berkas atau tidak ada sama sekali -> null, dan pratinjau
// jatuh ke fixture. Isi bundle (berisi nama siswa) hanya hidup di memori halaman.

/** Label netral untuk bundle lokal, dipakai di bilah pratinjau dan kop. */
export const LABEL_BUNDLE = "Bundle lokal";

const AWALAN = "/__nir-bundle/";

function urlBerkas(relatif) {
  return `${AWALAN}${relatif.split("/").map(encodeURIComponent).join("/")}`;
}

function namaDasar(relatif) {
  const bagian = relatif.split("/");
  return bagian[bagian.length - 1];
}

/** Urutan alami: X sebelum XI sebelum XII, 2 sebelum 10. */
function urutAlami(a, b) {
  return a.localeCompare(b, "id", { numeric: true, sensitivity: "base" });
}

/**
 * Pilih satu berkas yang memuat sheet bernama `sheet`. null bila tidak ada atau lebih dari satu.
 * @param {Array<{ nama: string, wb: object }>} buku
 * @param {string} sheet
 */
function pilihMenurutSheet(buku, sheet) {
  const cocok = buku.filter((b) => b.wb.SheetNames.includes(sheet));
  return cocok.length === 1 ? cocok[0] : null;
}

/**
 * Muat bundle data lokal lewat plugin dev /__nir-bundle/.
 * @param {object} template template yang dipakai membaca bundle (sumber.kelengkapan.sheet wajib)
 * @returns {Promise<null | {
 *   csv: Array<[string, string]>,
 *   kelengkapanBaris: object[],
 *   masterBaris: object[],
 *   berkas: { kelengkapan: { nama: string, isi: ArrayBuffer }, master: { nama: string, isi: ArrayBuffer } | null },
 *   label: string,
 * }>}
 */
export async function muatBundleDev(template) {
  if (!import.meta.env.DEV) return null;
  const sheetKel = template?.sumber?.kelengkapan?.sheet;
  if (!sheetKel) return null;
  const perluMaster = template?.tindak_lanjut?.aktif !== false;
  const sheetMaster = template?.sumber?.tindak_lanjut?.sheet ?? null;
  if (perluMaster && !sheetMaster) return null;

  const daftar = await fetch(`${AWALAN}daftar`).then((r) => (r.ok ? r.json() : { ada: false, berkas: [] }));
  if (!daftar?.ada || !Array.isArray(daftar.berkas)) return null;
  const pathCsv = daftar.berkas.filter((b) => /\.csv$/i.test(b)).sort((a, b) => urutAlami(namaDasar(a), namaDasar(b)));
  const pathXlsx = daftar.berkas.filter((b) => /\.xlsx$/i.test(b)).sort(urutAlami);
  if (pathCsv.length === 0 || pathXlsx.length === 0) return null;

  const ambil = async (b, jenis) => {
    const r = await fetch(urlBerkas(b));
    if (!r.ok) throw new Error("nir:bundle_gagal_dimuat");
    return jenis === "teks" ? r.text() : r.arrayBuffer();
  };
  const [teksCsv, isiXlsx] = await Promise.all([
    Promise.all(pathCsv.map((b) => ambil(b, "teks"))),
    Promise.all(pathXlsx.map((b) => ambil(b, "biner"))),
  ]);

  const XLSX = await import("xlsx");
  // Salinan buffer dibaca supaya buffer asli tetap utuh untuk pemanggil (mis. unggahan di CMS).
  const buku = pathXlsx.map((b, i) => ({ nama: namaDasar(b), isi: isiXlsx[i], wb: XLSX.read(isiXlsx[i].slice(0), { type: "array" }) }));
  const barisSheet = (wb, nama) => XLSX.utils.sheet_to_json(wb.Sheets[nama], { defval: null, raw: false });

  const kel = pilihMenurutSheet(buku, sheetKel);
  if (!kel) return null;
  let master = null;
  if (perluMaster) {
    master = pilihMenurutSheet(buku, sheetMaster);
    if (!master) return null;
  }

  return {
    csv: pathCsv.map((b, i) => [teksCsv[i], namaDasar(b)]),
    kelengkapanBaris: barisSheet(kel.wb, sheetKel),
    masterBaris: master ? barisSheet(master.wb, sheetMaster) : [],
    berkas: {
      kelengkapan: { nama: kel.nama, isi: kel.isi },
      master: master ? { nama: master.nama, isi: master.isi } : null,
    },
    label: LABEL_BUNDLE,
  };
}
