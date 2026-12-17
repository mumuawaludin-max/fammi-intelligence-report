// Uji Excel username dan PIN wali kelas (K33): baris pertama peringatan RAHASIA, PIN tetap teks.
import { test } from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { namaBerkasPin, PERINGATAN_RAHASIA, susunBukuKerjaPin } from "./eksporPin.js";

test("buku kerja PIN: peringatan di baris 1, kepala di baris 3, PIN teks dengan nol di depan", async () => {
  const wb = susunBukuKerjaPin(ExcelJS, {
    baris: [{ nama: "Wali Fiktif, S.Pd.", kelas: ["Kelas 7A", "Kelas 7B"], username: "smpcn.wali-fiktif", pin: "012345" }],
    sekolah: "SMP Contoh", periode: "Januari 2027",
  });
  const buf = await wb.xlsx.writeBuffer();
  const baca = new ExcelJS.Workbook();
  await baca.xlsx.load(buf);
  const ws = baca.worksheets[0];
  assert.equal(ws.getCell("A1").value, PERINGATAN_RAHASIA);
  assert.match(String(ws.getCell("A1").value), /^RAHASIA/);
  assert.equal(ws.getCell("A2").value, "SMP Contoh · Januari 2027");
  assert.deepEqual(ws.getRow(3).values.slice(1), ["Wali kelas", "Kelas", "Username", "PIN"]);
  assert.deepEqual(ws.getRow(4).values.slice(1), ["Wali Fiktif, S.Pd.", "Kelas 7A, Kelas 7B", "smpcn.wali-fiktif", "012345"]);
});

test("nama berkas PIN tanpa karakter terlarang", () => {
  assert.equal(namaBerkasPin("SMA/Telkom: Bandung", "November 2026"), "PIN wali kelas SMA Telkom Bandung November 2026.xlsx");
  assert.equal(namaBerkasPin("", ""), "PIN wali kelas.xlsx");
});

test("Excel PIN kepala sekolah memakai label kepala sekolah, bukan wali kelas", async () => {
  const wb = susunBukuKerjaPin(ExcelJS, { baris: [{ nama: "Kepala Uji", kelas: [], username: "uji.kepsek", pin: "012345" }], jenis: "kepala sekolah" });
  const ws = wb.worksheets[0];
  assert.equal(ws.name, "Akun kepala sekolah");
  assert.match(ws.getCell("A1").value, /PIN kepala sekolah/);
  assert.equal(ws.getCell("A3").value, "Kepala sekolah");
  assert.equal(ws.getCell("D4").value, "012345");
  assert.equal(namaBerkasPin("SMA Uji", "", "kepala sekolah"), "PIN kepala sekolah SMA Uji.xlsx");
});
