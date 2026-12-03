import { test } from "node:test";
import assert from "node:assert/strict";
import { awalKeluarga, keluargaReducer, lihat, persenWarga } from "../gim/gimAturan.js";
import { MISI_GIM, WARGA } from "../gim/gimData.js";
import { ANAK_2B } from "../bersama/heart.js";
import {
  STUDI_KASUS,
  dariAplikasi,
  kalimatGerakan,
  kelas2B,
  misiMingguIni,
  misiPerAspek,
  pantauMisiDunia,
  ringkasGerakan,
  rutinRaka,
} from "./gerakanData.js";

test("angka gerakan di dasbor sama dengan yang dilihat keluarga di gim", () => {
  const kel = awalKeluarga();
  const g = ringkasGerakan(kel);
  const w = persenWarga(lihat(kel, "ortu"));
  assert.equal(g.siswa.n, w.nSiswa);
  assert.equal(g.ortu.n, w.nOrtu);
  assert.equal(g.siswa.dari, WARGA.siswa);
  assert.equal(g.total, 8);
  assert.equal(g.skin, "redup");
  assert.match(kalimatGerakan(g), /tempat masih berkabut/);
});

test("syarat 80% dihitung dari ambang gim", () => {
  const kel = awalKeluarga();
  const g = ringkasGerakan(kel);
  assert.equal(g.siswa.target, Math.ceil(WARGA.siswa * 0.8));
  assert.equal(g.siswa.kurang, g.siswa.target - g.siswa.n);
  assert.equal(g.siswa.cukup, false);
});

test("misi personal remaja dan checklist rumah ikut menggeser angka sekolah", () => {
  const kel = awalKeluarga();
  const awal = misiMingguIni({ keluarga: kel });
  const rutin = rutinRaka();
  const sesudah = misiMingguIni({ keluarga: kel, misiRemaja: { m1: true, m2: true }, centang: { [rutin[0].id]: true } });
  assert.equal(sesudah.siswa.selesai, awal.siswa.selesai + 2);
  assert.equal(sesudah.ortu.selesai, awal.ortu.selesai + 1);
});

test("Misi Sekolah PROTEKSI Ibu Dewi terhitung di angka orang tua", () => {
  let kel = awalKeluarga();
  const awal = misiMingguIni({ keluarga: kel }).ortu.dunia;
  kel = keluargaReducer(kel, { jenis: "misiSelesai", id: "praktik-bekal", oleh: "ortu" });
  assert.equal(misiMingguIni({ keluarga: kel }).ortu.dunia, awal + 1);
});

test("aspek yang paling jarang diselesaikan ada di atas", () => {
  const baris = misiPerAspek({});
  assert.equal(baris.length, 5);
  for (let i = 1; i < baris.length; i += 1) assert.ok(baris[i - 1].persen <= baris[i].persen);
});

test("studi kasus memakai id dan pilihan yang sama dengan misi gim", () => {
  for (const s of STUDI_KASUS) {
    const m = MISI_GIM.find((x) => x.id === s.id);
    assert.ok(m, s.id);
    assert.deepEqual(Object.keys(s.pilihan).sort(), m.pilihan.map((p) => p.id).sort());
    assert.ok(m.pilihan.some((p) => p.tepat));
  }
});

test("kelas 2B: centang checklist rumah membuat Ibu Dewi terhitung ikut", () => {
  const kel = awalKeluarga();
  const rutin = rutinRaka();
  const tanpa = kelas2B({ keluarga: kel, centang: {} });
  const dengan = kelas2B({ keluarga: kel, centang: { [rutin[0].id]: true } });
  assert.ok(tanpa.belum.includes("Raka Pratama"));
  assert.ok(!dengan.belum.includes("Raka Pratama"));
  assert.equal(dengan.ortu.n, tanpa.ortu.n + 1);
  assert.equal(tanpa.ortu.dari, ANAK_2B.length);
});

test("laporan dari aplikasi keluarga dikenali dari sumbernya", () => {
  assert.ok(dariAplikasi("Ibu Dewi (orang tua) · Lapor Aman"));
  assert.ok(dariAplikasi("Kirana Putri (remaja) · aplikasi remaja"));
  assert.ok(!dariAplikasi("Wali kelas 4A (Bu Fitri)"));
});

test("pemantauan Misi Sekolah PROTEKSI: semua misi tiap profil, total sama dengan kartu misi", () => {
  const kel = awalKeluarga();
  for (const [k, profil] of [["siswa", "remaja"], ["ortu", "ortu"]]) {
    const p = pantauMisiDunia(kel, k);
    assert.equal(p.baris.length, MISI_GIM.filter((m) => m.profil === profil).length);
    assert.equal(p.total, misiMingguIni({ keluarga: kel })[k].dunia);
    assert.equal(p.tren.at(-1).n, p.total);
    for (let i = 1; i < p.baris.length; i += 1) assert.ok(p.baris[i - 1].persen <= p.baris[i].persen);
  }
});

test("pemantauan tidak memuat nama anak keluarga contoh", () => {
  const kel = awalKeluarga();
  const judul = [...pantauMisiDunia(kel, "siswa").baris, ...pantauMisiDunia(kel, "ortu").baris].map((b) => b.judul).join(" ");
  assert.doesNotMatch(judul, /Raka|Kirana|Nia/);
});

test("studi kasus di pemantauan sama dengan sebaran jawaban studi kasus", () => {
  const p = pantauMisiDunia(awalKeluarga(), "ortu");
  for (const s of STUDI_KASUS) {
    const total = Object.values(s.pilihan).reduce((n, x) => n + x, 0);
    assert.equal(p.baris.find((b) => b.id === s.id).selesai, total);
  }
});

test("misi yang diselesaikan Ibu Dewi menambah angka sekolah dan kelas 2B", () => {
  let kel = awalKeluarga();
  const sekolah = pantauMisiDunia(kel, "ortu").baris.find((b) => b.id === "praktik-bekal").selesai;
  const kelas = pantauMisiDunia(kel, "ortu", "2B").baris.find((b) => b.id === "praktik-bekal").selesai;
  kel = keluargaReducer(kel, { jenis: "misiSelesai", id: "praktik-bekal", oleh: "ortu" });
  assert.equal(pantauMisiDunia(kel, "ortu").baris.find((b) => b.id === "praktik-bekal").selesai, sekolah + 1);
  const p2b = pantauMisiDunia(kel, "ortu", "2B");
  assert.equal(p2b.baris.find((b) => b.id === "praktik-bekal").selesai, kelas + 1);
  assert.equal(p2b.dari, ANAK_2B.length);
  assert.equal(p2b.tren, null);
});

test("pesan grup WhatsApp berformat dan tidak menyebut nama siapa pun", async () => {
  const { pesanGrupWalas, pesanGrupKepsek } = await import("./gerakanData.js");
  const kel = awalKeluarga();
  const k = kelas2B({ keluarga: kel, centang: {} });
  const walas = pesanGrupWalas(k, pantauMisiDunia(kel, "ortu", "2B"));
  const kepsek = pesanGrupKepsek(ringkasGerakan(kel));
  for (const p of [walas, kepsek]) {
    assert.match(p.split("\n")[0], /^\*Gerakan Sekolah PROTEKSI/);
    assert.ok(p.includes("\n\n"), "bagian dipisah baris kosong");
    assert.doesNotMatch(p, /\p{Extended_Pictographic}/u);
    for (const a of ANAK_2B) assert.ok(!p.includes(a.nama.split(" ")[0] + " "), a.nama);
    assert.doesNotMatch(p, /Raka|Kirana|Dewi/);
  }
  assert.ok(walas.includes(`*${k.ortu.n} dari ${k.ortu.dari} keluarga*`));
  assert.match(walas, /^1\. /m);
});
