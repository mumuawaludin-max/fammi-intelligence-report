// Fungsi bersama dengan Edge Function nir-superhuman (arsitektur 6.3).
//
// Edge Function memakai salinan TypeScript dari tiga fungsi ini (keTeks, nilaiSederhana,
// sidikFormula). Keduanya wajib menghasilkan keluaran yang sama untuk vektor di
// sidik.vektor.json: uji Node memeriksa berkas ini, uji Deno memeriksa Edge Function.
// Ubah keduanya bersamaan.

/** Kunci objek nilai kaya yang tidak pernah ikut jadi teks (metadata, tautan, email). */
const KUNCI_DIABAIKAN = new Set(["url", "href", "email", "browserLink", "id", "type", "tableId", "rowId", "tableUrl"]);

/**
 * Mengubah nilai sel apa pun menjadi teks biasa.
 * null -> "", teks apa adanya, angka dan boolean lewat String(), larik digabung ", "
 * (elemen kosong dibuang), objek: semua daun teks dan angka digabung spasi, menurut urutan kunci,
 * tanpa kunci berawalan "@" dan tanpa kunci di KUNCI_DIABAIKAN.
 * @param {unknown} v
 * @returns {string}
 */
export function keTeks(v) {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  if (typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return v.map(keTeks).filter((s) => s !== "").join(", ");
  if (typeof v === "object") {
    const daun = [];
    for (const [k, isi] of Object.entries(v)) {
      if (k.startsWith("@") || KUNCI_DIABAIKAN.has(k)) continue;
      if (typeof isi === "boolean") continue;
      const t = keTeks(isi);
      if (t !== "") daun.push(t);
    }
    return daun.join(" ");
  }
  return "";
}

/**
 * Nilai sel dari API -> primitif yang boleh dikirim ke browser (arsitektur 6.3).
 * Primitif apa adanya (angka tak hingga jadi null), larik jadi larik teks/angka
 * (null dibuang, boolean dan objek lewat keTeks), objek jadi teks lewat keTeks.
 * @param {unknown} v
 * @returns {string|number|boolean|null|Array<string|number>}
 */
export function nilaiSederhana(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (Array.isArray(v)) {
    const hasil = [];
    for (const e of v) {
      if (e === null || e === undefined) continue;
      if (typeof e === "string") hasil.push(e);
      else if (typeof e === "number") { if (Number.isFinite(e)) hasil.push(e); }
      else hasil.push(keTeks(e));
    }
    return hasil;
  }
  return keTeks(v);
}

/** Normalisasi teks formula sebelum disidik: hapus semua spasi (termasuk baris baru). */
export function normalisasiFormula(teks) {
  return String(teks).replace(/\s+/gu, "");
}

async function sha256Heksa(teks) {
  const data = new TextEncoder().encode(teks);
  const hasil = await globalThis.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hasil), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Sidik satu formula: sha256 heksa huruf kecil dari teks setelah hapus semua spasi.
 * Formula kosong atau bukan teks -> null.
 * @param {string|null|undefined} teks
 * @returns {Promise<string|null>}
 */
export async function sidikFormula(teks) {
  if (typeof teks !== "string" || teks.trim() === "") return null;
  return sha256Heksa(normalisasiFormula(teks));
}

/**
 * Sidik isi tabel acuan (C4): sha256 dari JSON.stringify larik baris (urutan API),
 * tiap baris larik keTeks(nilai) menurut urutan kolom_ids.
 * @param {{ tabel_id: string, nama: string, kolom_ids: string[] }} acuan
 * @param {Array<Record<string, unknown>>} barisNilai nilai per baris, kunci = id kolom
 * @returns {Promise<{ tabel_id: string, nama: string, sha256: string, jumlah_baris: number, kolom_ids: string[] }>}
 */
export async function sidikTabelAcuan(acuan, barisNilai) {
  const isi = barisNilai.map((r) => acuan.kolom_ids.map((id) => keTeks(r ? r[id] : null)));
  return {
    tabel_id: acuan.tabel_id,
    nama: acuan.nama,
    sha256: await sha256Heksa(JSON.stringify(isi)),
    jumlah_baris: barisNilai.length,
    kolom_ids: [...acuan.kolom_ids],
  };
}
