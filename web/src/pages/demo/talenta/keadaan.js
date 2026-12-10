/**
 * Keadaan bersama prototipe Talent & Life Design: satu profil anak yang terhubung dengan ortu dan
 * kelasnya. Semua layar (anak, ortu, wali kelas, kepala sekolah, yayasan) membaca dari sini, jadi
 * catatan di satu layar langsung tampak di layar lain.
 *
 * Berkas JS biasa tanpa React supaya bisa diuji di node (keadaan.test.js). Isinya data contoh di
 * browser: tidak ada panggilan server. Penyimpanannya sessionStorage (bertahan saat pindah peran
 * dan muat ulang, hilang saat tab ditutup) karena ini demo, bukan data pengguna.
 */
import { HARI_SCREENING_ULANG, cariJenjang, pertanyaanForm } from "./data/instrumen.js";
import { cariSkenario, hasilPutaran } from "./data/hasilContoh.js";
import { CHECKPOINT, TARGET_CHECKPOINT, cariMisi, checkpointKe, isiNama, langkahAktif } from "./data/misi.js";
import { AGENDA } from "./data/psikoedukasi.js";

export const VERSI = 2;
export const KUNCI_KEADAAN = "fammi.demo.talenta.v1";

/** Hari pertama demo. `hariKe` di keadaan adalah selisih hari dari tanggal ini. */
export const TANGGAL_MULAI = new Date(2026, 10, 16);

export function tanggalHari(hari) {
  const t = new Date(TANGGAL_MULAI);
  t.setDate(t.getDate() + hari);
  return t;
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "16 Nov 2026" */
export function formatTanggal(hari) {
  const t = tanggalHari(hari);
  return `${t.getDate()} ${BULAN[t.getMonth()]} ${t.getFullYear()}`;
}

/** "16 Nov" */
export function formatTanggalPendek(hari) {
  const t = tanggalHari(hari);
  return `${t.getDate()} ${BULAN[t.getMonth()]}`;
}

function putaranBaru(ke, hari) {
  // dibuka: hasil putaran ini sudah pernah dibuka (layar "menyusun hasil" hanya tampil sekali).
  return { ke, hari, selesaiHari: null, dibuka: false, form: { ortu: { jawaban: {}, terkirim: false }, anak: { jawaban: {}, terkirim: false } } };
}

export function keadaanAwal(skenario = "berbeda") {
  return {
    versi: VERSI,
    skenario: cariSkenario(skenario).id,
    hariKe: 0,
    nomor: 0,
    jalur: null,
    akun: { terdaftar: false, masuk: false },
    profil: null,
    paketPilihan: null,
    paket: null,
    pembayaran: null,
    putaran: [],
    suara: { anak: null, ortu: null },
    fokus: null,
    checkpoint: [],
    proyek: {},
    misiTambahan: [],
    dukungan: [],
    materiDibaca: [],
    zoomDaftar: [],
  };
}

// ── Pembaca ──────────────────────────────────────────────────────────────────────────────────

/** Anak yang sedang didampingi: nama dari skenario, usia dan jenjang dari isian demo. */
const GELAR = /^(ibu|bapak|bu|pak)\s+/i;

function rapikanNama(nama) {
  return String(nama || "").replace(/\s+/g, " ").trim().slice(0, 24);
}

// Buang kunci tanpa nilai supaya keadaan sama persis sesudah disimpan dan dimuat ulang.
function tanpaKosong(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== ""));
}

function inisial(nama) {
  return nama.replace(GELAR, "").slice(0, 2).toUpperCase();
}

export function anakAktif(k) {
  const dasar = cariSkenario(k.skenario).anak;
  const jenjang = k.profil?.jenjang || dasar.jenjang;
  const nama = k.profil?.nama || dasar.nama;
  return {
    ...dasar,
    nama,
    inisial: inisial(nama),
    jenjang,
    usia: k.profil?.usia || dasar.usia,
    kelas: jenjang === dasar.jenjang ? dasar.kelas : null,
    labelJenjang: cariJenjang(jenjang)?.label || "",
  };
}

/** Ortu pemilik akun: nama dari isian Daftar Akun, atau nama contoh skenario. */
export function ortuAktif(k) {
  const dasar = cariSkenario(k.skenario).ortu;
  const nama = k.akun.nama || dasar.nama;
  return { ...dasar, nama, inisial: inisial(nama), wa: k.akun.wa || "" };
}

/** Form yang wajib dikirim: ortu saja untuk TK/SD, ortu dan anak untuk SMP/SMA. */
export function formPerlu(k) {
  return cariJenjang(anakAktif(k).jenjang)?.form || ["ortu"];
}

export function duaForm(k) {
  return formPerlu(k).length > 1;
}

export function putaranAktif(k) {
  return k.putaran.length ? k.putaran[k.putaran.length - 1] : null;
}

export function putaranLengkap(k, putaran) {
  return Boolean(putaran) && formPerlu(k).every((p) => putaran.form[p].terkirim);
}

/** Putaran yang semua formnya sudah dikirim, urut dari yang pertama. */
export function putaranSelesai(k) {
  return k.putaran.filter((p) => putaranLengkap(k, p));
}

/** Jawaban satu form sudah lengkap dan boleh dikirim. */
export function formLengkap(k, peran) {
  const p = putaranAktif(k);
  if (!p) return false;
  return pertanyaanForm(peran, p.ke).every((q) => {
    const j = p.form[peran].jawaban[q.id];
    return q.jenis === "pilih" ? Array.isArray(j) && j.length > 0 : Number.isInteger(j);
  });
}

/** "tamu" (cuplikan), "screening" (hasil lengkap dan rekomendasi), atau "pendampingan" (misi). */
export function akses(k) {
  return k.paket ? k.paket.jenis : "tamu";
}

/** Hasil satu putaran dengan nama anak dan ortu yang sedang dipakai terisi di teksnya. */
export function hasilUntuk(k, ke) {
  const hasil = hasilPutaran(k.skenario, ke);
  const anak = anakAktif(k).nama;
  const ortu = ortuAktif(k).nama;
  const isi = (teks) => (teks ? isiNama(teks, anak).replaceAll("{ortu}", ortu) : teks);
  return { ...hasil, cuplikan: isi(hasil.cuplikan), ceritaAnak: isi(hasil.ceritaAnak), ceritaOrtu: isi(hasil.ceritaOrtu), bahanObrolan: hasil.bahanObrolan.map(isi) };
}

/** Sisa hari sampai screening ulang boleh diisi; 0 berarti sudah boleh. null bila belum relevan. */
export function hariMenujuUlang(k) {
  const p = putaranAktif(k);
  if (!p || !putaranLengkap(k, p) || akses(k) === "tamu") return null;
  return Math.max(0, p.selesaiHari + HARI_SCREENING_ULANG - k.hariKe);
}

export function ulangTersedia(k) {
  return hariMenujuUlang(k) === 0;
}

export function misiAktif(k) {
  return k.fokus ? cariMisi(k.fokus.misiId) : null;
}

export function catatanProyek(k) {
  const misi = misiAktif(k);
  return (misi && k.proyek[misi.proyek.id]) || { isi: {}, selesai: {}, bukti: {}, catatan: null, tersimpanHari: null, dibagikan: false };
}

/** Progres fase pertama: langkah proyek yang selesai ditambah checkpoint yang tercatat. */
export function progresMisi(k) {
  const misi = misiAktif(k);
  if (!misi) return { persen: 0, langkah: 0, totalLangkah: 0, checkpoint: 0 };
  const catatan = catatanProyek(k);
  const totalLangkah = misi.proyek.langkah.length;
  const langkah = misi.proyek.langkah.filter((l) => catatan.selesai[l.id]).length;
  const tersimpan = catatan.tersimpanHari !== null ? 1 : 0;
  const cp = Math.min(k.checkpoint.length, TARGET_CHECKPOINT);
  const persen = Math.round(((langkah + tersimpan + cp) / (totalLangkah + 1 + TARGET_CHECKPOINT)) * 100);
  return { persen, langkah, totalLangkah, checkpoint: k.checkpoint.length };
}

/** Checkpoint hari ini (hariKe), atau null bila belum diisi. */
export function checkpointHariIni(k) {
  return k.checkpoint.find((c) => c.hari === k.hariKe) || null;
}

/** Pertanyaan checkpoint berikutnya, bergiliran menurut jumlah yang sudah diisi. */
export function pertanyaanCheckpoint(k) {
  const tanya = checkpointKe(k.checkpoint.length);
  return { ...tanya, contoh: misiAktif(k)?.contohCheckpoint?.[tanya.id] || tanya.contoh };
}

/** Kunci panduan ortu yang sesuai tahap misi anak saat ini. */
export function tahapPanduan(k) {
  const misi = misiAktif(k);
  if (!misi) return null;
  const catatan = catatanProyek(k);
  if (catatan.tersimpanHari !== null) return "selesai";
  const aktif = langkahAktif(misi, catatan);
  if (!aktif) return "selesai";
  const adaKegiatan = Object.keys(catatan.selesai).length > 0 || k.checkpoint.length > 0;
  return adaKegiatan ? aktif.id : "awal";
}

/**
 * Aktivitas per hari selama `banyak` hari terakhir sampai hari ini: checkpoint dan langkah proyek.
 * Hari sebelum demo dimulai ikut tampil (kosong) supaya jendelanya selalu sama lebar.
 */
export function aktivitasHarian(k, banyak = 14) {
  const mulai = k.hariKe - banyak + 1;
  const catatan = catatanProyek(k);
  const hariLangkah = Object.values(catatan.selesai).map((x) => x.hari);
  return Array.from({ length: banyak }, (_, i) => {
    const hari = mulai + i;
    return {
      hari,
      checkpoint: k.checkpoint.filter((c) => c.hari === hari).length,
      langkah: hariLangkah.filter((h) => h === hari).length,
    };
  });
}

/**
 * Enam tahap perjalanan Talent & Life Design untuk satu keluarga, masing-masing "selesai",
 * "aktif", atau "nanti". Dipakai bilah perjalanan di semua tampilan.
 */
export const PERJALANAN = [
  { id: "screening", huruf: "A", label: "Screening Berkala", ringkas: "Anak dan ortu mengisi, diulang tiap enam bulan." },
  { id: "pemetaan", huruf: "B", label: "Pemetaan Potensi", ringkas: "Dua sudut pandang dibaca bersama, satu fokus disepakati." },
  { id: "misi", huruf: "C", label: "Misi Personal", ringkas: "Checkpoint harian dan proyek sesuai fokus." },
  { id: "ortu", huruf: "D", label: "Peran Orangtua", ringkas: "Panduan sesuai tahap misi, psikoedukasi, dan Zoom." },
  { id: "portofolio", huruf: "E", label: "Refleksi & Portofolio", ringkas: "Bukti kegiatan dan perubahan karya." },
  { id: "sekolah", huruf: "F", label: "Insight Sekolah", ringkas: "Pemetaan individu, kelas, dan sekolah." },
];

export function statusPerjalanan(k) {
  const selesai = putaranSelesai(k).length > 0;
  const catatan = catatanProyek(k);
  const adaKegiatan = k.checkpoint.length > 0 || Object.keys(catatan.selesai).length > 0;
  const lulus = {
    screening: selesai,
    pemetaan: Boolean(k.fokus),
    misi: Boolean(k.fokus) && k.checkpoint.length > 0 && catatan.tersimpanHari !== null,
    ortu: k.dukungan.length > 0,
    portofolio: catatan.tersimpanHari !== null && catatan.dibagikan,
    sekolah: false,
  };
  lulus.sekolah = lulus.misi && lulus.ortu && lulus.portofolio;
  const terbuka = {
    screening: true,
    pemetaan: selesai,
    misi: Boolean(k.fokus),
    ortu: Boolean(k.fokus),
    portofolio: adaKegiatan,
    // Sekolah menerima pemetaan sejak hasil lengkap terbuka, bukan dari cuplikan.
    sekolah: selesai && akses(k) !== "tamu",
  };
  return PERJALANAN.map((t) => ({ ...t, status: lulus[t.id] ? "selesai" : terbuka[t.id] ? "aktif" : "nanti" }));
}

/** Tahap siswa ini di corong sekolah (lihat TAHAP_PERJALANAN di data/sekolah.js); 0 = belum screening. */
export function tahapSekolah(k) {
  if (!putaranSelesai(k).length || akses(k) === "tamu") return 0;
  const catatan = catatanProyek(k);
  if (catatan.tersimpanHari !== null) return 5;
  if (k.dukungan.length > 0) return 4;
  if (k.checkpoint.length > 0 || Object.keys(catatan.selesai).length > 0) return 3;
  return k.fokus ? 2 : 1;
}

/**
 * Satu tindakan utama sesuai status pengguna. `layar` adalah id layar aplikasi keluarga.
 * peran: "ortu" atau "anak".
 */
export function tindakanUtama(k, peran) {
  const anak = anakAktif(k);
  const p = putaranAktif(k);
  const lengkap = putaranLengkap(k, p);
  const tingkat = akses(k);

  if (peran === "anak") {
    if (duaForm(k)) {
      if (!p) return { judul: "Belum ada yang perlu diisi", teks: "Dimulai dari ortu.", tombol: null, layar: null };
      if (!p.form.anak.terkirim) return { judul: p.ke > 1 ? "Isi Screening Ulang" : "Giliranmu mengisi", teks: "Jawab tentang dirimu.", tombol: p.ke > 1 ? "Isi Screening Ulang" : "Isi Form Anak", layar: "screening" };
      if (!lengkap) return { judul: "Formmu sudah terkirim", teks: "Menunggu form ortu.", tombol: null, layar: null };
      if (ulangTersedia(k)) return { judul: "Sudah enam bulan", teks: "Saatnya melihat lagi apa yang berubah.", tombol: "Isi Screening Ulang", layar: "screening" };
    } else if (!lengkap) {
      // TK dan SD: screening hanya dari ortu. Misi sesudahnya tetap dijalani anak bersama ortu.
      return { judul: "Screening diisi oleh ortu", teks: "Diisi ortu untuk jenjang ini.", tombol: null, layar: null };
    }
    if (tingkat === "tamu") return { judul: "Cuplikan hasil sudah ada", teks: "Menunggu ortu memilih paket.", tombol: "Lihat cuplikan", layar: "hasil" };
    if (tingkat === "screening") return { judul: "Hasilmu sudah lengkap", teks: "Baca bersama ortu.", tombol: "Lihat hasil", layar: "hasil" };
    if (!k.fokus) return { judul: "Pilih satu fokus", teks: "Kamu ikut memilih.", tombol: "Pilih fokus", layar: "sepakat" };
    if (!checkpointHariIni(k)) return { judul: "Checkpoint hari ini", teks: pertanyaanCheckpoint(k).teks, tombol: "Isi checkpoint", layar: "checkpoint" };
    if (catatanProyek(k).tersimpanHari === null) return { judul: "Lanjutkan proyekmu", teks: misiAktif(k).proyek.judul, tombol: "Buka proyek", layar: "proyek" };
    return { judul: "Lihat perjalananmu", teks: "Proyek pertamamu tersimpan.", tombol: "Buka portofolio", layar: "portofolio" };
  }

  if (!p) return { judul: "Mulai dari screening", teks: `Kenali minat bakat ${anak.nama} dari pengamatan Anda.`, tombol: "Mulai Screening", layar: "screening" };
  if (!p.form.ortu.terkirim) return { judul: p.ke > 1 ? "Isi Screening Ulang" : "Isi Form Ortu", teks: `Tentang ${anak.nama}, dari pengamatan Anda.`, tombol: p.ke > 1 ? "Isi Screening Ulang" : "Isi Form Ortu", layar: "screening" };
  if (!lengkap) return { judul: `Menunggu form ${anak.nama}`, teks: "Form Ortu selesai.", tombol: "Lihat status", layar: "screening" };
  if (tingkat === "tamu") return { judul: "Cuplikan hasil siap", teks: "Pilih paket untuk hasil lengkap.", tombol: "Lihat cuplikan", layar: "hasil" };
  if (ulangTersedia(k)) return { judul: "Isi Screening Ulang", teks: "Sudah enam bulan sejak screening terakhir.", tombol: "Isi Screening Ulang", layar: "screening" };
  if (tingkat === "screening") return { judul: "Hasil lengkap terbuka", teks: "Baca hasil dan rekomendasinya.", tombol: "Buka hasil", layar: "hasil" };
  if (!k.fokus) return { judul: "Sepakati satu fokus", teks: `Pilih satu fokus bersama ${anak.nama}.`, tombol: "Buat Kesepakatan", layar: "sepakat" };
  return { judul: "Dukung misi hari ini", teks: `Lihat progres ${anak.nama} dan panduan untuk Anda.`, tombol: "Buka Perkembangan Anak", layar: "perkembangan" };
}

/**
 * Pemberitahuan di lonceng aplikasi keluarga, diturunkan dari keadaan (tidak disimpan terpisah).
 * Tiap butir: { id, judul, teks, layar }.
 */
export function notifikasi(k, peran) {
  const anak = anakAktif(k);
  const ortu = ortuAktif(k);
  const p = putaranAktif(k);
  const daftar = [];
  const catatan = catatanProyek(k);
  if (ulangTersedia(k)) daftar.push({ id: "ulang", judul: "Saatnya screening ulang", teks: "Sudah enam bulan sejak screening terakhir.", layar: "screening" });
  if (p && !putaranLengkap(k, p) && duaForm(k)) {
    const belum = formPerlu(k).filter((f) => !p.form[f].terkirim);
    if (belum.includes(peran)) {
      daftar.push({ id: "form", judul: "Formmu belum dikirim", teks: peran === "anak" ? `${ortu.nama} menunggu jawabanmu.` : `Lengkapi pengamatan Anda tentang ${anak.nama}.`, layar: "screening" });
    } else if (belum.length) {
      daftar.push({ id: "tunggu", judul: peran === "ortu" ? `${anak.nama} belum mengisi formnya` : `${ortu.nama} belum mengisi formnya`, teks: "Hasil terbuka sesudah kedua form terkirim.", layar: "screening" });
    }
  }
  if (peran === "ortu") {
    if (catatan.dibagikan) daftar.push({ id: "karya", judul: `${anak.nama} membagikan karya`, teks: misiAktif(k).proyek.judul, layar: "perkembangan" });
    if (k.fokus && !k.dukungan.length) daftar.push({ id: "panduan", judul: "Ada panduan untuk Anda", teks: `Satu hal yang bisa dilakukan untuk mendukung ${anak.nama} hari ini.`, layar: "perkembangan" });
    const zoom = k.fokus ? AGENDA.find((x) => x.hari >= k.hariKe) : null;
    if (zoom) daftar.push({ id: zoom.id, judul: `Zoom ${formatTanggalPendek(zoom.hari)}, ${zoom.jam}`, teks: zoom.judul, layar: "belajar" });
  } else {
    if (k.fokus && !checkpointHariIni(k)) daftar.push({ id: "cp", judul: "Checkpoint hari ini menunggu", teks: pertanyaanCheckpoint(k).teks, layar: "checkpoint" });
    const baru = k.misiTambahan.filter((x) => x.sumber === "ortu" && x.selesaiHari === null);
    if (baru.length) daftar.push({ id: "misi-ortu", judul: `Misi baru dari ${ortu.nama}`, teks: baru[baru.length - 1].judul, layar: "misi" });
    if (k.dukungan.length) daftar.push({ id: "dukungan", judul: `${ortu.nama} mencatat dukungan`, teks: k.dukungan[k.dukungan.length - 1].judul, layar: "portofolio" });
  }
  return daftar;
}

// ── Pengubah ─────────────────────────────────────────────────────────────────────────────────

function denganPutaran(k, ubah) {
  const daftar = k.putaran.slice();
  const i = daftar.length - 1;
  if (i < 0) return k;
  daftar[i] = ubah(daftar[i]);
  return { ...k, putaran: daftar };
}

function ubahForm(putaran, peran, ubah) {
  return { ...putaran, form: { ...putaran.form, [peran]: ubah(putaran.form[peran]) } };
}

function pastikanPutaran(k) {
  return k.putaran.length ? k : { ...k, putaran: [putaranBaru(1, k.hariKe)] };
}

// TK dan SD memakai contoh Damar; SMP dan SMA memakai contoh Nara yang sedang dipilih.
function skenarioUntuk(k, jenjang) {
  const ortuSaja = (cariJenjang(jenjang)?.form.length || 1) === 1;
  if (ortuSaja) return "sd";
  return k.skenario === "sd" ? "berbeda" : k.skenario;
}

function ubahProyek(k, ubah) {
  const misi = misiAktif(k);
  if (!misi) return k;
  return { ...k, proyek: { ...k.proyek, [misi.proyek.id]: ubah(catatanProyek(k)) } };
}

function jawabanContoh(peran, ke) {
  return Object.fromEntries(pertanyaanForm(peran, ke).map((q) => [q.id, q.contoh]));
}

export function ubah(k, aksi) {
  switch (aksi.jenis) {
    case "atur-ulang":
      return keadaanAwal(k.skenario);
    case "muat-contoh":
      return buatContoh(aksi.skenario || k.skenario, aksi.tahap || "awal");
    case "maju-hari":
      return { ...k, hariKe: k.hariKe + Math.max(1, aksi.hari | 0) };
    case "maju-ke-ulang": {
      const sisa = hariMenujuUlang(k);
      return sisa ? { ...k, hariKe: k.hariKe + sisa } : k;
    }

    case "mulai-trial": {
      const dasar = { ...k, skenario: skenarioUntuk(k, aksi.jenjang), jalur: k.jalur || "trial", profil: tanpaKosong({ jenjang: aksi.jenjang, usia: aksi.usia, nama: rapikanNama(aksi.nama) }) };
      return pastikanPutaran(dasar);
    }
    case "daftar": {
      const jenjang = aksi.jenjang || k.profil?.jenjang || anakAktif(k).jenjang;
      const usia = aksi.usia || k.profil?.usia || anakAktif(k).usia;
      return {
        ...k,
        skenario: k.putaran.length ? k.skenario : skenarioUntuk(k, jenjang),
        jalur: k.jalur || "berbayar",
        akun: tanpaKosong({ terdaftar: true, masuk: true, nama: rapikanNama(aksi.namaOrtu) || k.akun.nama, wa: String(aksi.wa || k.akun.wa || "").replace(/[^0-9]/g, "").slice(0, 13) }),
        profil: tanpaKosong({ jenjang, usia, nama: rapikanNama(aksi.nama) || k.profil?.nama }),
      };
    }
    case "masuk":
      return k.akun.terdaftar ? { ...k, akun: { ...k.akun, masuk: true } } : buatContoh(k.skenario, "hasil");
    case "keluar":
      return { ...k, akun: { ...k.akun, masuk: false } };
    case "pilih-paket":
      return { ...k, paketPilihan: aksi.jenis_paket === "screening" ? { jenis: "screening" } : { jenis: "pendampingan", durasi: aksi.durasi || 3 } };
    case "bayar": {
      if (!k.paketPilihan) return k;
      // Jalur langsung berbayar: screening terbuka sesudah transaksi berhasil.
      const nomor = `FM-${String(2611 + k.hariKe).slice(-4)}-${String(42 + k.nomor).padStart(4, "0")}`;
      return pastikanPutaran({ ...k, nomor: k.nomor + 1, paket: k.paketPilihan, pembayaran: { metode: aksi.metode || "qris", hari: k.hariKe, nomor } });
    }

    case "jawab":
      return denganPutaran(k, (p) => ubahForm(p, aksi.peran, (f) => (f.terkirim ? f : { ...f, jawaban: { ...f.jawaban, [aksi.id]: aksi.nilai } })));
    case "isi-contoh-form":
      return denganPutaran(k, (p) => ubahForm(p, aksi.peran, (f) => (f.terkirim ? f : { ...f, jawaban: jawabanContoh(aksi.peran, p.ke) })));
    case "kirim-form": {
      if (!formLengkap(k, aksi.peran)) return k;
      const berikut = denganPutaran(k, (p) => ubahForm(p, aksi.peran, (f) => ({ ...f, terkirim: true })));
      return denganPutaran(berikut, (p) => (putaranLengkap(berikut, p) && p.selesaiHari === null ? { ...p, selesaiHari: berikut.hariKe } : p));
    }
    case "buka-hasil":
      return denganPutaran(k, (p) => (putaranLengkap(k, p) && !p.dibuka ? { ...p, dibuka: true } : p));
    case "mulai-ulang":
      return ulangTersedia(k) ? { ...k, putaran: [...k.putaran, putaranBaru(k.putaran.length + 1, k.hariKe)] } : k;

    case "suara":
      return k.fokus ? k : { ...k, suara: { ...k.suara, [aksi.peran]: aksi.misiId } };
    case "sepakat": {
      const misi = cariMisi(aksi.misiId);
      if (!misi || akses(k) !== "pendampingan") return k;
      return { ...k, suara: { anak: misi.id, ortu: misi.id }, fokus: { misiId: misi.id, hari: k.hariKe, target: aksi.target || misi.target } };
    }

    case "simpan-checkpoint": {
      if (!k.fokus || checkpointHariIni(k) || !String(aksi.teks || "").trim()) return k;
      const tanya = pertanyaanCheckpoint(k);
      const entri = { id: `cp-${k.nomor + 1}`, hari: k.hariKe, tanyaId: tanya.id, teks: String(aksi.teks).trim(), rasa: aksi.rasa || null, rencana: String(aksi.rencana || "").trim() };
      return { ...k, nomor: k.nomor + 1, checkpoint: [...k.checkpoint, entri] };
    }
    case "isi-langkah":
      return ubahProyek(k, (c) => ({ ...c, isi: { ...c.isi, [aksi.langkahId]: aksi.teks } }));
    case "bukti":
      return ubahProyek(k, (c) => ({ ...c, bukti: { ...c.bukti, [aksi.bukti]: true } }));
    case "selesai-langkah":
      return ubahProyek(k, (c) => {
        if (c.selesai[aksi.langkahId] || !String(c.isi[aksi.langkahId] || "").trim()) return c;
        return { ...c, selesai: { ...c.selesai, [aksi.langkahId]: { hari: k.hariKe } } };
      });
    case "simpan-proyek": {
      const misi = misiAktif(k);
      if (!misi || langkahAktif(misi, catatanProyek(k))) return k;
      return ubahProyek(k, (c) => ({ ...c, catatan: { ...aksi.catatan }, tersimpanHari: c.tersimpanHari ?? k.hariKe }));
    }
    case "bagikan":
      return ubahProyek(k, (c) => ({ ...c, dibagikan: Boolean(aksi.nilai) }));

    case "tambah-misi": {
      if (!k.fokus || !String(aksi.judul || "").trim()) return k;
      const baru = { id: `mt-${k.nomor + 1}`, sumber: aksi.sumber === "luar" ? "luar" : "ortu", judul: String(aksi.judul).trim(), deskripsi: String(aksi.deskripsi || "").trim(), hari: k.hariKe, selesaiHari: null, catatan: "" };
      return { ...k, nomor: k.nomor + 1, misiTambahan: [...k.misiTambahan, baru] };
    }
    case "selesai-misi-tambahan":
      return { ...k, misiTambahan: k.misiTambahan.map((m) => (m.id === aksi.id && m.selesaiHari === null ? { ...m, selesaiHari: k.hariKe, catatan: String(aksi.catatan || "").trim() } : m)) };
    case "catat-dukungan": {
      if (!k.fokus) return k;
      const baru = { id: `dk-${k.nomor + 1}`, hari: k.hariKe, tahap: aksi.tahap, judul: aksi.judul, catatan: String(aksi.catatan || "").trim() };
      return { ...k, nomor: k.nomor + 1, dukungan: [...k.dukungan, baru] };
    }
    case "baca-materi":
      return k.materiDibaca.includes(aksi.id) ? k : { ...k, materiDibaca: [...k.materiDibaca, aksi.id] };
    case "daftar-zoom":
      return { ...k, zoomDaftar: k.zoomDaftar.includes(aksi.id) ? k.zoomDaftar.filter((x) => x !== aksi.id) : [...k.zoomDaftar, aksi.id] };
    default:
      return k;
  }
}

// ── Data contoh per tahap ────────────────────────────────────────────────────────────────────

export const TAHAP_CONTOH = [
  { id: "awal", label: "Dari awal", ringkas: "Belum ada akun, mulai dari Landing." },
  { id: "cuplikan", label: "Trial selesai", ringkas: "Form terkirim, hasil masih cuplikan." },
  { id: "hasil", label: "Hasil lengkap", ringkas: "Pendampingan 3 bulan aktif, fokus belum dipilih." },
  { id: "misi", label: "Misi berjalan", ringkas: "Fokus disepakati, anak sedang merevisi proyek." },
  { id: "portofolio", label: "Portofolio terisi", ringkas: "Proyek tersimpan dan dibagikan, dukungan tercatat." },
  { id: "ulang", label: "Enam bulan kemudian", ringkas: "Screening ulang bisa diisi." },
];

function jalankan(k, daftarAksi) {
  return daftarAksi.reduce((s, a) => ubah(s, a), k);
}

function isiDanKirim(k, peran) {
  return jalankan(k, [{ jenis: "isi-contoh-form", peran }, { jenis: "kirim-form", peran }]);
}

function kerjakanLangkah(k, id) {
  const misi = misiAktif(k);
  const langkah = misi.proyek.langkah.find((l) => l.id === id);
  const aksi = [{ jenis: "isi-langkah", langkahId: id, teks: isiNama(langkah.isian.contoh, anakAktif(k).nama) }];
  if (langkah.bukti) aksi.push({ jenis: "bukti", bukti: langkah.bukti });
  aksi.push({ jenis: "selesai-langkah", langkahId: id });
  return jalankan(k, aksi);
}

function isiCheckpoint(k) {
  const tanya = pertanyaanCheckpoint(k);
  return ubah(k, { jenis: "simpan-checkpoint", teks: tanya.contoh, rasa: tanya.rasa });
}

const maju = (hari) => ({ jenis: "maju-hari", hari });

/** Catatan proyek contoh untuk misi aktif, dengan nama anak terisi. */
export function catatanContoh(k) {
  const contoh = misiAktif(k)?.proyek.catatanContoh || {};
  const nama = anakAktif(k).nama;
  return Object.fromEntries(Object.entries(contoh).map(([kunci, teks]) => [kunci, isiNama(teks, nama)]));
}

/** Keadaan contoh pada satu tahap, dibangun dengan aksi yang sama dengan yang dipakai layar. */
export function buatContoh(skenario, tahap) {
  const sk = cariSkenario(skenario);
  let k = keadaanAwal(sk.id);
  if (tahap === "awal") return k;

  k = ubah(k, { jenis: "mulai-trial", jenjang: sk.anak.jenjang, usia: sk.anak.usia });
  for (const peran of formPerlu(k)) k = isiDanKirim(k, peran);
  k = ubah(k, { jenis: "buka-hasil" });
  if (tahap === "cuplikan") return k;

  k = jalankan(k, [{ jenis: "daftar" }, { jenis: "pilih-paket", jenis_paket: "pendampingan", durasi: 3 }, { jenis: "bayar" }]);
  if (tahap === "hasil") return k;

  const misiId = hasilUntuk(k, 1).misi[0];
  k = ubah(k, { jenis: "sepakat", misiId });
  k = ubah(k, maju(1));
  k = isiCheckpoint(kerjakanLangkah(k, "topik"));
  k = ubah(k, maju(1));
  k = isiCheckpoint(kerjakanLangkah(k, "draf"));
  k = ubah(k, maju(1));
  k = isiCheckpoint(k);
  k = ubah(k, maju(1));
  k = kerjakanLangkah(k, "baca");
  k = ubah(k, maju(1));
  k = isiCheckpoint(k);
  k = ubah(k, maju(1));
  if (tahap === "misi") return k;

  const misi = misiAktif(k);
  const panduan = misi.panduanOrtu.revisi;
  k = ubah(k, { jenis: "catat-dukungan", tahap: "revisi", judul: panduan.judul, catatan: "Kami membaca panel tengah bersama sesudah makan malam." });
  k = ubah(k, { jenis: "tambah-misi", sumber: "ortu", ...misi.usulOrtu[0] });
  k = isiCheckpoint(kerjakanLangkah(k, "revisi"));
  k = ubah(k, maju(1));
  k = ubah(k, { jenis: "simpan-proyek", catatan: catatanContoh(k) });
  k = ubah(k, { jenis: "bagikan", nilai: true });
  k = isiCheckpoint(k);
  k = ubah(k, { jenis: "baca-materi", id: "umpan-balik" });
  k = ubah(k, maju(1));
  if (tahap === "portofolio") return k;

  return ubah(k, { jenis: "maju-ke-ulang" });
}

// ── Penyimpanan ──────────────────────────────────────────────────────────────────────────────

function bentukSah(k) {
  return Boolean(k) && typeof k === "object" && k.versi === VERSI && Array.isArray(k.putaran) && Array.isArray(k.checkpoint)
    && Array.isArray(k.dukungan) && Array.isArray(k.misiTambahan) && typeof k.hariKe === "number" && k.akun && typeof k.proyek === "object";
}

/** Keadaan tersimpan, atau keadaan awal bila kosong, rusak, atau dari versi lain. */
export function muatKeadaan(penyimpanan) {
  try {
    const mentah = penyimpanan?.getItem(KUNCI_KEADAAN);
    if (!mentah) return keadaanAwal();
    const k = JSON.parse(mentah);
    return bentukSah(k) ? { ...keadaanAwal(k.skenario), ...k, skenario: cariSkenario(k.skenario).id } : keadaanAwal();
  } catch {
    return keadaanAwal();
  }
}

export function simpanKeadaan(penyimpanan, k) {
  try {
    penyimpanan?.setItem(KUNCI_KEADAAN, JSON.stringify(k));
  } catch {
    // Penyimpanan diblokir atau penuh: demo tetap jalan dari memori.
  }
}

export { CHECKPOINT };
