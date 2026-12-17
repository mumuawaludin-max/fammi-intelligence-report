import test from "node:test";
import assert from "node:assert/strict";
import { CAKUPAN_KEPSEK, profilKepsekSah, usernameKepsek } from "./kepsekAkun.js";

test("usernameKepsek: dasar lalu berangka", () => {
  assert.equal(usernameKepsek("smatelkombdg"), "smatelkombdg.kepsek");
  assert.equal(usernameKepsek("smatelkombdg", 2), "smatelkombdg.kepsek2");
});

test("profilKepsekSah: hanya WaliKelas sekolah sama dengan cakupan nir:kepsek saja", () => {
  const dasar = { peran: "WaliKelas", school_id: "S1", cakupan: [...CAKUPAN_KEPSEK] };
  assert.equal(profilKepsekSah(dasar, "S1"), true);
  assert.equal(profilKepsekSah(dasar, "S2"), false);
  assert.equal(profilKepsekSah({ ...dasar, peran: "KepalaSekolah" }, "S1"), false);
  assert.equal(profilKepsekSah({ ...dasar, cakupan: ["nir:X-1"] }, "S1"), false);
  assert.equal(profilKepsekSah({ ...dasar, cakupan: ["nir:kepsek", "nir:X-1"] }, "S1"), false);
  assert.equal(profilKepsekSah(null, "S1"), false);
});
