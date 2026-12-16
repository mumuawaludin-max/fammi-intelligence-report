// Pemuat bundle data asli SMA Telkom Bandung di web/nir-data-lokal/ (gitignored, berisi nama
// siswa). Dipakai CLI nir:hitung dan uji angka bundle. Tidak pernah diimpor dari web/src/.
// Semua berkas dibaca UTF-8; tidak ada data yang ditulis di luar web/nir-data-lokal/.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as XLSX from "xlsx";
import { sumberDokumenCsv } from "../../src/pages/nir/lib/csv.js";
import { bacaKelengkapan, bacaMasterTindakLanjut } from "../../src/pages/nir/lib/sumber.js";

XLSX.set_fs(fs);

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const DIR_WEB = path.resolve(DIR, "..", "..");
export const DIR_BUNDLE = path.join(DIR_WEB, "nir-data-lokal");
export const DIR_MASUKAN = path.join(DIR_BUNDLE, "2_data_masukan");
export const BERKAS_TEMPLATE = path.join(DIR_WEB, "src", "pages", "nir", "lib", "__fixtures__", "template-telkom.json");
export const SEKOLAH_NAMA = "SMA Telkom Bandung";

const BERKAS_CSV = ["X.csv", "XI.csv", "XII.csv"];
const BERKAS_MCP = "MCP - SMA TELKOM BANDUNG.xlsx";
const BERKAS_TL = "TIndak_Lanjut_per_Indikator.xlsx";

/** Apakah berkas masukan bundle lengkap. */
export function adaBundle() {
  return BERKAS_CSV.every((b) => fs.existsSync(path.join(DIR_MASUKAN, "ekspor_superhuman", b))) &&
    fs.existsSync(path.join(DIR_MASUKAN, BERKAS_MCP)) &&
    fs.existsSync(path.join(DIR_MASUKAN, BERKAS_TL));
}

function barisSheet(berkas, sheet) {
  const wb = XLSX.readFile(berkas);
  const ws = wb.Sheets[sheet];
  if (!ws) throw new Error(`Sheet "${sheet}" tidak ada di ${path.basename(berkas)}.`);
  return XLSX.utils.sheet_to_json(ws, { defval: null, raw: false });
}

/**
 * Muat sumber bundle dengan jangkar CSV (A6).
 * @returns {{ template: object, sumber: object, master: object, galatKelengkapan: object[] }}
 */
export function muatBundle() {
  const template = JSON.parse(fs.readFileSync(BERKAS_TEMPLATE, "utf8"));
  const dokumen = BERKAS_CSV.map((b) =>
    sumberDokumenCsv(fs.readFileSync(path.join(DIR_MASUKAN, "ekspor_superhuman", b), "utf8"), b));
  const kel = bacaKelengkapan(barisSheet(path.join(DIR_MASUKAN, BERKAS_MCP), template.sumber.kelengkapan.sheet), template);
  const master = bacaMasterTindakLanjut(barisSheet(path.join(DIR_MASUKAN, BERKAS_TL), template.sumber.tindak_lanjut.sheet), template);
  return {
    template,
    sumber: { jalur: "csv", dokumen, kelengkapan: kel.kelengkapan },
    master,
    galatKelengkapan: kel.galat,
  };
}
