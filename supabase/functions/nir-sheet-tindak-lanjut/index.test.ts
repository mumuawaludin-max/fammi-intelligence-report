// Uji Deno untuk nir-sheet-tindak-lanjut, tanpa jaringan: fetch Supabase dan Google ditiru.
// Jalankan dari akar repo:
//   deno test --allow-env supabase/functions/nir-sheet-tindak-lanjut/index.test.ts

const SUPABASE_URL = "https://contoh.supabase.co";
Deno.env.set("SUPABASE_URL", SUPABASE_URL);
Deno.env.set("SUPABASE_ANON_KEY", "anon-contoh");
Deno.env.set("ALLOWED_ORIGIN", "https://fammi.id");

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";
const PENGGUNA: Record<string, { id: string; peran: string }> = {
  "jwt-admin": { id: "u-admin", peran: "AdminFammi" },
  "jwt-walas": { id: "u-walas", peran: "WaliKelas" },
};
const XLSX = new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3, 250]);

// Balasan Google per id: xlsx, halaman masuk (privat), 404, atau galat jaringan.
const GOOGLE: Record<string, () => Response> = {
  [ID]: () => new Response(XLSX, { status: 200 }),
  [`${ID}P`]: () => new Response("<!DOCTYPE html><html>Masuk</html>", { status: 200, headers: { "content-type": "text/html" } }),
  [`${ID}N`]: () => new Response("Not Found", { status: 404 }),
  [`${ID}T`]: () => new Response("isi lain", { status: 200 }),
};
const dipanggil: string[] = [];

globalThis.fetch = (async (masukan: string | URL | Request, init?: RequestInit) => {
  const url = new URL(masukan instanceof Request ? masukan.url : String(masukan));
  const headers = new Headers(masukan instanceof Request ? masukan.headers : init?.headers);
  if (url.origin === SUPABASE_URL) {
    const pengguna = PENGGUNA[(headers.get("authorization") || "").replace(/^Bearer\s+/i, "")];
    if (url.pathname === "/auth/v1/user") {
      if (!pengguna) return new Response(JSON.stringify({ msg: "invalid JWT" }), { status: 401 });
      return new Response(JSON.stringify({ id: pengguna.id, aud: "authenticated" }), { status: 200 });
    }
    if (url.pathname === "/rest/v1/profiles" && pengguna) return new Response(JSON.stringify({ peran: pengguna.peran }), { status: 200 });
    return new Response("{}", { status: 404 });
  }
  if (url.origin !== "https://docs.google.com") throw new Error(`host tak terduga: ${url.origin}`);
  dipanggil.push(url.pathname + url.search);
  const id = url.pathname.split("/")[3];
  if (id === `${ID}X`) throw new TypeError("jaringan putus");
  return (GOOGLE[id] ?? (() => new Response("", { status: 500 })))();
}) as typeof fetch;

let handler: ((req: Request) => Promise<Response>) | null = null;
(Deno as unknown as { serve: unknown }).serve = (h: (req: Request) => Promise<Response>) => {
  handler = h;
  return { finished: Promise.resolve(), shutdown: async () => {}, ref() {}, unref() {}, addr: {} };
};
await import("./index.ts");

async function panggil(body: unknown, jwt: string | null = "jwt-admin") {
  const headers = new Headers({ "content-type": "application/json", origin: "https://fammi.id" });
  if (jwt) headers.set("authorization", `Bearer ${jwt}`);
  const res = await handler!(new Request("https://fungsi.contoh/nir-sheet-tindak-lanjut", { method: "POST", headers, body: JSON.stringify(body) }));
  return { status: res.status, badan: await res.json(), cors: res.headers.get("access-control-allow-origin") };
}

function sama(a: unknown, b: unknown, pesan = "") {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${pesan}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
}

Deno.test("admin menerima xlsx utuh dalam base64", async () => {
  const r = await panggil({ sheet_id: ID });
  sama(r.status, 200, "status");
  sama(r.cors, "https://fammi.id", "cors");
  const bita = Uint8Array.from(atob(r.badan.xlsx_base64), (c) => c.charCodeAt(0));
  sama([...bita], [...XLSX], "isi");
  sama(r.badan.ukuran, XLSX.length, "ukuran");
  sama(dipanggil.at(-1), `/spreadsheets/d/${ID}/export?format=xlsx`, "url tetap");
});

Deno.test("bukan admin dan tanpa sesi ditolak sebelum Google dipanggil", async () => {
  const awal = dipanggil.length;
  sama((await panggil({ sheet_id: ID }, "jwt-walas")).badan.kode, "bukan_admin");
  sama((await panggil({ sheet_id: ID }, null)).badan.kode, "tidak_masuk");
  sama((await panggil({ sheet_id: ID }, "jwt-palsu")).badan.kode, "tidak_masuk");
  sama(dipanggil.length, awal, "Google tidak dipanggil");
});

Deno.test("id di luar pola ditolak, termasuk upaya menyisipkan path atau host", async () => {
  const awal = dipanggil.length;
  for (const sheet_id of ["pendek", `${ID}/../../x`, "https://contoh.com/a", 123, null]) {
    sama((await panggil({ sheet_id })).badan.kode, "masukan_salah", String(sheet_id));
  }
  sama(dipanggil.length, awal, "Google tidak dipanggil");
});

Deno.test("galat Google dipetakan ke pesan yang bisa ditindaklanjuti", async () => {
  const privat = await panggil({ sheet_id: `${ID}P` });
  sama([privat.status, privat.badan.kode], [422, "privat"]);
  if (!/Siapa saja yang memiliki link/.test(privat.badan.error)) throw new Error("pesan privat menyebut cara membagikan");
  sama((await panggil({ sheet_id: `${ID}N` })).badan.kode, "tidak_ada");
  sama((await panggil({ sheet_id: `${ID}T` })).badan.kode, "bukan_excel");
  sama((await panggil({ sheet_id: `${ID}X` })).badan.kode, "gagal_ambil");
  sama((await panggil({ sheet_id: `${ID}E` })).badan.kode, "gagal_ambil");
});
