// Tautan rapor orang tua, logo sekolah, dan atribut tautan keluar modul New Intelligence Report.
// Satu-satunya pembentuk URL rapor (K02, arsitektur bagian 5) dan satu-satunya penyaring logo
// (K26, arsitektur 8.1 dan 9.5). Dipakai rapor web, dashboard wali kelas, PDF, QR, dan CMS.
// Tanpa DOM dan tanpa React, jadi bisa diuji `node --test`.

import { ASAL_RAPOR, POLA_TOKEN } from "../lib/kontrak.js";

export { ASAL_RAPOR, POLA_TOKEN };

/**
 * Asal proyek Supabase untuk saringan logo. Sama dengan cadangan di web/src/lib/supabase.js dan
 * ref proyek yang dikunci migration nir_mulai_draf. Kunci env dirujuk statis lewat
 * `import.meta.env?.VITE_SUPABASE_URL`: Vite hanya mengganti kunci itu. Merujuk `import.meta.env`
 * utuh membuat Vite menanam semua variabel VITE_* sebagai objek ke chunk rute publik /r/ (dijaga
 * tautan.test.js). Di Node (uji) `import.meta.env` undefined sehingga cadangan yang dipakai.
 */
export const ASAL_SUPABASE = String(import.meta.env?.VITE_SUPABASE_URL || "https://hypzmczwpigkyomzgjdb.supabase.co").replace(/\/+$/, "");

/** Jalur bucket logo sekolah yang boleh dimuat (bucket publik `school-logos`). */
export const JALUR_LOGO = "/storage/v1/object/public/school-logos/";

/** Sisa path logo setelah awalan: sama dengan pola migration `[A-Za-z0-9._/-]{1,200}`. */
const POLA_SISA_LOGO = /^[A-Za-z0-9._/-]{1,200}$/;

/** Atribut wajib setiap tautan yang membuka tab baru (K10). Sebarkan ke elemen <a>. */
export const ATRIBUT_TAUTAN_KELUAR = Object.freeze({ target: "_blank", rel: "noopener noreferrer" });

/** Benar bila token berbentuk sah (base64url 22 karakter). Tidak memeriksa token itu berlaku. */
export function tokenSah(token) {
  return typeof token === "string" && POLA_TOKEN.test(token);
}

/**
 * URL rapor orang tua: `https://fammi.id/r/<token>`, tanpa parameter lain. Asal selalu
 * fammi.id, bukan window.location.origin, supaya PDF dan QR yang dibuat di dev atau Vercel tetap
 * menunjuk produksi. Token salah bentuk melempar Error('nir:token_tidak_sah'), supaya tautan rusak
 * tidak pernah tercetak diam-diam di PDF atau QR. Pemanggil yang bisa menerima token null
 * (siswa yang tautannya dipegang wali kelas periode terbaru) memeriksa `tokenSah` lebih dulu.
 * @param {string} token
 * @returns {string}
 */
export function tautanRapor(token) {
  if (!tokenSah(token)) throw new Error("nir:token_tidak_sah");
  return `${ASAL_RAPOR}/r/${token}`;
}

/**
 * Token dari path halaman `/r/<token>`. Mengembalikan null bila path bukan rute rapor atau
 * segmennya tidak berbentuk token; halaman lalu menampilkan keadaan "Tautan tidak berlaku" yang
 * sama dengan jawaban server (K06), tanpa memanggil RPC.
 * @param {string} pathname mis. window.location.pathname
 * @returns {string|null}
 */
export function tokenDariPath(pathname) {
  const cocok = /^\/r\/([^/?#]+)\/?$/.exec(String(pathname ?? ""));
  if (!cocok) return null;
  return tokenSah(cocok[1]) ? cocok[1] : null;
}

/**
 * Logo sekolah hanya dipakai bila `https` dan berasal dari bucket publik `school-logos` proyek
 * Supabase ini (K26). Lapis kedua setelah saringan yang sama di nir_mulai_draf.
 * @param {unknown} url
 * @param {string} [asalSupabase] untuk uji; bawaan ASAL_SUPABASE
 * @returns {string|null} url yang sama bila lolos, selain itu null
 */
export function logoAman(url, asalSupabase = ASAL_SUPABASE) {
  if (typeof url !== "string" || url.length === 0 || url.length > 400) return null;
  const awalan = `${String(asalSupabase).replace(/\/+$/, "")}${JALUR_LOGO}`;
  if (!awalan.startsWith("https://")) return null;
  if (!url.startsWith(awalan)) return null;
  const sisa = url.slice(awalan.length);
  if (!POLA_SISA_LOGO.test(sisa) || sisa.includes("..")) return null;
  // Pemeriksaan kedua lewat parser URL: asal dan path wajib tidak berubah setelah dinormalkan.
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.search || u.hash) return null;
  if (`${u.origin}${u.pathname}` !== url) return null;
  return url;
}
