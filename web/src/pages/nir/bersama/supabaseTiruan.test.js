import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buatSupabaseTiruan, samaJsonb } from "./supabaseTiruan.js";
import { ADMIN_TIRUAN, semaiTiruan, slugUsername } from "./semaiTiruan.js";
import { bentukRaporPublik } from "../lib/pratinjau.js";
import { bangunDataset } from "../lib/dataset.js";
import { bacaMasterTindakLanjut, tandaiMasterDisetujui } from "../lib/sumber.js";
import { templateTampil } from "../lib/template.js";
import { bacaJson, bacaKelengkapanFixture, sumberDariMasukan } from "../lib/__uji__/bantu.js";

const SEKOLAH = "SMA-TIRUAN";
const ASAL_LOGO = "https://hypzmczwpigkyomzgjdb.supabase.co/storage/v1/object/public/school-logos/";

function bahan(nama) {
  const h = bacaJson(`${nama}.hasil.json`);
  const template = bacaJson(h.masukan.template);
  const dataset = bangunDataset(sumberDariMasukan(h.masukan), template, h.masukan.opsi);
  const mentah = bacaJson(h.masukan.tindak_lanjut);
  // Fixture variasi sudah berbentuk baris master; fixture telkom berbentuk baris xlsx dan
  // disetujui saat diunggah (sama dengan semaiTiruan dan layar Master Tindak Lanjut).
  const master = mentah[0]?.indikator ? mentah : tandaiMasterDisetujui(bacaMasterTindakLanjut(mentah, template).baris);
  return { h, template, dataset, master, kelengkapan: bacaKelengkapanFixture(h.masukan.kelengkapan) };
}

let detik = 0;
const jam = () => new Date(Date.UTC(2026, 11, 16, 1, 0, 0) + detik++ * 1000).toISOString();

async function siap(nama = "telkom-sintetis", opsi = {}) {
  const b = bahan(nama);
  const klien = buatSupabaseTiruan({ sekarang: jam, ...opsi.klien });
  const hasil = await semaiTiruan(klien, {
    school_id: SEKOLAH,
    sekolah: { kode_akun: "smat", logo_url: `${ASAL_LOGO}SMA-TIRUAN/logo.png` },
    template: b.template, dataset: b.dataset, kelengkapan: b.kelengkapan, master: b.master,
    kode: "2026-11", tanggal_acuan: "2026-11-30", terbit: opsi.terbit,
  });
  return { ...b, klien, hasil };
}

function galatNir(r, kode) {
  assert.equal(r.data, null);
  assert.equal(r.error?.code, "P0001", JSON.stringify(r.error));
  assert.equal(r.error.message, `nir:${kode}`);
  return r.error;
}

// ── Semai dan rapor publik ──────────────────────────────────────────────────────────────────

test("semai lewat alur CMS lalu nir_rapor_publik sama dengan bentukRaporPublik", async () => {
  const { klien, hasil, dataset, master, kelengkapan } = await siap();
  assert.equal(Object.keys(hasil.murid).length, dataset.siswa.length);
  assert.equal(hasil.walas.length, dataset.kelas.length);
  assert.deepEqual(hasil.periksa.penghalang.map((x) => x.kode), ["kelas_tanpa_akun"]);
  for (const s of dataset.siswa) {
    const { token } = hasil.murid[s.kunci_sumber];
    const r = await klien.rpc("nir_rapor_publik", { p_token: token });
    assert.equal(r.error, null);
    const harap = bentukRaporPublik(dataset, s.kunci_sumber, master, {
      token, kelengkapan, periode_id: hasil.periode_id, kode: "2026-11", tanggal_acuan: "2026-11-30",
      logo_url: `${ASAL_LOGO}SMA-TIRUAN/logo.png`,
    });
    assert.ok(samaJsonb(r.data, harap), `${s.kunci_sumber}\n${JSON.stringify(r.data.periode[0].kelas)}\n${JSON.stringify(harap.periode[0].kelas)}`);
  }
});

test("rapor publik: token salah bentuk, tidak dikenal, nonaktif, dan modul mati memberi jawaban sama", async () => {
  const { klien, hasil, dataset } = await siap();
  const s = dataset.siswa[0];
  const TIDAK = { ok: false, kode: "tidak_berlaku" };
  assert.deepEqual((await klien.rpc("nir_rapor_publik", { p_token: "pendek" })).data, TIDAK);
  assert.deepEqual((await klien.rpc("nir_rapor_publik", { p_token: "AAAAAAAAAAAAAAAAAAAAAA" })).data, TIDAK);
  assert.deepEqual((await klien.rpc("nir_rapor_publik", { p_token: null })).data, TIDAK);

  klien.tiruan.sebagai(ADMIN_TIRUAN);
  assert.equal((await klien.rpc("nir_atur_murid_aktif", { p_murid: hasil.murid[s.kunci_sumber].murid_id, p_aktif: false, p_alasan: "pindah" })).error, null);
  klien.tiruan.sebagai(null);
  assert.deepEqual((await klien.rpc("nir_rapor_publik", { p_token: hasil.murid[s.kunci_sumber].token })).data, TIDAK);

  const lain = hasil.murid[dataset.siswa[1].kunci_sumber].token;
  assert.equal((await klien.rpc("nir_rapor_publik", { p_token: lain })).data.ok, true);
  klien.tiruan.db.school_modules.forEach((m) => { m.aktif = false; });
  assert.deepEqual((await klien.rpc("nir_rapor_publik", { p_token: lain })).data, TIDAK);
});

test("rapor publik: batas laju per klien dan per murid, plus paksaPublik", async () => {
  const { klien, hasil, dataset } = await siap();
  klien.tiruan.aturKlien("klien-a");
  for (let i = 0; i < 20; i++) assert.equal((await klien.rpc("nir_rapor_publik", { p_token: "AAAAAAAAAAAAAAAAAAAAAA" })).data.kode, "tidak_berlaku");
  const token = hasil.murid[dataset.siswa[0].kunci_sumber].token;
  assert.deepEqual((await klien.rpc("nir_rapor_publik", { p_token: token })).data, { ok: false, kode: "batas_laju" });
  klien.tiruan.aturKlien("klien-b");
  for (let i = 0; i < 60; i++) assert.equal((await klien.rpc("nir_rapor_publik", { p_token: token })).data.ok, true);
  assert.deepEqual((await klien.rpc("nir_rapor_publik", { p_token: token })).data, { ok: false, kode: "batas_laju" });
  const t2 = buatSupabaseTiruan({ paksaPublik: "tidak_berlaku" });
  assert.deepEqual((await t2.rpc("nir_rapor_publik", { p_token: token })).data, { ok: false, kode: "tidak_berlaku" });
});

test("rapor publik: periode terbaru dulu, tindak lanjut hanya dari master disetujui", async () => {
  const { klien, hasil, dataset, template, kelengkapan } = await siap();
  const s = dataset.siswa.find((x) => x.tindak_lanjut.length > 0);
  // Periode kedua (lebih baru) dengan semua master dibatalkan jadi menunggu: tidak boleh tampil.
  klien.tiruan.db.nir_tindak_lanjut.forEach((x) => { x.status = "menunggu_persetujuan"; });
  const h2 = await semaiTiruan(klien, { school_id: SEKOLAH, template, dataset, kelengkapan: { ...kelengkapan, periode: { ...kelengkapan.periode, label: "Desember 2026" } }, kode: "2026-12", tanggal_acuan: "2026-12-31", terbit: false });
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  const pk = await klien.rpc("nir_periksa_terbit", { p_periode: h2.periode_id });
  assert.equal(pk.data.boleh, false);
  assert.ok(pk.data.penghalang.some((x) => x.kode === "tindak_lanjut_belum_disetujui"));
  galatNir(await klien.rpc("nir_terbitkan", { p_periode: h2.periode_id }), "terhalang");
  // Lepas penghalang dengan menandai master tidak wajib, lalu terbitkan.
  klien.tiruan.db.nir_periode_admin.find((x) => x.periode_id === h2.periode_id).template.tindak_lanjut.wajib_disetujui = false;
  assert.equal((await klien.rpc("nir_terbitkan", { p_periode: h2.periode_id })).error, null);
  klien.tiruan.sebagai(null);
  const r = await klien.rpc("nir_rapor_publik", { p_token: hasil.murid[s.kunci_sumber].token });
  assert.deepEqual(r.data.periode.map((p) => p.kode), ["2026-12", "2026-11"]);
  assert.deepEqual(r.data.periode[0].tindak_lanjut, {});
  assert.deepEqual(r.data.periode[1].tindak_lanjut, {});
});

test("tren perkembangan: sakelar sekolah, tindak lanjut hanya untuk periode terbaru", async () => {
  const { klien, hasil, dataset, template, kelengkapan } = await siap();
  const s = dataset.siswa.find((x) => x.tindak_lanjut.length > 0);
  const token = hasil.murid[s.kunci_sumber].token;
  const h2 = await semaiTiruan(klien, { school_id: SEKOLAH, template, dataset, kelengkapan: { ...kelengkapan, periode: { ...kelengkapan.periode, label: "Desember 2026" } }, kode: "2026-12", tanggal_acuan: "2026-12-31" });
  assert.ok(h2.periode_id);
  klien.tiruan.sebagai(null);
  const mati = (await klien.rpc("nir_rapor_publik", { p_token: token })).data;
  assert.equal(mati.tren, false);
  assert.ok(Object.keys(mati.periode[1].tindak_lanjut).length > 0, "tanpa tren, periode lama tetap membawa tindak lanjut");

  klien.tiruan.sebagai(ADMIN_TIRUAN);
  assert.equal((await klien.from("nir_sekolah").update({ tren_perkembangan: true }).eq("school_id", SEKOLAH)).error, null);
  klien.tiruan.sebagai(null);
  const nyala = (await klien.rpc("nir_rapor_publik", { p_token: token })).data;
  assert.equal(nyala.tren, true);
  assert.deepEqual(nyala.periode.map((p) => p.kode), ["2026-12", "2026-11"]);
  assert.ok(Object.keys(nyala.periode[0].tindak_lanjut).length > 0);
  assert.deepEqual(nyala.periode[1].tindak_lanjut, {});
});

test("variasi A: terbit, rapor publik sama dengan pratinjau, jumlah tahap dari template", async () => {
  const { klien, hasil, dataset, master, kelengkapan, template } = await siap("variasi-a");
  assert.equal(klien.tiruan.baca("nir_periode")[0].status, "terbit");
  for (const s of dataset.siswa) {
    const { token } = hasil.murid[s.kunci_sumber];
    const r = (await klien.rpc("nir_rapor_publik", { p_token: token })).data;
    const harap = bentukRaporPublik(dataset, s.kunci_sumber, master, {
      token, kelengkapan, periode_id: hasil.periode_id, kode: "2026-11", tanggal_acuan: "2026-11-30",
      logo_url: `${ASAL_LOGO}SMA-TIRUAN/logo.png`,
    });
    assert.ok(samaJsonb(r, harap), s.kunci_sumber);
    for (const tahap of Object.values(r.periode[0].tindak_lanjut)) assert.equal(tahap.length, template.tindak_lanjut.jumlah_tahap);
  }
});

test("variasi B: master menunggu persetujuan menahan terbit dan menyebut kuncinya (A4)", async () => {
  const { klien, hasil, h } = await siap("variasi-b", { terbit: false });
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  const pk = (await klien.rpc("nir_periksa_terbit", { p_periode: hasil.periode_id })).data;
  const belum = pk.penghalang.find((x) => x.kode === "tindak_lanjut_belum_disetujui");
  assert.ok(belum, JSON.stringify(pk.penghalang));
  assert.deepEqual(belum.rincian, h.terbit.kunci_belum_disetujui);
  galatNir(await klien.rpc("nir_terbitkan", { p_periode: hasil.periode_id }), "terhalang");
});

// ── Grant dan RLS ───────────────────────────────────────────────────────────────────────────

test("anon ditolak di semua tabel nir_* dan fungsi admin", async () => {
  const { klien } = await siap();
  klien.tiruan.sebagai(null);
  for (const t of ["nir_template", "nir_sekolah", "nir_periode", "nir_kelas", "nir_murid", "nir_siswa_periode", "nir_tindak_lanjut", "nir_template_wa", "nir_akses_log", "nir_rahasia"]) {
    const r = await klien.from(t).select("*");
    assert.equal(r.error?.code, "42501", t);
  }
  for (const f of ["nir_saya", "nir_mulai_draf", "nir_terbitkan"]) {
    const arg = f === "nir_saya" ? {} : f === "nir_terbitkan" ? { p_periode: ADMIN_TIRUAN.id } : { p_school: "x", p_kode: "x", p_tanggal_acuan: null, p_template_kode: "x", p_template_versi: 1, p_template_tampil: {}, p_periode: {} };
    assert.equal((await klien.rpc(f, arg)).error?.code, "42501", f);
  }
});

test("grant kolom: select * di tabel ber-grant kolom ditolak, daftar kolom eksplisit lolos (K17)", async () => {
  const { klien, hasil } = await siap();
  klien.tiruan.sebagai({ id: hasil.walas[0].profile_id });
  assert.equal((await klien.from("nir_murid").select("*")).error.code, "42501");
  assert.equal((await klien.from("nir_murid").select("id, muat_id")).error.code, "42501");
  assert.equal((await klien.from("nir_periode").select("id, terbit_oleh")).error.code, "42501");
  assert.equal((await klien.from("nir_tindak_lanjut").select("id, catatan_peninjau")).error.code, "42501");
  assert.equal((await klien.from("nir_murid").select("id, nama, token")).error, null);
  assert.equal((await klien.from("nir_murid").select("id, tidak_ada")).error.code, "42703");
  assert.equal((await klien.from("tabel_lain").select("id")).error.code, "PGRST205");
});

test("wali kelas hanya melihat kelas, siswa, dan murid miliknya; tindak lanjut hanya yang disetujui", async () => {
  const { klien, hasil, dataset } = await siap();
  const w = hasil.walas[0];
  klien.tiruan.sebagai({ id: w.profile_id });
  const kelas = (await klien.from("nir_kelas").select("id, label")).data;
  assert.deepEqual(kelas.map((k) => k.id), [w.kelas_id]);
  const sp = (await klien.from("nir_siswa_periode").select("murid_id, kelas_id, nir_murid(nama, token)").order("no")).data;
  const jumlah = dataset.siswa.filter((s) => dataset.kelas.find((k) => k.kelas_kunci === s.kelas_kunci)?.kelas_label === w.label).length;
  assert.equal(sp.length, jumlah);
  assert.ok(sp.every((x) => x.kelas_id === w.kelas_id && x.nir_murid?.token));
  const murid = (await klien.from("nir_murid").select("id")).data;
  assert.equal(murid.length, jumlah);
  const periode = (await klien.from("nir_periode").select("id, status")).data;
  assert.deepEqual(periode, [{ id: hasil.periode_id, status: "terbit" }]);
  const tl = (await klien.from("nir_tindak_lanjut").select("id, status")).data;
  assert.ok(tl.length > 0 && tl.every((x) => x.status === "disetujui"));
  assert.deepEqual((await klien.rpc("nir_saya", {})).data, { walas: true, jumlah_kelas: 1, kepsek: false });
  // Wali kelas tidak bisa menulis tabel lain.
  assert.equal((await klien.from("nir_murid").update({ nama: "X" }).eq("id", murid[0].id).select("id")).data.length, 0);
  assert.equal((await klien.from("nir_kelas").update({ walas_profile_id: null }).eq("id", w.kelas_id)).error.code, "42501");
});

test("pdf_ditahan boleh diubah admin setelah terbit, kolom lain terkunci", async () => {
  const { klien, hasil } = await siap();
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  const sp = klien.tiruan.baca("nir_siswa_periode")[0];
  const ok = await klien.from("nir_siswa_periode").update({ pdf_ditahan: true, alasan_tahan: "manual" }).eq("periode_id", sp.periode_id).eq("murid_id", sp.murid_id).select("pdf_ditahan, alasan_tahan").single();
  assert.deepEqual(ok.data, { pdf_ditahan: true, alasan_tahan: "manual" });
  const cek = await klien.from("nir_siswa_periode").update({ pdf_ditahan: true, alasan_tahan: null }).eq("murid_id", sp.murid_id);
  assert.equal(cek.error.code, "23514");
  const kunci = await klien.from("nir_kelas").update({ label: "Lain" }).eq("periode_id", hasil.periode_id);
  galatNir(kunci, "periode_terbit_terkunci");
  galatNir(await klien.from("nir_periode").delete().eq("id", hasil.periode_id), "periode_terbit_terkunci");
});

test("template WA: walas menyimpan miliknya, placeholder wajib dicek, akun tanpa kelas ditolak", async () => {
  const { klien, hasil } = await siap();
  const w = hasil.walas[0];
  klien.tiruan.sebagai({ id: w.profile_id });
  const isi = "Halo, ini laporan [NAMA_SISWA]: [LINK_LAPORAN]";
  const r = await klien.from("nir_template_wa").upsert({ profile_id: w.profile_id, isi }).select("isi").single();
  assert.equal(r.data.isi, isi);
  const r2 = await klien.from("nir_template_wa").upsert({ profile_id: w.profile_id, isi: "Tanpa placeholder" });
  assert.equal(r2.error.code, "23514");
  const r3 = await klien.from("nir_template_wa").upsert({ profile_id: w.profile_id, isi: `${isi} [PASSWORD]` });
  assert.equal(r3.error.code, "23514");
  const lain = await klien.from("nir_template_wa").upsert({ profile_id: hasil.walas[1].profile_id, isi });
  assert.equal(lain.error.code, "42501");
  klien.tiruan.sebagai({ id: "00000000-0000-4000-8000-0000000000b1", peran: "WaliKelas", school_id: SEKOLAH });
  const tanpa = await klien.from("nir_template_wa").insert({ profile_id: "00000000-0000-4000-8000-0000000000b1", isi });
  assert.equal(tanpa.error.code, "42501");
  assert.deepEqual((await klien.rpc("nir_saya", {})).data, { walas: false, jumlah_kelas: 0, kepsek: false });
});

test("nir_ganti_token: walas untuk muridnya saja, token lama mati", async () => {
  const { klien, hasil, dataset } = await siap();
  const w = hasil.walas[0];
  const milik = dataset.siswa.find((s) => dataset.kelas.find((k) => k.kelas_kunci === s.kelas_kunci)?.kelas_label === w.label);
  const bukan = dataset.siswa.find((s) => dataset.kelas.find((k) => k.kelas_kunci === s.kelas_kunci)?.kelas_label !== w.label);
  const lama = hasil.murid[milik.kunci_sumber];
  klien.tiruan.sebagai({ id: w.profile_id });
  galatNir(await klien.rpc("nir_ganti_token", { p_murid: hasil.murid[bukan.kunci_sumber].murid_id }), "tidak_berizin");
  galatNir(await klien.rpc("nir_ganti_token", { p_murid: "00000000-0000-4000-8000-000000000000" }), "tidak_berizin");
  assert.equal((await klien.rpc("nir_ganti_token", { p_murid: "bukan-uuid" })).error.code, "22P02");
  const r = await klien.rpc("nir_ganti_token", { p_murid: lama.murid_id });
  assert.equal(r.data.ok, true);
  assert.notEqual(r.data.token, lama.token);
  klien.tiruan.sebagai(null);
  assert.equal((await klien.rpc("nir_ganti_token", { p_murid: lama.murid_id })).error.code, "42501");
  assert.equal((await klien.rpc("nir_rapor_publik", { p_token: lama.token })).data.kode, "tidak_berlaku");
  assert.equal((await klien.rpc("nir_rapor_publik", { p_token: r.data.token })).data.ok, true);
});

// ── RPC CMS: kode galat ─────────────────────────────────────────────────────────────────────

test("nir_mulai_draf: urutan kode galat sama dengan migration", async () => {
  const { klien, template, kelengkapan } = await siap();
  const tt = templateTampil(template);
  const dasar = { p_school: SEKOLAH, p_kode: "2027-01", p_tanggal_acuan: "2027-01-31", p_template_kode: template.kode, p_template_versi: template.versi, p_template_tampil: tt, p_periode: kelengkapan.periode };
  klien.tiruan.sebagai({ id: "00000000-0000-4000-8000-0000000000c1", peran: "KepalaSekolah", school_id: SEKOLAH });
  galatNir(await klien.rpc("nir_mulai_draf", dasar), "bukan_admin");
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  const e = galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_periode: null }), "kelengkapan_tidak_sah");
  assert.equal(e.details, "periode");
  for (const k of ["label", "tempat", "tanggal", "kepala_sekolah"]) {
    assert.equal(galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_periode: { ...kelengkapan.periode, [k]: "  " } }), "kelengkapan_tidak_sah").details, k);
  }
  galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_kode: "2027/01" }), "kode_periode_tidak_sah");
  galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_tanggal_acuan: null }), "tanggal_acuan_kosong");
  assert.equal((await klien.rpc("nir_mulai_draf", { ...dasar, p_tanggal_acuan: "31-01-2027" })).error.code, "22007");
  galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_template_tampil: [] }), "template_tidak_sah");
  galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_template_tampil: { ...tt, versi: tt.versi + 1 } }), "template_tidak_sah");
  galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_template_tampil: { ...tt, sumber: {} } }), "template_tidak_sah");
  galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_template_tampil: { ...tt, pesan_wa_bawaan: 5 } }), "template_tidak_sah");
  galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_school: "TIDAK-ADA" }), "sekolah_tidak_ada");
  klien.tiruan.db.nir_template.forEach((x) => { x.status = "arsip"; });
  galatNir(await klien.rpc("nir_mulai_draf", dasar), "template_tidak_aktif");
  klien.tiruan.db.nir_template.forEach((x) => { x.status = "aktif"; });
  galatNir(await klien.rpc("nir_mulai_draf", { ...dasar, p_kode: "2026-11" }), "periode_sudah_terbit");
  const ok = await klien.rpc("nir_mulai_draf", dasar);
  assert.equal(ok.data.ok, true);
  const p = klien.tiruan.baca("nir_periode").find((x) => x.id === ok.data.periode_id);
  assert.equal(p.identitas.logo_url, `${ASAL_LOGO}SMA-TIRUAN/logo.png`);
  // Argumen salah nama: PGRST202, seperti PostgREST.
  assert.equal((await klien.rpc("nir_mulai_draf", { ...dasar, p_lain: 1 })).error.code, "PGRST202");
  assert.equal((await klien.rpc("nir_tidak_ada", {})).error.code, "PGRST202");
});

test("nir_simpan_draf_batch dan nir_tutup_draf: kode galat", async () => {
  const { klien, template, kelengkapan, hasil } = await siap();
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  const m = (await klien.rpc("nir_mulai_draf", { p_school: SEKOLAH, p_kode: "2027-01", p_tanggal_acuan: "2027-01-31", p_template_kode: template.kode, p_template_versi: template.versi, p_template_tampil: templateTampil(template), p_periode: kelengkapan.periode })).data;
  const sb = (jenis, baris, muat = m.muat_id) => klien.rpc("nir_simpan_draf_batch", { p_muat_id: muat, p_jenis: jenis, p_baris: baris });
  galatNir(await sb("lain", [{}]), "jenis_tidak_sah");
  galatNir(await sb("kelas", {}), "batch_tidak_sah");
  galatNir(await sb("kelas", []), "batch_tidak_sah");
  galatNir(await sb("kelas", Array.from({ length: 501 }, () => ({}))), "batch_tidak_sah");
  galatNir(await sb("kelas", [1]), "batch_tidak_sah");
  galatNir(await sb("kelas", [{}], "00000000-0000-4000-8000-000000000000"), "muat_kedaluwarsa");
  assert.equal(galatNir(await sb("kelas", [{ periode_id: hasil.periode_id }]), "kunci_berubah").details, "konteks");
  const kelasLama = klien.tiruan.baca("nir_kelas")[0];
  assert.equal(galatNir(await sb("kelas", [{ id: kelasLama.id, kelas_kunci: kelasLama.kelas_kunci }]), "kunci_berubah").details, "kelas");
  galatNir(await sb("siswa_periode", [{ murid_id: "00000000-0000-4000-8000-000000000000" }]), "murid_tidak_ada");
  const murid = klien.tiruan.baca("nir_murid")[0];
  galatNir(await sb("siswa_periode", [{ murid_id: murid.id, kelas_id: kelasLama.id }]), "kelas_belum_ditulis");
  assert.equal(galatNir(await sb("murid_baru", [{ id: murid.id, kunci_nama: "LAIN" }]), "kunci_berubah").details, "murid");
  galatNir(await sb("murid_ubah_nama", [{ id: "00000000-0000-4000-8000-000000000000", nama: "X" }]), "murid_tidak_ada");
  galatNir(await sb("alias", [{ murid_id: "00000000-0000-4000-8000-000000000000" }]), "murid_tidak_ada");
  galatNir(await sb("periode_admin", [{}, {}]), "batch_tidak_sah");
  const kelasBaru = { id: "00000000-0000-4000-8000-0000000000d1", kelas_kunci: "K1", jenjang: "X", label: "K1", urutan: 1, wali_kelas_nama: "Wali", walas_kunci: "wali", ringkasan: {} };
  assert.deepEqual((await sb("kelas", [kelasBaru])).data, { ok: true, jenis: "kelas", jumlah: 1 });
  const baris = (mid, kunci) => ({ murid_id: mid, kelas_id: kelasBaru.id, kunci_sumber: kunci, no: 1, data: { nama: "x" } });
  const [m1, m2] = klien.tiruan.baca("nir_murid");
  assert.equal((await sb("siswa_periode", [baris(m1.id, "A")])).error, null);
  galatNir(await sb("siswa_periode", [baris(m2.id, "A")]), "kunci_ganda");

  const tutup = (k, s, periode = m.periode_id, muat = m.muat_id) => klien.rpc("nir_tutup_draf", { p_periode: periode, p_muat: muat, p_jumlah_kelas: k, p_jumlah_siswa: s });
  galatNir(await tutup(1, 1, "00000000-0000-4000-8000-000000000000"), "muat_kedaluwarsa");
  galatNir(await tutup(1, 1, m.periode_id, "00000000-0000-4000-8000-000000000000"), "muat_kedaluwarsa");
  const j = galatNir(await tutup(2, 1), "jumlah_tidak_cocok");
  assert.deepEqual(JSON.parse(j.details), { kelas: 1, siswa: 1, harapan_kelas: 2, harapan_siswa: 1 });
  galatNir(await tutup(1, 1), "periode_admin_belum_ditulis");
  galatNir(await tutup(1, 1, hasil.periode_id, klien.tiruan.baca("nir_periode").find((p) => p.id === hasil.periode_id).muat_id), "periode_sudah_terbit");
});

test("nir_periksa_terbit, nir_ikat_walas, nir_terbitkan, nir_tarik_terbit", async () => {
  const { klien, hasil } = await siap("telkom-sintetis", { terbit: false });
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  galatNir(await klien.rpc("nir_periksa_terbit", { p_periode: "00000000-0000-4000-8000-000000000000" }), "periode_tidak_ada");
  const pk = (await klien.rpc("nir_periksa_terbit", { p_periode: hasil.periode_id })).data;
  assert.equal(pk.boleh, false);
  assert.deepEqual(pk.penghalang.map((x) => x.kode), ["kelas_tanpa_akun"]);
  assert.ok(pk.walas.every((w) => w.perlu_akun && w.profile_id === null));
  const e = galatNir(await klien.rpc("nir_terbitkan", { p_periode: hasil.periode_id }), "terhalang");
  assert.equal(JSON.parse(e.details)[0].kode, "kelas_tanpa_akun");

  galatNir(await klien.rpc("nir_ikat_walas", { p_school: SEKOLAH, p_walas: [] }), "batch_tidak_sah");
  galatNir(await klien.rpc("nir_ikat_walas", { p_school: "TIDAK", p_walas: [{ walas_kunci: "a" }] }), "sekolah_tidak_ada");
  const salah = galatNir(await klien.rpc("nir_ikat_walas", { p_school: SEKOLAH, p_walas: [{ walas_kunci: "a", username: "smat.x", profile_id: "bukan" }, { walas_kunci: "b", username: "", profile_id: null }] }), "akun_tidak_sah");
  assert.equal(salah.details, "smat.x, (kosong)");

  const buat = await klien.functions.invoke("create-user", { body: { users: pk.walas.map((w) => ({ nama: w.wali_kelas_nama, username: `smat.${slugUsername(w.wali_kelas_nama)}`, peran: "WaliKelas", school_id: SEKOLAH, cakupan: [`nir:${w.label}`] })) } });
  assert.equal(buat.error, null);
  const ikat = pk.walas.map((w, i) => ({ walas_kunci: w.walas_kunci, nama: w.wali_kelas_nama, username: buat.data.results[i].username, profile_id: buat.data.results[i].user_id }));
  assert.equal((await klien.rpc("nir_ikat_walas", { p_school: SEKOLAH, p_walas: ikat })).data.ok, true);
  const t = (await klien.rpc("nir_terbitkan", { p_periode: hasil.periode_id })).data;
  assert.equal(t.ok, true);
  assert.equal(t.jumlah_kelas, pk.walas.length);
  assert.deepEqual((await klien.rpc("nir_terbitkan", { p_periode: hasil.periode_id })).data, { ok: true, sudah_terbit: true });
  assert.ok(klien.tiruan.baca("nir_kelas").every((k) => k.walas_profile_id));
  assert.ok(klien.tiruan.baca("nir_akses_log").some((l) => l.jenis === "terbit"));
  assert.deepEqual((await klien.rpc("nir_tarik_terbit", { p_periode: hasil.periode_id })).data, { ok: true });
  assert.deepEqual((await klien.rpc("nir_tarik_terbit", { p_periode: hasil.periode_id })).data, { ok: true, sudah_draf: true });
  galatNir(await klien.rpc("nir_tarik_terbit", { p_periode: "00000000-0000-4000-8000-000000000000" }), "periode_tidak_ada");
});

test("tindak lanjut: trigger dan fungsi persetujuan", async () => {
  const { klien, template } = await siap();
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  const baru = (x) => klien.from("nir_tindak_lanjut").insert({ template_kode: template.kode, school_id: null, indikator: "IND9", kategori: "kurang", versi: 1, tahap: ["a"], sumber: "cms", ...x }).select("id, status").single();
  galatNir(await baru({ tahap: [] }), "tahap_tidak_sah");
  galatNir(await baru({ tahap: ["x".repeat(601)] }), "tahap_tidak_sah");
  assert.equal((await baru({ status: "disetujui" })).error.code, "42501");
  const a = (await baru({})).data;
  assert.equal(a.status, "menunggu_persetujuan");
  galatNir(await klien.rpc("nir_setujui_tindak_lanjut", { p_ids: [] }), "batch_tidak_sah");
  galatNir(await klien.rpc("nir_tolak_tindak_lanjut", { p_ids: [a.id], p_catatan: "x".repeat(1001) }), "catatan_terlalu_panjang");
  assert.deepEqual((await klien.rpc("nir_setujui_tindak_lanjut", { p_ids: [a.id, "00000000-0000-4000-8000-000000000000"] })).data, { ok: true, jumlah: 1, dilewati: 1 });
  galatNir(await klien.from("nir_tindak_lanjut").update({ tahap: ["b"] }).eq("id", a.id), "tindak_lanjut_terkunci");
  galatNir(await klien.from("nir_tindak_lanjut").delete().eq("id", a.id), "tindak_lanjut_terkunci");
  const b = (await baru({ versi: 2 })).data;
  assert.equal((await klien.rpc("nir_setujui_tindak_lanjut", { p_ids: [b.id] })).data.jumlah, 1);
  const semua = klien.tiruan.baca("nir_tindak_lanjut").filter((x) => x.indikator === "IND9");
  assert.deepEqual(semua.map((x) => x.status).sort(), ["diganti", "disetujui"]);
  const c = (await baru({ versi: 3 })).data;
  assert.deepEqual((await klien.rpc("nir_tolak_tindak_lanjut", { p_ids: [c.id], p_catatan: " kurang tepat " })).data, { ok: true, jumlah: 1, dilewati: 0 });
  const tj = (await klien.rpc("nir_tindak_lanjut_tinjauan", { p_ids: [c.id] })).data;
  assert.equal(tj.baris[0].catatan_peninjau, "kurang tepat");
  assert.equal((await klien.from("nir_tindak_lanjut").delete().eq("id", c.id)).error, null);
});

test("nir_atur_murid_aktif dan template terkunci", async () => {
  const { klien, hasil, dataset } = await siap();
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  const id = hasil.murid[dataset.siswa[0].kunci_sumber].murid_id;
  galatNir(await klien.rpc("nir_atur_murid_aktif", { p_murid: id, p_aktif: null, p_alasan: null }), "masukan_tidak_sah");
  galatNir(await klien.rpc("nir_atur_murid_aktif", { p_murid: id, p_aktif: false, p_alasan: "lain" }), "alasan_tidak_sah");
  galatNir(await klien.rpc("nir_atur_murid_aktif", { p_murid: "00000000-0000-4000-8000-000000000000", p_aktif: true, p_alasan: null }), "murid_tidak_ada");
  const tpl = klien.tiruan.baca("nir_template")[0];
  galatNir(await klien.from("nir_template").update({ isi: { ...tpl.isi, nama: "Lain" } }).eq("id", tpl.id), "template_terkunci");
  galatNir(await klien.from("nir_template").delete().eq("id", tpl.id), "template_terkunci");
  galatNir(await klien.from("nir_template").update({ status: "draf" }).eq("id", tpl.id), "transisi_tidak_sah");
  assert.equal((await klien.from("nir_template").update({ status: "arsip" }).eq("id", tpl.id)).error, null);
});

// ── Edge Function ───────────────────────────────────────────────────────────────────────────

test("functions.invoke: penangan pemanggil, galat FunctionsHttpError, create-user hanya AdminFammi", async () => {
  const klien = buatSupabaseTiruan({
    fungsi: {
      "nir-superhuman": async (body, k) => (body.aksi === "gagal" ? { status: 409, badan: { ok: false, kode: "uji" } } : { ok: true, aksi: body.aksi, admin: k.profil?.peran === "AdminFammi" }),
      delegasi: { functions: { invoke: async (nama, o) => ({ data: { nama, body: o.body }, error: null }) } },
    },
  });
  assert.equal((await klien.functions.invoke("nir-superhuman", { body: { aksi: "x" } })).data.admin, false);
  const g = await klien.functions.invoke("nir-superhuman", { body: { aksi: "gagal" } });
  assert.equal(g.error.name, "FunctionsHttpError");
  assert.equal(g.error.context.status, 409);
  assert.deepEqual(await g.error.context.clone().json(), { ok: false, kode: "uji" });
  assert.deepEqual((await klien.functions.invoke("delegasi", { body: { a: 1 } })).data, { nama: "delegasi", body: { a: 1 } });
  assert.equal((await klien.functions.invoke("tidak-ada")).error.context.status, 404);
  assert.equal((await klien.functions.invoke("create-user", { body: { users: [] } })).error.context.status, 401);
  klien.tiruan.sebagai({ id: "00000000-0000-4000-8000-0000000000e1", peran: "WaliKelas" });
  assert.equal((await klien.functions.invoke("create-user", { body: { users: [] } })).error.context.status, 403);
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  const r = await klien.functions.invoke("create-user", { body: { users: [{ nama: "A", username: "s.a", peran: "WaliKelas", school_id: "S" }, { nama: "B", username: "s.a", peran: "WaliKelas" }] } });
  assert.equal(r.data.results[0].ok, true);
  assert.match(r.data.results[0].password, /^\d{6}$/);
  assert.equal(r.data.results[1].ok, false);
});

test("jeda Infinity membuat permintaan tidak pernah selesai (keadaan memuat)", async () => {
  const klien = buatSupabaseTiruan({ jeda: Infinity });
  const hasil = await Promise.race([klien.rpc("nir_rapor_publik", { p_token: "x" }), new Promise((r) => setTimeout(() => r("menunggu"), 30))]);
  assert.equal(hasil, "menunggu");
});

test("supabaseTiruan dan semaiTiruan tidak mengimpor fixture atau bundle data asli", () => {
  for (const f of ["supabaseTiruan.js", "semaiTiruan.js"]) {
    const teks = fs.readFileSync(path.join(import.meta.dirname, f), "utf8");
    assert.ok(!/__fixtures__|nir-data-lokal|__uji__/.test(teks), f);
  }
});

test("logo sekolah wajib sebelum draf: tanpa logo atau logo di luar bucket proyek ditolak", async () => {
  for (const logo_url of [null, "https://contoh.invalid/logo.png"]) {
    const b = bahan("telkom-sintetis");
    const klien = buatSupabaseTiruan({ sekarang: jam });
    await assert.rejects(
      semaiTiruan(klien, {
        school_id: SEKOLAH, sekolah: { kode_akun: "smat", logo_url },
        template: b.template, dataset: b.dataset, kelengkapan: b.kelengkapan, master: b.master,
        kode: "2026-11", tanggal_acuan: "2026-11-30",
      }),
      /logo_wajib/,
    );
  }
});

// ── Akun kepala sekolah dan ganti nama sendiri (migration 20261217120000) ────────────────────

const ID_KEPSEK = "00000000-0000-4000-8000-0000000000c1";
const PNG_TTD = "data:image/png;base64," + "iVBORw0KGgo".repeat(20) + "AA==";

test("akun kepala sekolah: diikat admin, ganti nama dan tanda tangan, wali kelas membaca tanda tangannya", async () => {
  const { klien, hasil } = await siap();
  klien.tiruan.tanam("profiles", { id: ID_KEPSEK, username: "smat.kepsek", nama: "Kepala", peran: "WaliKelas", school_id: SEKOLAH, cakupan: ["nir:kepsek"] });
  // Bukan admin ditolak; akun wali kelas tidak boleh jadi akun kepala sekolah.
  klien.tiruan.sebagai({ id: hasil.walas[0].profile_id });
  galatNir(await klien.rpc("nir_ikat_kepsek", { p_school: SEKOLAH, p_profile: ID_KEPSEK, p_username: "smat.kepsek" }), "bukan_admin");
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  const w0 = klien.tiruan.baca("profiles").find((p) => p.id === hasil.walas[0].profile_id);
  galatNir(await klien.rpc("nir_ikat_kepsek", { p_school: SEKOLAH, p_profile: w0.id, p_username: w0.username }), "akun_tidak_sah");
  assert.equal((await klien.rpc("nir_ikat_kepsek", { p_school: SEKOLAH, p_profile: ID_KEPSEK, p_username: "smat.kepsek" })).error, null);

  klien.tiruan.sebagai({ id: ID_KEPSEK });
  assert.deepEqual((await klien.rpc("nir_saya", {})).data, { walas: false, jumlah_kelas: 0, kepsek: true });
  const saya = (await klien.rpc("nir_kepsek_saya", {})).data;
  assert.equal(saya.ok, true);
  assert.equal(saya.periode.length, 1);
  const namaLama = saya.nama;
  assert.ok(namaLama);
  // Akun kepala sekolah tidak membaca tabel rapor lewat RLS.
  assert.equal((await klien.from("nir_kelas").select("id")).data.length, 0);
  assert.equal((await klien.from("nir_siswa_periode").select("murid_id")).data.length, 0);
  galatNir(await klien.rpc("nir_kepsek_ubah_nama", { p_nama: "A; B" }), "nama_tidak_sah");
  const ubah = await klien.rpc("nir_kepsek_ubah_nama", { p_nama: "  Kepala   Baru, M.Pd. " });
  assert.deepEqual(ubah.data, { ok: true, nama: "Kepala Baru, M.Pd.", periode: 1 });
  assert.equal(klien.tiruan.baca("nir_periode")[0].kepala_sekolah, "Kepala Baru, M.Pd.");
  assert.equal(klien.tiruan.baca("nir_sekolah")[0].kelengkapan_bawaan.periode.kepala_sekolah, "Kepala Baru, M.Pd.");
  assert.equal((await klien.rpc("nir_kepsek_simpan_ttd", { p_ttd: "data:image/svg+xml;base64,AAAA" })).error.code, "23514");
  assert.equal((await klien.rpc("nir_kepsek_simpan_ttd", { p_ttd: PNG_TTD })).error, null);
  assert.equal((await klien.from("nir_kepsek").update({ ttd: null }).eq("school_id", SEKOLAH)).error.code, "42501");

  // Wali kelas membaca tanda tangan lewat fungsi, bukan tabel; tidak bisa menulis milik kepala sekolah.
  const w = hasil.walas[0];
  klien.tiruan.sebagai({ id: w.profile_id });
  assert.equal((await klien.rpc("nir_ttd_kepsek", { p_periode: hasil.periode_id })).data, PNG_TTD);
  assert.equal((await klien.from("nir_kepsek").select("school_id")).data.length, 0);
  galatNir(await klien.rpc("nir_kepsek_simpan_ttd", { p_ttd: PNG_TTD }), "bukan_kepsek");
  galatNir(await klien.rpc("nir_kepsek_ubah_nama", { p_nama: "X" }), "bukan_kepsek");
  klien.tiruan.sebagai(null);
  assert.equal((await klien.rpc("nir_ttd_kepsek", { p_periode: hasil.periode_id })).error.code, "42501");
});

test("wali kelas mengganti namanya sendiri: kelas terbit, peta akun, dan isian bawaan ikut", async () => {
  const { klien, hasil } = await siap();
  const w = hasil.walas[0];
  klien.tiruan.sebagai({ id: w.profile_id });
  galatNir(await klien.rpc("nir_walas_ubah_nama", { p_nama: "" }), "nama_tidak_sah");
  const r = await klien.rpc("nir_walas_ubah_nama", { p_nama: "Guru Baru, S.Pd." });
  assert.deepEqual(r.data, { ok: true, nama: "Guru Baru, S.Pd.", kelas: 1 });
  const kelas = klien.tiruan.baca("nir_kelas").find((k) => k.id === w.kelas_id);
  assert.equal(kelas.wali_kelas_nama, "Guru Baru, S.Pd.");
  const sek = klien.tiruan.baca("nir_sekolah")[0];
  assert.equal(sek.wali_kelas["GURU BARU"].profile_id, w.profile_id);
  assert.equal(sek.wali_kelas[kelas.walas_kunci].profile_id, w.profile_id, "kunci lama tetap");
  // Nama wali kelas lain ditolak supaya akun tidak tertukar di periode berikutnya.
  const lain = hasil.walas.find((x) => x.profile_id !== w.profile_id);
  const namaLain = klien.tiruan.baca("nir_kelas").find((k) => k.id === lain.kelas_id).wali_kelas_nama;
  galatNir(await klien.rpc("nir_walas_ubah_nama", { p_nama: namaLain }), "nama_dipakai");
  // Kolom lain kelas terbit tetap terkunci.
  klien.tiruan.sebagai(ADMIN_TIRUAN);
  galatNir(await klien.from("nir_kelas").update({ wali_kelas_nama: "Z" }).eq("id", w.kelas_id), "periode_terbit_terkunci");
});
