// Gerbang persetujuan tindak lanjut untuk pratinjau dev (keputusan A4 dan aturan CLAUDE.md: hanya
// master berstatus disetujui yang boleh tampil). Pratinjau TIDAK PERNAH mengubah status master.
// Baris master yang belum disetujui dibuang sebelum ditanam ke Supabase tiruan, dan kunci siswa
// yang hanya bergantung pada baris itu dilepas dari daftar tindak lanjut siswa, supaya periode
// bisa terbit hanya dengan master yang memang disetujui. Indikatornya tetap di perlu_perhatian
// dan tetap merah; yang hilang hanya tahap tindak lanjutnya. Angka tidak dihitung ulang.
//
// Modul murni tanpa import Vite, jadi SemaiPreview.js dan uji node memakai fungsi yang sama.

/** Kunci master dan kunci tindak lanjut siswa: 'indikator|kategori'. */
function kunci(x) {
  return `${x.indikator}|${x.kategori}`;
}

/**
 * Status master untuk pratinjau. Baris tanpa status (master dari sheet fixture atau bundle) sama
 * dengan bawaan semaiTiruan, yaitu disetujui; status lain apa pun dianggap belum disetujui.
 * @param {{ status?: string }} m
 */
export function statusMaster(m) {
  return m?.status ?? "disetujui";
}

/**
 * Pisahkan master disetujui dari yang belum, lalu lepas kunci siswa yang hanya punya master belum
 * disetujui. Dataset masukan tidak diubah; siswa terdampak disalin dangkal.
 * @param {{ dataset: { siswa: Array<{ tindak_lanjut?: Array<{ indikator: string, kategori: string }> }> },
 *   master?: Array<{ indikator: string, kategori: string, status?: string }> }} masukan
 * @returns {{ dataset: object, master: object[], dibuang: object[], kunci_dilepas: string[], siswa_terdampak: number }}
 */
export function saringMasterPratinjau({ dataset, master }) {
  const disetujui = [];
  const dibuang = [];
  for (const m of master ?? []) (statusMaster(m) === "disetujui" ? disetujui : dibuang).push(m);
  const kunciSetuju = new Set(disetujui.map(kunci));
  // Hanya kunci yang master-nya ada tetapi belum disetujui. Kunci tanpa master sama sekali tetap
  // dibiarkan supaya nir_terbitkan tiruan menolaknya seperti di produksi (fixture rusak terlihat).
  const lepas = new Set(dibuang.map(kunci).filter((k) => !kunciSetuju.has(k)));

  let terdampak = 0;
  const siswa = (dataset?.siswa ?? []).map((s) => {
    const asal = Array.isArray(s.tindak_lanjut) ? s.tindak_lanjut : [];
    const sisa = asal.filter((t) => !lepas.has(kunci(t)));
    if (sisa.length === asal.length) return s;
    terdampak += 1;
    return { ...s, tindak_lanjut: sisa };
  });

  return {
    dataset: terdampak ? { ...dataset, siswa } : dataset,
    master: disetujui,
    dibuang,
    kunci_dilepas: [...lepas].sort(),
    siswa_terdampak: terdampak,
  };
}

/**
 * Catatan bilah pratinjau bila ada master yang tidak ikut. null bila semua master disetujui.
 * @param {{ dibuang: object[], siswa_terdampak: number }} hasil keluaran saringMasterPratinjau
 * @param {string} [nama] nama sumber pratinjau, mis. "variasi B"
 */
export function catatanMasterDibuang(hasil, nama) {
  const n = hasil?.dibuang?.length ?? 0;
  if (n === 0) return null;
  const asal = nama ? ` ${nama}` : "";
  const baris = n === 1 ? "Satu baris" : `${n} baris`;
  const siswa = hasil.siswa_terdampak > 0
    ? ` ${hasil.siswa_terdampak} siswa yang membutuhkannya tampil tanpa tahap tindak lanjut itu.`
    : " Tidak ada siswa yang membutuhkannya.";
  return `${baris} master tindak lanjut${asal} sengaja tidak ikut karena belum disetujui.${siswa}`;
}
