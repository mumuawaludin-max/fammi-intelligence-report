// Pilihan gelar di CMS: nama kepala sekolah dan wali kelas tampil di rapor dengan atau tanpa gelar
// (pemilik produk 2026-12-17: sebagian sekolah ingin gelar tetap tercetak, jadi ini pilihan, bukan
// aturan tetap). Pilihan disimpan di nir_sekolah.kelengkapan_bawaan.tanpa_gelar supaya sheet
// berikutnya ikut dibaca tanpa gelar. Nama asli disimpan sementara di layar, jadi mematikan pilihan
// mengembalikan gelar yang dibuang selama nama itu belum disunting.

import { hapusGelar } from "../../../nir/lib/teks.js";

const kunciBaris = (k, i) => k.kunci || k.label || `#${i}`;

/**
 * Buang gelar dari kepala sekolah dan setiap wali kelas.
 * @param {{ kepala: string, kelas: { kunci?: string, label?: string, wali_kelas: string }[] }} nama
 * @returns {{ kepala: string, kelas: object[], simpanan: { kepala: string, kelas: Record<string, string> } }}
 */
export function buangGelar({ kepala, kelas }) {
  return {
    kepala: hapusGelar(kepala ?? ""),
    kelas: kelas.map((k) => ({ ...k, wali_kelas: hapusGelar(k.wali_kelas ?? "") })),
    simpanan: { kepala: kepala ?? "", kelas: Object.fromEntries(kelas.map((k, i) => [kunciBaris(k, i), k.wali_kelas ?? ""])) },
  };
}

/**
 * Kembalikan gelar dari simpanan. Nama yang sudah disunting admin sesudah gelar dibuang tidak
 * ditimpa; tanpa simpanan (pilihan sudah tersimpan sejak kunjungan lalu) nama tetap apa adanya.
 */
export function kembalikanGelar({ kepala, kelas }, simpanan) {
  const pulih = (kini, asal) => (asal != null && hapusGelar(asal) === kini ? asal : kini);
  return {
    kepala: pulih(kepala, simpanan?.kepala),
    kelas: kelas.map((k, i) => ({ ...k, wali_kelas: pulih(k.wali_kelas, simpanan?.kelas?.[kunciBaris(k, i)]) })),
  };
}

/** Gabungkan simpanan lama dan baru (sheet dibaca ulang saat pilihan menyala). */
export function gabungSimpanan(lama, baru) {
  return { kepala: baru.kepala || lama?.kepala || "", kelas: { ...(lama?.kelas ?? {}), ...baru.kelas } };
}
