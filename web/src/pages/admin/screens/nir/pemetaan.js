// Peran kolom template untuk langkah pemetaan wizard.

/** Daftar peran kolom yang wajib atau boleh dipetakan menurut aturan template. */
export function daftarPeranPemetaan(t) {
  const peran = [{ peran: "nama", label: "Nama siswa", wajib: true }, { peran: "kelas", label: "Kelas", wajib: true }];
  if (t.sumber?.jenjang?.cara === "kolom") peran.push({ peran: "jenjang", label: "Jenjang", wajib: true });
  const caraAkhir = t.aturan?.nilai_akhir?.cara ?? "kolom";
  peran.push({ peran: "nilai_akhir", label: "Nilai akhir", wajib: caraAkhir === "kolom" || caraAkhir === "sumber" });
  const caraKar = t.aturan?.nilai_karakter?.cara ?? "kolom";
  for (const k of t.instrumen?.karakter ?? []) peran.push({ peran: `karakter.${k.kode}`, label: `Karakter ${k.kode} ${k.nama ?? ""}`.trim(), wajib: caraKar === "kolom" });
  for (const k of t.instrumen?.karakter ?? []) for (const i of k.indikator ?? []) peran.push({ peran: `indikator.${i.kode}`, label: `Indikator ${i.kode}`, wajib: true });
  return peran;
}

export function jalurPeran(peran) {
  if (peran.startsWith("karakter.")) return ["sumber", "kolom", "karakter", peran.slice(9)];
  if (peran.startsWith("indikator.")) return ["sumber", "kolom", "indikator", peran.slice(10)];
  return ["sumber", "kolom", peran];
}

export function bacaPeran(t, peran) {
  return jalurPeran(peran).reduce((o, k) => (o == null ? undefined : o[k]), t) ?? null;
}


/**
 * Terapkan hasil usulkanPemetaan ke template (salinan). Peran tanpa usulan tidak diubah.
 * @param {object} t
 * @param {{ tabel_siswa: {id, nama}|null, kolom: object }} usulan
 * @param {{ pakaiId: boolean }} opsi pakaiId false untuk jalur CSV (id kolom null)
 */
export function terapkanUsulan(t, usulan, { pakaiId = true } = {}) {
  const hasil = structuredClone(t);
  hasil.sumber = hasil.sumber ?? {};
  hasil.sumber.kolom = hasil.sumber.kolom ?? {};
  const k = hasil.sumber.kolom;
  k.karakter = k.karakter ?? {};
  k.indikator = k.indikator ?? {};
  const pasang = (lama, u) => (u ? { ...(lama ?? {}), id: pakaiId ? u.id : null, judul: u.judul } : lama);
  for (const p of ["nama", "kelas", "jenjang", "nilai_akhir"]) {
    if (usulan.kolom?.[p]) k[p] = pasang(k[p], usulan.kolom[p]);
  }
  for (const [kode, u] of Object.entries(usulan.kolom?.karakter ?? {})) if (u) k.karakter[kode] = pasang(k.karakter[kode], u);
  for (const [kode, u] of Object.entries(usulan.kolom?.indikator ?? {})) if (u) k.indikator[kode] = pasang(k.indikator[kode], u);
  if (pakaiId && usulan.tabel_siswa) {
    hasil.sumber.tabel_siswa = { ...(hasil.sumber.tabel_siswa ?? {}), id: usulan.tabel_siswa.id, nama: usulan.tabel_siswa.nama };
  }
  return hasil;
}

/** Peran wajib yang belum dipetakan. */
export function peranBelumDipetakan(t) {
  return daftarPeranPemetaan(t).filter((p) => p.wajib && !bacaPeran(t, p.peran)).map((p) => p.peran);
}

/** Judul kolom bawaan sheet KELENGKAPAN bila template tidak mengaturnya (jalur cms). */
export const KOLOM_KELENGKAPAN_BAWAAN = Object.freeze({ kelas: "Kelas", wali_kelas: "Wali Kelas", kepala_sekolah: "Kepala Sekolah", tempat: "Tempat", tanggal: "Tanggal" });

/** Template dengan konfigurasi kelengkapan xlsx, untuk membaca sheet KELENGKAPAN di CMS. */
export function templateUntukKelengkapan(template) {
  const k = template?.sumber?.kelengkapan ?? {};
  if (k.jalur === "xlsx" && k.kolom) return template;
  return { ...template, sumber: { ...template.sumber, kelengkapan: { nama_orang: "title_case_gelar_utuh", ...k, jalur: "xlsx", sheet: k.sheet ?? "KELENGKAPAN", kolom: { ...KOLOM_KELENGKAPAN_BAWAAN, ...(k.kolom ?? {}) } } } };
}
