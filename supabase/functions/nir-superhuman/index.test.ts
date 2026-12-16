// Uji Deno untuk Edge Function nir-superhuman. Tidak memanggil Superhuman maupun Supabase sungguhan:
// fetch global diganti tiruan yang menjawab dari rekaman sintetis
// web/src/pages/nir/lib/superhuman/__rekaman__/api-superhuman.json.
//
// Jalankan dari akar repo:
//   deno test --allow-read --allow-env supabase/functions/nir-superhuman/index.test.ts
// Tulis ulang rekaman keluaran fungsi (dipakai uji adaptor browser) bila bentuk keluaran berubah:
//   NIR_TULIS_REKAMAN=1 deno test --allow-read --allow-env --allow-write supabase/functions/nir-superhuman/index.test.ts

const DIR_REKAMAN = new URL("../../../web/src/pages/nir/lib/superhuman/__rekaman__/", import.meta.url);
const VEKTOR = new URL("../../../web/src/pages/nir/lib/superhuman/sidik.vektor.json", import.meta.url);

type Rute = {
  path: string;
  query?: Record<string, string>;
  status?: number;
  header?: Record<string, string>;
  badan?: unknown;
  mentah?: boolean;
  urutan?: Array<{ status: number; header?: Record<string, string>; badan?: unknown; mentah?: boolean }>;
};

const api = JSON.parse(await Deno.readTextFile(new URL("api-superhuman.json", DIR_REKAMAN))) as { rute: Rute[] };
const vektor = JSON.parse(await Deno.readTextFile(VEKTOR));

const SUPABASE_URL = "https://proyek-contoh.supabase.co";
Deno.env.set("SUPABASE_URL", SUPABASE_URL);
Deno.env.set("SUPABASE_ANON_KEY", "anon-contoh");
Deno.env.set("ALLOWED_ORIGIN", "https://fammi.id,https://fammi-intelligence-report.vercel.app");
Deno.env.set("SUPERHUMAN_API_TOKEN", "TOKEN-RAHASIA-UJI");

const PENGGUNA: Record<string, { id: string; peran: string }> = {
  "jwt-admin": { id: "u-admin", peran: "AdminFammi" },
  "jwt-walas": { id: "u-walas", peran: "WaliKelas" },
};

const panggilanApi: Array<{ url: URL; auth: string | null; redirect: string | undefined }> = [];
const posisiUrutan = new Map<string, number>();

function cariRute(url: URL): Rute | undefined {
  const path = url.pathname.replace(/^\/apis\/v1/, "");
  const calon = api.rute.filter((r) => r.path === path && Object.entries(r.query ?? {}).every(([k, v]) => url.searchParams.get(k) === v));
  calon.sort((a, b) => Object.keys(b.query ?? {}).length - Object.keys(a.query ?? {}).length);
  // Rute tanpa pageToken tidak boleh menjawab permintaan halaman berikut.
  if (url.searchParams.has("pageToken")) return calon.find((r) => r.query?.pageToken);
  return calon.find((r) => !r.query?.pageToken);
}

function jawab(status: number, badan: unknown, header: Record<string, string> = {}, mentah = false) {
  const teks = mentah || typeof badan === "string" ? String(badan ?? "") : JSON.stringify(badan);
  const nullBody = status === 204 || (status >= 300 && status < 400);
  return new Response(nullBody ? null : teks, { status, headers: { "content-type": "application/json", ...header } });
}

globalThis.fetch = (async (masukan: string | URL | Request, init?: RequestInit) => {
  const url = new URL(masukan instanceof Request ? masukan.url : String(masukan));
  const headers = new Headers(masukan instanceof Request ? masukan.headers : init?.headers);
  if (url.origin === SUPABASE_URL) {
    const jwt = (headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const pengguna = PENGGUNA[jwt];
    if (url.pathname === "/auth/v1/user") {
      if (!pengguna) return jawab(401, { code: 401, msg: "invalid JWT" });
      return jawab(200, { id: pengguna.id, aud: "authenticated", role: "authenticated", email: "x@fammi.internal" });
    }
    if (url.pathname === "/rest/v1/profiles") {
      const p = Object.values(PENGGUNA).find((u) => url.searchParams.get("id") === `eq.${u.id}`);
      if (!p || !pengguna || pengguna.id !== p.id) return jawab(406, { code: "PGRST116", message: "no rows" });
      return jawab(200, { peran: p.peran });
    }
    return jawab(404, {});
  }
  if (url.origin !== "https://coda.io") throw new Error(`host tak terduga: ${url.origin}`);
  panggilanApi.push({ url, auth: headers.get("authorization"), redirect: init?.redirect });
  const rute = cariRute(url);
  if (!rute) return jawab(404, { statusCode: 404, message: "rute tiruan tidak ada" });
  if (rute.urutan) {
    const i = posisiUrutan.get(rute.path) ?? 0;
    posisiUrutan.set(rute.path, i + 1);
    const r = rute.urutan[Math.min(i, rute.urutan.length - 1)];
    return jawab(r.status, r.badan, r.header, r.mentah);
  }
  return jawab(rute.status ?? 200, rute.badan, rute.header, rute.mentah);
}) as typeof fetch;

// Tangkap handler tanpa membuka port.
let handler: ((req: Request) => Promise<Response>) | null = null;
(Deno as unknown as { serve: unknown }).serve = (h: (req: Request) => Promise<Response>) => {
  handler = h;
  return { finished: Promise.resolve(), shutdown: async () => {}, ref() {}, unref() {}, addr: {} };
};
const modul = await import("./index.ts");

async function panggil(body: unknown, opsi: { jwt?: string | null; origin?: string; method?: string; mentah?: string } = {}) {
  const headers = new Headers({ "content-type": "application/json" });
  if (opsi.jwt !== null) headers.set("Authorization", `Bearer ${opsi.jwt ?? "jwt-admin"}`);
  if (opsi.origin) headers.set("origin", opsi.origin);
  const req = new Request("https://fungsi.contoh/nir-superhuman", {
    method: opsi.method ?? "POST",
    headers,
    body: (opsi.method ?? "POST") === "POST" ? (opsi.mentah ?? JSON.stringify(body)) : undefined,
  });
  const res = await handler!(req);
  const teks = await res.text();
  return { status: res.status, teks, json: teks && teks !== "ok" ? JSON.parse(teks) : null, headers: res.headers };
}

function sama(a: unknown, b: unknown, pesan = "") {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x !== y) throw new Error(`${pesan}\n  dapat:   ${x}\n  harapan: ${y}`);
}
function benar(k: unknown, pesan: string) {
  if (!k) throw new Error(pesan);
}

const keluaran: Record<string, unknown> = {};

Deno.test("vektor bersama: keTeks, nilaiSederhana, sidikFormula, sidikTabelAcuan", async () => {
  for (const v of vektor.keTeks) sama(modul.keTeks(v.masukan), v.keluaran, `keTeks ${JSON.stringify(v.masukan)}`);
  for (const v of vektor.nilaiSederhana) sama(modul.nilaiSederhana(v.masukan), v.keluaran, `nilaiSederhana ${JSON.stringify(v.masukan)}`);
  for (const v of vektor.formula) sama(await modul.sidikFormula(v.teks), v.sha256, `sidik ${v.teks}`);
  for (const v of vektor.tabel_acuan) sama(await modul.sidikTabelAcuan(v, v.baris), v.hasil, `acuan ${v.tabel_id}`);
});

Deno.test("CORS: OPTIONS dijawab, origin dikenal dipantulkan, origin asing diganti origin produksi", async () => {
  const r1 = await panggil(null, { method: "OPTIONS", origin: "https://fammi.id" });
  sama(r1.status, 200);
  sama(r1.headers.get("access-control-allow-origin"), "https://fammi.id");
  const r2 = await panggil({ aksi: "daftar-folder" }, { origin: "https://jahat.invalid" });
  sama(r2.headers.get("access-control-allow-origin"), "https://fammi.id");
  const r3 = await panggil({ aksi: "daftar-folder" }, { origin: "http://localhost:5174" });
  sama(r3.headers.get("access-control-allow-origin"), "http://localhost:5174");
});

Deno.test("gerbang: metode, sesi, peran, secret, aksi, pola id", async () => {
  sama((await panggil(null, { method: "GET" })).json.kode, "masukan_salah");
  sama((await panggil({ aksi: "daftar-folder" }, { jwt: null })).json.kode, "tidak_masuk");
  sama((await panggil({ aksi: "daftar-folder" }, { jwt: "jwt-salah" })).json.kode, "tidak_masuk");
  const walas = await panggil({ aksi: "daftar-folder" }, { jwt: "jwt-walas" });
  sama([walas.status, walas.json.kode], [403, "bukan_admin"]);
  sama((await panggil({ aksi: "hapus-dokumen" })).json.kode, "masukan_salah");
  sama((await panggil(null, { mentah: "{bukan json" })).json.kode, "masukan_salah");
  sama((await panggil({ aksi: "daftar-dokumen", folder_id: "../../users" })).json.kode, "masukan_salah");
  sama((await panggil({ aksi: "struktur-dokumen", dokumen_id: "https://host-lain.invalid" })).json.kode, "masukan_salah");
  sama((await panggil({ aksi: "tarik-baris", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", batas: 501 })).json.kode, "masukan_salah");
  sama((await panggil({ aksi: "tarik-baris", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: [] })).json.kode, "masukan_salah");
  // K24: tanpa kolom_ids tidak ada jalur menarik seluruh kolom tabel, dan API tidak dipanggil.
  const sebelum = panggilanApi.length;
  const tanpaKolom = await panggil({ aksi: "tarik-baris", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh" });
  sama([tanpaKolom.status, tanpaKolom.json.kode], [400, "masukan_salah"]);
  sama(panggilanApi.length, sebelum, "API tidak dipanggil bila kolom_ids tidak ada");
  const banyak = Array.from({ length: 81 }, (_, i) => `c-kolom${String(i).padStart(3, "0")}`);
  sama((await panggil({ aksi: "sidik-formula", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: banyak })).json.kode, "masukan_salah");
  const besar = await panggil(null, { mentah: JSON.stringify({ aksi: "daftar-folder", isi: "x".repeat(70 * 1024) }) });
  sama([besar.status, besar.json.kode], [413, "terlalu_besar"]);

  Deno.env.set("SUPERHUMAN_API_TOKEN", "   ");
  const tanpa = await panggil({ aksi: "daftar-folder" });
  Deno.env.set("SUPERHUMAN_API_TOKEN", "TOKEN-RAHASIA-UJI");
  sama([tanpa.status, tanpa.json.kode], [503, "belum_dikonfigurasi"]);
  benar(tanpa.json.pesan.includes("SUPERHUMAN_API_TOKEN"), "pesan menyebut nama secret");
});

Deno.test("daftar-folder dan daftar-dokumen: paginasi, hanya kunci kontrak", async () => {
  const f = await panggil({ aksi: "daftar-folder" });
  sama(f.json, { ok: true, folder: [{ id: "fl-rapor2026", nama: "Rapor Karakter Contoh" }] });
  keluaran["daftar-folder"] = f.json;
  const d = await panggil({ aksi: "daftar-dokumen", folder_id: "fl-rapor2026" });
  sama(d.json, {
    ok: true,
    dokumen: [
      { id: "dokContohX", judul: "Penilaian Karakter Contoh (X)", diperbarui_pada: "2026-11-30T08:00:00.000Z" },
      { id: "dokContohXI", judul: "Penilaian Karakter Contoh (XI)", diperbarui_pada: "2026-11-29T08:00:00.000Z" },
    ],
  });
  benar(!d.teks.includes("pemilik@contoh.invalid") && !d.teks.includes("browserLink"), "email pemilik dan tautan tidak ikut keluar");
  keluaran["daftar-dokumen"] = d.json;
  const terakhir = panggilanApi[panggilanApi.length - 1];
  sama(terakhir.auth, "Bearer TOKEN-RAHASIA-UJI");
  sama(terakhir.redirect, "manual");
});

Deno.test("struktur-dokumen: tabel, view, kolom terhitung, rumus, paginasi kolom", async () => {
  const s = await panggil({ aksi: "struktur-dokumen", dokumen_id: "dokContohX" });
  sama(s.status, 200);
  sama(s.json.dokumen, { id: "dokContohX", judul: "Penilaian Karakter Contoh (X)" });
  sama(s.json.tabel.map((t: { id: string }) => t.id), ["grid-siswaContoh", "table-viewContoh", "grid-acuanSatu"]);
  const siswa = s.json.tabel[0];
  sama([siswa.jenis, siswa.induk_id, siswa.jumlah_baris, siswa.kolom.length], ["tabel", null, 3, 7]);
  sama(siswa.kolom[2], {
    id: "c-grandContoh", nama: "GRAND PERSEN", format: "percent",
    formula: "Average(thisRow.[TOTAL K1 PERSEN], thisRow.[TOTAL K2 PERSEN])", teks_kaya: false,
  });
  sama(siswa.kolom[5].formula, null, "formula hanya spasi dianggap tanpa formula");
  sama(siswa.kolom[6].teks_kaya, true, "kolom canvas = teks kaya");
  sama([s.json.tabel[1].jenis, s.json.tabel[1].induk_id], ["view", "grid-siswaContoh"]);
  benar(!s.teks.includes("canvas-contoh1") && !s.teks.includes("href"), "induk halaman dan tautan dibuang");
  keluaran["struktur-dokumen"] = s.json;
});

Deno.test("tarik-baris: satu halaman, saringan kolom, nilai sederhana, token halaman", async () => {
  const kolom_ids = ["c-namaContoh", "c-kelasContoh", "c-grandContoh", "c-persenK1P1", "c-persenK1P2"];
  const h1 = await panggil({ aksi: "tarik-baris", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids });
  sama(h1.json.token_halaman_berikut, "barisHal2");
  sama(h1.json.baris[1], {
    id: "i-barisBeta",
    nilai: { "c-namaContoh": "CONTOH SISWA BETA", "c-kelasContoh": "Kelas X - 2", "c-grandContoh": 1, "c-persenK1P1": "0,75", "c-persenK1P2": "" },
  });
  benar(!h1.teks.includes("Catatan rekaan"), "kolom yang tidak diminta tidak ikut");
  const panggilanBaris = panggilanApi[panggilanApi.length - 1].url;
  sama(panggilanBaris.searchParams.get("valueFormat"), "simpleWithArrays");
  sama(panggilanBaris.searchParams.get("limit"), "500");
  const h2 = await panggil({ aksi: "tarik-baris", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids, token_halaman: "barisHal2", batas: 2 });
  sama(h2.json, {
    ok: true,
    baris: [{
      id: "i-barisGama",
      nilai: { "c-namaContoh": "  CONTOH SISWA GAMA ", "c-kelasContoh": ["Kelas X-1"], "c-grandContoh": null, "c-persenK1P1": ["0,5", "true"], "c-persenK1P2": 0 },
    }],
    token_halaman_berikut: null,
  });
  keluaran["tarik-baris"] = h1.json;
  keluaran["tarik-baris-hal2"] = h2.json;
});

Deno.test("sidik-formula: kolom dan tabel acuan, bentuk C4", async () => {
  const s = await panggil({
    aksi: "sidik-formula", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh",
    kolom_ids: ["c-grandContoh", "c-totalK1Cnt", "c-persenK1P2", "c-namaContoh"],
    tabel_acuan: [{ tabel_id: "grid-acuanSatu", nama: "Nilai Contoh", kolom_ids: ["c-kodeContoh", "c-nilaiContoh"] }],
  });
  sama(s.json.kolom, {
    "c-grandContoh": { sha256: vektor.formula[0].sha256, ada_formula: true },
    "c-totalK1Cnt": { sha256: vektor.formula[2].sha256, ada_formula: true },
    "c-persenK1P2": { sha256: null, ada_formula: false },
    "c-namaContoh": { sha256: null, ada_formula: false },
  });
  sama(s.json.tabel_acuan, [vektor.tabel_acuan[0].hasil]);
  sama([s.json.algoritma, s.json.normalisasi], ["sha256", "hapus_semua_spasi"]);
  keluaran["sidik-formula"] = s.json;
  const hilang = await panggil({ aksi: "sidik-formula", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: ["c-tidakAda01"] });
  sama(hilang.json.kode, "tidak_ditemukan");
});

Deno.test("galat API dipetakan ke kode tetap tanpa isi mentah dan tanpa token", async () => {
  const kasus: Array<[string, number, string]> = [
    ["dokHilang404", 404, "tidak_ditemukan"],
    ["dokTolak401", 502, "tidak_berizin"],
    ["dokSelalu429", 429, "batas_laju"],
    ["dokRusak500", 502, "gagal_jaringan"],
    ["dokPindah302", 502, "format_berubah"],
    ["dokBukanJson", 502, "format_berubah"],
  ];
  for (const [id, status, kode] of kasus) {
    const r = await panggil({ aksi: "struktur-dokumen", dokumen_id: id });
    sama([r.status, r.json.ok, r.json.kode], [status, false, kode], id);
    benar(!r.teks.includes("RAHASIA") && !r.teks.includes("TOKEN-RAHASIA") && !r.teks.includes("coda.io"), `isi mentah bocor di ${id}`);
  }
  benar(!panggilanApi.some((p) => p.url.hostname !== "coda.io"), "tidak ada panggilan ke host lain");
  const kali429 = panggilanApi.filter((p) => p.url.pathname.endsWith("/dokSelalu429")).length;
  sama(kali429, 4, "429 diulang tiga kali lalu menyerah");
  const kali500 = panggilanApi.filter((p) => p.url.pathname.endsWith("/dokRusak500")).length;
  sama(kali500, 1, "500 (bukan 502/503/504) tidak diulang");
});

Deno.test("429 lalu sukses: Retry-After dihormati, permintaan diulang, jawaban utuh", async () => {
  // Rekaman: dokumen menjawab 429 (Retry-After 0) lalu 200; daftar kolom menjawab 503 lalu 200.
  const r = await panggil({ aksi: "struktur-dokumen", dokumen_id: "dokSibuk429" });
  sama(r.status, 200);
  sama(r.json, {
    ok: true,
    dokumen: { id: "dokSibuk429", judul: "Dokumen Sibuk (X)" },
    tabel: [{
      id: "grid-sibukSatu", nama: "Tabel Sibuk Contoh", jenis: "tabel", induk_id: null, jumlah_baris: 2,
      kolom: [
        { id: "c-sibukNama", nama: "Nama Contoh", format: "text", formula: null, teks_kaya: false },
        { id: "c-sibukNilai", nama: "Nilai Contoh", format: "percent", formula: "thisRow.[Skor]/4", teks_kaya: false },
      ],
    }],
  });
  benar(!r.teks.includes("RAHASIA"), "isi jawaban 429/503 tidak bocor");
  sama(panggilanApi.filter((p) => p.url.pathname.endsWith("/dokSibuk429")).length, 2, "dokumen: 429 lalu 200");
  sama(panggilanApi.filter((p) => p.url.pathname.endsWith("/grid-sibukSatu/columns")).length, 2, "kolom: 503 lalu 200");
});

Deno.test("log hanya kode dan jumlah", async () => {
  const asli = console.log;
  const baris: string[] = [];
  console.log = (...a: unknown[]) => { baris.push(a.map(String).join(" ")); };
  try {
    await panggil({ aksi: "tarik-baris", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: ["c-namaContoh", "c-grandContoh"] });
    await panggil({ aksi: "struktur-dokumen", dokumen_id: "dokTolak401" });
  } finally {
    console.log = asli;
  }
  sama(baris.length, 2);
  for (const b of baris) {
    const o = JSON.parse(b);
    sama(Object.keys(o).sort(), ["aksi", "fungsi", "jumlah", "kode", "ms"]);
    benar(!b.includes("CONTOH SISWA") && !b.includes("TOKEN-RAHASIA") && !b.includes("RAHASIA"), "log bocor");
  }
});

Deno.test("pangkasBarisAcuan: hanya kolom yang diminta, kolom hilang tetap hilang", () => {
  const baris = { id: "i-x", href: "https://contoh.invalid", values: { "c-kodeContoh": "BM", "c-lainContoh": "buang", "c-nilaiContoh": 0 } };
  sama(modul.pangkasBarisAcuan(baris, ["c-nilaiContoh", "c-kodeContoh", "c-tidakAda01"]), { "c-nilaiContoh": 0, "c-kodeContoh": "BM" });
  sama(modul.pangkasBarisAcuan({ id: "i-y" }, ["c-kodeContoh"]), {});
});

Deno.test("sidik-formula: kolom ekstra di tabel acuan dibuang tanpa mengubah sidik", async () => {
  // Baris sama dengan grid-acuanSatu, ditambah kolom besar yang tidak diminta.
  const asli = api.rute.find((r) => r.path === "/docs/dokContohX/tables/grid-acuanSatu/rows")!;
  const items = ((asli.badan as { items: Array<{ id: string; values: Record<string, unknown> }> }).items).map((r) => ({
    ...r,
    values: { ...r.values, "c-ekstraContoh": "x".repeat(1000) },
  }));
  api.rute.push({ path: "/docs/dokContohX/tables/grid-acuanLebar/rows", badan: { items } });
  const s = await panggil({
    aksi: "sidik-formula", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: ["c-grandContoh"],
    tabel_acuan: [{ tabel_id: "grid-acuanLebar", nama: "Nilai Contoh", kolom_ids: ["c-kodeContoh", "c-nilaiContoh"] }],
  });
  sama(s.status, 200);
  sama(s.json.tabel_acuan, [{ ...vektor.tabel_acuan[0].hasil, tabel_id: "grid-acuanLebar" }]);
});

Deno.test("batas 10 MB per tabel: dijumlahkan lintas halaman, bukan per respons", async () => {
  // Tiap halaman 4 MB (di bawah batas per respons). Dua halaman lolos, tiga halaman ditolak.
  const isi = "x".repeat(4 * 1024 * 1024);
  const halaman = (id: string, berikut?: string) => ({
    items: [{ id, values: { "c-kodeContoh": isi, "c-nilaiContoh": 1 } }],
    ...(berikut ? { nextPageToken: berikut } : {}),
  });
  const dasar = "/docs/dokContohX/tables/";
  api.rute.push(
    { path: `${dasar}grid-duaHalaman/rows`, badan: halaman("i-d1", "duaHal2") },
    { path: `${dasar}grid-duaHalaman/rows`, query: { pageToken: "duaHal2" }, badan: halaman("i-d2") },
    { path: `${dasar}grid-tigaHalaman/rows`, badan: halaman("i-t1", "tigaHal2") },
    { path: `${dasar}grid-tigaHalaman/rows`, query: { pageToken: "tigaHal2" }, badan: halaman("i-t2", "tigaHal3") },
    { path: `${dasar}grid-tigaHalaman/rows`, query: { pageToken: "tigaHal3" }, badan: halaman("i-t3") },
  );
  const minta = (tabel_id: string) => panggil({
    aksi: "sidik-formula", dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: ["c-grandContoh"],
    tabel_acuan: [{ tabel_id, nama: "Acuan Besar", kolom_ids: ["c-nilaiContoh"] }],
  });
  const dua = await minta("grid-duaHalaman");
  sama([dua.status, dua.json.tabel_acuan[0].jumlah_baris], [200, 2], "8 MB lintas dua halaman lolos");
  const tiga = await minta("grid-tigaHalaman");
  sama([tiga.status, tiga.json.kode], [413, "terlalu_besar"], "12 MB lintas tiga halaman ditolak");
  sama(panggilanApi.filter((p) => p.url.pathname.endsWith("/grid-tigaHalaman/rows")).length, 3);
});

Deno.test("tulis rekaman keluaran fungsi (opsional)", async () => {
  const berkas = new URL("fungsi-nir-superhuman.json", DIR_REKAMAN);
  const isi = JSON.stringify({
    catatan: "Keluaran Edge Function nir-superhuman untuk rekaman api-superhuman.json (sintetis). Ditulis ulang oleh index.test.ts dengan NIR_TULIS_REKAMAN=1; uji Deno memastikan isinya masih sama dengan keluaran fungsi.",
    ...keluaran,
  }, null, 2) + "\n";
  if (Deno.env.get("NIR_TULIS_REKAMAN") === "1") {
    await Deno.writeTextFile(berkas, isi);
    return;
  }
  const lama = await Deno.readTextFile(berkas);
  sama(JSON.parse(lama), JSON.parse(isi), "rekaman fungsi-nir-superhuman.json usang; jalankan ulang dengan NIR_TULIS_REKAMAN=1");
});
