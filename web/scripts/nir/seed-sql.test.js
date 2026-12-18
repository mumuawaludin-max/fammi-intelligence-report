// Uji penyusun SQL seed NIR dengan data sintetis (nama fiktif dari fixture). Isi SQL dijalankan
// sungguhan hanya saat rilis (runbook 7b); uji ini mengunci bentuk dan pengamannya.

import test from "node:test";
import assert from "node:assert/strict";
import { hapusGelar, literal, siapkanSeed, susunSeed, teksBaca } from "./seed-sql.mjs";
import { bacaJson, sumberDariMasukan } from "../../src/pages/nir/lib/__uji__/bantu.js";
import { bacaMasterTindakLanjut } from "../../src/pages/nir/lib/sumber.js";

const template = bacaJson("template-telkom.json");
const hasil = bacaJson("telkom-sintetis.hasil.json");

function bahan(ubahMaster = (b) => b, opsi = {}) {
  const master = bacaMasterTindakLanjut(bacaJson("telkom-sintetis.tindak-lanjut.json"), template);
  return siapkanSeed({
    template, sumber: sumberDariMasukan(hasil.masukan),
    master: { ...master, baris: ubahMaster(master.baris) }, sekolahNama: "Sekolah Contoh", ...opsi,
  });
}

test("seed sintetis: angka sama dengan fixture, semua siswa murid baru", () => {
  const b = bahan();
  assert.equal(b.tulis.siswa_periode.length, hasil.siswa.length);
  assert.equal(b.tulis.kelas.length, hasil.kelas.length);
  assert.equal(b.tulis.murid_baru.length, hasil.siswa.length);
  assert.equal(b.dataset.periode.label, "November 2026");
  assert.equal(b.master.length, 64);
  for (const s of b.tulis.siswa_periode) assert.ok(s.data.kelas_kunci);
});

test("seed: berkas berurutan, siswa terbagi tanpa hilang, jumlah tutup cocok", () => {
  const b = bahan();
  const berkas = susunSeed(b, { sekolahNama: "Sekolah Contoh", tanggal: "2026-12-17", batasBerkas: 20_000 });
  const nama = berkas.map((f) => f.nama);
  assert.equal(nama[0], "01-setup.sql");
  assert.equal(nama[1], "02-draf-mulai.sql");
  assert.equal(nama.at(-2), "04-tutup-draf.sql");
  assert.equal(nama.at(-1), "05-perbarui-nama-draf.sql");
  const siswa = nama.filter((n) => n.startsWith("03-siswa-"));
  assert.ok(siswa.length > 1, "batas kecil memaksa lebih dari satu berkas siswa");
  assert.deepEqual(siswa, siswa.map((_, i) => `03-siswa-${i + 1}-dari-${siswa.length}.sql`));
  const terhitung = berkas.filter((f) => f.nama.startsWith("03-")).reduce((n, f) => n + Number(/select (\d+) as siswa_bagian_ini/.exec(f.isi)[1]), 0);
  assert.equal(terhitung, b.tulis.siswa_periode.length);
  const tutup = berkas.at(-2).isi;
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
  for (const f of berkas.slice(1, -1)) assert.match(f.isi, /set_config\('request\.jwt\.claims'/);
  for (const f of berkas.slice(1, -1)) assert.match(f.isi, /sudah punya periode terbit/);
  // Berkas 05 hanya menyunting draf: menolak periode terbit dan tidak menyentuh murid atau token.
  const perbarui = berkas.at(-1).isi;
  assert.match(perbarui, /v_status <> 'draf'/);
  assert.doesNotMatch(perbarui, /nir_murid\b|token|nir_terbitkan/);
});

test("seed ulang memakai murid lama lewat kunci_nama, tidak menggandakan murid dan tautan", () => {
  const b = bahan();
  const berkas = susunSeed(b, { sekolahNama: "Sekolah Contoh", tanggal: "2026-12-17" });
  // 02 hanya menulis murid yang belum tercatat di sekolah ini.
  assert.match(berkas[1].isi, /where not exists \(select 1 from public\.nir_murid m where m\.school_id = v_school and m\.kunci_nama = e\.m ->> 'kunci_nama'\)/);
  // 03 menukar murid_id ke id lama menurut kunci_nama yang sama dengan murid_baru di 02.
  const siswa = berkas.filter((f) => f.nama.startsWith("03-"));
  const kunci = new Map(b.tulis.murid_baru.map((m) => [m.id, m.kunci_nama]));
  for (const f of siswa) {
    assert.match(f.isi, /m\.kunci_nama = v_kunci ->> \(e\.s ->> 'murid_id'\)/);
    // Nama kembar di dua kelas: id murid seed ini didahulukan, pencocokan nama hanya bila tunggal,
    // dan siswa tanpa murid menghentikan berkas (bukan berbagi murid dengan kembarannya). Di antara
    // keduanya, seed ulang periode yang sama memakai murid baris lama berkunci sumber sama, sehingga
    // kembaran di dua kelas tetap memegang tautan masing-masing.
    assert.match(f.isi, /m\.id::text = e\.s ->> 'murid_id'\),\s*\(select x\.murid_id::text from public\.nir_siswa_periode x\s+where x\.periode_id = v_periode and x\.kunci_sumber = e\.s ->> 'kunci_sumber'\),\s*\(select min\(m\.id::text\)[\s\S]*?having count\(\*\) = 1\)/);
    assert.match(f.isi, /bernama kembar dengan murid lama/);
    assert.doesNotMatch(f.isi, /order by m\.dibuat_pada, m\.id limit 1/);
    const peta = JSON.parse(/v_kunci {3}jsonb := \$(\w*)\$([\s\S]*?)\$\1\$::jsonb;/.exec(f.isi)[2]);
    for (const [id, k] of Object.entries(peta)) assert.equal(k, kunci.get(id));
  }
  const terpetakan = siswa.reduce((n, f) => n + Object.keys(JSON.parse(/v_kunci {3}jsonb := \$(\w*)\$([\s\S]*?)\$\1\$::jsonb;/.exec(f.isi)[2])).length, 0);
  assert.equal(terpetakan, b.tulis.siswa_periode.length);
  // Template yang sudah tertanam dengan isi lain ditolak, dengan saran versi berikutnya.
  assert.match(berkas[0].isi, /buat ulang dengan --versi-template %/);
});

test("seed menolak master yang tidak lengkap atau jumlah tahapnya salah", () => {
  assert.throws(() => bahan((b) => b.slice(1)), /Kunci tindak lanjut tanpa master/);
  assert.throws(() => bahan((b) => b.map((x, i) => (i === 0 ? { ...x, tahap: x.tahap.slice(1) } : x))), /jumlah tahapnya/);
});

test("seed menolak kode akun dan kode periode yang tidak sah", () => {
  const b = bahan();
  assert.throws(() => susunSeed(b, { sekolahNama: "Sekolah Contoh", kodeAkun: "Telkom BDG" }), /Kode akun/);
  assert.throws(() => susunSeed(b, { sekolahNama: "Sekolah Contoh", kode: "2026-11-TKB" }), /Kode periode/);
  assert.throws(() => susunSeed(b, { sekolahNama: "Sekolah Contoh", kode: "2026-1" }), /Kode periode/);
  // Akhiran sah (sekolah dua rubrik); tanggal acuan tetap awal bulan.
  const berakhiran = susunSeed(b, { sekolahNama: "Sekolah Contoh", kode: "2026-11-tkb" });
  assert.match(berakhiran[1].isi, /'2026-11-tkb', '2026-11-01'::date/);
});

test("literal SQL memilih tanda dollar yang tidak ada di isi", () => {
  assert.equal(literal("a'b"), "$nir$a'b$nir$");
  assert.equal(literal("x $nir$ y"), "$nir_$x $nir$ y$nir_$");
});

test("hapusGelar: gelar belakang dan depan dibuang, dua wali kelas tetap dua", () => {
  assert.equal(hapusGelar("Ratna Fiktif, S.Pd."), "Ratna Fiktif");
  assert.equal(hapusGelar("HJ. SRI CONTOH, M.Pd."), "SRI CONTOH");
  assert.equal(hapusGelar("Dr. Budi Rekaan, M.Si., S.Pd."), "Budi Rekaan");
  assert.equal(hapusGelar("Ratna Fiktif, S.Pd.; Hj. Sri Contoh, S.S."), "Ratna Fiktif; Sri Contoh");
  assert.equal(hapusGelar("Hartono"), "Hartono");
});

test("seed tanpa gelar: wali kelas, kepala sekolah, data siswa, dan kunci akun tanpa gelar", () => {
  const b = bahan(undefined, { tanpaGelar: true });
  for (const k of b.tulis.kelas) {
    assert.doesNotMatch(k.wali_kelas_nama, /,|^(hj|h|dr)\./i);
    assert.doesNotMatch(k.walas_kunci, /^(HJ|H|DR)\. /);
  }
  assert.doesNotMatch(b.kelengkapan.periode.kepala_sekolah, /,|^(hj|h|dr)\./i);
  for (const s of b.tulis.siswa_periode) if ("wali_kelas" in s.data) assert.doesNotMatch(s.data.wali_kelas, /,/);
  const perbarui = susunSeed(b, { sekolahNama: "Sekolah Contoh" }).at(-1).isi;
  assert.match(perbarui, new RegExp(b.kelengkapan.periode.kepala_sekolah));
  assert.doesNotMatch(perbarui, /S\.Pd\./);
  assert.match(susunSeed(b, { sekolahNama: "Sekolah Contoh" })[0].isi, /"tanpa_gelar":\s*true/);
});

test("seed bawaan mempertahankan gelar dan tidak menandai tanpa_gelar", () => {
  const b = bahan();
  assert.ok(b.tulis.kelas.some((k) => /,/.test(k.wali_kelas_nama)), "fixture punya gelar");
  assert.doesNotMatch(susunSeed(b, { sekolahNama: "Sekolah Contoh" })[0].isi, /tanpa_gelar/);
});

test("seed riwayat (tren perkembangan): tanpa 01-setup, wajib periode terbit lebih baru, template sama, murid lama", () => {
  const berkas = susunSeed(bahan(), { sekolahNama: "Sekolah Contoh", kode: "2026-08-tkb", tanggal: "2026-12-18", riwayat: true });
  const nama = berkas.map((f) => f.nama);
  assert.equal(nama[0], "02-draf-mulai.sql");
  assert.ok(!nama.includes("01-setup.sql"));
  const semua = berkas.map((f) => f.isi).join("\n");
  // Penjaga setup pertama diganti penjaga riwayat di setiap berkas yang memakai blok pelaku.
  assert.doesNotMatch(semua, /Sekolah ini sudah punya periode terbit/);
  for (const f of berkas.filter((x) => /^0[234]-/.test(x.nama))) {
    assert.match(f.isi, /p\.tanggal_acuan > '2026-08-01'::date/, f.nama);
    assert.match(f.isi, /Mode riwayat hanya untuk bulan sebelum periode terbit terbaru/, f.nama);
  }
  const draf = berkas[0].isi;
  assert.match(draf, /t.status = 'aktif'\)\s+is distinct from \S+/);
  assert.match(draf, /Mode riwayat: % siswa belum tercatat sebagai murid/);
  // Seed biasa tetap memakai penjaga setup pertama.
  const biasa = susunSeed(bahan(), { sekolahNama: "Sekolah Contoh", tanggal: "2026-12-18" }).map((f) => f.isi).join("\n");
  assert.match(biasa, /Sekolah ini sudah punya periode terbit/);
  assert.doesNotMatch(biasa, /Mode riwayat/);
});
