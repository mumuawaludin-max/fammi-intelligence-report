// Pemetaan hasil nir-superhuman ke masukan importer (arsitektur 6.5 dan 9.1).
//
// Fungsi murni: tanpa Supabase, tanpa DOM. Keluarannya `SumberDokumen` jalur API
// (kunci_kolom 'id') yang dibaca validasiPenarikan dan bangunDataset milik nir-mesin.
//
// Normalisasi di sini sengaja tipis: trim teks dan membuka larik satu elemen. Pembacaan angka
// (koma desimal, tanda %, skala 0-1 atau 0-100, kode tingkat) TIDAK dilakukan di sini karena
// tergantung template.sumber.format_nilai dan sudah dikerjakan mesin (analisis 1.5, keputusan A6:
// nilai dipakai apa adanya per jalur). Mengubah "78,5%" di sini akan membuat format_nilai
// "persen_0_100" membagi dua kali.

/**
 * Semua peran kolom template yang dipetakan, urut: nama, kelas, jenjang, nilai_akhir,
 * karakter.<kode>, indikator.<kode>.
 * @returns {Array<{ peran: string, id: string|null, judul: string, teks_kaya: boolean }>}
 */
export function semuaPeranKolom(template) {
  const k = (template && template.sumber && template.sumber.kolom) || {};
  const hasil = [];
  const tambah = (peran, isi) => {
    if (!isi) return;
    hasil.push({ peran, id: typeof isi.id === "string" && isi.id !== "" ? isi.id : null, judul: isi.judul ?? "", teks_kaya: isi.teks_kaya === true });
  };
  tambah("nama", k.nama);
  tambah("kelas", k.kelas);
  tambah("jenjang", k.jenjang);
  tambah("nilai_akhir", k.nilai_akhir);
  for (const [kode, isi] of Object.entries(k.karakter || {})) tambah(`karakter.${kode}`, isi);
  for (const [kode, isi] of Object.entries(k.indikator || {})) tambah(`indikator.${kode}`, isi);
  return hasil;
}

/** Peran kolom yang punya id Superhuman (bisa ditarik lewat API). */
export function kolomDipetakan(template) {
  return semuaPeranKolom(template).filter((p) => p.id !== null);
}

/** Peran kolom tanpa id: template belum siap untuk jalur API (hanya CSV). */
export function kolomTanpaId(template) {
  return semuaPeranKolom(template).filter((p) => p.id === null).map((p) => p.peran);
}

/** Id kolom yang ditarik lewat tarik-baris, urut peran, tanpa ganda. */
export function kolomUntukTarik(template) {
  return [...new Set(kolomDipetakan(template).map((p) => p.id))];
}

/**
 * Id kolom tabel Setup ('karakter' atau 'rubrik') dari template.sumber.tabel_setup, tanpa ganda.
 * tarik-baris mewajibkan kolom_ids, jadi tabel Setup juga ditarik hanya pada kolom yang dipetakan.
 */
export function kolomUntukTarikSetup(template, jenis) {
  const ts = template && template.sumber && template.sumber.tabel_setup && template.sumber.tabel_setup[jenis];
  const kolom = (ts && ts.kolom) || {};
  return [...new Set(Object.values(kolom).filter((id) => typeof id === "string" && id !== ""))];
}

/**
 * Cari tabel siswa di respons struktur-dokumen.
 * Urutan: id tabel_siswa, lalu id view_setara, lalu nama tabel yang persis sama (perlu konfirmasi admin).
 * @returns {{ tabel: object, dasar: 'id'|'view_setara'|'nama' } | null}
 */
export function pilihTabelSiswa(struktur, template) {
  const daftar = (struktur && Array.isArray(struktur.tabel)) ? struktur.tabel : [];
  const ts = template && template.sumber && template.sumber.tabel_siswa;
  if (!ts) return null;
  const perId = new Map(daftar.map((t) => [t.id, t]));
  if (ts.id && perId.has(ts.id)) return { tabel: perId.get(ts.id), dasar: "id" };
  for (const v of ts.view_setara || []) {
    if (v && v.id && perId.has(v.id)) return { tabel: perId.get(v.id), dasar: "view_setara" };
  }
  if (ts.nama) {
    const sama = daftar.filter((t) => t.nama === ts.nama);
    if (sama.length === 1) return { tabel: sama[0], dasar: "nama" };
  }
  return null;
}

/**
 * Parameter aksi sidik-formula dari template: kolom yang punya sidik di template (bila kosong,
 * kolom nilai yang dipetakan), dan tabel acuan dalam bentuk C4 tanpa sha256.
 * @returns {{ tabel_id: string, kolom_ids: string[], tabel_acuan: Array<{tabel_id, nama, kolom_ids}> }}
 */
export function permintaanSidik(template, tabel_id) {
  const sf = (template && template.sidik_formula) || {};
  let kolom_ids = Object.values(sf.kolom || {}).map((x) => x && x.id).filter((id) => typeof id === "string" && id !== "");
  if (kolom_ids.length === 0) {
    kolom_ids = kolomDipetakan(template)
      .filter((p) => p.peran === "nilai_akhir" || p.peran.startsWith("karakter.") || p.peran.startsWith("indikator."))
      .map((p) => p.id);
  }
  const tabel_acuan = (sf.tabel_acuan || [])
    .filter((a) => a && typeof a.tabel_id === "string" && Array.isArray(a.kolom_ids) && a.kolom_ids.length > 0)
    .map((a) => ({ tabel_id: a.tabel_id, nama: a.nama ?? "", kolom_ids: [...a.kolom_ids] }));
  return { tabel_id, kolom_ids: [...new Set(kolom_ids)], tabel_acuan };
}

/**
 * Normalisasi tipis satu nilai sel: teks di-trim, larik kosong jadi null, larik satu elemen dibuka,
 * larik lebih panjang tetap larik (mesin memutuskan apakah itu galat).
 */
export function nilaiBaris(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === "string") return v.trim();
  if (Array.isArray(v)) {
    const isi = v.map((e) => (typeof e === "string" ? e.trim() : e)).filter((e) => e !== null && e !== undefined && e !== "");
    if (isi.length === 0) return null;
    if (isi.length === 1) return isi[0];
    return isi;
  }
  return v;
}

/** Baris tarik-baris -> larik rekaman { [kolom_id]: nilai } (dipakai instrumenDariSetup). */
export function barisKeRekaman(baris, kolom_ids) {
  return (baris || []).map((b) => {
    const nilai = (b && b.nilai) || {};
    const ids = kolom_ids || Object.keys(nilai);
    const o = {};
    for (const id of ids) o[id] = nilaiBaris(nilai[id]);
    return o;
  });
}

/** Masukan `setup` untuk instrumenDariSetup dari dua hasil tarik tabel Setup. */
export function keMasukanSetup({ karakter, rubrik }) {
  return { karakter: barisKeRekaman(karakter), rubrik: barisKeRekaman(rubrik) };
}

/**
 * Hasil penarikan satu dokumen -> SumberDokumen (arsitektur 9.1).
 * @param {object} p
 * @param {{ id: string, judul: string }} p.dokumen          dari struktur-dokumen atau daftar-dokumen
 * @param {{ tabel: object[] }} p.struktur                    respons struktur-dokumen
 * @param {Array<{ id, nilai }>} [p.baris]                     hasil tarikSemuaBaris; kosong untuk validasiPenarikan
 * @param {object|null} [p.sidik]                              respons sidik-formula (opsional)
 * @param {object} p.template                                  template (pemetaan kolom per id)
 * @param {string} [p.tabel_id]                                paksa tabel tertentu (hasil koreksi admin)
 * @param {string} [p.ditarik_pada]                            ISO; bawaan waktu sekarang
 */
export function keSumberDokumen({ dokumen, struktur, baris = [], sidik = null, template, tabel_id, ditarik_pada }) {
  const daftarTabel = (struktur && Array.isArray(struktur.tabel)) ? struktur.tabel : [];
  const tabel = tabel_id
    ? daftarTabel.find((t) => t.id === tabel_id) || null
    : (pilihTabelSiswa(struktur, template) || {}).tabel || null;
  const kolom = tabel ? tabel.kolom.map((k) => ({ id: k.id, judul: k.nama })) : [];
  const ids = template ? kolomUntukTarik(template) : kolom.map((k) => k.id);
  return {
    petunjuk_jenjang: (dokumen && dokumen.judul) || "",
    kunci_kolom: "id",
    kolom,
    baris: barisKeRekaman(baris, ids),
    sidik: sidik
      ? {
        kolom: Object.fromEntries(Object.entries(sidik.kolom || {}).map(([id, v]) => [id, v && typeof v.sha256 === "string" ? v.sha256 : null])),
        tabel_acuan: Array.isArray(sidik.tabel_acuan) ? sidik.tabel_acuan.map((a) => ({ ...a })) : [],
      }
      : null,
    ditarik_pada: ditarik_pada || new Date().toISOString(),
  };
}

/** Gabungkan SumberDokumen semua jenjang menjadi `Sumber` untuk bangunDataset. */
export function keSumber({ dokumen, kelengkapan }) {
  return { jalur: "superhuman", dokumen, kelengkapan };
}
