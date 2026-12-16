// Dataset contoh untuk pratinjau wizard template: satu dokumen contoh dibangun dengan kelengkapan
// sementara (wali kelas dan isian periode tiruan), supaya admin bisa melihat rapor sebelum versi
// template disimpan. Tidak menulis apa pun.

import { bangunDataset } from "../../../nir/lib/dataset.js";

const PERIODE_CONTOH = { label: "Periode contoh", tempat: "Kota", tanggal: "1 Januari", kepala_sekolah: "Kepala Sekolah" };

/**
 * @param {object[]} dokumen SumberDokumen (CSV atau API)
 * @param {object} template
 * @param {"csv"|"superhuman"} jalur
 * @returns {object} dataset
 */
export function datasetContoh(dokumen, template, jalur = "csv") {
  const sumber = { jalur, dokumen, kelengkapan: { periode: PERIODE_CONTOH, kelas: [] } };
  const pertama = bangunDataset(sumber, template, { sekolah_nama: "Sekolah contoh" });
  const kelas = pertama.validasi.galat
    .filter((g) => g.kode === "kelas_tanpa_kelengkapan")
    .map((g) => ({ kunci: g.lokasi.kelas, label: g.lokasi.kelas, wali_kelas: "Wali Kelas Contoh" }));
  if (!kelas.length) return pertama;
  return bangunDataset({ ...sumber, kelengkapan: { periode: PERIODE_CONTOH, kelas } }, template, { sekolah_nama: "Sekolah contoh" });
}
