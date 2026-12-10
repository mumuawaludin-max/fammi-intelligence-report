import { HALAMAN, NADA, NADA_BATANG } from "./raporMeta.js";

/**
 * Aturan murni Rapor Yayasan Assa'adah. Tidak ada penghitungan skor di sini (FIR tidak menghitung):
 * yang ada hanya skala tampilan (lebar batang, tinggi kolom) dan pemeriksaan bentuk data supaya
 * dataset baru yang diolah dari berkas sekolah langsung ketahuan bila ada bagian yang kosong.
 */

/** Lebar batang dalam persen 0-100. nilai null (belum ada data) jadi 0. */
export function lebarBatang(nilai, maks = 100) {
  const n = Number(nilai);
  const m = Number(maks);
  if (nilai === null || nilai === undefined || !Number.isFinite(n) || !Number.isFinite(m) || m <= 0) return 0;
  return Math.max(0, Math.min(100, (n / m) * 100));
}

/** Tinggi kolom grafik dalam persen terhadap kolom tertinggi; null tetap null (tanpa data). */
export function tinggiKolom(kolom) {
  const angka = kolom.map((k) => (k.nilai === null || k.nilai === undefined ? null : Number(k.nilai)));
  const maks = Math.max(0, ...angka.filter((n) => Number.isFinite(n)));
  return angka.map((n) => {
    if (n === null || !Number.isFinite(n)) return null;
    if (maks <= 0) return 0;
    // Batas bawah 55% mengikuti desain: perbedaan 80 dan 88 tetap terbaca tanpa memotong sumbu.
    return n === 0 ? 0 : Math.round(55 + (n / maks) * 45);
  });
}

/** Nada yang dikenal, lainnya jatuh ke cadangan. */
export function nadaSah(nada, cadangan = "ungu") {
  return NADA.includes(nada) ? nada : cadangan;
}

export function nadaBatangSah(nada, cadangan = "ungu") {
  return NADA_BATANG.includes(nada) ? nada : cadangan;
}

/** Nomor halaman "n/9". */
export function nomorHalaman(indeks, total = HALAMAN.length) {
  return `${indeks + 1}/${total}`;
}

/**
 * Memeriksa bentuk satu dataset laporan. Mengembalikan daftar masalah (kosong = siap tampil).
 * Dipakai uji untuk data contoh, dan nanti untuk dataset asli hasil olahan berkas yayasan.
 */
export function periksaLaporan(data) {
  const masalah = [];
  if (!data || typeof data !== "object") return ["data laporan kosong"];
  if (!data.yayasan?.nama) masalah.push("yayasan.nama kosong");
  if (!data.periode?.id || !data.periode?.label) masalah.push("periode kosong");
  for (const h of HALAMAN) {
    const hal = data.halaman?.[h.id];
    const awal = `halaman ${h.id}`;
    if (!hal) {
      masalah.push(`${awal} tidak ada`);
      continue;
    }
    if (!hal.judul) masalah.push(`${awal}: judul kosong`);
    if (hal.tata === "keluarga") {
      if (!hal.keluarga?.kolom?.length) masalah.push(`${awal}: grafik pencatatan kosong`);
      if (!hal.keluarga?.sorotan?.length) masalah.push(`${awal}: sorotan salat kosong`);
      continue;
    }
    if (!Array.isArray(hal.kpi) || hal.kpi.length < 1 || hal.kpi.length > 3) masalah.push(`${awal}: kpi harus 1-3 butir`);
    for (const [i, k] of (hal.kpi ?? []).entries()) {
      if (!k.nilai || !k.label) masalah.push(`${awal}: kpi ${i + 1} tanpa nilai/label`);
    }
    const t = hal.temuan;
    if (!t?.label || (!t.teks && !(Array.isArray(t.butir) && t.butir.length))) masalah.push(`${awal}: temuan kosong`);
    if (!Array.isArray(hal.panel) || hal.panel.length !== 2) masalah.push(`${awal}: panel harus dua`);
    for (const p of hal.panel ?? []) {
      if (!p.judul && p.jenis !== "unit") masalah.push(`${awal}: panel tanpa judul`);
      if (!["unit", "kolom", "batang", "status", "agenda"].includes(p.jenis)) masalah.push(`${awal}: jenis panel ${p.jenis} tidak dikenal`);
    }
  }
  return masalah;
}

/** Semua teks yang tampil dari satu dataset, untuk pemeriksaan gaya bahasa. */
export function semuaTeks(data) {
  const keluar = [];
  const jalan = (v) => {
    if (typeof v === "string") keluar.push(v);
    else if (Array.isArray(v)) v.forEach(jalan);
    else if (v && typeof v === "object") Object.values(v).forEach(jalan);
  };
  jalan(data);
  return keluar;
}
