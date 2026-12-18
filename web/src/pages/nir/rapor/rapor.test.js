import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  JUDUL_HALAMAN, META_RAPOR, daftarPerluPerhatian, keadaanDariJawaban, karakterBelumDinilai, nilaiLabelPeriode,
  namaBulan, nilaiSeri, opsiPeriode, pecahLabelJumlah, pilihPeriode, seriTren, tindakLanjutIndikator, tingkatArti, trenAktif, urutanKartu,
  warnaKarakter,
} from "./raporAlat.js";
import { bentukRaporPublik } from "../lib/pratinjau.js";
import { bangunDataset } from "../lib/dataset.js";
import { bacaMasterTindakLanjut, tandaiMasterDisetujui } from "../lib/sumber.js";
import { saringMasterPratinjau } from "../bersama/masterPratinjau.js";
import { bacaJson, bacaKelengkapanFixture, sumberDariMasukan } from "../lib/__uji__/bantu.js";

const DIR = import.meta.dirname;
const DIR_NIR = path.resolve(DIR, "..");
const TOKEN = "AbCdEfGhIjKlMnOpQrStUv";

/** Rapor publik dari fixture lewat peniru nir_rapor_publik. */
function raporFixture(nama, { saringPratinjau = false } = {}) {
  const h = bacaJson(`${nama}.hasil.json`);
  const template = bacaJson(h.masukan.template);
  let dataset = bangunDataset(sumberDariMasukan(h.masukan), template, h.masukan.opsi);
  const mentah = bacaJson(h.masukan.tindak_lanjut);
  // Fixture telkom berbentuk baris xlsx: disetujui saat diunggah. Fixture variasi memakai status aslinya.
  let master = mentah[0]?.indikator ? mentah : tandaiMasterDisetujui(bacaMasterTindakLanjut(mentah, template).baris);
  // Sama dengan pratinjau dev: master yang belum disetujui dibuang, statusnya tidak pernah diubah.
  if (saringPratinjau) ({ dataset, master } = saringMasterPratinjau({ dataset, master }));
  const kel = bacaKelengkapanFixture(h.masukan.kelengkapan);
  return { template, dataset, master, rapor: (s) => bentukRaporPublik(dataset, s.kunci_sumber, master, { token: TOKEN, kelengkapan: kel }) };
}

test("keadaanDariJawaban: semua galat server seragam tidak berlaku, kecuali batas laju dan galat jaringan", () => {
  const periode = [{ id: "p1" }];
  assert.equal(keadaanDariJawaban({ data: { ok: true, versi: 1, periode } }), "siap");
  assert.equal(keadaanDariJawaban({ data: { ok: false, kode: "batas_laju" } }), "batas_laju");
  assert.equal(keadaanDariJawaban({ data: { ok: false, kode: "tidak_berlaku" } }), "tidak_berlaku");
  assert.equal(keadaanDariJawaban({ data: { ok: false, kode: "apa_saja" } }), "tidak_berlaku");
  assert.equal(keadaanDariJawaban({ data: { ok: true, versi: 2, periode } }), "tidak_berlaku");
  assert.equal(keadaanDariJawaban({ data: { ok: true, versi: 1, periode: [] } }), "tidak_berlaku");
  assert.equal(keadaanDariJawaban({ data: null }), "tidak_berlaku");
  assert.equal(keadaanDariJawaban({ error: { message: "x" } }), "gagal");
});

test("pilihPeriode: bawaan periode terbit terbaru (urutan pertama), id dikenal menang", () => {
  const daftar = [{ id: "baru", label: "Desember" }, { id: "lama", label: "November" }];
  assert.equal(pilihPeriode(daftar, null).id, "baru");
  assert.equal(pilihPeriode(daftar, "lama").id, "lama");
  assert.equal(pilihPeriode(daftar, "hilang").id, "baru");
  assert.equal(pilihPeriode([], null), null);
  assert.deepEqual(opsiPeriode(daftar).map((o) => o.label), ["Desember", "November"]);
});

test("pecahLabelJumlah memisahkan angka dari satuan tanpa menghitung", () => {
  assert.deepEqual(pecahLabelJumlah("{x} dari {n} Karakter", { x: 1, n: 4 }), { utama: "1 dari 4", sisa: "Karakter" });
  assert.deepEqual(pecahLabelJumlah("{x} Dimensi", { x: 2 }), { utama: "2 Dimensi", sisa: "" });
});

test("warnaKarakter dari bendera tercapai; belum dinilai abu", () => {
  assert.equal(warnaKarakter({ persen: 90, jumlah_dinilai: 2, tercapai: true }), "hijau");
  assert.equal(warnaKarakter({ persen: 40, jumlah_dinilai: 2, tercapai: false }), "merah");
  assert.equal(warnaKarakter({ persen: null, jumlah_dinilai: 0, tercapai: false }), "abu");
  assert.equal(karakterBelumDinilai({ persen: 50, jumlah_dinilai: 0 }), true);
});

for (const nama of ["telkom-sintetis", "variasi-a", "variasi-b"]) {
  test(`${nama}: kartu karakter dan tahap tindak lanjut mengikuti template, bukan angka tetap`, () => {
    const f = raporFixture(nama, { saringPratinjau: true });
    const jumlahKarakter = f.template.instrumen.karakter.length;
    const jumlahTahap = f.template.tindak_lanjut.jumlah_tahap;
    let adaTahap = false;
    for (const s of f.dataset.siswa) {
      const r = f.rapor(s);
      assert.equal(r.ok, true);
      const p = { ...r.periode[0], id: "p" };
      const kartu = urutanKartu(p.siswa);
      assert.equal(kartu.length, jumlahKarakter);
      assert.deepEqual(kartu.map((k) => k.kode).slice(0, p.siswa.urutan_karakter.length), p.siswa.urutan_karakter);
      const pp = daftarPerluPerhatian(p);
      assert.deepEqual(pp.map((x) => x.kode), p.siswa.perlu_perhatian);
      for (const x of pp) {
        if (x.tahap) {
          adaTahap = true;
          assert.equal(x.tahap.length, jumlahTahap);
        }
      }
      // Arti Penilaian dari skala template, tanpa tingkat belum dinilai.
      assert.ok(tingkatArti(p.template.skala).every((t) => !t.belum_dinilai));
      assert.ok(tingkatArti(p.template.skala).length > 0);
    }
    assert.ok(adaTahap, "fixture punya minimal satu indikator bertahap");
  });
}

test("tahap master yang belum disetujui tidak pernah tampil", () => {
  const f = raporFixture("variasi-b");
  const pending = f.master.filter((m) => m.status && m.status !== "disetujui").map((m) => `${m.indikator}|${m.kategori}`);
  assert.ok(pending.length > 0, "fixture variasi-b punya master menunggu persetujuan");
  for (const s of f.dataset.siswa) {
    const r = f.rapor(s);
    if (!r.ok) continue;
    const p = r.periode[0];
    for (const t of s.tindak_lanjut ?? []) {
      const kunci = `${t.indikator}|${t.kategori}`;
      if (!pending.includes(kunci)) continue;
      const butir = daftarPerluPerhatian(p).find((x) => x.kode === t.indikator);
      if (butir) assert.equal(butir.tahap, null, kunci);
    }
  }
});

test("tindak lanjut nonaktif di template: tahap tidak tampil walau peta ada", () => {
  const p = {
    template: { tindak_lanjut: { aktif: false } },
    siswa: { perlu_perhatian: ["A1"], indikator: [{ kode: "A1", karakter: "A", persen: 20, kategori: "x" }], tindak_lanjut: [{ indikator: "A1", kategori: "x" }] },
    tindak_lanjut: { "A1|x": ["langkah"] },
  };
  assert.equal(daftarPerluPerhatian(p)[0].tahap, null);
});

test("nilaiLabelPeriode membaca kelengkapan periode", () => {
  const v = nilaiLabelPeriode({ label: "Januari", tempat: "Kota", tanggal: "1 Feb", sekolah: { nama: "S" }, kelas: { label: "K" }, template: { tampilan: { sapaan: "Ananda" } } });
  assert.deepEqual(v, { periode: "Januari", tempat: "Kota", tanggal: "1 Feb", sekolah: "S", kelas: "K", sapaan: "Ananda" });
});

test("halaman /r/: judul generik dan meta noindex, nofollow, no-referrer (K09, K10, K12)", () => {
  assert.equal(JUDUL_HALAMAN, "Rapor · Fammi");
  assert.deepEqual(META_RAPOR.map((m) => `${m.name}=${m.content}`), ["robots=noindex, nofollow", "referrer=no-referrer"]);
});

// ── Uji statis berkas UI nir ──

function berkas(dir, pola) {
  const hasil = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!["__fixtures__", "__uji__", "node_modules"].includes(e.name)) hasil.push(...berkas(p, pola));
    } else if (pola.test(e.name)) hasil.push(p);
  }
  return hasil;
}

const UI = [
  ...berkas(path.join(DIR_NIR, "rapor"), /\.(jsx?|css)$/),
  ...berkas(path.join(DIR_NIR, "walas"), /\.(jsx?|css)$/),
  ...berkas(path.join(DIR_NIR, "bersama"), /\.(jsx|css)$/),
].filter((f) => !/\.test\.js$/.test(f));

test("K10: rapor tanpa form, tanpa penyimpanan perangkat, tautan keluar memakai noopener noreferrer", () => {
  for (const f of berkas(path.join(DIR_NIR, "rapor"), /\.jsx?$/).filter((x) => !/\.test\.js$/.test(x))) {
    const isi = fs.readFileSync(f, "utf8");
    assert.doesNotMatch(isi, /<form\b/, f);
    assert.doesNotMatch(isi, /localStorage|sessionStorage|indexedDB|document\.cookie|caches\./, f);
  }
  for (const f of UI.filter((x) => x.endsWith(".jsx"))) {
    const isi = fs.readFileSync(f, "utf8");
    for (const m of isi.matchAll(/<a\b[^>]*>/gs)) {
      const tag = m[0];
      if (/target=/.test(tag)) assert.match(tag, /ATRIBUT_TAUTAN_KELUAR|rel="noopener noreferrer"/, `${f}: ${tag}`);
      if (/href=\{hasil\.url\}|href=\{tautan\}/.test(tag)) assert.match(tag, /ATRIBUT_TAUTAN_KELUAR/, `${f}: ${tag}`);
    }
  }
});

test("komponen UI tanpa warna literal, tanpa dangerouslySetInnerHTML, tanpa gradien", () => {
  for (const f of UI) {
    const isi = fs.readFileSync(f, "utf8");
    assert.doesNotMatch(isi, /dangerouslySetInnerHTML/, f);
    assert.doesNotMatch(isi, /gradient\(/, f);
    const tanpaKomentar = isi.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.deepEqual(tanpaKomentar.match(/#[0-9A-Fa-f]{3,8}\b(?![-\w])/g) ?? [], [], `${f}: warna hex`);
    assert.doesNotMatch(tanpaKomentar, /\brgba?\(|\bhsla?\(/, `${f}: warna rgb/hsl`);
  }
});

test("komponen generik: tanpa ambang, jumlah, atau nama karakter template tertentu", () => {
  const nama = new Set();
  for (const t of ["template-telkom.json", "template-variasi-a.json", "template-variasi-b.json"]) {
    for (const k of bacaJson(t).instrumen.karakter) nama.add(k.nama);
  }
  for (const f of UI.filter((x) => /\.jsx?$/.test(x) && !/Preview\.jsx$|SemaiPreview\.js$/.test(x))) {
    const isi = fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const n of nama) assert.equal(isi.includes(n), false, `${f}: nama karakter ${n}`);
    // Ambang dan jumlah khas template tidak boleh tertanam sebagai literal angka.
    assert.doesNotMatch(isi, /(?<![\w.#-])(75|80|16)(?![\w%.-])/, `${f}: ambang atau jumlah tertanam`);
  }
});

test("judul bagian tidak tebal", () => {
  for (const f of UI.filter((x) => x.endsWith(".css"))) {
    const isi = fs.readFileSync(f, "utf8");
    for (const m of isi.matchAll(/\.(judul\w*|panelJudul|dialogJudul|bagianJudul)\s*\{([^}]*)\}/g)) {
      assert.doesNotMatch(m[2], /font-weight:\s*(600|700|bold)/, `${f}: .${m[1]}`);
    }
  }
});

test("tindak lanjut per indikator: praktik baik untuk tingkat positif, penguatan untuk perlu perhatian", () => {
  const skala = { tingkat: [
    { kode: "konsisten", perlu_perhatian: false }, { kode: "kadang", perlu_perhatian: true }, { kode: "belum_dinilai", belum_dinilai: true },
  ] };
  const periode = {
    template: { skala, tindak_lanjut: { aktif: true } },
    siswa: { tindak_lanjut: [{ indikator: "A", kategori: "kadang" }, { indikator: "B", kategori: "konsisten" }, { indikator: "C", kategori: "konsisten" }] },
    tindak_lanjut: { "A|kadang": ["a1", "a2"], "B|konsisten": ["b1"] },
  };
  const peta = tindakLanjutIndikator(periode);
  assert.deepEqual(peta.get("A"), { tahap: ["a1", "a2"], positif: false });
  assert.deepEqual(peta.get("B"), { tahap: ["b1"], positif: true });
  assert.equal(peta.has("C"), false, "tanpa master disetujui tidak tampil");
  assert.equal(tindakLanjutIndikator({ ...periode, template: { skala, tindak_lanjut: { aktif: false } } }).size, 0);
});

// Tren perkembangan (2026-12-18): grafik bulan ke bulan untuk sekolah bersakelar tren.
function periodeTren(id, tanggal, persen, { kode = "tpl", karakter = [] } = {}) {
  return { id, tanggal_acuan: tanggal, label: id, template: { kode }, siswa: { nilai_akhir_persen: persen, karakter } };
}

test("seriTren: urut terlama ke terbaru, hanya template periode terbaru, angka apa adanya", () => {
  const daftar = [
    periodeTren("nov", "2026-11-01", 81.2, { karakter: [{ kode: "K1", persen: 90, jumlah_dinilai: 2, tercapai: true }] }),
    periodeTren("okt", "2026-10-01", 77.5),
    periodeTren("lain", "2026-09-15", 50, { kode: "rubrik-lain" }),
    periodeTren("agu", "2026-08-01", null),
  ];
  const seri = seriTren(daftar);
  assert.deepEqual(seri.map((t) => t.id), ["agu", "okt", "nov"]);
  assert.deepEqual(seri.map((t) => t.pendek), ["Agu", "Okt", "Nov"]);
  assert.equal(seri[2].bulan, "November 2026");
  assert.deepEqual(seri.map((t) => t.persen), [null, 77.5, 81.2]);
  assert.equal(nilaiSeri(seri[2], "akhir"), 81.2);
  assert.equal(nilaiSeri(seri[2], "K1"), 90);
  assert.equal(nilaiSeri(seri[1], "K1"), null);
  assert.deepEqual(seriTren([]), []);
});

test("nilaiSeri: karakter belum dinilai tidak diberi angka", () => {
  const [t] = seriTren([periodeTren("a", "2026-11-01", 70, { karakter: [{ kode: "K1", persen: 0, jumlah_dinilai: 0 }] })]);
  assert.equal(nilaiSeri(t, "K1"), null);
});

test("trenAktif: butuh sakelar sekolah dan paling sedikit dua bulan", () => {
  const dua = [periodeTren("b", "2026-11-01", 80), periodeTren("a", "2026-10-01", 70)];
  assert.equal(trenAktif({ tren: true, periode: dua }), true);
  assert.equal(trenAktif({ tren: false, periode: dua }), false);
  assert.equal(trenAktif({ periode: dua }), false);
  assert.equal(trenAktif({ tren: true, periode: dua.slice(0, 1) }), false);
  assert.equal(namaBulan("bukan tanggal"), "");
});

test("tren di rapor publik tiruan: tindak lanjut hanya untuk periode terbaru", async () => {
  const { buatSupabaseTiruan } = await import("../bersama/supabaseTiruan.js");
  assert.equal(typeof buatSupabaseTiruan, "function");
  const sumber = fs.readFileSync(path.join(DIR_NIR, "bersama", "supabaseTiruan.js"), "utf8");
  assert.match(sumber, /tren && urut > 0 \? new Map\(\)/);
  const migrasi = fs.readFileSync(path.resolve(DIR_NIR, "../../../../supabase/migrations/20261218100000_nir_tren_perkembangan.sql"), "utf8");
  assert.match(migrasi, /case when v_tren and p\.id <> v_terbaru then '\{\}'::jsonb/);
  assert.match(migrasi, /'tren', v_tren/);
});
