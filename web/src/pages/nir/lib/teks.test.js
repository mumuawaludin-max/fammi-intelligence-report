import test from "node:test";
import assert from "node:assert/strict";
import { daftarWaliKelas, gabungWaliKelas, teksWaliKelas, waliKelasUtama } from "./teks.js";
import { bandingCodePoint, jarakEdit, kunciNama, namaOrang, namaTampil, namaTanpaGelar, namaUntukMirip, olahTeks, titleCase } from "./teks.js";
import { bacaJson } from "./__uji__/bantu.js";

const vektor = bacaJson("vektor-uji.json");

test("kunci_nama: semua vektor (kasus 13, 23)", () => {
  for (const v of vektor.kunci_nama.vektor) assert.equal(kunciNama(v.teks), v.harapan, v.teks);
});

test("nama_tampil: siswa dan orang (kasus 12 sampai 14)", () => {
  for (const v of vektor.nama_tampil.vektor) {
    const hasil = v.jenis === "orang" ? namaOrang(v.teks) : titleCase(v.teks);
    assert.equal(hasil, v.harapan, v.teks);
  }
});

test("Title Case: apostrof, tanda hubung, titik, satu kata", () => {
  assert.equal(titleCase("FARHAN AL-GHIFARI"), "Farhan Al-Ghifari");
  assert.equal(titleCase("nayara"), "Nayara");
  assert.equal(titleCase("o'NEIL  putra"), "O'neil Putra");
  assert.equal(namaTampil("  RARA  REKAAN ", "apa_adanya"), "RARA REKAAN");
  assert.equal(namaOrang("RATNA FIKTIF, S.Pd.", "apa_adanya"), "RATNA FIKTIF, S.Pd.");
});

test("nama tanpa gelar untuk walas_kunci", () => {
  assert.equal(namaTanpaGelar("Hj. Sri Contoh, M.Pd."), "Hj. Sri Contoh");
  assert.equal(namaTanpaGelar("Ratna Fiktif"), "Ratna Fiktif");
});

test("berita_baik_teks: olah teks (kasus 34)", () => {
  const b = vektor.berita_baik_teks;
  for (const v of b.vektor) {
    const hasil = olahTeks(v.teks, v.olah_teks);
    assert.equal(hasil, v.harapan, v.teks);
    if (v.harapan_kalimat) {
      assert.equal(b.kalimat.replace("{sapaan}", b.sapaan).replace("{indikator}", hasil), v.harapan_kalimat);
    }
  }
});

test("urutan code point, bukan localeCompare", () => {
  const nama = ["adi", "Budi", "Adi", "Ádi"];
  assert.deepEqual([...nama].sort(bandingCodePoint), ["Adi", "Budi", "adi", "Ádi"]);
});

test("jarak edit dan normalisasi kemiripan", () => {
  assert.equal(jarakEdit("NAYARA", "NAYARA PUTRI"), 6);
  assert.equal(jarakEdit("", "ABC"), 3);
  assert.equal(namaUntukMirip("Budi S. Hartono"), "BUDI S HARTONO");
  assert.equal(namaUntukMirip("Syifa Nur’aini"), "SYIFA NUR AINI");
});

test("wali kelas: satu atau dua nama, koma gelar bukan pemisah", () => {
  assert.deepEqual(daftarWaliKelas("Elvira, S.Pd"), ["Elvira, S.Pd"]);
  assert.deepEqual(daftarWaliKelas("Elvira, S.Pd;  Iftitah Warrizqi, S.Pd\n"), ["Elvira, S.Pd", "Iftitah Warrizqi, S.Pd"]);
  assert.deepEqual(daftarWaliKelas("A, S.Pd\r\nB, S.Pd"), ["A, S.Pd", "B, S.Pd"]);
  assert.deepEqual(daftarWaliKelas("A & B"), ["A", "B"]);
  assert.deepEqual(daftarWaliKelas(""), []);
  assert.equal(gabungWaliKelas([" A ", "", "B"]), "A; B");
  assert.equal(waliKelasUtama("A, S.Pd; B, S.Pd"), "A, S.Pd");
  assert.equal(teksWaliKelas("A; B"), "A dan B");
});
