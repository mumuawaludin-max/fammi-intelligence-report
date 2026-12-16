// Uji node:test untuk adaptor, tiruan, dan pemetaan Superhuman modul nir.
// Tidak ada panggilan ke Superhuman atau Supabase sungguhan: klien diuji dengan supabase palsu yang
// menjawab dari rekaman sintetis __rekaman__/fungsi-nir-superhuman.json (keluaran Edge Function
// yang ditulis uji Deno), tiruan diuji dengan fixture CSV sintetis.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

import {
  POLA, PESAN_GALAT, pesanGalat, panggilSuperhuman, daftarFolder, ujiKoneksi, daftarDokumen,
  strukturDokumen, tarikBaris, tarikSemuaBaris, sidikFormulaDokumen,
} from "./klien.js";
import { keTeks, nilaiSederhana, sidikFormula, sidikTabelAcuan, normalisasiFormula } from "./sidik.js";
import { buatTiruanSuperhuman, ruangDariCsv, uraiCsv, uraiHarapan, barisAcuanTiruan } from "./tiruan.js";
import {
  kolomDipetakan, kolomTanpaId, kolomUntukTarik, kolomUntukTarikSetup, pilihTabelSiswa, permintaanSidik, nilaiBaris,
  keSumberDokumen, keSumber, keMasukanSetup, barisKeRekaman,
} from "./bentukSumber.js";

const DIR = dirname(fileURLToPath(import.meta.url));
const AKAR = join(DIR, "..", "..", "..", "..", "..", "..");
const FIX = join(DIR, "..", "__fixtures__");
const baca = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const json = (p) => JSON.parse(baca(p));

const vektor = json(join(DIR, "sidik.vektor.json"));
const rekaman = json(join(DIR, "__rekaman__", "fungsi-nir-superhuman.json"));
const kodeFungsi = baca(join(AKAR, "supabase", "functions", "nir-superhuman", "index.ts"));
const kodeCreateUser = baca(join(AKAR, "supabase", "functions", "create-user", "index.ts"));
const templateTelkom = json(join(FIX, "template-telkom.json"));
const templateVariasiA = json(join(FIX, "template-variasi-a.json"));

// ---------------------------------------------------------------- supabase palsu

function galatHttp(status, badan) {
  const e = new Error("non-2xx");
  e.name = "FunctionsHttpError";
  e.context = new Response(typeof badan === "string" ? badan : JSON.stringify(badan), { status });
  return e;
}

/** Supabase palsu: penjawab(body) -> { data } | { status, badan } | { lempar } | { galatNama }. */
function supabasePalsu(penjawab) {
  const panggilan = [];
  return {
    panggilan,
    functions: {
      async invoke(nama, { body }) {
        panggilan.push({ nama, body: structuredClone(body) });
        const j = await penjawab(body);
        if (j.lempar) throw new Error("rusak");
        if (j.galatNama) {
          const e = new Error("x");
          e.name = j.galatNama;
          return { data: null, error: e };
        }
        if (j.status) return { data: null, error: galatHttp(j.status, j.badan) };
        return { data: j.data, error: null };
      },
    },
  };
}

const dariRekaman = (body) => {
  if (body.aksi === "tarik-baris") return { data: body.token_halaman === "barisHal2" ? rekaman["tarik-baris-hal2"] : rekaman["tarik-baris"] };
  return { data: rekaman[body.aksi] };
};

// ---------------------------------------------------------------- sidik.js

test("sidik.js memenuhi vektor bersama", async () => {
  for (const v of vektor.keTeks) assert.deepEqual(keTeks(v.masukan), v.keluaran);
  for (const v of vektor.nilaiSederhana) assert.deepEqual(nilaiSederhana(v.masukan), v.keluaran);
  for (const v of vektor.formula) assert.equal(await sidikFormula(v.teks), v.sha256);
  for (const v of vektor.tabel_acuan) assert.deepEqual(await sidikTabelAcuan(v, v.baris), v.hasil);
  assert.equal(normalisasiFormula(" a (b)\n\t+ c "), "a(b)+c");
});

test("keTeks membuang email, tautan, dan metadata dari nilai kaya", () => {
  const t = keTeks({ "@type": "Person", name: "Wali Contoh", email: "wali@contoh.invalid", url: "https://x.invalid" });
  assert.equal(t, "Wali Contoh");
});

// ---------------------------------------------------------------- uji statis Edge Function

function blokCors(teks) {
  const awal = teks.indexOf("const PROD_ORIGINS");
  const fungsi = teks.indexOf("function buildCorsHeaders", awal);
  const akhir = teks.indexOf("\n}\n", fungsi);
  assert.ok(awal >= 0 && fungsi > awal && akhir > fungsi, "blok CORS ditemukan");
  return teks.slice(awal, akhir + 2);
}

test("Edge Function: blok CORS identik dengan create-user (K23)", () => {
  assert.equal(blokCors(kodeFungsi), blokCors(kodeCreateUser));
});

test("Edge Function: pola id sama dengan klien.js", () => {
  for (const [nama, pola] of Object.entries(POLA)) {
    assert.ok(kodeFungsi.includes(`${nama}: ${pola.toString()},`), `pola ${nama} sama`);
  }
});

test("Edge Function: tanpa service role, token hanya dari secret, host tetap, log terbatas", () => {
  assert.ok(!/Deno\.env\.get\(\s*["']SUPABASE_SERVICE_ROLE_KEY["']\s*\)/.test(kodeFungsi), "tidak membaca service role");
  assert.ok(kodeFungsi.includes('Deno.env.get("SUPERHUMAN_API_TOKEN")'));
  assert.match(kodeFungsi, /const API_DASAR = "https:\/\/[a-z.]+\/apis\/v1";/);
  assert.ok(kodeFungsi.includes('redirect: "manual"'), "pengalihan tidak diikuti");
  assert.ok(!/from\s+["'][^"']*_shared/.test(kodeFungsi), "tanpa impor _shared");
  const pemanggilanKonsol = kodeFungsi.match(/console\.[a-z]+\(/g) || [];
  assert.equal(pemanggilanKonsol.length, 1, "satu-satunya log ada di fungsi catat");
  assert.ok(/\.from\("profiles"\)\s*\.select\("peran"\)/.test(kodeFungsi), "peran dibaca dari profiles");
  assert.ok(!/user_metadata/.test(kodeFungsi.replace(/\/\/.*$/gm, "")), "peran tidak dari user_metadata");
  assert.ok(/method: "GET"/.test(kodeFungsi), "permintaan ke API memakai GET");
  assert.ok(!/method:\s*"(POST|PUT|PATCH|DELETE)"/.test(kodeFungsi), "tidak ada permintaan tulis ke Superhuman");
  assert.equal((kodeFungsi.match(/\bfetch\(/g) || []).length, 1, "satu-satunya fetch ada di minta()");
  for (const v of vektor.formula.filter((x) => x.sha256)) assert.ok(kodeFungsi.includes(v.sha256), "vektor sidik disalin di komentar");
  for (const v of vektor.tabel_acuan) assert.ok(kodeFungsi.includes(v.hasil.sha256), "vektor acuan disalin di komentar");
});

function semuaBerkas(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === "node_modules" ? [] : semuaBerkas(p);
    return /\.(js|jsx|ts|tsx|json)$/.test(n) ? [p] : [];
  });
}

test("Tidak ada token Superhuman di kode browser (K21)", () => {
  const web = join(AKAR, "web", "src");
  for (const p of semuaBerkas(web)) {
    const isi = baca(p);
    assert.ok(!/VITE_[A-Z_]*SUPERHUMAN|import\.meta\.env\.[A-Z_]*SUPERHUMAN/.test(isi), `variabel env Superhuman di ${relative(AKAR, p)}`);
    assert.ok(!/coda\.io\/apis|docs\.superhuman\.com\/apis/.test(isi) || p.includes("__rekaman__"), `browser memanggil API langsung di ${relative(AKAR, p)}`);
  }
});

// ---------------------------------------------------------------- klien.js

test("klien: aksi sukses meneruskan bentuk respons Edge Function", async () => {
  const sb = supabasePalsu(dariRekaman);
  assert.deepEqual(await daftarFolder(sb), { ok: true, folder: rekaman["daftar-folder"].folder });
  assert.deepEqual(await ujiKoneksi(sb), { ok: true, jumlah_folder: 1 });
  const d = await daftarDokumen(sb, "fl-rapor2026");
  assert.equal(d.dokumen.length, 2);
  const s = await strukturDokumen(sb, "dokContohX");
  assert.deepEqual(s.tabel.map((t) => t.id), ["grid-siswaContoh", "table-viewContoh", "grid-acuanSatu"]);
  assert.deepEqual(sb.panggilan.map((p) => p.body.aksi), ["daftar-folder", "daftar-folder", "daftar-dokumen", "struktur-dokumen"]);
  assert.ok(sb.panggilan.every((p) => p.nama === "nir-superhuman"));
  assert.deepEqual(sb.panggilan[2].body, { folder_id: "fl-rapor2026", aksi: "daftar-dokumen" });
});

test("klien: parameter tidak sah ditolak tanpa memanggil fungsi", async () => {
  const sb = supabasePalsu(() => assert.fail("tidak boleh dipanggil"));
  assert.equal((await daftarDokumen(sb, "../x")).kode, "masukan_salah");
  assert.equal((await strukturDokumen(sb, "https://contoh.invalid")).kode, "masukan_salah");
  assert.equal((await tarikBaris(sb, { dokumen_id: "dokContohX", tabel_id: "salah" })).kode, "masukan_salah");
  assert.equal((await tarikBaris(sb, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", batas: 501 })).kode, "masukan_salah");
  assert.equal((await tarikBaris(sb, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: ["c-aaaa", "c-aaaa"] })).kode, "masukan_salah");
  assert.equal((await tarikBaris(sb, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh" })).kode, "masukan_salah", "kolom_ids wajib (K24)");
  assert.equal((await tarikSemuaBaris(sb, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh" })).kode, "masukan_salah", "kolom_ids wajib (K24)");
  assert.equal((await sidikFormulaDokumen(sb, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: [] })).kode, "masukan_salah");
  assert.equal(sb.panggilan.length, 0);
});

test("klien: galat diubah jadi pesan bahasa Indonesia", async () => {
  const kasus = [
    [{ status: 403, badan: { ok: false, kode: "bukan_admin", pesan: "x" } }, "bukan_admin"],
    [{ status: 503, badan: { ok: false, kode: "belum_dikonfigurasi", pesan: "x" } }, "belum_dikonfigurasi"],
    [{ status: 429, badan: { ok: false, kode: "batas_laju", pesan: "x" } }, "batas_laju"],
    [{ status: 502, badan: { ok: false, kode: "tidak_berizin", pesan: "x" } }, "tidak_berizin"],
    [{ status: 401, badan: { code: 401, message: "Invalid JWT" } }, "tidak_masuk"],
    [{ status: 404, badan: { code: "NOT_FOUND", message: "Requested function was not found" } }, "fungsi_tidak_tersedia"],
    [{ status: 500, badan: "<html>" }, "fungsi_tidak_tersedia"],
    [{ status: 418, badan: { kode: "kode_asing" } }, "galat_tak_dikenal"],
    [{ galatNama: "FunctionsFetchError" }, "fungsi_tidak_tersedia"],
    [{ galatNama: "FunctionsRelayError" }, "fungsi_tidak_tersedia"],
    [{ lempar: true }, "galat_tak_dikenal"],
    [{ data: { ok: false, kode: "gagal_jaringan" } }, "gagal_jaringan"],
    [{ data: "bukan objek" }, "format_berubah"],
    [{ data: { folder: [] } }, "format_berubah"],
    [{ data: { ok: true, folder: "bukan larik" } }, "format_berubah"],
  ];
  for (const [jawaban, kode] of kasus) {
    const r = await daftarFolder(supabasePalsu(() => jawaban));
    assert.equal(r.ok, false);
    assert.equal(r.kode, kode, JSON.stringify(jawaban));
    assert.equal(r.pesan, PESAN_GALAT[kode]);
  }
  assert.equal(pesanGalat("apa_saja"), PESAN_GALAT.galat_tak_dikenal);
  for (const p of Object.values(PESAN_GALAT)) assert.ok(!/\u2014/.test(p), "tanpa em-dash");
});

test("klien: panggilSuperhuman tidak meneruskan pesan server, hanya pesan tetap", async () => {
  const r = await panggilSuperhuman(supabasePalsu(() => ({ status: 502, badan: { ok: false, kode: "format_berubah", pesan: "RAHASIA" } })), "daftar-folder");
  assert.equal(r.pesan, PESAN_GALAT.format_berubah);
});

test("klien: tarikSemuaBaris menelusuri halaman dan melapor kemajuan", async () => {
  const sb = supabasePalsu(dariRekaman);
  const kemajuan = [];
  const r = await tarikSemuaBaris(sb, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: ["c-namaContoh", "c-kelasContoh"] },
    { onKemajuan: (k) => kemajuan.push(k) });
  assert.equal(r.ok, true);
  assert.deepEqual(r.baris.map((b) => b.id), ["i-barisAlfa", "i-barisBeta", "i-barisGama"]);
  assert.deepEqual(kemajuan.map((k) => [k.baris, k.halaman]), [[2, 1], [3, 2]]);
  assert.equal(sb.panggilan[1].body.token_halaman, "barisHal2");
});

test("klien: tarikSemuaBaris berhenti di batas baris dan menolak token berulang", async () => {
  const satu = { kolom_ids: ["c-namaContoh"] };
  const r1 = await tarikSemuaBaris(supabasePalsu(dariRekaman), { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", ...satu }, { batasBaris: 2 });
  assert.equal(r1.kode, "terlalu_besar");
  let n = 0;
  const berulang = supabasePalsu(() => ({ data: { ok: true, baris: [{ id: `i-${++n}`, nilai: {} }], token_halaman_berikut: "sama" } }));
  assert.equal((await tarikSemuaBaris(berulang, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", ...satu })).kode, "format_berubah");
  const ganda = supabasePalsu(() => ({ data: { ok: true, baris: [{ id: "i-1", nilai: {} }, { id: "i-1", nilai: {} }], token_halaman_berikut: null } }));
  assert.equal((await tarikSemuaBaris(ganda, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", ...satu })).kode, "format_berubah");
});

test("klien: kolom lebih dari 80 dipecah lalu digabung per id baris", async () => {
  const kolom = Array.from({ length: 170 }, (_, i) => `c-kolom${String(i).padStart(3, "0")}`);
  const sb = supabasePalsu((body) => ({
    data: { ok: true, baris: ["i-a", "i-b"].map((id) => ({ id, nilai: Object.fromEntries(body.kolom_ids.map((k) => [k, k + id])) })), token_halaman_berikut: null },
  }));
  const r = await tarikSemuaBaris(sb, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: kolom });
  assert.equal(sb.panggilan.length, 3);
  assert.deepEqual(sb.panggilan.map((p) => p.body.kolom_ids.length), [80, 80, 10]);
  assert.equal(Object.keys(r.baris[1].nilai).length, 170);
  assert.equal(r.baris[1].nilai["c-kolom169"], "c-kolom169i-b");

  let ke = 0;
  const berubah = supabasePalsu((body) => ({
    data: { ok: true, baris: (ke++ === 0 ? ["i-a", "i-b"] : ["i-a"]).map((id) => ({ id, nilai: { [body.kolom_ids[0]]: 1 } })), token_halaman_berikut: null },
  }));
  assert.equal((await tarikSemuaBaris(berubah, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: kolom })).kode, "data_berubah");
});

test("klien: sidikFormulaDokumen meneruskan tabel acuan dan memecah kolom", async () => {
  const sb = supabasePalsu((body) => ({
    data: {
      ok: true, algoritma: "sha256", normalisasi: "hapus_semua_spasi",
      kolom: Object.fromEntries(body.kolom_ids.map((k) => [k, { sha256: null, ada_formula: false }])),
      tabel_acuan: body.tabel_acuan ? [{ tabel_id: body.tabel_acuan[0].tabel_id, nama: "", sha256: "x", jumlah_baris: 0, kolom_ids: [] }] : [],
    },
  }));
  const kolom = Array.from({ length: 90 }, (_, i) => `c-kolom${String(i).padStart(3, "0")}`);
  const r = await sidikFormulaDokumen(sb, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: kolom, tabel_acuan: [{ tabel_id: "grid-acuanSatu", nama: "Nilai", kolom_ids: ["c-kodeContoh"] }] });
  assert.equal(Object.keys(r.kolom).length, 90);
  assert.equal(r.tabel_acuan.length, 1);
  assert.ok(sb.panggilan[0].body.tabel_acuan && !sb.panggilan[1].body.tabel_acuan);
  const asli = await sidikFormulaDokumen(supabasePalsu(dariRekaman), { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: ["c-grandContoh"] });
  assert.deepEqual(asli.tabel_acuan, rekaman["sidik-formula"].tabel_acuan);
});

// ---------------------------------------------------------------- tiruan.js

const berkasTelkom = ["telkom-sintetis-X.csv", "telkom-sintetis-XI.csv"].map((nama) => ({ nama, teks: baca(join(FIX, nama)) }));

function bangunTiruanTelkom(opsi) {
  return buatTiruanSuperhuman(ruangDariCsv({ template: templateTelkom, berkas: berkasTelkom }), opsi);
}

test("uraiCsv: BOM, kutip, koma di dalam kutip, CRLF", () => {
  const r = uraiCsv('\uFEFFa,b,c\r\n"x, y","1,0",""\r\n"kutip ""dalam""",2,\n\n');
  assert.deepEqual(r.judul, ["a", "b", "c"]);
  assert.deepEqual(r.baris, [["x, y", "1,0", ""], ['kutip "dalam"', "2", ""]]);
});

test("tiruan: folder, dokumen, dan struktur dari fixture CSV dengan id template", async () => {
  const sb = bangunTiruanTelkom();
  const f = await daftarFolder(sb);
  assert.equal(f.folder.length, 1);
  const d = await daftarDokumen(sb, f.folder[0].id);
  assert.deepEqual(d.dokumen.map((x) => x.judul), ["telkom-sintetis-X (X)", "telkom-sintetis-XI (XI)"]);
  const s = await strukturDokumen(sb, d.dokumen[0].id);
  const siswa = s.tabel.find((t) => t.id === templateTelkom.sumber.tabel_siswa.id);
  assert.ok(siswa, "tabel siswa memakai id template");
  assert.equal(siswa.jumlah_baris, uraiCsv(berkasTelkom[0].teks).baris.length);
  for (const id of kolomUntukTarik(templateTelkom)) assert.ok(siswa.kolom.some((k) => k.id === id), `kolom ${id} ada`);
  assert.ok(s.tabel.some((t) => t.jenis === "view" && t.induk_id === siswa.id));
  assert.ok(s.tabel.some((t) => t.id === templateTelkom.sumber.tabel_setup.karakter.id));
  for (const t of s.tabel) {
    assert.match(t.id, POLA.ID_TABEL);
    for (const k of t.kolom) assert.match(k.id, POLA.ID_KOLOM);
  }
});

test("tiruan: bentuk respons sama dengan rekaman Edge Function", async () => {
  const sb = bangunTiruanTelkom();
  const kunci = (o) => Object.keys(o).sort();
  const f = await panggilSuperhuman(sb, "daftar-folder");
  assert.deepEqual(kunci(f), kunci(rekaman["daftar-folder"]));
  assert.deepEqual(kunci(f.folder[0]), kunci(rekaman["daftar-folder"].folder[0]));
  const d = await panggilSuperhuman(sb, "daftar-dokumen", { folder_id: f.folder[0].id });
  assert.deepEqual(kunci(d.dokumen[0]), kunci(rekaman["daftar-dokumen"].dokumen[0]));
  const s = await panggilSuperhuman(sb, "struktur-dokumen", { dokumen_id: d.dokumen[0].id });
  assert.deepEqual(kunci(s), kunci(rekaman["struktur-dokumen"]));
  assert.deepEqual(kunci(s.tabel[0]), kunci(rekaman["struktur-dokumen"].tabel[0]));
  assert.deepEqual(kunci(s.tabel[0].kolom[0]), kunci(rekaman["struktur-dokumen"].tabel[0].kolom[0]));
  assert.equal((await panggilSuperhuman(sb, "tarik-baris", { dokumen_id: d.dokumen[0].id, tabel_id: s.tabel[0].id })).kode, "masukan_salah", "kolom_ids wajib seperti Edge Function");
  const b = await panggilSuperhuman(sb, "tarik-baris", { dokumen_id: d.dokumen[0].id, tabel_id: s.tabel[0].id, kolom_ids: [s.tabel[0].kolom[0].id], batas: 1 });
  assert.deepEqual(kunci(b), kunci(rekaman["tarik-baris"]));
  assert.deepEqual(kunci(b.baris[0]), kunci(rekaman["tarik-baris"].baris[0]));
  const sf = await panggilSuperhuman(sb, "sidik-formula", { dokumen_id: d.dokumen[0].id, tabel_id: s.tabel[0].id, kolom_ids: [s.tabel[0].kolom[0].id] });
  assert.deepEqual(kunci(sf), kunci(rekaman["sidik-formula"]));
});

test("tiruan: tarikSemuaBaris berhalaman mengembalikan semua baris, persen jadi pecahan, teks berkoma tetap", async () => {
  const sb = bangunTiruanTelkom({ ukuranHalaman: 7 });
  const kolom_ids = kolomUntukTarik(templateTelkom);
  const csv = uraiCsv(berkasTelkom[0].teks);
  const r = await tarikSemuaBaris(sb, { dokumen_id: "tiruanDok1", tabel_id: templateTelkom.sumber.tabel_siswa.id, kolom_ids });
  assert.equal(r.ok, true);
  assert.equal(r.baris.length, csv.baris.length);
  const iGrand = csv.judul.indexOf("GRAND PERSEN");
  const iInd = csv.judul.indexOf("PERSENK1P1");
  const idGrand = templateTelkom.sumber.kolom.nilai_akhir.id;
  const idInd = templateTelkom.sumber.kolom.indikator.K1P1.id;
  const sepertiApi = (sel) => (/^-?\d+(\.\d+)?%$/.test(sel.trim()) ? Number((Number(sel.trim().slice(0, -1)) / 100).toFixed(12)) : sel);
  let pecahan = 0;
  let berkoma = 0;
  csv.baris.forEach((baris, j) => {
    assert.equal(r.baris[j].nilai[idGrand], sepertiApi(baris[iGrand]));
    assert.equal(r.baris[j].nilai[idInd], sepertiApi(baris[iInd]));
    if (typeof r.baris[j].nilai[idGrand] === "number") pecahan++;
    if (/^\d+,\d+$/.test(String(r.baris[j].nilai[idInd]))) berkoma++;
  });
  assert.ok(pecahan > 0 && berkoma > 0, "fixture memuat kedua bentuk nilai");
});

test("tiruan: validasi dan galat sama dengan Edge Function", async () => {
  const sb = bangunTiruanTelkom();
  assert.equal((await panggilSuperhuman(sb, "hapus")).kode, "masukan_salah");
  assert.equal((await panggilSuperhuman(sb, "struktur-dokumen", { dokumen_id: "x" })).kode, "masukan_salah");
  assert.equal((await strukturDokumen(sb, "dokTidakAda")).kode, "tidak_ditemukan");
  assert.equal((await tarikBaris(sb, { dokumen_id: "tiruanDok1", tabel_id: "grid-tidakAda", kolom_ids: ["c-tidakAda01"] })).kode, "tidak_ditemukan");
  assert.equal((await sidikFormulaDokumen(sb, { dokumen_id: "tiruanDok1", tabel_id: templateTelkom.sumber.tabel_siswa.id, kolom_ids: ["c-tidakAda01"] })).kode, "tidak_ditemukan");
  const galat = bangunTiruanTelkom({ galat: { "daftar-folder": "belum_dikonfigurasi" } });
  const g = await ujiKoneksi(galat);
  assert.deepEqual([g.ok, g.kode], [false, "belum_dikonfigurasi"]);
  const salahNama = await bangunTiruanTelkom().functions.invoke("fungsi-lain", { body: {} });
  assert.equal(salahNama.error.context.status, 404);
});

test("tiruan: sidik formula rekaan tidak cocok dengan template Telkom (seperti koneksi API pertama)", async () => {
  const sb = bangunTiruanTelkom();
  const minta = permintaanSidik(templateTelkom, templateTelkom.sumber.tabel_siswa.id);
  const r = await sidikFormulaDokumen(sb, { dokumen_id: "tiruanDok1", ...minta });
  assert.equal(r.ok, true);
  assert.equal(Object.keys(r.kolom).length, minta.kolom_ids.length);
  const idGrand = templateTelkom.sumber.kolom.nilai_akhir.id;
  assert.equal(r.kolom[idGrand].ada_formula, true);
  assert.notEqual(r.kolom[idGrand].sha256, templateTelkom.sidik_formula.kolom.nilai_akhir.sha256);
  // Tabel acuan berisi baris sintetis sejumlah jumlah_baris template, jadi sidiknya bukan sidik larik kosong.
  assert.deepEqual(r.tabel_acuan.map((a) => [a.tabel_id, a.jumlah_baris]), templateTelkom.sidik_formula.tabel_acuan.map((a) => [a.tabel_id, a.jumlah_baris]));
  const sidikKosong = (await sidikTabelAcuan({ tabel_id: "grid-x", nama: "", kolom_ids: [] }, [])).sha256;
  for (const a of r.tabel_acuan) {
    assert.match(a.sha256, /^[0-9a-f]{64}$/);
    assert.notEqual(a.sha256, sidikKosong, `${a.nama} bukan sidik dari "[]"`);
  }
  const ulang = await sidikFormulaDokumen(bangunTiruanTelkom(), { dokumen_id: "tiruanDok2", ...minta });
  assert.deepEqual(ulang.tabel_acuan, r.tabel_acuan, "isi tabel acuan sama di setiap dokumen dan setiap ruang");
});

test("tiruan: tabel acuan Telkom berisi baris sintetis berbentuk tabel konstanta", async () => {
  const sb = bangunTiruanTelkom();
  const [nilai, kode] = templateTelkom.sidik_formula.tabel_acuan;
  const st = await strukturDokumen(sb, "tiruanDok1");
  const tNilai = st.tabel.find((t) => t.id === nilai.tabel_id);
  const tKode = st.tabel.find((t) => t.id === kode.tabel_id);
  assert.deepEqual(tNilai.kolom.map((k) => k.nama), ["Belum Muncul", "Kadang Muncul", "Sering Muncul", "Konsisten"]);
  assert.deepEqual(tKode.kolom.map((k) => k.nama), ["Kode", "Nilai"]);
  assert.deepEqual([tNilai.jumlah_baris, tKode.jumlah_baris], [nilai.jumlah_baris, kode.jumlah_baris]);

  // Rumus Telkom membaca baris kedua Nilai Karakter (Nth(2)): baris itu berisi angka skala.
  const bn = await tarikSemuaBaris(sb, { dokumen_id: "tiruanDok1", tabel_id: nilai.tabel_id, kolom_ids: nilai.kolom_ids });
  assert.deepEqual(nilai.kolom_ids.map((id) => bn.baris[1].nilai[id]), [0.25, 0.5, 0.75, 1]);
  const bk = await tarikSemuaBaris(sb, { dokumen_id: "tiruanDok1", tabel_id: kode.tabel_id, kolom_ids: kode.kolom_ids });
  assert.deepEqual(bk.baris.map((b) => kode.kolom_ids.map((id) => b.nilai[id])), [["NA", 0], ["BM", 1], ["KDM", 2], ["SM", 3], ["KM", 4]]);

  // Sidik tiruan sama dengan sidik yang dihitung langsung dari baris yang ditarik (algoritma C4).
  const s = await sidikFormulaDokumen(sb, { dokumen_id: "tiruanDok1", ...permintaanSidik(templateTelkom, templateTelkom.sumber.tabel_siswa.id) });
  assert.equal(s.tabel_acuan[0].sha256, (await sidikTabelAcuan(nilai, bn.baris.map((b) => b.nilai))).sha256);
  assert.equal(s.tabel_acuan[1].sha256, (await sidikTabelAcuan(kode, bk.baris.map((b) => b.nilai))).sha256);
});

test("tiruan: uraiHarapan dan barisAcuanTiruan untuk catatan yang tidak terbaca", () => {
  assert.deepEqual(uraiHarapan("NA 0 · BM 1,5"), [{ label: "NA", angka: 0 }, { label: "BM", angka: 1.5 }]);
  assert.equal(uraiHarapan("Belum Muncul seperempat"), null);
  assert.equal(uraiHarapan(undefined), null);
  assert.deepEqual(barisAcuanTiruan({ kolom_ids: ["c-aaaa", "c-bbbb", "c-cccc"], jumlah_baris: 2 }).baris,
    [["rekaan 1.1", "rekaan 1.2", "rekaan 1.3"], ["rekaan 2.1", "rekaan 2.2", "rekaan 2.3"]]);
  assert.equal(barisAcuanTiruan({ kolom_ids: ["c-aaaa"] }).baris.length, 1, "tanpa jumlah_baris tetap satu baris");
  assert.deepEqual(barisAcuanTiruan({ kolom_ids: ["c-aaaa", "c-bbbb", "c-cccc"], jumlah_baris: 1, harapan: "A 1 · B 2 · C 3" }).baris, [[1, 2, 3]]);
});

test("tiruan: tabel Setup dibangun dari instrumen template", async () => {
  const sb = bangunTiruanTelkom();
  const st = templateTelkom.sumber.tabel_setup;
  assert.deepEqual(kolomUntukTarikSetup(templateTelkom, "rubrik"), Object.values(st.rubrik.kolom));
  const k = await tarikSemuaBaris(sb, { dokumen_id: "tiruanDok1", tabel_id: st.karakter.id, kolom_ids: kolomUntukTarikSetup(templateTelkom, "karakter") });
  const r = await tarikSemuaBaris(sb, { dokumen_id: "tiruanDok1", tabel_id: st.rubrik.id, kolom_ids: kolomUntukTarikSetup(templateTelkom, "rubrik") });
  const setup = keMasukanSetup({ karakter: k.baris, rubrik: r.baris });
  assert.deepEqual(setup.karakter.map((x) => x[st.karakter.kolom.kode]), templateTelkom.instrumen.karakter.map((x) => x.kode));
  assert.equal(setup.karakter[2][st.karakter.kolom.nama], "Resilience", "nama_sumber yang dibaca dari Setup");
  const jumlahIndikator = templateTelkom.instrumen.karakter.reduce((n, x) => n + x.indikator.length, 0);
  assert.equal(setup.rubrik.length, jumlahIndikator);
  assert.equal(setup.rubrik[0][st.rubrik.kolom.kode_karakter], "K1");
});

// ---------------------------------------------------------------- bentukSumber.js (pemetaan)

test("pemetaan: peran kolom dari template", () => {
  const d = kolomDipetakan(templateTelkom);
  assert.deepEqual(d.slice(0, 4).map((p) => p.peran), ["nama", "kelas", "nilai_akhir", "karakter.K1"]);
  assert.equal(d.find((p) => p.peran === "kelas").teks_kaya, true);
  const jumlahIndikator = Object.keys(templateTelkom.sumber.kolom.indikator).length;
  const jumlahKarakter = Object.keys(templateTelkom.sumber.kolom.karakter).length;
  assert.equal(kolomUntukTarik(templateTelkom).length, 3 + jumlahKarakter + jumlahIndikator);
  assert.deepEqual(kolomTanpaId(templateTelkom), []);
  assert.ok(kolomTanpaId(templateVariasiA).includes("nama"), "template CSV saja belum siap jalur API");
  assert.deepEqual(kolomUntukTarik(templateVariasiA), []);
});

test("pemetaan: pilihTabelSiswa memakai id, lalu view setara, lalu nama tunggal", () => {
  const tpl = { sumber: { tabel_siswa: { id: "grid-tidakAda", nama: "Approval Individu", view_setara: [{ id: "table-viewContoh" }] } } };
  const s = rekaman["struktur-dokumen"];
  assert.deepEqual(pilihTabelSiswa(s, tpl).dasar, "view_setara");
  assert.deepEqual(pilihTabelSiswa(s, { sumber: { tabel_siswa: { id: "grid-siswaContoh" } } }).dasar, "id");
  const lewatNama = pilihTabelSiswa(s, { sumber: { tabel_siswa: { id: "grid-lain01", nama: "Approval Individu" } } });
  assert.deepEqual([lewatNama.dasar, lewatNama.tabel.id], ["nama", "grid-siswaContoh"]);
  assert.equal(pilihTabelSiswa(s, { sumber: { tabel_siswa: null } }), null);
});

test("pemetaan: permintaanSidik dari template Telkom", () => {
  const p = permintaanSidik(templateTelkom, "grid-eelVGU_scS");
  assert.equal(p.kolom_ids.length, Object.keys(templateTelkom.sidik_formula.kolom).length);
  assert.ok(p.kolom_ids.every((id) => POLA.ID_KOLOM.test(id)));
  assert.deepEqual(p.tabel_acuan.map((a) => Object.keys(a).sort()), [["kolom_ids", "nama", "tabel_id"], ["kolom_ids", "nama", "tabel_id"]]);
  const tanpaSidik = permintaanSidik({ sumber: { kolom: { nama: { id: "c-namaContoh" }, nilai_akhir: { id: "c-grandContoh" } } }, sidik_formula: { kolom: {} } }, "grid-x1234");
  assert.deepEqual(tanpaSidik.kolom_ids, ["c-grandContoh"]);
});

test("pemetaan: nilaiBaris hanya trim dan membuka larik satu elemen", () => {
  assert.equal(nilaiBaris("  Kelas X-1 "), "Kelas X-1");
  assert.equal(nilaiBaris(["Kelas X-1"]), "Kelas X-1");
  assert.equal(nilaiBaris([]), null);
  assert.equal(nilaiBaris([" ", null]), null);
  assert.deepEqual(nilaiBaris(["a", "b"]), ["a", "b"]);
  assert.equal(nilaiBaris("1,0"), "1,0", "koma desimal urusan format_nilai di mesin");
  assert.equal(nilaiBaris("78.5714%"), "78.5714%");
  assert.equal(nilaiBaris(0.75), 0.75);
  assert.equal(nilaiBaris(undefined), null);
});

const templateRekaman = {
  sumber: {
    tabel_siswa: { id: "grid-siswaContoh", nama: "Approval Individu", view_setara: [] },
    kolom: {
      nama: { id: "c-namaContoh", judul: "Nama" },
      kelas: { id: "c-kelasContoh", judul: "Kelas", teks_kaya: true },
      jenjang: null,
      nilai_akhir: { id: "c-grandContoh", judul: "GRAND PERSEN" },
      karakter: { K1: { id: "c-totalK1Cnt", judul: "TOTAL K1 PERSEN" } },
      indikator: { K1P1: { id: "c-persenK1P1", judul: "PERSENK1P1" }, K1P2: { id: "c-persenK1P2", judul: "PERSENK1P2" } },
    },
  },
};

test("pemetaan: keSumberDokumen dari rekaman Edge Function", async () => {
  const sb = supabasePalsu(dariRekaman);
  const struktur = await strukturDokumen(sb, "dokContohX");
  const tarik = await tarikSemuaBaris(sb, { dokumen_id: "dokContohX", tabel_id: "grid-siswaContoh", kolom_ids: kolomUntukTarik(templateRekaman) });
  const sd = keSumberDokumen({
    dokumen: struktur.dokumen, struktur, baris: tarik.baris, sidik: rekaman["sidik-formula"], template: templateRekaman,
    ditarik_pada: "2026-12-16T00:00:00.000Z",
  });
  assert.deepEqual(Object.keys(sd).sort(), ["baris", "ditarik_pada", "kolom", "kunci_kolom", "petunjuk_jenjang", "sidik"]);
  assert.equal(sd.petunjuk_jenjang, "Penilaian Karakter Contoh (X)");
  assert.equal(sd.kunci_kolom, "id");
  assert.equal(sd.kolom.length, 7, "semua kolom tabel siswa, untuk pemeriksaan kolom_tidak_ada");
  assert.deepEqual(sd.kolom[0], { id: "c-namaContoh", judul: "Nama" });
  assert.equal(sd.baris.length, 3);
  assert.deepEqual(Object.keys(sd.baris[0]), kolomUntukTarik(templateRekaman), "hanya kolom yang dipetakan");
  assert.deepEqual(sd.baris[2], {
    "c-namaContoh": "CONTOH SISWA GAMA", "c-kelasContoh": "Kelas X-1", "c-grandContoh": null,
    "c-totalK1Cnt": null, "c-persenK1P1": ["0,5", "true"], "c-persenK1P2": 0,
  });
  assert.equal(sd.baris[1]["c-kelasContoh"], "Kelas X - 2", "teks kaya sudah rata");
  assert.equal(sd.sidik.kolom["c-grandContoh"], vektor.formula[0].sha256);
  assert.equal(sd.sidik.kolom["c-namaContoh"], null);
  assert.deepEqual(sd.sidik.tabel_acuan, rekaman["sidik-formula"].tabel_acuan);
  const tanpaBaris = keSumberDokumen({ dokumen: struktur.dokumen, struktur, template: templateRekaman, ditarik_pada: "x" });
  assert.deepEqual([tanpaBaris.baris, tanpaBaris.sidik], [[], null]);
  const sumber = keSumber({ dokumen: [sd], kelengkapan: { periode: {}, kelas: [] } });
  assert.equal(sumber.jalur, "superhuman");
});

test("pemetaan: alur tiruan Telkom ujung ke ujung menghasilkan sumber dua jenjang", async () => {
  const sb = bangunTiruanTelkom({ ukuranHalaman: 50 });
  const folder = (await daftarFolder(sb)).folder[0];
  const dok = (await daftarDokumen(sb, folder.id)).dokumen;
  const kelengkapan = json(join(FIX, "telkom-sintetis.kelengkapan.json"));
  const semua = [];
  for (const d of dok) {
    const struktur = await strukturDokumen(sb, d.id);
    const pilih = pilihTabelSiswa(struktur, templateTelkom);
    assert.equal(pilih.dasar, "id");
    const minta = permintaanSidik(templateTelkom, pilih.tabel.id);
    const sidik = await sidikFormulaDokumen(sb, { dokumen_id: d.id, ...minta });
    const tarik = await tarikSemuaBaris(sb, { dokumen_id: d.id, tabel_id: pilih.tabel.id, kolom_ids: kolomUntukTarik(templateTelkom) });
    semua.push(keSumberDokumen({ dokumen: struktur.dokumen, struktur, baris: tarik.baris, sidik, template: templateTelkom }));
  }
  const sumber = keSumber({ dokumen: semua, kelengkapan });
  assert.deepEqual(sumber.dokumen.map((x) => x.petunjuk_jenjang), ["telkom-sintetis-X (X)", "telkom-sintetis-XI (XI)"]);
  const jumlahCsv = berkasTelkom.reduce((n, b) => n + uraiCsv(b.teks).baris.length, 0);
  assert.equal(sumber.dokumen.reduce((n, x) => n + x.baris.length, 0), jumlahCsv);
  const idNama = templateTelkom.sumber.kolom.nama.id;
  assert.ok(sumber.dokumen.every((x) => x.baris.every((b) => typeof b[idNama] === "string" && b[idNama] === b[idNama].trim())));
  for (const p of templateTelkom.instrumen.karakter.flatMap((k) => k.indikator)) {
    const id = templateTelkom.sumber.kolom.indikator[p.kode].id;
    assert.ok(id in sumber.dokumen[0].baris[0], `indikator ${p.kode} ikut`);
  }
});

test("barisKeRekaman tanpa daftar kolom memakai semua kunci", () => {
  assert.deepEqual(barisKeRekaman([{ id: "i-1", nilai: { "c-a": " x ", "c-b": [] } }]), [{ "c-a": "x", "c-b": null }]);
});

// ---------------------------------------------------------------- integrasi dengan mesin (nir-mesin)

async function muatMesin() {
  try {
    const [dataset, csv] = await Promise.all([import("../dataset.js"), import("../csv.js")]);
    if (typeof dataset.bangunDataset !== "function" || typeof csv.bacaCsv !== "function") return null;
    return { bangunDataset: dataset.bangunDataset, bacaCsv: csv.bacaCsv };
  } catch {
    return null;
  }
}

test("integrasi: jalur API lewat tiruan menghasilkan dataset yang sama dengan jalur CSV (kecuali presisi nilai mentah, A6)", async (t) => {
  const mesin = await muatMesin();
  if (!mesin) {
    t.skip("modul mesin belum tersedia");
    return;
  }
  const kelengkapan = json(join(FIX, "telkom-sintetis.kelengkapan.json"));
  const opsi = { sekolah_nama: "Sekolah Contoh" };
  const sumberCsv = {
    jalur: "csv",
    kelengkapan,
    dokumen: berkasTelkom.map((b) => {
      const c = mesin.bacaCsv(b.teks);
      return { petunjuk_jenjang: b.nama, kunci_kolom: "judul", kolom: c.judul.map((judul) => ({ judul })), baris: c.baris, sidik: null, ditarik_pada: "2026-12-16T00:00:00.000Z" };
    }),
  };
  const dsCsv = await mesin.bangunDataset(sumberCsv, templateTelkom, opsi);

  const sb = bangunTiruanTelkom({ ukuranHalaman: 5 });
  const dokumen = [];
  for (const d of (await daftarDokumen(sb, "fl-tiruan001")).dokumen) {
    const struktur = await strukturDokumen(sb, d.id);
    const tabel = pilihTabelSiswa(struktur, templateTelkom).tabel;
    const sidik = await sidikFormulaDokumen(sb, { dokumen_id: d.id, ...permintaanSidik(templateTelkom, tabel.id) });
    const tarik = await tarikSemuaBaris(sb, { dokumen_id: d.id, tabel_id: tabel.id, kolom_ids: kolomUntukTarik(templateTelkom) });
    dokumen.push(keSumberDokumen({ dokumen: struktur.dokumen, struktur, baris: tarik.baris, sidik, template: templateTelkom, ditarik_pada: "2026-12-16T00:00:00.000Z" }));
  }
  const dsApi = await mesin.bangunDataset(keSumber({ dokumen, kelengkapan }), templateTelkom, opsi);

  assert.deepEqual(dsApi.validasi.galat, dsCsv.validasi.galat);
  assert.ok(dsApi.validasi.peringatan.some((p) => p.kode === "sidik_berubah"), "formula tiruan berbeda dari template");
  const tanpaNilaiMentah = (o) => JSON.stringify(o, (k, v) => (k === "nilai" || k === "nilai_akhir" ? undefined : v));
  assert.equal(dsApi.siswa.length, dsCsv.siswa.length);
  assert.equal(tanpaNilaiMentah(dsApi.siswa), tanpaNilaiMentah(dsCsv.siswa));
  assert.equal(tanpaNilaiMentah(dsApi.kelas), tanpaNilaiMentah(dsCsv.kelas));
});
