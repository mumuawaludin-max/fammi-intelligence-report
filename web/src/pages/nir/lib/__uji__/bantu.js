// Alat bantu uji mesin nir (hanya dipakai berkas *.test.js, tidak pernah diimpor aplikasi).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sumberDokumenCsv } from "../csv.js";

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const DIR_FIXTURE = path.join(DIR, "..", "__fixtures__");
export const DIR_WEB = path.resolve(DIR, "..", "..", "..", "..", "..");
export const DIR_BUNDLE = path.join(DIR_WEB, "nir-data-lokal");

export function bacaTeks(berkas) {
  return fs.readFileSync(path.join(DIR_FIXTURE, berkas), "utf8");
}

export function bacaJson(berkas) {
  return JSON.parse(bacaTeks(berkas));
}

/** Kelengkapan fixture tanpa kunci keterangan. */
export function bacaKelengkapanFixture(berkas) {
  const { keterangan: _k, ...isi } = bacaJson(berkas);
  return isi;
}

/** Bentuk Sumber dari bagian `masukan` fixture *.hasil.json. */
export function sumberDariMasukan(masukan) {
  return {
    jalur: "csv",
    dokumen: masukan.dokumen.map((d) => sumberDokumenCsv(bacaTeks(d.berkas), d.petunjuk_jenjang)),
    kelengkapan: bacaKelengkapanFixture(masukan.kelengkapan),
  };
}

/**
 * Bandingkan harapan fixture dengan keluaran menurut analisis.md 5.2: setiap kunci di harapan
 * wajib sama; angka pecahan dengan toleransi 1e-6; bilangan bulat persis.
 * @returns {string[]} daftar selisih berupa jalur dan nilai
 */
export function selisih(harapan, keluaran, jalur = "") {
  const hasil = [];
  if (Array.isArray(harapan)) {
    if (!Array.isArray(keluaran)) return [`${jalur}: harapan larik, keluaran ${JSON.stringify(keluaran)}`];
    if (harapan.length !== keluaran.length) hasil.push(`${jalur}: panjang ${harapan.length} vs ${keluaran.length}`);
    harapan.forEach((h, i) => hasil.push(...selisih(h, keluaran[i], `${jalur}[${i}]`)));
    return hasil;
  }
  if (harapan && typeof harapan === "object") {
    if (!keluaran || typeof keluaran !== "object") return [`${jalur}: harapan objek, keluaran ${JSON.stringify(keluaran)}`];
    for (const k of Object.keys(harapan)) hasil.push(...selisih(harapan[k], keluaran[k], `${jalur}.${k}`));
    return hasil;
  }
  if (typeof harapan === "number" && typeof keluaran === "number") {
    if (Number.isInteger(harapan) ? harapan !== keluaran : Math.abs(harapan - keluaran) > 1e-6) {
      hasil.push(`${jalur}: ${harapan} vs ${keluaran}`);
    }
    return hasil;
  }
  if (harapan !== keluaran) hasil.push(`${jalur}: ${JSON.stringify(harapan)} vs ${JSON.stringify(keluaran)}`);
  return hasil;
}

/** Ganti nilai pada jalur bertitik secara utuh (vektor dataset_mini ganti_template). */
export function gantiJalur(objek, jalur, nilai) {
  const bagian = jalur.split(".");
  let o = objek;
  for (const b of bagian.slice(0, -1)) o = o[b];
  o[bagian.at(-1)] = nilai;
}
