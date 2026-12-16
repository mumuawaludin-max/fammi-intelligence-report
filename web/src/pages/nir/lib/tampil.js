// Fungsi tampil yang dipakai rapor web, dashboard, dan PDF (arsitektur.md 9.1, analisis.md 5.3).
// Tidak menghitung angka baru: hanya memformat angka dan teks yang sudah ada di dataset.

import { bulat } from "./angka.js";
import { BATAS_PESAN_WA, PLACEHOLDER_WA, PLACEHOLDER_WA_SELALU } from "./kontrak.js";
import { olahTeks } from "./teks.js";

/**
 * Format persen dengan pemisah desimal template: formatPersen(64.88, aturan, 2) -> "64,88%".
 * Tanpa `desimal`, bilangan bulat memakai desimal_persen dan lainnya desimal_rata_kelas.
 * @param {number|null} n persen (0..100)
 * @param {{desimal_persen?: number, desimal_rata_kelas?: number, pemisah_desimal?: string, desimal?: number}} [aturan]
 * @param {number} [desimal]
 */
export function formatPersen(n, aturan = {}, desimal) {
  if (n == null || typeof n !== "number" || !Number.isFinite(n)) return "";
  const d = desimal ?? aturan.desimal ?? (Number.isInteger(n) ? aturan.desimal_persen ?? 0 : aturan.desimal_rata_kelas ?? 2);
  const pemisah = aturan.pemisah_desimal ?? ",";
  const teks = bulat(n, d).toFixed(d);
  return `${pemisah === "." ? teks : teks.replace(".", pemisah)}%`;
}

/**
 * Isi placeholder `{kunci}` pada label. Placeholder tanpa nilai dibiarkan apa adanya.
 * Pengganti memakai fungsi supaya `$` di nilai tidak ditafsirkan.
 */
export function isiLabel(label, nilai = {}) {
  return String(label ?? "").replace(/\{([a-z_]+)\}/g, (asli, kunci) =>
    Object.prototype.hasOwnProperty.call(nilai, kunci) && nilai[kunci] != null ? String(nilai[kunci]) : asli);
}

/**
 * Kalimat Berita Baik untuk satu siswa (R9, A2).
 * @param {object} siswa butir dataset atau data publik
 * @param {object} tt templateTampil (atau template utuh; keduanya punya instrumen dan tampilan)
 */
export function kalimatBeritaBaik(siswa, tt) {
  const tampilan = tt.tampilan ?? {};
  const sapaan = tampilan.sapaan ?? "";
  const belum = tampilan.berita_baik_belum_dinilai ?? tampilan.berita_baik_tidak_ada ?? "";
  const tidakAda = tampilan.berita_baik_tidak_ada ?? belum;
  const top = siswa.top_karakter ?? [];
  const karTeratas = (siswa.karakter ?? []).find((k) => k.kode === top[0]);
  if (!top.length || !karTeratas || karTeratas.jumlah_dinilai === 0) return isiLabel(belum, { sapaan });
  if (!siswa.berita_baik) return isiLabel(tidakAda, { sapaan });
  let teks = "";
  for (const k of tt.instrumen?.karakter ?? []) {
    const ind = (k.indikator ?? []).find((i) => i.kode === siswa.berita_baik);
    if (ind) teks = ind.teks;
  }
  const indikator = olahTeks(teks, tampilan.berita_baik_olah_teks ?? []);
  return isiLabel(tampilan.berita_baik_kalimat ?? "{indikator}", { sapaan, indikator });
}

/**
 * Susun pesan WhatsApp wali kelas (C9, K27).
 * @param {string} isiTemplate pesan dari template sekolah
 * @param {{nama: string, tautan: string}} isian
 * @param {string[]} [wajib] placeholder_wa_wajib template; [LINK_LAPORAN] selalu wajib
 */
export function pesanWhatsApp(isiTemplate, { nama, tautan }, wajib = PLACEHOLDER_WA) {
  const isi = String(isiTemplate ?? "");
  const harus = new Set([...(wajib ?? []), PLACEHOLDER_WA_SELALU]);
  const hilang = PLACEHOLDER_WA.filter((p) => harus.has(p) && !isi.includes(p));
  if (hilang.length) return { ok: false, kode: "placeholder_hilang", hilang };
  const pengganti = { "[NAMA_SISWA]": String(nama ?? ""), "[LINK_LAPORAN]": String(tautan ?? "") };
  // Satu kali lintas: nama yang kebetulan berisi "[LINK_LAPORAN]" tidak ikut diganti.
  const teks = isi.replace(/\[NAMA_SISWA\]|\[LINK_LAPORAN\]/g, (p) => pengganti[p]);
  if (teks.length > BATAS_PESAN_WA) return { ok: false, kode: "terlalu_panjang" };
  return { ok: true, teks, url: `https://wa.me/?text=${encodeURIComponent(teks)}` };
}

/**
 * Nama berkas PDF aman (C10, K28): buang akhiran .pdf, simpan huruf A-Z a-z, angka, spasi,
 * titik, garis bawah, tanda hubung; buang spasi dan titik di awal serta spasi di akhir, lalu
 * tambahkan .pdf. Hasil kosong memakai cadangan.
 */
export function namaBerkasAman(teks, cadangan = "Laporan.pdf") {
  let t = String(teks ?? "");
  if (/\.pdf$/i.test(t)) t = t.slice(0, -4);
  t = t.replace(/[^A-Za-z0-9 ._-]/g, "").replace(/^[ .]+/, "").replace(/ +$/, "");
  if (!t) {
    const c = String(cadangan ?? "Laporan.pdf");
    return /\.pdf$/i.test(c) ? c : `${c}.pdf`;
  }
  return `${t}.pdf`;
}

/** Nama berkas PDF dari pola template (`{nama}` diganti nama tampil), lewat namaBerkasAman. */
export function namaBerkasDariPola(pola, nama, cadangan) {
  return namaBerkasAman(isiLabel(pola ?? "{nama}.pdf", { nama }), cadangan);
}

/**
 * Nama entri ZIP unik: kembar diberi akhiran " (2)", " (3)" sebelum .pdf. Perbandingan tanpa
 * membedakan huruf besar kecil, karena sistem berkas Windows dan macOS tidak membedakannya.
 */
export function namaEntriUnik(daftar) {
  const terpakai = new Set();
  return daftar.map((nama) => {
    const titik = nama.toLowerCase().endsWith(".pdf") ? nama.length - 4 : nama.length;
    const dasar = nama.slice(0, titik);
    const ekstensi = nama.slice(titik);
    let calon = nama;
    let n = 2;
    while (terpakai.has(calon.toLowerCase())) calon = `${dasar} (${n++})${ekstensi}`;
    terpakai.add(calon.toLowerCase());
    return calon;
  });
}
