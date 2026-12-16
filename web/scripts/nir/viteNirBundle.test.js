import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { daftarBerkas, nirBundleDev, putuskan } from "./viteNirBundle.js";

const akar = fs.mkdtempSync(path.join(os.tmpdir(), "nir-bundle-"));
fs.mkdirSync(path.join(akar, "ekspor"), { recursive: true });
fs.writeFileSync(path.join(akar, "ekspor", "X.csv"), "Nama,Kelas\n");
fs.writeFileSync(path.join(akar, "data kelas.xlsx"), "");
fs.writeFileSync(path.join(akar, "catatan.txt"), "rahasia");
fs.writeFileSync(path.join(path.dirname(akar), `${path.basename(akar)}-luar.csv`), "luar");
test.after(() => {
  fs.rmSync(akar, { recursive: true, force: true });
  fs.rmSync(path.join(path.dirname(akar), `${path.basename(akar)}-luar.csv`), { force: true });
});

const minta = (url, lain = {}) => putuskan({ method: "GET", url, alamat: "127.0.0.1", ...lain }, akar);

test("plugin hanya untuk dev server", () => {
  const p = nirBundleDev();
  assert.equal(p.apply, "serve");
  assert.equal(typeof p.configureServer, "function");
});

test("berkas sah disajikan, daftar hanya ekstensi yang diizinkan", () => {
  const r = minta("/__nir-bundle/ekspor/X.csv");
  assert.equal(r.status, 200);
  assert.equal(r.berkas, path.join(akar, "ekspor", "X.csv"));
  assert.match(r.jenis, /^text\/csv/);
  assert.equal(minta("/__nir-bundle/data%20kelas.xlsx").status, 200);
  assert.deepEqual(minta("/__nir-bundle/daftar").json, { ada: true, berkas: ["data kelas.xlsx", "ekspor/X.csv"] });
  assert.deepEqual(daftarBerkas(path.join(akar, "tidak-ada")), []);
});

test("hanya loopback dan GET", () => {
  assert.equal(minta("/__nir-bundle/ekspor/X.csv", { alamat: "192.168.1.5" }).status, 403);
  assert.equal(minta("/__nir-bundle/ekspor/X.csv", { alamat: undefined }).status, 403);
  assert.equal(minta("/__nir-bundle/ekspor/X.csv", { alamat: "::1" }).status, 200);
  assert.equal(minta("/__nir-bundle/ekspor/X.csv", { method: "POST" }).status, 405);
});

test("penelusuran jalur dan berkas terlarang ditolak", () => {
  const nama = `${path.basename(akar)}-luar.csv`;
  for (const url of [
    `/__nir-bundle/../${nama}`,
    `/__nir-bundle/%2e%2e/${nama}`,
    `/__nir-bundle/%2e%2e%2f${nama}`,
    "/__nir-bundle/ekspor%5cX.csv",
    "/__nir-bundle/ekspor/X.csv%00.csv",
    "/__nir-bundle/%E0%A4%A",
  ]) {
    assert.equal(minta(url).status, 400, url);
  }
  assert.equal(minta("/__nir-bundle/catatan.txt").status, 404);
  assert.equal(minta("/__nir-bundle/tidak-ada.csv").status, 404);
  assert.equal(minta("/__nir-bundle/ekspor").status, 404);
  assert.equal(minta("/lain/X.csv").status, 404);
});

test("bundle tidak ada: daftar memberi ada false", () => {
  const r = putuskan({ method: "GET", url: "/__nir-bundle/daftar", alamat: "127.0.0.1" }, path.join(akar, "tidak-ada"));
  assert.deepEqual(r.json, { ada: false, berkas: [] });
});
