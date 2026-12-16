// Pembaca CSV ekspor Superhuman untuk jalur cadangan (analisis.md kasus 17 sampai 19).
// Menangani BOM UTF-8, CRLF maupun LF, field berkutip (koma dan baris baru di dalam kutip,
// kutip ganda "" sebagai kutip), dan baris kosong.

/**
 * Pecah teks CSV menjadi larik baris, tiap baris larik sel.
 * @param {string} teks
 * @param {string} [pemisah]
 * @returns {string[][]}
 */
export function pecahCsv(teks, pemisah = ",") {
  let s = String(teks ?? "");
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  const baris = [];
  let sel = "";
  let barisKini = [];
  let dalamKutip = false;
  let i = 0;
  const n = s.length;
  while (i < n) {
    const c = s[i];
    if (dalamKutip) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          sel += '"';
          i += 2;
          continue;
        }
        dalamKutip = false;
        i++;
        continue;
      }
      sel += c;
      i++;
      continue;
    }
    if (c === '"' && sel === "") {
      dalamKutip = true;
      i++;
    } else if (c === pemisah) {
      barisKini.push(sel);
      sel = "";
      i++;
    } else if (c === "\r" || c === "\n") {
      barisKini.push(sel);
      baris.push(barisKini);
      barisKini = [];
      sel = "";
      i += c === "\r" && s[i + 1] === "\n" ? 2 : 1;
    } else {
      sel += c;
      i++;
    }
  }
  if (sel !== "" || barisKini.length) {
    barisKini.push(sel);
    baris.push(barisKini);
  }
  return baris;
}

/**
 * Baca CSV berjudul. Baris yang semua selnya kosong (termasuk baris koma saja) dilewati,
 * tetapi `nomor` tiap baris tetap nomor baris berkas (judul = 1) supaya alamat galat tepat.
 * `jumlah_sel[i]` = banyak sel mentah baris ke-i; bangunDataset membandingkannya dengan
 * `jumlah_judul` (baris terpotong atau bergeser). `judul_ganda` = judul yang muncul lebih dari
 * sekali (hanya kemunculan pertama yang dibaca). `pemisah_terduga` = ";" bila baris judul cuma
 * satu sel yang memuat titik koma (CSV disimpan ulang lewat Excel berlokal Indonesia).
 * @param {string} teks
 * @returns {{ judul: string[], baris: Array<Record<string,string>>, nomor: number[],
 *   jumlah_sel: number[], jumlah_judul: number, judul_ganda: string[], pemisah_terduga: string|null }}
 */
export function bacaCsv(teks) {
  const semua = pecahCsv(teks);
  if (!semua.length) {
    return { judul: [], baris: [], nomor: [], jumlah_sel: [], jumlah_judul: 0, judul_ganda: [], pemisah_terduga: null };
  }
  const judul = semua[0].map((j) => j.trim());
  const judul_ganda = [];
  const terlihat = new Set();
  for (const j of judul) {
    if (j === "") continue;
    if (terlihat.has(j) && !judul_ganda.includes(j)) judul_ganda.push(j);
    terlihat.add(j);
  }
  const pemisah_terduga = judul.length === 1 && judul[0].includes(";") ? ";" : null;
  const baris = [];
  const nomor = [];
  const jumlah_sel = [];
  for (let r = 1; r < semua.length; r++) {
    const sel = semua[r];
    if (sel.every((x) => x.trim() === "")) continue;
    const objek = {};
    judul.forEach((j, c) => {
      if (j !== "" && !(j in objek)) objek[j] = sel[c] ?? "";
    });
    baris.push(objek);
    nomor.push(r + 1);
    jumlah_sel.push(sel.length);
  }
  return { judul, baris, nomor, jumlah_sel, jumlah_judul: judul.length, judul_ganda, pemisah_terduga };
}

/**
 * Bentuk SumberDokumen (arsitektur 9.1) dari teks CSV. Kunci kolom = judul.
 * Kunci tambahan jalur CSV (`jumlah_sel`, `jumlah_judul`, `judul_ganda`, `pemisah_terduga`)
 * dibaca validasiPenarikan dan bangunDataset; dokumen jalur API tidak membawanya.
 * @param {string} teks
 * @param {string} petunjukJenjang nama berkas, mis. "X.csv"
 */
export function sumberDokumenCsv(teks, petunjukJenjang, ditarikPada = null) {
  const { judul, baris, nomor, jumlah_sel, jumlah_judul, judul_ganda, pemisah_terduga } = bacaCsv(teks);
  return {
    petunjuk_jenjang: petunjukJenjang,
    kunci_kolom: "judul",
    kolom: judul.filter(Boolean).map((j) => ({ judul: j })),
    baris,
    nomor_baris: nomor,
    jumlah_sel,
    jumlah_judul,
    judul_ganda,
    pemisah_terduga,
    sidik: null,
    ditarik_pada: ditarikPada,
  };
}
