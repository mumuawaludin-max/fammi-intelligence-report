// Uji ekstrem template (C6) dan pembuatan PDF pratinjau. Modul PDF dimuat lazy; bila belum ada,
// hasilnya `pdfTersedia: false` dan pemanggil memperlakukannya sebagai gagal (aktivasi ditolak).

import { datasetEkstrem } from "../../../nir/lib/wizard.js";
import { templateTampil, validasiTemplate } from "../../../nir/lib/template.js";
import { tautanRapor, tokenSah } from "../../../nir/bersama/tautan.js";
import { TOKEN_EKSTREM } from "../../../nir/lib/wizard.js";
import { muatModulPdf } from "./pdfMalas.js";

/** Token contoh berpola sah untuk pratinjau sebelum murid punya token (bukan token sungguhan). */
export const TOKEN_PRATINJAU = TOKEN_EKSTREM;

/**
 * Masukan buatPdfSiswa (arsitektur 9.5) untuk satu siswa dataset.
 * @param {{ template, dataset, siswa, kelengkapan, tindakLanjut, token?, logoUrl? }} p
 */
export function masukanPdf({ template, dataset, siswa, kelengkapan, tindakLanjut, token, logoUrl = null }) {
  const kelas = dataset.kelas.find((k) => k.kelas_kunci === siswa.kelas_kunci) ?? {};
  const isian = kelengkapan?.periode ?? {};
  const tl = {};
  for (const x of siswa.tindak_lanjut ?? []) {
    const k = `${x.indikator}|${x.kategori}`;
    if (tindakLanjut?.[k]) tl[k] = tindakLanjut[k];
  }
  const tok = tokenSah(token) ? token : TOKEN_PRATINJAU;
  return {
    template: templateTampil(template),
    periode: {
      label: isian.label ?? dataset.periode.label ?? "",
      tempat: isian.tempat ?? dataset.periode.tempat ?? "",
      tanggal: isian.tanggal ?? dataset.periode.tanggal ?? "",
      kepala_sekolah: isian.kepala_sekolah ?? dataset.periode.kepala_sekolah ?? "",
      identitas: { sekolah_nama: dataset.periode.sekolah_nama ?? "", logo_url: logoUrl },
    },
    kelas: { label: kelas.kelas_label ?? "", wali_kelas_nama: kelas.wali_kelas ?? "" },
    siswa: { nama: siswa.nama, data: siswa },
    tindakLanjut: tl,
    tautan: tautanRapor(tok),
    logo: null,
  };
}

/** Buat PDF satu siswa. -> { pdf, luber } atau null bila modul PDF belum ada. */
export async function buatPdf(p) {
  const modul = await muatModulPdf();
  if (!modul) return null;
  const masukan = masukanPdf(p);
  if (p.logoUrl && modul.muatLogo) masukan.logo = await modul.muatLogo(p.logoUrl);
  return modul.buatPdfSiswa(masukan);
}

/**
 * Uji teks terpanjang (8.3): validasiTemplate, datasetEkstrem, lalu buatPdfSiswa.
 * @returns {Promise<{ lolos: boolean, galat: object[], peringatan: object[], ekstrem: object|null,
 *   luber: string[]|null, pdf: Uint8Array|null, pdfTersedia: boolean|null, galatEkstrem?: string }>}
 */
export async function ujiEkstrem(template) {
  const v = validasiTemplate(template);
  const dasar = { galat: v.galat, peringatan: v.peringatan, ekstrem: null, luber: null, pdf: null, pdfTersedia: null };
  if (v.galat.length) return { ...dasar, lolos: false };
  let ekstrem;
  try {
    ekstrem = datasetEkstrem(template, { tautanRapor });
  } catch (e) {
    return { ...dasar, lolos: false, galatEkstrem: String(e?.message ?? e) };
  }
  const siswa = ekstrem.dataset.siswa[0];
  const hasil = await buatPdf({ template, dataset: ekstrem.dataset, siswa, kelengkapan: ekstrem.kelengkapan, tindakLanjut: ekstrem.tindakLanjut, token: ekstrem.token });
  if (!hasil) return { ...dasar, ekstrem, pdfTersedia: false, lolos: false };
  return { ...dasar, ekstrem, pdfTersedia: true, luber: hasil.luber ?? [], pdf: hasil.pdf, lolos: (hasil.luber ?? []).length === 0 };
}

/** Peta tindak lanjut 'indikator|kategori' -> tahap: umum dulu, lalu sekolah menimpa (9.4). */
export function petaTindakLanjut(baris, schoolId) {
  const peta = {};
  const disetujui = (baris ?? []).filter((x) => x.status === "disetujui");
  for (const x of disetujui.filter((b) => b.school_id == null)) peta[`${x.indikator}|${x.kategori}`] = x.tahap;
  for (const x of disetujui.filter((b) => b.school_id === schoolId)) peta[`${x.indikator}|${x.kategori}`] = x.tahap;
  return peta;
}
