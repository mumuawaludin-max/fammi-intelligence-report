import test from "node:test";
import assert from "node:assert/strict";
import { nilaiKategori, normalisasiTemplate, templateTampil, validasiTemplate } from "./template.js";
import { BATAS } from "./kontrak.js";
import { bacaJson } from "./__uji__/bantu.js";

const NAMA_TEMPLATE = ["template-telkom.json", "template-variasi-a.json", "template-variasi-b.json"];
const salin = (o) => JSON.parse(JSON.stringify(o));
const kodeGalat = (t) => validasiTemplate(t).galat.map((g) => g.kode);

test("template fixture lolos validasi", () => {
  for (const nama of ["template-telkom.json", "template-variasi-a.json", "template-variasi-b.json"]) {
    assert.deepEqual(validasiTemplate(bacaJson(nama)).galat, [], nama);
  }
});

test("tingkat_skala: semua vektor (kasus 6, 30)", () => {
  for (const v of bacaJson("vektor-uji.json").tingkat_skala.vektor) {
    const hasil = nilaiKategori(v.nilai, bacaJson(v.template).skala);
    if (v.harapan.startsWith("galat:")) assert.equal(hasil.galat, v.harapan.slice(6), `${v.template} ${v.nilai}`);
    else assert.equal(hasil.tingkat?.kode, v.harapan, `${v.template} ${v.nilai}`);
  }
});

test("nilaiKategori menolak nilai di luar 0..1", () => {
  const skala = bacaJson("template-variasi-a.json").skala;
  assert.equal(nilaiKategori(-0.1, skala).galat, "nilai_di_luar_skala");
  assert.equal(nilaiKategori(1.2, skala).galat, "nilai_di_luar_skala");
  assert.equal(nilaiKategori(null, skala).galat, "nilai_di_luar_skala");
});

test("batas atas mesin dikunci (analisis 2.9)", () => {
  const dasar = bacaJson("template-telkom.json");
  const kasus = [
    ["batas_top_n", (t) => { t.aturan.top_n = BATAS.top_n.maks + 1; }],
    ["batas_top_n", (t) => { t.aturan.top_n = 0; }],
    ["batas_maks_perlu_perhatian_pdf", (t) => { t.aturan.maks_perlu_perhatian_pdf = BATAS.maks_perlu_perhatian_pdf.maks + 1; }],
    ["batas_jumlah_karakter", (t) => {
      while (t.instrumen.karakter.length <= BATAS.jumlah_karakter.maks) {
        const n = t.instrumen.karakter.length + 1;
        t.instrumen.karakter.push({ kode: `X${n}`, nama: `Contoh ${n}`, indikator: [{ kode: `X${n}P1`, teks: "Contoh." }] });
      }
    }],
    ["batas_indikator_per_karakter", (t) => {
      const k = t.instrumen.karakter[0];
      for (let i = k.indikator.length + 1; i <= BATAS.indikator_per_karakter.maks + 1; i++) k.indikator.push({ kode: `K1P${i}`, teks: "Contoh." });
    }],
    ["batas_panjang_teks_indikator", (t) => { t.instrumen.karakter[0].indikator[0].teks = "A".repeat(BATAS.panjang_teks_indikator + 1); }],
    ["batas_panjang_nama_karakter", (t) => { t.instrumen.karakter[0].nama = "A".repeat(BATAS.panjang_nama_karakter + 1); }],
    ["batas_panjang_label_tingkat", (t) => { t.skala.tingkat[0].label = "A".repeat(BATAS.panjang_label_tingkat + 1); }],
    ["batas_panjang_keterangan_tingkat", (t) => { t.skala.tingkat[0].keterangan = "A".repeat(BATAS.panjang_keterangan_tingkat + 1); }],
    ["batas_jumlah_tahap", (t) => { t.tindak_lanjut.jumlah_tahap = BATAS.jumlah_tahap.maks + 1; }],
    ["saring_tindak_lanjut_tidak_sah", (t) => { t.sumber.tindak_lanjut.saring = { kolom: "Kelas", nilai: [] }; }],
    ["badge_terbaik_tidak_sah", (t) => { t.aturan.badge.terbaik = "dua_tertinggi"; }],
    ["kode_ganda", (t) => { t.instrumen.karakter[1].indikator[0].kode = "K1P1"; }],
  ];
  for (const [kode, ubah] of kasus) {
    const t = salin(dasar);
    ubah(t);
    assert.ok(kodeGalat(t).includes(kode), `${kode}: ${kodeGalat(t).join(", ")}`);
  }
});

test("konsistensi skala (analisis 2.4)", () => {
  const dasar = bacaJson("template-variasi-a.json");
  let t = salin(dasar);
  t.skala.tingkat.push({ ...t.skala.tingkat.find((x) => x.belum_dinilai), kode: "belum_dinilai_2" });
  assert.ok(kodeGalat(t).includes("skala_belum_dinilai"));
  t = salin(dasar);
  t.skala.tingkat[0].perlu_perhatian = true;
  assert.ok(kodeGalat(t).includes("tingkat_bertentangan"));
  t = salin(dasar);
  t.skala.tingkat.find((x) => x.belum_dinilai).tercapai = true;
  assert.ok(kodeGalat(t).includes("tingkat_bertentangan"));
  t = salin(dasar);
  t.skala.tingkat[1].kode = t.skala.tingkat[0].kode;
  assert.ok(kodeGalat(t).includes("tingkat_kode_ganda"));
});

test("placeholder WhatsApp (C9)", () => {
  const dasar = bacaJson("template-telkom.json");
  let t = salin(dasar);
  t.tampilan.placeholder_wa_wajib = ["[NAMA_SISWA]"];
  assert.ok(kodeGalat(t).includes("placeholder_wa_tidak_sah"), "LINK_LAPORAN selalu wajib");
  t = salin(dasar);
  t.tampilan.placeholder_wa_wajib = ["[NAMA_SISWA]", "[LINK_LAPORAN]", "[USERNAME]"];
  assert.ok(kodeGalat(t).includes("placeholder_wa_tidak_sah"));
  t = salin(dasar);
  t.tampilan.pesan_wa_bawaan += " [PASSWORD]";
  assert.ok(kodeGalat(t).includes("pesan_wa_placeholder_terlarang"));
  t = salin(dasar);
  t.tampilan.pesan_wa_bawaan = "Halo [NAMA_SISWA]";
  assert.ok(kodeGalat(t).includes("pesan_wa_placeholder_hilang"));
});

test("aturan yang wajib ada kolomnya", () => {
  const t = salin(bacaJson("template-telkom.json"));
  delete t.sumber.kolom.indikator.K4P7;
  t.sumber.kolom.nilai_akhir = null;
  const kode = validasiTemplate(t).galat.filter((g) => g.kode === "kolom_peran_kosong").map((g) => g.lokasi.kolom);
  assert.deepEqual(kode.sort(), ["indikator.K4P7", "nilai_akhir"]);
});

test("nilai bawaan: berita_baik_wajib_tercapai true bila tidak ditulis (A2)", () => {
  const a = bacaJson("template-variasi-a.json");
  assert.equal("berita_baik_wajib_tercapai" in a.aturan, false);
  assert.equal(normalisasiTemplate(a).aturan.berita_baik_wajib_tercapai, true);
  assert.equal(normalisasiTemplate(bacaJson("template-telkom.json")).aturan.berita_baik_wajib_tercapai, false);
  const b = salin(a);
  b.aturan.nilai_akhir = { cara: "sumber" };
  assert.equal(normalisasiTemplate(b).aturan.nilai_akhir.cara, "kolom");
  assert.equal(a.aturan.nilai_akhir.cara, a.aturan.nilai_akhir.cara, "masukan tidak diubah");
});

test("templateTampil tanpa sumber, sidik, id kolom, dan pesan WA di tampilan", () => {
  for (const nama of NAMA_TEMPLATE) {
    const tt = templateTampil(bacaJson(nama));
    const teks = JSON.stringify(tt);
    assert.equal("sumber" in tt, false);
    assert.equal("sidik_formula" in tt, false);
    assert.equal("pesan_wa_bawaan" in tt.tampilan, false);
    assert.equal(typeof tt.pesan_wa_bawaan, "string");
    assert.ok(!/"c-[A-Za-z0-9_-]{6,}"/.test(teks), `${nama} memuat id kolom`);
    assert.ok(!/grid-|table-/.test(teks), `${nama} memuat id tabel`);
    assert.ok(tt.placeholder_wa_wajib.includes("[LINK_LAPORAN]"));
    assert.deepEqual(Object.keys(tt.tindak_lanjut).sort(), ["aktif", "jumlah_tahap"]);
  }
});

test("nilai bawaan tahan_pdf: proporsi 0,5 bila kunci tidak ditulis (analisis 2.5, A1)", () => {
  const a = salin(bacaJson("template-variasi-a.json"));
  delete a.aturan.tahan_pdf;
  assert.deepEqual(normalisasiTemplate(a).aturan.tahan_pdf, { proporsi_dinilai_kurang_dari: 0.5, tanpa_nilai_akhir: true, manual: true });
  a.aturan.tahan_pdf = { manual: false };
  assert.deepEqual(normalisasiTemplate(a).aturan.tahan_pdf, { proporsi_dinilai_kurang_dari: 0.5, tanpa_nilai_akhir: true, manual: false });
  a.aturan.tahan_pdf = { proporsi_dinilai_kurang_dari: 0 };
  assert.equal(normalisasiTemplate(a).aturan.tahan_pdf.proporsi_dinilai_kurang_dari, 0, "nilai tertulis tetap dihormati");
});
