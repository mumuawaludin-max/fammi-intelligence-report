// Byte font Google Sans Flex untuk PDF (arsitektur bagian 11). Keluarga yang sama dengan font web
// (token global, varian variabel), tetapi PDF memakai instans statis per berat dari paket
// @fontsource/google-sans-flex (OFL-1.1, subset latin), karena pdf-lib menyematkan font statis.
// Diambil lewat `?url` sehingga Vite menyalinnya sebagai aset situs sendiri. Tidak ada font dari CDN (K11).
//
// Berkas ini TIDAK memasang @font-face; ia hanya mengambil byte font
// untuk disematkan ke PDF lewat fontkit, yang membaca WOFF dan melakukan subset (RA6, diuji di
// gambarPdf.test.js). Dimuat lazy bersama gambarPdf.js.

import url400 from "@fontsource/google-sans-flex/files/google-sans-flex-latin-400-normal.woff?url";
import url500 from "@fontsource/google-sans-flex/files/google-sans-flex-latin-500-normal.woff?url";
import url600 from "@fontsource/google-sans-flex/files/google-sans-flex-latin-600-normal.woff?url";

const URL_FONT = { 400: url400, 500: url500, 600: url600 };

let janji = null;

async function ambil(url) {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error("nir:font_pdf_gagal");
  return new Uint8Array(await res.arrayBuffer());
}

/** Byte font per berat, dimuat sekali per sesi halaman. */
export function muatFontPdf() {
  if (!janji) {
    janji = Promise.all(Object.entries(URL_FONT).map(async ([berat, url]) => [berat, await ambil(url)]))
      .then((daftar) => Object.fromEntries(daftar))
      .catch((galat) => {
        janji = null;
        throw galat;
      });
  }
  return janji;
}
