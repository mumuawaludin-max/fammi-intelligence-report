// Uji penyusun SQL seed NIR dengan data sintetis (nama fiktif dari fixture). Isi SQL dijalankan
// sungguhan hanya saat rilis (runbook 7b); uji ini mengunci bentuk dan pengamannya.

import test from "node:test";
import assert from "node:assert/strict";
import { literal, siapkanSeed, susunSeed, teksBaca } from "./seed-sql.mjs";
import { bacaJson, sumberDariMasukan } from "../../src/pages/nir/lib/__uji__/bantu.js";
import { bacaMasterTindakLanjut } from "../../src/pages/nir/lib/sumber.js";

const template = bacaJson("template-telkom.json");
const hasil = bacaJson("telkom-sintetis.hasil.json");

function bahan(ubahMaster = (b) => b) {
  const master = bacaMasterTindakLanjut(bacaJson("telkom-sintetis.tindak-lanjut.json"), template);
  return siapkanSeed({
    template, sumber: sumberDariMasukan(hasil.masukan),
    master: { ...master, baris: ubahMaster(master.baris) }, sekolahNama: "Sekolah Contoh",
  });
}

test("seed sintetis: angka sama dengan fixture, semua siswa murid baru", () => {
  const b = bahan();
  assert.equal(b.tulis.siswa_periode.length, hasil.siswa.length);
  assert.equal(b.tulis.kelas.length, hasil.kelas.length);
  assert.equal(b.tulis.murid_baru.length, hasil.siswa.length);
  assert.equal(b.dataset.periode.label, "November 2026");
  assert.equal(b.master.length, 32);
  for (const s of b.tulis.siswa_periode) assert.ok(s.data.kelas_kunci);
});

test("seed: berkas berurutan, siswa terbagi tanpa hilang, jumlah tutup cocok", () => {
  const b = bahan();
  const berkas = susunSeed(b, { sekolahNama: "Sekolah Contoh", tanggal: "2026-12-17", batasBerkas: 20_000 });
  const nama = berkas.map((f) => f.nama);
  assert.equal(nama[0], "01-setup.sql");
  assert.equal(nama[1], "02-draf-mulai.sql");
  assert.equal(nama.at(-1), "04-tutup-draf.sql");
  const siswa = nama.filter((n) => n.startsWith("03-siswa-"));
  assert.ok(siswa.length > 1, "batas kecil memaksa lebih dari satu berkas siswa");
  assert.deepEqual(siswa, siswa.map((_, i) => `03-siswa-${i + 1}-dari-${siswa.length}.sql`));
  const terhitung = berkas.filter((f) => f.nama.startsWith("03-")).reduce((n, f) => n + Number(/select (\d+) as siswa_bagian_ini/.exec(f.isi)[1]), 0);
  assert.equal(terhitung, b.tulis.siswa_periode.length);
  const tutup = berkas.at(-1).isi;
  assert.match(tutup, new RegExp(`nir_tutup_draf\\(v_periode, v_muat, ${b.tulis.kelas.length}, ${b.tulis.siswa_periode.length}\\)`));
  assert.match(teksBaca(berkas, "telkombdg"), /04-tutup-draf\.sql/);
});

test("seed: lewat fungsi database, tanpa terbit, tanpa akun, tanpa kunci rahasia", () => {
  const berkas = susunSeed(bahan(), { sekolahNama: "Sekolah Contoh", tanggal: "2026-12-17" });
  const semua = berkas.map((f) => f.isi).join("\n");
  for (const f of berkas) assert.match(f.isi, /BERISI DATA SISWA: jangan di-commit/);
  for (const terlarang of [/service_role/i, /nir_terbitkan/, /nir_ikat_walas/, /auth\.users/, /encrypted_password/, /status\s*=\s*'terbit'\s*where/i, /\bpin\b/i]) {
    assert.doesNotMatch(semua, terlarang);
  }
  // Baris tindak lanjut ditulis berstatus menunggu (trigger) lalu disetujui lewat fungsi.
  assert.match(berkas[0].isi, /public\.nir_setujui_tindak_lanjut\(/);
  assert.doesNotMatch(berkas[0].isi, /'disetujui'\s*,/);
  assert.match(berkas[1].isi, /public\.nir_mulai_draf\(/);
  assert.match(berkas[1].isi, /Logo sekolah belum ada/);
  for (const f of berkas.slice(1)) assert.match(f.isi, /set_config\('request\.jwt\.claims'/);
  for (const f of berkas.slice(1)) assert.match(f.isi, /sudah punya periode terbit/);
});

test("seed menolak master yang tidak lengkap atau jumlah tahapnya salah", () => {
  assert.throws(() => bahan((b) => b.slice(1)), /Kunci tindak lanjut tanpa master/);
  assert.throws(() => bahan((b) => b.map((x, i) => (i === 0 ? { ...x, tahap: x.tahap.slice(1) } : x))), /jumlah tahapnya/);
});

test("seed menolak kode akun dan kode periode yang tidak sah", () => {
  const b = bahan();
  assert.throws(() => susunSeed(b, { sekolahNama: "Sekolah Contoh", kodeAkun: "Telkom BDG" }), /Kode akun/);
  assert.throws(() => susunSeed(b, { sekolahNama: "Sekolah Contoh", kode: "2026-11-01" }), /Kode periode/);
});

test("literal SQL memilih tanda dollar yang tidak ada di isi", () => {
  assert.equal(literal("a'b"), "$nir$a'b$nir$");
  assert.equal(literal("x $nir$ y"), "$nir_$x $nir$ y$nir_$");
});
