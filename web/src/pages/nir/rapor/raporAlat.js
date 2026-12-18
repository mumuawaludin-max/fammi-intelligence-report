// Alat murni rapor web orang tua (arsitektur 9.2). Tanpa React dan tanpa DOM supaya bisa diuji
// `node --test`. Tidak menghitung nilai: hanya memilih, mengurutkan menurut urutan dari data,
// dan menyusun teks dari label template.

import { isiLabel } from "../lib/tampil.js";
import { KODE_GALAT_PUBLIK, VERSI_RAPOR_PUBLIK } from "../lib/kontrak.js";

/** Judul tab generik (K12): tidak pernah memuat nama siswa atau nama sekolah. */
export const JUDUL_HALAMAN = "Rapor · Fammi";

/** Meta wajib halaman /r/ (K09, K10). */
export const META_RAPOR = Object.freeze([
  Object.freeze({ name: "robots", content: "noindex, nofollow" }),
  Object.freeze({ name: "referrer", content: "no-referrer" }),
]);

/**
 * Keadaan tampilan dari jawaban nir_rapor_publik. Semua jawaban gagal selain batas laju jadi
 * 'tidak_berlaku' (K06), termasuk versi tidak dikenal dan rapor tanpa periode.
 * @param {{ data?: any, error?: any }} jawaban hasil supabase.rpc
 * @returns {'siap'|'tidak_berlaku'|'batas_laju'|'gagal'}
 */
export function keadaanDariJawaban({ data, error } = {}) {
  if (error) return "gagal";
  if (!data || typeof data !== "object") return "tidak_berlaku";
  if (data.ok === false) return data.kode === "batas_laju" && KODE_GALAT_PUBLIK.includes("batas_laju") ? "batas_laju" : "tidak_berlaku";
  if (data.ok !== true || data.versi !== VERSI_RAPOR_PUBLIK) return "tidak_berlaku";
  if (!Array.isArray(data.periode) || data.periode.length === 0) return "tidak_berlaku";
  return "siap";
}

/** Periode terpilih: id yang diminta bila ada, selain itu periode terbaru (urutan pertama). */
export function pilihPeriode(daftar, id) {
  return (daftar ?? []).find((p) => p.id === id) ?? daftar?.[0] ?? null;
}

/** Pilihan saringan periode. */
export function opsiPeriode(daftar) {
  return (daftar ?? []).map((p) => ({ nilai: p.id, label: p.label || p.kode || "" }));
}

/** Kode karakter -> { nama, indikator: [{kode, teks}] } dari template periode. */
export function petaKarakter(tt) {
  const peta = new Map();
  for (const k of tt?.instrumen?.karakter ?? []) peta.set(k.kode, { nama: k.nama, indikator: k.indikator ?? [] });
  return peta;
}

/** Kode indikator -> { teks, karakter } dari template periode. */
export function petaIndikator(tt) {
  const peta = new Map();
  for (const k of tt?.instrumen?.karakter ?? []) {
    for (const i of k.indikator ?? []) peta.set(i.kode, { teks: i.teks, karakter: k.kode });
  }
  return peta;
}

/** Tingkat skala menurut kode kategori; tidak dikenal = null. */
export function tingkatKategori(skala, kode) {
  return (skala?.tingkat ?? []).find((t) => t.kode === kode) ?? null;
}

/** Tingkat yang dijelaskan di Arti Penilaian: semua selain belum dinilai, urutan template. */
export function tingkatArti(skala) {
  return (skala?.tingkat ?? []).filter((t) => !t.belum_dinilai);
}

/**
 * Kartu karakter berurutan menurut `urutan_karakter` (C2). Karakter yang tidak tercantum di
 * urutan (data lama) menyusul dalam urutan data.
 */
export function urutanKartu(siswa) {
  const karakter = siswa?.karakter ?? [];
  const urutan = siswa?.urutan_karakter ?? [];
  const hasil = [];
  const sudah = new Set();
  for (const kode of urutan) {
    const k = karakter.find((x) => x.kode === kode);
    if (k && !sudah.has(kode)) {
      hasil.push(k);
      sudah.add(kode);
    }
  }
  for (const k of karakter) if (!sudah.has(k.kode)) hasil.push(k);
  return hasil;
}

/** Karakter belum dinilai bila tidak ada indikator yang dinilai atau persennya kosong. */
export function karakterBelumDinilai(k) {
  return k?.persen == null || k?.jumlah_dinilai === 0;
}

/** Kode warna status karakter dari bendera `tercapai` di data. */
export function warnaKarakter(k) {
  if (karakterBelumDinilai(k)) return "abu";
  return k.tercapai ? "hijau" : "merah";
}

/**
 * Pecah label jumlah seperti "{x} dari {n} Karakter" menjadi angka utama ("3 dari 4") dan
 * sisanya ("Karakter"), supaya kartu ringkas bisa menebalkan angkanya saja.
 */
export function pecahLabelJumlah(label, nilai) {
  const teks = String(label ?? "");
  const i = teks.indexOf("{n}");
  if (i < 0) return { utama: isiLabel(teks, nilai), sisa: "" };
  return { utama: isiLabel(teks.slice(0, i + 3), nilai).trim(), sisa: isiLabel(teks.slice(i + 3), nilai).trim() };
}

/** Kunci peta tindak lanjut periode: 'indikator|kategori'. */
export function kunciTindakLanjut(indikator, kategori) {
  return `${indikator}|${kategori}`;
}

/**
 * Daftar perilaku perlu perhatian untuk web: urutan `perlu_perhatian` dari data (semua, bukan
 * batas PDF), dengan tahap tindak lanjut dari peta periode. Tahap hanya terisi bila template
 * mengaktifkan tindak lanjut, siswa punya kunci itu, dan peta periode memuatnya (hanya master
 * berstatus disetujui yang sampai ke peta ini).
 * @returns {Array<{ kode: string, karakter: string, persen: number|null, kategori: string, tahap: string[]|null }>}
 */
export function daftarPerluPerhatian(periode) {
  const s = periode?.siswa ?? {};
  const aktif = !!periode?.template?.tindak_lanjut?.aktif;
  const peta = periode?.tindak_lanjut ?? {};
  const indikator = new Map((s.indikator ?? []).map((i) => [i.kode, i]));
  const kunciSiswa = new Map((s.tindak_lanjut ?? []).map((t) => [t.indikator, kunciTindakLanjut(t.indikator, t.kategori)]));
  return (s.perlu_perhatian ?? []).map((kode) => {
    const i = indikator.get(kode) ?? {};
    const kunci = kunciSiswa.get(kode);
    const tahap = aktif && kunci && Array.isArray(peta[kunci]) && peta[kunci].length ? peta[kunci] : null;
    return { kode, karakter: i.karakter ?? "", persen: i.persen ?? null, kategori: i.kategori ?? "", tahap };
  });
}

/**
 * Tindak lanjut per indikator untuk kartu karakter: kode indikator -> { tahap, positif }. Hanya
 * indikator yang ada di daftar tindak lanjut siswa dan punya master disetujui di peta periode.
 * `positif` = tingkatnya bukan perlu perhatian (praktik baik, dibuka di dalam kartu); selain itu
 * panduan penguatan, yang tahapnya ada di bagian perlu perhatian.
 * @returns {Map<string, { tahap: string[], positif: boolean }>}
 */
export function tindakLanjutIndikator(periode) {
  const hasil = new Map();
  if (!periode?.template?.tindak_lanjut?.aktif) return hasil;
  const peta = periode?.tindak_lanjut ?? {};
  for (const t of periode?.siswa?.tindak_lanjut ?? []) {
    const tahap = peta[kunciTindakLanjut(t.indikator, t.kategori)];
    if (!Array.isArray(tahap) || !tahap.length) continue;
    const tingkat = tingkatKategori(periode.template.skala, t.kategori);
    hasil.set(t.indikator, { tahap, positif: !tingkat?.perlu_perhatian });
  }
  return hasil;
}

/** Isi label periode dengan nilai dari periode terpilih. */
export function nilaiLabelPeriode(periode) {
  return {
    periode: periode?.label ?? "",
    tempat: periode?.tempat ?? "",
    tanggal: periode?.tanggal ?? "",
    sekolah: periode?.sekolah?.nama ?? "",
    kelas: periode?.kelas?.label ?? "",
    sapaan: periode?.template?.tampilan?.sapaan ?? "",
  };
}

/**
 * Karakter Top N untuk rapor web: awalan `top_karakter` dari data (sudah urut di mesin), dipotong
 * `aturan.top_n` template, sama dengan kartu Top N di PDF. Tidak mengurutkan ulang.
 * @returns {Array<{ kode: string, nama: string, persen: number|null, warna: string, belum: boolean, jumlah_indikator: number }>}
 */
export function daftarTop(periode) {
  const tt = periode?.template;
  const s = periode?.siswa ?? {};
  const n = tt?.aturan?.top_n ?? 3;
  const peta = petaKarakter(tt);
  const karakter = new Map((s.karakter ?? []).map((k) => [k.kode, k]));
  return (s.top_karakter ?? []).slice(0, n).filter((kode) => karakter.has(kode)).map((kode) => {
    const k = karakter.get(kode);
    return {
      kode,
      nama: peta.get(kode)?.nama ?? kode,
      persen: k.persen ?? null,
      warna: warnaKarakter(k),
      belum: karakterBelumDinilai(k),
      jumlah_indikator: k.jumlah_indikator ?? 0,
    };
  });
}

/** Inisial untuk avatar: huruf pertama dua kata pertama nama, tanpa gelar dan tanda baca. */
export function inisialNama(nama) {
  const kata = String(nama ?? "").split(/[\s,]+/).map((k) => k.replace(/[^\p{L}]/gu, "")).filter(Boolean);
  return kata.slice(0, 2).map((k) => k[0].toUpperCase()).join("");
}

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-08-01" -> "Agustus 2026" (atau "Agu" bila pendek). Tanggal tak terbaca -> "". */
export function namaBulan(tanggal, pendek = false) {
  const m = /^(\d{4})-(\d{2})/.exec(String(tanggal ?? ""));
  const i = m ? Number(m[2]) - 1 : -1;
  if (i < 0 || i > 11) return "";
  return pendek ? BULAN_PENDEK[i] : `${NAMA_BULAN[i]} ${m[1]}`;
}

/**
 * Tren perkembangan menyala untuk sekolah ini (sakelar CMS, dikirim nir_rapor_publik) dan ada
 * paling sedikit dua bulan untuk dibandingkan.
 */
export function trenAktif(rapor) {
  return !!rapor?.tren && seriTren(rapor?.periode).length >= 2;
}

/**
 * Titik tren dari periode terbit murid, urut dari bulan terlama ke terbaru. Hanya periode dengan
 * template yang sama dengan periode terbaru, supaya angka dari rubrik berbeda tidak disambung jadi
 * satu garis. Angka dibaca apa adanya dari data tiap periode; tidak ada yang dihitung ulang.
 * @returns {Array<{ id: string, bulan: string, pendek: string, persen: number|null, karakter: Map<string, object>, periode: object }>}
 */
export function seriTren(daftar) {
  const terbaru = daftar?.[0];
  if (!terbaru) return [];
  const kode = terbaru.template?.kode ?? null;
  return [...daftar]
    .filter((p) => (p.template?.kode ?? null) === kode)
    .reverse()
    .map((p) => ({
      id: p.id,
      bulan: namaBulan(p.tanggal_acuan) || p.label || "",
      pendek: namaBulan(p.tanggal_acuan, true) || p.label || "",
      persen: typeof p.siswa?.nilai_akhir_persen === "number" ? p.siswa.nilai_akhir_persen : null,
      karakter: new Map((p.siswa?.karakter ?? []).map((k) => [k.kode, k])),
      periode: p,
    }));
}

/** Nilai satu titik untuk seri terpilih: "akhir" = pencapaian keseluruhan, selain itu kode karakter. */
export function nilaiSeri(titik, seri) {
  if (seri === "akhir") return titik.persen;
  const k = titik.karakter.get(seri);
  return k && !karakterBelumDinilai(k) && typeof k.persen === "number" ? k.persen : null;
}
