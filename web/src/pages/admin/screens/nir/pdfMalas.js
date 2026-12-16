// Pemuat modul PDF (milik nir-pdf-qr, arsitektur 9.5) secara lazy, supaya pdf-lib dan font tidak
// ikut bundle awal CMS. Bila gagal dimuat, pemanggil memperlakukan null sebagai "uji luber tidak
// bisa dijalankan" (gagal tertutup: aktivasi template ditolak).

let janji = null;

/** @returns {Promise<{ buatPdfSiswa: Function, muatLogo: Function|null }|null>} */
export function muatModulPdf() {
  if (!janji) {
    janji = import("../../../nir/pdf/index.js")
      .then((m) => (typeof m.buatPdfSiswa === "function" ? { buatPdfSiswa: m.buatPdfSiswa, muatLogo: m.muatLogo ?? null } : null))
      .catch(() => null);
  }
  return janji;
}
