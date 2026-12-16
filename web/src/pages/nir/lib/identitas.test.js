import test from "node:test";
import assert from "node:assert/strict";
import { cocokkanIdentitas, keputusanBaruMassal, skorMirip, terapkanKeputusan } from "./identitas.js";
import { bangunDataset } from "./dataset.js";
import { adaIsu } from "./isu.js";
import { bacaJson, selisih, sumberDariMasukan } from "./__uji__/bantu.js";

const p2 = bacaJson("telkom-sintetis-p2.hasil.json");
const telkom = bacaJson(p2.masukan.template);
const datasetP2 = bangunDataset(sumberDariMasukan(p2.masukan), telkom, p2.masukan.opsi);

test("fixture periode 2: dataset sesuai harapan", () => {
  const h = p2.dataset;
  const beda = [...selisih(h.periode, datasetP2.periode, "periode"), ...selisih(h.kelas, datasetP2.kelas, "kelas")];
  for (const s of h.siswa) beda.push(...selisih(s, datasetP2.siswa.find((x) => x.kunci_sumber === s.kunci_sumber), s.kunci_sumber));
  assert.deepEqual(beda, []);
});

test("fixture periode 2: ejaan berubah, pindah kelas, siswa hilang, siswa baru (kasus 23 sampai 25)", () => {
  const h = p2.identitas;
  const hasil = cocokkanIdentitas(datasetP2.siswa, p2.registri, { urutan_jenjang: telkom.sumber.jenjang.urutan });
  const ringkas = (daftar) => daftar.map((c) => ({ kunci_sumber: c.kunci_sumber, murid_id: c.murid_id, cara: c.cara }))
    .sort((a, b) => (a.kunci_sumber < b.kunci_sumber ? -1 : 1));
  assert.deepEqual(ringkas(hasil.cocok), ringkas(h.cocok));
  assert.deepEqual(hasil.antrian.map((a) => a.kunci_sumber).sort(), h.antrian.map((a) => a.kunci_sumber).sort());
  for (const a of h.antrian) {
    const butir = hasil.antrian.find((x) => x.kunci_sumber === a.kunci_sumber);
    assert.equal(butir.nama, a.nama);
    assert.equal(butir.kelas_kunci, a.kelas_kunci);
    if (a.usulan_pertama) assert.equal(butir.usulan[0]?.murid_id, a.usulan_pertama, a.kunci_sumber);
  }
  assert.deepEqual(hasil.baru, h.baru);
  for (const p of h.peringatan_wajib_ada) assert.ok(adaIsu(hasil.peringatan, p), p);
  assert.deepEqual(hasil.hilang.map((m) => m.murid_id), ["m08"]);
});

test("aksi massal jadikan siswa baru lalu konfirmasi usulan", () => {
  const hasil = cocokkanIdentitas(datasetP2.siswa, p2.registri);
  const massal = keputusanBaruMassal(hasil);
  assert.deepEqual(massal, [{ kunci_sumber: "X|10|WULAN SEKARSARI", murid_id: null }]);
  const keputusan = [...massal, ...hasil.antrian.filter((a) => a.usulan.length).map((a) => ({ kunci_sumber: a.kunci_sumber, murid_id: a.usulan[0].murid_id }))];
  let n = 0;
  const t = terapkanKeputusan(hasil, keputusan, () => `baru-${++n}`);
  assert.equal(t.sisa_antrian, 0);
  assert.equal(Object.keys(t.peta).length, datasetP2.siswa.length);
  assert.deepEqual(t.murid_baru, [{ id: "baru-1", kunci_nama: "WULAN SEKARSARI", nama: "Wulan Sekarsari" }]);
  const alias = t.alias_baru.filter((a) => a.cara === "konfirmasi_admin").map((a) => `${a.murid_id}:${a.kunci_nama}`).sort();
  assert.deepEqual(alias, ["m03:BUDI S HARTONO", "m05:NAYARA PUTRI"]);
  assert.ok(t.murid_ubah_nama.some((m) => m.id === "m05" && m.nama === "Nayara Putri"));
  assert.equal(new Set(Object.values(t.peta)).size, datasetP2.siswa.length, "satu murid satu siswa");
});

test("keputusan yang belum lengkap menyisakan antrian, murid tidak dipakai dua kali", () => {
  const hasil = cocokkanIdentitas(datasetP2.siswa, p2.registri);
  const t = terapkanKeputusan(hasil, [
    { kunci_sumber: "X|1|BUDI S HARTONO", murid_id: "m01" },
  ]);
  assert.equal(t.peta["X|1|BUDI S HARTONO"], undefined, "m01 sudah cocok otomatis dengan siswa lain");
  assert.deepEqual(t.ditolak, [{ kunci_sumber: "X|1|BUDI S HARTONO", murid_id: "m01", kode: "murid_sudah_dipakai" }]);
  assert.equal(t.sisa_antrian, 3);
});

// Registri sintetis untuk kasus di luar fixture.
const siswa = (kelas, nama, jenjang) => ({ kunci_sumber: `${kelas}|${nama}`, kelas_kunci: kelas, nama, jenjang });
const murid = (id, kunci_nama, kelas_terakhir, lain = {}) => ({ id, kunci_nama, nama: kunci_nama, aktif: true, kelas_terakhir, punya_periode: true, ...lain });

test("kembar: dua siswa bernama sama tidak pernah dicocokkan otomatis", () => {
  const reg = { ada_periode_terbit: true, murid: [murid("a", "RARA REKAAN", "X|1"), murid("b", "RARA REKAAN", "X|2")], alias: [] };
  const hasil = cocokkanIdentitas([siswa("XI|MIGEO|1", "RARA REKAAN", "XI"), siswa("XI|MISOS|2", "RARA REKAAN", "XI")], reg, { urutan_jenjang: ["X", "XI", "XII"] });
  assert.equal(hasil.cocok.length, 0);
  assert.equal(hasil.antrian.length, 2);
  for (const a of hasil.antrian) {
    assert.ok(a.alasan.includes("lebih_dari_satu_calon"));
    assert.deepEqual(a.usulan.map((u) => u.murid_id).sort(), ["a", "b"]);
  }
  const satu = cocokkanIdentitas([siswa("X|1", "RARA REKAAN", "X")], reg);
  assert.equal(satu.cocok.length, 0, "satu siswa, dua murid bernama sama");
});

test("alias tersimpan dipakai ulang", () => {
  const reg = { ada_periode_terbit: true, murid: [murid("m1", "NAYARA", "X|1")], alias: [{ murid_id: "m1", kunci_nama: "NAYARA PUTRI" }] };
  const hasil = cocokkanIdentitas([siswa("X|1", "NAYARA PUTRI", "X")], reg);
  assert.deepEqual(hasil.cocok.map((c) => [c.murid_id, c.cara]), [["m1", "alias"]]);
  assert.equal(hasil.antrian.length, 0);
});

test("alias yang bentrok dengan nama persis siswa lain: murid yang sudah cocok tidak diusulkan lagi", () => {
  // m2 menyimpan alias yang sama dengan nama persis m1.
  const reg = {
    ada_periode_terbit: true,
    murid: [murid("m1", "RARA REKAAN", "X|1"), murid("m2", "BAGUS CONTOH", "X|1")],
    alias: [{ murid_id: "m2", kunci_nama: "RARA REKAAN" }],
  };
  const hasil = cocokkanIdentitas([siswa("X|1", "RARA REKAAN", "X"), siswa("X|1", "BAGUS CONTOH", "X")], reg);
  assert.deepEqual(hasil.cocok.map((c) => [c.kunci_sumber, c.murid_id]), [["X|1|BAGUS CONTOH", "m2"]]);
  assert.equal(hasil.antrian.length, 1);
  const a = hasil.antrian[0];
  assert.equal(a.kunci_sumber, "X|1|RARA REKAAN");
  assert.ok(a.alasan.includes("lebih_dari_satu_calon"));
  assert.equal(a.alasan.includes("calon_sudah_dipakai"), false);
  assert.deepEqual(a.usulan.map((u) => u.murid_id), ["m1"]);
  assert.equal(hasil.hilang.length, 0);
});

test("semua calon sudah dipakai di tahap 1: tanpa usulan, alasan calon_sudah_dipakai", () => {
  // m1 dicocokkan lewat alias; siswa kedua bernama persis m1 tidak boleh mendapat m1 lagi.
  const reg = { ada_periode_terbit: true, murid: [murid("m1", "RARA REKAAN", "X|1")], alias: [{ murid_id: "m1", kunci_nama: "RARA R" }] };
  const hasil = cocokkanIdentitas([siswa("X|1", "RARA R", "X"), siswa("X|2", "RARA REKAAN", "X")], reg);
  assert.deepEqual(hasil.cocok.map((c) => [c.murid_id, c.cara]), [["m1", "alias"]]);
  assert.equal(hasil.antrian.length, 1);
  const a = hasil.antrian[0];
  assert.deepEqual(a.usulan, []);
  assert.ok(a.alasan.includes("lebih_dari_satu_calon"));
  assert.ok(a.alasan.includes("calon_sudah_dipakai"));
  assert.equal(a.alasan.includes("tanpa_calon"), false);
  const t = terapkanKeputusan(hasil, keputusanBaruMassal(hasil), () => "id-baru");
  assert.equal(t.peta["X|2|RARA REKAAN"], "id-baru");
  assert.equal(t.peta["X|1|RARA R"], "m1");
});

test("jenjang naik satu tingkat: cocok otomatis dengan peringatan pindah kelas", () => {
  const reg = { ada_periode_terbit: true, murid: [murid("m1", "GALIH RAMADHAN", "X|3")], alias: [] };
  const hasil = cocokkanIdentitas([siswa("XI|MIGEO|1", "GALIH RAMADHAN", "XI")], reg, { urutan_jenjang: ["X", "XI", "XII"] });
  assert.deepEqual(hasil.cocok.map((c) => c.cara), ["pindah_kelas"]);
  assert.ok(adaIsu(hasil.peringatan, "pindah_kelas:m1"));
});

test("petunjuk jenjang naik mengutamakan calon dari jenjang sebelumnya", () => {
  // Ejaan baru sama jauhnya dari kedua calon; calon dari X (satu tingkat di bawah) diutamakan.
  const reg = {
    ada_periode_terbit: true,
    murid: [murid("dari-xii", "BUDI SANTOSO", "XII|MIGEO|1"), murid("dari-x", "BUDI SANTOSO", "X|2")],
    alias: [],
  };
  const hasil = cocokkanIdentitas([siswa("XI|MIGEO|1", "BUDI SANTOSA", "XI")], reg, { urutan_jenjang: ["X", "XI", "XII"] });
  assert.equal(hasil.antrian[0].usulan[0].murid_id, "dari-x");
  assert.ok(hasil.antrian[0].alasan.includes("ejaan_mirip"));
});

test("nama satu kata selalu dikonfirmasi bila tidak cocok persis", () => {
  const reg = { ada_periode_terbit: true, murid: [murid("m1", "NAYARA PUTRI", "X|1")], alias: [] };
  const hasil = cocokkanIdentitas([siswa("X|1", "NAYARA", "X")], reg);
  assert.equal(hasil.cocok.length, 0);
  assert.ok(hasil.antrian[0].alasan.includes("nama_satu_kata"));
  assert.equal(hasil.antrian[0].usulan[0].murid_id, "m1");
});

test("sekolah tanpa periode terbit: siswa tanpa calon langsung baru", () => {
  const hasil = cocokkanIdentitas([siswa("X|1", "RARA REKAAN", "X")], { ada_periode_terbit: false, murid: [], alias: [] });
  assert.deepEqual(hasil.baru.map((b) => b.kunci_sumber), ["X|1|RARA REKAAN"]);
  assert.equal(hasil.antrian.length, 0);
  const t = terapkanKeputusan(hasil, [], () => "id-1");
  assert.deepEqual(t.peta, { "X|1|RARA REKAAN": "id-1" });
  assert.equal(t.sisa_antrian, 0);
});

test("murid nonaktif yang muncul lagi diberi peringatan, yang tidak muncul tidak", () => {
  const reg = { ada_periode_terbit: true, murid: [murid("m1", "RARA REKAAN", "X|1", { aktif: false }), murid("m2", "BAGUS CONTOH", "X|1", { aktif: false })], alias: [] };
  const hasil = cocokkanIdentitas([siswa("X|1", "RARA REKAAN", "X")], reg);
  assert.ok(adaIsu(hasil.peringatan, "murid_nonaktif_muncul:m1"));
  assert.equal(adaIsu(hasil.peringatan, "murid_tidak_muncul:m2"), false);
});

test("murid tanpa periode (belum pernah terbit) tidak dipakai sebagai calon", () => {
  const reg = { ada_periode_terbit: true, murid: [murid("m1", "RARA REKAAN", "X|1", { punya_periode: false })], alias: [] };
  const hasil = cocokkanIdentitas([siswa("X|1", "RARA REKAAN", "X")], reg);
  assert.equal(hasil.cocok.length, 0);
  assert.ok(hasil.antrian[0].alasan.includes("tanpa_calon"));
});

test("skor kemiripan: tanda baca dan spasi dekat, nama lain jauh", () => {
  assert.ok(skorMirip("BUDI S. HARTONO", "BUDI S HARTONO") >= 0.9);
  assert.ok(skorMirip("NAYARA", "NAYARA PUTRI") >= 0.6);
  assert.ok(skorMirip("RARA REKAAN", "GALIH RAMADHAN") < 0.6);
});

test("keputusan dengan murid asing, murid yatim, atau butir tak dikenal ditolak dengan kodenya", () => {
  const reg = {
    ada_periode_terbit: true,
    murid: [murid("m1", "BUDI SANTOSO", "X|1"), murid("yatim", "BUDI SANTOSA", "X|1", { punya_periode: false })],
    alias: [],
  };
  const hasil = cocokkanIdentitas([siswa("X|1", "BUDI SANTOSA", "X"), siswa("X|1", "RARA REKAAN", "X")], reg);
  assert.equal(hasil.antrian.length, 2);
  const t = terapkanKeputusan(hasil, [
    { kunci_sumber: "X|1|BUDI SANTOSA", murid_id: "m-asing" },
    { kunci_sumber: "X|1|RARA REKAAN", murid_id: "yatim" },
    { kunci_sumber: "X|9|TIDAK ADA", murid_id: "m1" },
  ]);
  assert.deepEqual(t.ditolak.map((d) => [d.murid_id, d.kode]), [
    ["m-asing", "murid_tak_dikenal"],
    ["yatim", "murid_tak_dikenal"],
    ["m1", "butir_tak_dikenal"],
  ]);
  assert.deepEqual(t.peta, {});
  assert.equal(t.sisa_antrian, 2);
});

test("murid registri di luar usulan diterima dan ditandai, skor usulan tidak lebih dari 1", () => {
  const reg = {
    ada_periode_terbit: true,
    murid: [murid("a", "RARA REKAAN", "X|1"), murid("b", "RARA REKAAN", "X|2"), murid("c", "GALIH RAMADHAN", "X|3")],
    alias: [],
  };
  const hasil = cocokkanIdentitas([siswa("XI|MIGEO|1", "RARA REKAAN", "XI"), siswa("XI|MIGEO|1", "WULAN BARU", "XI")], reg, { urutan_jenjang: ["X", "XI", "XII"] });
  const kembar = hasil.antrian.find((x) => x.kunci_sumber === "XI|MIGEO|1|RARA REKAAN");
  assert.ok(kembar.usulan.every((u) => u.skor <= 1), JSON.stringify(kembar.usulan));
  const t = terapkanKeputusan(hasil, [
    { kunci_sumber: "XI|MIGEO|1|RARA REKAAN", murid_id: "a" },
    { kunci_sumber: "XI|MIGEO|1|WULAN BARU", murid_id: "c" },
  ]);
  assert.deepEqual(t.ditolak, []);
  assert.equal(t.sisa_antrian, 0);
  assert.equal(t.keputusan.find((k) => k.murid_id === "c").di_luar_usulan, true);
  assert.equal("di_luar_usulan" in t.keputusan.find((k) => k.murid_id === "a"), false);
});
