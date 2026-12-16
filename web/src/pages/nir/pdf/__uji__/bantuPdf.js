// Alat bantu uji PDF (hanya dipakai berkas *.test.js di pdf/, tidak pernah diimpor aplikasi).
// Data dari fixture sintetis lib/__fixtures__ (nama fiktif), bukan bundle asli.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tautanRapor } from "../../bersama/tautan.js";
import { templateTampil } from "../../lib/template.js";
import { datasetEkstrem } from "../../lib/wizard.js";
import { MM_PER_PT } from "../tataLetak.js";

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const DIR_FIXTURE = path.resolve(DIR, "..", "..", "lib", "__fixtures__");
export const DIR_FONT = path.resolve(DIR, "..", "..", "..", "..", "..", "node_modules", "@fontsource", "google-sans-flex", "files");

export const FIXTURE = Object.freeze([
  { nama: "telkom-sintetis", template: "template-telkom.json" },
  { nama: "variasi-a", template: "template-variasi-a.json" },
  { nama: "variasi-b", template: "template-variasi-b.json" },
]);

export const TOKEN_UJI = "AbCdEfGhIjKlMnOpQrSt_-";

export function bacaJson(berkas) {
  return JSON.parse(fs.readFileSync(path.join(DIR_FIXTURE, berkas), "utf8"));
}

/** Ukur palsu: lebar tiap karakter sebanding ukuran huruf (cukup untuk uji tata letak murni). */
export function ukurPalsu(t, berat, ukuran) {
  const faktor = berat >= 600 ? 0.58 : berat >= 500 ? 0.55 : 0.52;
  let w = 0;
  for (const c of t) w += c === " " ? 0.28 : /[WM]/.test(c) ? 0.95 : faktor;
  return w * ukuran * MM_PER_PT;
}

/** Masukan buatPdfSiswa untuk siswa fixture (bawaan: siswa pertama yang tidak ditahan). */
export function masukanFixture(nama, pilih = null) {
  const f = FIXTURE.find((x) => x.nama === nama);
  const template = bacaJson(f.template);
  const h = bacaJson(`${nama}.hasil.json`);
  const s = pilih ? h.siswa.find(pilih) : h.siswa.find((x) => !x.pdf_ditahan);
  const k = h.kelas.find((x) => x.kelas_kunci === s.kelas_kunci);
  return {
    template: templateTampil(template),
    templateUtuh: template,
    hasil: h,
    periode: {
      label: h.periode.label,
      tempat: h.periode.tempat,
      tanggal: h.periode.tanggal,
      kepala_sekolah: h.periode.kepala_sekolah,
      identitas: { sekolah_nama: h.periode.sekolah_nama, logo_url: null },
    },
    kelas: { label: k.kelas_label, wali_kelas_nama: k.wali_kelas },
    siswa: { nama: s.nama, data: s },
    tindakLanjut: {},
    tautan: tautanRapor(TOKEN_UJI),
    logo: null,
  };
}

/** Masukan buatPdfSiswa dari datasetEkstrem (sama dengan ujiEkstrem di index.js). */
export function masukanEkstrem(template) {
  const { dataset, kelengkapan, tindakLanjut, tautan } = datasetEkstrem(template, { tautanRapor });
  const s = dataset.siswa[0];
  const k = dataset.kelas[0];
  return {
    template: templateTampil(template),
    periode: { ...kelengkapan.periode, identitas: { sekolah_nama: dataset.periode.sekolah_nama, logo_url: null } },
    kelas: { label: k.kelas_label, wali_kelas_nama: k.wali_kelas },
    siswa: { nama: s.nama, data: s },
    tindakLanjut,
    tautan,
    logo: null,
  };
}

/** Byte font Google Sans Flex statis dari paket, atau null bila paket belum terpasang (uji dilewati). */
export function fontPaket() {
  const berkas = [400, 500, 600].map((b) => path.join(DIR_FONT, `google-sans-flex-latin-${b}-normal.woff`));
  if (!berkas.every((b) => fs.existsSync(b))) return null;
  return { 400: fs.readFileSync(berkas[0]), 500: fs.readFileSync(berkas[1]), 600: fs.readFileSync(berkas[2]) };
}
