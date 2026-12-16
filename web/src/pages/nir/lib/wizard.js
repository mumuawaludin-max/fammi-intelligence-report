// Fungsi murni wizard Template Laporan di CMS (keputusan C6, arsitektur.md 9.1):
// instrumenDariSetup, usulkanPemetaan, datasetEkstrem.

import { keTeks } from "./angka.js";
import { bangunDataset } from "./dataset.js";
import { buatIsu } from "./isu.js";
import { ASAL_RAPOR, BATAS, POLA_TOKEN } from "./kontrak.js";
import { daftarIndikator, normalisasiTemplate, periksaBatasInstrumen, spekPeran, tingkatBernilai } from "./template.js";
import { jarakEdit, spasiTunggal } from "./teks.js";

// ---------------------------------------------------------------------------------------------
// instrumenDariSetup

/**
 * Susun instrumen dari baris dua tabel Setup Superhuman.
 * @param {{ karakter: Array<Record<string, unknown>>, rubrik: Array<Record<string, unknown>> }} setup
 * @param {{ karakter: {id, kolom: {nama, kode}}, rubrik: {id, kolom: {kode, teks, kode_karakter}} }} tabelSetup
 */
export function instrumenDariSetup(setup, tabelSetup) {
  const galat = [];
  const peringatan = [];
  const kk = tabelSetup?.karakter?.kolom ?? {};
  const kr = tabelSetup?.rubrik?.kolom ?? {};
  const karakter = [];
  const kodeTerpakai = new Set();

  (setup?.karakter ?? []).forEach((baris, i) => {
    const kode = spasiTunggal(keTeks(baris?.[kk.kode]));
    const nama = spasiTunggal(keTeks(baris?.[kk.nama]));
    if (!kode && !nama) return;
    if (!kode) {
      galat.push(buatIsu("kode_kosong", `Baris karakter ke-${i + 1} tanpa kode.`, { baris: i + 1 }));
      return;
    }
    if (kodeTerpakai.has(kode)) {
      galat.push(buatIsu("kode_ganda", `Kode karakter ${kode} muncul lebih dari sekali.`, { kode, baris: i + 1 }));
      return;
    }
    kodeTerpakai.add(kode);
    karakter.push({ kode, nama, nama_sumber: nama, indikator: [] });
  });

  (setup?.rubrik ?? []).forEach((baris, i) => {
    const kode = spasiTunggal(keTeks(baris?.[kr.kode]));
    const teks = spasiTunggal(keTeks(baris?.[kr.teks]));
    const acuan = spasiTunggal(keTeks(baris?.[kr.kode_karakter]));
    if (!kode && !teks && !acuan) return;
    if (!kode) {
      galat.push(buatIsu("kode_kosong", `Baris rubrik ke-${i + 1} tanpa kode indikator.`, { baris: i + 1 }));
      return;
    }
    if (kodeTerpakai.has(kode)) {
      galat.push(buatIsu("kode_ganda", `Kode ${kode} muncul lebih dari sekali.`, { kode, baris: i + 1 }));
      return;
    }
    kodeTerpakai.add(kode);
    // Kode karakter di rubrik bisa berupa kode atau nama karakter (kolom relasi).
    const induk = karakter.find((k) => k.kode === acuan) ?? karakter.find((k) => k.nama_sumber === acuan);
    if (!induk) {
      galat.push(buatIsu("indikator_tanpa_karakter", `Indikator ${kode} merujuk karakter "${acuan}" yang tidak ada.`, { kode, baris: i + 1 }));
      return;
    }
    induk.indikator.push({ kode, teks });
  });

  for (const k of karakter) {
    if (!k.indikator.length) galat.push(buatIsu("karakter_tanpa_indikator", `Karakter ${k.kode} belum punya indikator.`, { kode: k.kode }));
  }
  const instrumen = { karakter };
  for (const g of periksaBatasInstrumen(instrumen)) {
    if (!galat.some((x) => x.kode === g.kode && x.lokasi?.kode === g.lokasi?.kode)) galat.push(g);
  }
  return { instrumen, galat, peringatan };
}

// ---------------------------------------------------------------------------------------------
// usulkanPemetaan

/** Normalisasi judul kolom untuk perbandingan: huruf besar, hanya huruf dan angka. */
function judulNormal(teks) {
  return String(teks ?? "").toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function angkaDalam(teks) {
  return (String(teks ?? "").match(/\d+/g) ?? []).join(",");
}

function kemiripanJudul(a, b) {
  const x = judulNormal(a);
  const y = judulNormal(b);
  if (!x || !y) return 0;
  // Angka wajib sama: PERSENK1P1 tidak boleh diusulkan untuk PERSENK1P2.
  if (angkaDalam(a) !== angkaDalam(b)) return 0;
  return 1 - jarakEdit(x, y) / Math.max(x.length, y.length);
}

const AMBANG_JUDUL_MIRIP = 0.75;

/**
 * Judul bawaan untuk template baru yang belum punya judul acuan. Nama, kelas, jenjang, dan nilai
 * akhir dicocokkan persis setelah normalisasi; karakter dan indikator lewat kodenya (judul yang
 * berakhir dengan kode, angka wajib sama). Admin tetap wajib memeriksa usulan ini.
 */
const JUDUL_BAWAAN = {
  nama: ["Nama", "Nama Siswa", "Nama Lengkap", "Nama Murid"],
  kelas: ["Kelas", "Rombel"],
  jenjang: ["Jenjang", "Tingkat"],
  nilai_akhir: ["GRAND PERSEN", "Nilai Akhir", "Persen Akhir"],
};

function cocokBawaan(p, namaKolom) {
  const judul = judulNormal(namaKolom);
  if (!judul) return false;
  const titik = p.indexOf(".");
  if (titik < 0) return (JUDUL_BAWAAN[p] ?? []).some((x) => judulNormal(x) === judul);
  const kode = judulNormal(p.slice(titik + 1));
  if (!kode || angkaDalam(namaKolom) !== angkaDalam(p.slice(titik + 1))) return false;
  // Karakter: "TOTAL K1 PERSEN", "TOTAL K1", "PERSEN K1". Indikator: judul berakhir dengan kodenya.
  if (p.startsWith("karakter.")) return [`TOTAL${kode}PERSEN`, `TOTAL${kode}`, `PERSEN${kode}`].includes(judul);
  return judul.endsWith(kode);
}

/** Daftar peran yang perlu dipetakan menurut template (urutan tetap). */
function daftarPeran(t) {
  const peran = ["nama", "kelas"];
  if (t.sumber.jenjang?.cara === "kolom") peran.push("jenjang");
  if (t.aturan.nilai_akhir.cara === "kolom") peran.push("nilai_akhir");
  if (t.aturan.nilai_karakter.cara === "kolom") for (const k of t.instrumen.karakter) peran.push(`karakter.${k.kode}`);
  for (const i of daftarIndikator(t)) peran.push(`indikator.${i.kode}`);
  return peran;
}

/**
 * Usulan pemetaan kolom dari struktur dokumen Superhuman.
 * @param {{ tabel: Array<{id, nama, jenis, kolom: Array<{id, nama}>}> }} struktur respons struktur-dokumen
 * @param {object} template template yang sedang disusun (judul kolom dipakai sebagai acuan)
 * @param {{ template_lama?: object }} [opsi]
 */
export function usulkanPemetaan(struktur, template, opsi = {}) {
  const t = normalisasiTemplate(template);
  const lama = opsi.template_lama ? normalisasiTemplate(opsi.template_lama) : null;
  const daftarTabel = struktur?.tabel ?? [];
  const peran = daftarPeran(t);

  const judulAcuan = (p) => spekPeran(t, p)?.judul ?? (lama ? spekPeran(lama, p)?.judul : null) ?? null;

  // Pilih tabel siswa: id template, id template lama, lalu tabel dengan judul kolom paling cocok.
  let tabel = null;
  for (const id of [t.sumber.tabel_siswa?.id, lama?.sumber.tabel_siswa?.id]) {
    if (!tabel && id) tabel = daftarTabel.find((x) => x.id === id) ?? null;
  }
  if (!tabel) {
    let terbaik = 0;
    for (const x of daftarTabel) {
      if (x.jenis && x.jenis !== "tabel") continue;
      const judul = new Set((x.kolom ?? []).map((k) => judulNormal(k.nama)));
      const skor = peran.filter((p) => (judulAcuan(p) ? judul.has(judulNormal(judulAcuan(p))) : (x.kolom ?? []).some((k) => cocokBawaan(p, k.nama)))).length;
      if (skor > terbaik) {
        terbaik = skor;
        tabel = x;
      }
    }
  }

  const usulan = Object.fromEntries(peran.map((p) => [p, null]));
  if (tabel) {
    const kolom = tabel.kolom ?? [];
    const terpakai = new Set();
    const pasang = (p, k, dasar) => {
      usulan[p] = { id: k.id, judul: k.nama, dasar };
      terpakai.add(k.id);
    };
    // 1. id kolom template lama yang masih ada.
    if (lama) {
      for (const p of peran) {
        const id = spekPeran(lama, p)?.id;
        const k = id && kolom.find((x) => x.id === id && !terpakai.has(x.id));
        if (k) pasang(p, k, "id_lama");
      }
    }
    // 2. judul persis setelah normalisasi.
    for (const p of peran) {
      if (usulan[p] || !judulAcuan(p)) continue;
      const k = kolom.find((x) => !terpakai.has(x.id) && judulNormal(x.nama) === judulNormal(judulAcuan(p)));
      if (k) pasang(p, k, "judul_persis");
    }
    // 2b. Template baru tanpa judul acuan: judul bawaan, hanya bila tepat satu kolom cocok.
    for (const p of peran) {
      if (usulan[p] || judulAcuan(p)) continue;
      const cocok = kolom.filter((x) => !terpakai.has(x.id) && cocokBawaan(p, x.nama));
      if (cocok.length === 1) pasang(p, cocok[0], "judul_bawaan");
    }
    // 3. judul mirip, pasangan terbaik lebih dulu supaya tidak rakus.
    const calon = [];
    for (const p of peran) {
      if (usulan[p] || !judulAcuan(p)) continue;
      for (const k of kolom) {
        if (terpakai.has(k.id)) continue;
        const skor = kemiripanJudul(judulAcuan(p), k.nama);
        if (skor >= AMBANG_JUDUL_MIRIP) calon.push({ p, k, skor });
      }
    }
    calon.sort((a, b) => b.skor - a.skor || peran.indexOf(a.p) - peran.indexOf(b.p));
    for (const { p, k } of calon) {
      if (usulan[p] || terpakai.has(k.id)) continue;
      pasang(p, k, "judul_mirip");
    }
  }

  const hasil = { nama: usulan.nama, kelas: usulan.kelas, jenjang: usulan.jenjang ?? null, nilai_akhir: usulan.nilai_akhir ?? null, karakter: {}, indikator: {} };
  for (const p of peran) {
    if (p.startsWith("karakter.")) hasil.karakter[p.slice(9)] = usulan[p];
    if (p.startsWith("indikator.")) hasil.indikator[p.slice(10)] = usulan[p];
  }
  return {
    tabel_siswa: tabel ? { id: tabel.id, nama: tabel.nama } : null,
    kolom: hasil,
    belum: peran.filter((p) => !usulan[p]),
  };
}

// ---------------------------------------------------------------------------------------------
// datasetEkstrem

/** Teks huruf lebar sepanjang n, selang-seling W dan M, diawali penanda supaya bisa dikenali. */
function teksLebar(n, awal = "") {
  let t = awal;
  while (t.length < n) t += t.length % 2 ? "M" : "W";
  return t.slice(0, n);
}

/** Token sintetis berpola sah (bukan token sungguhan). */
export const TOKEN_EKSTREM = "WMWMWMWMWMWMWMWMWMWMWM";

/**
 * Dataset satu kelas satu siswa dengan teks terpanjang di semua slot, untuk uji luber PDF dan web.
 * @param {object} template
 * @param {{ tautanRapor?: (token: string) => string }} [opsi] pembentuk tautan resmi (bersama/tautan.js)
 */
export function datasetEkstrem(template, opsi = {}) {
  const t = normalisasiTemplate(template);
  const bernilai = tingkatBernilai(t.skala);
  const nilaiTingkat = (x) => (t.skala.jenis === "rentang" ? x.min : x.nilai);
  const urutTinggi = [...bernilai].sort((a, b) => nilaiTingkat(b) - nilaiTingkat(a));
  const tertinggi = urutTinggi.find((x) => x.tercapai) ?? urutTinggi[0];
  // Tingkat kedua: tingkat di bawah tertinggi yang bukan perlu perhatian, supaya karakter teratas
  // dan Berita Baik tidak pernah seri dengan karakter lain.
  const kedua = urutTinggi.find((x) => nilaiTingkat(x) < nilaiTingkat(tertinggi) && !x.perlu_perhatian) ?? tertinggi;
  const pp = [...urutTinggi].reverse().find((x) => x.perlu_perhatian) ?? null;

  // Karakter teratas = karakter yang memuat indikator terpanjang (Berita Baik terpanjang).
  const semuaInd = daftarIndikator(t);
  const terpanjang = [...semuaInd].sort((a, b) => b.teks.length - a.teks.length || semuaInd.indexOf(a) - semuaInd.indexOf(b))[0];
  const karTeratas = terpanjang?.karakter;
  // Perlu perhatian = indikator terpanjang di luar karakter teratas, sebanyak maks_perlu_perhatian_pdf.
  const calonPp = semuaInd.filter((i) => i.karakter !== karTeratas).sort((a, b) => b.teks.length - a.teks.length);
  const kodePp = new Set(pp ? calonPp.slice(0, t.aturan.maks_perlu_perhatian_pdf).map((i) => i.kode) : []);

  // Template sementara: kolom berkunci peran, nilai dihitung dari indikator.
  const sementara = normalisasiTemplate(template);
  sementara.sumber.format_nilai = "otomatis";
  sementara.sumber.jenjang = { cara: "kolom", urutan: "alami" };
  sementara.sumber.kelas = { buang_teks: [], pemisah: "\\|", sinonim: {}, huruf_besar: false, token_pertama_wajib_jenjang: false };
  sementara.sumber.nama_siswa = { kunci: ["trim", "spasi_tunggal", "huruf_besar"], tampil: "apa_adanya" };
  sementara.sumber.kolom = { nama: { judul: "nama" }, kelas: { judul: "kelas" }, jenjang: { judul: "jenjang" }, nilai_akhir: null, karakter: {}, indikator: {} };
  for (const i of semuaInd) sementara.sumber.kolom.indikator[i.kode] = { judul: i.kode };
  sementara.aturan.nilai_akhir = { cara: "rata_karakter" };
  sementara.aturan.nilai_karakter = { cara: "rata_indikator" };
  sementara.aturan.cek_silang = { aktif: false };
  sementara.aturan.tahan_pdf = { ...sementara.aturan.tahan_pdf, proporsi_dinilai_kurang_dari: 0 };
  delete sementara.sidik_formula;

  const nama = teksLebar(BATAS.panjang_nama_siswa);
  const labelKelas = teksLebar(BATAS.panjang_label_kelas);
  const kunciKelas = "1";
  const baris = { nama, kelas: kunciKelas, jenjang: "1" };
  for (const i of semuaInd) {
    const tingkat = kodePp.has(i.kode) ? pp : i.kode === terpanjang.kode ? tertinggi : kedua;
    baris[i.kode] = nilaiTingkat(tingkat);
  }

  const orang = teksLebar(BATAS.panjang_nama_orang_ekstrem);
  const kelengkapan = {
    periode: {
      label: teksLebar(BATAS.panjang_label_periode),
      tempat: teksLebar(BATAS.panjang_tempat),
      tanggal: teksLebar(BATAS.panjang_tanggal),
      kepala_sekolah: orang,
    },
    kelas: [{ kunci: kunciKelas, label: labelKelas, wali_kelas: orang }],
  };
  const sumber = {
    jalur: "csv",
    dokumen: [{ petunjuk_jenjang: "ekstrem", kunci_kolom: "judul", kolom: Object.keys(baris).map((j) => ({ judul: j })), baris: [baris] }],
    kelengkapan,
  };
  const dataset = bangunDataset(sumber, sementara, { sekolah_nama: teksLebar(BATAS.panjang_nama_sekolah) });
  dataset.periode.template = JSON.parse(JSON.stringify(template));
  dataset.periode.sidik_formula_hasil = {};
  dataset.periode.sumber = { jalur: "ekstrem", dokumen: [] };

  const tindakLanjut = {};
  for (const s of dataset.siswa) {
    for (const tl of s.tindak_lanjut) {
      tindakLanjut[`${tl.indikator}|${tl.kategori}`] = Array.from({ length: t.tindak_lanjut.jumlah_tahap }, () => teksLebar(BATAS.panjang_tahap));
    }
  }

  const token = TOKEN_EKSTREM;
  if (!POLA_TOKEN.test(token)) throw new Error("nir:token_ekstrem_tidak_sah");
  const tautan = opsi.tautanRapor ? opsi.tautanRapor(token) : `${ASAL_RAPOR}/r/${token}`;
  return { dataset, kelengkapan, tindakLanjut, tautan, token };
}
