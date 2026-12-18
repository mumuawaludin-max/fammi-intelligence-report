// Palet modul New Intelligence Report (pengecualian palet yang disetujui pemilik produk, akan
// dicatat di CLAUDE.md). Nilai diambil dari contoh hasil bundle (dashboard dan web siswa) plus
// abu teks #999999 dari arahan desain. Kontrasnya di atas putih hanya 2,85:1 (di bawah AA 4,5:1),
// jadi di layar dipakai untuk unsur non-teks saja; teks abu memakai tinta-2 (#666666, 5,74:1).
//
// Satu sumber untuk dua jalur:
//   - React memakai custom property --nir-* yang didefinisikan nirTokens.module.css di .scope.
//     Komponen menulis var(--nir-...), tidak pernah hex.
//   - PDF (pdf-lib tidak membaca CSS) memakai PALET_NIR lewat heksKategori/heksNir.
// Uji bersama.test.js memastikan nilai di CSS sama persis dengan PALET_NIR.

/** Nama token -> hex. Custom property-nya `--nir-<nama>`. */
export const PALET_NIR = Object.freeze({
  "ungu": "#521FAC",
  "ungu-sedang": "#7A4FCB",
  "ungu-pudar": "#A386DD",
  "ungu-muda": "#EEEAFF",
  "ungu-tinta": "#2B1B55",
  "ungu-gelap": "#1F1433",
  "latar": "#F5F3FB",
  "latar-lembut": "#FCFBFF",
  "putih": "#FFFFFF",
  "hijau": "#4EB826",
  "hijau-tua": "#2F7A12",
  "hijau-muda": "#DCF4CA",
  "merah": "#CB494B",
  "merah-tua": "#B0393B",
  "merah-muda": "#FDE8E8",
  "oranye": "#E08A00",
  "oranye-tua": "#9A5E00",
  "oranye-muda": "#FDF1DE",
  "abu": "#EAEAEA",
  "abu-lembut": "#F2F2F2",
  "abu-teks": "#999999",
  "tinta": "#1A1A1A",
  "tinta-2": "#666666",
});

/** Kode warna kategori yang boleh dipakai template (sama dengan WARNA di lib/template.js). */
export const WARNA_KATEGORI = Object.freeze(["hijau", "merah", "ungu", "abu"]);

/** Peran tiap kode kategori: isi (bar, titik), latar (label lembut), teks (tulisan di atas latar). */
const PERAN_KATEGORI = Object.freeze({
  hijau: Object.freeze({ isi: "hijau", latar: "hijau-muda", teks: "hijau-tua" }),
  merah: Object.freeze({ isi: "merah", latar: "merah-muda", teks: "merah-tua" }),
  ungu: Object.freeze({ isi: "ungu", latar: "ungu-muda", teks: "ungu" }),
  abu: Object.freeze({ isi: "abu", latar: "abu-lembut", teks: "tinta-2" }),
  // Bukan kode template: hanya hasil warnaOrangTua() untuk rapor orang tua.
  oranye: Object.freeze({ isi: "oranye", latar: "oranye-muda", teks: "oranye-tua" }),
});

/** Kode warna dari template; nilai di luar daftar jatuh ke 'abu' (K26). */
export function kodeWarna(warna) {
  return WARNA_KATEGORI.includes(warna) ? warna : "abu";
}

/** `var(--nir-<nama>)`. Nama di luar palet melempar galat supaya salah ketik tertangkap. */
export function varNir(nama) {
  if (!Object.prototype.hasOwnProperty.call(PALET_NIR, nama)) throw new Error(`nir:warna_tidak_dikenal ${nama}`);
  return `var(--nir-${nama})`;
}

/** Hex token untuk PDF. */
export function heksNir(nama) {
  if (!Object.prototype.hasOwnProperty.call(PALET_NIR, nama)) throw new Error(`nir:warna_tidak_dikenal ${nama}`);
  return PALET_NIR[nama];
}

/**
 * Warna untuk rapor yang dibaca orang tua (rapor web /r/ dan PDF): merah diganti oranye supaya
 * perlu perhatian tidak terasa sebagai vonis (pemilik produk 2026-12-18). Dashboard wali kelas dan
 * CMS tetap memakai kode template apa adanya.
 */
export function warnaOrangTua(warna) {
  const kode = kodeWarna(warna);
  return kode === "merah" ? "oranye" : kode;
}

/** Nama token per peran untuk satu kode kategori (termasuk "oranye" dari warnaOrangTua). */
export function tokenKategori(warna) {
  return PERAN_KATEGORI[warna === "oranye" ? "oranye" : kodeWarna(warna)];
}

/** Warna kategori untuk React: `{ isi, latar, teks }` berupa var(--nir-*). */
export function warnaKategori(warna) {
  const t = tokenKategori(warna);
  return { isi: varNir(t.isi), latar: varNir(t.latar), teks: varNir(t.teks) };
}

/** Warna kategori untuk PDF: `{ isi, latar, teks }` berupa hex. */
export function heksKategori(warna) {
  const t = tokenKategori(warna);
  return { isi: PALET_NIR[t.isi], latar: PALET_NIR[t.latar], teks: PALET_NIR[t.teks] };
}
