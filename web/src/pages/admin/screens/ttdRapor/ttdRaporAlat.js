// Admin CMS > Tempel TTD Rapor: aturan murni (tanpa DOM, tanpa pustaka PDF), diuji ttdRaporAlat.test.js.
//
// Alurnya: teks tiap halaman PDF dibaca pdf.js (bacaPdf.js), dirangkai jadi baris di sini, lalu
// dicari baris judul kolom tanda tangan ("Wali Kelas", "Kepala Sekolah", "Orang Tua / Wali").
// Ruang kosong di antara judul kolom dan nama di bawahnya adalah tempat tanda tangan. Semua
// koordinat dalam satuan PDF (pt, titik asal kiri bawah), sama dengan yang dipakai pdf-lib saat
// menempel, jadi tidak ada konversi di antara pembaca dan penempel.

/** Paling banyak berkas sekali proses (satu kelas). */
export const MAKS_BERKAS = 40;
/** Paling besar satu PDF. */
export const MAKS_UKURAN_PDF = 20 * 1024 * 1024;

/** Tinggi tanda tangan paling besar (pt), supaya ruang kosong yang lapang tidak membuatnya raksasa. */
export const TINGGI_TTD_MAKS = 60;
/** Bagian lebar kolom yang boleh dipakai tanda tangan. */
export const PORSI_LEBAR_KOLOM = 0.8;
/** Ruang kosong di bawah judul tanpa nama yang terbaca: tinggi area bawaan (pt). */
const TINGGI_AREA_BAWAAN = 56;
/** Ruang lebih sempit dari ini dianggap tidak muat. */
const TINGGI_AREA_MIN = 14;
/** Nama lebih jauh dari ini di bawah judul tidak dianggap nama kolom itu. */
const JARAK_NAMA_MAKS = 220;

/** Peran kolom: walas (wali kelas), kepsek, ortu. Ortu hanya dipakai untuk lebar kolom. */
export function jenisJudul(teks) {
  const t = rapikan(teks);
  if (/^wali kelas( (\d|i{1,2}))?$/.test(t) || /^guru kelas$/.test(t)) return "walas";
  if (/^kepala (sekolah|madrasah)$/.test(t)) return "kepsek";
  if (/^(orang ?tua( ?wali)?( murid)?|wali murid|orangtua ?wali)$/.test(t)) return "ortu";
  return null;
}

/** Huruf kecil, tanda baca jadi spasi, spasi dirapatkan. */
export function rapikan(teks) {
  return String(teks ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Rangkai potongan teks pdf.js jadi baris: potongan berbaris dasar sama yang berdekatan secara
 * mendatar digabung. Potongan kosong dan spasi sisipan pdf.js dibuang dulu, sehingga dua judul
 * kolom yang berjauhan tidak pernah tergabung.
 * @param {Array<{ teks: string, x: number, y: number, w: number, ukuran: number }>} potongan
 *   x, y = titik awal garis dasar; w = lebar; ukuran = tinggi huruf.
 * @returns {Array<{ teks: string, x: number, y: number, w: number, ukuran: number }>}
 */
export function rangkaiBaris(potongan) {
  const isi = (potongan ?? [])
    .filter((p) => p && String(p.teks ?? "").trim() !== "" && Number.isFinite(p.x) && Number.isFinite(p.y))
    .map((p) => ({ teks: String(p.teks), x: p.x, y: p.y, w: Math.max(0, p.w || 0), ukuran: Math.max(1, p.ukuran || 1) }))
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const baris = [];
  for (const p of isi) {
    const b = baris.find((l) => Math.abs(l.y - p.y) <= Math.max(l.ukuran, p.ukuran) * 0.35
      && p.x - (l.x + l.w) <= Math.max(l.ukuran, p.ukuran) * 1.0
      && p.x + p.w >= l.x - Math.max(l.ukuran, p.ukuran) * 1.0);
    if (b) {
      const kanan = Math.max(b.x + b.w, p.x + p.w);
      const kiri = Math.min(b.x, p.x);
      const pisah = p.x > b.x + b.w + p.ukuran * 0.1 ? " " : "";
      b.teks = p.x >= b.x ? `${b.teks}${pisah}${p.teks}` : `${p.teks}${pisah}${b.teks}`;
      b.x = kiri;
      b.w = kanan - kiri;
      b.ukuran = Math.max(b.ukuran, p.ukuran);
    } else {
      baris.push({ ...p });
    }
  }
  return baris.map((b) => ({ ...b, teks: b.teks.replace(/\s+/g, " ").trim() }));
}

const tengah = (b) => b.x + b.w / 2;

/** Isi NIP dari baris "NIP. 1234 5678" (tanpa awalan), atau null bila baris itu bukan baris NIP. */
function barisNipDari(teks) {
  const m = /^\s*nip\s*[.:]?\s*([0-9][0-9 ]*)\s*$/i.exec(String(teks ?? ""));
  return m ? m[1].replace(/\s+/g, " ").trim() : null;
}

/**
 * Cari kolom tanda tangan di satu halaman.
 * @param {Array} baris keluaran rangkaiBaris
 * @param {{ lebar: number, tinggi: number, x0?: number, y0?: number }} halaman kotak halaman (pt)
 * @returns {{ kolom: Array<{ peran: 'walas'|'kepsek', urutan: number, area: Area, nama: string|null }>, catatan: string[] }}
 *   urutan = urutan kolom wali kelas dari kiri (0, 1); 0 untuk kepala sekolah.
 * @typedef {{ x: number, y: number, w: number, h: number }} Area kotak tempat tanda tangan (kiri bawah)
 */
export function cariKolomTtd(baris, halaman) {
  const judul = (baris ?? []).map((b) => ({ ...b, peran: jenisJudul(b.teks) })).filter((b) => b.peran);
  const penanda = judul.filter((b) => b.peran !== "ortu");
  if (!penanda.length) return { kolom: [], catatan: [] };

  // Baris judul: kumpulan judul dengan garis dasar sama. Pilih yang paling banyak memuat kolom
  // wali kelas/kepala sekolah; bila seri, yang paling bawah di halaman.
  const deret = [];
  for (const j of judul) {
    const d = deret.find((x) => Math.abs(x.y - j.y) <= Math.max(2, j.ukuran * 0.4));
    if (d) d.isi.push(j);
    else deret.push({ y: j.y, isi: [j] });
  }
  const skor = (d) => d.isi.filter((j) => j.peran !== "ortu").length;
  deret.sort((a, b) => skor(b) - skor(a) || a.y - b.y);
  const pilih = deret[0];
  if (!skor(pilih)) return { kolom: [], catatan: [] };

  const kepala = [...pilih.isi].sort((a, b) => tengah(a) - tengah(b));
  const x0 = halaman?.x0 ?? 0;
  const xMaks = x0 + (halaman?.lebar ?? 595);
  const pusat = kepala.map(tengah);
  const jarakMin = pusat.length > 1 ? Math.min(...pusat.slice(1).map((c, i) => c - pusat[i])) : null;
  const setengah = jarakMin ? jarakMin / 2 : Math.min(90, pusat[0] - x0, xMaks - pusat[0]);
  const batas = pusat.map((c, i) => ({
    kiri: i === 0 ? Math.max(x0, c - setengah) : (pusat[i - 1] + c) / 2,
    kanan: i === pusat.length - 1 ? Math.min(xMaks, c + setengah) : (c + pusat[i + 1]) / 2,
  }));

  const catatan = [];
  const kolom = [];
  let urutanWalas = 0;
  kepala.forEach((j, i) => {
    if (j.peran === "ortu") return;
    const { kiri, kanan } = batas[i];
    const atas = j.y - j.ukuran * 0.25 - 2;
    // Nama: baris pertama di bawah judul yang tengahnya ada di kolom ini.
    const bawahJudul = (baris ?? [])
      .filter((b) => b !== j && b.y < j.y - j.ukuran * 0.6 && j.y - b.y <= JARAK_NAMA_MAKS
        && tengah(b) >= kiri && tengah(b) <= kanan && !jenisJudul(b.teks))
      .sort((a, b) => b.y - a.y);
    const nama = bawahJudul[0] ?? null;
    let bawah;
    if (nama) {
      bawah = nama.y + nama.ukuran * 0.78 + 2;
    } else {
      bawah = atas - TINGGI_AREA_BAWAAN;
      catatan.push(`nama_kosong_${j.peran}`);
    }
    // Nama panjang terbungkus jadi beberapa baris; baris lanjutan ikut selama jaraknya rapat.
    // Baris "NIP. ..." di bawah nama dicatat terpisah, bukan bagian nama.
    const blok = [];
    for (const b of bawahJudul) {
      const sebelum = blok.at(-1);
      if (sebelum && sebelum.y - b.y > sebelum.ukuran * 1.7) break;
      blok.push(b);
      if (blok.length === 4) break;
    }
    const barisNip = blok.find((b) => barisNipDari(b.teks) !== null);
    const barisNama = blok.filter((b) => b !== barisNip).slice(0, 3);
    const urutan = j.peran === "walas" ? urutanWalas++ : 0;
    kolom.push({
      peran: j.peran,
      urutan,
      area: { x: kiri, y: bawah, w: kanan - kiri, h: atas - bawah },
      pusatX: tengah(j),
      nama: barisNama.length ? barisNama.map((b) => b.teks).join(" ") : null,
      nip: barisNip ? barisNipDari(barisNip.teks) : null,
      namaBaris: [...barisNama, ...(barisNip ? [barisNip] : [])].map(({ x, y, w, ukuran }) => ({ x, y, w, ukuran })),
    });
  });
  for (const k of kolom) if (k.area.h < TINGGI_AREA_MIN) catatan.push(`sempit_${k.peran}`);
  return { kolom, catatan };
}

/**
 * Letak gambar tanda tangan di dalam area kolom: rasio gambar dipertahankan, lebar paling banyak
 * PORSI_LEBAR_KOLOM lebar kolom, tinggi paling banyak area dan TINGGI_TTD_MAKS, di tengah
 * mendatar, dan duduk sedikit di atas nama (seperti tanda tangan basah).
 * @param {{ area: Area, pusatX?: number }} kolom
 * @param {{ lebar: number, tinggi: number }} gambar ukuran asli (hanya rasionya dipakai)
 * @param {{ skala?: number, geserX?: number, geserY?: number }} [atur] penyesuaian admin; skala 1 = otomatis
 * @returns {Area}
 */
export function letakTtd(kolom, gambar, atur = {}) {
  const { area } = kolom;
  const skala = clamp(Number(atur.skala) || 1, 0.3, 2);
  const wMaks = area.w * PORSI_LEBAR_KOLOM * skala;
  const hMaks = Math.min(Math.max(area.h, TINGGI_AREA_MIN) * 0.94, TINGGI_TTD_MAKS) * skala;
  const s = Math.min(wMaks / gambar.lebar, hMaks / gambar.tinggi);
  const w = gambar.lebar * s;
  const h = gambar.tinggi * s;
  const cx = Number.isFinite(kolom.pusatX) ? kolom.pusatX : area.x + area.w / 2;
  const sisa = Math.max(0, area.h - h);
  return {
    x: cx - w / 2 + (Number(atur.geserX) || 0),
    y: area.y + sisa * 0.3 + (Number(atur.geserY) || 0),
    w,
    h,
  };
}

/**
 * Tandai kolom yang sudah berisi gambar (tanda tangan yang sudah tercetak, mis. tanda tangan digital
 * wali kelas dari dashboard NIR). Kolom seperti ini dilewati saat menempel, karena gambar lama tidak
 * bisa dibuang tanpa mengubah isi PDF dan tanda tangan baru akan menumpuk di atasnya.
 * @param {Array<{ area: Area }>} kolom
 * @param {Area[]} gambar kotak gambar yang dilukis di halaman (pt)
 * @returns {Array} kolom dengan `sudahAda: boolean`
 */
export function tandaiTtdAda(kolom, gambar) {
  const nyata = (gambar ?? []).filter((g) => g.w >= 6 && g.h >= 4);
  return kolom.map((k) => ({
    ...k,
    sudahAda: nyata.some((g) => {
      const w = Math.min(g.x + g.w, k.area.x + k.area.w) - Math.max(g.x, k.area.x);
      const h = Math.min(g.y + g.h, k.area.y + k.area.h) - Math.max(g.y, k.area.y);
      if (w <= 0 || h <= 0) return false;
      return (w * h) / Math.min(g.w * g.h, k.area.w * k.area.h) > 0.3;
    }),
  }));
}

/**
 * Nama yang tercetak di bawah kolom tiap slot, dari semua PDF, paling sering lebih dulu. Dipakai
 * supaya admin tahu tanda tangan siapa yang diunggah ke kotak mana; lebih dari satu nama di satu slot
 * berarti PDF dari kelas berbeda tercampur.
 * @returns {Record<string, string[]>}
 */
export function namaPerSlot(daftar) {
  const hitung = {};
  for (const d of daftar) for (const h of d.halaman ?? []) for (const k of h.kolom) {
    if (!k.nama) continue;
    const s = slotKolom(k);
    hitung[s] ??= new Map();
    hitung[s].set(k.nama, (hitung[s].get(k.nama) ?? 0) + 1);
  }
  return Object.fromEntries(Object.entries(hitung).map(([s, m]) => [s, [...m].sort((a, b) => b[1] - a[1]).map(([n]) => n)]));
}

/** Jumlah kolom yang dilewati karena sudah bertanda tangan, per slot. */
export function hitungSudahAda(daftar) {
  const n = {};
  for (const d of daftar) for (const h of d.halaman ?? []) for (const k of h.kolom) {
    if (!k.sudahAda) continue;
    const s = slotKolom(k);
    n[s] = (n[s] ?? 0) + 1;
  }
  return n;
}

function clamp(n, a, b) {
  return Math.min(b, Math.max(a, n));
}

/** Kunci slot tanda tangan: walas, walas2, kepsek. */
export function slotKolom(kolom) {
  if (kolom.peran === "kepsek") return "kepsek";
  return kolom.urutan === 0 ? "walas" : "walas2";
}

/**
 * Status satu berkas dari hasil pindai semua halamannya.
 * @param {{ halaman: Array<{ kolom: Array, catatan: string[] }>, adaTeks: boolean }} pindai
 * @returns {'siap'|'tanpa_teks'|'tanpa_kolom'}
 */
export function statusPindai(pindai) {
  if (!pindai.adaTeks) return "tanpa_teks";
  return pindai.halaman.some((h) => h.kolom.length) ? "siap" : "tanpa_kolom";
}

/**
 * Untuk berkas yang kolomnya tidak ditemukan: pinjam letak kolom dari berkas lain yang berukuran
 * halaman sama (median tiap slot), supaya tetap bisa ditempel lalu diperiksa di pratinjau.
 * @param {Array<{ status: string, ukuran?: { lebar: number, tinggi: number }, halaman: Array }>} daftar
 * @returns {Array} daftar baru; berkas pinjaman berstatus 'perkiraan' dengan satu halaman (halaman pertama)
 */
export function lengkapiPerkiraan(daftar) {
  const acuan = daftar.filter((d) => d.status === "siap");
  return daftar.map((d) => {
    if (d.status !== "tanpa_kolom" || !d.ukuran) return d;
    const sama = acuan.filter((a) => a.ukuran && Math.abs(a.ukuran.lebar - d.ukuran.lebar) < 1 && Math.abs(a.ukuran.tinggi - d.ukuran.tinggi) < 1);
    if (!sama.length) return d;
    const perSlot = new Map();
    for (const a of sama) {
      const h = a.halaman.find((x) => x.kolom.length);
      for (const k of h.kolom) {
        const s = slotKolom(k);
        if (!perSlot.has(s)) perSlot.set(s, []);
        perSlot.get(s).push(k);
      }
    }
    const kolom = [...perSlot.values()].map((ks) => ({
      ...ks[0],
      area: {
        x: median(ks.map((k) => k.area.x)),
        y: median(ks.map((k) => k.area.y)),
        w: median(ks.map((k) => k.area.w)),
        h: median(ks.map((k) => k.area.h)),
      },
      pusatX: median(ks.map((k) => k.pusatX)),
      nama: null,
      nip: null,
      namaBaris: [],
      perkiraan: true,
      sudahAda: false,
    }));
    return { ...d, status: "perkiraan", halaman: [{ indeks: 0, kolom, catatan: [] }, ...d.halaman.slice(1).map((h) => ({ ...h, kolom: [] }))] };
  });
}

export function median(angka) {
  const a = [...angka].sort((x, y) => x - y);
  if (!a.length) return 0;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

// ---------- Ganti nama dan NIP ----------

/** Warna tulisan nama di rapor NIR (`tinta` di nir/bersama/warna.js). */
export const WARNA_NAMA = "#1A1A1A";
/** Jarak antarbaris nama terhadap ukuran huruf, sama dengan rapor NIR. */
const LH_NAMA = 1.15;
/** Tinggi huruf di atas dan di bawah garis dasar, per ukuran huruf. */
const NAIK = 0.78;
const TURUN = 0.24;

export function rapikanNip(nip) {
  return String(nip ?? "").replace(/\s+/g, " ").trim();
}

/** Pesan galat NIP, atau null bila sah (boleh kosong). NIP berisi angka, boleh dipisah spasi. */
export function periksaNip(nip) {
  const t = rapikanNip(nip);
  if (!t) return null;
  if (!/^[0-9 ]+$/.test(t)) return "NIP hanya berisi angka.";
  if (t.replace(/ /g, "").length > 30) return "NIP paling panjang 30 angka.";
  return null;
}

/** Pecah teks jadi baris yang lebarnya muat `lebar` menurut `ukur`. Kata yang terlalu panjang tetap utuh. */
export function pecahBaris(teks, lebar, ukur) {
  const baris = [];
  for (const kata of String(teks).split(/\s+/).filter(Boolean)) {
    const coba = baris.length ? `${baris.at(-1)} ${kata}` : kata;
    if (baris.length && ukur(coba) <= lebar) baris[baris.length - 1] = coba;
    else baris.push(kata);
  }
  return baris;
}

/**
 * Susun nama baru, dan NIP bila diisi, untuk satu kolom. Tulisan lama ditutup kotak putih lalu
 * ditimpa. Blok baru berdiri di garis dasar baris terbawah tulisan lama dan tumbuh ke atas, jadi
 * jarak ke tepi bawah kotak kolom tidak berubah; kecuali di kolom yang sudah bertanda tangan,
 * yang blok-nya tumbuh ke bawah supaya tidak menimpa tanda tangan. Bila NIP diisi, nama digaris bawahi.
 * @param {{ area: Area, pusatX?: number, nama?: string|null, nip?: string|null, namaBaris?: Array, perkiraan?: boolean }} kolom
 * @param {{ nama?: string, nip?: string } | null} isian
 * @param {(teks: string, ukuran: number) => number} ukur lebar teks (pt) dengan font tebal rapor
 * @returns {null | { tutup: Area|null, baris: Array<{ teks: string, x: number, y: number, w: number, garisBawah: boolean }>, ukuran: number, atas: number }}
 *   null bila tidak ada yang berubah atau kolom ini tidak bisa ditulisi.
 */
export function susunNama(kolom, isian, ukur) {
  if (!isian || !ukur || kolom.perkiraan) return null;
  const nama = String(isian.nama ?? "").replace(/\s+/g, " ").trim() || kolom.nama || "";
  const nip = rapikanNip(isian.nip);
  if (!nama || periksaNip(nip)) return null;
  if (nama === (kolom.nama ?? "") && nip === (kolom.nip ?? "")) return null;

  const lama = kolom.namaBaris ?? [];
  const lebar = Math.max(24, kolom.area.w - 12);
  let ukuran = lama[0]?.ukuran ?? 9;
  let barisNama = pecahBaris(nama, lebar, (t) => ukur(t, ukuran));
  while (barisNama.length > 3 && ukuran > 6) {
    ukuran -= 0.5;
    barisNama = pecahBaris(nama, lebar, (t) => ukur(t, ukuran));
  }
  const semua = [
    ...barisNama.map((teks) => ({ teks, garisBawah: !!nip })),
    ...(nip ? [{ teks: `NIP. ${nip}`, garisBawah: false }] : []),
  ];
  const lh = ukuran * LH_NAMA;
  const cx = lama.length ? tengah(lama[0]) : (Number.isFinite(kolom.pusatX) ? kolom.pusatX : kolom.area.x + kolom.area.w / 2);
  // Kolom yang sudah memuat gambar tanda tangan: tanda tangan itu duduk tepat di atas nama, jadi
  // blok tidak boleh naik. Baris pertama tetap di garis dasar nama lama dan NIP turun ke bawahnya
  // (rapor NIR menyisakan sekitar 15 pt di bawah nama sampai tepi kotak).
  const turun = !!kolom.sudahAda && lama.length > 0;
  const dasar = lama.length ? Math.min(...lama.map((b) => b.y)) : kolom.area.y + ukuran * TURUN + 2;
  const atasLama = lama.length ? Math.max(...lama.map((b) => b.y)) : dasar;
  const baris = semua.map((b, i) => {
    const w = ukur(b.teks, ukuran);
    const y = turun ? atasLama - i * lh : dasar + (semua.length - 1 - i) * lh;
    return { ...b, x: cx - w / 2, y, w };
  });
  let tutup = null;
  if (lama.length) {
    const x0 = Math.min(...lama.map((b) => b.x)) - 1.5;
    const x1 = Math.max(...lama.map((b) => b.x + b.w)) + 1.5;
    const y0 = Math.min(...lama.map((b) => b.y - b.ukuran * TURUN)) - 1;
    const y1 = Math.max(...lama.map((b) => b.y + b.ukuran * NAIK)) + 1;
    tutup = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  return { tutup, baris, ukuran, atas: baris[0].y + ukuran * NAIK };
}

/** Area tanda tangan setelah blok nama baru: bawahnya naik bila blok nama lebih tinggi. */
export function areaSetelahNama(kolom, susun) {
  const { area } = kolom;
  if (!susun) return area;
  const bawah = Math.max(area.y, susun.atas + 2);
  return { ...area, y: bawah, h: Math.max(TINGGI_AREA_MIN, area.y + area.h - bawah) };
}

/**
 * Daftar tempelan satu berkas: nama baru per kolom (bila diisi) dan gambar tanda tangan tiap kolom
 * yang punya gambar di `gambar` (slot -> ukuran). Entri nama selalu sebelum gambar kolom yang sama.
 * @param {{ halaman: Array<{ indeks: number, kolom: Array }> }} berkas
 * @param {Record<string, { lebar: number, tinggi: number } | null>} gambar
 * @param {Record<string, { skala?: number, geserX?: number, geserY?: number }>} [atur]
 * @param {{ isian?: Record<string, { nama?: string, nip?: string } | null>, ukur?: Function }} [namaBaru]
 * @returns {Array<{ halaman: number, slot: string, kotak?: Area, nama?: ReturnType<typeof susunNama> }>}
 */
export function rencanaTempel(berkas, gambar, atur = {}, namaBaru = {}) {
  const hasil = [];
  for (const h of berkas.halaman ?? []) {
    for (const k of h.kolom) {
      const slot = slotKolom(k);
      const susun = susunNama(k, namaBaru.isian?.[slot], namaBaru.ukur);
      if (susun) hasil.push({ halaman: h.indeks, slot, nama: susun });
      const g = gambar?.[slot];
      if (!g || k.sudahAda) continue;
      const kolomAkhir = susun ? { ...k, area: areaSetelahNama(k, susun) } : k;
      hasil.push({ halaman: h.indeks, slot, kotak: letakTtd(kolomAkhir, g, atur[slot]) });
    }
  }
  return hasil;
}

/** Slot yang ada di berkas mana pun (untuk menampilkan isian Wali Kelas 2 hanya bila perlu). */
export function slotTerpakai(daftar) {
  const s = new Set();
  for (const d of daftar) for (const h of d.halaman ?? []) for (const k of h.kolom) s.add(slotKolom(k));
  return s;
}

/** Pesan untuk status berkas. */
export const PESAN_STATUS = Object.freeze({
  membaca: "Membaca…",
  siap: "Kolom ditemukan",
  perkiraan: "Posisi perkiraan, cek pratinjau",
  tanpa_teks: "PDF tanpa teks (hasil scan), tidak bisa dibaca",
  tanpa_kolom: "Kolom Wali Kelas dan Kepala Sekolah tidak ditemukan",
  terkunci: "PDF terkunci kata sandi",
  rusak: "PDF tidak bisa dibuka",
  besar: "Lebih dari 20 MB",
  bukan_pdf: "Bukan berkas PDF",
});

/** Saring berkas masukan: hanya PDF, tanpa nama kembar, paling banyak MAKS_BERKAS bersama yang sudah ada. */
export function saringMasukan(berkasBaru, namaAda = []) {
  const ada = new Set(namaAda);
  const diterima = [];
  const ditolak = [];
  for (const b of berkasBaru) {
    const pdf = b.type === "application/pdf" || /\.pdf$/i.test(b.name ?? "");
    if (!pdf) ditolak.push({ nama: b.name, alasan: "bukan_pdf" });
    else if (ada.has(b.name)) ditolak.push({ nama: b.name, alasan: "kembar" });
    else if (ada.size >= MAKS_BERKAS) ditolak.push({ nama: b.name, alasan: "penuh" });
    else {
      ada.add(b.name);
      diterima.push(b);
    }
  }
  return { diterima, ditolak };
}
