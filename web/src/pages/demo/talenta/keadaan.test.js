// Uji keadaan bersama dan data contoh prototipe Talent & Life Design, mengikuti kriteria selesai
// tahap A sampai F. Jalankan: npm test (dari folder web).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { ARAH_IDS, PERTANYAAN, pertanyaanForm } from "./data/instrumen.js";
import { SKENARIO, SKENARIO_IDS, hasilPutaran, labelArah } from "./data/hasilContoh.js";
import { DURASI, PAKET, hargaPaket } from "./data/paket.js";
import { CHECKPOINT, EMPAT_C, MISI, cariMisi, rencanaMisi } from "./data/misi.js";
import { AGENDA, MATERI } from "./data/psikoedukasi.js";
import {
  ID_SISWA_HIDUP, KELAS, SEKOLAH, SISWA, cariKelas, cariSiswa, corong, peluangSiswa, perluPerhatian, saranKelas,
  saranSekolah, susunKelompok, URUTAN_PERAN,
} from "./data/sekolah.js";
import {
  KUNCI_KEADAAN, TAHAP_CONTOH, akses, aktivitasHarian, anakAktif, buatContoh, catatanProyek, formPerlu, hariMenujuUlang,
  hasilUntuk, keadaanAwal, muatKeadaan, notifikasi, progresMisi, putaranAktif, putaranLengkap, putaranSelesai, simpanKeadaan, statusPerjalanan,
  tahapPanduan, tahapSekolah, tindakanUtama, ubah, ulangTersedia,
} from "./keadaan.js";
import { denganHidup, profilTampil, siswaHidup } from "./sekolah/alat.js";
import { CAKUPAN, INDUK_LAYAR, LAYAR_KELUARGA, LAYAR_PENUH, LAYAR_TAMU, TAB_KELUARGA, layarEfektif, tataLayar } from "./layarTalenta.js";

const hasilPutaranAktif = (k) => hasilUntuk(k, putaranSelesai(k).at(-1).ke);
const jalankan = (k, daftar) => daftar.reduce((s, a) => ubah(s, a), k);
const isiKirim = (k, peran) => jalankan(k, [{ jenis: "isi-contoh-form", peran }, { jenis: "kirim-form", peran }]);

function penyimpananPalsu() {
  const isi = new Map();
  return { isi, getItem: (x) => (isi.has(x) ? isi.get(x) : null), setItem: (x, v) => isi.set(x, String(v)) };
}

// ── A. Periodic Screening ────────────────────────────────────────────────────────────────────

test("A: trial jalan tanpa akun, SMP butuh dua form dan hasil menunggu keduanya", () => {
  let k = ubah(keadaanAwal(), { jenis: "mulai-trial", jenjang: "smp", usia: 13 });
  assert.equal(k.akun.masuk, false);
  assert.equal(k.jalur, "trial");
  assert.deepEqual(formPerlu(k), ["ortu", "anak"]);
  assert.equal(anakAktif(k).nama, "Nara");

  k = isiKirim(k, "ortu");
  const p = putaranAktif(k);
  assert.equal(p.form.ortu.terkirim, true);
  assert.equal(p.form.anak.terkirim, false);
  assert.equal(putaranLengkap(k, p), false, "hasil SMP menunggu form anak");
  assert.equal(tindakanUtama(k, "ortu").judul, "Menunggu form Nara");
  assert.equal(tindakanUtama(k, "anak").tombol, "Isi Form Anak");

  k = isiKirim(k, "anak");
  assert.equal(putaranSelesai(k).length, 1);
  assert.equal(akses(k), "tamu", "tanpa paket hasilnya cuplikan");
});

test("A: TK dan SD hanya satu form ortu dan memakai contoh Damar", () => {
  for (const jenjang of ["tk", "sd"]) {
    let k = ubah(keadaanAwal(), { jenis: "mulai-trial", jenjang, usia: jenjang === "tk" ? 5 : 10 });
    assert.deepEqual(formPerlu(k), ["ortu"]);
    assert.equal(anakAktif(k).nama, "Damar");
    k = isiKirim(k, "ortu");
    assert.equal(putaranSelesai(k).length, 1, `${jenjang}: satu form cukup`);
  }
});

test("A: form tidak bisa dikirim sebelum lengkap, dan terkunci sesudah dikirim", () => {
  let k = ubah(keadaanAwal(), { jenis: "mulai-trial", jenjang: "smp", usia: 13 });
  k = ubah(k, { jenis: "kirim-form", peran: "ortu" });
  assert.equal(putaranAktif(k).form.ortu.terkirim, false);
  k = isiKirim(k, "ortu");
  const sebelum = JSON.stringify(putaranAktif(k).form.ortu.jawaban);
  k = ubah(k, { jenis: "jawab", peran: "ortu", id: PERTANYAAN.ortu[0].id, nilai: 0 });
  assert.equal(JSON.stringify(putaranAktif(k).form.ortu.jawaban), sebelum);
});

test("A: jawaban trial tetap dipakai sesudah daftar dan bayar", () => {
  let k = buatContoh("berbeda", "cuplikan");
  const jawaban = JSON.stringify(k.putaran);
  k = jalankan(k, [{ jenis: "daftar" }, { jenis: "pilih-paket", jenis_paket: "pendampingan", durasi: 3 }, { jenis: "bayar" }]);
  assert.equal(JSON.stringify(k.putaran), jawaban, "screening tidak diulang");
  assert.equal(akses(k), "pendampingan");
  assert.equal(k.akun.masuk, true);
});

test("A: jalur langsung berbayar membuka screening sesudah transaksi berhasil", () => {
  let k = ubah(keadaanAwal(), { jenis: "daftar", jenjang: "smp", usia: 13 });
  assert.equal(k.jalur, "berbayar");
  assert.equal(k.putaran.length, 0, "screening belum terbuka sebelum bayar");
  k = ubah(k, { jenis: "bayar" });
  assert.equal(k.paket, null, "bayar tanpa memilih paket tidak mengubah akses");
  k = jalankan(k, [{ jenis: "pilih-paket", jenis_paket: "screening" }, { jenis: "bayar" }]);
  assert.equal(akses(k), "screening");
  assert.equal(k.putaran.length, 1);
  assert.equal(tindakanUtama(k, "ortu").tombol, "Isi Form Ortu");
});

test("A: Screening Saja lebih murah, pendampingan punya tiga harga berbeda", () => {
  const harga = DURASI.map((d) => d.harga);
  assert.deepEqual(DURASI.map((d) => d.bulan), [3, 6, 12]);
  assert.equal(new Set(harga).size, 3);
  for (const h of harga) assert.ok(PAKET.screening.harga < h);
  assert.equal(hargaPaket({ jenis: "screening" }), PAKET.screening.harga);
  assert.equal(hargaPaket({ jenis: "pendampingan", durasi: 6 }), DURASI[1].harga);
});

test("A: screening ulang terbuka tepat enam bulan, hasil lama jadi riwayat", () => {
  let k = buatContoh("berbeda", "hasil");
  assert.equal(ulangTersedia(k), false);
  assert.equal(hariMenujuUlang(k), 182);
  assert.equal(ubah(k, { jenis: "mulai-ulang" }).putaran.length, 1, "belum waktunya");

  k = ubah(k, { jenis: "maju-ke-ulang" });
  assert.equal(ulangTersedia(k), true);
  k = ubah(k, { jenis: "mulai-ulang" });
  assert.equal(k.putaran.length, 2);
  assert.equal(putaranSelesai(k).length, 1, "putaran lama tetap tersedia");
  assert.equal(pertanyaanForm("anak", 2).length, PERTANYAAN.anak.length + 1);

  k = isiKirim(isiKirim(k, "ortu"), "anak");
  assert.deepEqual(putaranSelesai(k).map((p) => p.ke), [1, 2]);
  assert.equal(ulangTersedia(k), false, "enam bulan berikutnya dihitung dari putaran baru");
  assert.equal(hariMenujuUlang(buatContoh("berbeda", "cuplikan")), null, "tamu belum punya jadwal ulang");
});

// ── B. Potential Mapping ─────────────────────────────────────────────────────────────────────

test("B: skenario berbeda menawarkan beberapa misi, selaras satu, SD hanya sumber ortu", () => {
  const beda = hasilPutaran("berbeda", 1);
  assert.equal(labelArah(beda), "berbeda");
  assert.deepEqual([beda.arahUtama.anak, beda.arahUtama.ortu], ["kreatif", "sosial"]);
  assert.deepEqual(beda.tampakKeduanya, ["cari"]);
  assert.deepEqual(beda.misi, ["komik-sains", "eksperimen-mini"]);

  const selaras = hasilPutaran("selaras", 1);
  assert.equal(labelArah(selaras), "sejalan");
  assert.equal(selaras.misi.length, 1);

  const sd = hasilPutaran("sd", 1);
  assert.equal(labelArah(sd), "ortu");
  assert.equal(sd.anak, null);
  assert.equal(sd.bigFive.anak, null);
});

test("B: hasil contoh lengkap untuk enam arah dan misinya ada", () => {
  for (const id of SKENARIO_IDS) {
    SKENARIO[id].putaran.forEach((h, i) => {
      for (const sumber of ["anak", "ortu"]) {
        if (!h[sumber]) continue;
        assert.deepEqual(Object.keys(h[sumber]).sort(), [...ARAH_IDS].sort(), `${id} putaran ${i + 1} ${sumber}`);
        const utama = ARAH_IDS.reduce((a, b) => (h[sumber][b] > h[sumber][a] ? b : a));
        assert.equal(utama, h.arahUtama[sumber], `${id} putaran ${i + 1}: arah utama ${sumber} tidak cocok dengan skor`);
      }
      for (const m of h.misi) assert.ok(cariMisi(m), `${id}: misi ${m} tidak ada`);
    });
  }
});

test("B: konfirmasi fokus hanya untuk paket pendampingan", () => {
  let k = jalankan(buatContoh("berbeda", "cuplikan"), [{ jenis: "daftar" }, { jenis: "pilih-paket", jenis_paket: "screening" }, { jenis: "bayar" }]);
  assert.equal(ubah(k, { jenis: "sepakat", misiId: "komik-sains" }).fokus, null);
  assert.equal(tindakanUtama(k, "ortu").layar, "hasil");

  k = jalankan(k, [{ jenis: "pilih-paket", jenis_paket: "pendampingan", durasi: 3 }, { jenis: "bayar" }]);
  k = ubah(k, { jenis: "suara", peran: "anak", misiId: "komik-sains" });
  assert.equal(k.suara.anak, "komik-sains");
  assert.equal(k.fokus, null, "suara anak saja belum menyimpan fokus");
  k = ubah(k, { jenis: "sepakat", misiId: "komik-sains", target: "" });
  assert.equal(k.fokus.misiId, "komik-sains");
  assert.equal(k.fokus.target, MISI["komik-sains"].target);
  assert.equal(tindakanUtama(k, "anak").layar, "checkpoint");
});

// ── C. Personalized Mission ──────────────────────────────────────────────────────────────────

test("C: checkpoint tersimpan bertanggal, satu per hari, dan menaikkan progres", () => {
  let k = jalankan(buatContoh("berbeda", "hasil"), [{ jenis: "sepakat", misiId: "komik-sains" }]);
  assert.equal(progresMisi(k).persen, 0);
  k = ubah(k, { jenis: "simpan-checkpoint", teks: "  ", rasa: "senang" });
  assert.equal(k.checkpoint.length, 0, "checkpoint kosong ditolak");
  k = ubah(k, { jenis: "simpan-checkpoint", teks: "Menggambar panel kedua.", rasa: "senang" });
  assert.equal(k.checkpoint.length, 1);
  assert.equal(k.checkpoint[0].hari, k.hariKe);
  assert.equal(k.checkpoint[0].tanyaId, CHECKPOINT[0].id);
  assert.equal(CHECKPOINT[0].teks, "Bagian mana yang paling ingin kamu ulangi?");
  assert.ok(progresMisi(k).persen > 0);
  assert.equal(ubah(k, { jenis: "simpan-checkpoint", teks: "Lagi." }).checkpoint.length, 1, "satu checkpoint per hari");
  k = jalankan(k, [{ jenis: "maju-hari", hari: 1 }, { jenis: "simpan-checkpoint", teks: "Hari kedua." }]);
  assert.equal(k.checkpoint.length, 2);
  assert.equal(k.checkpoint[1].tanyaId, CHECKPOINT[1].id);
});

test("C: proyek disimpan sesudah semua langkah selesai, lengkap dengan bukti", () => {
  let k = buatContoh("berbeda", "misi");
  assert.equal(tahapPanduan(k), "revisi", "contoh: Nara sedang merevisi komik");
  assert.equal(ubah(k, { jenis: "simpan-proyek", catatan: {} }).proyek["komik-es"].tersimpanHari, null);
  assert.equal(ubah(k, { jenis: "selesai-langkah", langkahId: "revisi" }).proyek["komik-es"].selesai.revisi, undefined, "langkah tanpa isi tidak bisa selesai");

  const sebelum = progresMisi(k).persen;
  k = jalankan(k, [
    { jenis: "isi-langkah", langkahId: "revisi", teks: "Es mencair saat menerima panas dari sekitarnya." },
    { jenis: "bukti", bukti: "revisi" },
    { jenis: "selesai-langkah", langkahId: "revisi" },
    { jenis: "simpan-proyek", catatan: MISI["komik-sains"].proyek.catatanContoh },
  ]);
  const c = catatanProyek(k);
  assert.equal(c.isi.draf, "Es berubah jadi air.");
  assert.equal(c.isi.revisi, "Es mencair saat menerima panas dari sekitarnya.");
  assert.ok(c.bukti.draf && c.bukti.revisi, "draf dan revisi tersimpan di proyek yang sama");
  assert.equal(c.tersimpanHari, k.hariKe);
  assert.ok(progresMisi(k).persen > sebelum);
  assert.equal(tahapPanduan(k), "selesai");
});

test("C: rencana misi mengikuti durasi dan memakai 4C", () => {
  const c = EMPAT_C.map((x) => x.id);
  assert.deepEqual(c, ["concern", "control", "curiosity", "confidence"]);
  assert.ok(rencanaMisi("komik-sains", 3).length < rencanaMisi("komik-sains", 6).length);
  assert.ok(rencanaMisi("komik-sains", 12).some((f) => f.ulang));
  for (const misi of Object.values(MISI)) {
    assert.deepEqual(misi.proyek.langkah.map((l) => l.c), c, `${misi.id}: tiap langkah satu C`);
    for (const l of misi.proyek.langkah) assert.ok(misi.panduanOrtu[l.id], `${misi.id}: panduan ortu untuk ${l.id}`);
    assert.ok(misi.panduanOrtu.awal && misi.panduanOrtu.selesai);
    assert.ok(misi.usulOrtu.length > 0);
  }
  assert.equal(MISI["komik-sains"].panduanOrtu.revisi.judul, "Baca satu panel bersama {anak}");
});

// ── D. Parent Involvement ────────────────────────────────────────────────────────────────────

test("D: misi dari ortu muncul di daftar anak, dukungan tersimpan, aktivitas harian terbaca", () => {
  let k = buatContoh("berbeda", "misi");
  k = ubah(k, { jenis: "tambah-misi", sumber: "ortu", judul: "Komik resep kue keluarga", deskripsi: "Empat panel." });
  assert.equal(k.misiTambahan.length, 1);
  assert.equal(k.misiTambahan[0].sumber, "ortu");
  k = ubah(k, { jenis: "catat-dukungan", tahap: "revisi", judul: "Baca satu panel bersama Nara", catatan: "" });
  assert.equal(k.dukungan.length, 1);
  assert.equal(k.dukungan[0].hari, k.hariKe);

  const harian = aktivitasHarian(k, 14);
  assert.equal(harian.length, 14);
  assert.equal(harian[13].hari, k.hariKe);
  assert.equal(harian.reduce((j, d) => j + d.checkpoint, 0), k.checkpoint.length);
  assert.equal(harian.reduce((j, d) => j + d.langkah, 0), 3);

  k = jalankan(k, [{ jenis: "baca-materi", id: MATERI[0].id }, { jenis: "baca-materi", id: MATERI[0].id }, { jenis: "daftar-zoom", id: AGENDA[0].id }]);
  assert.deepEqual(k.materiDibaca, [MATERI[0].id]);
  assert.deepEqual(k.zoomDaftar, [AGENDA[0].id]);
});

// ── E. Reflection & Portfolio ────────────────────────────────────────────────────────────────

test("E: karya dibagikan atas pilihan anak, dan rekap memuat capaian serta dukungan", () => {
  const k = buatContoh("berbeda", "portofolio");
  const c = catatanProyek(k);
  assert.equal(c.dibagikan, true);
  assert.equal(c.catatan.inginUlang, MISI["komik-sains"].proyek.catatanContoh.inginUlang);
  assert.equal(k.dukungan.length, 1);
  assert.ok(k.checkpoint.length >= 6);
  assert.equal(catatanProyek(ubah(k, { jenis: "bagikan", nilai: false })).dibagikan, false);
  assert.deepEqual(statusPerjalanan(k).map((t) => t.status), ["selesai", "selesai", "selesai", "selesai", "selesai", "selesai"]);
});

// ── F. School Insight ────────────────────────────────────────────────────────────────────────

test("F: tiga sekolah, enam kelas, Nara di 7 Melati, tiap kelas punya siswa perlu perhatian", () => {
  assert.equal(SEKOLAH.length, 3);
  assert.equal(KELAS.length, 6);
  assert.equal(new Set(SISWA.map((x) => x.id)).size, SISWA.length, "id siswa unik");
  assert.equal(cariSiswa(ID_SISWA_HIDUP.nara).kelasId, "7-melati");
  assert.equal(cariSiswa(ID_SISWA_HIDUP.damar).kelasId, "4-anggrek");
  for (const kl of KELAS) {
    assert.ok(kl.siswa.length <= kl.jumlah);
    assert.ok(perluPerhatian(kl.siswa).some((x) => x.perhatian.jenis === "belum-menonjol"), `${kl.id}: siswa yang minatnya belum menonjol`);
    for (const x of kl.siswa) {
      assert.ok(ARAH_IDS.includes(x.utama) && ARAH_IDS.includes(x.kedua) && x.utama !== x.kedua, x.id);
      assert.ok(x.tahap >= 1 && x.tahap <= 5, x.id);
    }
    const c = corong(kl.siswa).map((t) => t.jumlah);
    assert.deepEqual([...c].sort((a, b) => b - a), c, `${kl.id}: corong tidak boleh membesar`);
  }
  assert.equal(CAKUPAN.walas.kelasId, "7-melati");
  assert.equal(CAKUPAN.kepsek.sekolahId, "smp");
});

test("F: saran tersedia di tiap tingkat dan kelompok memuat tiga peran", () => {
  const melati = cariKelas("7-melati");
  assert.ok(saranKelas(melati)[0].isi.includes("pengamat, pembuat visual, dan penyaji"));
  for (const sek of SEKOLAH) assert.ok(saranSekolah(sek).length >= 2, sek.id);
  for (const kl of KELAS) {
    const kelompok = susunKelompok(kl.siswa);
    assert.equal(kelompok.reduce((j, g) => j + g.anggota.length, 0), kl.siswa.length, `${kl.id}: semua siswa masuk kelompok`);
    for (const g of kelompok) assert.ok(g.anggota.every((a) => URUTAN_PERAN.includes(a.peran)));
  }
  const nara = peluangSiswa(cariSiswa(ID_SISWA_HIDUP.nara));
  assert.ok(nara.ruang.includes("IPA lewat proyek visual"));
  assert.ok(nara.ekskul.includes("ilustrasi"));
});

test("F: profil siswa di sekolah mengikuti alur keluarga, tanpa isi refleksi", () => {
  assert.equal(siswaHidup(keadaanAwal()), null, "sebelum screening keluarga, baris memakai data contoh");
  assert.equal(siswaHidup(buatContoh("berbeda", "cuplikan")), null, "hasil cuplikan belum sampai ke sekolah");

  const k = buatContoh("berbeda", "misi");
  const hidup = siswaHidup(k);
  assert.equal(hidup.id, ID_SISWA_HIDUP.nara);
  assert.equal(hidup.tahap, 3);
  assert.equal(hidup.fokus, "Menjelaskan ide lewat gambar");
  assert.equal(hidup.progres, progresMisi(k).persen);
  assert.ok(!JSON.stringify(hidup).includes(k.checkpoint[0].teks), "isi checkpoint tidak ikut ke sekolah");
  assert.equal(denganHidup(SISWA, hidup).find((x) => x.id === hidup.id).tahap, 3);
  assert.equal(profilTampil(cariSiswa(hidup.id), hidup).label, "berbeda");
  assert.equal(profilTampil(cariSiswa(ID_SISWA_HIDUP.damar), null).anak, null, "SD hanya sumber ortu");

  assert.equal(siswaHidup(buatContoh("sd", "portofolio")).id, ID_SISWA_HIDUP.damar);
  assert.deepEqual([0, 1, 3, 5].map((_, i) => tahapSekolah(buatContoh("berbeda", ["awal", "hasil", "misi", "portofolio"][i]))), [0, 1, 3, 5]);
});

// ── Data contoh, penyimpanan, registri layar ─────────────────────────────────────────────────

test("data contoh tiap tahap bisa dibangun untuk semua skenario", () => {
  for (const sk of SKENARIO_IDS) {
    let hariLalu = -1;
    for (const t of TAHAP_CONTOH) {
      const k = buatContoh(sk, t.id);
      assert.equal(k.skenario, sk);
      assert.ok(k.hariKe >= hariLalu, `${sk}/${t.id}: tanggal tidak mundur`);
      hariLalu = k.hariKe;
      for (const peran of ["ortu", "anak"]) assert.ok(tindakanUtama(k, peran).judul, `${sk}/${t.id}/${peran}`);
    }
    assert.equal(ulangTersedia(buatContoh(sk, "ulang")), true);
  }
});

test("keadaan bertahan saat dimuat ulang, simpanan rusak kembali ke awal", () => {
  const simpan = penyimpananPalsu();
  const k = buatContoh("selaras", "misi");
  simpanKeadaan(simpan, k);
  assert.deepEqual(muatKeadaan(simpan), k);

  simpan.setItem(KUNCI_KEADAAN, "{rusak");
  assert.deepEqual(muatKeadaan(simpan), keadaanAwal());
  simpan.setItem(KUNCI_KEADAAN, JSON.stringify({ ...k, versi: 99 }));
  assert.deepEqual(muatKeadaan(simpan), keadaanAwal());
  assert.deepEqual(muatKeadaan(null), keadaanAwal());
  assert.doesNotThrow(() => simpanKeadaan({ setItem: () => { throw new Error("penuh"); } }, k));
});

test("layar keluarga: tindakan utama dan tombol kembali selalu menuju layar yang ada", () => {
  const semua = new Set([...LAYAR_KELUARGA.ortu, ...LAYAR_KELUARGA.anak]);
  for (const [anak, induk] of Object.entries(INDUK_LAYAR)) assert.ok(semua.has(anak) && semua.has(induk), `${anak} -> ${induk}`);
  for (const l of LAYAR_TAMU) assert.ok(LAYAR_KELUARGA.ortu.includes(l));
  for (const sk of SKENARIO_IDS) {
    for (const t of TAHAP_CONTOH) {
      for (const peran of ["ortu", "anak"]) {
        const tindakan = tindakanUtama(buatContoh(sk, t.id), peran);
        if (tindakan.layar) assert.ok(LAYAR_KELUARGA[peran].includes(tindakan.layar), `${sk}/${t.id}/${peran}: ${tindakan.layar}`);
        assert.equal(Boolean(tindakan.tombol), Boolean(tindakan.layar));
      }
    }
  }
});

test("pemakaian pertama: perkenalan, lalu selamat datang; tamu tidak bisa membuka layar akun", () => {
  const awal = keadaanAwal();
  assert.equal(layarEfektif(awal, "ortu", "beranda", false), "kenalan");
  assert.equal(layarEfektif(awal, "ortu", "beranda", true), "landing");
  assert.equal(layarEfektif(awal, "ortu", "perkembangan", true), "landing");
  assert.equal(layarEfektif(awal, "ortu", "hasil", true), "landing", "belum ada screening");
  assert.equal(layarEfektif(awal, "anak", "misi", true), "screening", "anak tanpa akun hanya melihat kuesioner");

  const trial = buatContoh("berbeda", "cuplikan");
  assert.equal(layarEfektif(trial, "ortu", "hasil", false), "hasil", "trial yang berjalan tidak kembali ke perkenalan");
  assert.equal(tataLayar(trial, "ortu", "hasil"), "sub", "tamu tidak punya navigasi bawah");

  const masuk = buatContoh("berbeda", "hasil");
  for (const l of ["kenalan", "landing", "usia", "daftar", "login"]) assert.equal(layarEfektif(masuk, "ortu", l), "beranda");
  assert.equal(layarEfektif(masuk, "ortu", "screening"), "screening");
  assert.equal(tataLayar(masuk, "ortu", "beranda"), "tab");
  assert.equal(tataLayar(masuk, "ortu", "portofolio"), "sub");
  assert.equal(tataLayar(masuk, "ortu", "screening"), "penuh");
  for (const peran of ["ortu", "anak"]) {
    assert.equal(TAB_KELUARGA[peran].length, 5);
    for (const l of TAB_KELUARGA[peran]) assert.ok(LAYAR_KELUARGA[peran].includes(l));
  }
  for (const l of LAYAR_PENUH) assert.ok(LAYAR_KELUARGA.ortu.includes(l));
});

test("nama isian keluarga dipakai di hasil, panduan, dan profil sekolah", () => {
  let k = ubah(keadaanAwal(), { jenis: "mulai-trial", jenjang: "smp", usia: 14, nama: "  Kinan  " });
  assert.equal(anakAktif(k).nama, "Kinan");
  assert.equal(anakAktif(k).inisial, "KI");
  k = isiKirim(isiKirim(k, "ortu"), "anak");
  k = jalankan(k, [{ jenis: "daftar", namaOrtu: "Bu Rahma", wa: "0812-3456-7890" }, { jenis: "pilih-paket", jenis_paket: "pendampingan", durasi: 3 }, { jenis: "bayar", metode: "va" }]);
  assert.equal(k.akun.wa, "081234567890");
  assert.equal(k.pembayaran.metode, "va");
  assert.match(k.pembayaran.nomor, /^FM-\d{4}-\d{4}$/);
  const hasil = hasilPutaranAktif(k);
  assert.ok(hasil.cuplikan.startsWith("Kinan "));
  assert.ok(hasil.ceritaOrtu.startsWith("Bu Rahma "));
  assert.ok(!JSON.stringify(hasil).includes("{anak}") && !JSON.stringify(hasil).includes("{ortu}"));
  assert.equal(siswaHidup(k).nama, "Kinan");
  assert.ok(notifikasi(buatContoh("berbeda", "misi"), "ortu").some((n) => n.layar === "perkembangan"));
  assert.ok(notifikasi(buatContoh("berbeda", "misi"), "anak").some((n) => n.layar === "checkpoint"));
  assert.ok(!JSON.stringify(buatContoh("sd", "portofolio")).includes("{anak}"), "nama terisi di data contoh SD");
});

test("teks prototipe tanpa em-dash dan tanpa kata klise", () => {
  const EM_DASH = String.fromCharCode(0x2014);
  const KLISE = /sangat penting|perlu dicatat|pada dasarnya|sesungguhnya|tentu saja|dengan demikian|\bmerupakan\b|\bterdapat\b|komprehensif|holistik|\brobust\b|seamless|synergy|leverage|utilize|\bdelve\b/i;
  const akar = new URL("./", import.meta.url);
  const berkas = [];
  const telusur = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const url = new URL(e.name + (e.isDirectory() ? "/" : ""), dir);
      if (e.isDirectory()) telusur(url);
      else if (/\.(js|jsx|css)$/.test(e.name) && !e.name.endsWith(".test.js")) berkas.push(url);
    }
  };
  telusur(akar);
  assert.ok(berkas.length > 15);
  for (const url of berkas) {
    const teks = readFileSync(url, "utf8");
    assert.ok(!teks.includes(EM_DASH), `em-dash di ${url.pathname}`);
    const klise = KLISE.exec(teks);
    assert.ok(!klise, `kata klise "${klise?.[0]}" di ${url.pathname}`);
  }
});
