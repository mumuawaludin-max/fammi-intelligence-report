// Alat murni layar CMS New Intelligence Report (arsitektur bagian 7 dan 8.3).
// Tanpa React, tanpa Supabase: diuji alat.test.js. Mesin (hitung, validasi, identitas) tetap
// di web/src/pages/nir/lib; berkas ini hanya menyusun masukan, pesan, dan usulan layar.

import { namaTanpaGelar, waliKelasUtama } from "../../../nir/lib/teks.js";
import { LABEL_BAWAAN } from "./kerangka.js";
import { jenjangDokumen } from "../../../nir/lib/validasi.js";

// ── Pesan galat ───────────────────────────────────────────────────────────────────────────────

/** Pesan untuk galat `nir:<kode>` dari fungsi database dan mesin. */
export const PESAN_NIR = Object.freeze({
  bukan_admin: "Akun ini bukan Admin Fammi.",
  tidak_berizin: "Akun ini tidak berhak melakukan aksi ini.",
  batch_tidak_sah: "Isi kiriman tidak sah atau terlalu banyak baris sekaligus.",
  masukan_tidak_sah: "Isian tidak sah.",
  kelengkapan_tidak_sah: "Label periode, tempat, tanggal, atau kepala sekolah kosong atau terlalu panjang.",
  murid_tidak_ada: "Siswa tidak ditemukan.",
  periode_tidak_ada: "Periode tidak ditemukan.",
  periode_sudah_terbit: "Periode ini sudah terbit. Tarik terbit dulu sebelum menyimpan draf baru.",
  periode_terbit_terkunci: "Periode yang sudah terbit tidak bisa diubah.",
  muat_kedaluwarsa: "Upaya simpan ini sudah digantikan upaya lain. Tekan Ulangi simpan.",
  kunci_berubah: "Baris draf tidak cocok dengan periode atau sekolah yang sedang disimpan.",
  kunci_ganda: "Ada kunci ganda di baris draf.",
  jenis_tidak_sah: "Jenis baris draf tidak dikenal.",
  periode_admin_belum_ditulis: "Data periode belum tertulis. Tekan Ulangi simpan.",
  kelas_belum_ditulis: "Data kelas belum tertulis. Tekan Ulangi simpan.",
  jumlah_tidak_cocok: "Jumlah kelas atau siswa yang tertulis tidak sama dengan dataset. Tekan Ulangi simpan.",
  tindak_lanjut_terkunci: "Teks tindak lanjut yang sudah ditinjau tidak bisa diubah. Buat versi baru.",
  tahap_tidak_sah: "Jumlah tahap tindak lanjut tidak sesuai template.",
  status_tidak_sah: "Status tidak sah.",
  catatan_terlalu_panjang: "Catatan paling panjang 1000 karakter.",
  alasan_tidak_sah: "Alasan nonaktif wajib lulus, pindah, atau lainnya.",
  template_tidak_sah: "Template tidak sah.",
  template_terkunci: "Versi template yang sudah aktif atau diarsipkan tidak bisa diubah. Simpan sebagai versi baru.",
  template_tidak_aktif: "Versi template sekolah ini belum aktif.",
  transisi_tidak_sah: "Perubahan status template ini tidak diizinkan.",
  sekolah_tidak_ada: "Pengaturan sekolah belum dibuat.",
  logo_wajib: "Sekolah belum punya logo. Unggah logo PNG di tab Sekolah, lalu ulangi simpan draf.",
  terhalang: "Periode belum bisa terbit. Periksa daftar penghalang.",
  tanggal_acuan_kosong: "Tanggal acuan periode kosong.",
  kode_periode_tidak_sah: "Kode periode wajib berbentuk TTTT-BB, mis. 2026-11.",
  akun_tidak_sah: "Akun wali kelas tidak sah untuk sekolah ini",
  bukan_kepsek: "Akun ini bukan akun kepala sekolah rapor.",
  bukan_walas: "Akun ini bukan wali kelas rapor yang terbit.",
  nama_tidak_sah: "Nama belum sesuai. Tulis satu nama, paling panjang 80 karakter.",
  nama_dipakai: "Nama ini sudah dipakai akun wali kelas lain di sekolah ini.",
  antrian_identitas_belum_kosong: "Masih ada siswa di antrian pencocokan yang belum diputuskan.",
  dataset_bergalat: "Dataset masih punya galat validasi.",
  siswa_tanpa_murid: "Ada siswa yang belum terhubung ke data murid.",
});

/** Label penghalang terbit dari nir_periksa_terbit. */
export const LABEL_PENGHALANG = Object.freeze({
  draf_belum_lengkap: "Draf belum tersimpan lengkap",
  modul_nonaktif: "Modul Rapor Karakter belum aktif untuk sekolah ini",
  template_tidak_aktif: "Versi template belum aktif",
  sidik_berubah: "Formula di Superhuman berubah dari template",
  tindak_lanjut_belum_disetujui: "Tindak lanjut belum disetujui",
  tindak_lanjut_tahap_salah: "Jumlah tahap tindak lanjut tidak sesuai template",
  kelas_tanpa_akun: "Kelas belum punya akun wali kelas",
  periode_tidak_ada: "Periode tidak ditemukan",
});

/**
 * Ubah galat Supabase atau Error menjadi teks untuk toast.
 * `nir:<kode>` dipetakan ke PESAN_NIR; rincian (details) ikut bila ada dan pendek.
 */
export function pesanGalatNir(galat) {
  if (!galat) return "";
  const pesan = String(galat.message ?? galat ?? "");
  const m = /nir:([a-z_]+)/.exec(pesan);
  if (m) {
    const dasar = PESAN_NIR[m[1]] ?? `Galat ${m[1]}.`;
    const rincian = galat.details && String(galat.details).length <= 200 ? String(galat.details) : "";
    if (m[1] === "terhalang") return dasar;
    return rincian ? `${dasar.replace(/\.$/, "")}: ${rincian}` : dasar;
  }
  if (/Failed to fetch|NetworkError|network/i.test(pesan)) return "Koneksi terputus. Coba lagi.";
  return pesan || "Terjadi galat.";
}

// ── Kode periode ──────────────────────────────────────────────────────────────────────────────

export const POLA_KODE_PERIODE = /^[0-9]{4}-[0-9]{2}(-[a-z0-9]+)?$/;
export const POLA_KODE_AKUN = /^[a-z0-9]{2,12}$/;

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/**
 * Usulan kode, label, dan tanggal acuan periode. Bawaannya BULAN LALU dari tanggal (hari ini),
 * karena rapor bulan lalu biasanya ditarik bulan ini. Bila sekolah sudah punya periode di bulan
 * itu atau sesudahnya, usulannya bulan sesudah periode terakhir, supaya "Tarik periode baru"
 * tidak menyodorkan kode yang sudah terpakai. `daftar` = periode sekolah ({ kode }).
 */
export function usulanPeriode(tanggal = new Date(), daftar = []) {
  const lalu = new Date(tanggal.getFullYear(), tanggal.getMonth() - 1, 1);
  const kodeBulan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  let kode = kodeBulan(lalu);
  const terakhir = (daftar ?? [])
    .map((p) => /^([0-9]{4})-([0-9]{2})/.exec(String(p?.kode ?? "").trim()))
    .filter((m) => m && Number(m[2]) >= 1 && Number(m[2]) <= 12)
    .map((m) => `${m[1]}-${m[2]}`)
    .sort()
    .pop();
  if (terakhir && terakhir >= kode) {
    const [t, b] = terakhir.split("-").map(Number);
    kode = kodeBulan(new Date(t, b, 1));
  }
  return { kode, label: labelDariKode(kode), tanggal_acuan: `${kode}-01` };
}

/** Tanggal acuan (TTTT-BB-HH) dari kode periode. */
export function tanggalAcuanDariKode(kode) {
  const m = /^([0-9]{4})-([0-9]{2})/.exec(String(kode ?? ""));
  return m ? `${m[1]}-${m[2]}-01` : null;
}

/** Label bawaan ("November 2026") dari kode periode; null bila kode belum berbentuk TTTT-BB. */
export function labelDariKode(kode) {
  const m = /^([0-9]{4})-([0-9]{2})/.exec(String(kode ?? "").trim());
  const b = m ? Number(m[2]) : 0;
  return b >= 1 && b <= 12 ? `${BULAN[b - 1]} ${m[1]}` : null;
}

/**
 * Peringatan label periode: bulan atau tahun di label berbeda dari kode. Tidak menghalangi simpan,
 * karena label bebas ("Semester Ganjil") atau koreksi yang disengaja tetap sah. Label kembar
 * ditangani `penghalangLabelPeriode`.
 */
export function peringatanLabelPeriode({ kode, label }) {
  const hasil = [];
  const teks = String(label ?? "").trim();
  const m = /^([0-9]{4})-([0-9]{2})/.exec(String(kode ?? "").trim());
  if (teks && m) {
    const kecil = teks.toLowerCase();
    const bulanLabel = BULAN.map((n, i) => (new RegExp(`\\b${n.toLowerCase()}\\b`).test(kecil) ? i + 1 : 0)).filter(Boolean);
    const tahunLabel = (kecil.match(/\b(19|20)[0-9]{2}\b/g) ?? []).map(Number);
    const bulanKode = Number(m[2]);
    const tahunKode = Number(m[1]);
    if (bulanLabel.length > 0 && !bulanLabel.includes(bulanKode)) {
      hasil.push(`Bulan di label (${BULAN[bulanLabel[0] - 1]}) berbeda dari bulan kode ${kode} (${BULAN[bulanKode - 1] ?? m[2]}).`);
    }
    if (tahunLabel.length > 0 && !tahunLabel.includes(tahunKode)) {
      hasil.push(`Tahun di label (${tahunLabel[0]}) berbeda dari tahun kode ${kode}.`);
    }
  }
  return hasil;
}

const rataLabel = (t) => String(t ?? "").trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Penghalang simpan: label sama persis (abaikan huruf besar dan spasi ganda) dengan periode lain
 * milik sekolah yang sama. Label tampil di rapor orang tua dan pemilih periode, jadi dua periode
 * berlabel sama tidak bisa dibedakan. `daftar` = periode sekolah dari database; periode berkode
 * sama (yang akan ditimpa) dilewati. Mengembalikan pesan, atau null bila aman.
 */
export function penghalangLabelPeriode({ kode, label, daftar = [] }) {
  const teks = rataLabel(label);
  if (!teks) return null;
  const kembar = (daftar ?? []).find((p) => p.kode !== kode && rataLabel(p.label) === teks);
  return kembar ? `Label "${String(label).trim()}" sudah dipakai periode ${kembar.kode}. Ganti label supaya orang tua bisa membedakan keduanya.` : null;
}

// ── Template per periode ─────────────────────────────────────────────────────────────────────
// Satu sekolah boleh punya lebih dari satu rubrik (mis. KB-TK A dan TK B), masing-masing satu
// template. Template ditetapkan per PERIODE (nir_periode.template_kode); template di nir_sekolah
// hanya bawaan yang terpilih saat penarikan dibuka. Server hanya mensyaratkan template aktif.

export const kunciTemplate = (t) => `${t?.kode ?? t?.template_kode}@${Number(t?.versi ?? t?.template_versi)}`;

/**
 * Template aktif yang bisa dipakai menarik periode sekolah, urut: bawaan sekolah, lalu yang
 * pernah dipakai periode sekolah ini, lalu sisanya menurut kode dan versi terbaru.
 * @returns {Array<{ kunci: string, template: object, bawaan: boolean, pernah: boolean }>}
 */
export function pilihanTemplatePeriode({ daftarTemplate = [], nirSekolah = null, daftarPeriode = [] }) {
  const kunciBawaan = nirSekolah ? kunciTemplate(nirSekolah) : null;
  const kodePernah = new Set((daftarPeriode ?? []).map((p) => p.template_kode));
  const peringkat = (x) => (x.bawaan ? 0 : x.pernah ? 1 : 2);
  return (daftarTemplate ?? [])
    .filter((t) => t.status === "aktif")
    .map((t) => ({ kunci: kunciTemplate(t), template: t, bawaan: kunciTemplate(t) === kunciBawaan, pernah: kodePernah.has(t.kode) }))
    .sort((a, b) => peringkat(a) - peringkat(b)
      || String(a.template.kode).localeCompare(String(b.template.kode))
      || Number(b.template.versi) - Number(a.template.versi));
}

/**
 * Template awal sebuah alur penarikan: template periode yang ditarik ulang bila masih aktif,
 * lalu bawaan sekolah, lalu pilihan pertama. Null bila tidak ada template aktif.
 */
export function templateAwalPeriode(pilihan, periodeLama = null) {
  if (periodeLama) {
    const sama = pilihan.find((x) => x.kunci === kunciTemplate(periodeLama))
      ?? pilihan.find((x) => x.template.kode === periodeLama.template_kode);
    if (sama) return sama.kunci;
  }
  return (pilihan.find((x) => x.bawaan) ?? pilihan[0])?.kunci ?? null;
}

/**
 * Penghalang: kode periode sudah dipakai periode sekolah ini dengan template LAIN. Satu kode
 * hanya untuk satu template, karena menyimpan draf berkode sama menimpa periode itu. Versi lain
 * dari template yang sama tetap boleh (koreksi rubrik). Mengembalikan pesan, atau null.
 */
export function penghalangTemplatePeriode({ kode, template, daftar = [] }) {
  if (!template) return null;
  const bentrok = (daftar ?? []).find((p) => p.kode === String(kode ?? "").trim() && p.template_kode !== template.kode);
  if (!bentrok) return null;
  const dasar = /^[0-9]{4}-[0-9]{2}/.exec(bentrok.kode)?.[0] ?? bentrok.kode;
  return `Kode ${bentrok.kode} sudah dipakai periode ${bentrok.label} dengan template ${bentrok.template_kode}. Satu kode hanya untuk satu template: beri akhiran, mis. ${dasar}-b, dan label yang berbeda.`;
}

// ── Username wali kelas (D4, D5) ──────────────────────────────────────────────────────────────

/** Slug username (D5): huruf kecil tanpa diakritik, pemisah '-', maks 24. */
export function slugUsername(nama) {
  return String(nama ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24)
    .replace(/-+$/g, "") || "walas";
}

/** Username dasar `kode_akun.slug(nama tanpa gelar)`. */
export function usernameDasar(kodeAkun, namaWalas) {
  // Kelas dengan dua wali kelas: akun milik wali kelas pertama.
  return `${kodeAkun}.${slugUsername(namaTanpaGelar(waliKelasUtama(namaWalas)))}`;
}

/** Daftar calon username untuk dicari di profiles: dasar, dasar2, ..., dasar{n}. */
export function calonUsername(dasar, n = 9) {
  const hasil = [dasar];
  for (let i = 2; i <= n; i++) hasil.push(`${dasar}${i}`);
  return hasil;
}

/**
 * Rencana akun wali kelas untuk terbit (arsitektur 7.3 langkah 2).
 * @param {Array<{kelas_id, label, wali_kelas_nama, walas_kunci, profile_id, username, perlu_akun}>} walas
 *   keluaran nir_periksa_terbit
 * @param {{ kodeAkun: string, schoolId: string,
 *   profil: Array<{id, username, peran, school_id}> }} konteks profil = hasil cari username calon
 * @returns {Array<{ walas_kunci, nama, username, profile_id: string|null, status: 'terikat'|'pakai_lama'|'baru',
 *   kelas: Array<{kelas_id, label}> }>}
 *   terikat = sudah diikat sebelumnya; pakai_lama = akun WaliKelas sekolah ini ditemukan (PIN lama);
 *   baru = dibuat lewat create-user.
 */
export function rencanaAkunWalas(walas, { kodeAkun, schoolId, profil = [] }) {
  const perUsername = new Map(profil.map((p) => [p.username, p]));
  const dipakaiRencana = new Set();
  const perKunci = new Map();
  for (const w of walas ?? []) {
    const ada = perKunci.get(w.walas_kunci);
    if (ada) {
      ada.kelas.push({ kelas_id: w.kelas_id, label: w.label });
      continue;
    }
    if (!w.perlu_akun) {
      perKunci.set(w.walas_kunci, { walas_kunci: w.walas_kunci, nama: waliKelasUtama(w.wali_kelas_nama), username: w.username, profile_id: w.profile_id, status: "terikat", kelas: [{ kelas_id: w.kelas_id, label: w.label }] });
      if (w.username) dipakaiRencana.add(w.username);
      continue;
    }
    const dasar = usernameDasar(kodeAkun, w.wali_kelas_nama);
    let pilihan = null;
    for (const u of calonUsername(dasar, 99)) {
      if (dipakaiRencana.has(u)) continue;
      const p = perUsername.get(u);
      if (!p) { pilihan = { username: u, profile_id: null, status: "baru" }; break; }
      if (p.peran === "WaliKelas" && p.school_id === schoolId) { pilihan = { username: u, profile_id: p.id, status: "pakai_lama" }; break; }
    }
    if (!pilihan) pilihan = { username: `${dasar}x`, profile_id: null, status: "baru" };
    dipakaiRencana.add(pilihan.username);
    perKunci.set(w.walas_kunci, { walas_kunci: w.walas_kunci, nama: waliKelasUtama(w.wali_kelas_nama), ...pilihan, kelas: [{ kelas_id: w.kelas_id, label: w.label }] });
  }
  return [...perKunci.values()];
}

// ── Pemeriksa tulisan (CLAUDE.md, aturan penulisan) ───────────────────────────────────────────

/** Kata klise yang dilarang aturan penulisan CLAUDE.md. */
export const KATA_KLISE = Object.freeze([
  "sangat penting", "perlu dicatat", "pada dasarnya", "sesungguhnya", "tentu saja", "dengan demikian",
  "merupakan", "terdapat", "komprehensif", "holistik", "robust", "seamless", "tergrounding",
  "synergy", "leverage", "utilize", "delve",
]);

/**
 * Peringatan tulisan untuk satu teks: em-dash (termasuk "--") dan kata klise.
 * @returns {Array<{ kode: 'em_dash'|'klise', teks: string }>}
 */
export function periksaTulisan(teks) {
  const t = String(teks ?? "");
  const hasil = [];
  if (/[—–]|--/.test(t)) hasil.push({ kode: "em_dash", teks: "Memuat tanda pisah panjang. Pakai koma, titik koma, atau pecah kalimat." });
  const kecil = t.toLowerCase();
  for (const k of KATA_KLISE) {
    const pola = new RegExp(`(^|[^\\p{L}])${k.replace(/\s+/g, "\\s+")}($|[^\\p{L}])`, "u");
    if (pola.test(kecil)) hasil.push({ kode: "klise", teks: `Memuat kata klise "${k}".` });
  }
  return hasil;
}

// ── Registri identitas (arsitektur 7.1 langkah 5) ─────────────────────────────────────────────

/**
 * Susun registri untuk cocokkanIdentitas dari baris database sekolah itu.
 * Murid tanpa baris nir_siswa_periode (yatim) tidak dibaca (C3). Kelas terakhir diambil dari
 * periode terbit terbaru, lalu periode draf terbaru.
 */
export function registriIdentitas({ periode = [], kelas = [], siswaPeriode = [], murid = [], alias = [] }) {
  const terbit = new Set(periode.filter((p) => p.status === "terbit").map((p) => p.id));
  const per = new Map(periode.map((p) => [p.id, p]));
  const kelasPer = new Map(kelas.map((k) => [k.id, k]));
  const milik = new Map();
  for (const s of siswaPeriode) {
    if (!milik.has(s.murid_id)) milik.set(s.murid_id, []);
    milik.get(s.murid_id).push(s);
  }
  const daftar = [];
  for (const m of murid) {
    const baris = (milik.get(m.id) ?? []).slice().sort((a, b) => {
      const pa = per.get(a.periode_id), pb = per.get(b.periode_id);
      return Number(terbit.has(b.periode_id)) - Number(terbit.has(a.periode_id))
        || String(pb?.tanggal_acuan ?? "").localeCompare(String(pa?.tanggal_acuan ?? ""));
    });
    if (!baris.length) continue;
    daftar.push({
      id: m.id, kunci_nama: m.kunci_nama, nama: m.nama, aktif: m.aktif,
      kelas_terakhir: kelasPer.get(baris[0].kelas_id)?.kelas_kunci ?? null,
      punya_periode: true,
    });
  }
  const sah = new Set(daftar.map((m) => m.id));
  return {
    ada_periode_terbit: terbit.size > 0,
    murid: daftar,
    alias: alias.filter((a) => sah.has(a.murid_id)).map((a) => ({ murid_id: a.murid_id, kunci_nama: a.kunci_nama })),
  };
}

// ── Dokumen dan jenjang ───────────────────────────────────────────────────────────────────────

/**
 * Cocokkan dokumen Superhuman ke jenjang lewat pola template (cara 'dokumen').
 * @returns {Array<{ id, judul, jenjang: string|null }>}
 */
export function cocokkanDokumenJenjang(dokumen, template) {
  const j = template?.sumber?.jenjang ?? {};
  const pola = j.cara === "dokumen" ? (j.pola ?? []) : [];
  return (dokumen ?? []).map((d) => ({ ...d, jenjang: pola.length ? jenjangDokumen(d.judul, pola) : null }));
}

/** Urutan jenjang template (larik) atau null bila "alami". */
export function urutanJenjang(template) {
  const u = template?.sumber?.jenjang?.urutan;
  return Array.isArray(u) ? u : null;
}

// ── Lain-lain ─────────────────────────────────────────────────────────────────────────────────

/** Pecah larik jadi potongan berukuran n. */
export function potong(larik, n) {
  const hasil = [];
  for (let i = 0; i < (larik ?? []).length; i += n) hasil.push(larik.slice(i, i + n));
  return hasil;
}

/**
 * Label dokumen di ringkasan sumber: jenjang hanya ditempel bila judul belum diakhiri "(jenjang)",
 * supaya judul Superhuman yang sudah menyebut jenjangnya tidak tampil dobel.
 */
export function labelDokumen(judul, jenjang) {
  const j = String(judul ?? "").trim();
  if (!jenjang) return j;
  return j.endsWith(`(${jenjang})`) ? j : `${j} (${jenjang})`;
}

/** Ringkasan angka validasi dari dataset (dibaca apa adanya, tidak dihitung ulang). */
export function ringkasDataset(dataset) {
  const p = dataset?.periode ?? {};
  return {
    jumlah_siswa: p.jumlah_siswa ?? 0,
    jumlah_kelas: p.jumlah_kelas ?? 0,
    jumlah_terbaik: p.jumlah_terbaik ?? 0,
    jumlah_perlu_perhatian: p.jumlah_perlu_perhatian ?? 0,
    jumlah_belum_lengkap: p.jumlah_belum_lengkap ?? 0,
    jumlah_pdf_ditahan: p.jumlah_pdf_ditahan ?? 0,
    jumlah_pdf: p.jumlah_pdf ?? 0,
    jumlah_tindak_lanjut: p.jumlah_tindak_lanjut ?? 0,
    jumlah_siswa_tindak_lanjut: p.jumlah_siswa_tindak_lanjut ?? 0,
    tindak_lanjut_per_kategori: p.tindak_lanjut_per_kategori ?? {},
    jumlah_kunci_tindak_lanjut: (p.kunci_tindak_lanjut_terpakai ?? []).length,
    per_jenjang: p.per_jenjang ?? {},
    jumlah_galat: dataset?.validasi?.galat?.length ?? 0,
    jumlah_peringatan: dataset?.validasi?.peringatan?.length ?? 0,
  };
}

/**
 * Baris master yang perlu ditulis sebagai versi baru: kunci yang belum ada, atau teksnya beda
 * dari versi terakhir (arsitektur 7.1 langkah 3). `lama` = baris tabel nir_tindak_lanjut
 * satu template dan satu cakupan sekolah.
 * @returns {Array<{indikator, kategori, tahap, versi}>}
 */
export function masterPerluDitulis(baru, lama) {
  const terakhir = new Map();
  for (const x of lama ?? []) {
    const k = `${x.indikator}|${x.kategori}`;
    const ada = terakhir.get(k);
    if (!ada || Number(x.versi) > Number(ada.versi)) terakhir.set(k, x);
  }
  const hasil = [];
  for (const b of baru ?? []) {
    const k = `${b.indikator}|${b.kategori}`;
    const t = terakhir.get(k);
    if (t && JSON.stringify(t.tahap) === JSON.stringify(b.tahap) && t.status !== "ditolak") continue;
    hasil.push({ indikator: b.indikator, kategori: b.kategori, tahap: b.tahap, versi: (t ? Number(t.versi) : 0) + 1 });
  }
  return hasil;
}

/** Template dengan versi baru berstatus draf: salinan dalam, kode sama, versi = maks + 1. */
/**
 * Salinan template untuk versi baru. Label tampilan yang belum ada di versi lama (mis.
 * lihat_praktik_baik) diisi teks bawaan supaya muncul di penyunting; label lama tidak diubah.
 */
export function templateVersiBaru(isi, versiTerakhir) {
  const t = JSON.parse(JSON.stringify(isi));
  t.versi = Number(versiTerakhir) + 1;
  if (t.tampilan?.label) t.tampilan.label = { ...LABEL_BAWAAN, ...t.tampilan.label };
  return t;
}

/** Apakah template punya tabel acuan bersidik null (aktivasi ditolak, arsitektur 6.3). */
export function adaSidikAcuanKosong(template) {
  return (template?.sidik_formula?.tabel_acuan ?? []).some((a) => a && a.sha256 == null);
}

/** sha256 dari JSON.stringify([]): sidik tabel acuan yang terbaca tanpa satu baris pun. */
export const SHA256_LARIK_KOSONG = "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945";

/**
 * Penghalang aktivasi dari sidik tabel acuan: sidik belum direkam (sha256 null), atau terekam dari
 * 0 baris (jumlah_baris 0 atau sha256 larik kosong). Sidik 0 baris hampir selalu berarti id tabel
 * atau id kolom acuan salah, dan akan "cocok" dengan tabel yang ikut kosong karena salah id juga.
 * @returns {string[]} pesan per tabel acuan; kosong bila boleh diaktifkan.
 */
export function penghalangSidikAcuan(template) {
  const hasil = [];
  for (const a of template?.sidik_formula?.tabel_acuan ?? []) {
    if (!a) continue;
    const nama = a.nama ? `${a.nama} (${a.tabel_id})` : a.tabel_id;
    if (a.sha256 == null) {
      hasil.push(`Tabel acuan ${nama} belum direkam sidiknya. Rekam sidik formula di langkah Sidik formula.`);
    } else if (a.jumlah_baris === 0 || a.sha256 === SHA256_LARIK_KOSONG) {
      hasil.push(`Tabel acuan ${nama} terbaca 0 baris saat sidik direkam. Kemungkinan id tabel atau id kolom acuan di template salah; periksa id-nya di Superhuman lalu rekam ulang sidik.`);
    }
  }
  return hasil;
}

/**
 * Tulis hasil aksi sidik-formula ke template (salinan): sha256 per peran kolom dan tabel acuan.
 * @param {object} template
 * @param {{ kolom: Record<string, {sha256: string|null}>, tabel_acuan: object[] }} sidik
 * @param {Array<{peran: string, id: string|null}>} peran semuaPeranKolom(template)
 * @param {string} diambilDari keterangan, mis. "api 16 Des 2026"
 */
export function terapkanSidik(template, sidik, peran, diambilDari) {
  const t = JSON.parse(JSON.stringify(template));
  const sf = t.sidik_formula ?? { algoritma: "sha256", normalisasi: "hapus_semua_spasi", kolom: {}, tabel_acuan: [] };
  sf.algoritma = "sha256";
  sf.normalisasi = "hapus_semua_spasi";
  sf.diambil_dari = diambilDari;
  const kolomBaru = {};
  const perId = new Map(peran.filter((p) => p.id).map((p) => [p.id, p.peran]));
  for (const [id, v] of Object.entries(sidik?.kolom ?? {})) {
    const p = perId.get(id);
    if (!p || !v?.sha256) continue;
    kolomBaru[p] = { ...(sf.kolom?.[p] ?? {}), id, sha256: v.sha256 };
  }
  sf.kolom = kolomBaru;
  const lamaAcuan = new Map((sf.tabel_acuan ?? []).map((a) => [a.tabel_id, a]));
  sf.tabel_acuan = (sidik?.tabel_acuan ?? []).map((a) => ({ ...(lamaAcuan.get(a.tabel_id) ?? {}), ...a }));
  t.sidik_formula = sf;
  return t;
}

/** Judul kolom yang tampak dari sekolah lain (wizard): nama sekolah lain di judul kolom. */
export function judulBerbauSekolahLain(judul, namaSekolah) {
  const j = String(judul ?? "").toUpperCase();
  if (!/\b(SMA|SMP|SMK|SD|MI|MTS|MA|TK)\b/.test(j)) return false;
  const kata = String(namaSekolah ?? "").toUpperCase().split(/\s+/).filter((k) => k.length > 3);
  if (!kata.length) return true;
  return !kata.some((k) => j.includes(k));
}

/**
 * Salinan objek dengan satu nilai diganti di jalur bertitik, mis. setel(t, "aturan.top_n", 3).
 * Objek antara dibuat bila belum ada. Tidak mengubah masukan.
 */
export function setel(objek, jalur, nilai) {
  const akar = structuredClone(objek ?? {});
  const bagian = String(jalur).split(".");
  let o = akar;
  for (let i = 0; i < bagian.length - 1; i++) {
    const k = bagian[i];
    if (o[k] == null || typeof o[k] !== "object") o[k] = {};
    o = o[k];
  }
  o[bagian[bagian.length - 1]] = nilai;
  return akar;
}

/**
 * Petunjuk dokumen yang terbaca sebagai jenjang tertentu lewat pola template. Dipakai saat admin
 * mengoreksi jenjang dokumen secara manual: judul asli dipakai bila sudah cocok, selain itu dicoba
 * beberapa bentuk umum. Null bila pola template tidak bisa menandai jenjang itu.
 */
export function petunjukUntukJenjang(judul, jenjang, pola = []) {
  const calon = [judul, `${judul} (${jenjang})`, `(${jenjang})`, `${jenjang}.csv`, `${jenjang}`];
  for (const x of calon) if (jenjangDokumen(x, pola) === jenjang) return x;
  return null;
}

/** Kolom tabel Setup yang wajib dipilih sebelum dibaca dari Superhuman (wizard langkah 3). */
export const KOLOM_SETUP = Object.freeze({ karakter: ["nama", "kode"], rubrik: ["kode", "teks", "kode_karakter"] });

/**
 * Daftar label kolom Setup yang masih kosong, mis. ["kode karakter", "teks rubrik"].
 * Larik kosong berarti kelima kolom sudah terpilih.
 */
export function kolomSetupKosong(tabelSetup) {
  const kosong = [];
  for (const [jenis, daftar] of Object.entries(KOLOM_SETUP)) {
    const kolom = tabelSetup?.[jenis]?.kolom ?? {};
    for (const k of daftar) {
      const id = kolom[k];
      if (typeof id !== "string" || id === "") kosong.push(`${k.replace("_", " ")} ${jenis}`);
    }
  }
  return kosong;
}

/** Nama periode untuk aria-label tombol per baris, mis. "November 2026 (2026-11)". */
export function namaPeriode(p) {
  const kode = String(p?.kode ?? "").trim();
  const label = String(p?.label ?? "").trim();
  if (!label || label === kode) return kode;
  return kode ? `${label} (${kode})` : label;
}

/** Sinonim kelas ke teks isian: satu pasangan per baris, "MIGO = MIGEO". */
export function sinonimKeTeks(sinonim) {
  return Object.entries(sinonim ?? {}).map(([k, v]) => `${k} = ${v}`).join("\n");
}

/** Teks isian ke sinonim kelas. Baris tanpa "=" atau dengan salah satu sisi kosong dilewati. */
export function teksKeSinonim(teks) {
  const hasil = {};
  for (const baris of String(teks ?? "").split("\n")) {
    const i = baris.indexOf("=");
    if (i < 0) continue;
    const dari = baris.slice(0, i).trim();
    const ke = baris.slice(i + 1).trim();
    if (dari && ke) hasil[dari] = ke;
  }
  return hasil;
}
