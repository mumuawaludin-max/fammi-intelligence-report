// Nama berkas PDF dan ZIP, serta saringan siswa untuk Download All (arsitektur 9.5, C10, K28).
// Murni, tanpa pustaka; dipakai dashboard wali kelas, CMS, dan uji.

import { tokenSah } from "../bersama/tautan.js";
import { isiLabel, namaBerkasAman, namaEntriUnik } from "../lib/tampil.js";

export { namaEntriUnik };

/** Panjang maksimum dasar nama berkas tanpa ekstensi (K28). Akhiran " (n)" dan ".pdf" tetap jauh di bawah 255. */
export const BATAS_DASAR_NAMA = 120;

// Nama perangkat Windows yang tidak bisa dipakai sebagai nama berkas apa pun ekstensinya. Yang
// menentukan bagian sebelum titik pertama; spasi di ujung bagian itu diabaikan Windows.
const NAMA_PERANGKAT = /^(CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])$/i;

/**
 * Rapikan nama yang sudah lewat daftar putih `namaBerkasAman` (K28): potong dasar nama ke
 * `BATAS_DASAR_NAMA`, buang spasi dan titik di ujung potongan, beri awalan "_" bila bagian
 * sebelum titik pertama berupa nama perangkat Windows, lalu pasang `ekstensi`. Idempoten, jadi
 * aman dipanggil ulang di ZIP.
 * @param {string} namaAman keluaran namaBerkasAman
 * @param {".pdf"|".zip"} [ekstensi]
 */
export function rapikanNamaBerkas(namaAman, ekstensi = ".pdf") {
  let dasar = String(namaAman ?? "");
  if (/\.(pdf|zip)$/i.test(dasar)) dasar = dasar.slice(0, -4);
  dasar = dasar.slice(0, BATAS_DASAR_NAMA).replace(/[ .]+$/, "");
  if (!dasar) dasar = "Laporan";
  if (NAMA_PERANGKAT.test(dasar.split(".")[0].replace(/ +$/, ""))) dasar = `_${dasar}`.slice(0, BATAS_DASAR_NAMA);
  return `${dasar}${ekstensi}`;
}

/**
 * Nama berkas PDF satu siswa dari pola template (`tampilan.nama_berkas_pdf`, mis.
 * `Laporan Karakter {nama}.pdf`), lewat daftar putih `namaBerkasAman` lalu `rapikanNamaBerkas`.
 * Placeholder `{kelas}` dan `{periode}` ikut diisi bila pola memakainya.
 * @param {object} template templateTampil atau template utuh
 * @param {{ nama: string, kelas_label?: string, periode_label?: string }} isian
 */
export function namaBerkasPdf(template, { nama, kelas_label = "", periode_label = "" } = {}) {
  const tampilan = template?.tampilan ?? {};
  const pola = tampilan.nama_berkas_pdf ?? "{nama}.pdf";
  const cadangan = namaBerkasAman(tampilan.judul_pdf ?? "", "Laporan.pdf");
  return rapikanNamaBerkas(namaBerkasAman(isiLabel(pola, { nama, kelas: kelas_label, periode: periode_label }), cadangan), ".pdf");
}

/**
 * Nama berkas ZIP satu kelas: judul PDF template, label kelas, dan label periode, lewat daftar
 * putih yang sama, berakhiran .zip.
 */
export function namaBerkasZip(template, { kelas_label = "", periode_label = "" } = {}) {
  const judul = template?.tampilan?.judul_pdf ?? "Laporan";
  const pdf = namaBerkasAman([judul, kelas_label, periode_label].filter(Boolean).join(" "), "Laporan.pdf");
  return rapikanNamaBerkas(pdf, ".zip");
}

/**
 * Nama berkas PDF versi cetak satu kelas (semua siswa dalam satu PDF): dasar sama dengan ZIP,
 * diakhiri " Cetak" supaya tidak tertukar dengan PDF per siswa.
 */
export function namaBerkasCetak(template, { kelas_label = "", periode_label = "" } = {}) {
  const judul = template?.tampilan?.judul_pdf ?? "Laporan";
  const dasar = namaBerkasAman([judul, kelas_label, periode_label, "Cetak"].filter(Boolean).join(" "), "Laporan.pdf");
  return rapikanNamaBerkas(dasar, ".pdf");
}

/**
 * Pisahkan siswa yang dibuatkan PDF dari yang dilewati. Dilewati: `pdf_ditahan` (A1) dan siswa
 * tanpa token sah atau dengan token nonaktif (`aktif === false`; tautan dipegang wali kelas
 * periode terbaru, C14). Urutan masukan dipertahankan.
 * @param {Array<{ pdf_ditahan?: boolean, token?: string|null, aktif?: boolean|null }>} daftar
 * @returns {{ masuk: object[], dilewati: Array<{ siswa: object, alasan: 'pdf_ditahan'|'tanpa_tautan' }> }}
 */
/** Siswa punya tautan rapor yang bisa dibuka: token sah dan tidak dinonaktifkan. */
export function tautanBerlaku(siswa) {
  return tokenSah(siswa?.token) && siswa?.aktif !== false;
}

export function saringSiswaZip(daftar) {
  const masuk = [];
  const dilewati = [];
  for (const s of daftar ?? []) {
    if (s?.pdf_ditahan) dilewati.push({ siswa: s, alasan: "pdf_ditahan" });
    else if (!tautanBerlaku(s)) dilewati.push({ siswa: s, alasan: "tanpa_tautan" });
    else masuk.push(s);
  }
  return { masuk, dilewati };
}
