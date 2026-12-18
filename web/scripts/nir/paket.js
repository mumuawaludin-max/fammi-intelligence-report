// Pembaca "paket data" rapor karakter per sekolah (laporan_karakter.json + csv/ + tindak_lanjut/),
// bentuk keluaran skrip olahan tim konten untuk sekolah yang rubriknya berbeda dari SMA Telkom
// Bandung (pertama: PAUD dengan rubrik KB-TK A dan TK B, 2026-12-17). Murni: tanpa berkas, tanpa
// jaringan; CLI seed-paket.mjs yang membaca folder. Paket berisi nama siswa dan hanya boleh ada di
// web/nir-data-lokal/ (gitignored).
//
// Satu kelompok_rubrik paket menjadi satu template NIR. Template diturunkan dari template Telkom
// (skala empat tingkat + Belum Dinilai, aturan, tampilan, pesan WhatsApp) dengan instrumen, kolom
// CSV, jenjang, dan sumber tindak lanjut milik paket. Aturan paket yang berbeda dari template dasar
// ditolak, bukan diam-diam ditimpa.

import { sumberDokumenCsv } from "../../src/pages/nir/lib/csv.js";
import { kunciKelas } from "../../src/pages/nir/lib/kelas.js";
import { gabungWaliKelas } from "../../src/pages/nir/lib/teks.js";

const ATURAN_KELAS = { buang_teks: [], pemisah: "[\\s\\-]+", sinonim: {}, huruf_besar: true, token_pertama_wajib_jenjang: false };
const KOLOM_TL = { indikator: "Kode Indikator", kategori: "Kategori", tahap: ["Tahap 1", "Tahap 2", "Tahap 3"] };

const KOLOM_RUBRIK = "Kelompok Rubrik";

const escRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Id kelompok rubrik untuk paket berskema SMA yang hanya punya satu rubrik. */
export const ID_RUBRIK_TUNGGAL = "UTAMA";

/**
 * Paket berskema SMA Telkom Bandung (TK Telkom Makassar 2026-12-17: `rubrik` dan `karakter` di
 * tingkat atas, tanpa `kelompok_rubrik`) dijadikan satu kelompok rubrik bertanda `tunggal` yang
 * memuat semua kelas, supaya fungsi lain di berkas ini tidak berubah. Paket yang sudah punya
 * `kelompok_rubrik` dikembalikan apa adanya.
 */
export function satukanRubrikTunggal(paket) {
  if (Array.isArray(paket.kelompok_rubrik) || !paket.rubrik || !Array.isArray(paket.karakter)) return paket;
  const { rubrik, karakter, ...sisa } = paket;
  return {
    ...sisa,
    kelompok_rubrik: [{ id: ID_RUBRIK_TUNGGAL, nama: null, tunggal: true, kelas: (paket.kelas ?? []).map((k) => k.kelas), karakter, rubrik }],
    siswa: (paket.siswa ?? []).map((s) => ({ ...s, kelompok_rubrik: ID_RUBRIK_TUNGGAL })),
  };
}

/**
 * Paket satu lembaga dengan beberapa sekolah (bentuk Ashfiya 2026-12-17: `sekolah` berupa larik,
 * kelas dan siswa membawa `sekolah_id`, wali kelas berupa larik) dipecah menjadi satu paket per
 * sekolah dalam bentuk lama (`sekolah` teks, `kepala_sekolah` di tingkat atas), supaya fungsi lain
 * di berkas ini tidak berubah. Paket bentuk lama dikembalikan apa adanya sebagai satu-satunya isi.
 * @returns {Array<{ id: string|null, paket: object }>}
 */
export function pecahPaketSekolah(paketMasuk) {
  const paket = satukanRubrikTunggal(paketMasuk);
  if (!Array.isArray(paket.sekolah)) return [{ id: null, paket }];
  const kelasSekolah = (kelas) => (paket.kelas ?? []).find((k) => k.kelas === kelas)?.sekolah_id;
  return paket.sekolah.map((s) => {
    const rubrik = (paket.kelompok_rubrik ?? []).filter((r) => s.kelompok_rubrik?.includes(r.id));
    for (const r of rubrik) {
      const lain = r.kelas.filter((k) => kelasSekolah(k) !== s.id);
      if (lain.length) throw new Error(`Rubrik ${r.id} memuat kelas sekolah lain: ${lain.join(", ")}.`);
    }
    return {
      id: s.id,
      paket: {
        sekolah: s.nama,
        kepala_sekolah: s.kepala_sekolah,
        periode: paket.periode,
        tempat: paket.tempat,
        tanggal: paket.tanggal,
        aturan: paket.aturan,
        kelompok_rubrik: rubrik,
        kelas: (paket.kelas ?? []).filter((k) => k.sekolah_id === s.id)
          .map((k) => ({ ...k, wali_kelas: Array.isArray(k.wali_kelas) ? gabungWaliKelas(k.wali_kelas) : k.wali_kelas })),
        siswa: (paket.siswa ?? []).filter((x) => x.sekolah_id === s.id),
      },
    };
  });
}

/** Slug kode template: huruf kecil, angka, dan '-' (check constraint nir_template.kode). */
export function slugKode(teks) {
  return String(teks ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Nama berkas CSV satu kelas di folder csv/ paket: "TK A" -> "TK_A.csv". */
export const berkasCsvKelas = (kelas) => `${String(kelas).trim().replace(/\s+/g, "_")}.csv`;

/** Kunci kelas NIR dari label kelas paket ("TK A" -> "TK|A"). */
export const kunciKelasPaket = (kelas) => kunciKelas(kelas, ATURAN_KELAS);

/**
 * Periksa aturan paket terhadap template dasar. Galat bila paket memakai ambang atau nilai skala
 * yang tidak sama, karena template turunan memakai aturan template dasar apa adanya.
 */
export function periksaAturanPaket(paket, dasar) {
  const a = paket.aturan ?? {};
  const galat = [];
  const bd = dasar.aturan ?? {};
  if (a.ambang_nilai_akhir_persen !== bd.badge?.perlu_perhatian_di_bawah_persen) galat.push(`ambang nilai akhir ${a.ambang_nilai_akhir_persen} berbeda dengan template dasar ${bd.badge?.perlu_perhatian_di_bawah_persen}`);
  if (a.ambang_tercapai !== bd.ambang_tercapai_karakter) galat.push(`ambang tercapai ${a.ambang_tercapai} berbeda dengan template dasar ${bd.ambang_tercapai_karakter}`);
  if (a.maks_perlu_perhatian_pdf !== bd.maks_perlu_perhatian_pdf) galat.push(`maks perlu perhatian PDF ${a.maks_perlu_perhatian_pdf} berbeda dengan template dasar ${bd.maks_perlu_perhatian_pdf}`);
  const label = new Map((dasar.skala?.tingkat ?? []).map((t) => [Number(t.nilai), t.label.toUpperCase()]));
  for (const [nilai, nama] of Object.entries(a.kategori ?? {})) {
    if (label.get(Number(nilai)) !== String(nama).toUpperCase()) galat.push(`kategori ${nilai} "${nama}" tidak ada di skala template dasar`);
  }
  return galat;
}

/**
 * Template NIR untuk satu kelompok rubrik paket.
 * @param {{ paket: object, rubrik: object, dasar: object, kodeAkun: string, judulCsv: Record<string, string[]>, versi?: number }} m
 *   judulCsv = judul kolom CSV per kelas, untuk memetakan kolom karakter ("K1 Bilingual").
 */
export function templateDariPaket({ paket, rubrik, dasar, kodeAkun, judulCsv, versi = 1, tindakLanjut = null }) {
  const galatAturan = periksaAturanPaket(paket, dasar);
  if (galatAturan.length) throw new Error(`Aturan paket tidak sama dengan template dasar: ${galatAturan.join("; ")}.`);
  const t = structuredClone(dasar);
  delete t.sidik_formula;
  // Rubrik tunggal (paket skema SMA): kode template = kode akun, nama tanpa keterangan rubrik.
  t.kode = rubrik.tunggal ? kodeAkun : `${kodeAkun}-${slugKode(rubrik.id)}`;
  // Versi baru dipakai bila versi sebelumnya sudah tertanam dengan isi lain (--versi-template).
  t.versi = versi;
  t.nama = rubrik.tunggal ? `Rapor Karakter ${paket.sekolah}` : `Rapor Karakter ${paket.sekolah} (${rubrik.nama})`;
  // Rubrik kebutuhan khusus berbagi kelas dengan rubrik reguler tetapi ditarik sebagai periode sendiri,
  // jadi peringkat di dalamnya hanya antaranak ABK. Badge Terbaik dimatikan; bandingkanDenganPaket
  // tetap memastikan paket juga tidak memberi Terbaik kepada siswanya.
  if (rubrik.kebutuhan_khusus) t.aturan.badge = { ...t.aturan.badge, terbaik: "tidak_ada" };
  // Paket boleh menyatakan indikator belum dinilai tidak ikut rata-rata (SMP Telkom Bandung,
  // keputusan pemilik produk 2026-12-18); tanpa pernyataan itu aturan template dasar yang berlaku.
  const belumDalamRata = paket.aturan?.belum_dinilai_dalam_rata;
  if (belumDalamRata != null) {
    if (!["nol", "abaikan"].includes(belumDalamRata)) throw new Error(`aturan.belum_dinilai_dalam_rata paket "${belumDalamRata}" tidak dikenal (nol atau abaikan).`);
    t.aturan.belum_dinilai_dalam_rata = belumDalamRata;
  }
  t.catatan = rubrik.tunggal
    ? `Diturunkan dari paket data ${paket.sekolah} ${paket.periode}, satu rubrik untuk semua kelas. Tanpa data siswa.`
    : `Diturunkan dari paket data ${paket.sekolah} ${paket.periode}, kelompok rubrik ${rubrik.id}. Tanpa data siswa.`;

  t.instrumen = {
    karakter: rubrik.karakter.map((k) => {
      const indikator = Object.entries(rubrik.rubrik)
        .filter(([kode]) => kode.startsWith(`${k.kode}P`))
        .map(([kode, teks]) => ({ kode, teks: String(teks).trim() }));
      if (indikator.length !== k.jumlah_indikator) throw new Error(`Rubrik ${rubrik.id} karakter ${k.kode}: ${indikator.length} indikator, paket menyebut ${k.jumlah_indikator}.`);
      return { kode: k.kode, nama: k.nama, nama_sumber: k.nama, indikator };
    }),
  };

  // Kolom CSV: judul karakter dicari di semua CSV kelas rubrik ini dan wajib sama.
  const kolomKarakter = {};
  for (const k of rubrik.karakter) {
    const judul = new Set(rubrik.kelas.map((kelas) => (judulCsv[kelas] ?? []).find((j) => j === `${k.kode} ${k.nama}` || j.startsWith(`${k.kode} `))));
    if (judul.size !== 1 || judul.has(undefined)) throw new Error(`Kolom karakter ${k.kode} tidak ditemukan sama di semua CSV rubrik ${rubrik.id}.`);
    kolomKarakter[k.kode] = { id: null, judul: [...judul][0] };
  }
  const kolomIndikator = {};
  for (const k of t.instrumen.karakter) for (const i of k.indikator) kolomIndikator[i.kode] = { id: null, judul: i.kode };

  // Jenjang mencakup SEMUA kelas sekolah (lintas rubrik) supaya kenaikan kelas antarrubrik (TK A ke
  // TK B) tetap terbaca urut di pencocokan identitas. Paket yang menyebut jenjang per kelas (Ashfiya:
  // "Kelompok Imam Bukhari" = TK B) memakai peta kelas ke jenjang; paket lama memakai kelas utuh.
  const semuaKelas = (paket.kelas ?? []).map((k) => kunciKelasPaket(k.kelas));
  const pakaiPeta = (paket.kelas ?? []).length > 0 && paket.kelas.every((k) => k.jenjang);
  const peta = pakaiPeta ? Object.fromEntries(paket.kelas.map((k) => [kunciKelasPaket(k.kelas), kunciKelasPaket(k.jenjang)])) : null;
  const urutanJenjang = pakaiPeta ? [...new Set(Object.values(peta))] : semuaKelas;
  t.sumber = {
    jalur: ["csv"],
    tabel_siswa: null,
    kolom: { nama: { id: null, judul: "Nama" }, kelas: { id: null, judul: "Kelas" }, jenjang: null, nilai_akhir: { id: null, judul: "GRAND PERSEN" }, karakter: kolomKarakter, indikator: kolomIndikator },
    format_nilai: "otomatis",
    jenjang: pakaiPeta
      ? { cara: "peta_kelas", peta, urutan: urutanJenjang }
      : { cara: "pola_kelas", pola: [`^(?<jenjang>${semuaKelas.map(escRegex).join("|")})$`], urutan: semuaKelas },
    kelas: { ...ATURAN_KELAS },
    nama_siswa: { kunci: ["trim", "spasi_tunggal", "huruf_besar", "apostrof_lurus"], tampil: "title_case" },
    kelengkapan: { jalur: "cms" },
    // Bawaan: sheet "Tindak Lanjut" berkolom sama dengan CSV tindak_lanjut/ paket. tindakLanjut diisi
    // bila master ditarik dari spreadsheet tim konten (tab dan saringan Kelas milik rubrik ini).
    tindak_lanjut: tindakLanjut ? structuredClone(tindakLanjut) : { jalur: "xlsx", sheet: "Tindak Lanjut", kolom: { ...KOLOM_TL, tahap: [...KOLOM_TL.tahap] }, cocok_indikator: "kode", awalan_tahap: null, awalan_wajib: false },
    tabel_setup: null,
  };
  return t;
}

/** Kelengkapan periode untuk kelas-kelas rubrik (atau semua kelas paket bila rubrik null). */
export function kelengkapanDariPaket(paket, rubrik = null) {
  const kelas = (paket.kelas ?? []).filter((k) => !rubrik || rubrik.kelas.includes(k.kelas));
  return {
    periode: { label: paket.periode, tempat: paket.tempat, tanggal: paket.tanggal, kepala_sekolah: paket.kepala_sekolah },
    kelas: kelas.map((k) => ({ kunci: kunciKelasPaket(k.kelas), label: k.kelas, wali_kelas: Array.isArray(k.wali_kelas) ? gabungWaliKelas(k.wali_kelas) : k.wali_kelas })),
  };
}

/**
 * Sumber penarikan CSV untuk satu rubrik. csvPerKelas = { "TK A": "<isi CSV>" }. Bila CSV punya
 * kolom "Kelompok Rubrik" (satu kelas berisi dua rubrik, mis. reguler dan ABK), hanya baris rubrik
 * ini yang dipakai.
 */
export function sumberDariPaket(paket, rubrik, csvPerKelas) {
  const dokumen = rubrik.kelas.map((kelas) => {
    const teks = csvPerKelas[kelas];
    if (typeof teks !== "string") throw new Error(`CSV kelas ${kelas} tidak ada (${berkasCsvKelas(kelas)}).`);
    const d = sumberDokumenCsv(teks.replace(/^\uFEFF/, ""), berkasCsvKelas(kelas));
    if (!d.kolom.some((k) => k.judul === KOLOM_RUBRIK)) return d;
    const pakai = d.baris.map((b) => String(b[KOLOM_RUBRIK] ?? "").trim() === rubrik.id);
    const saring = (xs) => (Array.isArray(xs) && xs.length === pakai.length ? xs.filter((_, i) => pakai[i]) : xs);
    return { ...d, baris: saring(d.baris), nomor_baris: saring(d.nomor_baris), jumlah_sel: saring(d.jumlah_sel) };
  });
  return { jalur: "csv", dokumen, kelengkapan: kelengkapanDariPaket(paket, rubrik) };
}

/**
 * Kode dan label periode satu rubrik: "2026-11-kbtka", "November 2026 KB dan TK A". Rubrik tunggal
 * memakai periode biasa tanpa akhiran: "2026-11", "November 2026".
 */
export function periodeRubrik(paket, rubrik, kodeBulan) {
  if (rubrik.tunggal) return { kode: kodeBulan, label: String(paket.periode).slice(0, 60) };
  return { kode: `${kodeBulan}-${slugKode(rubrik.id).replace(/-/g, "")}`, label: `${paket.periode} ${rubrik.nama}`.slice(0, 60) };
}

/**
 * Cari tab dan nilai Kelas di spreadsheet master tindak lanjut tim konten yang memuat SEMUA indikator
 * template (teks persis, spasi dirapikan). Spreadsheet itu berisi satu tab per sekolah dan satu tab
 * bisa memuat beberapa rubrik yang dibedakan kolom Kelas. Galat bila tidak ada atau lebih dari satu
 * kandidat, supaya tindak lanjut tidak pernah diambil dari rubrik lain.
 * @param {Array<{nama: string, baris: object[]}>} tab
 * @param {object} template  template dengan instrumen terisi
 * @param {object} cfg  konfigurasi sumber.tindak_lanjut berkolom judul (kolom.indikator, kolom kelas)
 * @returns {{ sheet: string, kelas: string }}
 */
export function cocokkanTabRubrik(tab, template, cfg, kolomKelas = "Kelas", namaSekolah = null) {
  const rapi = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
  const wajib = template.instrumen.karakter.flatMap((k) => k.indikator.map((i) => rapi(i.teks)));
  const kandidat = [];
  for (const { nama, baris } of tab) {
    const perKelas = new Map();
    for (const b of baris) {
      const kelas = rapi(b[kolomKelas]);
      if (!kelas) continue;
      if (!perKelas.has(kelas)) perKelas.set(kelas, new Set());
      perKelas.get(kelas).add(rapi(b[cfg.kolom.indikator]));
    }
    for (const [kelas, teks] of perKelas) if (wajib.every((w) => teks.has(w))) kandidat.push({ sheet: nama, kelas });
  }
  // Beberapa sekolah memakai teks indikator yang sama persis (SMP Telkom Makassar, Padang, Bandung),
  // tetapi tindak lanjutnya ditulis per sekolah. Bila lebih dari satu tab cocok, yang dipakai hanya
  // tab yang namanya sama dengan nama sekolah; tanpa itu tetap galat.
  if (kandidat.length > 1 && namaSekolah) {
    const milikSekolah = kandidat.filter((k) => rapi(k.sheet).toLowerCase() === rapi(namaSekolah).toLowerCase());
    if (milikSekolah.length === 1) return milikSekolah[0];
  }
  if (kandidat.length !== 1) {
    const sebut = kandidat.map((k) => `"${k.sheet}" Kelas "${k.kelas}"`).join(", ") || "tidak ada";
    throw new Error(`Template ${template.kode}: tab tindak lanjut yang memuat ke-${wajib.length} indikatornya harus tepat satu, ditemukan: ${sebut}.`);
  }
  return kandidat[0];
}

/**
 * Bandingkan hasil mesin NIR dengan angka paket, per siswa. Mengembalikan jumlah selisih per bidang
 * (tanpa nama siswa), plus siswa paket yang tidak ditemukan di hasil mesin. Seed menolak jalan bila
 * ada selisih: angka di rapor wajib sama dengan hitungan sekolah.
 */
export function bandingkanDenganPaket(dataset, paket, rubrik) {
  const kunci = (n) => String(n ?? "").trim().replace(/\s+/g, " ").toUpperCase();
  const harap = new Map((paket.siswa ?? []).filter((s) => s.kelompok_rubrik === rubrik.id).map((s) => [`${kunciKelasPaket(s.kelas)}|${kunci(s.nama)}`, s]));
  const selisih = {};
  const tambah = (bidang) => { selisih[bidang] = (selisih[bidang] ?? 0) + 1; };
  let cocok = 0;
  for (const s of dataset.siswa ?? []) {
    const h = harap.get(`${s.kelas_kunci}|${kunci(s.nama_sumber)}`);
    if (!h) { tambah("tidak_ada_di_paket"); continue; }
    harap.delete(`${s.kelas_kunci}|${kunci(s.nama_sumber)}`);
    cocok++;
    const pasangan = {
      nilai_akhir_persen: [s.nilai_akhir_persen, h.nilai_akhir_persen],
      karakter_tercapai: [s.karakter_tercapai, h.karakter_tercapai],
      indikator_tercapai: [s.indikator_tercapai, h.indikator_tercapai],
      total_indikator: [s.total_indikator, h.total_indikator],
      jumlah_perlu_perhatian: [s.jumlah_perlu_perhatian, h.jumlah_perlu_perhatian],
      top_karakter: [(s.top_karakter ?? []).join(), (h.top3_karakter ?? []).join()],
      perlu_perhatian_pdf: [(s.perlu_perhatian_pdf ?? []).map((x) => x.kode ?? x).join(), (h.perlu_perhatian_top3 ?? []).join()],
      berita_baik: [s.berita_baik ?? "", h.berita_baik ?? ""],
      badge_terbaik: [!!s.badge_terbaik, !!h.badge_terbaik],
      badge_perlu_perhatian: [!!s.badge_perlu_perhatian, !!h.badge_perlu_perhatian],
      belum_lengkap: [!!s.penilaian_belum_lengkap, !!h.penilaian_belum_lengkap],
    };
    for (const [bidang, [a, b]] of Object.entries(pasangan)) if (String(a) !== String(b)) tambah(bidang);
  }
  if (harap.size) selisih.tidak_ada_di_mesin = harap.size;
  return { cocok, selisih };
}
