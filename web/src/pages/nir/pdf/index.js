// API PDF, QR, dan ZIP modul New Intelligence Report (arsitektur 9.5). Titik masuk tunggal untuk
// dashboard wali kelas dan CMS.
//
// Berkas ini ringan: pdf-lib, fontkit, font, qrcode-generator, dan fflate dimuat lewat dynamic
// import saat tombol ditekan (pola exceljs di modul sw), jadi tidak ikut bundle awal. PDF dibuat
// di browser dan langsung diunduh; tidak pernah dikirim ke server atau Storage.

import { logoAman, tautanRapor } from "../bersama/tautan.js";
import { namaBerkasCetak, namaBerkasPdf, namaBerkasZip, saringSiswaZip, tautanBerlaku } from "./berkas.js";

export { namaBerkasCetak, namaBerkasPdf, namaBerkasZip, saringSiswaZip, tautanBerlaku };

const BATAS_LOGO = 2 * 1024 * 1024;
const cacheLogo = new Map();

/**
 * Byte logo sekolah, hanya bila lolos saringan K26 (https dari bucket school-logos proyek).
 * Gagal diambil atau terlalu besar berarti null: PDF tetap dibuat tanpa logo.
 * @param {string|null|undefined} url
 * @returns {Promise<Uint8Array|null>}
 */
export async function muatLogo(url) {
  const aman = logoAman(url);
  if (!aman) return null;
  if (!cacheLogo.has(aman)) {
    cacheLogo.set(aman, (async () => {
      try {
        const res = await fetch(aman, { credentials: "omit", referrerPolicy: "no-referrer" });
        if (!res.ok) return null;
        const b = new Uint8Array(await res.arrayBuffer());
        return b.length > 0 && b.length <= BATAS_LOGO ? b : null;
      } catch {
        return null;
      }
    })());
  }
  return cacheLogo.get(aman);
}

/**
 * PDF satu siswa, A4 satu halaman, vektor (C6).
 * @param {{ template: object, periode: { label, tempat, tanggal, kepala_sekolah, identitas: { sekolah_nama, logo_url } },
 *   kelas: { label, wali_kelas_nama }, siswa: { nama, data }, tindakLanjut?: Record<string, string[]>,
 *   tautan: string|null, logo?: Uint8Array|null }} masukan
 * @param {{ logoContoh?: boolean }} [opsi]
 * @returns {Promise<{ pdf: Uint8Array, luber: string[] }>}
 */
export async function buatPdfSiswa(masukan, opsi = {}) {
  const [{ susunPdf }, { muatFontPdf }] = await Promise.all([import("./gambarPdf.js"), import("./fontPdf.js")]);
  const font = await muatFontPdf();
  return susunPdf(masukan, { font, logoContoh: !!opsi.logoContoh });
}

/** Matriks QR untuk tautan (dimuat lazy). Untuk QR di layar wali kelas. */
export async function muatMatriksQr(tautan) {
  const { matriksQr } = await import("./qr.js");
  return matriksQr(tautan);
}

/** Simpan Blob sebagai unduhan lewat elemen <a download> sementara (tanpa innerHTML). */
export function simpanBerkas(blob, nama) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const AWALAN_TTD = "data:image/png;base64,";

/**
 * Byte PNG tanda tangan dari data URL (nir_ttd_walas atau nir_kepsek). Bentuk lain berarti tanpa tanda
 * tangan (PDF tetap dibuat).
 * @param {string|null|undefined} dataUrl
 * @returns {Uint8Array|null}
 */
export function bytesTtd(dataUrl) {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith(AWALAN_TTD)) return null;
  try {
    const biner = atob(dataUrl.slice(AWALAN_TTD.length));
    const b = new Uint8Array(biner.length);
    for (let i = 0; i < biner.length; i++) b[i] = biner.charCodeAt(i);
    return b.length > 0 ? b : null;
  } catch {
    return null;
  }
}

function masukanSiswa(siswa, konteks, logo) {
  return {
    template: konteks.template,
    periode: konteks.periode,
    kelas: konteks.kelas,
    siswa: { nama: siswa.nama ?? siswa.data?.nama ?? "", data: siswa.data ?? {} },
    tindakLanjut: konteks.tindakLanjut ?? {},
    tautan: tautanRapor(siswa.token),
    logo,
    ttd: konteks.ttd ?? null,
    ttdKepsek: konteks.ttdKepsek ?? null,
  };
}

function namaPdf(siswa, konteks) {
  return namaBerkasPdf(konteks.template, {
    nama: siswa.nama ?? siswa.data?.nama ?? "",
    kelas_label: konteks.kelas?.label ?? "",
    periode_label: konteks.periode?.label ?? "",
  });
}

/**
 * Buat dan unduh PDF satu siswa.
 * @param {{ nama: string, data: object, token: string|null, aktif?: boolean|null, pdf_ditahan?: boolean }} siswa
 *   baris DashboardWalas.siswa (arsitektur 9.4)
 * @param {{ template: object, periode: object, kelas: { label, wali_kelas_nama }, tindakLanjut?: object,
 *   ttdWaliKelas?: string|null, ttdKepalaSekolah?: string|null }} konteks ttdWaliKelas: data URL PNG
 *   dari nir_ttd_walas, ttdKepalaSekolah: data URL PNG dari nir_ttd_kepsek()
 * @param {{ simpan?: (blob: Blob, nama: string) => void }} [opsi] simpan: pengganti unduhan (pratinjau, uji)
 * @returns {Promise<{ ok: true, nama: string, luber: string[] } | { ok: false, kode: 'pdf_ditahan'|'tanpa_tautan' }>}
 */
export async function unduhPdf(siswa, konteks, opsi = {}) {
  konteks = { ...konteks, ttd: bytesTtd(konteks.ttdWaliKelas), ttdKepsek: bytesTtd(konteks.ttdKepalaSekolah) };
  if (siswa?.pdf_ditahan) return { ok: false, kode: "pdf_ditahan" };
  if (!tautanBerlaku(siswa)) return { ok: false, kode: "tanpa_tautan" };
  const logo = await muatLogo(konteks.periode?.identitas?.logo_url);
  const { pdf, luber } = await buatPdfSiswa(masukanSiswa(siswa, konteks, logo));
  const nama = namaPdf(siswa, konteks);
  (opsi.simpan ?? simpanBerkas)(new Blob([pdf], { type: "application/pdf" }), nama);
  return { ok: true, nama, luber };
}

const jeda = () => new Promise((r) => setTimeout(r, 0));

/**
 * Download All: PDF dibuat satu per satu (bukan paralel) supaya ponsel tidak kehabisan memori,
 * lalu satu ZIP tanpa kompresi. Siswa `pdf_ditahan` dan siswa tanpa token sah dilewati.
 * @param {Array<{ nama, data, token, pdf_ditahan }>} daftarSiswa
 * @param {object} konteks sama dengan unduhPdf
 * @param {{ onKemajuan?: (k: { selesai: number, total: number, tahap: 'pdf'|'zip'|'selesai' }) => void,
 *   sinyal?: AbortSignal, simpan?: (blob: Blob, nama: string) => void }} [opsi]
 * @returns {Promise<{ ok: true, nama: string, jumlah: number, dilewati: Array<{ nama: string, alasan: string }> }
 *   | { ok: false, kode: 'kosong'|'dibatalkan', dilewati: Array<{ nama: string, alasan: string }> }>}
 */
export async function unduhZipKelas(daftarSiswa, konteks, opsi = {}) {
  const { onKemajuan, sinyal } = opsi;
  konteks = { ...konteks, ttd: bytesTtd(konteks.ttdWaliKelas), ttdKepsek: bytesTtd(konteks.ttdKepalaSekolah) };
  const { masuk, dilewati: lewat } = saringSiswaZip(daftarSiswa);
  const dilewati = lewat.map((d) => ({ nama: d.siswa?.nama ?? "", alasan: d.alasan }));
  if (!masuk.length) return { ok: false, kode: "kosong", dilewati };
  const total = masuk.length;
  onKemajuan?.({ selesai: 0, total, tahap: "pdf" });
  const logo = await muatLogo(konteks.periode?.identitas?.logo_url);
  const entri = [];
  for (const s of masuk) {
    if (sinyal?.aborted) return { ok: false, kode: "dibatalkan", dilewati };
    const { pdf } = await buatPdfSiswa(masukanSiswa(s, konteks, logo));
    entri.push({ nama: namaPdf(s, konteks), isi: pdf });
    onKemajuan?.({ selesai: entri.length, total, tahap: "pdf" });
    await jeda();
  }
  if (sinyal?.aborted) return { ok: false, kode: "dibatalkan", dilewati };
  onKemajuan?.({ selesai: total, total, tahap: "zip" });
  const { buatZip } = await import("./zip.js");
  const blob = await buatZip(entri);
  const nama = namaBerkasZip(konteks.template, { kelas_label: konteks.kelas?.label ?? "", periode_label: konteks.periode?.label ?? "" });
  (opsi.simpan ?? simpanBerkas)(blob, nama);
  onKemajuan?.({ selesai: total, total, tahap: "selesai" });
  return { ok: true, nama, jumlah: total, dilewati };
}

/**
 * Download All versi cetak: semua siswa satu kelas dalam SATU PDF, satu halaman A4 per siswa,
 * urutan sama dengan daftar di dashboard. Saringannya sama dengan ZIP: siswa `pdf_ditahan` dan
 * siswa tanpa tautan sah dilewati. Halaman digambar satu per satu dengan jeda supaya layar tetap
 * hidup dan kemajuan terlihat.
 * @param {Array<{ nama, data, token, pdf_ditahan }>} daftarSiswa
 * @param {object} konteks sama dengan unduhPdf
 * @param {{ onKemajuan?: (k: { selesai: number, total: number, tahap: 'pdf'|'simpan'|'selesai' }) => void,
 *   sinyal?: AbortSignal, simpan?: (blob: Blob, nama: string) => void }} [opsi]
 * @returns {Promise<{ ok: true, nama: string, jumlah: number, dilewati: Array<{ nama: string, alasan: string }> }
 *   | { ok: false, kode: 'kosong'|'dibatalkan', dilewati: Array<{ nama: string, alasan: string }> }>}
 */
export async function unduhPdfKelas(daftarSiswa, konteks, opsi = {}) {
  const { onKemajuan, sinyal } = opsi;
  konteks = { ...konteks, ttd: bytesTtd(konteks.ttdWaliKelas), ttdKepsek: bytesTtd(konteks.ttdKepalaSekolah) };
  const { masuk, dilewati: lewat } = saringSiswaZip(daftarSiswa);
  const dilewati = lewat.map((d) => ({ nama: d.siswa?.nama ?? "", alasan: d.alasan }));
  if (!masuk.length) return { ok: false, kode: "kosong", dilewati };
  const total = masuk.length;
  onKemajuan?.({ selesai: 0, total, tahap: "pdf" });
  const logo = await muatLogo(konteks.periode?.identitas?.logo_url);
  const [{ susunPdfKelas }, { muatFontPdf }] = await Promise.all([import("./gambarPdf.js"), import("./fontPdf.js")]);
  const font = await muatFontPdf();
  const judul = [konteks.template?.tampilan?.judul_pdf, konteks.kelas?.label, konteks.periode?.label].filter(Boolean).join(" ");
  const hasil = await susunPdfKelas(masuk.map((s) => masukanSiswa(s, konteks, logo)), {
    font,
    judul,
    sinyal,
    onHalaman: async (selesai) => {
      onKemajuan?.({ selesai, total, tahap: "pdf" });
      await jeda();
    },
  });
  if (!hasil || sinyal?.aborted) return { ok: false, kode: "dibatalkan", dilewati };
  onKemajuan?.({ selesai: total, total, tahap: "simpan" });
  const nama = namaBerkasCetak(konteks.template, { kelas_label: konteks.kelas?.label ?? "", periode_label: konteks.periode?.label ?? "" });
  (opsi.simpan ?? simpanBerkas)(new Blob([hasil.pdf], { type: "application/pdf" }), nama);
  onKemajuan?.({ selesai: total, total, tahap: "selesai" });
  return { ok: true, nama, jumlah: total, dilewati };
}

/**
 * Uji ekstrem template (C6, 8.3): PDF satu siswa sintetis dengan nama, kelas, sekolah, wali
 * kelas, kepala sekolah, tempat, dan tanggal sepanjang batas analisis 2.9 (huruf lebar W dan M),
 * nama karakter dan teks indikator terpanjang dari template, Top N penuh, dan perlu perhatian
 * sebanyak `maks_perlu_perhatian_pdf`. Tanpa logo sekolah, kotak pengganti selebar logo maksimum
 * yang dipakai supaya hasilnya berlaku untuk sekolah mana pun.
 * @param {object} template template utuh (bukan templateTampil)
 * @param {{ logo?: Uint8Array|null, logo_url?: string|null }} [identitas]
 * @returns {Promise<{ muat: boolean, luber: string[], pdf: Uint8Array, nama_berkas: string }>}
 */
export async function ujiEkstrem(template, identitas = {}) {
  const [{ datasetEkstrem }, { templateTampil }] = await Promise.all([import("../lib/wizard.js"), import("../lib/template.js")]);
  const { dataset, kelengkapan, tindakLanjut, tautan } = datasetEkstrem(template, { tautanRapor });
  const tt = templateTampil(template);
  const s = dataset.siswa[0];
  const k = dataset.kelas[0];
  const logo = identitas.logo ?? (await muatLogo(identitas.logo_url));
  const { pdf, luber } = await buatPdfSiswa(
    {
      template: tt,
      periode: { ...kelengkapan.periode, identitas: { sekolah_nama: dataset.periode.sekolah_nama, logo_url: null } },
      kelas: { label: k.kelas_label, wali_kelas_nama: k.wali_kelas },
      siswa: { nama: s.nama, data: s },
      tindakLanjut,
      tautan,
      logo,
    },
    { logoContoh: !logo },
  );
  return { muat: luber.length === 0, luber, pdf, nama_berkas: namaBerkasPdf(tt, { nama: s.nama }) };
}
