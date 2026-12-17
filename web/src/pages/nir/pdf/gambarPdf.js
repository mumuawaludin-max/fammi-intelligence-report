// Penggambar PDF: menyalin daftar gambar dari tataLetak.js ke pdf-lib (MIT) dengan font Google Sans Flex
// WOFF lewat @pdf-lib/fontkit (MIT) dan subset glif. Keluaran vektor satu halaman A4.
//
// Berkas ini dimuat lazy (lewat pdf/index.js) supaya pdf-lib dan fontkit tidak masuk bundle awal.
// Tidak ada HTML di jalur ini: teks data digambar sebagai glif apa adanya.
// Font diterima sebagai byte dari pemanggil (fontPdf.js di browser, berkas paket di uji Node).

import {
  PDFDocument,
  PDFOperator,
  PDFOperatorNames,
  appendBezierCurve,
  closePath,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  scale,
  setDashPattern,
  setFillingColor,
  setLineWidth,
  setStrokingColor,
  translate,
} from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { KOTAK_IKON, LISENSI_IKON, dataIkon } from "../bersama/ikonMaterial.js";
import { heksNir } from "../bersama/warna.js";
import { uraiJalur } from "./jalurSvg.js";
import { jalurQr, matriksQr } from "./qr.js";
import { HALAMAN, MM_PER_PT, isiPdf, susunHalaman } from "./tataLetak.js";

const PT = 1 / MM_PER_PT; // pt per mm
const TINGGI_PT = HALAMAN.tinggi * PT;
const BERAT = [400, 500, 600];

function warna(hex) {
  const h = String(hex).replace("#", "");
  return rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
}

/** Path persegi bersudut bulat (koordinat mm, y ke bawah) memakai kurva Bezier. */
function jalurKotak(x, y, w, h, r) {
  if (!r) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
  const k = 0.5523 * r;
  return [
    `M${x + r} ${y}`, `H${x + w - r}`, `C${x + w - r + k} ${y} ${x + w} ${y + r - k} ${x + w} ${y + r}`,
    `V${y + h - r}`, `C${x + w} ${y + h - r + k} ${x + w - r + k} ${y + h} ${x + w - r} ${y + h}`,
    `H${x + r}`, `C${x + r - k} ${y + h} ${x} ${y + h - r + k} ${x} ${y + h - r}`,
    `V${y + r}`, `C${x} ${y + r - k} ${x + r - k} ${y} ${x + r} ${y}`, "Z",
  ].join("");
}

/** Segmen path SVG ke operator PDF. */
function opPath(d) {
  return uraiJalur(d).map((g) => {
    if (g[0] === "M") return moveTo(g[1], g[2]);
    if (g[0] === "L") return lineTo(g[1], g[2]);
    if (g[0] === "C") return appendBezierCurve(g[1], g[2], g[3], g[4], g[5], g[6]);
    return closePath();
  });
}

/** Operator untuk mengisi atau menggaris path SVG dalam mm (y ke bawah) di halaman. */
function opJalur(d, { isi = null, garis = null, tebal = 0, putus = null, aturanIsi = null, x = 0, y = 0, skala = 1 } = {}) {
  const op = [
    pushGraphicsState(),
    translate(x * PT, TINGGI_PT - y * PT),
    scale(skala * PT, -skala * PT),
  ];
  if (isi) op.push(setFillingColor(warna(isi)));
  if (garis) op.push(setStrokingColor(warna(garis)), setLineWidth(tebal / skala), setDashPattern(putus ? putus.map((p) => p / skala) : [], 0));
  op.push(...opPath(d));
  const evenodd = aturanIsi === "evenodd";
  if (isi && garis) op.push(PDFOperator.of(evenodd ? PDFOperatorNames.FillEvenOddAndStroke : PDFOperatorNames.FillNonZeroAndStroke));
  else if (isi) op.push(PDFOperator.of(evenodd ? PDFOperatorNames.FillEvenOdd : PDFOperatorNames.FillNonZero));
  else if (garis) op.push(PDFOperator.of(PDFOperatorNames.StrokePath));
  else op.push(PDFOperator.of(PDFOperatorNames.EndPath));
  op.push(popGraphicsState());
  return op;
}

function jenisGambar(b) {
  if (!b || b.length < 4) return null;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  return null;
}

/**
 * Susun PDF satu siswa.
 * @param {{ template: object, periode: object, kelas: object, siswa: { nama: string, data: object },
 *   tindakLanjut?: Record<string, string[]>, tautan?: string|null, logo?: Uint8Array|null,
 *   ttd?: Uint8Array|null }} masukan
 *   ttd: PNG tanda tangan wali kelas (nir_ttd_walas), dipasang di kolom wali kelas pertama.
 *   tindakLanjut diterima demi kontrak 9.5 tetapi tidak digambar: tindak lanjut hanya ada di web.
 * @param {{ font: Record<400|500|600, Uint8Array>, logoContoh?: boolean }} sumber
 *   logoContoh: gambar kotak pengganti selebar logo maksimum (uji ekstrem tanpa logo sekolah).
 * @returns {Promise<{ pdf: Uint8Array, luber: string[] }>}
 */
export async function susunPdf(masukan, { font, logoContoh = false }) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const huruf = {};
  for (const b of BERAT) huruf[b] = await doc.embedFont(font[b], { subset: true });
  const hurufUntuk = (berat) => huruf[BERAT.reduce((a, c) => (Math.abs(c - berat) < Math.abs(a - berat) ? c : a))];

  const cache = new Map();
  const ukur = (t, berat, ukuran) => {
    const kunci = `${berat}|${ukuran}|${t}`;
    let w = cache.get(kunci);
    if (w === undefined) {
      w = hurufUntuk(berat).widthOfTextAtSize(t, ukuran) * MM_PER_PT;
      cache.set(kunci, w);
    }
    return w;
  };

  // Logo hanya PNG atau JPEG; gagal dibaca berarti PDF tanpa logo.
  let gambarLogo = null;
  const jenis = jenisGambar(masukan.logo);
  if (jenis) {
    try {
      gambarLogo = jenis === "png" ? await doc.embedPng(masukan.logo) : await doc.embedJpg(masukan.logo);
    } catch {
      gambarLogo = null;
    }
  }
  const ukuranLogo = gambarLogo ? { lebar: gambarLogo.width, tinggi: gambarLogo.height } : logoContoh ? { lebar: 5, tinggi: 1 } : null;

  // Tanda tangan hanya PNG (bentuk yang disimpan nir_ttd_walas); gagal dibaca berarti kolom kosong.
  let gambarTtd = null;
  if (jenisGambar(masukan.ttd) === "png") {
    try {
      gambarTtd = await doc.embedPng(masukan.ttd);
    } catch {
      gambarTtd = null;
    }
  }
  const ukuranTtd = gambarTtd ? { lebar: gambarTtd.width, tinggi: gambarTtd.height } : null;

  const tautan = masukan.tautan ?? null;
  const isi = isiPdf({ ...masukan, tautan });
  const matriks = tautan ? matriksQr(tautan) : null;
  const { gambar, luber } = susunHalaman(isi, ukur, { logo: ukuranLogo, matriksQr: matriks, ttd: ukuranTtd });

  const page = doc.addPage([HALAMAN.lebar * PT, TINGGI_PT]);
  for (const g of gambar) {
    if (g.jenis === "kotak") {
      const t = g.tebalGaris;
      const d = t ? jalurKotak(g.x + t / 2, g.y + t / 2, g.w - t, g.h - t, Math.max(0, g.r - t / 2)) : jalurKotak(g.x, g.y, g.w, g.h, g.r);
      page.pushOperators(...opJalur(d, { isi: g.isi, garis: g.garis, tebal: t, putus: g.putus }));
    } else if (g.jenis === "teks") {
      page.drawText(g.teks, { x: g.x * PT, y: TINGGI_PT - g.y * PT, size: g.ukuran, font: hurufUntuk(g.berat), color: warna(g.warna) });
    } else if (g.jenis === "ikon") {
      const ikon = dataIkon(g.nama);
      page.pushOperators(...opJalur(ikon.d, { isi: g.warna, aturanIsi: ikon.aturanIsi, x: g.x, y: g.y, skala: g.ukuran / KOTAK_IKON }));
    } else if (g.jenis === "qr") {
      const n = g.matriks.length;
      page.pushOperators(...opJalur(jalurQr(g.matriks), { isi: g.warna, x: g.x, y: g.y, skala: g.sisi / n }));
    } else if (g.jenis === "ttd") {
      if (gambarTtd) page.drawImage(gambarTtd, { x: g.x * PT, y: TINGGI_PT - (g.y + g.h) * PT, width: g.w * PT, height: g.h * PT });
    } else if (g.jenis === "logo") {
      if (gambarLogo) {
        page.drawImage(gambarLogo, { x: g.x * PT, y: TINGGI_PT - (g.y + g.h) * PT, width: g.w * PT, height: g.h * PT });
      } else {
        page.pushOperators(...opJalur(jalurKotak(g.x, g.y, g.w, g.h, 1.5), { isi: heksNir("abu-lembut") }));
      }
    }
  }

  const judul = [isi.judul, isi.nama].filter(Boolean).join(" ");
  doc.setTitle(judul || "Laporan");
  doc.setLanguage("id-ID");
  doc.setCreator("Fammi");
  doc.setProducer("Fammi");
  doc.setKeywords([LISENSI_IKON]);
  const pdf = await doc.save();
  return { pdf, luber };
}
