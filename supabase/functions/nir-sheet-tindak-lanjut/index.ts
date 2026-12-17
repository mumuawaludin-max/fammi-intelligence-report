// Edge Function: nir-sheet-tindak-lanjut
//
// Mengunduh spreadsheet Google master tindak lanjut modul New Intelligence Report sebagai xlsx,
// untuk tombol "Tarik dari Google Sheet" di Admin CMS > Rapor Karakter (NIR) > Tindak Lanjut.
// Fungsi ini hanya mengambil berkas. Pembacaan, pemeriksaan, dialog konfirmasi, penulisan, dan
// persetujuan tetap di browser admin lewat jalur unggah Excel yang sama
// (LayarTindakLanjut.jsx), jadi aturan master tidak punya salinan kedua di sini.
//
// Kenapa lewat server: docs.google.com tidak memberi header CORS, jadi browser tidak bisa
// mengunduh spreadsheet itu langsung.
//
// Dipanggil: supabase.functions.invoke("nir-sheet-tindak-lanjut", { body: { sheet_id } }).
// Balasan: { ok: true, xlsx_base64, ukuran } atau { ok: false, kode, error }.
//
// Prasyarat: spreadsheet dibagikan "Siapa saja yang memiliki link" sebagai Pelihat. Berkas
// Excel (.xlsx) yang disimpan di Drive juga bisa, tidak perlu diubah jadi Google Sheet.
//
// Pemasangan (Dashboard > Edge Functions > Deploy a new function > Via Editor):
// - Nama fungsi: nir-sheet-tindak-lanjut. Tempel isi berkas ini apa adanya (satu berkas).
// - "Verify JWT" tetap AKTIF.
// - Tidak ada secret baru. Memakai ALLOWED_ORIGIN yang sudah ada (sama dengan create-user).
// - SUPABASE_SERVICE_ROLE_KEY SENGAJA tidak dipakai: peran dibaca dengan JWT pemanggil lewat RLS
//   profiles, seperti nir-superhuman.
//
// Keamanan: klien hanya mengirim id spreadsheet yang dicocokkan dengan pola ketat; host dan path
// ditulis tetap di sini, jadi fungsi ini tidak bisa dipakai mengambil URL lain. Isi berkas tidak
// pernah dicatat; log hanya {kode, ms, ukuran}.

import { createClient } from "jsr:@supabase/supabase-js@2";

// ---- CORS: salinan apa adanya dari supabase/functions/create-user/index.ts (K23). ----
// Uji web/src/pages/admin/screens/nir/sheetGoogle.test.js membandingkan blok ini dengan create-user.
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

// Sama persis dengan POLA_SHEET di web/src/pages/admin/screens/nir/sheetGoogle.js (diuji).
const POLA_SHEET = /^[A-Za-z0-9_-]{25,100}$/;
const BATAS_BERKAS = 15 * 1024 * 1024;
const BATAS_BADAN = 4 * 1024;
const BATAS_MS = 25_000;

const PESAN = {
  masukan_salah: "Permintaan tidak sah.",
  tidak_masuk: "Sesi tidak sah. Masuk ulang.",
  bukan_admin: "Hanya Admin Fammi.",
  privat: "Spreadsheet masih privat. Bagikan dengan akses \"Siapa saja yang memiliki link\" sebagai Pelihat, lalu tarik lagi.",
  tidak_ada: "Spreadsheet tidak ditemukan. Periksa link-nya.",
  bukan_excel: "Yang diterima dari Google bukan berkas spreadsheet.",
  terlalu_besar: "Spreadsheet lebih dari 15 MB.",
  gagal_ambil: "Google tidak menjawab. Coba lagi sebentar.",
} as const;
type Kode = keyof typeof PESAN;
const STATUS: Record<Kode, number> = {
  masukan_salah: 400, tidak_masuk: 401, bukan_admin: 403, privat: 422, tidak_ada: 404,
  bukan_excel: 422, terlalu_besar: 413, gagal_ambil: 502,
};

class GalatSheet extends Error {
  constructor(public kode: Kode) {
    super(kode);
  }
}

function catat(kode: string, mulai: number, ukuran: number) {
  console.log(JSON.stringify({ fungsi: "nir-sheet-tindak-lanjut", kode, ms: Date.now() - mulai, ukuran }));
}

/** Base64 tanpa pustaka tambahan; dipotong per 32 KB supaya String.fromCharCode tidak meluap. */
function keBase64(bita: Uint8Array): string {
  let biner = "";
  for (let i = 0; i < bita.length; i += 0x8000) {
    biner += String.fromCharCode(...bita.subarray(i, i + 0x8000));
  }
  return btoa(biner);
}

/** Baca badan respons dengan batas ukuran; lebih dari batas = terlalu_besar. */
async function bacaBerbatas(res: Response, batas: number): Promise<Uint8Array> {
  if (!res.body) return new Uint8Array();
  const potongan: Uint8Array[] = [];
  let total = 0;
  const pembaca = res.body.getReader();
  for (;;) {
    const { done, value } = await pembaca.read();
    if (done) break;
    total += value.byteLength;
    if (total > batas) {
      await pembaca.cancel();
      throw new GalatSheet("terlalu_besar");
    }
    potongan.push(value);
  }
  const hasil = new Uint8Array(total);
  let posisi = 0;
  for (const p of potongan) {
    hasil.set(p, posisi);
    posisi += p.byteLength;
  }
  return hasil;
}

export async function ambilXlsx(sheetId: string, ambil: typeof fetch = fetch): Promise<Uint8Array> {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`;
  let res: Response;
  try {
    res = await ambil(url, { redirect: "follow", signal: AbortSignal.timeout(BATAS_MS) });
  } catch {
    throw new GalatSheet("gagal_ambil");
  }
  if (res.status === 404) throw new GalatSheet("tidak_ada");
  if (res.status === 401 || res.status === 403) throw new GalatSheet("privat");
  if (!res.ok) throw new GalatSheet("gagal_ambil");
  const bita = await bacaBerbatas(res, BATAS_BERKAS);
  // xlsx adalah arsip zip ("PK"). Spreadsheet privat dijawab halaman masuk HTML berstatus 200.
  if (bita.length >= 2 && bita[0] === 0x50 && bita[1] === 0x4b) return bita;
  const awal = new TextDecoder().decode(bita.subarray(0, 64)).trimStart();
  if (awal.startsWith("<")) throw new GalatSheet("privat");
  throw new GalatSheet("bukan_excel");
}

export async function tangani(req: Request): Promise<Response> {
  const corsHeaders = buildCorsHeaders(req) as Record<string, string>;
  const mulai = Date.now();

  function json(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
  function galat(kode: Kode) {
    catat(kode, mulai, 0);
    return json({ ok: false, kode, error: PESAN[kode] }, STATUS[kode]);
  }

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return galat("masukan_salah");

  try {
    // 1. Pemanggil wajib Admin Fammi, peran dibaca dari profiles lewat RLS.
    const authHeader = req.headers.get("Authorization") || "";
    const cocok = /^Bearer\s+(\S+)$/i.exec(authHeader);
    if (!cocok) return galat("tidak_masuk");
    const callerClient = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_ANON_KEY") || "", {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userErr } = await callerClient.auth.getUser(cocok[1]);
    if (userErr || !userData?.user) return galat("tidak_masuk");
    const { data: profil, error: profilErr } = await callerClient
      .from("profiles").select("peran").eq("id", userData.user.id).single();
    if (profilErr || profil?.peran !== "AdminFammi") return galat("bukan_admin");

    // 2. Badan permintaan: { sheet_id }.
    const teks = await req.text();
    if (teks.length > BATAS_BADAN) return galat("masukan_salah");
    let badan: unknown;
    try {
      badan = JSON.parse(teks);
    } catch {
      return galat("masukan_salah");
    }
    const sheetId = (badan as { sheet_id?: unknown } | null)?.sheet_id;
    if (typeof sheetId !== "string" || !POLA_SHEET.test(sheetId)) return galat("masukan_salah");

    // 3. Unduh dan kirim balik.
    const bita = await ambilXlsx(sheetId);
    catat("ok", mulai, bita.length);
    return json({ ok: true, xlsx_base64: keBase64(bita), ukuran: bita.length });
  } catch (e) {
    if (e instanceof GalatSheet) return galat(e.kode);
    return galat("gagal_ambil");
  }
}

Deno.serve(tangani);
