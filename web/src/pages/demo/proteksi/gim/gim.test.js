// Uji gim Sekolah Proteksi: data saling cocok, tempat rawan di jalur peta, keping selalu ditempa di
// tempat berkabut berikutnya, karakter naik level dari XP, sekolah sekitar baru bisa dibantu setelah
// sekolah sendiri menyala, laporan memberi hadiah hanya setelah dibaca Guru BK, dan teks serta gaya
// tampilan mengikuti aturan prototipe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BAYANGAN,
  DAERAH,
  EVOLUSI,
  GELAR,
  JALUR,
  JURUS,
  JURUS_IDS,
  LANGKAH_ORTU,
  LEVEL_MAKS,
  MISI_GIM,
  NAMA_FIKSI,
  PENJAGA,
  PENJAGA_IDS,
  PENOLONG_KANTIN,
  PILIHAN_TIDAK_AMAN,
  PROFIL,
  PROLOG,
  SAMBUTAN,
  SEKOLAH_GIM,
  SEKOLAH_IDS,
  SKENARIO,
  STAT,
  STAT_MISI,
  TEMPAT,
  WARGA,
  XP_BONUS,
  xpNaik,
} from "./gimData.js";
import {
  awalGim,
  awalKeluarga,
  keluargaReducer,
  lihat,
  persenWarga,
  dasarSekolah,
  dunia,
  gimReducer,
  isiPoster,
  kemajuan,
  kerumunanSesudah,
  langkahBerikutnya,
  levelDari,
  misiProfil,
  penolongTuntas,
  pratinjauTempa,
  ringkasKarakter,
  ringkasKawasan,
  ringkasSekolah,
  tempatBerikutnya,
  tempatUntuk,
  tingkatTempat,
  tujuanTempa,
  xpUntukLevel,
} from "./gimAturan.js";

const jalankan = (aksi, s = awalGim()) => aksi.reduce(gimReducer, s);
const MULAI = [
  { jenis: "mulai" },
  { jenis: "pilihKarakter", id: "lincah" },
  { jenis: "pilihDaerah", kota: "Kota Bandung", kecamatan: "Coblong" },
];
const siapMain = (profil = "remaja") => jalankan([...MULAI, { jenis: "tempa" }], awalGim(profil));

test("data: tiap tempat punya bayangan, penjaga, cerita, dan tiga barang", () => {
  for (const t of Object.values(TEMPAT)) {
    assert.ok(BAYANGAN[t.bayangan], `${t.id}: bayangan ${t.bayangan} tidak ada`);
    assert.ok(PENJAGA[t.penjaga], `${t.id}: penjaga ${t.penjaga} tidak ada`);
    assert.ok(t.rawan && t.cerita?.korban && t.cerita.sebelum && t.cerita.sesudah, `${t.id}: cerita tidak lengkap`);
    assert.equal(t.barang.length, 3, `${t.id}: barang harus tiga`);
  }
  for (const p of Object.values(PROFIL)) {
    assert.equal(p.tempat.length, JALUR.length, `${p.id}: jumlah tempat harus sama dengan titik jalur`);
    assert.equal(new Set(p.tempat).size, p.tempat.length);
    for (const id of p.tempat) assert.ok(TEMPAT[id], `${p.id}: tempat ${id} tidak ada`);
    assert.equal(p.tempat[0], "gerbang", "jalur dimulai dari gerbang");
  }
  assert.equal(PROLOG.remaja.length, 5);
  assert.equal(PROLOG.ortu.length, 5);
});

test("data: angka contoh tidak bulat dan dihitung dari jumlah siswa", () => {
  assert.notEqual(SEKOLAH_GIM.siswa % 10, 0);
  assert.equal(dasarSekolah("kita"), Math.ceil(SEKOLAH_GIM.siswa / 3));
  for (const m of MISI_GIM) assert.ok(STAT_MISI[m.jenis], `${m.id}: jenis misi tanpa kekuatan`);
});

test("data: lima jurus dari lima penjaga berbeda, penjaga keenam mengajarkan cek aman", () => {
  assert.deepEqual(JURUS_IDS, ["alihkan", "bicara", "panggil", "bukti", "temani"]);
  for (const j of JURUS) assert.equal(PENJAGA[j.penjaga].jurus, j.id, `${j.id}: penjaga tidak mengajarkan jurus ini`);
  assert.equal(new Set(JURUS.map((j) => j.penjaga)).size, 5);
  assert.equal(Object.values(PENJAGA).filter((p) => p.jurus === "cekaman").length, 1);
  for (const id of JURUS_IDS) assert.ok(PENOLONG_KANTIN.akibat[id], `akibat jurus ${id} hilang`);
  assert.ok(PILIHAN_TIDAK_AMAN.every((p) => p.alasan.length > 10));
});

test("karakter: enam pilihan dengan peran, kekuatan, dan tiga tips jurus", () => {
  assert.equal(PENJAGA_IDS.length, 6);
  for (const p of Object.values(PENJAGA)) {
    assert.ok(p.peran && p.namaJurus && p.ket, `${p.id}: data karakter tidak lengkap`);
    assert.ok(STAT[p.stat], `${p.id}: kekuatan ${p.stat} tidak ada`);
    assert.equal(p.tips.length, EVOLUSI.length, `${p.id}: tips harus satu per tingkat jurus`);
  }
  assert.equal(new Set(Object.values(PENJAGA).map((p) => p.peran)).size, 6, "peran tidak boleh kembar");
});

test("level: XP naik makin panjang, level 1 di 0 XP, berhenti di level maksimal", () => {
  assert.equal(levelDari(0), 1);
  assert.equal(levelDari(xpNaik(1) - 1), 1);
  assert.equal(levelDari(xpNaik(1)), 2);
  assert.ok(xpNaik(10) > xpNaik(2));
  assert.equal(levelDari(xpUntukLevel(LEVEL_MAKS) + 99999), LEVEL_MAKS);
  assert.equal(GELAR[0].dari, 1);
  assert.equal(GELAR[GELAR.length - 1].dari, LEVEL_MAKS);
});

test("onboarding: prolog, pilih karakter, pilih daerah, keping pertama di tempat berkabut terdekat", () => {
  let s = jalankan([{ jenis: "mulai" }]);
  assert.equal(s.fase, "karakter");
  assert.equal(s.keping, SAMBUTAN.keping);
  assert.equal(s.xp, SAMBUTAN.xp);
  assert.equal(gimReducer(s, { jenis: "pilihKarakter", id: "naga" }), s, "karakter harus salah satu penjaga");
  s = gimReducer(s, { jenis: "pilihKarakter", id: "lincah" });
  assert.equal(s.fase, "daerah");
  assert.equal(gimReducer(s, { jenis: "pilihDaerah", kota: "Kota Bandung" }), s, "kecamatan wajib dipilih");
  s = gimReducer(s, { jenis: "pilihDaerah", kota: "Kota Bandung", kecamatan: "Coblong" });
  assert.equal(s.fase, "sambutan");
  assert.equal(tempatBerikutnya(s), "kantin");
  s = gimReducer(s, { jenis: "tempa" });
  assert.equal(s.fase, "main");
  assert.equal(s.keping, 0);
  assert.ok(s.lencana.kepingPertama);
  assert.equal(gimReducer(s, { jenis: "mulai" }), s, "prolog tidak bisa diulang untuk keping lagi");
});

test("peta awal: 2 dari 8 tempat terang untuk kedua profil, kabut berikutnya di kantin", () => {
  assert.equal(ringkasSekolah(awalGim()).terang, 2);
  assert.equal(ringkasSekolah(awalGim("ortu")).terang, 2);
  assert.equal(tempatBerikutnya(awalGim()), "kantin");
  assert.equal(tempatBerikutnya(awalGim("ortu")), "kantin");
  assert.equal(tempatUntuk(awalGim(), "kelas").nama, "Ruang kelas 8B");
  assert.equal(tempatUntuk(awalGim("ortu"), "kelas").nama, "Ruang kelas 8B", "orang tua main di sekolah Kirana");
});

test("tempa: semua keping masuk ke tempat berkabut berikutnya, kantin terang memberi XP dan lencana", () => {
  let s = siapMain();
  s = jalankan([{ jenis: "misiSelesai", id: "penolong-kantin" }, { jenis: "misiSelesai", id: "praktik-ajak" }], s);
  const pr = pratinjauTempa(s);
  assert.deepEqual([pr.id, pr.dari, pr.ke, pr.terang], ["kantin", 0, 1, true]);
  const xp = s.xp;
  s = gimReducer(s, { jenis: "tempa" });
  assert.equal(tingkatTempat(s, "kantin"), 1);
  assert.equal(s.xp, xp + XP_BONUS.tempatTerang);
  assert.ok(s.lencana.pengusirKabut && s.lencana.penolong);
  assert.equal(tempatBerikutnya(s), "lorong", "tujuan pindah ke tempat berikutnya di jalur");
  assert.equal(pratinjauTempa(s), null, "tanpa keping tidak ada pratinjau");
});

test("misi: keping, XP, dan kekuatan; kekuatan bawaan karakter tumbuh lebih cepat; tidak dobel seminggu", () => {
  let s = siapMain();
  s = jalankan([{ jenis: "misiSelesai", id: "penolong-kantin" }, { jenis: "misiSelesai", id: "penolong-kantin" }], s);
  assert.equal(s.keping, 6);
  assert.equal(s.stat.berani, 3 + 1, "Lincah kuat di Berani: +1");
  s = gimReducer(s, { jenis: "misiSelesai", id: "praktik-ajak" });
  assert.equal(s.stat.peduli, 3);
  const minggu2 = jalankan([{ jenis: "majukanMinggu" }, { jenis: "misiSelesai", id: "praktik-ajak" }], s);
  assert.equal(minggu2.keping, s.keping + 5);
});

test("naik level dicatat untuk dirayakan, lalu ditutup", () => {
  let s = siapMain();
  assert.equal(ringkasKarakter(s).level, 1);
  s = gimReducer(s, { jenis: "misiSelesai", id: "penolong-kantin" });
  assert.equal(ringkasKarakter(s).level, 2);
  assert.deepEqual(s.naikLevel, { dari: 1, ke: 2 });
  s = gimReducer(s, { jenis: "misiSelesai", id: "praktik-ajak" });
  assert.deepEqual(s.naikLevel, { dari: 1, ke: 3 }, "dua kali naik sebelum ditutup tetap satu perayaan");
  s = gimReducer(s, { jenis: "tutupNaikLevel" });
  assert.equal(s.naikLevel, null);
});

test("laporan: keping dan XP baru masuk setelah dibaca Guru BK (minggu berikutnya), lencana langsung", () => {
  let s = gimReducer(siapMain(), { jenis: "laporTerkirim" });
  assert.equal(s.keping, 0);
  assert.ok(s.lencana.beraniBersuara);
  const xp = s.xp;
  s = gimReducer(s, { jenis: "majukanMinggu" });
  assert.equal(s.keping, 4);
  assert.equal(s.xp, xp + 50);
  assert.equal(s.laporTertunda, 0);
});

test("alur demo sampai Sekolah PROTEKSI, perisai tidak pernah turun, lalu bantu sekolah sekitar", () => {
  let s = siapMain();
  assert.equal(gimReducer(s, { jenis: "bantuSekolah", id: "bina" }), s, "sekolah sekitar terkunci sebelum sekolah sendiri menyala");
  let sebelum = ringkasSekolah(s).terang;
  for (let minggu = 0; minggu < 6 && !ringkasSekolah(s).proteksi; minggu += 1) {
    for (const m of misiProfil(s)) s = gimReducer(s, { jenis: "misiSelesai", id: m.id });
    s = gimReducer(s, { jenis: "tempa" });
    s = gimReducer(s, { jenis: "majukanMinggu" });
    assert.ok(ringkasSekolah(s).terang >= sebelum, "tempat terang tidak boleh berkurang");
    sebelum = ringkasSekolah(s).terang;
  }
  assert.ok(ringkasSekolah(s).proteksi, "Sekolah PROTEKSI harus tercapai dalam enam minggu demo");
  assert.equal(langkahBerikutnya(gimReducer(s, { jenis: "tempa" })).jenis, "bantu");
  assert.equal(gimReducer(s, { jenis: "bantuSekolah", id: "cendekia" }), s, "sekolah yang sudah menyala tidak bisa dipilih");
  s = gimReducer(s, { jenis: "bantuSekolah", id: "bina" });
  assert.equal(s.aktif, "bina");
  assert.ok(s.lencana.tetanggaBaik);
  assert.ok(tempatBerikutnya(s), "bina masih punya tempat berkabut");
  const mutiara = ringkasSekolah(s, "mutiara").terang;
  for (let i = 0; i < 6 && !ringkasSekolah(s, "bina").proteksi; i += 1) s = gimReducer(s, { jenis: "majukanMinggu" });
  assert.ok(ringkasSekolah(s, "bina").proteksi, "sekolah yang dibantu ikut menyala");
  assert.ok(ringkasSekolah(s, "mutiara").terang <= mutiara + 1, "sekolah yang belum dibantu hampir diam");
  s = gimReducer(s, { jenis: "bantuSekolah", id: "mutiara" });
  for (let i = 0; i < 8 && !ringkasKawasan(s).kawasanProteksi; i += 1) s = gimReducer(s, { jenis: "majukanMinggu" });
  assert.ok(ringkasKawasan(s).kawasanProteksi, "kawasan akhirnya menyala");
  assert.ok(ringkasKarakter(s).level >= 5, "pemain sudah naik beberapa level");
});

test("tujuan tempa: tempat berkabut dulu; bila semua terang, perisai terendah", () => {
  let s = siapMain();
  s = { ...s, sekolah: { ...s.sekolah, kita: Object.fromEntries(Object.keys(s.sekolah.kita).map((t) => [t, 200])) } };
  s = { ...s, sekolah: { ...s.sekolah, kita: { ...s.sekolah.kita, lorong: 400 } } };
  assert.equal(tempatBerikutnya(s), null);
  assert.equal(tujuanTempa(s), "gerbang");
  assert.equal(kemajuan(s, "lorong").tingkat, 2);
});

test("Misi Penolong: tuntas bila menghentikan kejadian lalu menemani korban", () => {
  assert.equal(penolongTuntas({ temani: true }), false);
  assert.equal(penolongTuntas({ alihkan: true }), false);
  assert.equal(penolongTuntas({ alihkan: true, temani: true }), true);
  assert.equal(penolongTuntas({ bukti: true, temani: true }), false, "simpan bukti tidak menghentikan kejadian di kantin");
  assert.deepEqual(kerumunanSesudah({}), { penyorak: "sebelum", diam: "sebelum", putra: "sebelum" });
  assert.equal(kerumunanSesudah({ bicara: true }).putra, "sesudah");
});

test("skenario Misi Penolong: langkah, aturan tuntas, akibat, dan petunjuk ketuk saling cocok", () => {
  for (const sk of Object.values(SKENARIO)) {
    const ids = sk.langkah.map((l) => l.id);
    for (const id of [...sk.aturan.wajib, ...sk.aturan.salahSatu]) assert.ok(ids.includes(id), `${sk.id}: aturan ${id} bukan langkah`);
    for (const id of ids) assert.ok(sk.akibat[id], `${sk.id}: akibat ${id} hilang`);
    assert.equal(new Set(sk.langkah.map((l) => l.penjaga)).size, sk.langkah.length, `${sk.id}: penjaga harus berbeda`);
    assert.equal(sk.kejadian.length, 3);
    assert.match(sk.petunjukPilih, /Ketuk/);
  }
  const rumah = SKENARIO["penolong-rumah"].aturan;
  assert.equal(penolongTuntas({ dengar: true }, rumah), false);
  assert.equal(penolongTuntas({ dengar: true, kabari: true }, rumah), true);
  assert.equal(LANGKAH_ORTU.length, 5);
  for (const id of Object.values(PROFIL).map((p) => p.penolong)) assert.ok(SKENARIO[id], `skenario ${id} hilang`);
});

test("langkah berikutnya: misi, lalu tempa di tempat berkabut, lalu minggu depan", () => {
  let s = siapMain();
  let l = langkahBerikutnya(s);
  assert.deepEqual([l.jenis, l.id], ["misi", "penolong-kantin"]);
  s = gimReducer(s, { jenis: "misiSelesai", id: "penolong-kantin" });
  l = langkahBerikutnya(s);
  assert.deepEqual([l.jenis, l.id, l.n], ["tempa", "kantin", 6]);
  for (const m of misiProfil(s)) s = gimReducer(gimReducer(s, { jenis: "misiSelesai", id: m.id }), { jenis: "tempa" });
  assert.equal(langkahBerikutnya(s).jenis, "minggu");
  assert.equal(langkahBerikutnya(awalGim()), null, "sebelum main tidak ada langkah");
});

test("profil orang tua: ibu Kirana, misi pengasuhan dengan studi kasus, jalur peta sama dengan remaja", () => {
  const s = awalGim("ortu");
  assert.ok(misiProfil(s).every((m) => m.profil === "ortu"));
  const studi = misiProfil(s).filter((m) => m.jenis === "Studi Kasus");
  assert.ok(studi.length >= 2, "orang tua punya studi kasus respons di rumah");
  for (const m of studi) {
    assert.ok(m.kasus && m.tanya, `${m.id}: kasus atau pertanyaan hilang`);
    assert.equal(m.pilihan.filter((p) => p.tepat).length, 1, `${m.id}: tepat satu respons yang tepat`);
    assert.ok(m.pilihan.every((p) => p.alasan.length > 20), `${m.id}: tiap pilihan dijelaskan`);
  }
  assert.deepEqual(misiProfil(awalGim()).map((m) => m.profil), ["remaja", "remaja", "remaja", "remaja"]);
  assert.equal(PROFIL.ortu.anak, PROFIL.remaja.pemain);
  assert.deepEqual(PROFIL.ortu.tempat, PROFIL.remaja.tempat);
});

test("dunia fiksi: nama kawasan dan sekolah dirangkai dari kata fiksi, stabil per daerah, tidak kembar", () => {
  const a = { ...awalGim(), daerah: { kota: "Kabupaten Bandung", kecamatan: "Katapang" } };
  const b = { ...awalGim(), daerah: { kota: "Kota Makassar", kecamatan: "Tamalate" } };
  const d = dunia(a);
  assert.deepEqual(dunia(a), d, "nama harus stabil untuk daerah yang sama");
  assert.notDeepEqual(dunia(b), d, "daerah lain, nama lain");
  const kawasan = DAERAH.flatMap((x) => x.kecamatan.map((k) => dunia({ ...awalGim(), daerah: { kota: x.kota, kecamatan: k } }).kawasan));
  assert.equal(new Set(kawasan).size, kawasan.length, "tiap kecamatan di daftar punya nama kawasan sendiri");
  assert.deepEqual(Object.keys(d.sekolah), SEKOLAH_IDS);
  const semua = [d.kawasan, ...Object.values(d.sekolah)];
  assert.equal(new Set(semua).size, semua.length);
  for (const nama of semua) {
    const kata = nama.split(" ").slice(-2);
    assert.ok(NAMA_FIKSI.depan.includes(kata[0]) && NAMA_FIKSI.belakang.includes(kata[1]), `${nama} bukan nama fiksi`);
  }
  assert.ok(d.sekolah.kita.startsWith("SMP "));
  assert.ok(d.sekolah.bina.startsWith("SD "));
  assert.equal(dunia({ ...a, profil: "ortu" }).sekolah.kita, d.sekolah.kita, "keluarga melihat nama sekolah yang sama");
});

test("teks tampilan gim: tanpa tanda pisah panjang dan istilah terlarang", () => {
  const berkas = ["./gimData.js", "./gimAturan.js", "./GimSekolah.jsx", "./GimPenolong.jsx", "./GimPeta.jsx", "./GimTempa.jsx", "./GambarGim.jsx", "./AdeganGim.jsx", "./GimPoster.jsx", "./tombolGim.jsx", "./gim.module.css"];
  const teks = berkas.map((p) => readFileSync(new URL(p, import.meta.url), "utf8")).join("\n");
  assert.ok(!teks.includes("—"), "tanda pisah panjang dilarang");
  const literal = [...teks.matchAll(/"([^"\n]*[A-Za-z][^"\n]*)"|`([^`\n]*)`|>([^<>{}\n]*[A-Za-z][^<>{}\n]*)</g)].map((m) => m[1] || m[2] || m[3]);
  const terlarang = [/skrining/i, /triage/i, /\bSLA\b/, /eskalasi/i, /buddy/i, /cek diri/i, /diagnosis/i, /peringkat \d/i];
  for (const pola of terlarang) {
    const kena = literal.filter((s) => pola.test(s));
    assert.deepEqual(kena, [], `istilah terlarang ${pola}`);
  }
});

test("gaya gim: hanya teks 12/14/16/18 (24 untuk banner), bobot 400/600, radius 8/16/pil", () => {
  const css = readFileSync(new URL("./gim.module.css", import.meta.url), "utf8");
  const ukuran = new Set([...css.matchAll(/font-size:\s*(\d+)px/g)].map((m) => Number(m[1])));
  for (const u of ukuran) assert.ok([12, 14, 16, 18, 24].includes(u), `ukuran teks ${u}px tidak diizinkan`);
  for (const m of css.matchAll(/font-weight:\s*(\d+)/g)) assert.ok(["400", "600"].includes(m[1]), `bobot ${m[1]} tidak diizinkan`);
  for (const m of css.matchAll(/border-radius:\s*([^;]+)/g)) {
    for (const v of m[1].match(/\d+(px|%)/g) || []) assert.ok(["8px", "16px", "999px", "50%", "0px"].includes(v), `radius ${v} tidak diizinkan`);
  }
  assert.ok(!/box-shadow:[^;]*\b0 0 0 \d+px/.test(css), "cincin garis sebagai penanda dilarang");
});

test("poster bagikan: tanpa nama asli, tanpa nama sekolah, tanpa lencana Lapor Aman", () => {
  let s = siapMain();
  s = jalankan([{ jenis: "laporTerkirim" }, { jenis: "misiSelesai", id: "penolong-kantin" }, { jenis: "misiSelesai", id: "praktik-ajak" }, { jenis: "tempa" }], s);
  assert.equal(s.diterangi, 1, "kantin diterangi pemain");
  const isi = isiPoster(s);
  assert.ok(s.lencana.beraniBersuara);
  assert.equal(isi.lencana, Object.keys(s.lencana).length - 1, "lencana Berani Bersuara tidak dihitung di poster");
  const teks = JSON.stringify(isi);
  const d = dunia(s);
  for (const nama of [PROFIL.remaja.pemain, d.sekolah.kita, d.kawasan, "Kota Bandung", "Coblong"]) assert.ok(!teks.includes(nama), `poster memuat ${nama}`);
  assert.match(isi.caption, /#SekolahPROTEKSI/);
  assert.ok(!JSON.stringify(isiPoster(awalGim("ortu"))).includes("Raka"), "nama anak tidak ikut");
});

test("Sekolah PROTEKSI baru menyala bila semua tempat terang DAN 80% siswa sudah menjalankan misi", () => {
  let s = siapMain();
  s = { ...s, sekolah: { ...s.sekolah, kita: Object.fromEntries(Object.keys(s.sekolah.kita).map((t) => [t, 200])) } };
  let r = ringkasSekolah(s, "kita");
  assert.ok(r.semuaTerang);
  assert.ok(persenWarga(s).siswa < 0.8);
  assert.equal(r.proteksi, false, "tempat terang saja belum cukup");
  assert.equal(r.skin, "redup");
  s = { ...s, warga: { siswa: Math.ceil(WARGA.siswa * 0.8), ortu: 10 } };
  r = ringkasSekolah(s, "kita");
  assert.equal(r.proteksi, true);
  assert.equal(r.skin, "nyala");
  s = { ...s, warga: { ...s.warga, ortu: Math.ceil(WARGA.ortu * 0.8) } };
  assert.equal(ringkasSekolah(s, "kita").skin, "keluarga", "80% orang tua membuka skin keluarga");
});

test("misi personal: sekali seminggu memberi keping dan XP, dan menghitung pemain sebagai warga", () => {
  let s = siapMain();
  const warga = s.warga.siswa;
  s = gimReducer(s, { jenis: "pribadiSelesai", id: "m3", aspek: "emosional" });
  assert.equal(s.keping, 2);
  assert.equal(s.stat.tenang, 1);
  assert.equal(s.warga.siswa, warga + 1);
  assert.equal(gimReducer(s, { jenis: "pribadiSelesai", id: "m3" }), s, "tidak dobel");
  s = gimReducer(s, { jenis: "misiSelesai", id: "praktik-ajak" });
  assert.equal(s.warga.siswa, warga + 1, "satu pemain dihitung sekali");
  s = gimReducer(s, { jenis: "majukanMinggu" });
  assert.deepEqual(s.pribadiSelesai, {});
});

test("bonus misi personal: sekali seminggu saat semua butir selesai, sama untuk remaja dan orang tua", () => {
  for (const profil of ["remaja", "ortu"]) {
    let s = siapMain(profil);
    s = gimReducer(s, { jenis: "pribadiSelesai", id: "a", sisa: 1 });
    assert.equal(s.keping, 2);
    s = gimReducer(s, { jenis: "pribadiSelesai", id: "b", sisa: 0 });
    assert.equal(s.keping, 2 + 2 + 5, `${profil}: bonus masuk saat butir terakhir selesai`);
    assert.ok(s.bonusPribadi);
    s = gimReducer(s, { jenis: "pribadiSelesai", id: "c", sisa: 0 });
    assert.equal(s.keping, 2 + 2 + 5 + 2, "bonus tidak dobel dalam seminggu");
    s = gimReducer(s, { jenis: "majukanMinggu" });
    assert.equal(s.bonusPribadi, false, "minggu baru, bonus bisa didapat lagi");
  }
});

test("keluarga: remaja dan orang tua berbagi peta, minggu, dan daerah, tapi level dan keping sendiri", () => {
  let k = awalKeluarga();
  const r = (aksi) => (k = keluargaReducer(k, { ...aksi, oleh: "remaja" }));
  const o = (aksi) => (k = keluargaReducer(k, { ...aksi, oleh: "ortu" }));
  r({ jenis: "mulai" });
  r({ jenis: "pilihKarakter", id: "lincah" });
  r({ jenis: "pilihDaerah", kota: "Kota Bandung", kecamatan: "Coblong" });
  r({ jenis: "tempa" });
  o({ jenis: "mulai" });
  o({ jenis: "pilihKarakter", id: "rangkul" });
  assert.equal(lihat(k, "ortu").fase, "sambutan", "daerah sudah dipilih Kirana, Ibu tidak ditanya lagi");
  o({ jenis: "tempa" });
  assert.equal(k.sekolah.kita.kantin, 131 + 3 + 3, "keping keduanya masuk ke kantin yang sama");
  r({ jenis: "misiSelesai", id: "penolong-kantin" });
  assert.equal(lihat(k, "remaja").keping, 6);
  assert.equal(lihat(k, "ortu").keping, 0, "keping tetap milik masing-masing");
  o({ jenis: "misiSelesai", id: "penolong-rumah" });
  assert.equal(k.warga.siswa, 294);
  assert.equal(k.warga.ortu, 242);
  r({ jenis: "majukanMinggu" });
  assert.equal(k.minggu, 2);
  assert.deepEqual(lihat(k, "ortu").misiSelesai, {}, "misi orang tua juga berganti minggu");
  assert.notEqual(lihat(k, "remaja").karakter, lihat(k, "ortu").karakter);
});
