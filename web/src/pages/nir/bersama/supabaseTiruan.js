// Supabase tiruan di memori untuk pratinjau dev (?preview=nir-*) dan uji modul New Intelligence
// Report (arsitektur.md 8.4). Meniru bagian klien supabase-js yang dipakai modul ini:
//   - from(tabel).select/insert/upsert/update/delete dengan saringan, urutan, embed, single;
//   - rpc() untuk semua fungsi nir_* di migration 20261216120000_nir_fungsi.sql, dengan kode galat
//     `nir:<kode>` dan bentuk jawaban yang sama;
//   - functions.invoke() untuk Edge Function (nir-superhuman lewat penangan dari pemanggil,
//     create-user lewat penangan bawaan);
//   - auth minimal (getSession, getUser, onAuthStateChange, signOut).
//
// Yang ditiru dari database: grant kolom per tabel (K17), policy RLS Admin Fammi dan wali kelas
// (helper nir_kelas_saya, nir_murid_saya, dst.), trigger penjaga (template, periode terbit,
// token, tindak lanjut), CHECK, NOT NULL, UNIQUE, dan FK utama. Galat dikembalikan dalam bentuk
// PostgrestError ({ message, code, details, hint }) seperti supabase-js, tidak dilempar.
//
// Berkas ini tidak memuat data dan tidak mengimpor fixture: isi awal diberikan pemanggil
// (berkas *Preview atau uji), biasanya lewat semaiTiruan.js. Hanya untuk dev dan uji; jangan
// diimpor dari jalur produksi.

import { POLA_TOKEN } from "../lib/kontrak.js";
import { logoAman } from "./tautan.js";

// ── Skema ────────────────────────────────────────────────────────────────────────────────────

const UUID = Symbol("uuid");
const SEKARANG = Symbol("sekarang");

/** Kolom per tabel beserta nilai bawaan (UUID/SEKARANG = dibangkitkan, undefined = null). */
const KOLOM = {
  nir_template: { id: UUID, kode: null, versi: null, nama: null, status: "draf", isi: null, catatan: null, dibuat_oleh: null, dibuat_pada: SEKARANG, diperbarui_pada: SEKARANG, diaktifkan_pada: null },
  nir_sekolah: { school_id: null, template_kode: null, template_versi: null, kode_akun: null, identitas: {}, kelengkapan_bawaan: {}, wali_kelas: {}, tren_perkembangan: false, dibuat_pada: SEKARANG, diperbarui_pada: SEKARANG },
  nir_periode: { id: UUID, school_id: null, kode: null, label: null, tanggal_acuan: null, status: "draf", template_kode: null, template_versi: null, template_tampil: null, identitas: null, tempat: null, tanggal: null, kepala_sekolah: null, muat_id: null, draf_lengkap: false, jumlah_siswa: null, jumlah_kelas: null, terbit_pada: null, terbit_oleh: null, dibuat_pada: SEKARANG, diperbarui_pada: SEKARANG },
  nir_periode_admin: { periode_id: null, template: null, sumber: null, sidik_formula_hasil: null, validasi: null, ringkasan: null, identitas_keputusan: [], kelengkapan: null, diperbarui_pada: SEKARANG },
  nir_kelas: { id: UUID, periode_id: null, school_id: null, kelas_kunci: null, jenjang: null, label: null, urutan: null, wali_kelas_nama: null, walas_kunci: null, walas_profile_id: null, ringkasan: null, muat_id: null },
  nir_murid: { id: UUID, school_id: null, kunci_nama: null, nama: null, token: null, token_dibuat_pada: SEKARANG, aktif: true, nonaktif_alasan: null, nonaktif_pada: null, muat_id: null, dibuat_pada: SEKARANG },
  nir_murid_alias: { id: UUID, murid_id: null, school_id: null, kunci_nama: null, cara: null, periode_id: null, dibuat_oleh: null, dibuat_pada: SEKARANG },
  nir_siswa_periode: { periode_id: null, murid_id: null, kelas_id: null, school_id: null, kunci_sumber: null, no: null, data: null, pdf_ditahan: false, alasan_tahan: null, muat_id: null, diperbarui_pada: SEKARANG },
  nir_tindak_lanjut: { id: UUID, template_kode: null, school_id: null, indikator: null, kategori: null, versi: null, tahap: null, status: "menunggu_persetujuan", sumber: null, catatan_peninjau: null, dibuat_oleh: null, dibuat_pada: SEKARANG, ditinjau_oleh: null, ditinjau_pada: null, diganti_pada: null },
  nir_template_wa: { profile_id: null, isi: null, diperbarui_pada: SEKARANG },
  nir_ttd_walas: { profile_id: null, gambar: null, diperbarui_pada: SEKARANG },
  nir_kepsek: { school_id: null, profile_id: null, username: null, ttd: null, diperbarui_pada: SEKARANG },
  nir_sumber_sheet: { template_kode: null, cakupan: null, sheet_id: null, ditarik_pada: null, diperbarui_pada: SEKARANG },
  nir_akses_log: { id: null, waktu: SEKARANG, jenis: null, klien: null, school_id: null, murid_id: null, periode_id: null, pelaku: null },
  nir_rahasia: { id: true, pepper: null },
  profiles: { id: UUID, username: null, nama: null, peran: null, school_id: null, cakupan: null, murid_id: null },
  schools: { id: null, nama: null, logo_url: null },
  school_modules: { school_id: null, modul: null, aktif: true },
};

export const TABEL_TIRUAN = Object.freeze(Object.keys(KOLOM));

const KUNCI_UTAMA = {
  nir_template: ["id"], nir_sekolah: ["school_id"], nir_periode: ["id"], nir_periode_admin: ["periode_id"],
  nir_kelas: ["id"], nir_murid: ["id"], nir_murid_alias: ["id"], nir_siswa_periode: ["periode_id", "murid_id"],
  nir_tindak_lanjut: ["id"], nir_template_wa: ["profile_id"], nir_ttd_walas: ["profile_id"], nir_kepsek: ["school_id"], nir_sumber_sheet: ["template_kode", "cakupan"], nir_akses_log: ["id"], nir_rahasia: ["id"],
  profiles: ["id"], schools: ["id"], school_modules: ["school_id", "modul"],
};

/** Unik tambahan: [nama, kolom[], saring?]. */
const UNIK = {
  nir_template: [["nir_template_kode_versi_key", ["kode", "versi"]]],
  nir_sekolah: [["nir_sekolah_kode_akun_key", ["kode_akun"]]],
  nir_periode: [["nir_periode_school_id_kode_key", ["school_id", "kode"]], ["nir_periode_muat_unik", ["muat_id"]]],
  nir_kelas: [["nir_kelas_periode_id_kelas_kunci_key", ["periode_id", "kelas_kunci"]]],
  nir_murid: [["nir_murid_token_key", ["token"]]],
  nir_murid_alias: [["nir_murid_alias_school_id_kunci_nama_murid_id_key", ["school_id", "kunci_nama", "murid_id"]]],
  nir_siswa_periode: [["nir_siswa_periode_periode_id_kunci_sumber_key", ["periode_id", "kunci_sumber"]]],
  nir_tindak_lanjut: [
    ["nir_tl_versi_unik", ["template_kode", "school_id*", "indikator", "kategori", "versi"]],
    ["nir_tl_satu_disetujui", ["template_kode", "school_id*", "indikator", "kategori"], (b) => b.status === "disetujui"],
  ],
};

const WAJIB = {
  nir_template: ["id", "kode", "versi", "nama", "status", "isi"],
  nir_sekolah: ["school_id", "template_kode", "template_versi", "kode_akun", "identitas", "kelengkapan_bawaan", "wali_kelas", "tren_perkembangan"],
  nir_periode: ["id", "school_id", "kode", "label", "tanggal_acuan", "status", "template_kode", "template_versi", "template_tampil", "identitas", "tempat", "tanggal", "kepala_sekolah", "draf_lengkap"],
  nir_periode_admin: ["periode_id", "template", "sumber", "sidik_formula_hasil", "validasi", "ringkasan", "identitas_keputusan", "kelengkapan"],
  nir_kelas: ["id", "periode_id", "school_id", "kelas_kunci", "jenjang", "label", "urutan", "wali_kelas_nama", "walas_kunci", "ringkasan", "muat_id"],
  nir_murid: ["id", "school_id", "kunci_nama", "nama", "token", "aktif"],
  nir_murid_alias: ["id", "murid_id", "school_id", "kunci_nama", "cara"],
  nir_siswa_periode: ["periode_id", "murid_id", "kelas_id", "school_id", "kunci_sumber", "no", "data", "pdf_ditahan", "muat_id"],
  nir_tindak_lanjut: ["id", "template_kode", "indikator", "kategori", "versi", "tahap", "status", "sumber"],
  nir_template_wa: ["profile_id", "isi"],
  nir_ttd_walas: ["profile_id", "gambar"],
  nir_kepsek: ["school_id"],
  nir_sumber_sheet: ["template_kode", "cakupan", "sheet_id"],
  nir_akses_log: ["id", "jenis"],
  profiles: ["id"], schools: ["id"], school_modules: ["school_id", "modul", "aktif"],
};

const panjangAntara = (v, min, maks) => typeof v === "string" && v.length >= min && v.length <= maks;
const trimAntara = (v, min, maks) => typeof v === "string" && panjangAntara(v.trim(), min, maks);
const objek = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
/** Padanan nir_nama_sah (migration 20261217120000). */
function namaSah(teks) {
  const v = String(teks ?? "").trim().replace(/\s+/g, " ");
  if (v.length < 1 || v.length > 80 || v.includes(";") || /\s&\s/.test(v) || /[<>]/.test(v)) angkat("nir:nama_tidak_sah");
  return v;
}
/** Padanan nir_kunci_walas (migration 20261217120000). */
function kunciWalasSql(teks) {
  const pertama = String(teks ?? "").split(";")[0].trim().split(",")[0];
  return pertama.trim().replace(/\s+/g, " ").replace(/[\u2019\u2018]/g, "'").toUpperCase();
}
const pesanWaSah = (isi) => typeof isi === "string" && isi.includes("[LINK_LAPORAN]") && isi.includes("[NAMA_SISWA]") && !/\[(USERNAME|PASSWORD)\]/.test(isi);

/** CHECK per tabel: [nama constraint, (baris) => boolean]. */
const CEK = {
  nir_template: [
    ["nir_template_kode_check", (b) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(b.kode) && b.kode.length <= 60],
    ["nir_template_versi_check", (b) => Number(b.versi) >= 1],
    ["nir_template_nama_check", (b) => trimAntara(b.nama, 1, 120)],
    ["nir_template_status_check", (b) => ["draf", "aktif", "arsip"].includes(b.status)],
    ["nir_template_isi_check", (b) => objek(b.isi) && b.isi.skema === "nir-template/1"],
    ["nir_template_check", (b) => b.isi?.kode === b.kode && String(b.isi?.versi) === String(b.versi)],
    ["nir_template_check1", (b) => pesanWaSah(b.isi?.tampilan?.pesan_wa_bawaan ?? "")],
    ["nir_template_catatan_check", (b) => b.catatan == null || b.catatan.length <= 2000],
  ],
  nir_sekolah: [
    ["nir_sekolah_kode_akun_check", (b) => /^[a-z0-9]{2,12}$/.test(b.kode_akun ?? "")],
    ["nir_sekolah_identitas_check", (b) => objek(b.identitas)],
    ["nir_sekolah_kelengkapan_bawaan_check", (b) => objek(b.kelengkapan_bawaan)],
    ["nir_sekolah_wali_kelas_check", (b) => objek(b.wali_kelas)],
  ],
  nir_periode: [
    ["nir_periode_kode_check", (b) => /^[0-9]{4}-[0-9]{2}(-[a-z0-9]+)?$/.test(b.kode ?? "")],
    ["nir_periode_label_check", (b) => trimAntara(b.label, 1, 60)],
    ["nir_periode_status_check", (b) => ["draf", "terbit"].includes(b.status)],
    ["nir_periode_template_tampil_check", (b) => objek(b.template_tampil)],
    ["nir_periode_identitas_check", (b) => objek(b.identitas)],
    ["nir_periode_tempat_check", (b) => trimAntara(b.tempat, 1, 60)],
    ["nir_periode_tanggal_check", (b) => trimAntara(b.tanggal, 1, 40)],
    ["nir_periode_kepala_sekolah_check", (b) => trimAntara(b.kepala_sekolah, 1, 80)],
    ["nir_periode_jumlah_check", (b) => (b.jumlah_siswa == null || b.jumlah_siswa >= 0) && (b.jumlah_kelas == null || b.jumlah_kelas >= 0)],
    ["nir_periode_check", (b) => b.status === "draf" || (b.draf_lengkap === true && b.terbit_pada != null)],
  ],
  nir_kelas: [
    ["nir_kelas_kelas_kunci_check", (b) => panjangAntara(b.kelas_kunci, 1, 80)],
    ["nir_kelas_jenjang_check", (b) => panjangAntara(b.jenjang, 1, 20)],
    ["nir_kelas_label_check", (b) => panjangAntara(b.label, 1, 80)],
    ["nir_kelas_wali_kelas_nama_check", (b) => panjangAntara(b.wali_kelas_nama, 1, 170)],
    ["nir_kelas_ringkasan_check", (b) => objek(b.ringkasan)],
  ],
  nir_murid: [
    ["nir_murid_kunci_nama_check", (b) => panjangAntara(b.kunci_nama, 1, 120)],
    ["nir_murid_nama_check", (b) => panjangAntara(b.nama, 1, 120)],
    ["nir_murid_token_check", (b) => POLA_TOKEN.test(b.token ?? "")],
    ["nir_murid_nonaktif_alasan_check", (b) => b.nonaktif_alasan == null || ["lulus", "pindah", "lainnya"].includes(b.nonaktif_alasan)],
    ["nir_murid_check", (b) => b.aktif === true || b.nonaktif_pada != null],
  ],
  nir_murid_alias: [
    ["nir_murid_alias_kunci_nama_check", (b) => panjangAntara(b.kunci_nama, 1, 120)],
    ["nir_murid_alias_cara_check", (b) => ["konfirmasi_admin", "pindah_kelas_otomatis"].includes(b.cara)],
  ],
  nir_siswa_periode: [
    ["nir_siswa_periode_no_check", (b) => Number(b.no) >= 1],
    ["nir_siswa_periode_data_check", (b) => objek(b.data)],
    ["nir_siswa_periode_alasan_tahan_check", (b) => b.alasan_tahan == null || ["proporsi_dinilai", "tanpa_nilai_akhir", "manual"].includes(b.alasan_tahan)],
    ["nir_siswa_periode_check", (b) => b.pdf_ditahan === (b.alasan_tahan != null)],
  ],
  nir_tindak_lanjut: [
    ["nir_tindak_lanjut_indikator_check", (b) => panjangAntara(b.indikator, 1, 40)],
    ["nir_tindak_lanjut_kategori_check", (b) => panjangAntara(b.kategori, 1, 40)],
    ["nir_tindak_lanjut_versi_check", (b) => Number(b.versi) >= 1],
    ["nir_tindak_lanjut_tahap_check", (b) => Array.isArray(b.tahap) && b.tahap.length >= 1 && b.tahap.length <= 5],
    ["nir_tindak_lanjut_status_check", (b) => ["menunggu_persetujuan", "disetujui", "ditolak", "diganti"].includes(b.status)],
    ["nir_tindak_lanjut_sumber_check", (b) => ["xlsx", "cms"].includes(b.sumber)],
    ["nir_tindak_lanjut_catatan_peninjau_check", (b) => b.catatan_peninjau == null || b.catatan_peninjau.length <= 1000],
  ],
  nir_template_wa: [
    ["nir_template_wa_isi_check", (b) => panjangAntara(b.isi, 1, 2000) && pesanWaSah(b.isi)],
  ],
  nir_ttd_walas: [
    ["nir_ttd_walas_gambar_check", (b) => panjangAntara(b.gambar, 100, 200000) && b.gambar.startsWith("data:image/png;base64,") && /^[A-Za-z0-9+/]+={0,2}$/.test(b.gambar.slice(22))],
  ],
  nir_sumber_sheet: [
    ["nir_sumber_sheet_cakupan_check", (b) => /^[A-Za-z0-9_-]{1,64}$/.test(b.cakupan)],
    ["nir_sumber_sheet_sheet_id_check", (b) => /^[A-Za-z0-9_-]{25,100}$/.test(b.sheet_id)],
  ],
  nir_kepsek: [
    ["nir_kepsek_ttd_check", (b) => b.ttd == null || (panjangAntara(b.ttd, 100, 200000) && b.ttd.startsWith("data:image/png;base64,") && /^[A-Za-z0-9+/]+={0,2}$/.test(b.ttd.slice(22)))],
  ],
  nir_akses_log: [
    ["nir_akses_log_jenis_check", (b) => ["buka_ok", "buka_gagal", "ganti_token", "murid_aktif", "murid_nonaktif", "terbit", "tarik_terbit"].includes(b.jenis)],
  ],
};

/** FK yang diperiksa saat tulis: [nama, kolom anak[], tabel induk, kolom induk[]]. */
const FK = {
  nir_sekolah: [["nir_sekolah_school_id_fkey", ["school_id"], "schools", ["id"]], ["nir_sekolah_template_fkey", ["template_kode", "template_versi"], "nir_template", ["kode", "versi"]]],
  nir_periode: [["nir_periode_school_id_fkey", ["school_id"], "nir_sekolah", ["school_id"]], ["nir_periode_template_fkey", ["template_kode", "template_versi"], "nir_template", ["kode", "versi"]]],
  nir_periode_admin: [["nir_periode_admin_periode_id_fkey", ["periode_id"], "nir_periode", ["id"]]],
  nir_kelas: [["nir_kelas_periode_id_school_id_fkey", ["periode_id", "school_id"], "nir_periode", ["id", "school_id"]]],
  nir_murid: [["nir_murid_school_id_fkey", ["school_id"], "nir_sekolah", ["school_id"]]],
  nir_murid_alias: [["nir_murid_alias_murid_id_school_id_fkey", ["murid_id", "school_id"], "nir_murid", ["id", "school_id"]]],
  nir_siswa_periode: [
    ["nir_siswa_periode_kelas_id_periode_id_fkey", ["kelas_id", "periode_id"], "nir_kelas", ["id", "periode_id"]],
    ["nir_siswa_periode_periode_id_school_id_fkey", ["periode_id", "school_id"], "nir_periode", ["id", "school_id"]],
    ["nir_siswa_periode_murid_id_school_id_fkey", ["murid_id", "school_id"], "nir_murid", ["id", "school_id"]],
  ],
  nir_tindak_lanjut: [["nir_tindak_lanjut_school_id_fkey", ["school_id"], "nir_sekolah", ["school_id"]]],
  nir_template_wa: [["nir_template_wa_profile_id_fkey", ["profile_id"], "profiles", ["id"]]],
  nir_ttd_walas: [["nir_ttd_walas_profile_id_fkey", ["profile_id"], "profiles", ["id"]]],
  nir_kepsek: [["nir_kepsek_school_id_fkey", ["school_id"], "nir_sekolah", ["school_id"]]],
};

/** Relasi untuk embed select `tabel(kolom)`: [anak, kolom anak, induk, kolom induk]. */
const RELASI = [
  ["nir_siswa_periode", "murid_id", "nir_murid", "id"],
  ["nir_siswa_periode", "kelas_id", "nir_kelas", "id"],
  ["nir_siswa_periode", "periode_id", "nir_periode", "id"],
  ["nir_kelas", "periode_id", "nir_periode", "id"],
  ["nir_periode_admin", "periode_id", "nir_periode", "id"],
  ["nir_periode", "school_id", "nir_sekolah", "school_id"],
  ["nir_murid", "school_id", "nir_sekolah", "school_id"],
  ["nir_murid_alias", "murid_id", "nir_murid", "id"],
  ["nir_sekolah", "school_id", "schools", "id"],
];

// Grant untuk role authenticated (anon tidak punya grant tabel apa pun). '*' = semua kolom.
// Disalin dari 20261216110000_nir_rls.sql bagian 3; tabel luar (profiles, schools,
// school_modules) disederhanakan: baca semua kolom, tulis hanya Admin Fammi.
const HAK = {
  nir_template: { select: "*", insert: "*", update: ["nama", "status", "isi", "catatan"], delete: true },
  nir_murid_alias: { select: "*", delete: true },
  nir_periode_admin: { select: "*", update: ["validasi", "identitas_keputusan"] },
  nir_sekolah: {
    select: "*",
    insert: ["school_id", "template_kode", "template_versi", "kode_akun", "identitas", "kelengkapan_bawaan", "tren_perkembangan"],
    update: ["template_kode", "template_versi", "kode_akun", "identitas", "kelengkapan_bawaan", "tren_perkembangan"],
  },
  nir_periode: {
    select: ["id", "school_id", "kode", "label", "tanggal_acuan", "status", "template_kode", "template_versi", "template_tampil", "identitas", "tempat", "tanggal", "kepala_sekolah", "muat_id", "draf_lengkap", "jumlah_siswa", "jumlah_kelas", "terbit_pada", "dibuat_pada", "diperbarui_pada"],
    delete: true,
  },
  nir_kelas: {
    select: ["id", "periode_id", "school_id", "kelas_kunci", "jenjang", "label", "urutan", "wali_kelas_nama", "walas_kunci", "walas_profile_id", "ringkasan", "muat_id"],
    update: ["label", "urutan", "wali_kelas_nama", "walas_kunci"],
  },
  nir_murid: {
    select: ["id", "school_id", "kunci_nama", "nama", "token", "token_dibuat_pada", "aktif", "nonaktif_alasan", "nonaktif_pada", "dibuat_pada"],
    update: ["nama"],
  },
  nir_siswa_periode: {
    select: ["periode_id", "murid_id", "kelas_id", "school_id", "kunci_sumber", "no", "data", "pdf_ditahan", "alasan_tahan", "muat_id", "diperbarui_pada"],
    update: ["pdf_ditahan", "alasan_tahan"],
  },
  nir_tindak_lanjut: {
    select: ["id", "template_kode", "school_id", "indikator", "kategori", "versi", "tahap", "status", "sumber", "dibuat_pada", "ditinjau_pada", "diganti_pada"],
    insert: ["template_kode", "school_id", "indikator", "kategori", "versi", "tahap", "sumber"],
    update: ["tahap"],
    delete: true,
  },
  nir_template_wa: { select: "*", insert: "*", update: "*", delete: true },
  nir_ttd_walas: { select: "*", insert: "*", update: "*", delete: true },
  nir_kepsek: { select: "*", delete: true },
  nir_sumber_sheet: { select: "*", insert: "*", update: "*", delete: true },
  nir_akses_log: { select: "*" },
  nir_rahasia: {},
  profiles: { select: "*", insert: "*", update: "*", delete: true },
  schools: { select: "*", insert: "*", update: "*", delete: true },
  school_modules: { select: "*", insert: "*", update: "*", delete: true },
};

const TABEL_SENTUH = new Set(["nir_template", "nir_sekolah", "nir_periode", "nir_periode_admin", "nir_siswa_periode", "nir_template_wa", "nir_ttd_walas", "nir_kepsek", "nir_sumber_sheet"]);

// ── Galat ────────────────────────────────────────────────────────────────────────────────────

/** Galat Postgres/PostgREST di dalam tiruan; diubah jadi { error } di batas klien. */
export class GalatTiruanSql extends Error {
  constructor(code, message, details = null, hint = null, status = 400) {
    super(message);
    this.code = code;
    this.details = details;
    this.hint = hint;
    this.status = status;
  }
}

const angkat = (kode, detail = null) => {
  throw new GalatTiruanSql("P0001", kode, detail == null ? null : typeof detail === "string" ? detail : JSON.stringify(detail));
};
const tolakHak = (tabel, anon) => new GalatTiruanSql("42501", `permission denied for table ${tabel}`, null, null, anon ? 401 : 403);
const tolakRls = (tabel) => new GalatTiruanSql("42501", `new row violates row-level security policy for table "${tabel}"`, null, null, 403);

function bentukGalat(e) {
  if (e instanceof GalatTiruanSql) return { message: e.message, code: e.code, details: e.details, hint: e.hint };
  return { message: String(e?.message ?? e), code: "XX000", details: null, hint: null };
}

// ── Alat ─────────────────────────────────────────────────────────────────────────────────────

const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}

function salin(v) {
  return v === undefined ? undefined : structuredClone(v);
}

/** Kesamaan jsonb: urutan kunci objek tidak berpengaruh, urutan larik berpengaruh. */
export function samaJsonb(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    return typeof a === "number" && typeof b === "number" ? a === b : false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => samaJsonb(x, b[i]));
  const ka = Object.keys(a).filter((k) => a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => b[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && samaJsonb(a[k], b[k]));
}

function tokenAcak() {
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function pinAcak() {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return String(a[0] % 1e6).padStart(6, "0");
}

function nilaiKolom(baris, kolom) {
  // Jalur json sederhana: data->>nama, data->a->b.
  if (!kolom.includes("->")) return baris?.[kolom];
  const bagian = kolom.split(/->>?/);
  let v = baris?.[bagian[0]];
  for (const k of bagian.slice(1)) v = v == null ? undefined : v[/^\d+$/.test(k) && Array.isArray(v) ? Number(k) : k];
  return kolom.includes("->>") && v != null && typeof v === "object" ? JSON.stringify(v) : v;
}

function bandingNilai(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  const sa = String(a), sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function samaSkalar(a, b) {
  if (a == null || b == null) return false;
  if (typeof a === "boolean" || typeof b === "boolean") return String(a) === String(b);
  if (typeof a === "number" || typeof b === "number") return Number(a) === Number(b);
  return String(a) === String(b);
}

function polaLike(pola, iLike) {
  const re = String(pola).replace(/[.+^${}()|[\]\\?]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".").replace(/\*/g, ".*");
  return new RegExp(`^${re}$`, iLike ? "i" : "");
}

/** Pecah daftar kolom select pada koma tingkat atas. */
function pecahPilihan(teks) {
  const hasil = [];
  let kedalaman = 0, awal = 0;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (c === "(") kedalaman++;
    else if (c === ")") kedalaman--;
    else if (c === "," && kedalaman === 0) {
      hasil.push(teks.slice(awal, i));
      awal = i + 1;
    }
  }
  hasil.push(teks.slice(awal));
  return hasil.map((x) => x.trim()).filter(Boolean);
}

/** Uraian select: Array<{ jenis:'semua' } | { jenis:'kolom', alias, kolom } | { jenis:'embed', alias, tabel, inner, isi }>. */
function uraiPilihan(teks) {
  return pecahPilihan(String(teks ?? "*").replace(/\s+/g, " ")).map((butir) => {
    if (butir === "*") return { jenis: "semua" };
    let alias = null;
    let isi = butir;
    const titikDua = /^([A-Za-z_][A-Za-z0-9_]*):(?!:)(.*)$/.exec(isi);
    if (titikDua) {
      alias = titikDua[1];
      isi = titikDua[2].trim();
    }
    const embed = /^([A-Za-z_][A-Za-z0-9_]*)(!inner|!left)?(?:!([A-Za-z0-9_]+))?\s*\((.*)\)$/.exec(isi);
    if (embed) return { jenis: "embed", alias: alias ?? embed[1], tabel: embed[1], inner: embed[2] === "!inner", isi: embed[4] };
    const kolom = isi.replace(/::[a-z]+$/i, "").trim();
    const namaAkhir = kolom.split(/->>?/).pop();
    return { jenis: "kolom", alias: alias ?? namaAkhir, kolom };
  });
}

// ── Pembuat klien ────────────────────────────────────────────────────────────────────────────

/**
 * @typedef PenggunaTiruan
 * { id: string, peran: string, school_id?: string|null, username?: string, nama?: string, cakupan?: string[]|null }
 *
 * @param {{
 *   pengguna?: PenggunaTiruan|null,       // null = anon (rute /r/)
 *   tabel?: Record<string, object[]>,      // isi awal per tabel, ditanam apa adanya (lihat tanam)
 *   fungsi?: Record<string, Function|{functions:{invoke:Function}}>,  // penangan Edge Function
 *   jeda?: number,                         // ms per operasi; Infinity = tidak pernah selesai (keadaan memuat)
 *   paksaPublik?: 'tidak_berlaku'|'batas_laju'|null,  // paksa jawaban nir_rapor_publik
 *   klien?: string,                        // kunci klien pembatas laju; 'tanpa-ip' = ember bersama
 *   buatId?: () => string, buatToken?: () => string, buatPin?: () => string,
 *   sekarang?: () => string,               // ISO timestamp
 * }} [opsi]
 */
export function buatSupabaseTiruan(opsi = {}) {
  const buatId = opsi.buatId ?? (() => globalThis.crypto.randomUUID());
  const buatToken = opsi.buatToken ?? tokenAcak;
  const buatPin = opsi.buatPin ?? pinAcak;
  const jamLuar = opsi.sekarang ?? (() => new Date().toISOString());
  // Seperti now() di Postgres: tetap selama satu transaksi.
  let waktuTransaksi = null;
  const sekarang = () => waktuTransaksi ?? jamLuar();
  let pengguna = null;
  let jeda = opsi.jeda ?? 0;
  let paksaPublik = opsi.paksaPublik ?? null;
  let kunciKlien = opsi.klien ?? "klien-tiruan";
  let nomorLog = 0;
  const riwayat = [];
  const pendengarAuth = new Set();

  /** Isi tabel. Diganti utuh saat transaksi berhasil, jadi bacalah lewat tiruan.baca(). */
  const db = Object.fromEntries(TABEL_TIRUAN.map((t) => [t, []]));

  // ── nilai bawaan dan konteks ──

  function isiBawaan(tabel, baris) {
    const hasil = {};
    for (const [k, bawaan] of Object.entries(KOLOM[tabel])) {
      if (Object.prototype.hasOwnProperty.call(baris, k) && baris[k] !== undefined) hasil[k] = baris[k];
      else if (bawaan === UUID) hasil[k] = buatId();
      else if (bawaan === SEKARANG) hasil[k] = sekarang();
      else hasil[k] = salin(bawaan);
    }
    if (tabel === "nir_akses_log" && hasil.id == null) hasil.id = ++nomorLog;
    return hasil;
  }

  function profilDari(t, uid) {
    return uid ? t.profiles.find((p) => p.id === uid) ?? null : null;
  }

  /** Padanan helper RLS di 20261216110000_nir_rls.sql bagian 1. */
  function helper(t, uid) {
    const prof = profilDari(t, uid);
    const admin = prof?.peran === "AdminFammi";
    let kelas, periode, murid, template;
    const modulAktif = (school) => t.school_modules.some((m) => m.school_id === school && m.modul === "nir" && m.aktif);
    const kelasSaya = () => {
      if (kelas) return kelas;
      kelas = new Set();
      if (!prof || prof.peran !== "WaliKelas") return kelas;
      for (const k of t.nir_kelas) {
        const p = t.nir_periode.find((x) => x.id === k.periode_id);
        if (p?.status === "terbit" && k.walas_profile_id === uid && prof.school_id === k.school_id && modulAktif(k.school_id)) kelas.add(k.id);
      }
      return kelas;
    };
    const periodeSaya = () => {
      if (periode) return periode;
      const ks = kelasSaya();
      periode = new Set(t.nir_kelas.filter((k) => ks.has(k.id)).map((k) => k.periode_id));
      return periode;
    };
    const muridSaya = () => {
      if (murid) return murid;
      const ks = kelasSaya();
      murid = new Set();
      const calon = new Set(t.nir_siswa_periode.filter((sp) => ks.has(sp.kelas_id)).map((sp) => sp.murid_id));
      for (const id of calon) {
        const terakhir = t.nir_siswa_periode
          .filter((sp) => sp.murid_id === id)
          .map((sp) => ({ sp, p: t.nir_periode.find((x) => x.id === sp.periode_id) }))
          .filter((x) => x.p?.status === "terbit")
          .sort((a, b) => bandingNilai(b.p.tanggal_acuan, a.p.tanggal_acuan) || bandingNilai(b.p.terbit_pada, a.p.terbit_pada))[0];
        if (terakhir && ks.has(terakhir.sp.kelas_id)) murid.add(id);
      }
      return murid;
    };
    const templateSaya = () => {
      if (template) return template;
      const ps = periodeSaya();
      template = t.nir_periode.filter((p) => ps.has(p.id)).map((p) => ({ template_kode: p.template_kode, school_id: p.school_id }));
      return template;
    };
    // Padanan nir_kepsek_sekolah() (migration 20261217120000).
    const kepsekSekolah = () => {
      const k = t.nir_kepsek.find((x) => x.profile_id && x.profile_id === uid);
      if (!k || !prof || prof.peran !== "WaliKelas" || prof.school_id !== k.school_id || !modulAktif(k.school_id)) return null;
      return k.school_id;
    };
    return { uid, prof, admin, anon: !uid, kelasSaya, periodeSaya, muridSaya, templateSaya, modulAktif, kepsekSekolah };
  }

  /** Policy SELECT (using). */
  function terlihat(tabel, b, h) {
    if (h.anon) return false;
    switch (tabel) {
      case "nir_rahasia": return false;
      case "nir_akses_log": return h.admin;
      case "nir_template": case "nir_sekolah": case "nir_periode_admin": case "nir_murid_alias": case "nir_sumber_sheet": return h.admin;
      case "nir_periode": return h.admin || h.periodeSaya().has(b.id);
      case "nir_kelas": return h.admin || h.kelasSaya().has(b.id);
      case "nir_siswa_periode": return h.admin || h.kelasSaya().has(b.kelas_id);
      case "nir_murid": return h.admin || h.muridSaya().has(b.id);
      case "nir_tindak_lanjut":
        return h.admin || (b.status === "disetujui" && h.templateSaya().some((x) => x.template_kode === b.template_kode && (b.school_id == null || b.school_id === x.school_id)));
      case "nir_template_wa": case "nir_ttd_walas": case "nir_kepsek": return h.admin || b.profile_id === h.uid;
      case "profiles": return h.admin || b.id === h.uid;
      case "schools": return h.admin || b.id === h.prof?.school_id;
      case "school_modules": return h.admin || b.school_id === h.prof?.school_id;
      default: return false;
    }
  }

  /** Policy tulis: using (update/delete) dan with check (insert/update). */
  function bolehTulis(tabel, b, h, cek) {
    if (h.anon) return false;
    if (tabel === "nir_template_wa" || tabel === "nir_ttd_walas") return h.admin || (b.profile_id === h.uid && (!cek || h.kelasSaya().size > 0));
    if (tabel === "nir_akses_log" || tabel === "nir_rahasia") return false;
    return h.admin;
  }

  function hakKolom(tabel, aksi, kolom, h) {
    if (h.anon) throw tolakHak(tabel, true);
    const g = HAK[tabel]?.[aksi];
    if (aksi === "delete") {
      if (!g) throw tolakHak(tabel, false);
      return;
    }
    if (!g) throw tolakHak(tabel, false);
    if (g === "*") return;
    for (const k of kolom) if (!g.includes(k.split(/->>?/)[0])) throw tolakHak(tabel, false);
  }

  function periksaKolomAda(tabel, kolom) {
    for (const k of kolom) {
      const dasar = k.split(/->>?/)[0];
      if (!Object.prototype.hasOwnProperty.call(KOLOM[tabel], dasar)) throw new GalatTiruanSql("42703", `column ${tabel}.${dasar} does not exist`);
    }
  }

  // ── mesin tulis (trigger, CHECK, UNIQUE, FK) ──

  function nilaiUnik(b, kolom) {
    return kolom.map((k) => (k.endsWith("*") ? b[k.slice(0, -1)] ?? "*" : b[k]));
  }

  function periksaBaris(t, tabel, b, lama = null) {
    for (const k of WAJIB[tabel] ?? []) {
      if (b[k] == null) throw new GalatTiruanSql("23502", `null value in column "${k}" of relation "${tabel}" violates not-null constraint`);
    }
    for (const [nama, cek] of CEK[tabel] ?? []) {
      if (!cek(b)) throw new GalatTiruanSql("23514", `new row for relation "${tabel}" violates check constraint "${nama}"`);
    }
    const semuaUnik = [[`${tabel}_pkey`, KUNCI_UTAMA[tabel]], ...(UNIK[tabel] ?? [])];
    for (const [nama, kolom, saring] of semuaUnik) {
      if (saring && !saring(b)) continue;
      const v = nilaiUnik(b, kolom);
      if (v.some((x) => x == null)) continue;
      const bentrok = t[tabel].some((x) => x !== lama && x !== b && (!saring || saring(x)) && nilaiUnik(x, kolom).every((y, i) => samaSkalar(y, v[i]) || (y === v[i])));
      if (bentrok) throw new GalatTiruanSql("23505", `duplicate key value violates unique constraint "${nama}"`, `Key (${kolom.join(", ")})=(${v.join(", ")}) already exists.`, null, 409);
    }
    for (const [nama, anak, induk, kolInduk] of FK[tabel] ?? []) {
      const v = anak.map((k) => b[k]);
      if (v.some((x) => x == null)) continue;
      if (!t[induk].some((x) => kolInduk.every((k, i) => samaSkalar(x[k], v[i])))) {
        throw new GalatTiruanSql("23503", `insert or update on table "${tabel}" violates foreign key constraint "${nama}"`, null, null, 409);
      }
    }
  }

  function periodeTerbit(t, id) {
    return t.nir_periode.some((p) => p.id === id && p.status === "terbit");
  }

  /** Trigger BEFORE INSERT/UPDATE/DELETE dari 20261216100000_nir_tabel.sql bagian 4. */
  function pemicu(t, tabel, op, lama, baru, ctx) {
    if (tabel === "nir_template") {
      if (op === "DELETE" && lama.status !== "draf") angkat("nir:template_terkunci");
      if (op === "UPDATE") {
        if (lama.status !== "draf" && (!samaJsonb(baru.isi, lama.isi) || baru.kode !== lama.kode || String(baru.versi) !== String(lama.versi))) angkat("nir:template_terkunci");
        if (baru.status !== lama.status && !((lama.status === "draf" && baru.status === "aktif") || (lama.status === "aktif" && baru.status === "arsip") || (lama.status === "arsip" && baru.status === "aktif"))) angkat("nir:transisi_tidak_sah");
        if (baru.status === "aktif" && lama.status !== "aktif") baru.diaktifkan_pada = sekarang();
      }
      if (op === "INSERT" && baru.status === "aktif") baru.diaktifkan_pada = sekarang();
    }
    if (tabel === "nir_periode" && op === "DELETE" && lama.status === "terbit") angkat("nir:periode_terbit_terkunci");
    if (tabel === "nir_murid" && op === "INSERT") {
      baru.token = buatToken();
      baru.token_dibuat_pada = sekarang();
    }
    if (tabel === "nir_kelas" || tabel === "nir_siswa_periode") {
      let terbit = false;
      if (op !== "INSERT") terbit = periodeTerbit(t, lama.periode_id);
      if (op !== "DELETE" && !terbit) terbit = periodeTerbit(t, baru.periode_id);
      if (terbit) {
        let boleh = false;
        if (op === "UPDATE" && tabel === "nir_siswa_periode") {
          const buang = (x) => { const { pdf_ditahan: _a, alasan_tahan: _b, diperbarui_pada: _c, ...sisa } = x; return sisa; };
          boleh = samaJsonb(buang(baru), buang(lama));
        } else if (op === "UPDATE" && tabel === "nir_kelas") {
          const buang = (x) => { const { walas_profile_id: _a, ...sisa } = x; return sisa; };
          boleh = samaJsonb(buang(baru), buang(lama)) && (baru.walas_profile_id == null || ctx?.sedangTerbit);
          // Ganti nama wali kelas dari nir_walas_ubah_nama (GUC nir.ubah_nama).
          const buangNama = (x) => { const { wali_kelas_nama: _a, diperbarui_pada: _b, ...sisa } = x; return sisa; };
          if (!boleh && ctx?.ubahNama) boleh = samaJsonb(buangNama(baru), buangNama(lama));
        }
        if (!boleh) angkat("nir:periode_terbit_terkunci");
      }
    }
    if (tabel === "nir_tindak_lanjut") {
      if (op === "DELETE") {
        if (!["menunggu_persetujuan", "ditolak"].includes(lama.status)) angkat("nir:tindak_lanjut_terkunci");
        return;
      }
      const tahapSah = Array.isArray(baru.tahap) && baru.tahap.length >= 1 && baru.tahap.length <= 5 && baru.tahap.every((x) => typeof x === "string" && x.length >= 1 && x.length <= 600);
      if (!tahapSah) angkat("nir:tahap_tidak_sah");
      if (op === "INSERT" && baru.status !== "menunggu_persetujuan") angkat("nir:status_tidak_sah");
      if (op === "UPDATE" && !samaJsonb(baru.tahap, lama.tahap) && lama.status !== "menunggu_persetujuan") angkat("nir:tindak_lanjut_terkunci");
    }
    if (op === "UPDATE" && TABEL_SENTUH.has(tabel)) baru.diperbarui_pada = sekarang();
  }

  function sisip(t, tabel, baris, ctx) {
    const baru = isiBawaan(tabel, baris);
    pemicu(t, tabel, "INSERT", null, baru, ctx);
    periksaBaris(t, tabel, baru);
    t[tabel].push(baru);
    return baru;
  }

  function ubah(t, tabel, lama, patch, ctx) {
    const baru = { ...salin(lama), ...salin(patch) };
    pemicu(t, tabel, "UPDATE", lama, baru, ctx);
    periksaBaris(t, tabel, baru, lama);
    const i = t[tabel].indexOf(lama);
    t[tabel][i] = baru;
    return baru;
  }

  function hapus(t, tabel, lama, ctx) {
    pemicu(t, tabel, "DELETE", lama, null, ctx);
    // Turunan dan penahan FK (hanya yang relevan untuk modul ini).
    const tolakInduk = (anak, nama) => {
      throw new GalatTiruanSql("23503", `update or delete on table "${tabel}" violates foreign key constraint "${nama}" on table "${anak}"`, null, null, 409);
    };
    if (tabel === "nir_template" && (t.nir_sekolah.some((s) => s.template_kode === lama.kode && s.template_versi === lama.versi) || t.nir_periode.some((p) => p.template_kode === lama.kode && p.template_versi === lama.versi))) {
      tolakInduk("nir_sekolah", "nir_sekolah_template_fkey");
    }
    if (tabel === "nir_murid" && t.nir_siswa_periode.some((sp) => sp.murid_id === lama.id)) tolakInduk("nir_siswa_periode", "nir_siswa_periode_murid_id_school_id_fkey");
    t[tabel] = t[tabel].filter((x) => x !== lama);
    if (tabel === "nir_periode") {
      for (const sp of t.nir_siswa_periode.filter((x) => x.periode_id === lama.id)) hapus(t, "nir_siswa_periode", sp, ctx);
      for (const k of t.nir_kelas.filter((x) => x.periode_id === lama.id)) hapus(t, "nir_kelas", k, ctx);
      t.nir_periode_admin = t.nir_periode_admin.filter((x) => x.periode_id !== lama.id);
      t.nir_murid_alias = t.nir_murid_alias.map((a) => (a.periode_id === lama.id ? { ...a, periode_id: null } : a));
    }
    if (tabel === "nir_kelas") {
      for (const sp of t.nir_siswa_periode.filter((x) => x.kelas_id === lama.id)) hapus(t, "nir_siswa_periode", sp, ctx);
    }
    if (tabel === "nir_murid") t.nir_murid_alias = t.nir_murid_alias.filter((a) => a.murid_id !== lama.id);
    if (tabel === "nir_sekolah") t.nir_kepsek = t.nir_kepsek.filter((k) => k.school_id !== lama.school_id);
    if (tabel === "profiles") {
      t.nir_kepsek = t.nir_kepsek.map((k) => (k.profile_id === lama.id ? { ...k, profile_id: null } : k));
      t.nir_template_wa = t.nir_template_wa.filter((w) => w.profile_id !== lama.id);
      t.nir_kelas = t.nir_kelas.map((k) => (k.walas_profile_id === lama.id ? { ...k, walas_profile_id: null } : k));
    }
  }

  /** Padanan nir_kepsek_nama_kini: nama di periode terbaru, selain itu isian bawaan sekolah. */
  function namaKepsekKini(t, sid) {
    const p = t.nir_periode.filter((x) => x.school_id === sid).sort((x, y) => bandingNilai(y.tanggal_acuan, x.tanggal_acuan))[0];
    if (p?.kepala_sekolah) return p.kepala_sekolah;
    const kb = t.nir_sekolah.find((s) => s.school_id === sid)?.kelengkapan_bawaan;
    return (objek(kb?.periode) && String(kb.periode.kepala_sekolah ?? "").trim()) || "";
  }

  /** Jalankan fn di salinan db; komit bila berhasil (satu transaksi). */
  function transaksi(fn) {
    const luar = waktuTransaksi;
    waktuTransaksi = luar ?? jamLuar();
    try {
      const t = structuredClone(db);
      const hasil = fn(t);
      for (const k of Object.keys(db)) db[k] = t[k];
      return hasil;
    } finally {
      waktuTransaksi = luar;
    }
  }

  async function tunda() {
    if (jeda === Infinity) await new Promise(() => {});
    if (jeda > 0) await new Promise((r) => setTimeout(r, jeda));
  }

  // ── PostgREST: from() ──

  function proyeksi(t, tabel, baris, pilihan, h) {
    const hasil = {};
    for (const p of pilihan) {
      if (p.jenis === "semua") {
        for (const k of Object.keys(KOLOM[tabel])) hasil[k] = salin(baris[k]);
      } else if (p.jenis === "kolom") {
        hasil[p.alias] = salin(nilaiKolom(baris, p.kolom));
      } else {
        hasil[p.alias] = embed(t, tabel, baris, p, h);
      }
    }
    return hasil;
  }

  function periksaPilihan(tabel, pilihan, h) {
    const kolom = [];
    for (const p of pilihan) {
      if (p.jenis === "semua") kolom.push(...Object.keys(KOLOM[tabel]));
      else if (p.jenis === "kolom") kolom.push(p.kolom);
      else {
        if (!KOLOM[p.tabel]) throw new GalatTiruanSql("PGRST200", `Could not find a relationship between '${tabel}' and '${p.tabel}' in the schema cache`);
        const rel = RELASI.find(([a, , b]) => (a === tabel && b === p.tabel) || (a === p.tabel && b === tabel));
        if (!rel) throw new GalatTiruanSql("PGRST200", `Could not find a relationship between '${tabel}' and '${p.tabel}' in the schema cache`);
        periksaPilihan(p.tabel, uraiPilihan(p.isi), h);
      }
    }
    periksaKolomAda(tabel, kolom);
    hakKolom(tabel, "select", kolom, h);
  }

  function embed(t, tabel, baris, p, h) {
    const pilihan = uraiPilihan(p.isi);
    const keInduk = RELASI.find(([a, , b]) => a === tabel && b === p.tabel);
    if (keInduk) {
      const [, kolAnak, , kolInduk] = keInduk;
      const induk = t[p.tabel].find((x) => samaSkalar(x[kolInduk], baris[kolAnak]));
      return induk && terlihat(p.tabel, induk, h) ? proyeksi(t, p.tabel, induk, pilihan, h) : null;
    }
    const [, kolAnak, , kolInduk] = RELASI.find(([a, , b]) => a === p.tabel && b === tabel);
    return t[p.tabel].filter((x) => samaSkalar(x[kolAnak], baris[kolInduk]) && terlihat(p.tabel, x, h)).map((x) => proyeksi(t, p.tabel, x, pilihan, h));
  }

  function cocokSaring(baris, f) {
    const v = nilaiKolom(baris, f.kolom);
    let hasil;
    switch (f.op) {
      case "eq": hasil = samaSkalar(v, f.nilai); break;
      case "neq": hasil = v != null && !samaSkalar(v, f.nilai); break;
      case "gt": hasil = v != null && bandingNilai(v, f.nilai) > 0; break;
      case "gte": hasil = v != null && bandingNilai(v, f.nilai) >= 0; break;
      case "lt": hasil = v != null && bandingNilai(v, f.nilai) < 0; break;
      case "lte": hasil = v != null && bandingNilai(v, f.nilai) <= 0; break;
      case "like": hasil = v != null && polaLike(f.nilai, false).test(String(v)); break;
      case "ilike": hasil = v != null && polaLike(f.nilai, true).test(String(v)); break;
      case "is": hasil = f.nilai === null ? v == null : v === f.nilai; break;
      case "in": hasil = (f.nilai ?? []).some((x) => samaSkalar(v, x)); break;
      case "contains":
        hasil = Array.isArray(v)
          ? [].concat(f.nilai).every((x) => v.some((y) => samaJsonb(x, y)))
          : objek(v) && Object.entries(f.nilai ?? {}).every(([k, x]) => samaJsonb(v[k], x));
        break;
      default: throw new GalatTiruanSql("PGRST100", `operator ${f.op} tidak didukung tiruan`);
    }
    return f.tidak ? !hasil : hasil;
  }

  class Kueri {
    constructor(tabel) {
      this.tabel = tabel;
      this.aksi = "select";
      this.pilihan = "*";
      this.kembalikan = false;
      this.opsiPilih = {};
      this.saring = [];
      this.urut = [];
      this.batas = null;
      this.rentang = null;
      this.tunggal = null;
      this.nilai = null;
      this.opsiTulis = {};
    }
    select(kolom = "*", opsiPilih = {}) {
      if (this.aksi === "select") this.opsiPilih = opsiPilih;
      else this.kembalikan = true;
      this.pilihan = kolom;
      return this;
    }
    insert(nilai, opsiTulis = {}) { this.aksi = "insert"; this.nilai = nilai; this.opsiTulis = opsiTulis; return this; }
    upsert(nilai, opsiTulis = {}) { this.aksi = "upsert"; this.nilai = nilai; this.opsiTulis = opsiTulis; return this; }
    update(nilai, opsiTulis = {}) { this.aksi = "update"; this.nilai = nilai; this.opsiTulis = opsiTulis; return this; }
    delete(opsiTulis = {}) { this.aksi = "delete"; this.opsiTulis = opsiTulis; return this; }
    tambah(kolom, op, nilai, tidak = false) { this.saring.push({ kolom, op, nilai, tidak }); return this; }
    eq(k, v) { return this.tambah(k, "eq", v); }
    neq(k, v) { return this.tambah(k, "neq", v); }
    gt(k, v) { return this.tambah(k, "gt", v); }
    gte(k, v) { return this.tambah(k, "gte", v); }
    lt(k, v) { return this.tambah(k, "lt", v); }
    lte(k, v) { return this.tambah(k, "lte", v); }
    like(k, v) { return this.tambah(k, "like", v); }
    ilike(k, v) { return this.tambah(k, "ilike", v); }
    is(k, v) { return this.tambah(k, "is", v); }
    in(k, v) { return this.tambah(k, "in", v); }
    contains(k, v) { return this.tambah(k, "contains", v); }
    match(obj) { for (const [k, v] of Object.entries(obj)) this.eq(k, v); return this; }
    not(k, op, v) { return this.tambah(k, op, v, true); }
    filter(k, op, v) { return this.tambah(k, op, v); }
    order(kolom, o = {}) { this.urut.push({ kolom, naik: o.ascending !== false, nullDulu: o.nullsFirst ?? o.ascending === false }); return this; }
    limit(n) { this.batas = n; return this; }
    range(a, b) { this.rentang = [a, b]; return this; }
    single() { this.tunggal = "satu"; return this; }
    maybeSingle() { this.tunggal = "mungkin"; return this; }
    abortSignal() { return this; }
    returns() { return this; }
    then(selesai, gagal) { return this.jalankan().then(selesai, gagal); }
    catch(gagal) { return this.jalankan().catch(gagal); }

    async jalankan() {
      riwayat.push({ jenis: "from", tabel: this.tabel, aksi: this.aksi, kolom: this.pilihan, saring: this.saring.map((f) => `${f.kolom}.${f.op}`) });
      await tunda();
      try {
        if (!KOLOM[this.tabel]) throw new GalatTiruanSql("PGRST205", `Could not find the table 'public.${this.tabel}' in the schema cache`, null, null, 404);
        const hasil = this.aksi === "select" ? this.baca() : transaksi((t) => this.tulis(t));
        return hasil;
      } catch (e) {
        const error = bentukGalat(e);
        return { data: null, error, count: null, status: e?.status ?? 400, statusText: error.code };
      }
    }

    sesuaikan(baris) {
      let hasil = baris;
      for (const u of [...this.urut].reverse()) {
        hasil = [...hasil].sort((a, b) => {
          const va = nilaiKolom(a, u.kolom), vb = nilaiKolom(b, u.kolom);
          if (va == null || vb == null) {
            if (va == null && vb == null) return 0;
            return (va == null) === u.nullDulu ? -1 : 1;
          }
          const c = bandingNilai(va, vb);
          return u.naik ? c : -c;
        });
      }
      if (this.rentang) hasil = hasil.slice(this.rentang[0], this.rentang[1] + 1);
      if (this.batas != null) hasil = hasil.slice(0, this.batas);
      return hasil;
    }

    akhiri(data, count = null, status = 200) {
      if (this.tunggal) {
        if (data.length > 1 || (this.tunggal === "satu" && data.length === 0)) {
          return { data: null, error: { message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116", details: `The result contains ${data.length} rows`, hint: null }, count: null, status: 406, statusText: "PGRST116" };
        }
        return { data: data[0] ?? null, error: null, count, status, statusText: "OK" };
      }
      return { data, error: null, count, status, statusText: "OK" };
    }

    kolomSaring() {
      return this.saring.map((f) => f.kolom);
    }

    baca() {
      const h = helper(db, pengguna?.id);
      const pilihan = uraiPilihan(this.pilihan);
      periksaPilihan(this.tabel, pilihan, h);
      periksaKolomAda(this.tabel, this.kolomSaring());
      hakKolom(this.tabel, "select", this.kolomSaring(), h);
      let baris = db[this.tabel].filter((b) => terlihat(this.tabel, b, h) && this.saring.every((f) => cocokSaring(b, f)));
      const inner = pilihan.filter((p) => p.jenis === "embed" && p.inner);
      let data = baris.map((b) => proyeksi(db, this.tabel, b, pilihan, h));
      if (inner.length) {
        const simpan = data.map((d, i) => [d, baris[i]]).filter(([d]) => inner.every((p) => d[p.alias] != null && (!Array.isArray(d[p.alias]) || d[p.alias].length)));
        data = simpan.map(([d]) => d);
        baris = simpan.map(([, b]) => b);
      }
      const count = this.opsiPilih.count ? baris.length : null;
      const urutData = new Map(baris.map((b, i) => [b, data[i]]));
      const terurut = this.sesuaikan(baris).map((b) => urutData.get(b));
      if (this.opsiPilih.head) return { data: null, error: null, count, status: 200, statusText: "OK" };
      return this.akhiri(terurut, count);
    }

    tulis(t) {
      const h = helper(t, pengguna?.id);
      const daftar = this.nilai == null ? [] : Array.isArray(this.nilai) ? json(this.nilai) : [json(this.nilai)];
      const pilihan = this.kembalikan ? uraiPilihan(this.pilihan) : null;
      const kena = [];

      if (this.aksi === "insert" || this.aksi === "upsert") {
        const kolom = [...new Set(daftar.flatMap((b) => Object.keys(b)))];
        periksaKolomAda(this.tabel, kolom);
        hakKolom(this.tabel, "insert", kolom, h);
        const target = this.opsiTulis.onConflict ? String(this.opsiTulis.onConflict).split(",").map((x) => x.trim()) : KUNCI_UTAMA[this.tabel];
        if (this.aksi === "upsert" && !this.opsiTulis.ignoreDuplicates) hakKolom(this.tabel, "update", kolom, h);
        for (const b of daftar) {
          const ada = this.aksi === "upsert" && target.every((k) => b[k] != null)
            ? t[this.tabel].find((x) => target.every((k) => samaSkalar(x[k], b[k])))
            : null;
          if (ada) {
            if (this.opsiTulis.ignoreDuplicates) continue;
            if (!bolehTulis(this.tabel, ada, h, false)) throw tolakRls(this.tabel);
            const baru = ubah(t, this.tabel, ada, b, {});
            if (!bolehTulis(this.tabel, baru, h, true)) throw tolakRls(this.tabel);
            kena.push(baru);
          } else {
            const calon = isiBawaan(this.tabel, b);
            if (!bolehTulis(this.tabel, calon, h, true)) throw tolakRls(this.tabel);
            kena.push(sisip(t, this.tabel, b, {}));
          }
        }
      } else if (this.aksi === "update") {
        const patch = daftar[0] ?? {};
        periksaKolomAda(this.tabel, Object.keys(patch));
        hakKolom(this.tabel, "update", Object.keys(patch), h);
        hakKolom(this.tabel, "select", this.kolomSaring(), h);
        const sasaran = t[this.tabel].filter((b) => bolehTulis(this.tabel, b, h, false) && terlihat(this.tabel, b, h) && this.saring.every((f) => cocokSaring(b, f)));
        for (const lama of sasaran) {
          const baru = ubah(t, this.tabel, lama, patch, {});
          if (!bolehTulis(this.tabel, baru, h, true)) throw tolakRls(this.tabel);
          kena.push(baru);
        }
      } else if (this.aksi === "delete") {
        hakKolom(this.tabel, "delete", [], h);
        hakKolom(this.tabel, "select", this.kolomSaring(), h);
        const sasaran = t[this.tabel].filter((b) => bolehTulis(this.tabel, b, h, false) && terlihat(this.tabel, b, h) && this.saring.every((f) => cocokSaring(b, f)));
        for (const lama of sasaran) {
          hapus(t, this.tabel, lama, {});
          kena.push(lama);
        }
      }

      const count = this.opsiTulis.count ? kena.length : null;
      if (!pilihan) return { data: null, error: null, count, status: this.aksi === "insert" ? 201 : 204, statusText: "OK" };
      periksaPilihan(this.tabel, pilihan, h);
      const ht = helper(t, pengguna?.id);
      if (this.aksi !== "delete" && kena.some((b) => !terlihat(this.tabel, b, ht))) throw tolakRls(this.tabel);
      return this.akhiri(kena.map((b) => proyeksi(t, this.tabel, b, pilihan, ht)), count, this.aksi === "insert" ? 201 : 200);
    }
  }

  // ── RPC ──

  const templatePublik = (tt) => {
    if (!objek(tt)) return {};
    const pilih = (d, kunci) => Object.fromEntries(Object.entries(d).filter(([k]) => kunci.includes(k)));
    const hasil = pilih(tt, ["skema", "kode", "versi", "nama", "instrumen", "skala", "placeholder_wa_wajib"]);
    if (objek(tt.tampilan)) {
      const { pesan_wa_bawaan: _p, ...sisa } = tt.tampilan;
      hasil.tampilan = sisa;
    }
    if (objek(tt.tindak_lanjut)) hasil.tindak_lanjut = pilih(tt.tindak_lanjut, ["aktif", "jumlah_tahap"]);
    if (objek(tt.aturan)) hasil.aturan = pilih(tt.aturan, ["ambang_warna_bar_dashboard", "per_halaman_dashboard", "pembulatan", "top_n", "maks_perlu_perhatian_pdf"]);
    return hasil;
  };

  const jenis = (v, j) => {
    if (j === "array") return Array.isArray(v) ? v : null;
    if (j === "object") return objek(v) ? v : null;
    return typeof v === j && v !== null ? v : null;
  };
  const larikTeks = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  const larikObjek = (v) => (Array.isArray(v) ? v.filter(objek) : []);

  /** Padanan nir_data_publik(d): daftar putih kunci dengan saringan jenis. */
  const dataPublik = (d) => ({
    nama: jenis(d?.nama, "string"),
    nilai_akhir_persen: jenis(d?.nilai_akhir_persen, "number"),
    karakter: larikObjek(d?.karakter).map((k) => ({
      kode: jenis(k.kode, "string"), persen: jenis(k.persen, "number"),
      jumlah_indikator: jenis(k.jumlah_indikator, "number"), jumlah_dinilai: jenis(k.jumlah_dinilai, "number"),
      tercapai: jenis(k.tercapai, "boolean"),
    })),
    indikator: larikObjek(d?.indikator).map((i) => ({
      kode: jenis(i.kode, "string"), karakter: jenis(i.karakter, "string"), persen: jenis(i.persen, "number"),
      kategori: jenis(i.kategori, "string"), tercapai: jenis(i.tercapai, "boolean"),
      perlu_perhatian: jenis(i.perlu_perhatian, "boolean"), belum_dinilai: jenis(i.belum_dinilai, "boolean"),
    })),
    top_karakter: larikTeks(d?.top_karakter),
    urutan_karakter: larikTeks(d?.urutan_karakter),
    karakter_tercapai: jenis(d?.karakter_tercapai, "number"),
    total_karakter: jenis(d?.total_karakter, "number"),
    indikator_tercapai: jenis(d?.indikator_tercapai, "number"),
    total_indikator: jenis(d?.total_indikator, "number"),
    perlu_perhatian: larikTeks(d?.perlu_perhatian),
    berita_baik: jenis(d?.berita_baik, "string"),
    penilaian_belum_lengkap: jenis(d?.penilaian_belum_lengkap, "boolean"),
    tindak_lanjut: larikObjek(d?.tindak_lanjut).map((x) => ({ indikator: jenis(x.indikator, "string"), kategori: jenis(x.kategori, "string") })),
  });

  const urutTerbaru = (a, b) => bandingNilai(b.tanggal_acuan, a.tanggal_acuan) || bandingNilai(b.terbit_pada, a.terbit_pada);
  const menitLalu = (n) => new Date(Date.parse(sekarang()) - n * 60000).toISOString();
  const catatLog = (t, isi) => sisip(t, "nir_akses_log", isi, {});
  const wajibAdmin = (h) => { if (!h.admin) angkat("nir:bukan_admin"); };
  const uuidSah = (v) => typeof v === "string" && POLA_UUID.test(v);
  const keUuid = (v) => {
    if (v == null) return null;
    if (!uuidSah(v)) throw new GalatTiruanSql("22P02", `invalid input syntax for type uuid: "${v}"`);
    return v.toLowerCase();
  };

  /** Master tindak lanjut disetujui untuk satu periode: kunci 'indikator|kategori' -> baris (sekolah dulu). */
  function masterDisetujui(t, periode) {
    const peta = new Map();
    const calon = t.nir_tindak_lanjut
      .filter((x) => x.template_kode === periode.template_kode && x.status === "disetujui" && (x.school_id === periode.school_id || x.school_id == null))
      .sort((a, b) => Number(a.school_id == null) - Number(b.school_id == null));
    for (const x of calon) {
      const k = `${x.indikator}|${x.kategori}`;
      if (!peta.has(k)) peta.set(k, x);
    }
    return peta;
  }

  function penghalangTerbit(t, periodeId) {
    const per = t.nir_periode.find((p) => p.id === periodeId);
    if (!per) return [{ kode: "periode_tidak_ada", rincian: null }];
    const hasil = [];
    if (!per.draf_lengkap) hasil.push({ kode: "draf_belum_lengkap", rincian: null });
    if (!t.school_modules.some((m) => m.school_id === per.school_id && m.modul === "nir" && m.aktif)) hasil.push({ kode: "modul_nonaktif", rincian: null });
    const tpl = t.nir_template.find((x) => x.kode === per.template_kode && Number(x.versi) === Number(per.template_versi));
    if (tpl?.status !== "aktif") hasil.push({ kode: "template_tidak_aktif", rincian: null });
    const pa = t.nir_periode_admin.find((x) => x.periode_id === periodeId);
    const sidik = objek(pa?.sidik_formula_hasil) ? pa.sidik_formula_hasil : {};
    const berubah = Object.keys(sidik).filter((k) => sidik[k] === "berubah").sort();
    if (berubah.length) hasil.push({ kode: "sidik_berubah", rincian: berubah });

    const tl = (pa?.template ?? tpl?.isi)?.tindak_lanjut;
    if (typeof tl?.aktif === "boolean" ? tl.aktif : true) {
      const jumlahTahap = typeof tl?.jumlah_tahap === "number" ? Math.round(tl.jumlah_tahap) : null;
      const dipakai = new Set();
      for (const sp of t.nir_siswa_periode.filter((x) => x.periode_id === periodeId)) {
        for (const x of Array.isArray(sp.data?.tindak_lanjut) ? sp.data.tindak_lanjut : []) dipakai.add(`${x.indikator}|${x.kategori}`);
      }
      const master = masterDisetujui(t, per);
      const kunci = [...dipakai].sort();
      const belum = kunci.filter((k) => !master.has(k));
      const salah = kunci.filter((k) => master.has(k) && (jumlahTahap == null || master.get(k).tahap.length !== jumlahTahap));
      const wajib = typeof tl?.wajib_disetujui === "boolean" ? tl.wajib_disetujui : true;
      if (belum.length && wajib) hasil.push({ kode: "tindak_lanjut_belum_disetujui", rincian: belum });
      if (salah.length) hasil.push({ kode: "tindak_lanjut_tahap_salah", rincian: salah });
    }

    const sek = t.nir_sekolah.find((s) => s.school_id === per.school_id);
    const tanpa = t.nir_kelas
      .filter((k) => k.periode_id === periodeId)
      .sort((a, b) => bandingNilai(a.urutan, b.urutan) || bandingNilai(a.label, b.label))
      .filter((k) => !profilWalas(t, sek, k))
      .map((k) => k.label);
    if (tanpa.length) hasil.push({ kode: "kelas_tanpa_akun", rincian: tanpa });
    return hasil;
  }

  function profilWalas(t, sek, k) {
    const pid = sek?.wali_kelas?.[k.walas_kunci]?.profile_id;
    if (!uuidSah(pid)) return null;
    return t.profiles.find((p) => p.id === pid.toLowerCase() && p.peran === "WaliKelas" && p.school_id === k.school_id) ?? null;
  }

  const RPC = {
    nir_rapor_publik: {
      arg: ["p_token"], anon: true,
      jalankan(t, a) {
        if (paksaPublik) return { ok: false, kode: paksaPublik };
        const klien = kunciKlien;
        const bersama = klien === "tanpa-ip";
        t.nir_akses_log = t.nir_akses_log.filter((l) => l.waktu >= menitLalu(90 * 24 * 60));
        const gagalKlien = () => t.nir_akses_log.filter((l) => l.jenis === "buka_gagal" && l.klien === klien && l.waktu > menitLalu(15)).length;
        if (!bersama && gagalKlien() >= 20) return { ok: false, kode: "batas_laju" };

        const token = typeof a.p_token === "string" && POLA_TOKEN.test(a.p_token) ? a.p_token : null;
        const murid = token == null ? null : t.nir_murid.find((m) => m.token === token && m.aktif
          && t.school_modules.some((sm) => sm.school_id === m.school_id && sm.modul === "nir" && sm.aktif)
          && t.nir_siswa_periode.some((sp) => sp.murid_id === m.id && periodeTerbit(t, sp.periode_id)));
        if (!murid) {
          const gagalGlobal = t.nir_akses_log.filter((l) => l.jenis === "buka_gagal" && l.waktu > menitLalu(10)).length;
          if (gagalGlobal >= 500 || (bersama && gagalKlien() >= 20)) return { ok: false, kode: "batas_laju" };
          catatLog(t, { jenis: "buka_gagal", klien });
          return { ok: false, kode: "tidak_berlaku" };
        }
        const bukaMurid = t.nir_akses_log.filter((l) => l.jenis === "buka_ok" && l.murid_id === murid.id && l.waktu > menitLalu(15)).length;
        if (bukaMurid >= 60) return { ok: false, kode: "batas_laju" };

        const baris = t.nir_siswa_periode
          .map((sp) => ({ sp, p: t.nir_periode.find((x) => x.id === sp.periode_id), k: t.nir_kelas.find((x) => x.id === sp.kelas_id) }))
          .filter((x) => x.sp.murid_id === murid.id && x.p?.status === "terbit" && x.k)
          .sort((x, y) => urutTerbaru(x.p, y.p));
        // Padanan 20261218100000: tren menyala -> tindak lanjut hanya untuk periode terbaru.
        const tren = !!t.nir_sekolah.find((x) => x.school_id === murid.school_id)?.tren_perkembangan;
        const periode = baris.map(({ sp, p, k }, urut) => {
          const master = tren && urut > 0 ? new Map() : masterDisetujui(t, p);
          const tindak_lanjut = {};
          for (const x of Array.isArray(sp.data?.tindak_lanjut) ? sp.data.tindak_lanjut : []) {
            const kunci = `${x.indikator}|${x.kategori}`;
            if (master.has(kunci)) tindak_lanjut[kunci] = salin(master.get(kunci).tahap);
          }
          return {
            id: p.id, kode: p.kode, label: p.label, tanggal_acuan: p.tanggal_acuan,
            tempat: p.tempat, tanggal: p.tanggal, kepala_sekolah: p.kepala_sekolah,
            sekolah: { nama: p.identitas?.sekolah_nama ?? null, logo_url: p.identitas?.logo_url ?? null },
            kelas: { label: k.label, wali_kelas: k.wali_kelas_nama },
            template: templatePublik(p.template_tampil),
            siswa: dataPublik(sp.data),
            tindak_lanjut,
          };
        });
        catatLog(t, { jenis: "buka_ok", klien, school_id: murid.school_id, murid_id: murid.id });
        return { ok: true, versi: 1, tren, murid: { nama: jenis(baris[0]?.sp.data?.nama, "string") }, periode };
      },
    },

    nir_ganti_token: {
      arg: ["p_murid"],
      jalankan(t, a, h) {
        if (!h.uid) angkat("nir:tidak_berizin");
        const id = keUuid(a.p_murid);
        const m = t.nir_murid.find((x) => x.id === id);
        if (!m || !(h.admin || h.muridSaya().has(id))) angkat("nir:tidak_berizin");
        const baru = ubah(t, "nir_murid", m, { token: buatToken(), token_dibuat_pada: sekarang() }, {});
        catatLog(t, { jenis: "ganti_token", school_id: m.school_id, murid_id: id, pelaku: h.uid });
        return { ok: true, token: baru.token };
      },
    },

    nir_saya: {
      arg: [],
      jalankan(t, a, h) {
        const n = h.kelasSaya().size;
        return { walas: n > 0, jumlah_kelas: n, kepsek: h.kepsekSekolah() != null };
      },
    },

    // ── Akun kepala sekolah dan ganti nama sendiri (migration 20261217120000) ──
    nir_ikat_kepsek: {
      arg: ["p_school", "p_profile", "p_username"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        if (!t.nir_sekolah.some((s) => s.school_id === a.p_school)) angkat("nir:sekolah_tidak_ada");
        const pid = uuidSah(a.p_profile) ? String(a.p_profile).toLowerCase() : null;
        const pr = t.profiles.find((p) => p.id === pid);
        const sah = pr && pr.peran === "WaliKelas" && pr.school_id === a.p_school && pr.username === a.p_username
          && Array.isArray(pr.cakupan) && pr.cakupan.length === 1 && pr.cakupan[0] === "nir:kepsek";
        const walas = t.nir_sekolah.some((s) => Object.values(s.wali_kelas ?? {}).some((v) => v?.profile_id === pid))
          || t.nir_kelas.some((k) => k.walas_profile_id === pid);
        if (!sah || walas) angkat("nir:akun_tidak_sah", a.p_username ?? "(kosong)");
        const ada = t.nir_kepsek.find((k) => k.school_id === a.p_school);
        if (ada) ubah(t, "nir_kepsek", ada, { profile_id: pid, username: a.p_username, ttd: ada.profile_id === pid ? ada.ttd : null }, {});
        else sisip(t, "nir_kepsek", { school_id: a.p_school, profile_id: pid, username: a.p_username }, {});
        return { ok: true };
      },
    },

    nir_ttd_kepsek: {
      arg: ["p_periode"],
      jalankan(t, a, h) {
        const id = keUuid(a.p_periode);
        const p = t.nir_periode.find((x) => x.id === id);
        if (!p) return null;
        const k = t.nir_kepsek.find((x) => x.school_id === p.school_id);
        if (!k) return null;
        return h.periodeSaya().has(id) || h.admin || h.kepsekSekolah() === k.school_id ? k.ttd ?? null : null;
      },
    },

    nir_kepsek_saya: {
      arg: [],
      jalankan(t, a, h) {
        const sid = h.kepsekSekolah();
        if (!sid) return { ok: false };
        const k = t.nir_kepsek.find((x) => x.school_id === sid);
        const per = t.nir_periode.filter((p) => p.school_id === sid).sort((x, y) => bandingNilai(y.tanggal_acuan, x.tanggal_acuan));
        const terbaru = per[0];
        const sek = t.nir_sekolah.find((s) => s.school_id === sid);
        return {
          ok: true,
          school_id: sid,
          sekolah: terbaru
            ? { sekolah_nama: terbaru.identitas?.sekolah_nama ?? null, logo_url: terbaru.identitas?.logo_url ?? null }
            : { sekolah_nama: sek?.identitas?.nama_tampil ?? null, logo_url: null },
          nama: namaKepsekKini(t, sid),
          username: k?.username ?? null,
          ttd: k?.ttd ?? null,
          periode: per.filter((p) => p.status === "terbit").map((p) => ({
            kode: p.kode, label: p.label, kepala_sekolah: p.kepala_sekolah,
            jumlah_kelas: p.jumlah_kelas ?? null, jumlah_siswa: p.jumlah_siswa ?? null, terbit_pada: p.terbit_pada ?? null,
          })),
        };
      },
    },

    nir_kepsek_ubah_nama: {
      arg: ["p_nama"],
      jalankan(t, a, h) {
        const sid = h.kepsekSekolah();
        const nama = namaSah(a.p_nama);
        if (!sid) angkat("nir:bukan_kepsek");
        const lama = namaKepsekKini(t, sid);
        let n = 0;
        for (const p of t.nir_periode.filter((x) => x.school_id === sid && lama && x.kepala_sekolah === lama)) {
          ubah(t, "nir_periode", p, { kepala_sekolah: nama }, {});
          n++;
        }
        const sek = t.nir_sekolah.find((s) => s.school_id === sid);
        const kb = sek.kelengkapan_bawaan ?? {};
        ubah(t, "nir_sekolah", sek, { kelengkapan_bawaan: { ...kb, periode: { ...(objek(kb.periode) ? kb.periode : {}), kepala_sekolah: nama } } }, {});
        const pr = t.profiles.find((p) => p.id === h.uid);
        if (pr) ubah(t, "profiles", pr, { nama }, {});
        return { ok: true, nama, periode: n };
      },
    },

    nir_kepsek_simpan_ttd: {
      arg: ["p_ttd"],
      jalankan(t, a, h) {
        const sid = h.kepsekSekolah();
        if (!sid) angkat("nir:bukan_kepsek");
        const k = t.nir_kepsek.find((x) => x.school_id === sid && x.profile_id === h.uid);
        if (k) ubah(t, "nir_kepsek", k, { ttd: a.p_ttd ?? null }, {});
        return { ok: true };
      },
    },

    nir_walas_ubah_nama: {
      arg: ["p_nama"],
      jalankan(t, a, h) {
        const nama = namaSah(a.p_nama);
        const ks = h.kelasSaya();
        const kelasSaya = t.nir_kelas.filter((k) => ks.has(k.id));
        if (!kelasSaya.length) angkat("nir:bukan_walas");
        const sid = kelasSaya[0].school_id;
        const sek = t.nir_sekolah.find((s) => s.school_id === sid);
        const peta = { ...(sek.wali_kelas ?? {}) };
        const kunciLama = Object.keys(peta).filter((k) => peta[k]?.profile_id === h.uid);
        const kunciBaru = kunciWalasSql(nama);
        if (peta[kunciBaru] && peta[kunciBaru].profile_id !== h.uid) angkat("nir:nama_dipakai");
        const ekor = (teks) => (String(teks ?? "").includes(";") ? "; " + String(teks).slice(String(teks).indexOf(";") + 1).trim() : "");
        let n = 0;
        for (const k of kelasSaya.filter((x) => x.walas_profile_id === h.uid)) {
          ubah(t, "nir_kelas", k, { wali_kelas_nama: nama + ekor(k.wali_kelas_nama) }, { ubahNama: true });
          n++;
        }
        if (kunciLama.length) {
          const entri = peta[kunciLama[0]];
          for (const k of kunciLama) peta[k] = { ...peta[k], nama };
          peta[kunciBaru] = { ...entri, nama };
        }
        const kb = sek.kelengkapan_bawaan ?? {};
        const kelasBawaan = Array.isArray(kb.kelas) && kunciLama.length
          ? kb.kelas.map((x) => (objek(x) && kunciLama.includes(kunciWalasSql(x.wali_kelas)) ? { ...x, wali_kelas: nama + ekor(x.wali_kelas) } : x))
          : kb.kelas;
        ubah(t, "nir_sekolah", sek, { wali_kelas: peta, kelengkapan_bawaan: kelasBawaan === kb.kelas ? kb : { ...kb, kelas: kelasBawaan } }, {});
        const pr = t.profiles.find((p) => p.id === h.uid);
        if (pr) ubah(t, "profiles", pr, { nama }, {});
        return { ok: true, nama, kelas: n };
      },
    },

    nir_mulai_draf: {
      arg: ["p_school", "p_kode", "p_tanggal_acuan", "p_template_kode", "p_template_versi", "p_template_tampil", "p_periode"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        if (a.p_tanggal_acuan != null && !/^\d{4}-\d{2}-\d{2}$/.test(String(a.p_tanggal_acuan))) {
          throw new GalatTiruanSql("22007", `invalid input syntax for type date: "${a.p_tanggal_acuan}"`);
        }
        const pp = a.p_periode;
        if (!objek(pp)) angkat("nir:kelengkapan_tidak_sah", "periode");
        const teks = (k) => String(pp[k] ?? "").trim();
        const label = teks("label"), tempat = teks("tempat"), tanggal = teks("tanggal"), kepsek = teks("kepala_sekolah");
        if (label.length < 1 || label.length > 60) angkat("nir:kelengkapan_tidak_sah", "label");
        if (tempat.length < 1 || tempat.length > 60) angkat("nir:kelengkapan_tidak_sah", "tempat");
        if (tanggal.length < 1 || tanggal.length > 40) angkat("nir:kelengkapan_tidak_sah", "tanggal");
        if (kepsek.length < 1 || kepsek.length > 80) angkat("nir:kelengkapan_tidak_sah", "kepala_sekolah");
        if (a.p_kode == null || !/^[0-9]{4}-[0-9]{2}(-[a-z0-9]+)?$/.test(a.p_kode)) angkat("nir:kode_periode_tidak_sah");
        if (a.p_tanggal_acuan == null) angkat("nir:tanggal_acuan_kosong");
        const tt = a.p_template_tampil;
        if (!objek(tt)) angkat("nir:template_tidak_sah");
        const { pesan_wa_bawaan: pesan, ...tanpaPesan } = tt;
        if (String(tt.kode) !== String(a.p_template_kode) || String(tt.versi) !== String(a.p_template_versi)
          || !samaJsonb(tanpaPesan, templatePublik(tt))
          || (Object.prototype.hasOwnProperty.call(tt, "pesan_wa_bawaan") && typeof pesan !== "string")) {
          angkat("nir:template_tidak_sah");
        }
        const sek = t.nir_sekolah.find((s) => s.school_id === a.p_school);
        if (!sek) angkat("nir:sekolah_tidak_ada");
        if (!t.nir_template.some((x) => x.kode === a.p_template_kode && Number(x.versi) === Number(a.p_template_versi) && x.status === "aktif")) angkat("nir:template_tidak_aktif");
        const sch = t.schools.find((s) => s.id === a.p_school);
        const identitas = {
          sekolah_nama: (sek.identitas?.nama_tampil ?? "").trim() || sch?.nama || null,
          logo_url: logoAman(sch?.logo_url, "https://hypzmczwpigkyomzgjdb.supabase.co"),
        };
        if (!identitas.logo_url) angkat("nir:logo_wajib");
        const muat = buatId();
        const isi = {
          label, tanggal_acuan: a.p_tanggal_acuan, template_kode: a.p_template_kode, template_versi: a.p_template_versi,
          template_tampil: tt, identitas, tempat, tanggal, kepala_sekolah: kepsek, muat_id: muat, draf_lengkap: false,
        };
        const ada = t.nir_periode.find((p) => p.school_id === a.p_school && p.kode === a.p_kode);
        let id;
        if (!ada) {
          id = sisip(t, "nir_periode", { school_id: a.p_school, kode: a.p_kode, status: "draf", ...isi }, {}).id;
        } else if (ada.status === "terbit") {
          angkat("nir:periode_sudah_terbit");
        } else {
          ubah(t, "nir_periode", ada, { ...isi, jumlah_siswa: null, jumlah_kelas: null }, {});
          id = ada.id;
        }
        return { ok: true, periode_id: id, muat_id: muat };
      },
    },

    nir_simpan_draf_batch: {
      arg: ["p_muat_id", "p_jenis", "p_baris"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        const jenisSah = ["periode_admin", "kelas", "murid_baru", "murid_ubah_nama", "alias", "siswa_periode"];
        if (!jenisSah.includes(a.p_jenis)) angkat("nir:jenis_tidak_sah");
        const baris = a.p_baris;
        if (!Array.isArray(baris)) angkat("nir:batch_tidak_sah");
        if (baris.length < 1 || baris.length > 500) angkat("nir:batch_tidak_sah");
        if (baris.some((b) => !objek(b))) angkat("nir:batch_tidak_sah");
        const muat = keUuid(a.p_muat_id);
        const per = t.nir_periode.find((p) => p.muat_id === muat);
        if (!per) angkat("nir:muat_kedaluwarsa");
        if (per.status !== "draf") angkat("nir:periode_sudah_terbit");
        const has = (b, k) => Object.prototype.hasOwnProperty.call(b, k);
        if (baris.some((b) => (has(b, "periode_id") && b.periode_id !== per.id) || (has(b, "school_id") && b.school_id !== per.school_id) || (has(b, "muat_id") && b.muat_id !== muat))) {
          angkat("nir:kunci_berubah", "konteks");
        }
        const v = (b, k) => (b[k] === undefined ? null : b[k]);
        let jumlah = 0;

        if (a.p_jenis === "kelas") {
          for (const r of baris) {
            const id = keUuid(v(r, "id"));
            const bentrok = t.nir_kelas.some((k) => (k.id === id || (k.periode_id === per.id && k.kelas_kunci === r.kelas_kunci))
              && (k.id !== id || k.periode_id !== per.id || k.kelas_kunci !== v(r, "kelas_kunci")));
            if (bentrok) angkat("nir:kunci_berubah", "kelas");
          }
          for (const r of baris) {
            const isi = {
              jenjang: v(r, "jenjang"), label: v(r, "label"), urutan: v(r, "urutan"), wali_kelas_nama: v(r, "wali_kelas_nama"),
              walas_kunci: v(r, "walas_kunci"), ringkasan: v(r, "ringkasan"), muat_id: muat,
            };
            const ada = t.nir_kelas.find((k) => k.periode_id === per.id && k.kelas_kunci === r.kelas_kunci);
            if (ada) ubah(t, "nir_kelas", ada, isi, {});
            else sisip(t, "nir_kelas", { id: keUuid(v(r, "id")), periode_id: per.id, school_id: per.school_id, kelas_kunci: v(r, "kelas_kunci"), ...isi }, {});
            jumlah++;
          }
        } else if (a.p_jenis === "siswa_periode") {
          for (const r of baris) {
            const mid = keUuid(v(r, "murid_id"));
            if (!t.nir_murid.some((m) => m.id === mid && m.school_id === per.school_id)) angkat("nir:murid_tidak_ada");
          }
          for (const r of baris) {
            const kid = keUuid(v(r, "kelas_id"));
            if (!t.nir_kelas.some((k) => k.id === kid && k.periode_id === per.id && k.muat_id === muat)) angkat("nir:kelas_belum_ditulis");
          }
          for (const r of baris) {
            if (t.nir_siswa_periode.some((s) => s.periode_id === per.id && s.kunci_sumber === r.kunci_sumber && s.murid_id !== r.murid_id && s.muat_id === muat)) angkat("nir:kunci_ganda");
          }
          for (const r of baris) {
            t.nir_siswa_periode = t.nir_siswa_periode.filter((s) => !(s.periode_id === per.id && s.kunci_sumber === r.kunci_sumber && s.murid_id !== r.murid_id && s.muat_id !== muat));
          }
          for (const r of baris) {
            const data = objek(r.data) ? Object.fromEntries(Object.entries(r.data).filter(([k]) => !["murid_id", "kunci_sumber", "pdf_ditahan", "alasan_tahan"].includes(k))) : v(r, "data");
            const isi = {
              kelas_id: keUuid(v(r, "kelas_id")), kunci_sumber: v(r, "kunci_sumber"), no: v(r, "no"), data,
              pdf_ditahan: r.pdf_ditahan ?? false, alasan_tahan: v(r, "alasan_tahan"), muat_id: muat,
            };
            const mid = keUuid(v(r, "murid_id"));
            const ada = t.nir_siswa_periode.find((s) => s.periode_id === per.id && s.murid_id === mid);
            if (ada) ubah(t, "nir_siswa_periode", ada, isi, {});
            else sisip(t, "nir_siswa_periode", { periode_id: per.id, murid_id: mid, school_id: per.school_id, ...isi }, {});
            jumlah++;
          }
        } else if (a.p_jenis === "murid_baru") {
          for (const r of baris) {
            const id = keUuid(v(r, "id"));
            const m = t.nir_murid.find((x) => x.id === id);
            if (m && (m.school_id !== per.school_id || m.kunci_nama !== v(r, "kunci_nama"))) angkat("nir:kunci_berubah", "murid");
          }
          for (const r of baris) {
            const id = keUuid(v(r, "id"));
            if (t.nir_murid.some((x) => x.id === id)) continue;
            sisip(t, "nir_murid", { id, school_id: per.school_id, kunci_nama: v(r, "kunci_nama"), nama: v(r, "nama"), muat_id: muat }, {});
            jumlah++;
          }
        } else if (a.p_jenis === "murid_ubah_nama") {
          for (const r of baris) {
            const id = keUuid(v(r, "id"));
            const m = t.nir_murid.find((x) => x.id === id && x.school_id === per.school_id);
            if (m) {
              ubah(t, "nir_murid", m, { nama: v(r, "nama") }, {});
              jumlah++;
            }
          }
          if (jumlah !== baris.length) angkat("nir:murid_tidak_ada");
        } else if (a.p_jenis === "alias") {
          for (const r of baris) {
            const mid = keUuid(v(r, "murid_id"));
            if (!t.nir_murid.some((m) => m.id === mid && m.school_id === per.school_id)) angkat("nir:murid_tidak_ada");
          }
          for (const r of baris) {
            const mid = keUuid(v(r, "murid_id"));
            if (t.nir_murid_alias.some((x) => x.school_id === per.school_id && x.kunci_nama === r.kunci_nama && x.murid_id === mid)) continue;
            sisip(t, "nir_murid_alias", { murid_id: mid, school_id: per.school_id, kunci_nama: v(r, "kunci_nama"), cara: v(r, "cara"), periode_id: per.id, dibuat_oleh: h.uid }, {});
            jumlah++;
          }
        } else {
          if (baris.length !== 1) angkat("nir:batch_tidak_sah");
          const r = baris[0];
          const isi = {
            template: v(r, "template"), sumber: v(r, "sumber"), sidik_formula_hasil: v(r, "sidik_formula_hasil"),
            validasi: v(r, "validasi"), ringkasan: v(r, "ringkasan"), identitas_keputusan: r.identitas_keputusan ?? [],
            kelengkapan: v(r, "kelengkapan"),
          };
          const ada = t.nir_periode_admin.find((x) => x.periode_id === per.id);
          if (ada) ubah(t, "nir_periode_admin", ada, isi, {});
          else sisip(t, "nir_periode_admin", { periode_id: per.id, ...isi }, {});
          jumlah = 1;
        }
        return { ok: true, jenis: a.p_jenis, jumlah };
      },
    },

    nir_tutup_draf: {
      arg: ["p_periode", "p_muat", "p_jumlah_kelas", "p_jumlah_siswa"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        const id = keUuid(a.p_periode);
        const muat = keUuid(a.p_muat);
        const per = t.nir_periode.find((p) => p.id === id);
        if (!per) angkat("nir:muat_kedaluwarsa");
        if (per.status !== "draf") angkat("nir:periode_sudah_terbit");
        if (per.muat_id !== muat) angkat("nir:muat_kedaluwarsa");
        const kelas = t.nir_kelas.filter((k) => k.periode_id === id && k.muat_id === muat).length;
        const siswa = t.nir_siswa_periode.filter((s) => s.periode_id === id && s.muat_id === muat).length;
        if (kelas !== a.p_jumlah_kelas || siswa !== a.p_jumlah_siswa) {
          angkat("nir:jumlah_tidak_cocok", { kelas, siswa, harapan_kelas: a.p_jumlah_kelas ?? null, harapan_siswa: a.p_jumlah_siswa ?? null });
        }
        if (!t.nir_periode_admin.some((x) => x.periode_id === id)) angkat("nir:periode_admin_belum_ditulis");
        for (const s of t.nir_siswa_periode.filter((x) => x.periode_id === id && x.muat_id !== muat)) hapus(t, "nir_siswa_periode", s, {});
        for (const k of t.nir_kelas.filter((x) => x.periode_id === id && x.muat_id !== muat)) hapus(t, "nir_kelas", k, {});
        const muatAktif = new Set(t.nir_periode.map((p) => p.muat_id).filter(Boolean));
        const yatim = t.nir_murid.filter((m) => m.school_id === per.school_id
          && !t.nir_siswa_periode.some((sp) => sp.murid_id === m.id)
          && (m.muat_id == null || !muatAktif.has(m.muat_id)));
        for (const m of yatim) hapus(t, "nir_murid", m, {});
        ubah(t, "nir_periode", per, { draf_lengkap: true, jumlah_kelas: kelas, jumlah_siswa: siswa }, {});
        return { ok: true, jumlah_kelas: kelas, jumlah_siswa: siswa, murid_yatim_dihapus: yatim.length };
      },
    },

    nir_periksa_terbit: {
      arg: ["p_periode"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        const id = keUuid(a.p_periode);
        if (!t.nir_periode.some((p) => p.id === id)) angkat("nir:periode_tidak_ada");
        const penghalang = penghalangTerbit(t, id);
        const walas = t.nir_kelas
          .filter((k) => k.periode_id === id)
          .sort((x, y) => bandingNilai(x.urutan, y.urutan) || bandingNilai(x.label, y.label))
          .map((k) => {
            const sek = t.nir_sekolah.find((s) => s.school_id === k.school_id);
            const pr = profilWalas(t, sek, k);
            return {
              kelas_id: k.id, label: k.label, wali_kelas_nama: k.wali_kelas_nama, walas_kunci: k.walas_kunci,
              profile_id: pr?.id ?? null, username: sek?.wali_kelas?.[k.walas_kunci]?.username ?? null, perlu_akun: !pr,
            };
          });
        return { boleh: penghalang.length === 0, penghalang, walas };
      },
    },

    nir_ikat_walas: {
      arg: ["p_school", "p_walas"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        const daftar = a.p_walas;
        if (!Array.isArray(daftar)) angkat("nir:batch_tidak_sah");
        if (daftar.length < 1 || daftar.length > 200) angkat("nir:batch_tidak_sah");
        if (daftar.some((b) => !objek(b))) angkat("nir:batch_tidak_sah");
        const sek = t.nir_sekolah.find((s) => s.school_id === a.p_school);
        if (!sek) angkat("nir:sekolah_tidak_ada");
        const salah = daftar.filter((r) => !String(r.walas_kunci ?? "").trim()
          || !(uuidSah(r.profile_id) && t.profiles.some((p) => p.id === r.profile_id.toLowerCase() && p.peran === "WaliKelas" && p.school_id === a.p_school && p.username === r.username)));
        if (salah.length) angkat("nir:akun_tidak_sah", salah.map((r) => String(r.username ?? "").trim() || "(kosong)").join(", "));
        const tambah = {};
        for (const r of daftar) tambah[r.walas_kunci] = { nama: r.nama ?? null, username: r.username ?? null, profile_id: String(r.profile_id).toLowerCase() };
        ubah(t, "nir_sekolah", sek, { wali_kelas: { ...sek.wali_kelas, ...tambah } }, {});
        return { ok: true, jumlah: Object.keys(tambah).length };
      },
    },

    nir_terbitkan: {
      arg: ["p_periode"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        const id = keUuid(a.p_periode);
        const per = t.nir_periode.find((p) => p.id === id);
        if (!per) angkat("nir:periode_tidak_ada");
        if (per.status === "terbit") return { ok: true, sudah_terbit: true };
        const pg = penghalangTerbit(t, id);
        if (pg.length) angkat("nir:terhalang", pg);
        const ctx = { sedangTerbit: true };
        const sek = t.nir_sekolah.find((s) => s.school_id === per.school_id);
        let kelas = 0;
        for (const k of t.nir_kelas.filter((x) => x.periode_id === id)) {
          ubah(t, "nir_kelas", k, { walas_profile_id: sek?.wali_kelas?.[k.walas_kunci]?.profile_id ?? null }, ctx);
          kelas++;
        }
        let token = 0;
        const muridIds = new Set(t.nir_siswa_periode.filter((s) => s.periode_id === id).map((s) => s.murid_id));
        for (const m of t.nir_murid.filter((x) => muridIds.has(x.id) && !POLA_TOKEN.test(x.token ?? ""))) {
          ubah(t, "nir_murid", m, { token: buatToken(), token_dibuat_pada: sekarang() }, ctx);
          token++;
        }
        ubah(t, "nir_periode", per, { status: "terbit", terbit_pada: sekarang(), terbit_oleh: h.uid }, ctx);
        catatLog(t, { jenis: "terbit", school_id: per.school_id, periode_id: id, pelaku: h.uid });
        return { ok: true, jumlah_kelas: kelas, jumlah_siswa: muridIds.size, token_diperbaiki: token };
      },
    },

    nir_tarik_terbit: {
      arg: ["p_periode"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        const id = keUuid(a.p_periode);
        const per = t.nir_periode.find((p) => p.id === id);
        if (!per) angkat("nir:periode_tidak_ada");
        if (per.status !== "terbit") return { ok: true, sudah_draf: true };
        ubah(t, "nir_periode", per, { status: "draf", terbit_pada: null, terbit_oleh: null }, {});
        catatLog(t, { jenis: "tarik_terbit", school_id: per.school_id, periode_id: id, pelaku: h.uid });
        return { ok: true };
      },
    },

    nir_atur_murid_aktif: {
      arg: ["p_murid", "p_aktif", "p_alasan"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        if (a.p_aktif == null) angkat("nir:masukan_tidak_sah");
        if (!a.p_aktif && !["lulus", "pindah", "lainnya"].includes(a.p_alasan)) angkat("nir:alasan_tidak_sah");
        const id = keUuid(a.p_murid);
        const m = t.nir_murid.find((x) => x.id === id);
        if (!m) angkat("nir:murid_tidak_ada");
        ubah(t, "nir_murid", m, { aktif: !!a.p_aktif, nonaktif_alasan: a.p_aktif ? null : a.p_alasan, nonaktif_pada: a.p_aktif ? null : sekarang() }, {});
        catatLog(t, { jenis: a.p_aktif ? "murid_aktif" : "murid_nonaktif", school_id: m.school_id, murid_id: id, pelaku: h.uid });
        return { ok: true, aktif: !!a.p_aktif };
      },
    },

    nir_setujui_tindak_lanjut: {
      arg: ["p_ids"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        const ids = a.p_ids;
        if (!Array.isArray(ids) || ids.length < 1 || ids.length > 500) angkat("nir:batch_tidak_sah");
        const sah = new Set(ids.map(keUuid));
        const calon = t.nir_tindak_lanjut
          .filter((x) => sah.has(x.id) && x.status === "menunggu_persetujuan")
          .sort((x, y) => bandingNilai(x.versi, y.versi) || bandingNilai(x.dibuat_pada, y.dibuat_pada));
        for (const c of calon) {
          const lama = t.nir_tindak_lanjut.filter((x) => x.template_kode === c.template_kode && (x.school_id ?? null) === (c.school_id ?? null)
            && x.indikator === c.indikator && x.kategori === c.kategori && x.status === "disetujui" && x.id !== c.id);
          for (const x of lama) ubah(t, "nir_tindak_lanjut", x, { status: "diganti", diganti_pada: sekarang() }, {});
          const kini = t.nir_tindak_lanjut.find((x) => x.id === c.id);
          ubah(t, "nir_tindak_lanjut", kini, { status: "disetujui", ditinjau_oleh: h.uid, ditinjau_pada: sekarang() }, {});
        }
        return { ok: true, jumlah: calon.length, dilewati: ids.length - calon.length };
      },
    },

    nir_tolak_tindak_lanjut: {
      arg: ["p_ids", "p_catatan"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        const ids = a.p_ids;
        if (!Array.isArray(ids) || ids.length < 1 || ids.length > 500) angkat("nir:batch_tidak_sah");
        if (a.p_catatan != null && String(a.p_catatan).length > 1000) angkat("nir:catatan_terlalu_panjang");
        const sah = new Set(ids.map(keUuid));
        const calon = t.nir_tindak_lanjut.filter((x) => sah.has(x.id) && x.status === "menunggu_persetujuan");
        const catatan = String(a.p_catatan ?? "").trim() || null;
        for (const c of calon) ubah(t, "nir_tindak_lanjut", c, { status: "ditolak", catatan_peninjau: catatan, ditinjau_oleh: h.uid, ditinjau_pada: sekarang() }, {});
        return { ok: true, jumlah: calon.length, dilewati: ids.length - calon.length };
      },
    },

    nir_tindak_lanjut_tinjauan: {
      arg: ["p_ids"],
      jalankan(t, a, h) {
        wajibAdmin(h);
        const ids = a.p_ids;
        if (!Array.isArray(ids) || ids.length < 1 || ids.length > 500) angkat("nir:batch_tidak_sah");
        const sah = new Set(ids.map(keUuid));
        const baris = t.nir_tindak_lanjut
          .filter((x) => sah.has(x.id))
          .sort((x, y) => bandingNilai(x.id, y.id))
          .map((x) => ({ id: x.id, catatan_peninjau: x.catatan_peninjau, dibuat_oleh: x.dibuat_oleh, ditinjau_oleh: x.ditinjau_oleh }));
        return { ok: true, baris };
      },
    },
  };

  /** Fungsi yang ada di database tetapi hak jalankannya dicabut dari semua peran API. */
  const RPC_TERTUTUP = new Set(["nir_token_baru", "nir_hmac", "nir_klien", "nir_data_publik", "nir_template_publik", "nir_penghalang_terbit", "nir_tahap_sah", "nir_jenis", "nir_larik_teks", "nir_pilih_kunci"]);

  async function rpc(nama, args = {}) {
    const argJson = json(args ?? {});
    riwayat.push({ jenis: "rpc", nama, arg: Object.keys(argJson ?? {}) });
    await tunda();
    try {
      const h = helper(db, pengguna?.id);
      if (RPC_TERTUTUP.has(nama)) throw new GalatTiruanSql("42501", `permission denied for function ${nama}`, null, null, h.anon ? 401 : 403);
      const def = RPC[nama];
      const kunci = Object.keys(argJson ?? {}).sort();
      if (!def || kunci.join(",") !== [...def.arg].sort().join(",")) {
        throw new GalatTiruanSql("PGRST202", `Could not find the function public.${nama}(${kunci.join(", ")}) in the schema cache`, null, null, 404);
      }
      if (h.anon && !def.anon) throw new GalatTiruanSql("42501", `permission denied for function ${nama}`, null, null, 401);
      const data = transaksi((t) => json(def.jalankan(t, argJson, helper(t, pengguna?.id))));
      return { data, error: null, count: null, status: 200, statusText: "OK" };
    } catch (e) {
      const error = bentukGalat(e);
      return { data: null, error, count: null, status: e?.status ?? 400, statusText: error.code };
    }
  }

  // ── Edge Function ──

  function galatHttp(status, badan) {
    const e = new Error("Edge Function returned a non-2xx status code");
    e.name = "FunctionsHttpError";
    e.context = new Response(JSON.stringify(badan), { status, headers: { "Content-Type": "application/json" } });
    return e;
  }

  /** Penangan bawaan create-user: bentuk body dan jawaban sama dengan supabase/functions/create-user. */
  async function createUserBawaan(body, k) {
    if (!k.pengguna) return { status: 401, badan: { error: "Tidak ada token." } };
    if (k.profil?.peran !== "AdminFammi") return { status: 403, badan: { error: "Cuma AdminFammi yang boleh membuat akun baru." } };
    const PERAN = ["AdminFammi", "Yayasan", "KepalaSekolah", "WakilKepalaSekolah", "WaliKelas", "OrangTua", "Siswa", "KepalaUnit", "HumanCapital", "Pegawai", "Manajemen"];
    const buatSatu = (r) => {
      const { nama, username, peran, school_id, cakupan, password } = r ?? {};
      if (!nama || !username || !peran) return { ok: false, username, error: "Field wajib: nama, username, peran." };
      if (!PERAN.includes(peran)) return { ok: false, username, error: `peran harus salah satu dari: ${PERAN.join(", ")}` };
      const u = String(username).trim();
      if (db.profiles.some((p) => p.username === u)) return { ok: false, username: u, error: "Gagal buat auth user: A user with this email address has already been registered" };
      const id = buatId();
      transaksi((t) => sisip(t, "profiles", { id, username: u, nama, peran, school_id: school_id || null, cakupan: Array.isArray(cakupan) && cakupan.length ? cakupan : null, murid_id: null }, {}));
      return { ok: true, nama, username: u, password: password || buatPin(), user_id: id };
    };
    if (body?.reset_user_id) return { status: 200, badan: { ok: true, username: body.reset_username, password: buatPin() } };
    if (Array.isArray(body?.reset_users)) return { status: 200, badan: { ok: true, results: body.reset_users.map((r) => ({ ok: true, user_id: r.user_id, username: r.username, password: buatPin() })) } };
    const hapusSatu = (id) => {
      const p = db.profiles.find((x) => x.id === id);
      if (!p) return { ok: false, id, error: "Gagal hapus profile: tidak ada" };
      transaksi((t) => hapus(t, "profiles", t.profiles.find((x) => x.id === id), {}));
      return { ok: true, id };
    };
    if (body?.delete_user_id) {
      const r = hapusSatu(body.delete_user_id);
      return r.ok ? { status: 200, badan: r } : { status: 500, badan: { error: r.error } };
    }
    if (Array.isArray(body?.delete_user_ids)) return { status: 200, badan: { ok: true, results: body.delete_user_ids.map(hapusSatu) } };
    if (Array.isArray(body?.users)) return { status: 200, badan: { ok: true, results: body.users.map(buatSatu) } };
    const r = buatSatu(body);
    return r.ok ? { status: 200, badan: r } : { status: 500, badan: { error: r.error } };
  }

  const penanganFungsi = { "create-user": createUserBawaan, ...(opsi.fungsi ?? {}) };

  const functions = {
    async invoke(nama, opsiInvoke = {}) {
      const body = json(opsiInvoke.body ?? null);
      riwayat.push({ jenis: "invoke", nama, aksi: body?.aksi ?? null });
      await tunda();
      const p = penanganFungsi[nama];
      if (p && typeof p === "object" && typeof p.functions?.invoke === "function") return p.functions.invoke(nama, { ...opsiInvoke, body });
      if (typeof p !== "function") return { data: null, error: galatHttp(404, { code: "NOT_FOUND", message: "Requested function was not found" }) };
      const k = { pengguna: pengguna ? { ...pengguna } : null, profil: salin(profilDari(db, pengguna?.id)) };
      let hasil;
      try {
        hasil = await p(body, k);
      } catch (e) {
        return { data: null, error: galatHttp(500, { error: String(e?.message ?? e) }) };
      }
      const status = hasil?.status ?? 200;
      const badan = hasil && Object.prototype.hasOwnProperty.call(hasil, "badan") ? hasil.badan : hasil;
      if (status < 200 || status >= 300) return { data: null, error: galatHttp(status, badan) };
      return { data: json(badan), error: null };
    },
  };

  // ── Auth ──

  const sesi = () => (pengguna ? { user: { id: pengguna.id }, access_token: "tiruan", token_type: "bearer" } : null);
  const auth = {
    async getSession() { return { data: { session: sesi() }, error: null }; },
    async getUser() { return { data: { user: pengguna ? { id: pengguna.id } : null }, error: null }; },
    onAuthStateChange(fn) {
      pendengarAuth.add(fn);
      return { data: { subscription: { unsubscribe: () => pendengarAuth.delete(fn) } } };
    },
    async signOut() {
      kendali.sebagai(null);
      return { error: null };
    },
  };

  // ── Kendali tiruan (khusus dev dan uji) ──

  const kendali = {
    db,
    /** Ganti pengguna. Profil dibuat bila belum ada (peran, school_id, username dari objek). */
    sebagai(p) {
      pengguna = p ? { ...p } : null;
      if (p?.id && p.peran && !db.profiles.some((x) => x.id === p.id)) {
        db.profiles.push(isiBawaan("profiles", { id: p.id, peran: p.peran, school_id: p.school_id ?? null, username: p.username ?? null, nama: p.nama ?? null, cakupan: p.cakupan ?? null }));
      }
      for (const fn of pendengarAuth) fn(pengguna ? "SIGNED_IN" : "SIGNED_OUT", sesi());
      return kendali;
    },
    pengguna: () => (pengguna ? { ...pengguna } : null),
    /** Tanam baris apa adanya (melewati grant, RLS, trigger, dan CHECK); kolom kosong diisi bawaan. */
    tanam(tabel, baris) {
      if (!KOLOM[tabel]) throw new Error(`tabel tiruan tidak dikenal: ${tabel}`);
      const hasil = [].concat(baris).map((b) => {
        const x = isiBawaan(tabel, json(b));
        if (tabel === "nir_murid" && x.token == null) x.token = buatToken();
        db[tabel].push(x);
        return salin(x);
      });
      return Array.isArray(baris) ? hasil : hasil[0];
    },
    /** Salinan isi satu tabel (melewati RLS). */
    baca: (tabel) => salin(db[tabel]),
    riwayat,
    aturPaksaPublik(kode) { paksaPublik = kode ?? null; return kendali; },
    aturJeda(ms) { jeda = ms; return kendali; },
    aturKlien(k) { kunciKlien = k; return kendali; },
  };

  if (opsi.tabel) for (const [t, b] of Object.entries(opsi.tabel)) kendali.tanam(t, b);
  if (opsi.pengguna) kendali.sebagai(opsi.pengguna);

  return {
    from: (tabel) => new Kueri(tabel),
    rpc,
    functions,
    auth,
    tiruan: kendali,
  };
}
