import test from "node:test";
import assert from "node:assert/strict";
import { PALET_NIR } from "../bersama/warna.js";
import { NAMA_IKON } from "../bersama/ikonMaterial.js";
import {
  HALAMAN,
  TEPI,
  bersihkanTeks,
  bungkusTeks,
  isiPdf,
  pasBarisCampur,
  pasTeks,
  pilihPerluPerhatian,
  pilihTop,
  potongElipsis,
  RASIO_TTD,
  susunHalaman,
} from "./tataLetak.js";
import { matriksQr } from "./qr.js";
import { FIXTURE, bacaJson, masukanEkstrem, masukanFixture, ukurPalsu } from "./__uji__/bantuPdf.js";
import { templateTampil } from "../lib/template.js";

const ukur1 = (t) => t.length; // satu karakter = 1 mm
const HEX_PALET = new Set(Object.values(PALET_NIR).map((h) => h.toUpperCase()));

test("bersihkanTeks membuang karakter kendali dan merapatkan spasi", () => {
  assert.equal(bersihkanTeks("  a\u0000b\n\tc d  "), "a b c d");
  assert.equal(bersihkanTeks(null), "");
});

test("bungkusTeks rakus per kata, memecah kata yang terlalu panjang", () => {
  assert.deepEqual(bungkusTeks("satu dua tiga empat", 9, ukur1), ["satu dua", "tiga", "empat"]);
  assert.deepEqual(bungkusTeks("ABCDEFGHIJKLMN", 5, ukur1), ["ABCDE", "FGHIJ", "KLMN"]);
  assert.deepEqual(bungkusTeks("", 5, ukur1), []);
});

test("potongElipsis memotong sampai muat dan menambah elipsis", () => {
  assert.equal(potongElipsis("pendek", 10, ukur1), "pendek");
  const p = potongElipsis("teks yang sangat panjang", 10, ukur1);
  assert.ok(p.endsWith("…"));
  assert.ok(p.length <= 10);
});

test("pasTeks mengecilkan huruf dulu, lalu menambah baris, lalu elipsis dengan luber", () => {
  const ukur = (t, _b, s) => t.length * s * 0.1;
  const a = { ukuran: 10, min: 6, baris: 3, nyaman: 1, berat: 400 };
  const kecil = pasTeks("abcdefghij", { ...a, lebar: 8 }, ukur);
  assert.deepEqual([kecil.baris.length, kecil.ukuran, kecil.luber], [1, 8, false]);
  const dua = pasTeks("abcdefghij klmnopqrst", { ...a, lebar: 8 }, ukur);
  assert.equal(dua.ukuran, 6);
  assert.equal(dua.luber, false);
  assert.ok(dua.baris.length >= 2 && dua.baris.length <= 3);
  const luber = pasTeks("x".repeat(100), { ...a, lebar: 8 }, ukur);
  assert.equal(luber.luber, true);
  assert.equal(luber.baris.length, 3);
  assert.ok(luber.baris[2].endsWith("…"));
  assert.deepEqual(pasTeks("", { ...a, lebar: 8 }, ukur), { baris: [], ukuran: 10, luber: false });
});

test("pasBarisCampur mengecilkan semua potongan bersama", () => {
  const ukur = (t, _b, s) => t.length * s * 0.1;
  const h = pasBarisCampur([{ teks: "abc", berat: 600, warna: "#000000" }, { teks: "defg", berat: 400, warna: "#000000", spasi: 1 }], { lebar: 6, ukuran: 10, min: 6 }, ukur);
  assert.ok(h.ukuran < 10);
  assert.equal(h.luber, false);
});

for (const f of FIXTURE) {
  test(`pilihTop memotong top_karakter ke top_n (${f.nama})`, () => {
    const m = masukanFixture(f.nama);
    const n = m.template.aturan.top_n;
    for (const s of m.hasil.siswa) {
      const top = pilihTop(s, m.template);
      assert.ok(top.length <= n);
      assert.deepEqual(top.map((k) => k.kode), s.top_karakter.slice(0, n));
      for (const k of top) {
        const asli = s.karakter.find((x) => x.kode === k.kode);
        assert.equal(k.tercapai, !!asli.tercapai);
        assert.equal(k.persen, asli.persen);
      }
    }
  });

  test(`pilihPerluPerhatian memakai perlu_perhatian_pdf sampai batas template (${f.nama})`, () => {
    const m = masukanFixture(f.nama);
    const maks = m.template.aturan.maks_perlu_perhatian_pdf;
    for (const s of m.hasil.siswa) {
      const pp = pilihPerluPerhatian(s, m.template);
      assert.ok(pp.length <= maks);
      assert.deepEqual(pp.map((p) => p.kode), s.perlu_perhatian_pdf.slice(0, maks));
      for (const p of pp) {
        assert.ok(p.teks && p.teks !== p.kode, "teks indikator dari template");
        assert.ok(p.karakter, "nama karakter dari template");
        assert.ok(p.kategori, "label kategori dari skala template");
      }
    }
  });
}

test("pilihTop dan pilihPerluPerhatian: batas template berbeda menghasilkan potongan berbeda", () => {
  const a = masukanFixture("variasi-a");
  assert.equal(a.template.aturan.top_n, 2);
  assert.equal(a.template.aturan.maks_perlu_perhatian_pdf, 2);
  const data = { karakter: [1, 2, 3, 4].map((i) => ({ kode: `K${i}`, persen: 0.5, tercapai: i === 1 })), top_karakter: ["K1", "K2", "K3", "K4"], perlu_perhatian_pdf: ["X1", "X2", "X3"], indikator: [] };
  assert.equal(pilihTop(data, a.template).length, 2);
  assert.equal(pilihPerluPerhatian(data, a.template).length, 2);
  assert.equal(pilihTop(data, { aturan: { top_n: 3 } }).length, 3);
  assert.equal(pilihPerluPerhatian({ ...data, perlu_perhatian_pdf: [] }, a.template).length, 0);
});

// Kasus S5 (X|9) di bundle: mode belum_dinilai_dalam_rata = nol membuat karakter tanpa satu pun
// indikator dinilai bernilai 0 dan ikut Top N. Rapor web menulisnya Belum Dinilai, PDF wajib sama.
test("isiPdf: karakter Top N tanpa indikator dinilai tampil Belum Dinilai, bukan 0% (kasus S5)", () => {
  const m = masukanFixture("telkom-sintetis");
  assert.equal(m.templateUtuh.aturan?.belum_dinilai_dalam_rata ?? "nol", "nol");
  const asal = m.siswa.data;
  const [k0, k1, k2] = asal.karakter;
  const kosong = (k) => ({ ...k, persen: 0, jumlah_dinilai: 0, tercapai: false });
  const data = {
    ...asal,
    karakter: asal.karakter.map((k) => (k === k1 || k === k2 ? kosong(k) : k)),
    top_karakter: [k0.kode, k1.kode, k2.kode],
  };
  const isi = isiPdf({ ...m, siswa: { nama: m.siswa.nama, data } });
  const label = m.template.tampilan.label.nilai_belum_dinilai;
  assert.ok(label);
  const [a, b, c] = isi.top.daftar;
  assert.notEqual(a.angka, label);
  for (const d of [b, c]) {
    assert.equal(d.angka, label);
    assert.equal(d.persen, 0);
    assert.equal(d.warna, "abu");
    assert.ok(!/0\s*%/.test(d.angka));
  }
  // Karakter dinilai bernilai 0 tetap 0%, bukan Belum Dinilai.
  const nolDinilai = { ...data, karakter: data.karakter.map((k) => (k.kode === k1.kode ? { ...kosong(k), jumlah_dinilai: 2 } : k)) };
  const isi2 = isiPdf({ ...m, siswa: { nama: m.siswa.nama, data: nolDinilai } });
  assert.notEqual(isi2.top.daftar[1].angka, label);
  assert.equal(isi2.top.daftar[1].warna, "merah");
  // Tata letak tetap muat dan warna tetap dari palet.
  const h = susunHalaman(isi, ukurPalsu, { logo: { lebar: 400, tinggi: 120 }, matriksQr: matriksQr(m.tautan) });
  assert.deepEqual(h.luber, []);
  periksaGambar(h.gambar, "telkom-sintetis");
});

test("isiPdf: perilaku perlu perhatian di PDF tanpa persen dan tanpa batang", () => {
  const m = masukanFixture("telkom-sintetis");
  const asal = m.siswa.data;
  const ind = asal.indikator[0];
  const data = {
    ...asal,
    indikator: asal.indikator.map((i) => (i === ind ? { ...i, persen: 0, belum_dinilai: true } : i)),
    perlu_perhatian_pdf: [ind.kode],
  };
  const [d] = isiPdf({ ...m, siswa: { nama: m.siswa.nama, data } }).perluPerhatian.daftar;
  assert.ok(!("angka" in d) && !("persen" in d) && !("belum" in d));
  assert.ok(d.karakter && d.kategori && d.teks);
});

test("isiPdf dan susunHalaman: kolom tanda tangan mengikuti jumlah wali kelas", () => {
  const m = masukanFixture("telkom-sintetis");
  const satu = isiPdf(m).ttd;
  assert.deepEqual(satu.map((c) => c.slot), [null, "wali_kelas", "kepala_sekolah"]);
  const dua = isiPdf({ ...m, kelas: { ...m.kelas, wali_kelas_nama: "Wali Pertama, S.Pd; Wali Kedua, S.Pd" } });
  assert.deepEqual(dua.ttd.map((c) => c.nama), ["", "Wali Pertama, S.Pd", "Wali Kedua, S.Pd", m.periode.kepala_sekolah]);
  const h = susunHalaman(dua, ukurPalsu, {});
  assert.deepEqual(h.luber, []);
  assert.ok(h.gambar.some((g) => g.jenis === "teks" && g.teks === "Wali Kedua, S.Pd"));
  // Lebih dari dua nama tetap dua kolom wali kelas.
  const tiga = isiPdf({ ...m, kelas: { ...m.kelas, wali_kelas_nama: "A; B; C" } });
  assert.equal(tiga.ttd.length, 4);
});

test("isiPdf tidak memuat tindak lanjut walau tindakLanjut diberikan", () => {
  const m = masukanFixture("telkom-sintetis", (s) => (s.tindak_lanjut ?? []).length > 0 && !s.pdf_ditahan);
  const tl = { semua: ["TEKS_TINDAK_LANJUT_RAHASIA"] };
  const isi = isiPdf({ ...m, tindakLanjut: tl });
  assert.ok(!JSON.stringify(isi).includes("TEKS_TINDAK_LANJUT_RAHASIA"));
  assert.ok(!("tindakLanjut" in isi));
});

test("isiPdf memakai label dan format kelas dari template", () => {
  const b = masukanFixture("variasi-b");
  const isi = isiPdf(b);
  assert.equal(isi.judul, b.template.tampilan.judul_pdf);
  assert.ok(isi.kelas.includes(b.kelas.label));
  assert.equal(isi.ttd[1].nama, b.kelas.wali_kelas_nama);
  assert.equal(isi.ttd[2].nama, b.periode.kepala_sekolah);
});

function periksaGambar(gambar, nama) {
  for (const g of gambar) {
    for (const k of g.jenis === "qr" ? ["warna"] : ["isi", "garis", "warna"]) {
      if (g[k]) assert.ok(HEX_PALET.has(String(g[k]).toUpperCase()), `${nama}: warna ${g[k]} di luar PALET_NIR`);
    }
    if (g.jenis === "ikon") assert.ok(NAMA_IKON.includes(g.nama), `${nama}: ikon ${g.nama}`);
    const x = g.x;
    const w = g.jenis === "teks" ? ukurPalsu(g.teks, g.berat, g.ukuran) : g.w ?? g.sisi ?? g.ukuran ?? 0;
    assert.ok(x >= TEPI.kiri - 1e-6 && x + w <= HALAMAN.lebar - TEPI.kanan + 1e-6, `${nama}: ${g.jenis} ${g.teks ?? ""} keluar tepi kiri/kanan`);
    if (g.jenis !== "teks") {
      const h = g.h ?? g.sisi ?? g.ukuran ?? 0;
      assert.ok(g.y >= TEPI.atas - 1e-6 && g.y + h <= HALAMAN.tinggi - TEPI.bawah + 1e-6, `${nama}: ${g.jenis} keluar tepi atas/bawah`);
    } else {
      assert.ok(g.y > TEPI.atas && g.y < HALAMAN.tinggi - TEPI.bawah, `${nama}: teks keluar halaman`);
      assert.ok(g.ukuran >= 6, `${nama}: huruf terlalu kecil`);
    }
  }
}

for (const f of FIXTURE) {
  test(`susunHalaman muat satu halaman untuk seluruh siswa fixture ${f.nama}`, () => {
    const m = masukanFixture(f.nama);
    const qr = matriksQr(m.tautan);
    for (const s of m.hasil.siswa) {
      const k = m.hasil.kelas.find((x) => x.kelas_kunci === s.kelas_kunci);
      const isi = isiPdf({ ...m, kelas: { label: k.kelas_label, wali_kelas_nama: k.wali_kelas }, siswa: { nama: s.nama, data: s } });
      const h = susunHalaman(isi, ukurPalsu, { logo: { lebar: 400, tinggi: 120 }, matriksQr: qr });
      assert.deepEqual(h.luber, [], `${f.nama} ${s.kunci_sumber}`);
      periksaGambar(h.gambar, f.nama);
    }
  });

  test(`susunHalaman uji ekstrem template ${f.nama}: luber kosong, tidak keluar halaman`, () => {
    const m = masukanEkstrem(bacaJson(f.template));
    const h = susunHalaman(isiPdf(m), ukurPalsu, { logo: { lebar: 5, tinggi: 1 }, matriksQr: matriksQr(m.tautan) });
    assert.deepEqual(h.luber, []);
    periksaGambar(h.gambar, `${f.nama} ekstrem`);
  });
}

test("susunHalaman: tanpa tautan, kotak QR putus-putus dan teks pengganti", () => {
  const m = masukanFixture("telkom-sintetis");
  const h = susunHalaman(isiPdf({ ...m, tautan: null }), ukurPalsu, { logo: null, matriksQr: null });
  assert.ok(!h.gambar.some((g) => g.jenis === "qr"));
  assert.ok(h.gambar.some((g) => g.jenis === "kotak" && g.putus));
  assert.ok(!h.gambar.some((g) => g.jenis === "logo"));
});

test("susunHalaman: perlu perhatian kosong memakai kalimat template", () => {
  const m = masukanFixture("telkom-sintetis");
  const data = { ...m.siswa.data, perlu_perhatian: [], perlu_perhatian_pdf: [], jumlah_perlu_perhatian: 0 };
  const h = susunHalaman(isiPdf({ ...m, siswa: { nama: m.siswa.nama, data } }), ukurPalsu, {});
  const kalimat = m.template.tampilan.label.perlu_perhatian_kosong;
  const teksHalaman = h.gambar.filter((g) => g.jenis === "teks").map((g) => g.teks).join(" ");
  assert.ok(kalimat && teksHalaman.includes(kalimat.split(" ")[0]));
});

test("susunHalaman: teks yang mustahil muat dilaporkan lewat luber, gambar tetap dalam halaman", () => {
  const m = masukanFixture("telkom-sintetis");
  const panjang = "W".repeat(2000);
  const isi = isiPdf({ ...m, siswa: { nama: panjang, data: m.siswa.data }, kelas: { label: panjang, wali_kelas_nama: panjang } });
  const h = susunHalaman(isi, ukurPalsu, { matriksQr: matriksQr(m.tautan) });
  assert.ok(h.luber.includes("nama"));
  assert.ok(h.luber.includes("kelas"));
  assert.ok(h.luber.includes("wali_kelas"));
  periksaGambar(h.gambar, "mustahil");
});

test("templateTampil fixture menyediakan semua label yang dipakai PDF", () => {
  for (const f of FIXTURE) {
    const t = templateTampil(bacaJson(f.template));
    for (const k of ["pencapaian", "tercapai", "perlu_perhatian", "x_dari_n_karakter", "x_dari_n_indikator", "sudah_tercapai", "berita_baik", "top_karakter", "perlu_perhatian_pdf", "perlu_perhatian_kosong", "ttd_orang_tua", "ttd_wali_kelas", "ttd_kepala_sekolah", "scan_qr", "scan_qr_sub", "qr_menyusul"]) {
      assert.equal(typeof t.tampilan.label[k], "string", `${f.nama}: label ${k}`);
    }
  }
});

test("susunHalaman: tanda tangan wali kelas selalu di dalam bingkai kolomnya", () => {
  const m = masukanFixture("telkom-sintetis");
  const kasus = [
    ["satu wali kelas", m.kelas.wali_kelas_nama],
    ["dua wali kelas", "Wali Pertama, S.Pd; Wali Kedua, S.Pd"],
  ];
  const bentuk = [["lebar", { lebar: 2000, tinggi: 100 }], ["tinggi", { lebar: 100, tinggi: 900 }], ["biasa", { lebar: 660, tinggi: 240 }]];
  for (const [namaKasus, wali] of kasus) {
    const isi = isiPdf({ ...m, kelas: { ...m.kelas, wali_kelas_nama: wali } });
    const tanpa = susunHalaman(isi, ukurPalsu, {});
    assert.ok(!tanpa.gambar.some((g) => g.jenis === "ttd"), `${namaKasus}: tanpa ttd tidak ada gambar ttd`);
    for (const [namaBentuk, ukuran] of bentuk) {
      const h = susunHalaman(isi, ukurPalsu, { ttd: ukuran });
      const label = `${namaKasus}, ${namaBentuk}`;
      assert.deepEqual(h.luber, [], label);
      const ttd = h.gambar.filter((g) => g.jenis === "ttd");
      assert.equal(ttd.length, 1, `${label}: satu gambar ttd`);
      const [g] = ttd;
      // Rasio gambar asli dipertahankan.
      assert.ok(Math.abs(g.w / g.h - ukuran.lebar / ukuran.tinggi) < 1e-6, `${label}: rasio berubah`);
      assert.ok(g.w <= g.h * RASIO_TTD + 1e-6 || g.h < 11, `${label}: lebih lebar dari bingkai`);
      // Kartu tanda tangan yang memuat gambar = kartu kedua (kolom wali kelas pertama).
      const kartu = h.gambar.filter((k) => k.jenis === "kotak" && k.garis && k.y > 230).sort((a, b) => a.x - b.x);
      const kolom = kartu[1];
      assert.ok(kolom, `${label}: kartu wali kelas`);
      assert.ok(g.x >= kolom.x + 3 - 1e-6 && g.x + g.w <= kolom.x + kolom.w - 3 + 1e-6, `${label}: keluar kiri/kanan kolom`);
      assert.ok(g.y >= kolom.y && g.y + g.h <= kolom.y + kolom.h, `${label}: keluar atas/bawah kolom`);
      // Tidak menimpa label (teks pertama di kolom) maupun nama (teks terakhir di kolom).
      const teksKolom = h.gambar.filter((t) => t.jenis === "teks" && t.x >= kolom.x && t.x < kolom.x + kolom.w && t.y > kolom.y && t.y < kolom.y + kolom.h);
      const labelBawah = Math.min(...teksKolom.map((t) => t.y));
      // Puncak huruf kapital nama (sekitar 0,72 em di atas garis dasar).
      const namaAtas = Math.max(...teksKolom.map((t) => t.y - t.ukuran * 0.3528 * 0.72));
      assert.ok(g.y > labelBawah, `${label}: menimpa label`);
      assert.ok(g.y + g.h <= namaAtas + 1e-6, `${label}: menimpa nama`);
      periksaGambar(h.gambar, label);
    }
  }
});

test("susunHalaman: tanda tangan kepala sekolah di kolom kepala sekolah, dua tanda tangan tidak bertumpuk", () => {
  const m = masukanFixture("telkom-sintetis");
  for (const wali of [m.kelas.wali_kelas_nama, "Wali Pertama, S.Pd; Wali Kedua, S.Pd"]) {
    const isi = isiPdf({ ...m, kelas: { ...m.kelas, wali_kelas_nama: wali } });
    for (const ukuran of [{ lebar: 2000, tinggi: 100 }, { lebar: 100, tinggi: 900 }, { lebar: 660, tinggi: 240 }]) {
      const h = susunHalaman(isi, ukurPalsu, { ttd: { lebar: 660, tinggi: 240 }, ttdKepsek: ukuran });
      const label = `${wali}, ${ukuran.lebar}x${ukuran.tinggi}`;
      assert.deepEqual(h.luber, [], label);
      const ttd = h.gambar.filter((g) => g.jenis === "ttd");
      assert.deepEqual(ttd.map((g) => g.sumber).sort(), ["kepsek", "walas"], label);
      const kartu = h.gambar.filter((k) => k.jenis === "kotak" && k.garis && k.y > 230).sort((a, b) => a.x - b.x);
      const kolomKepsek = kartu.at(-1);
      const g = ttd.find((x) => x.sumber === "kepsek");
      assert.ok(Math.abs(g.w / g.h - ukuran.lebar / ukuran.tinggi) < 1e-6, `${label}: rasio berubah`);
      assert.ok(g.x >= kolomKepsek.x + 3 - 1e-6 && g.x + g.w <= kolomKepsek.x + kolomKepsek.w - 3 + 1e-6, `${label}: keluar kolom kepala sekolah`);
      assert.ok(g.y >= kolomKepsek.y && g.y + g.h <= kolomKepsek.y + kolomKepsek.h, `${label}: keluar atas/bawah`);
      periksaGambar(h.gambar, label);
    }
    const hanyaKepsek = susunHalaman(isi, ukurPalsu, { ttdKepsek: { lebar: 660, tinggi: 240 } }).gambar.filter((g) => g.jenis === "ttd");
    assert.deepEqual(hanyaKepsek.map((g) => g.sumber), ["kepsek"]);
  }
});
