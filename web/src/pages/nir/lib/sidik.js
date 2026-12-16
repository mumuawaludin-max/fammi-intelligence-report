// Sidik formula di sisi mesin (analisis.md 2.8). Sidik satu formula memakai fungsi bersama
// lib/superhuman/sidik.js supaya hasilnya sama persis dengan Edge Function; berkas ini hanya
// menambah sidik gabungan dan penyusun bagian sidik_formula template.

import { normalisasiFormula, sidikFormula } from "./superhuman/sidik.js";
import { peranKolom } from "./template.js";

export { sidikFormula, normalisasiFormula };

async function sha256Heksa(teks) {
  const data = new TextEncoder().encode(teks);
  const hasil = await globalThis.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hasil), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Sidik gabungan deterministik dari daftar (id kolom, rumus): daftar diurutkan menurut id
 * (code point), tiap rumus dinormalkan (hapus semua spasi), lalu SHA-256 dari JSON-nya.
 * Urutan masukan tidak berpengaruh.
 * @param {Array<{id: string, rumus: string|null}>} daftar
 * @returns {Promise<string>}
 */
export async function sidikDaftar(daftar) {
  const pasangan = (daftar ?? [])
    .map((x) => [String(x.id), x.rumus == null ? null : normalisasiFormula(x.rumus)])
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return sha256Heksa(JSON.stringify(pasangan));
}

/**
 * Susun template.sidik_formula.kolom dari formula per id kolom (hasil struktur-dokumen).
 * Hanya peran bernilai (nilai_akhir, karakter.*, indikator.*); kolom tanpa formula diberi null.
 * @param {object} template
 * @param {Record<string, string|null>} formulaPerId
 * @returns {Promise<Record<string, {id: string, sha256: string|null}>>}
 */
export async function sidikKolomTemplate(template, formulaPerId) {
  const hasil = {};
  for (const { peran, spek } of peranKolom(template)) {
    if (peran === "nama" || peran === "kelas" || peran === "jenjang") continue;
    if (!spek?.id) continue;
    hasil[peran] = { id: spek.id, sha256: await sidikFormula(formulaPerId?.[spek.id] ?? null) };
  }
  return hasil;
}
