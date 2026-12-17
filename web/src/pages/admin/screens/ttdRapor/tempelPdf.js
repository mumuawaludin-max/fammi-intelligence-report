// Tempel gambar tanda tangan ke PDF yang sudah jadi, dengan pdf-lib. Isi halaman asli tidak
// diubah: yang ditambahkan hanya gambar PNG di atasnya. Dimuat lazy oleh layar saat dibutuhkan.

import { PDFDocument, popGraphicsState, pushGraphicsState } from "pdf-lib";

/**
 * Bungkus isi asli halaman dengan q ... Q sebelum menggambar. Pembuat PDF kadang meninggalkan
 * transformasi (cm) yang tidak dikembalikan di akhir isi halaman; tanpa bungkus ini gambar yang
 * ditambahkan ikut tergeser atau terbalik.
 */
function bungkusIsiAsli(doc, page) {
  page.node.normalize();
  const awal = doc.context.register(page.createContentStream(pushGraphicsState()));
  const akhir = doc.context.register(page.createContentStream(popGraphicsState()));
  page.node.wrapContentStreams(awal, akhir);
}

/**
 * @param {Uint8Array} data byte PDF asli
 * @param {Array<{ halaman: number, slot: string, kotak: { x: number, y: number, w: number, h: number } }>} rencana
 * @param {Record<string, Uint8Array>} png byte PNG per slot (walas, walas2, kepsek)
 * @returns {Promise<Uint8Array>}
 */
export async function tempelTtd(data, rencana, png) {
  const doc = await PDFDocument.load(data, { updateMetadata: false });
  const gambar = new Map();
  const terbungkus = new Set();
  const halaman = doc.getPages();
  for (const r of rencana) {
    const page = halaman[r.halaman];
    const byte = png[r.slot];
    if (!page || !byte) continue;
    if (!gambar.has(r.slot)) gambar.set(r.slot, await doc.embedPng(byte));
    if (!terbungkus.has(r.halaman)) {
      bungkusIsiAsli(doc, page);
      terbungkus.add(r.halaman);
    }
    page.drawImage(gambar.get(r.slot), { x: r.kotak.x, y: r.kotak.y, width: r.kotak.w, height: r.kotak.h });
  }
  return doc.save();
}

/**
 * Satu PDF berisi semua halaman berkas, berurutan (versi cetak).
 * @param {Uint8Array[]} daftar
 * @returns {Promise<Uint8Array>}
 */
export async function gabungkanPdf(daftar) {
  const hasil = await PDFDocument.create();
  for (const data of daftar) {
    const sumber = await PDFDocument.load(data, { updateMetadata: false });
    const salinan = await hasil.copyPages(sumber, sumber.getPageIndices());
    for (const p of salinan) hasil.addPage(p);
  }
  return hasil.save();
}
