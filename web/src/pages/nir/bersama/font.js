// Font Archivo untuk modul New Intelligence Report (pengecualian font yang disetujui pemilik
// produk). Diimpor HANYA oleh titik masuk halaman nir (rute /r/, shell wali kelas, pratinjau),
// supaya @font-face dan berkas WOFF2-nya tidak masuk bundle shell lain. Dipakai di dalam
// .scope nirTokens.module.css lewat --nir-font.
//
// Subset latin memuat huruf Indonesia dan apostrof lengkung. Tampilan web hanya memakai bobot
// 400, 500, dan 600; PDF memuat berkas woff sendiri lewat pdf/fontPdf.js.
//
// Butuh dependensi @fontsource/archivo (OFL-1.1) di web/package.json.
//
// Dimuat lewat glob eager, bukan impor biasa: selama paket belum terpasang hasil glob kosong dan
// halaman memakai tumpukan cadangan di --nir-font, alih-alih Vite gagal resolve dan seluruh
// pratinjau nir mati. Setelah paket terpasang, ketiga berkas CSS ikut bundle seperti impor biasa.
// `exhaustive` wajib karena glob Vite mengabaikan node_modules tanpa opsi itu.

const BERKAS_FONT = import.meta.glob(
  [
    "/node_modules/@fontsource/archivo/latin-400.css",
    "/node_modules/@fontsource/archivo/latin-500.css",
    "/node_modules/@fontsource/archivo/latin-600.css",
  ],
  { eager: true, exhaustive: true },
);

/** Jumlah berkas bobot Archivo yang termuat (0 bila paket belum terpasang). */
export const JUMLAH_BOBOT_FONT = Object.keys(BERKAS_FONT).length;
