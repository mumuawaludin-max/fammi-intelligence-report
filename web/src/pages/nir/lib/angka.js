// Pembacaan nilai sel dan pembulatan (analisis.md bagian 1.5).
// Pembulatan half-up dikerjakan pada digit desimal yang tertulis, bukan pada hasil kali float:
// 0.285 * 100 di JavaScript bernilai 28.499999999999996, padahal 28,5 harus menjadi 29.

import { TOLERANSI_SERI } from "./kontrak.js";

const POLA_ANGKA = /^[+-]?(\d+\.?\d*|\.\d+)$/;

/** Ubah isi sel (primitif atau larik satu butir) ke teks biasa. */
export function keTeks(v) {
  if (v == null) return "";
  if (Array.isArray(v)) return v.map(keTeks).join(" ");
  if (typeof v === "object") return "";
  return String(v);
}

/** Bagi 100 tanpa galat float: geser titik desimal lewat notasi eksponen. */
function bagi100(teks) {
  return /e/i.test(teks) ? Number(teks) / 100 : Number(`${teks}e-2`);
}

/**
 * Baca satu sel nilai menjadi pecahan 0..1.
 * @param {unknown} mentah isi sel dari CSV (teks) atau API (angka, teks, larik)
 * @param {"otomatis"|"persen_0_100"|"kode_tingkat"} format
 * @param {object} [skala] wajib untuk format kode_tingkat
 * @returns {{ nilai: number|null } | { galat: "nilai_tak_terbaca"|"nilai_di_luar_skala" }}
 *   nilai null berarti sel kosong.
 */
export function bacaNilai(mentah, format, skala) {
  let v = mentah;
  if (Array.isArray(v)) {
    if (v.length === 0) return { nilai: null };
    if (v.length > 1) return { galat: "nilai_tak_terbaca" };
    v = v[0];
  }
  if (v == null) return { nilai: null };
  if (typeof v === "boolean" || typeof v === "object") return { galat: "nilai_tak_terbaca" };
  if (typeof v === "number" && !Number.isFinite(v)) return { galat: "nilai_tak_terbaca" };

  if (format === "kode_tingkat") {
    const kode = String(v).trim().toUpperCase();
    if (kode === "") return { nilai: null };
    const tingkat = (skala?.tingkat ?? []).find(
      (t) => String(t.kode_sel ?? "").trim().toUpperCase() === kode && String(t.kode_sel ?? "").trim() !== "",
    );
    if (!tingkat) return { galat: "nilai_tak_terbaca" };
    if (tingkat.belum_dinilai) return { nilai: null };
    return periksaRentang(tingkat.nilai);
  }

  let x;
  if (typeof v === "number") {
    const teks = String(v);
    if (format === "persen_0_100") x = bagi100(teks);
    else x = v > 1.0000001 ? bagi100(teks) : v;
    return periksaRentang(x);
  }

  const t = String(v).trim();
  if (t === "") return { nilai: null };
  const adaPersen = t.includes("%");
  const bersih = t.replace(/%/g, "").replace(/,/g, ".").trim();
  if (!POLA_ANGKA.test(bersih)) return { galat: "nilai_tak_terbaca" };
  if (format === "persen_0_100" || adaPersen) {
    x = bagi100(bersih);
  } else if (format === "otomatis") {
    x = Number(bersih);
    if (x > 1.0000001) x = bagi100(bersih);
  } else {
    return { galat: "nilai_tak_terbaca" };
  }
  return periksaRentang(x);
}

function periksaRentang(x) {
  if (typeof x !== "number" || !Number.isFinite(x)) return { galat: "nilai_tak_terbaca" };
  if (x < 0 || x > 1 + TOLERANSI_SERI) return { galat: "nilai_di_luar_skala" };
  return { nilai: x > 1 ? 1 : x };
}

/**
 * Bulatkan half-up setelah menggeser titik desimal `geser` digit ke kanan.
 * bulatGeser(0.285, 2, 0) = 29; bulatGeser(0.81625, 2, 2) = 81.63; bulatGeser(87.5, 0, 0) = 88.
 * Derau float dibersihkan lebih dulu dengan toFixed(10).
 */
export function bulatGeser(x, geser = 0, desimal = 0) {
  if (x == null || typeof x !== "number" || !Number.isFinite(x)) return null;
  const negatif = x < 0;
  const [bulat, pecahan = ""] = Math.abs(x).toFixed(10).split(".");
  let digit = bulat + pecahan;
  const titik = bulat.length + geser;
  const potong = titik + desimal;
  while (digit.length <= potong) digit += "0";
  let n = BigInt(digit.slice(0, potong) || "0");
  if (digit[potong] >= "5") n += 1n;
  const hasil = desimal > 0 ? Number(`${n}e-${desimal}`) : Number(n);
  return negatif && hasil !== 0 ? -hasil : hasil;
}

/** Persen tampil dari pecahan 0..1 (R1, R2, R3): bilangan bulat half-up. */
export function persenTampil(nilai, desimal = 0) {
  return nilai == null ? null : bulatGeser(nilai, 2, desimal);
}

/** Bulatkan angka yang sudah dalam satuannya (mis. persen) ke `desimal` digit, half-up. */
export function bulat(x, desimal = 0) {
  return bulatGeser(x, 0, desimal);
}

/** Dua nilai dianggap sama bila selisihnya tidak lebih dari toleransi seri. */
export function samaNilai(a, b, toleransi = TOLERANSI_SERI) {
  if (a == null || b == null) return a == null && b == null;
  return Math.abs(a - b) <= toleransi;
}

/** Rata-rata larik angka; null bila kosong. */
export function rata(daftar) {
  if (!daftar.length) return null;
  let jumlah = 0;
  for (const x of daftar) jumlah += x;
  return jumlah / daftar.length;
}
