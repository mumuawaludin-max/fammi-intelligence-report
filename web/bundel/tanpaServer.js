// Bundel HTML berjalan tanpa server. Panggilan ke Supabase dari komponen yang ikut dibundel
// dijawab di sini, supaya berkas yang dibagikan tidak pernah mengirim permintaan ke database
// produksi. Wajib diimpor paling awal di main.jsx, sebelum klien Supabase dibuat, karena klien
// itu menyimpan rujukan fetch saat dibuat.
//
// Bundel yang memasang data contoh lewat pasangDataContoh() mendapat PostgREST tiruan kecil:
// cukup untuk select, eq, neq, in, gt, gte, lt, lte, is, order, offset/limit, dan
// single/maybeSingle, yaitu yang dipakai jalur baca modul Karakter. Tabel yang tidak dikenal
// dijawab kosong.

const asli = window.fetch.bind(window);
let tabelContoh = null;

/** Pasang data contoh: objek { nama tabel/view: array baris }. */
export function pasangDataContoh(tabel) {
  tabelContoh = tabel;
}

function bacaHeader(headers, nama) {
  if (!headers) return "";
  if (typeof headers.get === "function") return headers.get(nama) || "";
  const kunci = Object.keys(headers).find((k) => k.toLowerCase() === nama);
  return kunci ? String(headers[kunci]) : "";
}

function pecahDaftar(teks) {
  // "(a,\"b, c\",d)" -> ["a", "b, c", "d"]
  const isi = teks.replace(/^\(/, "").replace(/\)$/, "");
  const hasil = [];
  let kini = "";
  let dalamKutip = false;
  for (const c of isi) {
    if (c === '"') { dalamKutip = !dalamKutip; continue; }
    if (c === "," && !dalamKutip) { hasil.push(kini); kini = ""; continue; }
    kini += c;
  }
  if (isi.length) hasil.push(kini);
  return hasil;
}

function cocok(nilai, operator, arg) {
  const teks = nilai == null ? null : String(nilai);
  const angka = (v) => (typeof nilai === "number" ? Number(v) : v);
  switch (operator) {
    case "eq": return teks === arg;
    case "neq": return teks !== arg;
    case "in": return pecahDaftar(arg).includes(teks);
    case "gt": return nilai != null && nilai > angka(arg);
    case "gte": return nilai != null && nilai >= angka(arg);
    case "lt": return nilai != null && nilai < angka(arg);
    case "lte": return nilai != null && nilai <= angka(arg);
    case "is": return arg === "null" ? nilai == null : teks === arg;
    default: return true;
  }
}

const KHUSUS = new Set(["select", "order", "offset", "limit", "on_conflict", "columns"]);

function jawabContoh(url, headers) {
  const u = new URL(url);
  const nama = decodeURIComponent(u.pathname.split("/rest/v1/")[1] || "");
  let baris = tabelContoh[nama];
  if (!Array.isArray(baris)) baris = [];

  for (const [kolom, nilai] of u.searchParams) {
    if (KHUSUS.has(kolom)) continue;
    const titik = nilai.indexOf(".");
    const negasi = nilai.startsWith("not.");
    const sisa = negasi ? nilai.slice(4) : nilai;
    const t2 = negasi ? sisa.indexOf(".") : titik;
    const operator = sisa.slice(0, t2);
    const arg = sisa.slice(t2 + 1);
    baris = baris.filter((r) => cocok(r[kolom], operator, arg) !== negasi);
  }

  const urutan = u.searchParams.get("order");
  if (urutan) {
    const aturan = urutan.split(",").map((s) => {
      const [kolom, arah] = s.split(".");
      return { kolom, turun: arah === "desc" };
    });
    baris = [...baris].sort((a, b) => {
      for (const { kolom, turun } of aturan) {
        if (a[kolom] === b[kolom]) continue;
        const banding = a[kolom] > b[kolom] ? 1 : -1;
        return turun ? -banding : banding;
      }
      return 0;
    });
  }

  const total = baris.length;
  const offset = Number(u.searchParams.get("offset") || 0);
  const limit = u.searchParams.has("limit") ? Number(u.searchParams.get("limit")) : Infinity;
  baris = baris.slice(offset, offset + limit);

  const pilih = u.searchParams.get("select");
  if (pilih && pilih !== "*") {
    const kolom = pilih.split(",").map((s) => s.trim()).filter(Boolean);
    baris = baris.map((r) => Object.fromEntries(kolom.map((k) => [k, r[k] ?? null])));
  }

  const rentang = baris.length ? `${offset}-${offset + baris.length - 1}/${total}` : `*/${total}`;
  const kepala = { "content-type": "application/json", "content-range": rentang };
  if (bacaHeader(headers, "accept").includes("vnd.pgrst.object")) {
    if (baris.length !== 1) {
      return new Response(JSON.stringify({ code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" }), { status: 406, headers: kepala });
    }
    return new Response(JSON.stringify(baris[0]), { status: 200, headers: kepala });
  }
  return new Response(JSON.stringify(baris), { status: 200, headers: kepala });
}

window.fetch = function fetchBundel(input, init) {
  const url = typeof input === "string" ? input : input?.url || String(input);
  if (/supabase\.co\//.test(url)) {
    const metode = (init?.method || input?.method || "GET").toUpperCase();
    if (tabelContoh && url.includes("/rest/v1/") && !url.includes("/rpc/") && metode === "GET") {
      return Promise.resolve(jawabContoh(url, init?.headers || input?.headers));
    }
    const rpc = url.includes("/rpc/");
    return Promise.resolve(new Response(rpc ? "null" : "[]", {
      status: 200,
      headers: { "content-type": "application/json", "content-range": "*/0" },
    }));
  }
  return asli(input, init);
};
