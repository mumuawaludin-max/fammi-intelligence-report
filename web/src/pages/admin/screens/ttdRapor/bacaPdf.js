// Baca teks tiap halaman PDF dengan pdf.js lalu cari kolom tanda tangan (ttdRaporAlat.js).
// Modul pdf.js diberikan pemanggil: layar memuatnya lazy dengan worker (pdfjsBrowser.js), uji
// memakai build legacy di Node. PDF tidak pernah dikirim ke mana pun.

import { cariKolomTtd, rangkaiBaris, statusPindai, tandaiTtdAda } from "./ttdRaporAlat.js";

const kali = (a, b) => [
  b[0] * a[0] + b[1] * a[2], b[0] * a[1] + b[1] * a[3],
  b[2] * a[0] + b[3] * a[2], b[2] * a[1] + b[3] * a[3],
  b[4] * a[0] + b[5] * a[2] + a[4], b[4] * a[1] + b[5] * a[3] + a[5],
];

/**
 * Kotak semua gambar yang dilukis di halaman (pt), dari daftar operator pdf.js: matriks
 * transformasi diikuti lewat simpan/pulihkan dan form XObject, lalu kotak satuan gambar dipetakan.
 */
async function kotakGambar(pdfjs, page) {
  const { OPS } = pdfjs;
  const ops = await page.getOperatorList();
  const tumpuk = [];
  let m = [1, 0, 0, 1, 0, 0];
  const hasil = [];
  ops.fnArray.forEach((fn, i) => {
    const arg = ops.argsArray[i];
    if (fn === OPS.save) tumpuk.push(m);
    else if (fn === OPS.restore) m = tumpuk.pop() ?? m;
    else if (fn === OPS.transform) m = kali(m, arg);
    else if (fn === OPS.paintFormXObjectBegin) {
      tumpuk.push(m);
      if (Array.isArray(arg?.[0]) && arg[0].length === 6) m = kali(m, arg[0]);
    } else if (fn === OPS.paintFormXObjectEnd) m = tumpuk.pop() ?? m;
    else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject || fn === OPS.paintImageMaskXObject) {
      const titik = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
      const xs = titik.map((t) => t[0]);
      const ys = titik.map((t) => t[1]);
      hasil.push({ x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) });
    }
  });
  return hasil;
}

/**
 * @param {typeof import('pdfjs-dist')} pdfjs
 * @param {Uint8Array} data byte PDF (disalin, karena pdf.js memindahkan buffer ke worker)
 * @returns {Promise<{ status: string, ukuran: { lebar: number, tinggi: number } | null, jumlahHalaman: number,
 *   halaman: Array<{ indeks: number, kotak: object, kolom: Array, catatan: string[] }> }>}
 */
export async function pindaiPdf(pdfjs, data) {
  const tugas = pdfjs.getDocument({ data: data.slice(), isEvalSupported: false, stopAtErrors: false, verbosity: 0 });
  let doc;
  try {
    doc = await tugas.promise;
  } catch (e) {
    await tugas.destroy();
    return { status: e?.name === "PasswordException" ? "terkunci" : "rusak", ukuran: null, jumlahHalaman: 0, halaman: [] };
  }
  try {
    const halaman = [];
    let adaTeks = false;
    let ukuran = null;
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i);
      const [x0, y0, x1, y1] = p.view;
      const kotak = { x0, y0, lebar: x1 - x0, tinggi: y1 - y0 };
      if (i === 1) ukuran = { lebar: kotak.lebar, tinggi: kotak.tinggi };
      const tc = await p.getTextContent();
      const potongan = [];
      for (const it of tc.items) {
        if (!it.str || !it.str.trim()) continue;
        adaTeks = true;
        const [a, b, c, d, e, f] = it.transform;
        // Teks miring atau diputar bukan judul kolom.
        if (Math.abs(b) > 0.01 || Math.abs(c) > 0.01 || a <= 0) continue;
        potongan.push({ teks: it.str, x: e, y: f, w: it.width, ukuran: Math.abs(d) || it.height });
      }
      // Halaman yang diputar: koordinat tempel akan ikut terputar, jadi tidak ditempel.
      const hasil = p.rotate ? { kolom: [], catatan: ["diputar"] } : cariKolomTtd(rangkaiBaris(potongan), kotak);
      if (hasil.kolom.length) hasil.kolom = tandaiTtdAda(hasil.kolom, await kotakGambar(pdfjs, p));
      halaman.push({ indeks: i - 1, kotak, ...hasil });
      p.cleanup();
    }
    return { status: statusPindai({ adaTeks, halaman }), ukuran, jumlahHalaman: doc.numPages, halaman };
  } finally {
    await tugas.destroy();
  }
}
