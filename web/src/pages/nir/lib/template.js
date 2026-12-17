// Template laporan: nilai bawaan, validasi skema, batas atas mesin, template tampil, dan
// pemilihan tingkat skala (analisis.md bagian 2).

import {
  BATAS,
  PLACEHOLDER_WA,
  PLACEHOLDER_WA_SELALU,
  PLACEHOLDER_WA_TERLARANG,
  SKEMA_TEMPLATE,
  TOLERANSI_SERI,
} from "./kontrak.js";

const FORMAT_NILAI = ["otomatis", "persen_0_100", "kode_tingkat"];
const CARA_NILAI_AKHIR = ["kolom", "sumber", "rata_karakter", "rata_indikator", "berbobot"];
const CARA_NILAI_KARAKTER = ["kolom", "rata_indikator"];
// peta_kelas: jenjang per kunci kelas ditulis langsung di template (sumber.jenjang.peta), untuk sekolah
// yang nama kelasnya tidak memuat jenjang (mis. "Kelompok Imam Bukhari" = TK B).
const CARA_JENJANG = ["dokumen", "pola_kelas", "kolom", "peta_kelas"];
const WARNA = ["hijau", "merah", "ungu", "abu"];

/** Salinan dalam yang aman untuk data JSON. */
function salin(o) {
  return o == null ? o : JSON.parse(JSON.stringify(o));
}

/**
 * Template dengan nilai bawaan terisi. Tidak mengubah masukan.
 * - aturan.berita_baik_wajib_tercapai bawaan true (keputusan A2)
 * - aturan.nilai_akhir.cara "sumber" disamakan dengan "kolom"
 */
export function normalisasiTemplate(template) {
  const t = salin(template) ?? {};
  t.aturan = t.aturan ?? {};
  const a = t.aturan;
  a.nilai_akhir = { cara: "kolom", ...(a.nilai_akhir ?? {}) };
  if (a.nilai_akhir.cara === "sumber") a.nilai_akhir.cara = "kolom";
  a.nilai_karakter = { cara: "kolom", ...(a.nilai_karakter ?? {}) };
  a.belum_dinilai_dalam_rata = a.belum_dinilai_dalam_rata ?? "nol";
  a.cek_silang = { aktif: false, toleransi: 0.0001, ...(a.cek_silang ?? {}) };
  if (a.berita_baik_wajib_tercapai === undefined) a.berita_baik_wajib_tercapai = true;
  a.badge = { ...(a.badge ?? {}) };
  a.pembulatan = { cara: "half_up", desimal_persen: 0, desimal_rata_kelas: 2, pemisah_desimal: ",", ...(a.pembulatan ?? {}) };
  a.tahan_pdf = { proporsi_dinilai_kurang_dari: 0.5, tanpa_nilai_akhir: true, manual: true, ...(a.tahan_pdf ?? {}) };
  a.per_halaman_dashboard = a.per_halaman_dashboard ?? 20;
  t.sumber = t.sumber ?? {};
  t.sumber.kolom = t.sumber.kolom ?? {};
  t.sumber.kolom.karakter = t.sumber.kolom.karakter ?? {};
  t.sumber.kolom.indikator = t.sumber.kolom.indikator ?? {};
  t.sumber.kelas = t.sumber.kelas ?? {};
  t.sumber.nama_siswa = t.sumber.nama_siswa ?? {};
  t.tindak_lanjut = { aktif: false, untuk: "perlu_perhatian", jumlah_tahap: 1, wajib_disetujui: true, ...(t.tindak_lanjut ?? {}) };
  t.tampilan = t.tampilan ?? {};
  t.tampilan.label = t.tampilan.label ?? {};
  t.instrumen = t.instrumen ?? { karakter: [] };
  t.skala = t.skala ?? { tingkat: [] };
  return t;
}

/**
 * Tingkat skala yang punya master tindak lanjut. `tindak_lanjut.untuk = "semua"`: setiap tingkat
 * selain belum dinilai (penguatan untuk tingkat perlu perhatian, praktik baik untuk sisanya);
 * selain itu hanya tingkat perlu perhatian. Dipakai unggahan master CMS dan SQL seed.
 */
export function tingkatTindakLanjut(template) {
  const t = normalisasiTemplate(template);
  const semua = t.tindak_lanjut.untuk === "semua";
  return (t.skala.tingkat ?? []).filter((x) => !x.belum_dinilai && (semua || x.perlu_perhatian));
}

/** Tingkat skala selain belum dinilai, urut dari tertinggi seperti di template. */
export function tingkatBernilai(skala) {
  return (skala?.tingkat ?? []).filter((t) => !t.belum_dinilai);
}

export function tingkatBelumDinilai(skala) {
  return (skala?.tingkat ?? []).find((t) => t.belum_dinilai) ?? null;
}

/**
 * Pilih tingkat skala untuk satu nilai pecahan.
 * Diskret: tingkat yang nilainya berjarak paling jauh `toleransi`; tanpa tingkat yang cocok
 * menjadi galat, tidak dibulatkan ke tingkat terdekat. Termasuk tingkat belum dinilai yang
 * bernilai (Telkom: 0). Rentang: tingkat dengan `min` terbesar yang tidak melebihi nilai.
 * @returns {{ tingkat: object } | { galat: "nilai_di_luar_skala" }}
 */
export function nilaiKategori(nilai, skala) {
  if (typeof nilai !== "number" || !Number.isFinite(nilai) || nilai < 0 || nilai > 1 + TOLERANSI_SERI) {
    return { galat: "nilai_di_luar_skala" };
  }
  const tingkat = skala?.tingkat ?? [];
  if (skala?.jenis === "rentang") {
    const urut = tingkat.filter((t) => !t.belum_dinilai && typeof t.min === "number").sort((a, b) => b.min - a.min);
    const pilih = urut.find((t) => nilai >= t.min - TOLERANSI_SERI);
    return pilih ? { tingkat: pilih } : { galat: "nilai_di_luar_skala" };
  }
  const toleransi = (skala?.toleransi ?? 0) + 1e-12;
  let terbaik = null;
  for (const t of tingkat) {
    if (typeof t.nilai !== "number") continue;
    const jarak = Math.abs(nilai - t.nilai);
    if (jarak <= toleransi && (!terbaik || jarak < terbaik.jarak)) terbaik = { t, jarak };
  }
  return terbaik ? { tingkat: terbaik.t } : { galat: "nilai_di_luar_skala" };
}

/** Semua indikator instrumen berurutan, dengan kode karakternya. */
export function daftarIndikator(template) {
  const hasil = [];
  for (const k of template.instrumen?.karakter ?? []) {
    for (const i of k.indikator ?? []) hasil.push({ ...i, karakter: k.kode });
  }
  return hasil;
}

/**
 * Peran kolom yang dibaca dari sumber, dalam urutan tetap:
 * nama, kelas, jenjang?, nilai_akhir?, karakter.<kode>?, indikator.<kode>.
 * @returns {Array<{ peran: string, spek: {id?: string|null, judul?: string|null, teks_kaya?: boolean} }>}
 */
export function peranKolom(template) {
  const t = normalisasiTemplate(template);
  const k = t.sumber.kolom;
  const hasil = [];
  if (k.nama) hasil.push({ peran: "nama", spek: k.nama });
  if (k.kelas) hasil.push({ peran: "kelas", spek: k.kelas });
  if (t.sumber.jenjang?.cara === "kolom" && k.jenjang) hasil.push({ peran: "jenjang", spek: k.jenjang });
  if (t.aturan.nilai_akhir.cara === "kolom" && k.nilai_akhir) hasil.push({ peran: "nilai_akhir", spek: k.nilai_akhir });
  if (t.aturan.nilai_karakter.cara === "kolom") {
    for (const kar of t.instrumen.karakter) {
      if (k.karakter[kar.kode]) hasil.push({ peran: `karakter.${kar.kode}`, spek: k.karakter[kar.kode] });
    }
  }
  for (const ind of daftarIndikator(t)) {
    if (k.indikator[ind.kode]) hasil.push({ peran: `indikator.${ind.kode}`, spek: k.indikator[ind.kode] });
  }
  return hasil;
}

/** Spek kolom untuk satu peran: 'nama', 'nilai_akhir', 'karakter.K1', 'indikator.K1P1'. */
export function spekPeran(template, peran) {
  const kolom = template?.sumber?.kolom ?? {};
  const titik = peran.indexOf(".");
  if (titik < 0) return kolom[peran] ?? null;
  return kolom[peran.slice(0, titik)]?.[peran.slice(titik + 1)] ?? null;
}

function isu(kode, pesan, lokasi) {
  return lokasi ? { kode, pesan, lokasi } : { kode, pesan };
}

function dalamRentang(n, batas) {
  return Number.isInteger(n) && n >= batas.min && n <= batas.maks;
}

/**
 * Batas analisis 2.9 untuk instrumen (dipakai validasiTemplate dan instrumenDariSetup).
 * @returns {Array<{kode, pesan, lokasi?}>}
 */
export function periksaBatasInstrumen(instrumen) {
  const galat = [];
  const karakter = instrumen?.karakter ?? [];
  if (!dalamRentang(karakter.length, BATAS.jumlah_karakter)) {
    galat.push(isu("batas_jumlah_karakter", `Jumlah karakter ${karakter.length}, batas ${BATAS.jumlah_karakter.min} sampai ${BATAS.jumlah_karakter.maks}.`));
  }
  let total = 0;
  const kodeTerpakai = new Set();
  for (const k of karakter) {
    const n = (k.indikator ?? []).length;
    total += n;
    if (!k.kode) galat.push(isu("kode_kosong", "Karakter tanpa kode."));
    else if (kodeTerpakai.has(k.kode)) galat.push(isu("kode_ganda", `Kode ${k.kode} dipakai lebih dari sekali.`, { kode: k.kode }));
    kodeTerpakai.add(k.kode);
    if (!dalamRentang(n, BATAS.indikator_per_karakter)) {
      galat.push(isu("batas_indikator_per_karakter", `Karakter ${k.kode} punya ${n} indikator, batas ${BATAS.indikator_per_karakter.min} sampai ${BATAS.indikator_per_karakter.maks}.`, { kode: k.kode }));
    }
    const nama = String(k.nama ?? "");
    if (!nama.trim()) galat.push(isu("nama_karakter_kosong", `Karakter ${k.kode} tanpa nama.`, { kode: k.kode }));
    if (nama.length > BATAS.panjang_nama_karakter) {
      galat.push(isu("batas_panjang_nama_karakter", `Nama karakter ${k.kode} ${nama.length} karakter, batas ${BATAS.panjang_nama_karakter}.`, { kode: k.kode }));
    }
    for (const i of k.indikator ?? []) {
      if (!i.kode) galat.push(isu("kode_kosong", `Indikator tanpa kode di karakter ${k.kode}.`, { kode: k.kode }));
      else if (kodeTerpakai.has(i.kode)) galat.push(isu("kode_ganda", `Kode ${i.kode} dipakai lebih dari sekali.`, { kode: i.kode }));
      kodeTerpakai.add(i.kode);
      const teks = String(i.teks ?? "");
      if (!teks.trim()) galat.push(isu("teks_indikator_kosong", `Indikator ${i.kode} tanpa teks.`, { kode: i.kode }));
      if (teks.length > BATAS.panjang_teks_indikator) {
        galat.push(isu("batas_panjang_teks_indikator", `Teks indikator ${i.kode} ${teks.length} karakter, batas ${BATAS.panjang_teks_indikator}.`, { kode: i.kode }));
      }
    }
  }
  if (!dalamRentang(total, BATAS.total_indikator)) {
    galat.push(isu("batas_total_indikator", `Total indikator ${total}, batas ${BATAS.total_indikator.min} sampai ${BATAS.total_indikator.maks}.`));
  }
  return galat;
}

function periksaRegex(pola, kode, galat, wajibGrupJenjang = false) {
  try {
    const r = new RegExp(pola, "u");
    if (wajibGrupJenjang && !/\(\?<jenjang>/.test(pola)) {
      galat.push(isu(kode, `Pola ${pola} tidak punya grup bernama jenjang.`));
    }
    return r;
  } catch {
    galat.push(isu(kode, `Pola ${pola} bukan regex yang sah.`));
    return null;
  }
}

/**
 * Validasi template sebelum disimpan dan sebelum diaktifkan (analisis.md 2.4 dan 2.9).
 * @returns {{ galat: object[], peringatan: object[] }}
 */
export function validasiTemplate(template) {
  const galat = [];
  const peringatan = [];
  if (!template || typeof template !== "object") {
    return { galat: [isu("template_tidak_sah", "Template bukan objek.")], peringatan };
  }
  if (template.skema !== SKEMA_TEMPLATE) galat.push(isu("skema_salah", `Skema wajib ${SKEMA_TEMPLATE}.`));
  if (typeof template.kode !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(template.kode) || template.kode.length > 60) {
    galat.push(isu("kode_template_tidak_sah", "Kode template wajib slug huruf kecil, angka, dan tanda hubung."));
  }
  if (!Number.isInteger(template.versi) || template.versi < 1) galat.push(isu("versi_tidak_sah", "Versi wajib bilangan bulat mulai 1."));
  if (!String(template.nama ?? "").trim()) galat.push(isu("nama_template_kosong", "Nama template kosong."));

  const t = normalisasiTemplate(template);
  const a = t.aturan;

  // Instrumen
  galat.push(...periksaBatasInstrumen(t.instrumen));

  // Skala
  const tingkat = t.skala.tingkat ?? [];
  const belum = tingkat.filter((x) => x.belum_dinilai);
  if (!["diskret", "rentang"].includes(t.skala.jenis)) galat.push(isu("skala_jenis_tidak_sah", "Jenis skala wajib diskret atau rentang."));
  if (belum.length !== 1) galat.push(isu("skala_belum_dinilai", "Skala wajib punya tepat satu tingkat belum dinilai."));
  const bernilai = tingkatBernilai(t.skala);
  if (!dalamRentang(bernilai.length, BATAS.tingkat_bernilai)) {
    galat.push(isu("batas_tingkat_skala", `Skala punya ${bernilai.length} tingkat bernilai, batas ${BATAS.tingkat_bernilai.min} sampai ${BATAS.tingkat_bernilai.maks}.`));
  }
  const kodeTingkat = new Set();
  for (const x of tingkat) {
    if (!x.kode) galat.push(isu("tingkat_tanpa_kode", "Tingkat skala tanpa kode."));
    else if (kodeTingkat.has(x.kode)) galat.push(isu("tingkat_kode_ganda", `Kode tingkat ${x.kode} ganda.`, { kode: x.kode }));
    kodeTingkat.add(x.kode);
    if (x.tercapai && x.perlu_perhatian) galat.push(isu("tingkat_bertentangan", `Tingkat ${x.kode} tercapai sekaligus perlu perhatian.`, { kode: x.kode }));
    if (x.belum_dinilai && (x.tercapai || x.perlu_perhatian)) {
      galat.push(isu("tingkat_bertentangan", `Tingkat belum dinilai ${x.kode} tidak boleh tercapai atau perlu perhatian.`, { kode: x.kode }));
    }
    if (String(x.label ?? "").length > BATAS.panjang_label_tingkat) {
      galat.push(isu("batas_panjang_label_tingkat", `Label tingkat ${x.kode} lebih dari ${BATAS.panjang_label_tingkat} karakter.`, { kode: x.kode }));
    }
    if (x.keterangan != null && String(x.keterangan).length > BATAS.panjang_keterangan_tingkat) {
      galat.push(isu("batas_panjang_keterangan_tingkat", `Keterangan tingkat ${x.kode} lebih dari ${BATAS.panjang_keterangan_tingkat} karakter.`, { kode: x.kode }));
    }
    if (x.warna && !WARNA.includes(x.warna)) peringatan.push(isu("warna_tidak_dikenal", `Warna ${x.warna} tidak dikenal; tampil abu.`, { kode: x.kode }));
    if (!x.belum_dinilai) {
      if (t.skala.jenis === "diskret" && typeof x.nilai !== "number") galat.push(isu("tingkat_tanpa_nilai", `Tingkat ${x.kode} tanpa nilai.`, { kode: x.kode }));
      if (t.skala.jenis === "rentang" && typeof x.min !== "number") galat.push(isu("tingkat_tanpa_min", `Tingkat ${x.kode} tanpa batas bawah.`, { kode: x.kode }));
    }
  }
  if (t.sumber.format_nilai === "kode_tingkat") {
    for (const x of bernilai) {
      if (!String(x.kode_sel ?? "").trim()) galat.push(isu("tingkat_tanpa_kode_sel", `Tingkat ${x.kode} tanpa kode sel.`, { kode: x.kode }));
    }
  }

  // Sumber
  if (!FORMAT_NILAI.includes(t.sumber.format_nilai)) galat.push(isu("format_nilai_tidak_sah", "Format nilai tidak dikenal."));
  const jenjang = t.sumber.jenjang ?? {};
  if (!CARA_JENJANG.includes(jenjang.cara)) galat.push(isu("jenjang_cara_tidak_sah", "Cara membaca jenjang tidak dikenal."));
  if (jenjang.cara === "dokumen" || jenjang.cara === "pola_kelas") {
    if (!(jenjang.pola ?? []).length) galat.push(isu("jenjang_pola_kosong", "Pola jenjang kosong."));
    for (const p of jenjang.pola ?? []) periksaRegex(p, "jenjang_pola_tidak_sah", galat, true);
  }
  if (jenjang.cara === "kolom" && !t.sumber.kolom.jenjang) galat.push(isu("kolom_jenjang_kosong", "Cara jenjang kolom tanpa kolom jenjang."));
  if (jenjang.cara === "peta_kelas") {
    const isi = Object.entries(jenjang.peta ?? {});
    if (!isi.length) galat.push(isu("jenjang_peta_kosong", "Peta kelas ke jenjang kosong."));
    for (const [kelas, j] of isi) {
      if (!String(j ?? "").trim() || String(j).length > 20) galat.push(isu("jenjang_peta_tidak_sah", `Jenjang kelas ${kelas} wajib 1 sampai 20 karakter.`, { kelas }));
    }
  }
  periksaRegex(t.sumber.kelas.pemisah ?? "[\\s\\-]+", "kelas_pemisah_tidak_sah", galat);
  if (!t.sumber.kolom.nama) galat.push(isu("kolom_peran_kosong", "Kolom nama belum dipetakan.", { kolom: "nama" }));
  if (!t.sumber.kolom.kelas) galat.push(isu("kolom_peran_kosong", "Kolom kelas belum dipetakan.", { kolom: "kelas" }));
  for (const ind of daftarIndikator(t)) {
    if (!t.sumber.kolom.indikator[ind.kode]) {
      galat.push(isu("kolom_peran_kosong", `Kolom indikator ${ind.kode} belum dipetakan.`, { kolom: `indikator.${ind.kode}` }));
    }
  }

  // Aturan
  if (!CARA_NILAI_AKHIR.includes(a.nilai_akhir.cara)) galat.push(isu("cara_nilai_akhir_tidak_sah", "Cara hitung nilai akhir tidak dikenal."));
  if (a.nilai_akhir.cara === "kolom" && !t.sumber.kolom.nilai_akhir) {
    galat.push(isu("kolom_peran_kosong", "Nilai akhir diambil dari kolom tetapi kolomnya belum dipetakan.", { kolom: "nilai_akhir" }));
  }
  if (a.nilai_akhir.cara === "berbobot") {
    const bobot = a.nilai_akhir.bobot ?? {};
    const kodeKar = t.instrumen.karakter.map((k) => k.kode);
    const tidakSah = kodeKar.some((k) => typeof bobot[k] !== "number" || bobot[k] < 0) ||
      Object.keys(bobot).some((k) => !kodeKar.includes(k)) ||
      kodeKar.reduce((s, k) => s + (bobot[k] ?? 0), 0) <= 0;
    if (tidakSah) galat.push(isu("bobot_tidak_sah", "Bobot wajib angka tak negatif untuk tiap karakter, jumlahnya lebih dari 0."));
  }
  if (!CARA_NILAI_KARAKTER.includes(a.nilai_karakter.cara)) galat.push(isu("cara_nilai_karakter_tidak_sah", "Cara hitung nilai karakter tidak dikenal."));
  if (a.nilai_karakter.cara === "kolom") {
    for (const k of t.instrumen.karakter) {
      if (!t.sumber.kolom.karakter[k.kode]) galat.push(isu("kolom_peran_kosong", `Kolom karakter ${k.kode} belum dipetakan.`, { kolom: `karakter.${k.kode}` }));
    }
  }
  if (!["nol", "abaikan"].includes(a.belum_dinilai_dalam_rata)) galat.push(isu("belum_dinilai_tidak_sah", "belum_dinilai_dalam_rata wajib nol atau abaikan."));
  if (!dalamRentang(a.top_n, BATAS.top_n)) galat.push(isu("batas_top_n", `top_n wajib ${BATAS.top_n.min} sampai ${BATAS.top_n.maks}.`));
  if (!dalamRentang(a.maks_perlu_perhatian_pdf, BATAS.maks_perlu_perhatian_pdf)) {
    galat.push(isu("batas_maks_perlu_perhatian_pdf", `maks_perlu_perhatian_pdf wajib ${BATAS.maks_perlu_perhatian_pdf.min} sampai ${BATAS.maks_perlu_perhatian_pdf.maks}.`));
  }
  for (const [kunci, nilai] of [["ambang_tercapai_karakter", a.ambang_tercapai_karakter], ["tahan_pdf.proporsi_dinilai_kurang_dari", a.tahan_pdf.proporsi_dinilai_kurang_dari]]) {
    if (typeof nilai !== "number" || nilai < 0 || nilai > 1) galat.push(isu("aturan_tidak_sah", `${kunci} wajib pecahan 0 sampai 1.`));
  }
  for (const [kunci, nilai] of [["badge.perlu_perhatian_di_bawah_persen", a.badge.perlu_perhatian_di_bawah_persen], ["ambang_warna_bar_dashboard", a.ambang_warna_bar_dashboard]]) {
    if (!Number.isInteger(nilai) || nilai < 0 || nilai > 100) galat.push(isu("aturan_tidak_sah", `${kunci} wajib bilangan bulat 0 sampai 100.`));
  }
  if (!Number.isInteger(a.per_halaman_dashboard) || a.per_halaman_dashboard < 1) galat.push(isu("aturan_tidak_sah", "per_halaman_dashboard wajib bilangan bulat positif."));
  if (a.pembulatan.cara !== "half_up") galat.push(isu("aturan_tidak_sah", "Pembulatan hanya half_up."));

  // Tindak lanjut
  const tl = t.tindak_lanjut;
  if (!["perlu_perhatian", "semua"].includes(tl.untuk)) {
    galat.push(isu("tindak_lanjut_untuk_tidak_sah", "tindak_lanjut.untuk hanya perlu_perhatian atau semua."));
  }
  if (tl.aktif && !dalamRentang(tl.jumlah_tahap, BATAS.jumlah_tahap)) {
    galat.push(isu("batas_jumlah_tahap", `jumlah_tahap wajib ${BATAS.jumlah_tahap.min} sampai ${BATAS.jumlah_tahap.maks}.`));
  }
  const sumberTl = t.sumber.tindak_lanjut;
  if (tl.aktif && sumberTl?.jalur === "xlsx") {
    if ((sumberTl.kolom?.tahap ?? []).length !== tl.jumlah_tahap) {
      galat.push(isu("tahap_kolom_tidak_cocok", "Jumlah kolom tahap di sheet tidak sama dengan jumlah_tahap."));
    }
    for (const x of tingkatTindakLanjut(t)) {
      if (!x.label_sumber) galat.push(isu("tingkat_tanpa_label_sumber", `Tingkat ${x.kode} tanpa label_sumber untuk sheet tindak lanjut.`, { kode: x.kode }));
    }
    if (sumberTl.saring != null) {
      const nilai = [sumberTl.saring.nilai].flat().filter((v) => String(v ?? "").trim());
      if (!String(sumberTl.saring.kolom ?? "").trim() || !nilai.length) {
        galat.push(isu("saring_tindak_lanjut_tidak_sah", "Saringan sheet tindak lanjut wajib menyebut kolom dan paling sedikit satu nilai."));
      }
    }
  }
  if (![undefined, "persen_tampil_tertinggi_kelas", "tidak_ada"].includes(t.aturan.badge?.terbaik)) {
    galat.push(isu("badge_terbaik_tidak_sah", "aturan.badge.terbaik hanya persen_tampil_tertinggi_kelas atau tidak_ada."));
  }

  // Tampilan dan WhatsApp (C9)
  const wajib = t.tampilan.placeholder_wa_wajib ?? [];
  if (wajib.some((p) => !PLACEHOLDER_WA.includes(p))) galat.push(isu("placeholder_wa_tidak_sah", "placeholder_wa_wajib memuat placeholder yang tidak dikenal."));
  if (!wajib.includes(PLACEHOLDER_WA_SELALU)) galat.push(isu("placeholder_wa_tidak_sah", `placeholder_wa_wajib wajib memuat ${PLACEHOLDER_WA_SELALU}.`));
  const pesan = String(t.tampilan.pesan_wa_bawaan ?? "");
  for (const p of PLACEHOLDER_WA) {
    if (!pesan.includes(p)) galat.push(isu("pesan_wa_placeholder_hilang", `Pesan WhatsApp bawaan tidak memuat ${p}.`, { kolom: p }));
  }
  for (const p of PLACEHOLDER_WA_TERLARANG) {
    if (pesan.includes(p)) galat.push(isu("pesan_wa_placeholder_terlarang", `Pesan WhatsApp bawaan memuat ${p}.`, { kolom: p }));
  }
  if (!String(t.tampilan.nama_berkas_pdf ?? "").includes("{nama}")) {
    peringatan.push(isu("nama_berkas_tanpa_nama", "nama_berkas_pdf tidak memuat {nama}; semua berkas akan bernama sama."));
  }
  return { galat, peringatan };
}

/**
 * Template untuk tampilan (rapor web, dashboard, PDF): tanpa sumber, sidik, dan id kolom.
 * Disimpan sebagai nir_periode.template_tampil. pesan_wa_bawaan dipindah ke akar supaya fungsi
 * publik bisa membuangnya sebelum dikirim ke orang tua.
 */
export function templateTampil(template) {
  const t = normalisasiTemplate(template);
  const { pesan_wa_bawaan: pesan, ...tampilan } = t.tampilan;
  return {
    skema: t.skema,
    kode: t.kode,
    versi: t.versi,
    nama: t.nama,
    instrumen: salin(t.instrumen),
    skala: salin(t.skala),
    tindak_lanjut: { aktif: !!t.tindak_lanjut.aktif, jumlah_tahap: t.tindak_lanjut.jumlah_tahap },
    aturan: {
      ambang_warna_bar_dashboard: t.aturan.ambang_warna_bar_dashboard,
      per_halaman_dashboard: t.aturan.per_halaman_dashboard,
      pembulatan: salin(t.aturan.pembulatan),
      top_n: t.aturan.top_n,
      maks_perlu_perhatian_pdf: t.aturan.maks_perlu_perhatian_pdf,
    },
    tampilan: salin(tampilan),
    pesan_wa_bawaan: pesan ?? "",
    placeholder_wa_wajib: [...(t.tampilan.placeholder_wa_wajib ?? [])],
  };
}
