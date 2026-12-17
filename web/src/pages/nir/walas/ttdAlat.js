// Tanda tangan digital wali kelas: pengolahan gambar di browser sebelum disimpan ke nir_ttd_walas
// (migration 20261217110000). Foto tanda tangan di atas kertas diubah jadi PNG berlatar bening,
// dipangkas ke tinta, lalu diperkecil, supaya pas di bingkai kolom tanda tangan PDF tanpa ruang
// kosong dan tanpa kotak putih. Fungsi murni (tanpa DOM) diuji di ttdAlat.test.js.

import { RASIO_TTD } from "../bersama/ttd.js";

export const TTD_JENIS = Object.freeze(["image/png", "image/jpeg", "image/webp"]);
export const TTD_MAKS_BERKAS = 5 * 1024 * 1024;
/** Batas data URL, sama dengan check constraint nir_ttd_walas_gambar_check. */
export const TTD_MAKS_DATA_URL = 200_000;
/** Ukuran keluaran paling besar (piksel), mengikuti rasio bingkai PDF. */
export const TTD_PIKSEL = Object.freeze({ tinggi: 240, lebar: Math.round(240 * RASIO_TTD) });
export { RASIO_TTD };

const SISI_KERJA = 2000;
// Piksel dengan alfa sampai batas ini dianggap sudah bening (tidak ikut menaksir warna kertas).
const ALFA_BENING = 15;

/** Pesan untuk kode galat pengolahan. */
export const PESAN_TTD = Object.freeze({
  jenis: "Pilih gambar PNG, JPG, atau WEBP.",
  besar_berkas: "Ukuran berkas paling besar 5 MB.",
  tidak_terbaca: "Gambar tidak bisa dibuka. Coba gambar lain.",
  kosong: "Tanda tangan tidak terlihat. Pakai foto tinta gelap di atas kertas putih.",
  besar_hasil: "Gambar terlalu rumit untuk disimpan. Pangkas foto ke tanda tangan saja lalu coba lagi.",
});

/** @returns {null | 'jenis' | 'besar_berkas'} */
export function periksaBerkasTtd(berkas) {
  if (!berkas || !TTD_JENIS.includes(berkas.type)) return "jenis";
  if (berkas.size > TTD_MAKS_BERKAS) return "besar_berkas";
  return null;
}

const kecerahan = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

/**
 * Perkirakan kecerahan kertas: median kecerahan piksel yang tidak bening. Tinta biasanya hanya
 * sebagian kecil gambar, jadi median jatuh di kertas.
 * @param {Uint8ClampedArray} data RGBA
 */
export function kecerahanLatar(data) {
  const hist = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] <= ALFA_BENING) continue;
    hist[Math.round(kecerahan(data[i], data[i + 1], data[i + 2]))]++;
    n++;
  }
  if (!n) return 255;
  let jalan = 0;
  for (let v = 0; v < 256; v++) {
    jalan += hist[v];
    if (jalan * 2 >= n) return v;
  }
  return 255;
}

/**
 * Gambar yang latarnya sudah bening (PNG hasil pindai aplikasi tanda tangan): lebih dari seperlima
 * pikselnya bening. Gambar seperti ini tidak boleh dibersihkan lagi, karena median kecerahan
 * pikselnya jatuh di tinta, bukan di kertas, sehingga tinta ikut terhapus.
 * @param {Uint8ClampedArray} data RGBA
 */
export function sudahBening(data) {
  let bening = 0;
  const n = data.length / 4;
  for (let i = 3; i < data.length; i += 4) if (data[i] <= ALFA_BENING) bening++;
  return n > 0 && bening / n > 0.2;
}

/**
 * Jadikan latar bening, di tempat. Piksel secerah kertas jadi bening, tinta tetap pekat, dan tepi
 * tinta memudar halus supaya tidak bergerigi.
 * @param {Uint8ClampedArray} data RGBA
 * @returns {number} ambang yang dipakai
 */
export function latarJadiBening(data) {
  const latar = kecerahanLatar(data);
  const ambang = Math.min(235, latar - 28);
  const lebarTepi = 36;
  for (let i = 0; i < data.length; i += 4) {
    const k = kecerahan(data[i], data[i + 1], data[i + 2]);
    const f = k >= ambang ? 0 : k <= ambang - lebarTepi ? 1 : (ambang - k) / lebarTepi;
    data[i + 3] = Math.round(data[i + 3] * f);
  }
  return ambang;
}

/**
 * Kotak terkecil yang memuat semua piksel tinta (alfa di atas ambang).
 * @returns {{ x: number, y: number, w: number, h: number } | null}
 */
export function kotakIsi(data, lebar, tinggi, ambangAlfa = 24) {
  let x0 = lebar;
  let y0 = tinggi;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < tinggi; y++) {
    for (let x = 0; x < lebar; x++) {
      if (data[(y * lebar + x) * 4 + 3] > ambangAlfa) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Perluas kotak dengan bantalan, tetap di dalam gambar. */
export function beriBantalan(kotak, lebar, tinggi, bantalan) {
  const x = Math.max(0, kotak.x - bantalan);
  const y = Math.max(0, kotak.y - bantalan);
  return { x, y, w: Math.min(lebar, kotak.x + kotak.w + bantalan) - x, h: Math.min(tinggi, kotak.y + kotak.h + bantalan) - y };
}

/** Ukuran pas di dalam batas dengan rasio tetap; tidak pernah diperbesar. */
export function ukuranPas(lebar, tinggi, maksLebar, maksTinggi) {
  const s = Math.min(1, maksLebar / lebar, maksTinggi / tinggi);
  return { lebar: Math.max(1, Math.round(lebar * s)), tinggi: Math.max(1, Math.round(tinggi * s)) };
}

async function bukaGambar(berkas) {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(berkas);
    } catch {
      // jatuh ke <img> di bawah
    }
  }
  const url = URL.createObjectURL(berkas);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function kanvas(lebar, tinggi) {
  const c = document.createElement("canvas");
  c.width = lebar;
  c.height = tinggi;
  return c;
}

/**
 * Olah berkas gambar jadi data URL PNG siap simpan.
 * @param {File} berkas
 * @returns {Promise<{ ok: true, gambar: string, lebar: number, tinggi: number } | { ok: false, kode: keyof PESAN_TTD }>}
 */
export async function siapkanTtd(berkas) {
  const salah = periksaBerkasTtd(berkas);
  if (salah) return { ok: false, kode: salah };
  let sumber;
  try {
    sumber = await bukaGambar(berkas);
  } catch {
    return { ok: false, kode: "tidak_terbaca" };
  }
  const asli = { lebar: sumber.width, tinggi: sumber.height };
  if (!asli.lebar || !asli.tinggi) return { ok: false, kode: "tidak_terbaca" };

  const kerja = ukuranPas(asli.lebar, asli.tinggi, SISI_KERJA, SISI_KERJA);
  const c1 = kanvas(kerja.lebar, kerja.tinggi);
  const k1 = c1.getContext("2d", { willReadFrequently: true });
  k1.drawImage(sumber, 0, 0, kerja.lebar, kerja.tinggi);
  sumber.close?.();
  const citra = k1.getImageData(0, 0, kerja.lebar, kerja.tinggi);
  if (!sudahBening(citra.data)) latarJadiBening(citra.data);
  const isi = kotakIsi(citra.data, kerja.lebar, kerja.tinggi);
  // Tinta yang terlalu kecil (debu, titik) bukan tanda tangan.
  if (!isi || isi.w * isi.h < 64) return { ok: false, kode: "kosong" };
  k1.putImageData(citra, 0, 0);
  const potong = beriBantalan(isi, kerja.lebar, kerja.tinggi, Math.round(Math.max(isi.w, isi.h) * 0.02));

  for (const tinggiMaks of [TTD_PIKSEL.tinggi, 180, 140]) {
    const ukuran = ukuranPas(potong.w, potong.h, Math.round(tinggiMaks * RASIO_TTD), tinggiMaks);
    const c2 = kanvas(ukuran.lebar, ukuran.tinggi);
    const k2 = c2.getContext("2d");
    k2.imageSmoothingQuality = "high";
    k2.drawImage(c1, potong.x, potong.y, potong.w, potong.h, 0, 0, ukuran.lebar, ukuran.tinggi);
    const gambar = c2.toDataURL("image/png");
    if (gambar.length <= TTD_MAKS_DATA_URL) return { ok: true, gambar, ...ukuran };
  }
  return { ok: false, kode: "besar_hasil" };
}
