// Peniru keluaran nir_rapor_publik untuk pratinjau, tiruan, dan uji ekstrem (arsitektur.md 9.1,
// 9.2). Tidak mengimpor fixture; pemanggil yang memuat data.

import { KUNCI_DATA_PUBLIK, KUNCI_INDIKATOR_PUBLIK, KUNCI_KARAKTER_PUBLIK, POLA_TOKEN, VERSI_RAPOR_PUBLIK } from "./kontrak.js";
import { petaMasterTindakLanjut } from "./sumber.js";
import { templateTampil } from "./template.js";

function pilih(objek, kunci) {
  const hasil = {};
  for (const k of kunci) hasil[k] = objek?.[k] ?? null;
  return hasil;
}

/** Padanan nir_data_publik(d): allowlist kunci data siswa untuk orang tua. */
export function dataPublik(d) {
  const hasil = {};
  for (const k of KUNCI_DATA_PUBLIK) {
    if (k === "karakter") hasil.karakter = (d.karakter ?? []).map((x) => pilih(x, KUNCI_KARAKTER_PUBLIK));
    else if (k === "indikator") hasil.indikator = (d.indikator ?? []).map((x) => pilih(x, KUNCI_INDIKATOR_PUBLIK));
    else hasil[k] = d[k] ?? null;
  }
  return hasil;
}

/**
 * @param {object} dataset keluaran bangunDataset
 * @param {string} kunci_sumber siswa yang dipratinjau
 * @param {Record<string,string[]>|Array<object>} master peta 'indikator|kategori' -> tahap, atau baris master
 * @param {{ token: string, kelengkapan?: object, periodeLain?: object[], periode_id?: string,
 *   kode?: string, tanggal_acuan?: string, logo_url?: string|null, tren?: boolean }} opsi
 */
export function bentukRaporPublik(dataset, kunci_sumber, master, opsi = {}) {
  if (!POLA_TOKEN.test(String(opsi.token ?? ""))) return { ok: false, kode: "tidak_berlaku" };
  const s = dataset?.siswa?.find((x) => x.kunci_sumber === kunci_sumber);
  if (!s) return { ok: false, kode: "tidak_berlaku" };
  const kelas = dataset.kelas.find((k) => k.kelas_kunci === s.kelas_kunci) ?? {};
  const p = dataset.periode;
  const isian = opsi.kelengkapan?.periode ?? {};
  const peta = Array.isArray(master) ? petaMasterTindakLanjut(master) : master ?? {};
  const { pesan_wa_bawaan: _wa, ...template } = templateTampil(p.template);

  const tindak_lanjut = {};
  for (const tl of s.tindak_lanjut ?? []) {
    const kunci = `${tl.indikator}|${tl.kategori}`;
    if (peta[kunci]) tindak_lanjut[kunci] = [...peta[kunci]];
  }

  const ini = {
    id: opsi.periode_id ?? "pratinjau",
    kode: opsi.kode ?? "",
    label: isian.label ?? p.label ?? "",
    tanggal_acuan: opsi.tanggal_acuan ?? "",
    tempat: isian.tempat ?? p.tempat ?? "",
    tanggal: isian.tanggal ?? p.tanggal ?? "",
    kepala_sekolah: isian.kepala_sekolah ?? p.kepala_sekolah ?? "",
    sekolah: { nama: p.sekolah_nama ?? "", logo_url: opsi.logo_url ?? null },
    kelas: { label: kelas.kelas_label ?? "", wali_kelas: kelas.wali_kelas ?? "" },
    template,
    siswa: dataPublik(s),
    tindak_lanjut,
  };

  return {
    ok: true,
    versi: VERSI_RAPOR_PUBLIK,
    tren: !!opsi.tren,
    murid: { nama: s.nama },
    periode: [ini, ...(opsi.periodeLain ?? [])],
  };
}
