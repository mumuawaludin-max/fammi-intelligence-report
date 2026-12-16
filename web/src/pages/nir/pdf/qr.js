// Matriks QR untuk tautan rapor orang tua (arsitektur 9.5, pustaka qrcode-generator, MIT).
// Satu matriks dipakai dua jalur: persegi vektor di PDF dan <rect> SVG di React, tanpa data URL
// dan tanpa innerHTML. Isi QR selalu hasil tautanRapor(token) (K02).

import qrcode from "qrcode-generator";
import { tautanRapor } from "../bersama/tautan.js";

/** Tingkat koreksi galat QR (M, sekitar 15%). Tautan rapor muat di versi 3 (29 x 29 modul). */
export const KOREKSI_QR = "M";

/** Zona sepi bawaan (modul) yang wajib dikosongkan di sekeliling QR saat digambar. */
export const ZONA_SEPI_QR = 4;

/**
 * Matriks modul QR: baris demi baris, true = modul gelap.
 * @param {string} teks
 * @returns {boolean[][]}
 */
export function matriksQr(teks) {
  const qr = qrcode(0, KOREKSI_QR);
  qr.addData(String(teks ?? ""), "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const hasil = [];
  for (let r = 0; r < n; r++) {
    const baris = [];
    for (let c = 0; c < n; c++) baris.push(qr.isDark(r, c));
    hasil.push(baris);
  }
  return hasil;
}

/** Isi QR untuk token: tautan rapor resmi. Token salah bentuk melempar nir:token_tidak_sah. */
export function isiQr(token) {
  return tautanRapor(token);
}

/**
 * Modul gelap digabung per baris menjadi persegi panjang `{x, y, w}` (satuan modul, tinggi 1),
 * supaya PDF dan SVG cukup menggambar sedikit persegi.
 * @param {boolean[][]} matriks
 * @returns {Array<{ x: number, y: number, w: number }>}
 */
export function persegiQr(matriks) {
  const hasil = [];
  matriks.forEach((baris, y) => {
    let mulai = -1;
    for (let x = 0; x <= baris.length; x++) {
      const gelap = x < baris.length && baris[x];
      if (gelap && mulai < 0) mulai = x;
      if (!gelap && mulai >= 0) {
        hasil.push({ x: mulai, y, w: x - mulai });
        mulai = -1;
      }
    }
  });
  return hasil;
}

/** Path SVG (satuan modul) dari persegiQr, untuk <path d> di React atau drawSvgPath di PDF. */
export function jalurQr(matriks) {
  return persegiQr(matriks).map((p) => `M${p.x} ${p.y}h${p.w}v1h${-p.w}z`).join("");
}
