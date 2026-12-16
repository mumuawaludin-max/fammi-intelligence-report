import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { catatanMasterDibuang, saringMasterPratinjau, statusMaster } from "./masterPratinjau.js";
import { buatSupabaseTiruan } from "./supabaseTiruan.js";
import { semaiTiruan } from "./semaiTiruan.js";
import { daftarPerluPerhatian } from "../rapor/raporAlat.js";
import { bangunDataset } from "../lib/dataset.js";
import { bacaMasterTindakLanjut } from "../lib/sumber.js";
import { bacaJson, bacaKelengkapanFixture, sumberDariMasukan } from "../lib/__uji__/bantu.js";

const DIR = import.meta.dirname;
const kunci = (x) => `${x.indikator}|${x.kategori}`;

function bahan(nama) {
  const h = bacaJson(`${nama}.hasil.json`);
  const template = bacaJson(h.masukan.template);
  const dataset = bangunDataset(sumberDariMasukan(h.masukan), template, h.masukan.opsi);
  const mentah = bacaJson(h.masukan.tindak_lanjut);
  const master = mentah[0]?.indikator ? mentah : bacaMasterTindakLanjut(mentah, template).baris;
  return { template, dataset, master, kelengkapan: bacaKelengkapanFixture(h.masukan.kelengkapan) };
}

test("saringMasterPratinjau: tidak pernah menaikkan status, tidak mengubah masukan", () => {
  const master = [
    { indikator: "A", kategori: "k", status: "disetujui", tahap: ["a"] },
    { indikator: "B", kategori: "k", status: "menunggu_persetujuan", tahap: ["draf b"] },
    { indikator: "C", kategori: "k", status: "ditolak", tahap: ["tolak c"] },
    { indikator: "D", kategori: "k", status: "menunggu_persetujuan", tahap: ["draf d"] },
    { indikator: "D", kategori: "k", status: "disetujui", tahap: ["d"] },
    { indikator: "E", kategori: "k", tahap: ["e"] },
  ];
  const siswa = [
    { nama: "s1", perlu_perhatian: ["A", "B"], tindak_lanjut: [{ indikator: "A", kategori: "k" }, { indikator: "B", kategori: "k" }] },
    { nama: "s2", perlu_perhatian: ["D", "X"], tindak_lanjut: [{ indikator: "D", kategori: "k" }, { indikator: "X", kategori: "k" }] },
  ];
  const dataset = { siswa };
  const salinan = JSON.parse(JSON.stringify({ master, dataset }));
  const h = saringMasterPratinjau({ dataset, master });

  assert.deepEqual(JSON.parse(JSON.stringify({ master, dataset })), salinan, "masukan tidak berubah");
  assert.ok(h.master.every((m) => statusMaster(m) === "disetujui"));
  assert.deepEqual(h.master.map((m) => m.tahap[0]), ["a", "d", "e"]);
  assert.deepEqual(h.dibuang.map((m) => m.status), ["menunggu_persetujuan", "ditolak", "menunggu_persetujuan"]);
  // D punya baris disetujui, jadi kuncinya tetap; X tanpa master sama sekali tetap supaya terbit menolak.
  assert.deepEqual(h.kunci_dilepas, ["B|k", "C|k"]);
  assert.equal(h.siswa_terdampak, 1);
  assert.deepEqual(h.dataset.siswa[0].tindak_lanjut.map(kunci), ["A|k"]);
  assert.deepEqual(h.dataset.siswa[0].perlu_perhatian, ["A", "B"], "indikator tetap perlu perhatian");
  assert.equal(h.dataset.siswa[1], siswa[1], "siswa tak terdampak tidak disalin");

  assert.match(catatanMasterDibuang(h, "variasi B"), /^3 baris master tindak lanjut variasi B sengaja tidak ikut karena belum disetujui\. 1 siswa/);
  assert.equal(catatanMasterDibuang(saringMasterPratinjau({ dataset, master: [master[0]] })), null);
});

for (const nama of ["telkom-sintetis", "variasi-a", "variasi-b"]) {
  test(`${nama}: pratinjau terbit hanya dengan master disetujui, teks yang belum disetujui tidak tampil di rapor`, async () => {
    const b = bahan(nama);
    const s = saringMasterPratinjau({ dataset: b.dataset, master: b.master });
    let detik = 0;
    const klien = buatSupabaseTiruan({ sekarang: () => new Date(Date.UTC(2026, 11, 16, 1, 0, 0) + detik++ * 1000).toISOString() });
    // Alur sama dengan SemaiPreview.js: dataset dan master hasil saringan, terbit wajib lolos.
    const hasil = await semaiTiruan(klien, {
      school_id: "SMA-PRATINJAU", sekolah: { kode_akun: "uji" }, template: b.template, dataset: s.dataset,
      kelengkapan: b.kelengkapan, master: s.master, kode: "2026-11", tanggal_acuan: "2026-11-30",
    });
    const t = klien.tiruan;
    assert.equal(t.baca("nir_periode").find((p) => p.id === hasil.periode_id).status, "terbit");
    assert.ok(t.baca("nir_tindak_lanjut").every((x) => x.status === "disetujui"), "tidak ada master belum disetujui yang ditanam");

    const teksSetuju = new Set(s.master.flatMap((m) => m.tahap));
    const teksTerlarang = s.dibuang.flatMap((m) => m.tahap).filter((x) => !teksSetuju.has(x));
    if (nama === "variasi-b") {
      assert.ok(teksTerlarang.length > 0, "fixture variasi B punya master belum disetujui yang dipakai siswa");
      assert.ok(s.siswa_terdampak > 0);
      assert.match(catatanMasterDibuang(s, "variasi B"), /belum disetujui/);
    }

    let butirDilepas = 0;
    for (const sw of s.dataset.siswa) {
      const r = await klien.rpc("nir_rapor_publik", { p_token: hasil.murid[sw.kunci_sumber].token });
      assert.equal(r.error, null);
      assert.equal(r.data.ok, true);
      const json = JSON.stringify(r.data);
      for (const x of teksTerlarang) assert.ok(!json.includes(x), `${sw.kunci_sumber}: ${x}`);
      const p = { ...r.data.periode[0], id: "p" };
      const pp = daftarPerluPerhatian(p);
      const dilepas = new Set(s.kunci_dilepas);
      for (const butir of pp) {
        if (!dilepas.has(`${butir.kode}|${butir.kategori}`)) continue;
        butirDilepas += 1;
        assert.equal(butir.tahap, null, `${sw.kunci_sumber} ${butir.kode}`);
      }
      // Indikator yang kuncinya dilepas tetap perlu perhatian di rapor; hanya tahapnya yang hilang.
      const asal = b.dataset.siswa.find((x) => x.kunci_sumber === sw.kunci_sumber);
      assert.deepEqual(p.siswa.perlu_perhatian, asal.perlu_perhatian);
    }
    if (nama === "variasi-b") assert.ok(butirDilepas > 0, "siswa variasi B tampil tanpa tahap yang belum disetujui");
  });
}

test("SemaiPreview tidak mengubah status master dan memakai saringMasterPratinjau", () => {
  const isi = fs.readFileSync(path.join(DIR, "SemaiPreview.js"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(isi, /status\s*:\s*["']disetujui["']/);
  assert.match(isi, /saringMasterPratinjau\(\{ dataset: mentah, master: p\.master \}\)/);
  assert.match(isi, /master: saring\.master/);
});
