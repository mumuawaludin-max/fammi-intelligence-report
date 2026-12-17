// Uji alat murni CMS nir dan Excel PIN. Jalankan: npm test (dari folder web/).
import { test } from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import {
  adaSidikAcuanKosong, calonUsername, cocokkanDokumenJenjang, labelDokumen, judulBerbauSekolahLain, masterPerluDitulis,
  periksaTulisan, pesanGalatNir, potong, registriIdentitas, rencanaAkunWalas, ringkasDataset, slugUsername,
  tanggalAcuanDariKode, templateVersiBaru, terapkanSidik, usernameDasar, usulanPeriode,
  sinonimKeTeks, teksKeSinonim,
  kunciTemplate, penghalangTemplatePeriode, pilihanTemplatePeriode, templateAwalPeriode,
  labelDariKode, penghalangLabelPeriode, peringatanLabelPeriode, penghalangSidikAcuan, SHA256_LARIK_KOSONG, kolomSetupKosong, namaPeriode, setel,
} from "./alat.js";
import { PERINGATAN_RAHASIA, namaBerkasPin, susunBukuKerjaPin } from "./eksporPin.js";

const SEKOLAH = "SCH-UJI";

test("template per periode: urutan pilihan, template awal, kode bentrok", () => {
  const daftarTemplate = [
    { kode: "sek-tkb", versi: 1, status: "aktif" },
    { kode: "sek-kbtka", versi: 1, status: "arsip" },
    { kode: "sek-kbtka", versi: 2, status: "aktif" },
    { kode: "lain", versi: 3, status: "aktif" },
    { kode: "draf", versi: 1, status: "draf" },
  ];
  const nirSekolah = { template_kode: "sek-kbtka", template_versi: 2 };
  const daftarPeriode = [
    { kode: "2026-10-tkb", label: "Oktober 2026 TK B", template_kode: "sek-tkb", template_versi: 1 },
    { kode: "2026-11", label: "November 2026", template_kode: "sek-kbtka", template_versi: 1 },
  ];
  const pilihan = pilihanTemplatePeriode({ daftarTemplate, nirSekolah, daftarPeriode });
  assert.deepEqual(pilihan.map((x) => x.kunci), ["sek-kbtka@2", "sek-tkb@1", "lain@3"], "bawaan, pernah dipakai, sisanya; hanya aktif");
  assert.equal(pilihan[0].bawaan, true);
  assert.equal(pilihan[1].pernah, true);
  assert.equal(kunciTemplate({ template_kode: "a", template_versi: "2" }), "a@2");

  assert.equal(templateAwalPeriode(pilihan, null), "sek-kbtka@2", "periode baru: bawaan sekolah");
  assert.equal(templateAwalPeriode(pilihan, daftarPeriode[0]), "sek-tkb@1", "tarik ulang: template periodenya");
  assert.equal(templateAwalPeriode(pilihan, daftarPeriode[1]), "sek-kbtka@2", "versi lama diarsip: versi aktif kode yang sama");
  assert.equal(templateAwalPeriode([], null), null);

  const tkb = daftarTemplate[0];
  assert.match(penghalangTemplatePeriode({ kode: "2026-11", template: tkb, daftar: daftarPeriode }), /2026-11-b/);
  assert.equal(penghalangTemplatePeriode({ kode: "2026-11-tkb", template: tkb, daftar: daftarPeriode }), null);
  assert.equal(penghalangTemplatePeriode({ kode: "2026-11", template: daftarTemplate[2], daftar: daftarPeriode }), null, "versi lain template yang sama boleh");
  assert.equal(penghalangTemplatePeriode({ kode: "2026-11", template: null, daftar: daftarPeriode }), null);
});

test("slug username: diakritik, gelar, batas 24", () => {
  assert.equal(slugUsername("Dédé Rahmawati"), "dede-rahmawati");
  assert.equal(usernameDasar("smatb", "Siti Aminah, M.Pd."), "smatb.siti-aminah");
  assert.equal(slugUsername("Nama Yang Sangat Panjang Sekali Melebihi"), "nama-yang-sangat-panjang");
  assert.equal(slugUsername("!!!"), "walas");
  assert.deepEqual(calonUsername("a.b", 3), ["a.b", "a.b2", "a.b3"]);
});

test("rencana akun: pakai akun WaliKelas sekolah sama, akhiran bila milik sekolah lain, satu akun untuk dua kelas", () => {
  const walas = [
    { kelas_id: "k1", label: "X-1", wali_kelas_nama: "Budi Santoso, S.Pd.", walas_kunci: "BUDI SANTOSO", profile_id: null, username: null, perlu_akun: true },
    { kelas_id: "k2", label: "X-2", wali_kelas_nama: "Budi Santoso, S.Pd.", walas_kunci: "BUDI SANTOSO", profile_id: null, username: null, perlu_akun: true },
    { kelas_id: "k3", label: "X-3", wali_kelas_nama: "Ani Lestari", walas_kunci: "ANI LESTARI", profile_id: null, username: null, perlu_akun: true },
    { kelas_id: "k4", label: "X-4", wali_kelas_nama: "Cici", walas_kunci: "CICI", profile_id: "p-cici", username: "uji.cici", perlu_akun: false },
    { kelas_id: "k5", label: "X-5", wali_kelas_nama: "Dodi", walas_kunci: "DODI", profile_id: null, username: null, perlu_akun: true },
  ];
  const profil = [
    { id: "p-budi", username: "uji.budi-santoso", peran: "WaliKelas", school_id: SEKOLAH },
    { id: "p-ani-lain", username: "uji.ani-lestari", peran: "WaliKelas", school_id: "SCH-LAIN" },
    { id: "p-dodi-ortu", username: "uji.dodi", peran: "OrangTua", school_id: SEKOLAH },
  ];
  const r = rencanaAkunWalas(walas, { kodeAkun: "uji", schoolId: SEKOLAH, profil });
  const per = Object.fromEntries(r.map((x) => [x.walas_kunci, x]));
  assert.equal(r.length, 4);
  assert.equal(per["BUDI SANTOSO"].status, "pakai_lama");
  assert.equal(per["BUDI SANTOSO"].profile_id, "p-budi");
  assert.deepEqual(per["BUDI SANTOSO"].kelas.map((k) => k.label), ["X-1", "X-2"]);
  assert.equal(per["ANI LESTARI"].status, "baru");
  assert.equal(per["ANI LESTARI"].username, "uji.ani-lestari2");
  assert.equal(per.CICI.status, "terikat");
  assert.equal(per.DODI.username, "uji.dodi2");
});

test("rencana akun: dua wali kelas berbeda dengan slug sama tidak berbagi username", () => {
  const walas = [
    { kelas_id: "k1", label: "A", wali_kelas_nama: "Siti", walas_kunci: "SITI 1", perlu_akun: true },
    { kelas_id: "k2", label: "B", wali_kelas_nama: "Siti", walas_kunci: "SITI 2", perlu_akun: true },
  ];
  const r = rencanaAkunWalas(walas, { kodeAkun: "uji", schoolId: SEKOLAH, profil: [] });
  assert.deepEqual(r.map((x) => x.username), ["uji.siti", "uji.siti2"]);
});

test("periksa tulisan: em-dash dan kata klise", () => {
  assert.deepEqual(periksaTulisan("Ajak anak bercerita, lalu dengarkan."), []);
  assert.equal(periksaTulisan("Ajak anak — lalu dengarkan.")[0].kode, "em_dash");
  assert.equal(periksaTulisan("Ajak anak -- lalu dengarkan.")[0].kode, "em_dash");
  const k = periksaTulisan("Hal ini merupakan langkah yang sangat penting.");
  assert.equal(k.filter((x) => x.kode === "klise").length, 2);
  // Bagian kata lain tidak dihitung.
  assert.deepEqual(periksaTulisan("Terdapatnya"), []);
});

test("pesan galat nir", () => {
  assert.match(pesanGalatNir({ message: "nir:periode_sudah_terbit" }), /sudah terbit/);
  assert.match(pesanGalatNir({ message: "nir:akun_tidak_sah", details: "uji.budi" }), /uji\.budi/);
  assert.equal(pesanGalatNir(new Error("lain")), "lain");
});

test("registri identitas: yatim dibuang, kelas terakhir dari periode terbit terbaru", () => {
  const periode = [
    { id: "p1", status: "terbit", tanggal_acuan: "2026-10-01" },
    { id: "p2", status: "terbit", tanggal_acuan: "2026-11-01" },
    { id: "p3", status: "draf", tanggal_acuan: "2026-12-01" },
  ];
  const kelas = [{ id: "k1", kelas_kunci: "X|1" }, { id: "k2", kelas_kunci: "X|2" }, { id: "k3", kelas_kunci: "X|3" }];
  const siswaPeriode = [
    { murid_id: "m1", periode_id: "p1", kelas_id: "k1" },
    { murid_id: "m1", periode_id: "p2", kelas_id: "k2" },
    { murid_id: "m1", periode_id: "p3", kelas_id: "k3" },
  ];
  const murid = [
    { id: "m1", kunci_nama: "ANA", nama: "Ana", aktif: true },
    { id: "m2", kunci_nama: "BAYU", nama: "Bayu", aktif: true },
  ];
  const alias = [{ murid_id: "m1", kunci_nama: "ANNA" }, { murid_id: "m2", kunci_nama: "BAYOE" }];
  const r = registriIdentitas({ periode, kelas, siswaPeriode, murid, alias });
  assert.equal(r.ada_periode_terbit, true);
  assert.deepEqual(r.murid.map((m) => [m.id, m.kelas_terakhir]), [["m1", "X|2"]]);
  assert.deepEqual(r.alias, [{ murid_id: "m1", kunci_nama: "ANNA" }]);
});

test("cocokkan dokumen ke jenjang lewat pola template", () => {
  const t = { sumber: { jenjang: { cara: "dokumen", pola: ["\\((?<jenjang>XII|XI|X)\\)"] } } };
  const r = cocokkanDokumenJenjang([{ id: "d1", judul: "Rapor (XI)" }, { id: "d2", judul: "Arsip" }], t);
  assert.deepEqual(r.map((d) => d.jenjang), ["XI", null]);
  const tanpa = cocokkanDokumenJenjang([{ id: "d1", judul: "Rapor (XI)" }], { sumber: { jenjang: { cara: "pola_kelas" } } });
  assert.equal(tanpa[0].jenjang, null);
});

test("master perlu ditulis: hanya kunci baru atau teks berubah", () => {
  const lama = [
    { indikator: "A", kategori: "k", versi: 1, tahap: ["x"], status: "diganti" },
    { indikator: "A", kategori: "k", versi: 2, tahap: ["y"], status: "disetujui" },
    { indikator: "B", kategori: "k", versi: 1, tahap: ["z"], status: "ditolak" },
  ];
  const baru = [
    { indikator: "A", kategori: "k", tahap: ["y"] },
    { indikator: "B", kategori: "k", tahap: ["z"] },
    { indikator: "C", kategori: "k", tahap: ["w"] },
  ];
  assert.deepEqual(masterPerluDitulis(baru, lama).map((x) => `${x.indikator}:${x.versi}`), ["B:2", "C:1"]);
});

test("sidik: terapkan ke template dan deteksi tabel acuan kosong", () => {
  const t = { versi: 1, sidik_formula: { kolom: {}, tabel_acuan: [{ tabel_id: "grid-acuan01", nama: "Acuan", sha256: null, kolom_ids: ["c-aaaa"], harapan: "x" }] } };
  assert.equal(adaSidikAcuanKosong(t), true);
  const baru = terapkanSidik(
    t,
    { kolom: { "c-nilai1": { sha256: "abc", ada_formula: true } }, tabel_acuan: [{ tabel_id: "grid-acuan01", nama: "Acuan", sha256: "def", jumlah_baris: 2, kolom_ids: ["c-aaaa"] }] },
    [{ peran: "nilai_akhir", id: "c-nilai1" }],
    "api uji",
  );
  assert.equal(adaSidikAcuanKosong(baru), false);
  assert.equal(baru.sidik_formula.kolom.nilai_akhir.sha256, "abc");
  assert.equal(baru.sidik_formula.tabel_acuan[0].harapan, "x");
  assert.equal(t.sidik_formula.tabel_acuan[0].sha256, null, "masukan tidak berubah");
  assert.equal(templateVersiBaru(baru, 3).versi, 4);
});

test("sidik tabel acuan dari 0 baris menghalangi aktivasi", async () => {
  const { createHash } = await import("node:crypto");
  assert.equal(SHA256_LARIK_KOSONG, createHash("sha256").update(JSON.stringify([])).digest("hex"));
  const acuan = (x) => ({ sidik_formula: { kolom: {}, tabel_acuan: [{ tabel_id: "grid-acuan01", nama: "Nilai Karakter", kolom_ids: ["c-aaaa"], ...x }] } });
  assert.deepEqual(penghalangSidikAcuan(acuan({ sha256: "def", jumlah_baris: 4 })), []);
  assert.match(penghalangSidikAcuan(acuan({ sha256: null }))[0], /belum direkam/);
  const nol = penghalangSidikAcuan(acuan({ sha256: "def", jumlah_baris: 0 }));
  assert.equal(nol.length, 1);
  assert.match(nol[0], /0 baris/);
  assert.match(nol[0], /grid-acuan01/);
  assert.match(nol[0], /id tabel atau id kolom/);
  // Sidik lama tanpa jumlah_baris tetap dikenali dari sha256 larik kosong.
  assert.match(penghalangSidikAcuan(acuan({ sha256: SHA256_LARIK_KOSONG }))[0], /0 baris/);
  assert.deepEqual(penghalangSidikAcuan({}), []);
  assert.deepEqual(penghalangSidikAcuan({ sidik_formula: { tabel_acuan: [] } }), []);
});

test("periode, potong, ringkas", () => {
  // Bawaan bulan lalu: rapor November ditarik pada Desember.
  assert.deepEqual(usulanPeriode(new Date(2026, 11, 17)), { kode: "2026-11", label: "November 2026", tanggal_acuan: "2026-11-01" });
  assert.deepEqual(usulanPeriode(new Date(2027, 0, 3)), { kode: "2026-12", label: "Desember 2026", tanggal_acuan: "2026-12-01" });
  // Periode bulan lalu sudah ada: usulan pindah ke bulan sesudah periode terakhir.
  assert.equal(usulanPeriode(new Date(2026, 11, 17), [{ kode: "2026-11" }]).kode, "2026-12");
  assert.equal(usulanPeriode(new Date(2026, 11, 17), [{ kode: "2026-09" }, { kode: "2026-12-ulang" }, { kode: "2026-10" }]).kode, "2027-01");
  // Periode lama tidak menggeser usulan; kode tak berbentuk TTTT-BB diabaikan.
  assert.equal(usulanPeriode(new Date(2026, 11, 17), [{ kode: "2026-08" }, { kode: "semester" }, null]).kode, "2026-11");
  assert.equal(usulanPeriode(new Date(2026, 11, 17), [{ kode: "2026-11" }]).label, "Desember 2026");
  assert.equal(tanggalAcuanDariKode("2026-11-ulang"), "2026-11-01");
  assert.deepEqual(potong([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  const r = ringkasDataset({ periode: { jumlah_siswa: 3, kunci_tindak_lanjut_terpakai: ["a", "b"] }, validasi: { galat: [], peringatan: [{}] } });
  assert.equal(r.jumlah_siswa, 3);
  assert.equal(r.jumlah_kunci_tindak_lanjut, 2);
  assert.equal(r.jumlah_peringatan, 1);
});

test("judul berbau sekolah lain", () => {
  assert.equal(judulBerbauSekolahLain("NILAI SMA HARAPAN", "SMA Telkom Bandung"), true);
  assert.equal(judulBerbauSekolahLain("NILAI SMA TELKOM", "SMA Telkom Bandung"), false);
  assert.equal(judulBerbauSekolahLain("GRAND PERSEN", "SMA Telkom Bandung"), false);
});

test("Excel PIN: baris pertama RAHASIA, PIN sebagai teks", async () => {
  const wb = susunBukuKerjaPin(ExcelJS, {
    baris: [{ nama: "Budi", kelas: ["X-1", "X-2"], username: "uji.budi", pin: "012345" }],
    sekolah: "Sekolah Uji", periode: "November 2026",
  });
  const ws = wb.getWorksheet("Akun wali kelas");
  assert.equal(ws.getCell("A1").value, PERINGATAN_RAHASIA);
  assert.match(String(ws.getCell("A1").value), /^RAHASIA/);
  assert.deepEqual(ws.getRow(3).values.slice(1), ["Wali kelas", "Kelas", "Username", "PIN"]);
  assert.deepEqual(ws.getRow(4).values.slice(1), ["Budi", "X-1, X-2", "uji.budi", "012345"]);
  const buf = await wb.xlsx.writeBuffer();
  assert.ok(buf.byteLength > 1000);
  assert.equal(namaBerkasPin("Sekolah/Uji", "Nov 2026"), "PIN wali kelas Sekolah Uji Nov 2026.xlsx");
});

test("setel jalur bertitik tanpa mengubah masukan", async () => {
  const { setel } = await import("./alat.js");
  const a = { aturan: { top_n: 3 } };
  const b = setel(a, "aturan.badge.perlu_perhatian_di_bawah_persen", 75);
  assert.equal(a.aturan.badge, undefined);
  assert.equal(b.aturan.badge.perlu_perhatian_di_bawah_persen, 75);
  assert.equal(b.aturan.top_n, 3);
});

test("petunjuk untuk jenjang yang dikoreksi manual", async () => {
  const { petunjukUntukJenjang } = await import("./alat.js");
  const pola = ["\\((?<jenjang>XII|XI|X)\\)", "(?<jenjang>XII|XI|X)\\.csv$"];
  assert.equal(petunjukUntukJenjang("Rapor (XI)", "XI", pola), "Rapor (XI)");
  assert.equal(petunjukUntukJenjang("Rapor kelas sepuluh", "X", pola), "Rapor kelas sepuluh (X)");
  assert.equal(petunjukUntukJenjang("Rapor", "9", pola), null);
});

test("label dokumen: jenjang tidak ditempel dua kali", () => {
  assert.equal(labelDokumen("telkom-sintetis-X (X)", "X"), "telkom-sintetis-X (X)");
  assert.equal(labelDokumen("Rapor Kelas XI", "XI"), "Rapor Kelas XI (XI)");
  assert.equal(labelDokumen("Dokumen (X)", "XI"), "Dokumen (X) (XI)");
  assert.equal(labelDokumen("X.csv", null), "X.csv");
});

test("label periode ikut kode dan diperiksa", () => {
  assert.equal(labelDariKode("2026-11"), "November 2026");
  assert.equal(labelDariKode("2026-11-ulang"), "November 2026");
  assert.equal(labelDariKode("2026-13"), null);
  assert.equal(labelDariKode("2026"), null);
  assert.deepEqual(peringatanLabelPeriode({ kode: "2026-11", label: "November 2026" }), []);
  const beda = peringatanLabelPeriode({ kode: "2026-11", label: "Desember 2026" });
  assert.equal(beda.length, 1, "bulan berbeda");
  assert.match(beda[0], /Desember.*November/);
  assert.equal(peringatanLabelPeriode({ kode: "2026-11", label: "November 2025" }).length, 1, "tahun berbeda");
  assert.equal(peringatanLabelPeriode({ kode: "2026-11", label: "Oktober 2025" }).length, 2, "bulan dan tahun berbeda");
  // Label bebas tanpa nama bulan tidak diperiksa bulannya.
  assert.deepEqual(peringatanLabelPeriode({ kode: "2026-11", label: "Semester Ganjil" }), []);
  assert.deepEqual(peringatanLabelPeriode({ kode: "2026-11", label: "" }), []);
});

test("label periode kembar dengan periode lain sekolah menghalangi simpan", () => {
  const daftar = [{ kode: "2026-12", label: "Desember 2026" }, { kode: "2026-10", label: "Oktober 2026" }];
  assert.equal(penghalangLabelPeriode({ kode: "2026-11", label: "November 2026", daftar }), null);
  assert.match(penghalangLabelPeriode({ kode: "2026-11", label: "Desember 2026", daftar }), /2026-12/);
  // Huruf besar dan spasi ganda tidak membuat label berbeda.
  assert.match(penghalangLabelPeriode({ kode: "2026-11", label: "  desember   2026 ", daftar }), /2026-12/);
  // Periode berkode sama (yang akan ditimpa) bukan kembaran.
  assert.equal(penghalangLabelPeriode({ kode: "2026-12", label: "Desember 2026", daftar }), null);
  // Kode tambahan untuk tarik ulang tetap terhalang bila labelnya sama dengan kode induknya.
  assert.match(penghalangLabelPeriode({ kode: "2026-12-ulang", label: "Desember 2026", daftar }), /2026-12/);
  assert.equal(penghalangLabelPeriode({ kode: "2026-11", label: "", daftar }), null);
  assert.equal(penghalangLabelPeriode({ kode: "2026-11", label: "Desember 2026" }), null, "tanpa daftar");
});

test("kolom Setup yang belum dipilih terdeteksi sebelum memanggil Superhuman", () => {
  assert.equal(kolomSetupKosong(undefined).length, 5);
  assert.deepEqual(kolomSetupKosong({ karakter: { id: "t1", kolom: {} }, rubrik: { id: "t2" } }), [
    "nama karakter", "kode karakter", "kode rubrik", "teks rubrik", "kode karakter rubrik",
  ]);
  const lengkap = { karakter: { kolom: { nama: "c1", kode: "c2" } }, rubrik: { kolom: { kode: "c3", teks: "c4", kode_karakter: "c5" } } };
  assert.deepEqual(kolomSetupKosong(lengkap), []);
  assert.deepEqual(kolomSetupKosong(setel(lengkap, "rubrik.kolom.teks", "")), ["teks rubrik"]);
});

test("nama periode untuk aria-label membedakan baris", () => {
  assert.equal(namaPeriode({ kode: "2026-11", label: "November 2026" }), "November 2026 (2026-11)");
  assert.equal(namaPeriode({ kode: "2026-12", label: "" }), "2026-12");
  assert.equal(namaPeriode({ kode: "2026-12", label: "2026-12" }), "2026-12");
  assert.notEqual(namaPeriode({ kode: "2026-11", label: "November 2026" }), namaPeriode({ kode: "2026-12", label: "Desember 2026" }));
});

test("sinonim kelas: teks isian bolak-balik, baris rusak dilewati", () => {
  assert.equal(sinonimKeTeks({ MIGO: "MIGEO", TKJ: "TJKT" }), "MIGO = MIGEO\nTKJ = TJKT");
  assert.deepEqual(teksKeSinonim("MIGO = MIGEO\n\nTKJ=TJKT\nrusak\n= KOSONG\nKOSONG =\n"), { MIGO: "MIGEO", TKJ: "TJKT" });
  assert.deepEqual(teksKeSinonim(sinonimKeTeks({ "XI IPA": "XI MIPA" })), { "XI IPA": "XI MIPA" });
  assert.deepEqual(teksKeSinonim(""), {});
});

test("akun wali kelas: kelas dengan dua wali kelas memakai nama pertama", () => {
  assert.equal(usernameDasar("telkombdg", "Elvira, S.Pd; Iftitah Warrizqi, S.Pd"), usernameDasar("telkombdg", "Elvira, S.Pd"));
  const [r] = rencanaAkunWalas([{ kelas_id: "k1", label: "X 1", wali_kelas_nama: "Elvira, S.Pd; Iftitah Warrizqi, S.Pd", walas_kunci: "elvira", perlu_akun: true }], { kodeAkun: "telkombdg", schoolId: "s1" });
  assert.equal(r.nama, "Elvira, S.Pd");
  assert.equal(r.username, usernameDasar("telkombdg", "Elvira, S.Pd"));
});

test("versi baru template: label bawaan yang belum ada ikut terisi, label lama tetap", () => {
  const lama = { versi: 1, tampilan: { label: { lihat_tindak_lanjut: "Lihat tindak lanjut" } } };
  const baru = templateVersiBaru(lama, 1);
  assert.equal(baru.versi, 2);
  assert.equal(baru.tampilan.label.lihat_tindak_lanjut, "Lihat tindak lanjut");
  assert.equal(baru.tampilan.label.lihat_praktik_baik, "Lihat praktik baik");
  assert.equal(baru.tampilan.label.ringkas_praktik_baik, "Panduan Menjaga Konsistensi");
  assert.equal(lama.tampilan.label.lihat_praktik_baik, undefined, "masukan tidak berubah");
});
