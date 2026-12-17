// Memastikan berkas fixture sintetis, seluruh kode modul nir (mesin, tampilan, layar admin, Edge
// Function, migration), dokumen nir, rencana modul, dan definisi agen di .claude/agents tidak
// memuat satu pun nama orang dari bundle asli (siswa, wali kelas, kepala sekolah). Dilewati bila
// bundle tidak ada. Pesan gagal hanya menyebut path dan jumlah, tidak pernah nama yang bocor.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DIR_BUNDLE, DIR_WEB } from "./bundle.js";
import { namaTanpaGelar } from "../../src/pages/nir/lib/teks.js";

const LAPORAN = path.join(DIR_BUNDLE, "3_data_siap_pakai", "laporan_karakter.json");
const DIR_FIXTURE = path.join(DIR_WEB, "src", "pages", "nir", "lib", "__fixtures__");
const DIR_REPO = path.resolve(DIR_WEB, "..");
// Seluruh berkas nir yang ikut di-commit. Bundle asli (web/nir-data-lokal/) tidak pernah dipindai,
// juga bila suatu saat berada di bawah salah satu folder ini (lihat diBundle).
const DIR_PINDAI = [
  path.join(DIR_WEB, "src", "pages", "nir"),
  path.join(DIR_WEB, "src", "pages", "admin", "screens", "nir"),
  path.join(DIR_WEB, "scripts", "nir"),
  path.join(DIR_REPO, "docs", "nir"),
  path.join(DIR_REPO, "supabase", "functions", "nir-superhuman"),
  path.join(DIR_REPO, ".claude", "agents"),
];
const BERKAS_PINDAI = [path.join(DIR_REPO, "docs", "nir-new-intelligence-report-plan.md")];
const DIR_MIGRATION = path.join(DIR_REPO, "supabase", "migrations");
const ada = fs.existsSync(LAPORAN);

/** Benar bila path berada di dalam (atau sama dengan) folder bundle asli. */
function diBundle(p) {
  const rel = path.relative(DIR_BUNDLE, p);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

/** Semua berkas teks (kode, data, gaya, dokumen) di bawah folder, rekursif, tanpa bundle asli. */
function semuaBerkas(dir) {
  if (!fs.existsSync(dir) || diBundle(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (diBundle(p) || e.name === "node_modules") return [];
    if (e.isDirectory()) return semuaBerkas(p);
    return /\.(m?[jt]sx?|json|csv|css|md|sql|html)$/.test(e.name) ? [p] : [];
  });
}

/** Huruf besar, apostrof disamakan, selain huruf dan angka jadi satu spasi. */
function normal(teks) {
  return ` ${String(teks ?? "").toUpperCase().replace(/[’‘`´]/g, "'").replace(/[^\p{L}\p{N}']+/gu, " ").trim()} `;
}

test("fixture, kode, dan dokumen nir tidak memuat nama dari bundle asli", { skip: !ada && "bundle web/nir-data-lokal/ tidak ada" }, () => {
  const laporan = JSON.parse(fs.readFileSync(LAPORAN, "utf8"));
  const nama = new Set();
  const tambah = (t) => {
    const n = normal(namaTanpaGelar(t ?? ""));
    // Hanya nama utuh minimal dua kata; satu kata terlalu umum untuk dianggap bocor.
    if (n.trim().split(" ").length >= 2) nama.add(n);
  };
  for (const s of laporan.siswa) {
    tambah(s.nama);
    tambah(s.nama_asli);
    tambah(s.wali_kelas);
    tambah(s.kepala_sekolah);
  }
  assert.ok(nama.size > 1000, "daftar nama bundle terbaca");
  // Paket sekolah lain (nir:seed-paket) di subfolder nir-data-lokal/ ikut dijaga.
  for (const e of fs.readdirSync(DIR_BUNDLE, { withFileTypes: true })) {
    const berkas = path.join(DIR_BUNDLE, e.name, "laporan_karakter.json");
    if (!e.isDirectory() || !fs.existsSync(berkas)) continue;
    const pk = JSON.parse(fs.readFileSync(berkas, "utf8"));
    tambah(pk.kepala_sekolah);
    for (const k of pk.kelas ?? []) tambah(k.wali_kelas);
    for (const s of pk.siswa ?? []) { tambah(s.nama); tambah(s.nama_asli); tambah(s.wali_kelas); tambah(s.kepala_sekolah); }
  }

  const bocor = [];
  const fixture = semuaBerkas(DIR_FIXTURE);
  assert.ok(fixture.length > 0);
  const migration = fs.existsSync(DIR_MIGRATION)
    ? fs.readdirSync(DIR_MIGRATION).filter((n) => /_nir_.*\.sql$/.test(n)).map((n) => path.join(DIR_MIGRATION, n))
    : [];
  for (const b of BERKAS_PINDAI) assert.ok(fs.existsSync(b), `berkas terpindai tidak ada: ${path.relative(DIR_REPO, b)}`);
  const pindai = [...new Set([...fixture, ...DIR_PINDAI.flatMap(semuaBerkas), ...BERKAS_PINDAI, ...migration])];
  for (const dir of DIR_PINDAI) assert.ok(semuaBerkas(dir).length > 0, `folder terpindai kosong: ${path.relative(DIR_REPO, dir)}`);
  assert.ok(!pindai.some(diBundle), "bundle asli tidak boleh ikut dipindai");
  for (const b of pindai) {
    const isi = normal(fs.readFileSync(b, "utf8"));
    let n = 0;
    for (const x of nama) if (isi.includes(x)) n++;
    if (n) bocor.push(`${path.relative(DIR_REPO, b)}: ${n} nama`);
  }
  assert.deepEqual(bocor, []);
});
