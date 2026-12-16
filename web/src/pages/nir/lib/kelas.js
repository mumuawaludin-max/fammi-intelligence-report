// Kunci kelas dan pengurutan alami (analisis.md bagian 1.4 dan 1.2).
// Pencocokan kelas selalu persamaan kunci utuh, tidak pernah potongan teks, jadi X|1 tidak
// pernah cocok dengan X|10.

import { bandingCodePoint } from "./teks.js";

const ATURAN_BAWAAN = { buang_teks: [], pemisah: "[\\s\\-]+", sinonim: {}, huruf_besar: true };

function polaPemisah(pemisah) {
  // `|` selalu ikut jadi pemisah supaya fungsi ini idempoten untuk teks yang sudah berbentuk kunci.
  return new RegExp(`(?:${pemisah || ATURAN_BAWAAN.pemisah})|\\|`, "u");
}

/**
 * Kunci kelas: buang teks, pecah, huruf besar, ganti sinonim, gabung dengan `|`.
 * "Kelas XI MIGO 1" dan "Kelas XI - MIGEO - 1 - SMA Telkom Bandung" sama-sama "XI|MIGEO|1".
 * @param {string} teks
 * @param {object} [aturan] template.sumber.kelas
 */
export function kunciKelas(teks, aturan = ATURAN_BAWAAN) {
  let t = String(teks ?? "");
  for (const buang of aturan.buang_teks ?? []) {
    if (buang) t = t.split(buang).join(" ");
  }
  const besar = aturan.huruf_besar !== false;
  const sinonim = {};
  for (const [k, v] of Object.entries(aturan.sinonim ?? {})) {
    sinonim[besar ? k.toUpperCase() : k] = besar ? String(v).toUpperCase() : String(v);
  }
  return t
    .split(polaPemisah(aturan.pemisah))
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (besar ? p.toUpperCase() : p))
    .map((p) => sinonim[p] ?? p)
    .join("|");
}

/** Pecah teks menjadi potongan angka dan bukan angka, seperti re.split(r'(\d+)') di skrip. */
function potonganAlami(teks) {
  return String(teks ?? "").split(/(\d+)/).filter((p, i) => p !== "" || i === 0);
}

/** Bandingkan dua teks secara alami: angka sebagai angka, sisanya per code point. */
export function bandingAlami(a, b) {
  const x = potonganAlami(a);
  const y = potonganAlami(b);
  const n = Math.min(x.length, y.length);
  for (let i = 0; i < n; i++) {
    const p = x[i];
    const q = y[i];
    const pAngka = /^\d+$/.test(p);
    const qAngka = /^\d+$/.test(q);
    let d;
    if (pAngka && qAngka) {
      const bp = BigInt(p);
      const bq = BigInt(q);
      d = bp === bq ? 0 : bp < bq ? -1 : 1;
    } else {
      d = bandingCodePoint(p, q);
    }
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

/**
 * Pembanding jenjang menurut template.sumber.jenjang.urutan: larik eksplisit atau "alami".
 * Jenjang yang tidak ada di larik diletakkan sesudahnya, urut alami.
 */
export function pembandingJenjang(urutan) {
  if (!Array.isArray(urutan)) return bandingAlami;
  const indeks = new Map(urutan.map((j, i) => [String(j), i]));
  return (a, b) => {
    const ia = indeks.has(String(a)) ? indeks.get(String(a)) : Infinity;
    const ib = indeks.has(String(b)) ? indeks.get(String(b)) : Infinity;
    if (ia !== ib) return ia < ib ? -1 : 1;
    return bandingAlami(a, b);
  };
}

/**
 * Urutkan kelas: jenjang menurut urutan template, lalu label secara alami.
 * @param {Array<{jenjang: string, label: string}>} daftar
 */
export function urutKelas(daftar, urutanJenjang) {
  const bandingJ = pembandingJenjang(urutanJenjang);
  return [...daftar].sort((a, b) => bandingJ(a.jenjang, b.jenjang) || bandingAlami(a.label, b.label));
}

/**
 * Tebak jenjang dari kunci kelas memakai pola template (cara pola_kelas), atau token pertama.
 */
export function jenjangDariKunci(kelasKunci, pola = []) {
  for (const p of pola) {
    const m = new RegExp(p, "u").exec(kelasKunci);
    if (m?.groups?.jenjang) return m.groups.jenjang;
  }
  if (pola.length) return null;
  return String(kelasKunci ?? "").split("|")[0] || null;
}
