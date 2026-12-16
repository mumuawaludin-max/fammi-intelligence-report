// Edge Function: nir-superhuman
//
// Jembatan BACA SAJA ke API Superhuman Docs (dulu Coda) untuk modul New Intelligence Report.
// Kontrak: docs/nir/arsitektur.md bagian 6. Kontrol: docs/nir/model-ancaman.md K21 sampai K24, K32.
// Catatan API yang dipakai: docs/nir/superhuman-api.md.
//
// Dipanggil CMS Admin Fammi lewat supabase.functions.invoke("nir-superhuman", { body: { aksi, ... } }).
// Aksi: daftar-folder, daftar-dokumen, struktur-dokumen, tarik-baris, sidik-formula.
// Tidak ada aksi yang menulis ke Superhuman, dan fungsi ini tidak menulis ke database.
//
// Pemasangan (Dashboard > Edge Functions > Deploy a new function > Via Editor):
// - Nama fungsi: nir-superhuman. Tempel isi berkas ini apa adanya (satu berkas, tanpa impor ../_shared).
// - "Verify JWT" tetap AKTIF.
// - Secret wajib: SUPERHUMAN_API_TOKEN (token API Superhuman berlingkup baca saja).
// - Secret yang sudah ada dipakai ulang: ALLOWED_ORIGIN (sama dengan create-user).
// - Env bawaan: SUPABASE_URL, SUPABASE_ANON_KEY. SUPABASE_SERVICE_ROLE_KEY SENGAJA tidak dipakai
//   (arsitektur A8): peran dibaca dengan JWT pemanggil lewat RLS profiles, seperti create-user.
//
// Yang tidak pernah keluar dari fungsi ini (K22, K32): token, badan galat API, header, URL
// permintaan, nilai baris di log. Log hanya {aksi, kode, ms, jumlah}.
//
// Vektor uji sidik bersama (web/src/pages/nir/lib/superhuman/sidik.vektor.json), salinan:
//   sidik formula "Average(thisRow.[TOTAL K1 PERSEN], thisRow.[TOTAL K2 PERSEN])"
//     -> 995e76a116c6d851831448a0c56d283a1b9aaca6143b9b8ee2b63d9ff6382dfd (spasi dan baris baru tidak berpengaruh)
//   sidik formula "If(thisRow.K1P1=0, 0.0, [Nilai Karakter].Nth(2).Nth(thisRow.K1P1))"
//     -> 9dcfd16e96f4b26b27af21b5a9d3df550a973ce93a6e740b9345a016db32db11
//   sidik formula "Concatenate(\"Résiliensi\", \" · \", \"Inisiatif\")"
//     -> 9b4a0a632eaaf4c4d1d0c5b6bddb43ba5924f4b56e48a1f15b82f95d6b073dfc
//   sidik formula "" atau hanya spasi -> null
//   sidik tabel acuan grid-acuanSatu (3 baris) -> fa01d9ae684768f59c0617d2ff393c1d07b22b212dca65aa31adb3a0f56e91a9
//   sidik tabel acuan grid-acuanDua (2 baris)  -> 6175ec7348e632bbcecffcd8ab6ce3d73970313ffc2c5ce7a827efa6fe8563e3
//   sidik tabel acuan tanpa baris              -> 4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945
// Uji Deno (index.test.ts di folder ini) menjalankan seluruh vektor terhadap fungsi di bawah.

import { createClient } from "jsr:@supabase/supabase-js@2";

// ---- CORS: salinan apa adanya dari supabase/functions/create-user/index.ts (K23). ----
// Uji web/src/pages/nir/lib/superhuman/superhuman.test.js membandingkan blok ini dengan create-user.
const PROD_ORIGINS = (Deno.env.get("ALLOWED_ORIGIN") || "https://fammi-intelligence-report.vercel.app")
  .split(",").map((s) => s.trim()).filter(Boolean);

function buildCorsHeaders(req: Request) {
  const origin = req.headers.get("origin") || req.headers.get("Origin");
  const allowed = origin && (PROD_ORIGINS.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin));
  const allowOrigin = allowed ? origin : PROD_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
}
// ---- akhir salinan CORS ----

// Host API tetap; klien tidak pernah mengirim URL, host, atau path (K24).
const API_DASAR = "https://coda.io/apis/v1";

const AKSI = ["daftar-folder", "daftar-dokumen", "struktur-dokumen", "tarik-baris", "sidik-formula"] as const;
type Aksi = typeof AKSI[number];

// Pola id (arsitektur 6.3). Sama persis dengan POLA di web/src/pages/nir/lib/superhuman/klien.js (diuji).
const POLA = {
  ID_DOKUMEN: /^[A-Za-z0-9_-]{6,40}$/,
  ID_FOLDER: /^[A-Za-z0-9_-]{4,60}$/,
  ID_TABEL: /^(grid|table)-[A-Za-z0-9_-]{4,40}$/,
  ID_KOLOM: /^c-[A-Za-z0-9_-]{4,40}$/,
  TOKEN_HALAMAN: /^[A-Za-z0-9_=+/.-]{1,512}$/,
};

const BATAS = {
  BADAN_PERMINTAAN: 64 * 1024,
  RESPON_API: 10 * 1024 * 1024,
  // Jumlah byte respons lintas halaman untuk satu daftar (satu tabel, satu folder, dst).
  RESPON_PER_TABEL: 10 * 1024 * 1024,
  RESPON_KELUAR: 10 * 1024 * 1024,
  WAKTU_PER_PANGGIL_MS: 20_000,
  ANGGARAN_MS: 40_000,
  ULANG_429: 3,
  ULANG_SERVER: 1,
  RETRY_AFTER_MAKS_DETIK: 10,
  FOLDER: 1000,
  DOKUMEN: 1000,
  TABEL: 200,
  KOLOM_PER_TABEL: 400,
  KOLOM_DIMINTA: 80,
  TABEL_ACUAN: 5,
  BARIS_ACUAN: 5000,
  BARIS_PER_HALAMAN: 500,
  HALAMAN_PER_DAFTAR: 100,
  PARALEL: 4,
  NAMA_ACUAN: 200,
};

type Kode =
  | "masukan_salah"
  | "tidak_masuk"
  | "bukan_admin"
  | "terlalu_besar"
  | "tidak_berizin"
  | "tidak_ditemukan"
  | "batas_laju"
  | "gagal_jaringan"
  | "format_berubah"
  | "belum_dikonfigurasi";

const STATUS: Record<Kode, number> = {
  masukan_salah: 400,
  tidak_masuk: 401,
  bukan_admin: 403,
  terlalu_besar: 413,
  tidak_berizin: 502,
  tidak_ditemukan: 404,
  batas_laju: 429,
  gagal_jaringan: 502,
  format_berubah: 502,
  belum_dikonfigurasi: 503,
};

// Teks tetap per kode, tanpa isi dari API (K22).
const PESAN: Record<Kode, string> = {
  masukan_salah: "Permintaan tidak sah.",
  tidak_masuk: "Sesi tidak sah. Silakan masuk ulang.",
  bukan_admin: "Hanya Admin Fammi yang boleh mengakses Superhuman.",
  terlalu_besar: "Data terlalu besar untuk ditarik sekaligus.",
  tidak_berizin: "Token Superhuman ditolak. Periksa token di secret server.",
  tidak_ditemukan: "Folder, dokumen, tabel, atau kolom tidak ditemukan di Superhuman.",
  batas_laju: "Superhuman sedang membatasi permintaan. Coba lagi sebentar lagi.",
  gagal_jaringan: "Superhuman tidak bisa dihubungi saat ini.",
  format_berubah: "Bentuk respons Superhuman tidak sesuai harapan.",
  belum_dikonfigurasi: "Secret SUPERHUMAN_API_TOKEN belum dipasang di Edge Function nir-superhuman.",
};

class GalatNir extends Error {
  kode: Kode;
  constructor(kode: Kode) {
    super(kode);
    this.kode = kode;
  }
}

// ---- Fungsi bersama (salinan web/src/pages/nir/lib/superhuman/sidik.js) ----

const KUNCI_DIABAIKAN = new Set(["url", "href", "email", "browserLink", "id", "type", "tableId", "rowId", "tableUrl"]);

export function keTeks(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  if (typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return v.map(keTeks).filter((s) => s !== "").join(", ");
  if (typeof v === "object") {
    const daun: string[] = [];
    for (const [k, isi] of Object.entries(v as Record<string, unknown>)) {
      if (k.startsWith("@") || KUNCI_DIABAIKAN.has(k)) continue;
      if (typeof isi === "boolean") continue;
      const t = keTeks(isi);
      if (t !== "") daun.push(t);
    }
    return daun.join(" ");
  }
  return "";
}

type NilaiSederhana = string | number | boolean | null | Array<string | number>;

export function nilaiSederhana(v: unknown): NilaiSederhana {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (Array.isArray(v)) {
    const hasil: Array<string | number> = [];
    for (const e of v) {
      if (e === null || e === undefined) continue;
      if (typeof e === "string") hasil.push(e);
      else if (typeof e === "number") {
        if (Number.isFinite(e)) hasil.push(e);
      } else hasil.push(keTeks(e));
    }
    return hasil;
  }
  return keTeks(v);
}

async function sha256Heksa(teks: string): Promise<string> {
  const hasil = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(teks));
  return Array.from(new Uint8Array(hasil), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sidikFormula(teks: unknown): Promise<string | null> {
  if (typeof teks !== "string" || teks.trim() === "") return null;
  return await sha256Heksa(teks.replace(/\s+/gu, ""));
}

type SidikTabelAcuan = { tabel_id: string; nama: string; sha256: string; jumlah_baris: number; kolom_ids: string[] };

export async function sidikTabelAcuan(
  acuan: { tabel_id: string; nama: string; kolom_ids: string[] },
  barisNilai: Array<Record<string, unknown>>,
): Promise<SidikTabelAcuan> {
  const isi = barisNilai.map((r) => acuan.kolom_ids.map((id) => keTeks(r ? r[id] : null)));
  return {
    tabel_id: acuan.tabel_id,
    nama: acuan.nama,
    sha256: await sha256Heksa(JSON.stringify(isi)),
    jumlah_baris: barisNilai.length,
    kolom_ids: [...acuan.kolom_ids],
  };
}

// ---- Pemanggilan API ----

type Konteks = { token: string; tenggat: number };
type Rekaman = Record<string, unknown>;

function tidur(ctx: Konteks, ms: number): Promise<void> {
  if (Date.now() + ms >= ctx.tenggat) throw new GalatNir("gagal_jaringan");
  return new Promise((r) => setTimeout(r, ms));
}

function jedaUlang429(retryAfter: string | null, ke: number): number {
  if (retryAfter !== null && /^\d+$/.test(retryAfter.trim())) {
    return Math.min(Number(retryAfter.trim()), BATAS.RETRY_AFTER_MAKS_DETIK) * 1000;
  }
  return [1000, 2000, 4000][Math.min(ke, 2)] + Math.floor(Math.random() * 251);
}

async function buangBadan(res: Response) {
  try {
    await res.body?.cancel();
  } catch {
    // abaikan
  }
}

async function bacaTerbatas(res: Response, maks: number): Promise<{ teks: string; ukuran: number }> {
  const panjang = Number(res.headers.get("content-length"));
  if (Number.isFinite(panjang) && panjang > maks) {
    await buangBadan(res);
    throw new GalatNir("terlalu_besar");
  }
  if (!res.body) return { teks: "", ukuran: 0 };
  const pembaca = res.body.getReader();
  const potongan: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await pembaca.read();
    if (done) break;
    total += value.byteLength;
    if (total > maks) {
      try {
        await pembaca.cancel();
      } catch {
        // abaikan
      }
      throw new GalatNir("terlalu_besar");
    }
    potongan.push(value);
  }
  const gabung = new Uint8Array(total);
  let posisi = 0;
  for (const p of potongan) {
    gabung.set(p, posisi);
    posisi += p.byteLength;
  }
  return { teks: new TextDecoder().decode(gabung), ukuran: total };
}

// Satu-satunya jalan ke API. Ulang 429 (Retry-After, maks 10 detik, atau 1/2/4 detik + jitter,
// paling banyak 3 kali), ulang sekali untuk 502/503/504 atau galat jaringan, batas waktu per
// panggilan dan anggaran total per aksi, batas ukuran respons. Pengalihan tidak diikuti supaya
// token tidak pernah terkirim ke host lain.
async function minta(ctx: Konteks, path: string, query: Record<string, string | undefined> = {}): Promise<unknown> {
  return (await mintaUkur(ctx, path, query)).data;
}

// Sama dengan minta, ditambah ukuran badan respons dalam byte (untuk batas per tabel di semuaHalaman).
async function mintaUkur(
  ctx: Konteks,
  path: string,
  query: Record<string, string | undefined> = {},
): Promise<{ data: unknown; ukuran: number }> {
  const url = new URL(API_DASAR + path);
  for (const [k, v] of Object.entries(query)) if (v !== undefined) url.searchParams.set(k, v);
  let ulang429 = 0;
  let ulangServer = 0;
  while (true) {
    const sisa = ctx.tenggat - Date.now();
    if (sisa <= 0) throw new GalatNir("gagal_jaringan");
    const pengendali = new AbortController();
    const pewaktu = setTimeout(() => pengendali.abort(), Math.min(BATAS.WAKTU_PER_PANGGIL_MS, sisa));
    let res: Response;
    try {
      res = await fetch(url, {
        method: "GET",
        headers: { Authorization: `Bearer ${ctx.token}`, Accept: "application/json" },
        redirect: "manual",
        signal: pengendali.signal,
      });
    } catch {
      clearTimeout(pewaktu);
      if (ulangServer < BATAS.ULANG_SERVER) {
        ulangServer++;
        await tidur(ctx, 1000);
        continue;
      }
      throw new GalatNir("gagal_jaringan");
    }
    try {
      if (res.status === 429) {
        await buangBadan(res);
        if (ulang429 >= BATAS.ULANG_429) throw new GalatNir("batas_laju");
        const jeda = jedaUlang429(res.headers.get("retry-after"), ulang429);
        ulang429++;
        clearTimeout(pewaktu);
        await tidur(ctx, jeda);
        continue;
      }
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        await buangBadan(res);
        if (ulangServer >= BATAS.ULANG_SERVER) throw new GalatNir("gagal_jaringan");
        ulangServer++;
        clearTimeout(pewaktu);
        await tidur(ctx, 1000);
        continue;
      }
      if (res.status >= 500) {
        await buangBadan(res);
        throw new GalatNir("gagal_jaringan");
      }
      if (res.status === 401 || res.status === 403) {
        await buangBadan(res);
        throw new GalatNir("tidak_berizin");
      }
      if (res.status === 404 || res.status === 410) {
        await buangBadan(res);
        throw new GalatNir("tidak_ditemukan");
      }
      if (res.status !== 200) {
        // 3xx (pengalihan tidak diikuti), 400, dan status lain: bentuk API berubah.
        await buangBadan(res);
        throw new GalatNir("format_berubah");
      }
      let teks: string;
      let ukuran: number;
      try {
        ({ teks, ukuran } = await bacaTerbatas(res, BATAS.RESPON_API));
      } catch (e) {
        if (e instanceof GalatNir) throw e;
        throw new GalatNir("gagal_jaringan");
      }
      try {
        return { data: JSON.parse(teks), ukuran };
      } catch {
        throw new GalatNir("format_berubah");
      }
    } finally {
      clearTimeout(pewaktu);
    }
  }
}

function rekaman(v: unknown): Rekaman {
  if (v === null || typeof v !== "object" || Array.isArray(v)) throw new GalatNir("format_berubah");
  return v as Rekaman;
}

function teksWajib(v: unknown): string {
  if (typeof v !== "string" || v === "") throw new GalatNir("format_berubah");
  return v;
}

function seg(id: string): string {
  return encodeURIComponent(id);
}

// Batas 10 MB berlaku per daftar (per tabel), bukan per respons: ukuran badan dijumlahkan lintas
// halaman. `pangkas` dijalankan per item sebelum disimpan supaya kolom yang tidak dibutuhkan tidak
// menumpuk di memori dari halaman ke halaman.
async function semuaHalaman(
  ctx: Konteks,
  path: string,
  query: Record<string, string | undefined>,
  maksItem: number,
  pangkas?: (item: Rekaman) => Rekaman,
): Promise<Rekaman[]> {
  const hasil: Rekaman[] = [];
  let token: string | undefined;
  let putaran = 0;
  let totalByte = 0;
  do {
    const jawaban = await mintaUkur(ctx, path, token ? { ...query, pageToken: token } : query);
    totalByte += jawaban.ukuran;
    if (totalByte > BATAS.RESPON_PER_TABEL) throw new GalatNir("terlalu_besar");
    const data = rekaman(jawaban.data);
    if (!Array.isArray(data.items)) throw new GalatNir("format_berubah");
    for (const item of data.items) {
      const r = rekaman(item);
      hasil.push(pangkas ? pangkas(r) : r);
    }
    if (hasil.length > maksItem) throw new GalatNir("terlalu_besar");
    const berikut = data.nextPageToken;
    const tokenBaru = typeof berikut === "string" && berikut !== "" ? berikut : undefined;
    if (tokenBaru !== undefined && tokenBaru === token) throw new GalatNir("format_berubah");
    token = tokenBaru;
    if (++putaran > BATAS.HALAMAN_PER_DAFTAR) throw new GalatNir("terlalu_besar");
  } while (token);
  return hasil;
}

async function petaBatas<T, U>(daftar: T[], paralel: number, fn: (x: T) => Promise<U>): Promise<U[]> {
  const hasil: U[] = new Array(daftar.length);
  let berikut = 0;
  async function pekerja() {
    while (berikut < daftar.length) {
      const i = berikut++;
      hasil[i] = await fn(daftar[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(paralel, daftar.length) }, pekerja));
  return hasil;
}

// ---- Aksi ----

type Kolom = { id: string; nama: string; format: string; formula: string | null; teks_kaya: boolean };

function petakanKolom(c: Rekaman): Kolom {
  const format = c.format && typeof c.format === "object" ? (c.format as Rekaman) : {};
  const jenisFormat = typeof format.type === "string" ? format.type : "lainnya";
  const formula = typeof c.formula === "string" && c.formula.trim() !== "" ? c.formula : null;
  return {
    id: teksWajib(c.id),
    nama: typeof c.name === "string" ? c.name : "",
    format: jenisFormat,
    formula,
    // API tidak membedakan teks biasa dan teks kaya pada kolom "text"; hanya kolom canvas yang pasti
    // teks kaya. Nilai tetap diratakan keTeks di tarik-baris (lihat superhuman-api.md, asumsi A4).
    teks_kaya: jenisFormat === "canvas",
  };
}

async function daftarKolom(ctx: Konteks, dokumenId: string, tabelId: string): Promise<Kolom[]> {
  const kolom = await semuaHalaman(
    ctx,
    `/docs/${seg(dokumenId)}/tables/${seg(tabelId)}/columns`,
    { limit: "100" },
    BATAS.KOLOM_PER_TABEL,
  );
  return kolom.map(petakanKolom);
}

async function aksiDaftarFolder(ctx: Konteks) {
  const items = await semuaHalaman(ctx, "/folders", { limit: "100" }, BATAS.FOLDER);
  const folder = items.map((f) => ({ id: teksWajib(f.id), nama: typeof f.name === "string" ? f.name : "" }));
  return { hasil: { folder }, jumlah: folder.length };
}

async function aksiDaftarDokumen(ctx: Konteks, p: Rekaman) {
  const folderId = idWajib(p.folder_id, POLA.ID_FOLDER);
  const items = await semuaHalaman(ctx, "/docs", { folderId, limit: "100" }, BATAS.DOKUMEN);
  const dokumen = items.map((d) => ({
    id: teksWajib(d.id),
    judul: typeof d.name === "string" ? d.name : "",
    diperbarui_pada: typeof d.updatedAt === "string" ? d.updatedAt : null,
  }));
  return { hasil: { dokumen }, jumlah: dokumen.length };
}

async function aksiStrukturDokumen(ctx: Konteks, p: Rekaman) {
  const dokumenId = idWajib(p.dokumen_id, POLA.ID_DOKUMEN);
  const dok = rekaman(await minta(ctx, `/docs/${seg(dokumenId)}`));
  const daftarTabel = await semuaHalaman(ctx, `/docs/${seg(dokumenId)}/tables`, { limit: "100" }, BATAS.TABEL);
  const tabel = await petaBatas(daftarTabel, BATAS.PARALEL, async (t) => {
    const id = teksWajib(t.id);
    const detail = rekaman(await minta(ctx, `/docs/${seg(dokumenId)}/tables/${seg(id)}`));
    const kolom = await daftarKolom(ctx, dokumenId, id);
    const jenisApi = typeof detail.tableType === "string" ? detail.tableType : t.tableType;
    const induk = detail.parentTable && typeof detail.parentTable === "object"
      ? (detail.parentTable as Rekaman).id
      : null;
    return {
      id,
      nama: typeof detail.name === "string" ? detail.name : (typeof t.name === "string" ? t.name : ""),
      jenis: jenisApi === "view" ? "view" : "tabel",
      induk_id: typeof induk === "string" && induk !== "" ? induk : null,
      jumlah_baris: typeof detail.rowCount === "number" && Number.isFinite(detail.rowCount) ? detail.rowCount : 0,
      kolom,
    };
  });
  const jumlah = tabel.reduce((n, t) => n + t.kolom.length, 0);
  return {
    hasil: { dokumen: { id: dokumenId, judul: typeof dok.name === "string" ? dok.name : "" }, tabel },
    jumlah,
  };
}

async function aksiTarikBaris(ctx: Konteks, p: Rekaman) {
  const dokumenId = idWajib(p.dokumen_id, POLA.ID_DOKUMEN);
  const tabelId = idWajib(p.tabel_id, POLA.ID_TABEL);
  // Wajib (K24): keluaran hanya kolom yang dipetakan template, tidak pernah seluruh kolom tabel.
  const kolomIds = daftarIdKolom(p.kolom_ids);
  let tokenHalaman: string | undefined;
  if (p.token_halaman !== undefined && p.token_halaman !== null) tokenHalaman = idWajib(p.token_halaman, POLA.TOKEN_HALAMAN);
  let batas = BATAS.BARIS_PER_HALAMAN;
  if (p.batas !== undefined) {
    if (typeof p.batas !== "number" || !Number.isInteger(p.batas) || p.batas < 1 || p.batas > BATAS.BARIS_PER_HALAMAN) {
      throw new GalatNir("masukan_salah");
    }
    batas = p.batas;
  }
  const data = rekaman(await minta(ctx, `/docs/${seg(dokumenId)}/tables/${seg(tabelId)}/rows`, {
    valueFormat: "simpleWithArrays",
    limit: String(batas),
    pageToken: tokenHalaman,
  }));
  if (!Array.isArray(data.items)) throw new GalatNir("format_berubah");
  const baris = data.items.map((r) => {
    const row = rekaman(r);
    const values = rekaman(row.values ?? {});
    const nilai: Record<string, NilaiSederhana> = {};
    for (const id of kolomIds) nilai[id] = nilaiSederhana(values[id]);
    return { id: teksWajib(row.id), nilai };
  });
  const berikut = data.nextPageToken;
  return {
    hasil: { baris, token_halaman_berikut: typeof berikut === "string" && berikut !== "" ? berikut : null },
    jumlah: baris.length,
  };
}

// Satu baris tabel acuan dipangkas jadi nilai kolom yang diminta saja; kolom lain tidak disimpan.
// Kolom yang tidak ada di baris tetap tidak ada, dan sidikTabelAcuan membacanya sebagai "".
export function pangkasBarisAcuan(baris: Rekaman, kolomIds: string[]): Rekaman {
  const values = rekaman(baris.values ?? {});
  const hasil: Rekaman = {};
  for (const id of kolomIds) if (Object.hasOwn(values, id)) hasil[id] = values[id];
  return hasil;
}

async function aksiSidikFormula(ctx: Konteks, p: Rekaman) {
  const dokumenId = idWajib(p.dokumen_id, POLA.ID_DOKUMEN);
  const tabelId = idWajib(p.tabel_id, POLA.ID_TABEL);
  const kolomIds = daftarIdKolom(p.kolom_ids);
  let acuanDiminta: Array<{ tabel_id: string; nama: string; kolom_ids: string[] }> = [];
  if (p.tabel_acuan !== undefined) {
    if (!Array.isArray(p.tabel_acuan) || p.tabel_acuan.length > BATAS.TABEL_ACUAN) throw new GalatNir("masukan_salah");
    acuanDiminta = p.tabel_acuan.map((a) => {
      if (a === null || typeof a !== "object" || Array.isArray(a)) throw new GalatNir("masukan_salah");
      const r = a as Rekaman;
      const nama = r.nama === undefined ? "" : r.nama;
      if (typeof nama !== "string" || nama.length > BATAS.NAMA_ACUAN) throw new GalatNir("masukan_salah");
      return { tabel_id: idWajib(r.tabel_id, POLA.ID_TABEL), nama, kolom_ids: daftarIdKolom(r.kolom_ids) };
    });
  }

  const kolomTabel = await daftarKolom(ctx, dokumenId, tabelId);
  const perId = new Map(kolomTabel.map((k) => [k.id, k]));
  const kolom: Record<string, { sha256: string | null; ada_formula: boolean }> = {};
  for (const id of kolomIds) {
    const k = perId.get(id);
    if (!k) throw new GalatNir("tidak_ditemukan");
    kolom[id] = { sha256: await sidikFormula(k.formula), ada_formula: k.formula !== null };
  }

  const tabelAcuan: SidikTabelAcuan[] = [];
  for (const a of acuanDiminta) {
    const baris = await semuaHalaman(
      ctx,
      `/docs/${seg(dokumenId)}/tables/${seg(a.tabel_id)}/rows`,
      { valueFormat: "simpleWithArrays", limit: String(BATAS.BARIS_PER_HALAMAN) },
      BATAS.BARIS_ACUAN,
      (r) => pangkasBarisAcuan(r, a.kolom_ids),
    );
    tabelAcuan.push(await sidikTabelAcuan(a, baris));
  }
  return {
    hasil: { algoritma: "sha256", normalisasi: "hapus_semua_spasi", kolom, tabel_acuan: tabelAcuan },
    jumlah: kolomIds.length + tabelAcuan.length,
  };
}

// ---- Validasi masukan ----

function idWajib(v: unknown, pola: RegExp): string {
  if (typeof v !== "string" || !pola.test(v)) throw new GalatNir("masukan_salah");
  return v;
}

function daftarIdKolom(v: unknown): string[] {
  if (!Array.isArray(v) || v.length < 1 || v.length > BATAS.KOLOM_DIMINTA) throw new GalatNir("masukan_salah");
  const hasil = v.map((x) => idWajib(x, POLA.ID_KOLOM));
  if (new Set(hasil).size !== hasil.length) throw new GalatNir("masukan_salah");
  return hasil;
}

// ---- Handler ----

function catat(aksi: string, kode: string, mulai: number, jumlah: number) {
  // Hanya kode dan jumlah (K32). Tidak ada nilai baris, nama, token, atau URL.
  console.log(JSON.stringify({ fungsi: "nir-superhuman", aksi, kode, ms: Date.now() - mulai, jumlah }));
}

export async function tangani(req: Request): Promise<Response> {
  const corsHeaders = buildCorsHeaders(req) as Record<string, string>;
  const mulai = Date.now();
  let aksiLog = "-";

  function json(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  function galat(kode: Kode) {
    catat(aksiLog, kode, mulai, 0);
    return json({ ok: false, kode, pesan: PESAN[kode] }, STATUS[kode]);
  }

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return galat("masukan_salah");

  try {
    // 1. Badan permintaan, batas 64 KB.
    const panjang = Number(req.headers.get("content-length"));
    if (Number.isFinite(panjang) && panjang > BATAS.BADAN_PERMINTAAN) return galat("terlalu_besar");
    let teksBadan: string;
    try {
      teksBadan = (await bacaTerbatas(req as unknown as Response, BATAS.BADAN_PERMINTAAN)).teks;
    } catch (e) {
      if (e instanceof GalatNir && e.kode === "terlalu_besar") return galat("terlalu_besar");
      return galat("masukan_salah");
    }

    // 2. Pemanggil wajib Admin Fammi, peran dibaca dari profiles (bukan user_metadata, K23).
    const authHeader = req.headers.get("Authorization") || "";
    const cocok = /^Bearer\s+(\S+)$/i.exec(authHeader);
    if (!cocok) return galat("tidak_masuk");
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userErr } = await callerClient.auth.getUser(cocok[1]);
    if (userErr || !userData?.user) return galat("tidak_masuk");
    const { data: profil, error: profilErr } = await callerClient
      .from("profiles")
      .select("peran")
      .eq("id", userData.user.id)
      .single();
    if (profilErr || profil?.peran !== "AdminFammi") return galat("bukan_admin");

    // 3. Token Superhuman dari secret.
    const token = (Deno.env.get("SUPERHUMAN_API_TOKEN") || "").trim();
    if (!token) return galat("belum_dikonfigurasi");

    // 4. Aksi dan parameter.
    let badan: unknown;
    try {
      badan = JSON.parse(teksBadan);
    } catch {
      return galat("masukan_salah");
    }
    if (badan === null || typeof badan !== "object" || Array.isArray(badan)) return galat("masukan_salah");
    const p = badan as Rekaman;
    if (typeof p.aksi !== "string" || !(AKSI as readonly string[]).includes(p.aksi)) return galat("masukan_salah");
    const aksi = p.aksi as Aksi;
    aksiLog = aksi;

    const ctx: Konteks = { token, tenggat: mulai + BATAS.ANGGARAN_MS };
    let keluaran: { hasil: Rekaman; jumlah: number };
    switch (aksi) {
      case "daftar-folder":
        keluaran = await aksiDaftarFolder(ctx);
        break;
      case "daftar-dokumen":
        keluaran = await aksiDaftarDokumen(ctx, p);
        break;
      case "struktur-dokumen":
        keluaran = await aksiStrukturDokumen(ctx, p);
        break;
      case "tarik-baris":
        keluaran = await aksiTarikBaris(ctx, p);
        break;
      case "sidik-formula":
        keluaran = await aksiSidikFormula(ctx, p);
        break;
    }

    const teksKeluar = JSON.stringify({ ok: true, ...keluaran.hasil });
    if (new TextEncoder().encode(teksKeluar).byteLength > BATAS.RESPON_KELUAR) return galat("terlalu_besar");
    catat(aksi, "ok", mulai, keluaran.jumlah);
    return new Response(teksKeluar, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    // Galat apa pun dipetakan ke kode tetap; isi galat tidak pernah dikirim atau dicatat (K22).
    if (e instanceof GalatNir) return galat(e.kode);
    return galat("format_berubah");
  }
}

Deno.serve(tangani);
