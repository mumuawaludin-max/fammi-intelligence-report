// Alur penarikan periode (arsitektur 7.1 sampai 7.3) tanpa komponen: susun sumber, kelengkapan,
// simpan draf berurutan, dan langkah terbit. Pemanggil (LayarPeriode) memegang keadaan layar.

import { aturTahanManual, bangunDataset } from "../../../nir/lib/dataset.js";
import { templateTampil } from "../../../nir/lib/template.js";
import { kunciKelas } from "../../../nir/lib/kelas.js";
import { siapkanTulis } from "../../../nir/lib/tulis.js";
import { daftarWaliKelas, gabungWaliKelas } from "../../../nir/lib/teks.js";
import { potong } from "./alat.js";

/** Urutan tulis draf (7.2 langkah 2 sampai 6). */
export const URUTAN_TULIS = ["periode_admin", "kelas", "murid_baru", "murid_ubah_nama", "alias", "siswa_periode"];

export const LABEL_TULIS = {
  mulai: "Mulai draf",
  periode_admin: "Data admin periode",
  kelas: "Kelas",
  murid_baru: "Murid baru",
  murid_ubah_nama: "Perbaikan nama murid",
  alias: "Alias identitas",
  siswa_periode: "Rapor siswa",
  tutup: "Tutup draf",
};

/**
 * Kunci kelas yang muncul di data sumber. Tidak bergantung pada kelengkapan (kunci dibentuk dari
 * teks kelas di sumber), jadi cukup dihitung sekali per sumber.
 * @returns {string[]}
 */
export function kelasDiData(sumber, template) {
  const ds = bangunDataset({ ...sumber, kelengkapan: { periode: {}, kelas: [] } }, template, { sekolah_nama: "" });
  const kunci = [];
  const tambah = (k) => { if (k && !kunci.includes(k)) kunci.push(k); };
  for (const s of ds.siswa) tambah(s.kelas_kunci);
  for (const g of ds.validasi.galat) if (g.kode === "kelas_tanpa_kelengkapan") tambah(g.lokasi?.kelas);
  return kunci;
}

/**
 * Gabungkan kelas kelengkapan dengan kelas di data. Kelas data yang belum ada di kelengkapan
 * ditambahkan dengan wali kelas kosong; kelas kelengkapan tanpa siswa ditandai `tanpaSiswa`.
 * @returns {Array<{kunci, label, wali_kelas, tanpaSiswa: boolean}>}
 */
export function gabungKelas(kelasKelengkapan, diData) {
  const set = new Set(diData);
  const hasil = (kelasKelengkapan ?? []).map((k) => ({ ...k, tanpaSiswa: !set.has(k.kunci) }));
  const ada = new Set(hasil.map((k) => k.kunci));
  for (const kunci of diData) if (!ada.has(kunci)) hasil.push({ kunci, label: kunci.replace(/\|/g, " "), wali_kelas: "", tanpaSiswa: false });
  return hasil;
}

/** Kelengkapan awal dari isian bawaan sekolah (jalur cms). */
export function kelengkapanBawaan(nirSekolah, label) {
  const kb = nirSekolah?.kelengkapan_bawaan ?? {};
  return {
    periode: { label: label ?? "", tempat: kb.periode?.tempat ?? "", tanggal: kb.periode?.tanggal ?? "", kepala_sekolah: kb.periode?.kepala_sekolah ?? "" },
    kelas: (kb.kelas ?? []).map((k) => ({ kunci: k.kunci, label: k.label, wali_kelas: k.wali_kelas })),
  };
}

/** Rapikan kelengkapan dari formulir (trim, kunci kelas dari label bila kosong, buang flag layar). */
export function rapikanKelengkapan(k, template) {
  return {
    periode: {
      label: String(k.periode.label ?? "").trim(),
      tempat: String(k.periode.tempat ?? "").trim(),
      tanggal: String(k.periode.tanggal ?? "").trim(),
      kepala_sekolah: String(k.periode.kepala_sekolah ?? "").trim(),
    },
    kelas: k.kelas
      .filter((x) => String(x.label ?? "").trim() || x.kunci)
      .map((x) => ({ kunci: x.kunci || kunciKelas(x.label, template?.sumber?.kelas), label: String(x.label ?? "").trim(), wali_kelas: gabungWaliKelas(daftarWaliKelas(x.wali_kelas)) })),
  };
}

/**
 * Kelas yang disimpan sebagai isian bawaan sekolah: semua kelas di formulir, TERMASUK yang tidak
 * punya siswa di penarikan ini. Sekolah dengan dua rubrik menarik kelasnya bergantian (mis. KB dan
 * TK A di satu periode, TK B di periode lain); tanpa ini menyimpan bawaan dari satu rubrik menghapus
 * wali kelas rubrik lainnya. Kelas tanpa label dan tanpa kunci tetap dibuang.
 */
export function kelasUntukBawaan(form, template) {
  return rapikanKelengkapan({ periode: form.periode, kelas: form.kelas }, template).kelas;
}

/** Galat formulir kelengkapan sebelum lanjut (batas panjang mengikuti nir_mulai_draf). */
export function galatKelengkapan(k) {
  const g = [];
  const p = k.periode;
  if (!p.label || p.label.length > 60) g.push("Label periode wajib diisi (paling banyak 60 karakter).");
  if (!p.tempat || p.tempat.length > 60) g.push("Kota tanda tangan wajib diisi.");
  if (!p.tanggal || p.tanggal.length > 40) g.push("Tanggal tanda tangan wajib diisi.");
  if (!p.kepala_sekolah || p.kepala_sekolah.length > 80) g.push("Nama kepala sekolah wajib diisi.");
  const tanpaWali = k.kelas.filter((x) => !x.wali_kelas);
  if (tanpaWali.length) g.push(`Wali kelas kosong: ${tanpaWali.map((x) => x.label || x.kunci).join(", ")}.`);
  const salahWali = k.kelas.filter((x) => {
    const d = daftarWaliKelas(x.wali_kelas);
    return d.length > 2 || d.some((n) => n.length > 80);
  });
  if (salahWali.length) g.push(`Wali kelas paling banyak dua nama (pisahkan dengan titik koma), tiap nama paling banyak 80 karakter: ${salahWali.map((x) => x.label || x.kunci).join(", ")}.`);
  return g;
}

function galatRpc(langkah, error) {
  const e = new Error(error?.message ?? String(error));
  e.langkah = langkah;
  e.detail = error?.details ?? null;
  e.jaringan = !String(error?.message ?? "").startsWith("nir:");
  return e;
}

async function rpcUlang(klien, nama, arg, langkah) {
  // Galat jaringan diulang sekali dengan muat_id yang sama (idempoten, 7.2); galat nir:* tidak.
  for (let coba = 0; coba < 2; coba++) {
    const { data, error } = await klien.rpc(nama, arg);
    if (!error) return data;
    const e = galatRpc(langkah, error);
    if (!e.jaringan || coba === 1) throw e;
  }
  return null;
}

/**
 * Simpan draf (7.2). Melempar Error dengan `langkah` bila gagal.
 * @param {{ klien, schoolId, kode, tanggalAcuan, template, dataset, keputusan, kelengkapan,
 *   kelasLama?: Record<string,string>, ukuran?: number, onLangkah?: (langkah, info) => void }} p
 */
export async function simpanDraf({ klien, schoolId, kode, tanggalAcuan, template, dataset, keputusan, kelengkapan, kelasLama = null, ukuran = 200, onLangkah = () => {} }) {
  onLangkah("mulai", {});
  const mulai = await rpcUlang(klien, "nir_mulai_draf", {
    p_school: schoolId, p_kode: kode, p_tanggal_acuan: tanggalAcuan,
    p_template_kode: template.kode, p_template_versi: template.versi,
    p_template_tampil: templateTampil(template), p_periode: kelengkapan.periode,
  }, "mulai");
  let lama = kelasLama;
  if (!lama) {
    const { data, error } = await klien.from("nir_kelas").select("id, kelas_kunci").eq("periode_id", mulai.periode_id);
    if (error) throw galatRpc("mulai", error);
    lama = Object.fromEntries((data ?? []).map((k) => [k.kelas_kunci, k.id]));
  }
  const tulis = siapkanTulis(dataset, keputusan, { kelengkapan, kelas_lama: lama });
  for (const jenis of URUTAN_TULIS) {
    const baris = tulis[jenis] ?? [];
    const bagian = potong(baris, ukuran);
    for (let i = 0; i < bagian.length; i++) {
      onLangkah(jenis, { ke: i + 1, dari: bagian.length, baris: baris.length });
      await rpcUlang(klien, "nir_simpan_draf_batch", { p_muat_id: mulai.muat_id, p_jenis: jenis, p_baris: bagian[i] }, jenis);
    }
  }
  onLangkah("tutup", {});
  const tutup = await rpcUlang(klien, "nir_tutup_draf", {
    p_periode: mulai.periode_id, p_muat: mulai.muat_id,
    p_jumlah_kelas: tulis.kelas.length, p_jumlah_siswa: tulis.siswa_periode.length,
  }, "tutup");
  return { periode_id: mulai.periode_id, muat_id: mulai.muat_id, jumlah_kelas: tulis.kelas.length, jumlah_siswa: tulis.siswa_periode.length, tutup };
}

/** Penghalang yang tidak bisa diselesaikan dengan membuat akun wali kelas. */
export function penghalangLain(periksa) {
  return (periksa?.penghalang ?? []).filter((p) => p.kode !== "kelas_tanpa_akun");
}

/** Siswa contoh untuk pratinjau PDF: beragam keadaan, paling banyak n. */
export function siswaContoh(dataset, n = 5) {
  const s = dataset?.siswa ?? [];
  const pilih = [];
  const tambah = (x) => { if (x && !pilih.includes(x)) pilih.push(x); };
  tambah(s.find((x) => x.badge?.includes("terbaik")));
  tambah(s.find((x) => (x.perlu_perhatian?.length ?? 0) >= 3));
  tambah(s.find((x) => x.badge?.includes("belum_lengkap")));
  tambah(s.find((x) => x.pdf_ditahan));
  tambah([...s].sort((a, b) => String(b.nama).length - String(a.nama).length)[0]);
  for (const x of s) { if (pilih.length >= n) break; tambah(x); }
  return pilih.slice(0, n);
}

/** Dataset dengan tahan PDF manual (kunci_sumber) diterapkan. Siswa yang sudah ditahan otomatis tidak diubah. */
export function denganTahanManual(dataset, tahan) {
  if (!tahan?.length) return dataset;
  const set = new Set(tahan);
  return { ...dataset, siswa: dataset.siswa.map((s) => (set.has(s.kunci_sumber) && !s.pdf_ditahan ? aturTahanManual(s, true) : s)) };
}
