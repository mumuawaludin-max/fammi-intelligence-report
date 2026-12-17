// Uji Tempel TTD Rapor: aturan murni dengan koordinat sintetis, lalu alur utuh pada PDF rapor
// yang dibuat pembuat PDF modul NIR (fixture bernama fiktif): baca teks dengan pdf.js, cari
// kolom, tempel PNG dengan pdf-lib, lalu periksa letak gambar dan bahwa teks asli tidak berubah.

import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, StandardFonts, concatTransformationMatrix } from "pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  MAKS_BERKAS, areaSetelahNama, cariKolomTtd, hitungSudahAda, tandaiTtdAda, jenisJudul, lengkapiPerkiraan, letakTtd, namaPerSlot,
  periksaNip, rangkaiBaris, rencanaTempel, saringMasukan, slotTerpakai, susunNama,
} from "./ttdRaporAlat.js";
import { pindaiPdf } from "./bacaPdf.js";
import { buatPengukur, gabungkanPdf, tempelTtd } from "./tempelPdf.js";
import { bytesTtd as bytePng } from "../../../nir/pdf/index.js";
import { susunPdf } from "../../../nir/pdf/gambarPdf.js";
import { fontPaket, masukanFixture } from "../../../nir/pdf/__uji__/bantuPdf.js";

const A4 = { x0: 0, y0: 0, lebar: 595.28, tinggi: 841.89 };
const PNG_1x1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNQUPkPAAGfAU6pZ5YzAAAAAElFTkSuQmCC";
const UKURAN_TTD = { lebar: 275, tinggi: 100 };

// Tata letak kolom tanda tangan seperti PDF rapor NIR: judul di y 118, nama di y 49.6.
function barisTigaKolom({ namaKepsek = "Hj. Sri Contoh, M.Pd." } = {}) {
  return rangkaiBaris([
    { teks: "Orang Tua / Wali", x: 84.6, y: 118.1, w: 70.5, ukuran: 9.5 },
    { teks: " ", x: 155, y: 118.1, w: 121, ukuran: 9.5 },
    { teks: "Wali Kelas", x: 276, y: 118.1, w: 43.2, ukuran: 9.5 },
    { teks: "Ratna Fiktif, S.Pd.", x: 260.4, y: 49.6, w: 74.5, ukuran: 9 },
    { teks: "Kepala Sekolah", x: 443.1, y: 118.1, w: 64.8, ukuran: 9.5 },
    ...(namaKepsek ? [{ teks: namaKepsek, x: 431.8, y: 49.6, w: 87.3, ukuran: 9 }] : []),
    { teks: "Kelas 1 TKJ", x: 40, y: 700, w: 50, ukuran: 9 },
  ]);
}

const di = (kotak, area) => kotak.x >= area.x - 0.01 && kotak.x + kotak.w <= area.x + area.w + 0.01
  && kotak.y >= area.y - 0.01 && kotak.y + kotak.h <= area.y + area.h + 0.01;

test("jenisJudul mengenali judul kolom dengan variasi tulisan", () => {
  assert.equal(jenisJudul("Wali Kelas"), "walas");
  assert.equal(jenisJudul("WALI KELAS,"), "walas");
  assert.equal(jenisJudul("Wali Kelas 2"), "walas");
  assert.equal(jenisJudul("Kepala Sekolah"), "kepsek");
  assert.equal(jenisJudul("Kepala Madrasah"), "kepsek");
  assert.equal(jenisJudul("Orang Tua / Wali"), "ortu");
  assert.equal(jenisJudul("Orangtua/Wali"), "ortu");
  assert.equal(jenisJudul("Kelas 1 TKJ"), null);
  assert.equal(jenisJudul("Wali Kelas: Ratna"), null);
});

test("rangkaiBaris menggabung kata yang terpisah dan tidak menggabung kolom yang berjauhan", () => {
  const b = rangkaiBaris([
    { teks: "Kepala", x: 440, y: 118, w: 30, ukuran: 9.5 },
    { teks: "Sekolah", x: 472.5, y: 118, w: 35, ukuran: 9.5 },
    { teks: "Wali", x: 276, y: 118, w: 20, ukuran: 9.5 },
    { teks: "Kelas", x: 298.5, y: 118, w: 24, ukuran: 9.5 },
  ]);
  assert.deepEqual(b.map((x) => x.teks).sort(), ["Kepala Sekolah", "Wali Kelas"]);
});

test("model 1: kolom wali kelas dan kepala sekolah ditemukan, area di antara judul dan nama", () => {
  const { kolom, catatan } = cariKolomTtd(barisTigaKolom(), A4);
  assert.deepEqual(catatan, []);
  assert.deepEqual(kolom.map((k) => [k.peran, k.urutan, k.nama]), [
    ["walas", 0, "Ratna Fiktif, S.Pd."],
    ["kepsek", 0, "Hj. Sri Contoh, M.Pd."],
  ]);
  for (const k of kolom) {
    assert.ok(k.area.y > 49.6 + 6, "area di atas nama");
    assert.ok(k.area.y + k.area.h < 118.1, "area di bawah judul");
    const t = letakTtd(k, UKURAN_TTD);
    assert.ok(di(t, k.area), `${k.peran}: tanda tangan di dalam area`);
    assert.ok(Math.abs(t.w / t.h - 2.75) < 1e-9, "rasio dipertahankan");
  }
  // Kolom kepala sekolah tidak meluber ke kolom wali kelas.
  assert.ok(kolom[0].area.x + kolom[0].area.w <= kolom[1].area.x + 0.01);
});

test("model 2: dua kolom wali kelas diberi urutan dari kiri", () => {
  const baris = rangkaiBaris([
    { teks: "Orang Tua / Wali", x: 40, y: 118, w: 70, ukuran: 9.5 },
    { teks: "Wali Kelas", x: 185, y: 118, w: 43, ukuran: 9.5 },
    { teks: "Ratna Fiktif", x: 180, y: 50, w: 50, ukuran: 9 },
    { teks: "Wali Kelas", x: 320, y: 118, w: 43, ukuran: 9.5 },
    { teks: "Budi Contoh", x: 318, y: 50, w: 50, ukuran: 9 },
    { teks: "Kepala Sekolah", x: 460, y: 118, w: 65, ukuran: 9.5 },
    { teks: "Hj. Sri Contoh", x: 462, y: 50, w: 60, ukuran: 9 },
  ]);
  const { kolom } = cariKolomTtd(baris, A4);
  assert.deepEqual(kolom.map((k) => [k.peran, k.urutan, k.nama]), [
    ["walas", 0, "Ratna Fiktif"],
    ["walas", 1, "Budi Contoh"],
    ["kepsek", 0, "Hj. Sri Contoh"],
  ]);
  const berkas = { halaman: [{ indeks: 0, kolom }] };
  assert.deepEqual([...slotTerpakai([berkas])].sort(), ["kepsek", "walas", "walas2"]);
  // Tanpa gambar wali kelas 2, kolom kedua dibiarkan kosong.
  const r = rencanaTempel(berkas, { walas: UKURAN_TTD, kepsek: UKURAN_TTD });
  assert.deepEqual(r.map((x) => x.slot), ["walas", "kepsek"]);
  for (const x of r) assert.ok(di(x.kotak, kolom.find((k) => (x.slot === "kepsek" ? k.peran === "kepsek" : k.urutan === 0)).area));
});

test("model 2 empat kolom sempit: nama yang terbungkus dua baris dibaca utuh, area di atas baris pertama", () => {
  // Tata letak seperti rapor SD dengan dua wali kelas: empat kolom, nama bergelar panjang.
  const baris = rangkaiBaris([
    { teks: "Orang Tua / Wali", x: 66, y: 120, w: 70, ukuran: 9.5 },
    { teks: "Wali Kelas", x: 209, y: 120, w: 43, ukuran: 9.5 },
    { teks: "Ratna Fiktif,", x: 200, y: 68, w: 60, ukuran: 9 },
    { teks: "S.Pd., M.Pd.Gr", x: 199, y: 57, w: 62, ukuran: 9 },
    { teks: "Wali Kelas", x: 344, y: 120, w: 43, ukuran: 9.5 },
    { teks: "Budi Contoh, S. Pd.,", x: 324, y: 68, w: 84, ukuran: 9 },
    { teks: "Gr", x: 361, y: 57, w: 10, ukuran: 9 },
    { teks: "Kepala Sekolah", x: 470, y: 120, w: 64, ukuran: 9.5 },
    { teks: "Hj. Sri Contoh, M. Pd.,", x: 457, y: 68, w: 92, ukuran: 9 },
    { teks: "Gr.", x: 497, y: 57, w: 12, ukuran: 9 },
  ]);
  const { kolom, catatan } = cariKolomTtd(baris, A4);
  assert.deepEqual(catatan, []);
  assert.deepEqual(kolom.map((k) => [k.peran, k.urutan, k.nama]), [
    ["walas", 0, "Ratna Fiktif, S.Pd., M.Pd.Gr"],
    ["walas", 1, "Budi Contoh, S. Pd., Gr"],
    ["kepsek", 0, "Hj. Sri Contoh, M. Pd., Gr."],
  ]);
  for (const k of kolom) assert.ok(k.area.y > 68, `${k.peran}${k.urutan}: area di atas baris nama pertama`);
  const berkas = [{ halaman: [{ indeks: 0, kolom }] }, { halaman: [{ indeks: 0, kolom: kolom.map((k) => (k.peran === "kepsek" ? { ...k, nama: "Nama Lain" } : k)) }] }];
  assert.deepEqual(namaPerSlot(berkas), {
    walas: ["Ratna Fiktif, S.Pd., M.Pd.Gr"],
    walas2: ["Budi Contoh, S. Pd., Gr"],
    kepsek: ["Hj. Sri Contoh, M. Pd., Gr.", "Nama Lain"],
  });
});

// Pengukur sintetis: tiap huruf selebar setengah ukuran.
const ukurSintetis = (teks, ukuran) => teks.length * ukuran * 0.5;

test("baris NIP di bawah nama dicatat terpisah, bukan bagian nama", () => {
  const baris = rangkaiBaris([
    { teks: "Wali Kelas", x: 276, y: 118.1, w: 43.2, ukuran: 9.5 },
    { teks: "Ratna Fiktif, S.Pd.", x: 260.4, y: 60, w: 74.5, ukuran: 9 },
    { teks: "NIP. 1987 0101", x: 268, y: 49.6, w: 60, ukuran: 9 },
    { teks: "Kepala Sekolah", x: 443.1, y: 118.1, w: 64.8, ukuran: 9.5 },
    { teks: "Hj. Sri Contoh, M.Pd.", x: 431.8, y: 49.6, w: 87.3, ukuran: 9 },
  ]);
  const { kolom } = cariKolomTtd(baris, A4);
  assert.deepEqual(kolom.map((k) => [k.nama, k.nip, k.namaBaris.length]), [
    ["Ratna Fiktif, S.Pd.", "1987 0101", 2],
    ["Hj. Sri Contoh, M.Pd.", null, 1],
  ]);
});

test("susunNama: ganti nama tanpa NIP, tanpa garis bawah, menutup nama lama", () => {
  const { kolom } = cariKolomTtd(barisTigaKolom(), A4);
  const kepsek = kolom[1];
  const s = susunNama(kepsek, { nama: "Dr. Baru Fiktif", nip: "" }, ukurSintetis);
  assert.equal(s.baris.length, 1);
  assert.deepEqual(s.baris.map((b) => [b.teks, b.garisBawah]), [["Dr. Baru Fiktif", false]]);
  assert.equal(s.baris[0].y, 49.6, "garis dasar sama dengan nama lama");
  assert.ok(Math.abs(s.baris[0].x + s.baris[0].w / 2 - (431.8 + 87.3 / 2)) < 1e-9, "di tengah nama lama");
  assert.ok(s.tutup.x <= 431.8 && s.tutup.x + s.tutup.w >= 431.8 + 87.3, "kotak putih menutup nama lama");
  assert.ok(s.tutup.y < 49.6 && s.tutup.y + s.tutup.h > 49.6 + 9 * 0.7);
});

test("susunNama: dengan NIP, nama digaris bawahi dan NIP di baris terbawah, blok tumbuh ke atas", () => {
  const { kolom } = cariKolomTtd(barisTigaKolom(), A4);
  const kepsek = kolom[1];
  const s = susunNama(kepsek, { nama: "", nip: " 0986  0074 " }, ukurSintetis);
  assert.deepEqual(s.baris.map((b) => [b.teks, b.garisBawah]), [
    ["Hj. Sri Contoh, M.Pd.", true],
    ["NIP. 0986 0074", false],
  ], "nama kosong berarti nama dari PDF tetap dipakai");
  assert.equal(s.baris[1].y, 49.6, "NIP di garis dasar nama lama");
  assert.ok(Math.abs(s.baris[0].y - (49.6 + 9 * 1.15)) < 1e-9, "nama satu baris di atasnya");
  // Area tanda tangan naik mengikuti blok nama.
  const area = areaSetelahNama(kepsek, s);
  assert.ok(area.y > s.atas && area.y + area.h === kepsek.area.y + kepsek.area.h);
  const rencana = rencanaTempel({ halaman: [{ indeks: 0, kolom }] }, { kepsek: UKURAN_TTD }, {}, { isian: { kepsek: { nama: "", nip: "0986" } }, ukur: ukurSintetis });
  assert.deepEqual(rencana.map((r) => [r.slot, r.nama ? "nama" : "gambar"]), [["kepsek", "nama"], ["kepsek", "gambar"]]);
  assert.ok(rencana[1].kotak.y > rencana[0].nama.atas, "tanda tangan di atas blok nama");
});

test("susunNama: kolom yang sudah bertanda tangan tumbuh ke bawah, tidak menimpa tanda tangan", () => {
  const { kolom } = cariKolomTtd(barisTigaKolom(), A4);
  const walas = { ...kolom[0], sudahAda: true };
  const s = susunNama(walas, { nama: "", nip: "1987" }, ukurSintetis);
  assert.equal(s.baris[0].y, 49.6, "nama tetap di garis dasar lama");
  assert.ok(Math.abs(s.baris[1].y - (49.6 - 9 * 1.15)) < 1e-9, "NIP di bawahnya");
  assert.ok(s.atas <= walas.area.y, "tidak masuk ke ruang tanda tangan");
});

test("susunNama: tanpa perubahan, NIP tidak sah, atau letak perkiraan tidak menulis apa pun", () => {
  const { kolom } = cariKolomTtd(barisTigaKolom(), A4);
  assert.equal(susunNama(kolom[1], { nama: "Hj. Sri Contoh, M.Pd.", nip: "" }, ukurSintetis), null);
  assert.equal(susunNama(kolom[1], { nama: "", nip: "12a" }, ukurSintetis), null);
  assert.equal(susunNama({ ...kolom[1], perkiraan: true }, { nama: "Baru", nip: "" }, ukurSintetis), null);
  assert.equal(susunNama(kolom[1], null, ukurSintetis), null);
  assert.equal(periksaNip("1987 0101"), null);
  assert.equal(periksaNip(""), null);
  assert.equal(periksaNip("NIP 12"), "NIP hanya berisi angka.");
  // Nama panjang dipecah sesuai lebar kolom.
  const panjang = susunNama(kolom[1], { nama: "Prof. Dr. Hj. Nama Yang Sangat Panjang Sekali, S.Pd., M.Pd.", nip: "1" }, ukurSintetis);
  assert.ok(panjang.baris.length >= 3);
  for (const b of panjang.baris) assert.ok(b.w <= kolom[1].area.w - 12 + 1e-9 || !b.teks.includes(" "));
});

test("nama kepala sekolah kosong: area bawaan di bawah judul dan dicatat", () => {
  const { kolom, catatan } = cariKolomTtd(barisTigaKolom({ namaKepsek: null }), A4);
  assert.deepEqual(catatan, ["nama_kosong_kepsek"]);
  const k = kolom.find((x) => x.peran === "kepsek");
  assert.ok(k.area.h > 40 && k.area.y + k.area.h < 118.1);
});

test("halaman tanpa judul kolom tidak menghasilkan kolom", () => {
  const { kolom } = cariKolomTtd(rangkaiBaris([{ teks: "Pencapaian Karakter", x: 40, y: 600, w: 100, ukuran: 10 }]), A4);
  assert.deepEqual(kolom, []);
});

test("letakTtd: skala dan geser dari admin, tinggi dibatasi di ruang yang lapang", () => {
  const k = { area: { x: 100, y: 100, w: 170, h: 300 }, pusatX: 185 };
  const t = letakTtd(k, UKURAN_TTD);
  assert.ok(t.h <= 60 + 1e-9);
  const besar = letakTtd(k, UKURAN_TTD, { skala: 1.5 });
  assert.ok(besar.w > t.w);
  const geser = letakTtd(k, UKURAN_TTD, { geserX: 10, geserY: -5 });
  assert.equal(geser.x, t.x + 10);
  assert.equal(geser.y, t.y - 5);
  assert.ok(Math.abs(t.x + t.w / 2 - 185) < 1e-9, "di tengah judul");
});

test("tandaiTtdAda: kolom yang sudah berisi gambar dilewati saat menempel", () => {
  const { kolom } = cariKolomTtd(barisTigaKolom(), A4);
  const walas = kolom[0].area;
  // Gambar tanda tangan lama di kolom wali kelas, logo kecil di pojok atas tidak dihitung.
  const ditandai = tandaiTtdAda(kolom, [{ x: walas.x + 40, y: walas.y + 4, w: 90, h: 30 }, { x: 40, y: 780, w: 40, h: 40 }]);
  assert.deepEqual(ditandai.map((k) => k.sudahAda), [true, false]);
  const berkas = { halaman: [{ indeks: 0, kolom: ditandai }] };
  assert.deepEqual(rencanaTempel(berkas, { walas: UKURAN_TTD, kepsek: UKURAN_TTD }).map((r) => r.slot), ["kepsek"]);
  assert.deepEqual(hitungSudahAda([berkas]), { walas: 1 });
  // Gambar yang hanya menyerempet tepi kolom bukan tanda tangan di kolom itu.
  assert.equal(tandaiTtdAda(kolom, [{ x: walas.x - 60, y: walas.y, w: 62, h: 20 }])[0].sudahAda, false);
});

test("lengkapiPerkiraan meminjam letak dari berkas berukuran halaman sama", () => {
  const { kolom } = cariKolomTtd(barisTigaKolom(), A4);
  const ukuran = { lebar: 595.28, tinggi: 841.89 };
  const hasil = lengkapiPerkiraan([
    { status: "siap", ukuran, halaman: [{ indeks: 0, kolom, catatan: [] }] },
    { status: "tanpa_kolom", ukuran, halaman: [{ indeks: 0, kolom: [], catatan: [] }] },
    { status: "tanpa_kolom", ukuran: { lebar: 612, tinggi: 792 }, halaman: [{ indeks: 0, kolom: [], catatan: [] }] },
  ]);
  assert.equal(hasil[1].status, "perkiraan");
  assert.deepEqual(hasil[1].halaman[0].kolom.map((k) => k.peran).sort(), ["kepsek", "walas"]);
  assert.equal(hasil[2].status, "tanpa_kolom", "ukuran lain tidak dipinjami");
});

test("saringMasukan: hanya PDF, tanpa kembar, paling banyak 40", () => {
  const f = (name, type = "application/pdf") => ({ name, type });
  const { diterima, ditolak } = saringMasukan([f("a.pdf"), f("a.pdf"), f("b.png", "image/png"), f("c.PDF", "")], ["x.pdf"]);
  assert.deepEqual(diterima.map((x) => x.name), ["a.pdf", "c.PDF"]);
  assert.deepEqual(ditolak.map((x) => x.alasan), ["kembar", "bukan_pdf"]);
  const banyak = Array.from({ length: 45 }, (_, i) => f(`${i}.pdf`));
  assert.equal(saringMasukan(banyak).diterima.length, MAKS_BERKAS);
});

// ---------- Alur utuh pada PDF sungguhan ----------

const font = fontPaket();
const lewati = font ? false : "paket @fontsource/google-sans-flex belum terpasang";

/** Telusuri operator halaman: CTM tiap gambar yang dilukis = kotak gambar di halaman. */
async function kotakGambar(pdf) {
  const tugas = pdfjs.getDocument({ data: pdf.slice(), isEvalSupported: false, verbosity: 0 });
  const doc = await tugas.promise;
  const p = await doc.getPage(1);
  const ops = await p.getOperatorList();
  const tumpuk = [];
  let m = [1, 0, 0, 1, 0, 0];
  const kali = (a, b) => [
    b[0] * a[0] + b[1] * a[2], b[0] * a[1] + b[1] * a[3],
    b[2] * a[0] + b[3] * a[2], b[2] * a[1] + b[3] * a[3],
    b[4] * a[0] + b[5] * a[2] + a[4], b[4] * a[1] + b[5] * a[3] + a[5],
  ];
  const kotak = [];
  ops.fnArray.forEach((fn, i) => {
    if (fn === pdfjs.OPS.save) tumpuk.push(m);
    else if (fn === pdfjs.OPS.restore) m = tumpuk.pop() ?? [1, 0, 0, 1, 0, 0];
    else if (fn === pdfjs.OPS.transform) m = kali(m, ops.argsArray[i]);
    else if (fn === pdfjs.OPS.paintImageXObject) kotak.push({ x: m[4], y: m[5], w: m[0], h: m[3] });
  });
  const teks = (await p.getTextContent()).items.map((x) => x.str).filter((s) => s.trim());
  await tugas.destroy();
  return { kotak, teks };
}

async function pdfNir(waliKelas) {
  const m = masukanFixture("telkom-sintetis");
  const { pdf } = await susunPdf({ ...m, kelas: { ...m.kelas, wali_kelas_nama: waliKelas } }, { font });
  return pdf;
}

test("PDF rapor NIR model 1: tanda tangan menempel di kolom, teks asli tetap", { skip: lewati }, async () => {
  const asli = await pdfNir("Ratna Fiktif, S.Pd.");
  const pindai = await pindaiPdf(pdfjs, asli);
  assert.equal(pindai.status, "siap");
  const kolom = pindai.halaman[0].kolom;
  assert.deepEqual(kolom.map((k) => k.peran), ["walas", "kepsek"]);

  const png = bytePng(PNG_1x1);
  const rencana = rencanaTempel(pindai, { walas: { lebar: 1, tinggi: 1 }, kepsek: { lebar: 1, tinggi: 1 } });
  const hasil = await tempelTtd(asli, rencana, { walas: png, kepsek: png });

  const sebelum = await kotakGambar(asli);
  const sesudah = await kotakGambar(hasil);
  assert.deepEqual(sesudah.teks, sebelum.teks, "teks rapor tidak berubah");
  const baru = sesudah.kotak.slice(sebelum.kotak.length);
  assert.equal(baru.length, 2, "dua gambar tanda tangan ditambahkan");
  baru.forEach((k, i) => {
    const r = rencana[i].kotak;
    for (const sisi of ["x", "y", "w", "h"]) assert.ok(Math.abs(k[sisi] - r[sisi]) < 0.01, `${rencana[i].slot}.${sisi}`);
    assert.ok(di(k, kolom[i].area));
  });
  const dokHasil = await PDFDocument.load(hasil);
  assert.equal(dokHasil.getPageCount(), 1);
});

test("PDF rapor NIR: ganti nama kepala sekolah dan tambah NIP tertulis di kolomnya", { skip: lewati }, async () => {
  const asli = await pdfNir("Ratna Fiktif, S.Pd.");
  const pindai = await pindaiPdf(pdfjs, asli);
  const kepsek = pindai.halaman[0].kolom.find((k) => k.peran === "kepsek");
  const ukur = await buatPengukur(font[600]);
  const isian = { kepsek: { nama: "Dr. Baru Fiktif, M.Pd.", nip: "09860074" } };
  const rencana = rencanaTempel(pindai, {}, {}, { isian, ukur });
  assert.deepEqual(rencana.map((r) => r.slot), ["kepsek"]);
  await assert.rejects(() => tempelTtd(asli, rencana, {}), /ttd:font_nama/, "tanpa font, tidak diam-diam melewatkan nama");
  const hasil = await tempelTtd(asli, rencana, {}, { font: font[600] });

  // Tulisan baru terbaca di kolom kepala sekolah, NIP di bawah nama, dengan garis dasar dari rencana.
  const tugas = pdfjs.getDocument({ data: hasil.slice(), isEvalSupported: false, verbosity: 0 });
  const doc = await tugas.promise;
  const isi = (await (await doc.getPage(1)).getTextContent()).items.filter((x) => x.str.trim());
  await tugas.destroy();
  const cari = (teks) => isi.find((x) => x.str === teks);
  const nama = cari("Dr. Baru Fiktif, M.Pd.");
  const nip = cari("NIP. 09860074");
  assert.ok(nama && nip, "nama dan NIP baru tertulis");
  assert.ok(nama.transform[5] > nip.transform[5], "NIP di bawah nama");
  const [rNama, rNip] = rencana[0].nama.baris;
  assert.ok(Math.abs(nama.transform[5] - rNama.y) < 0.01 && Math.abs(nip.transform[5] - rNip.y) < 0.01);
  for (const x of [nama, nip]) {
    assert.ok(x.transform[4] >= kepsek.area.x && x.transform[4] + x.width <= kepsek.area.x + kepsek.area.w, `${x.str} di dalam kolom`);
  }
  assert.ok(Math.abs(nama.width - rNama.w) < 0.05, "lebar tulisan sama dengan yang diukur pratinjau");
});

test("PDF rapor NIR yang sudah memuat TTD wali kelas: hanya kolom kepala sekolah ditempel", { skip: lewati }, async () => {
  const m = masukanFixture("telkom-sintetis");
  const png = bytePng(PNG_1x1);
  const { pdf } = await susunPdf({ ...m, ttd: png }, { font });
  const pindai = await pindaiPdf(pdfjs, pdf);
  assert.deepEqual(pindai.halaman[0].kolom.map((k) => [k.peran, k.sudahAda]), [["walas", true], ["kepsek", false]]);
  const ukuran = { lebar: 1, tinggi: 1 };
  assert.deepEqual(rencanaTempel(pindai, { walas: ukuran, kepsek: ukuran }).map((r) => r.slot), ["kepsek"]);
});

test("PDF rapor NIR model 2: dua wali kelas, gambar masing-masing di kolomnya", { skip: lewati }, async () => {
  const asli = await pdfNir("Ratna Fiktif, S.Pd.; Budi Contoh, S.Pd.");
  const pindai = await pindaiPdf(pdfjs, asli);
  assert.deepEqual(pindai.halaman[0].kolom.map((k) => [k.peran, k.urutan]), [["walas", 0], ["walas", 1], ["kepsek", 0]]);
  const ukuran = { lebar: 1, tinggi: 1 };
  const rencana = rencanaTempel(pindai, { walas: ukuran, walas2: ukuran, kepsek: ukuran });
  assert.deepEqual(rencana.map((r) => r.slot), ["walas", "walas2", "kepsek"]);
  const png = bytePng(PNG_1x1);
  const hasil = await tempelTtd(asli, rencana, { walas: png, walas2: png, kepsek: png });
  const { kotak } = await kotakGambar(hasil);
  const xs = kotak.slice(-3).map((k) => k.x);
  assert.ok(xs[0] < xs[1] && xs[1] < xs[2], "urutan kiri ke kanan");
});

test("PDF yang meninggalkan transformasi terbuka: gambar tetap di letak yang benar", async () => {
  // Pembuat PDF yang tidak rapi: isi halaman diakhiri cm tanpa q/Q yang menutupnya.
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const f = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText("Wali Kelas", { x: 276, y: 118, size: 9.5, font: f });
  page.drawText("Ratna Fiktif", { x: 270, y: 50, size: 9, font: f });
  page.drawText("Kepala Sekolah", { x: 443, y: 118, size: 9.5, font: f });
  page.drawText("Sri Contoh", { x: 450, y: 50, size: 9, font: f });
  page.pushOperators(concatTransformationMatrix(0.5, 0, 0, 0.5, 100, 100));
  const asli = await doc.save();

  const pindai = await pindaiPdf(pdfjs, asli);
  assert.equal(pindai.status, "siap");
  const rencana = rencanaTempel(pindai, { walas: { lebar: 2.75, tinggi: 1 }, kepsek: { lebar: 2.75, tinggi: 1 } });
  const png = bytePng(PNG_1x1);
  const { kotak } = await kotakGambar(await tempelTtd(asli, rencana, { walas: png, kepsek: png }));
  kotak.forEach((k, i) => {
    for (const sisi of ["x", "y", "w", "h"]) assert.ok(Math.abs(k[sisi] - rencana[i].kotak[sisi]) < 0.01, `${rencana[i].slot}.${sisi}`);
  });
});

test("PDF tanpa teks berstatus tanpa_teks; byte rusak berstatus rusak", async () => {
  const doc = await PDFDocument.create();
  doc.addPage([595.28, 841.89]);
  assert.equal((await pindaiPdf(pdfjs, await doc.save())).status, "tanpa_teks");
  assert.equal((await pindaiPdf(pdfjs, new TextEncoder().encode("bukan pdf"))).status, "rusak");
});

test("gabungkanPdf menyusun semua halaman berurutan", { skip: lewati }, async () => {
  const a = await pdfNir("Ratna Fiktif, S.Pd.");
  const gabung = await gabungkanPdf([a, a, a]);
  assert.equal((await PDFDocument.load(gabung)).getPageCount(), 3);
});
