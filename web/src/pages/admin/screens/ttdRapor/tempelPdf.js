// Tempel gambar tanda tangan ke PDF yang sudah jadi, dengan pdf-lib. Isi halaman asli tidak
// diubah: yang ditambahkan hanya gambar PNG di atasnya, dan bila admin mengganti nama atau
// menambah NIP, kotak putih di atas nama lama lalu tulisan baru. Dimuat lazy oleh layar.

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, popGraphicsState, pushGraphicsState, rgb } from "pdf-lib";
import { WARNA_NAMA } from "./ttdRaporAlat.js";

const PUTIH = rgb(1, 1, 1);
const TINTA = rgb(...[1, 3, 5].map((i) => parseInt(WARNA_NAMA.slice(i, i + 2), 16) / 255));

/**
 * Pengukur lebar teks dengan font tebal rapor (Google Sans Flex 600). Dipakai untuk menyusun nama
 * baru di layar dan di PDF, sehingga pratinjau dan hasil unduhan sama persis.
 * @param {Uint8Array} font byte WOFF
 * @returns {Promise<(teks: string, ukuran: number) => number>}
 */
export async function buatPengukur(font) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const f = await doc.embedFont(font);
  return (teks, ukuran) => f.widthOfTextAtSize(teks, ukuran);
}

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

/** Tutup nama lama dengan kotak putih, lalu tulis nama baru (bergaris bawah bila ada NIP). */
function tulisNama(page, susun, huruf) {
  const { tutup, baris, ukuran } = susun;
  if (tutup) page.drawRectangle({ x: tutup.x, y: tutup.y, width: tutup.w, height: tutup.h, color: PUTIH });
  for (const b of baris) {
    page.drawText(b.teks, { x: b.x, y: b.y, size: ukuran, font: huruf, color: TINTA });
    if (b.garisBawah) {
      page.drawRectangle({ x: b.x, y: b.y - ukuran * 0.16, width: b.w, height: Math.max(0.5, ukuran * 0.07), color: TINTA });
    }
  }
}

/**
 * @param {Uint8Array} data byte PDF asli
 * @param {Array<{ halaman: number, slot: string, kotak?: { x: number, y: number, w: number, h: number }, nama?: object }>} rencana
 *   keluaran rencanaTempel: entri `nama` (susunNama) atau `kotak` (letak gambar)
 * @param {Record<string, Uint8Array>} png byte PNG per slot (walas, walas2, kepsek)
 * @param {{ font?: Uint8Array }} [opsi] font tebal rapor, wajib bila rencana memuat nama baru
 * @returns {Promise<Uint8Array>}
 */
export async function tempelTtd(data, rencana, png, opsi = {}) {
  const doc = await PDFDocument.load(data, { updateMetadata: false });
  const gambar = new Map();
  const terbungkus = new Set();
  const halaman = doc.getPages();
  let huruf = null;
  for (const r of rencana) {
    const page = halaman[r.halaman];
    if (!page) continue;
    const byte = r.nama ? null : png[r.slot];
    if (!r.nama && !byte) continue;
    if (!terbungkus.has(r.halaman)) {
      bungkusIsiAsli(doc, page);
      terbungkus.add(r.halaman);
    }
    if (r.nama) {
      if (!huruf) {
        if (!opsi.font) throw new Error("ttd:font_nama");
        doc.registerFontkit(fontkit);
        huruf = await doc.embedFont(opsi.font, { subset: true });
      }
      tulisNama(page, r.nama, huruf);
      continue;
    }
    if (!gambar.has(r.slot)) gambar.set(r.slot, await doc.embedPng(byte));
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
