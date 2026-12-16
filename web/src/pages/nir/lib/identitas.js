// Pencocokan identitas siswa lintas periode (arsitektur.md 9.1, keputusan A7 dan C3).
// Registri berasal dari satu sekolah saja (CMS membaca nir_murid lewat RLS per sekolah), jadi
// pencocokan tidak pernah melintasi sekolah.

import { buatIsu } from "./isu.js";
import { jarakEdit, kunciNama, namaUntukMirip } from "./teks.js";

export { kunciNama };

const AMBANG_MIRIP_BAWAAN = 0.6;
const MAKS_USULAN = 5;

/** Kunci nama siswa dataset: bagian kunci_sumber setelah kelas_kunci. */
function kunciNamaSiswa(s) {
  const awalan = `${s.kelas_kunci}|`;
  return s.kunci_sumber.startsWith(awalan) ? s.kunci_sumber.slice(awalan.length) : kunciNama(s.nama_sumber ?? s.nama);
}

/**
 * Skor kemiripan dua kunci nama, 0 sampai 1.
 * - beda hanya tanda baca ("BUDI S. HARTONO" dan "BUDI S HARTONO"): 0,95
 * - beda hanya spasi ("NURHALIZA" dan "NUR HALIZA"): 0,9
 * - semua kata nama pendek ada di nama panjang ("NAYARA" dan "NAYARA PUTRI"): 0,6 sampai 0,9
 * - selain itu 1 dikurangi jarak edit relatif
 */
export function skorMirip(a, b) {
  const x = namaUntukMirip(a);
  const y = namaUntukMirip(b);
  if (!x || !y) return 0;
  if (x === y) return 0.95;
  if (x.replace(/ /g, "") === y.replace(/ /g, "")) return 0.9;
  const lev = 1 - jarakEdit(x, y) / Math.max(x.length, y.length);
  const kx = x.split(" ");
  const ky = y.split(" ");
  const [pendek, panjang] = kx.length <= ky.length ? [kx, ky] : [ky, kx];
  let bagian = 0;
  if (pendek.length < panjang.length && pendek.every((k) => panjang.includes(k))) {
    const p = pendek.join(" ").length;
    const q = panjang.join(" ").length;
    bagian = 0.6 + 0.3 * (p / q);
  }
  return Math.max(lev, bagian);
}

/** Jenjang dari kunci kelas (token pertama). */
function jenjangKelas(kelasKunci) {
  return kelasKunci ? String(kelasKunci).split("|")[0] : null;
}

/**
 * Bonus kecil untuk urutan usulan bila jenjang calon sama atau tepat satu tingkat di bawah
 * jenjang siswa sekarang (naik kelas). Tidak mengubah ambang.
 */
function bonusJenjang(jenjangSiswa, jenjangCalon, urutanJenjang) {
  if (!jenjangSiswa || !jenjangCalon) return 0;
  if (jenjangSiswa === jenjangCalon) return 0.02;
  if (Array.isArray(urutanJenjang)) {
    const i = urutanJenjang.indexOf(jenjangSiswa);
    const j = urutanJenjang.indexOf(jenjangCalon);
    if (i >= 0 && j >= 0 && i - j === 1) return 0.03;
  } else if (/^\d+$/.test(jenjangSiswa) && /^\d+$/.test(jenjangCalon) && Number(jenjangSiswa) - Number(jenjangCalon) === 1) {
    return 0.03;
  }
  return 0;
}

/**
 * @param {Array<{kunci_sumber, kelas_kunci, nama, nama_sumber?, jenjang?}>} siswa dataset.siswa
 * @param {{ ada_periode_terbit: boolean,
 *   murid: Array<{id, kunci_nama, nama, aktif, kelas_terakhir, punya_periode}>,
 *   alias: Array<{murid_id, kunci_nama}> }} registri
 * @param {{ ambang_mirip?: number, urutan_jenjang?: string[]|"alami" }} [opsi]
 * @returns {{ cocok: object[], antrian: object[], baru: object[], hilang: object[], peringatan: object[], registri_kunci: object }}
 */
export function cocokkanIdentitas(siswa, registri, opsi = {}) {
  const ambang = opsi.ambang_mirip ?? AMBANG_MIRIP_BAWAAN;
  const urutanJenjang = opsi.urutan_jenjang ?? "alami";
  const kandidat = (registri?.murid ?? []).filter((m) => m.punya_periode);
  const petaMurid = new Map(kandidat.map((m) => [m.id, m]));

  // kunci_nama -> [{murid_id, lewat: 'murid'|'alias'}]
  const indeks = new Map();
  const daftarKunci = new Map();
  const tambah = (kunci, muridId, lewat) => {
    if (!indeks.has(kunci)) indeks.set(kunci, []);
    if (!indeks.get(kunci).some((x) => x.murid_id === muridId)) indeks.get(kunci).push({ murid_id: muridId, lewat });
    if (!daftarKunci.has(muridId)) daftarKunci.set(muridId, new Set());
    daftarKunci.get(muridId).add(kunci);
  };
  for (const m of kandidat) tambah(m.kunci_nama, m.id, "murid");
  for (const a of registri?.alias ?? []) if (petaMurid.has(a.murid_id)) tambah(a.kunci_nama, a.murid_id, "alias");

  const jumlahDiDataset = new Map();
  for (const s of siswa) {
    const k = kunciNamaSiswa(s);
    jumlahDiDataset.set(k, (jumlahDiDataset.get(k) ?? 0) + 1);
  }

  const cocok = [];
  const peringatan = [];
  const terpakai = new Set();
  const sisa = [];

  // Tahap 1: cocok otomatis.
  for (const s of siswa) {
    const kn = kunciNamaSiswa(s);
    const persis = indeks.get(kn) ?? [];
    if (persis.length === 1 && jumlahDiDataset.get(kn) === 1 && !terpakai.has(persis[0].murid_id)) {
      const m = petaMurid.get(persis[0].murid_id);
      const pindah = m.kelas_terakhir != null && m.kelas_terakhir !== s.kelas_kunci;
      const cara = pindah ? "pindah_kelas" : persis[0].lewat === "alias" ? "alias" : "persis";
      cocok.push({ kunci_sumber: s.kunci_sumber, murid_id: m.id, cara, kunci_nama: kn, nama: s.nama });
      terpakai.add(m.id);
      if (pindah) {
        peringatan.push(buatIsu("pindah_kelas", `${s.nama} pindah dari ${m.kelas_terakhir} ke ${s.kelas_kunci}.`, {
          murid_id: m.id, kunci_sumber: s.kunci_sumber, kelas: s.kelas_kunci,
        }));
      }
      if (m.aktif === false) {
        peringatan.push(buatIsu("murid_nonaktif_muncul", `${s.nama} tercatat nonaktif tetapi muncul lagi.`, { murid_id: m.id, kunci_sumber: s.kunci_sumber }));
      }
    } else {
      sisa.push({ s, kn, persis });
    }
  }

  // Tahap 2: antrian atau baru.
  const antrian = [];
  const baru = [];
  const diusulkan = new Set();
  for (const { s, kn, persis } of sisa) {
    const jenjangSiswa = s.jenjang ?? jenjangKelas(s.kelas_kunci);
    let usulan;
    const alasan = [];
    if (persis.length > 1 || jumlahDiDataset.get(kn) > 1 || (persis.length === 1 && terpakai.has(persis[0].murid_id))) {
      alasan.push("lebih_dari_satu_calon");
      // Murid yang sudah dicocokkan otomatis di tahap 1 tidak diusulkan lagi.
      const bebas = persis.filter(({ murid_id }) => !terpakai.has(murid_id));
      if (persis.length && !bebas.length) alasan.push("calon_sudah_dipakai");
      usulan = bebas.map(({ murid_id }) => {
        const m = petaMurid.get(murid_id);
        // _urut membawa bonus jenjang dan kelas untuk mengurutkan; skor tampil dibatasi 1.
        const urut = 1 + bonusJenjang(jenjangSiswa, jenjangKelas(m.kelas_terakhir), urutanJenjang) + (m.kelas_terakhir === s.kelas_kunci ? 0.01 : 0);
        return { murid_id, nama: m.nama, kelas_terakhir: m.kelas_terakhir, skor: Math.min(1, urut), _urut: urut };
      });
    } else {
      usulan = [];
      for (const m of kandidat) {
        if (terpakai.has(m.id)) continue;
        let skor = 0;
        for (const k of daftarKunci.get(m.id) ?? []) skor = Math.max(skor, skorMirip(kn, k));
        if (skor >= ambang) {
          const urut = skor + bonusJenjang(jenjangSiswa, jenjangKelas(m.kelas_terakhir), urutanJenjang);
          usulan.push({ murid_id: m.id, nama: m.nama, kelas_terakhir: m.kelas_terakhir, skor: Math.min(1, urut), _urut: urut });
        }
      }
      if (usulan.length) alasan.push("ejaan_mirip");
    }
    usulan.sort((x, y) => y._urut - x._urut || String(x.murid_id).localeCompare(String(y.murid_id)));
    usulan = usulan.slice(0, MAKS_USULAN).map(({ _urut: _u, ...u }) => ({ ...u, skor: Math.round(u.skor * 1000) / 1000 }));
    if (kn.trim().split(/\s+/).length === 1) alasan.push("nama_satu_kata");

    if (!usulan.length && !registri?.ada_periode_terbit && alasan.indexOf("lebih_dari_satu_calon") < 0) {
      baru.push({ kunci_sumber: s.kunci_sumber, kunci_nama: kn, nama: s.nama });
      continue;
    }
    if (!usulan.length && alasan.indexOf("calon_sudah_dipakai") < 0) alasan.push("tanpa_calon");
    for (const u of usulan) diusulkan.add(u.murid_id);
    antrian.push({ kunci_sumber: s.kunci_sumber, nama: s.nama, kelas_kunci: s.kelas_kunci, kunci_nama: kn, usulan, alasan });
  }

  // Murid periode lalu yang tidak muncul dan tidak diusulkan.
  const hilang = [];
  for (const m of kandidat) {
    if (terpakai.has(m.id) || diusulkan.has(m.id) || m.aktif === false) continue;
    hilang.push({ murid_id: m.id, nama: m.nama, kelas_terakhir: m.kelas_terakhir });
    peringatan.push(buatIsu("murid_tidak_muncul", `${m.nama} (${m.kelas_terakhir ?? "-"}) tidak ada di periode ini.`, { murid_id: m.id, kelas: m.kelas_terakhir ?? undefined }));
  }

  const registri_kunci = {};
  for (const m of kandidat) registri_kunci[m.id] = { nama: m.nama, kunci: [...(daftarKunci.get(m.id) ?? [])] };

  return { cocok, antrian, baru, hilang, peringatan, registri_kunci };
}

/** Aksi massal "Jadikan siswa baru": semua butir antrian tanpa usulan. */
export function keputusanBaruMassal(hasilCocok) {
  return (hasilCocok?.antrian ?? []).filter((a) => !a.usulan?.length).map((a) => ({ kunci_sumber: a.kunci_sumber, murid_id: null }));
}

function idAcak() {
  return globalThis.crypto.randomUUID();
}

/**
 * Terapkan keputusan admin atas antrian.
 * @param {object} hasilCocok keluaran cocokkanIdentitas
 * @param {Array<{kunci_sumber: string, murid_id: string|null}>} keputusan
 * @param {() => string} [buatId]
 * @returns {{ peta: Record<string,string>, murid_baru: object[], alias_baru: object[],
 *   murid_ubah_nama: object[], keputusan: object[], sisa_antrian: number,
 *   ditolak: Array<{kunci_sumber, murid_id, kode: 'murid_tak_dikenal'|'murid_sudah_dipakai'|'butir_tak_dikenal'|'butir_sudah_diputuskan'}> }}
 *   Murid registri yang tidak ada di usulan butir tetap diterima (admin boleh memilih murid lama
 *   mana pun dari sekolah ini, mis. ejaan yang berubah jauh), dicatat `di_luar_usulan: true`.
 */
export function terapkanKeputusan(hasilCocok, keputusan = [], buatId = idAcak) {
  const peta = {};
  const murid_baru = [];
  const alias_baru = [];
  const murid_ubah_nama = [];
  const catatan = [];
  const registri = hasilCocok?.registri_kunci ?? {};
  const dipakai = new Set();

  const ubahNama = (muridId, nama) => {
    const r = registri[muridId];
    if (r && nama && r.nama !== nama && !murid_ubah_nama.some((x) => x.id === muridId)) murid_ubah_nama.push({ id: muridId, nama });
  };

  for (const c of hasilCocok?.cocok ?? []) {
    peta[c.kunci_sumber] = c.murid_id;
    dipakai.add(c.murid_id);
    catatan.push({ kunci_sumber: c.kunci_sumber, murid_id: c.murid_id, cara: c.cara });
    ubahNama(c.murid_id, c.nama);
    if (c.cara === "pindah_kelas") alias_baru.push({ murid_id: c.murid_id, kunci_nama: c.kunci_nama, cara: "pindah_kelas_otomatis" });
  }

  const baruBaru = (kunci_sumber, kunci_nama, nama) => {
    const id = buatId();
    peta[kunci_sumber] = id;
    murid_baru.push({ id, kunci_nama, nama });
    catatan.push({ kunci_sumber, murid_id: id, cara: "baru" });
  };

  const butirAntrian = new Map((hasilCocok?.antrian ?? []).map((a) => [a.kunci_sumber, a]));
  for (const b of hasilCocok?.baru ?? []) {
    const kunci_nama = b.kunci_nama ?? b.kunci_sumber.split("|").pop();
    baruBaru(b.kunci_sumber, kunci_nama, b.nama ?? kunci_nama);
  }

  const terjawab = new Set();
  const ditolak = [];
  const tolak = (k, kode) => ditolak.push({ kunci_sumber: k.kunci_sumber, murid_id: k.murid_id ?? null, kode });
  for (const k of keputusan) {
    const butir = butirAntrian.get(k.kunci_sumber);
    if (!butir) {
      tolak(k, "butir_tak_dikenal");
      continue;
    }
    if (terjawab.has(k.kunci_sumber)) {
      tolak(k, "butir_sudah_diputuskan");
      continue;
    }
    if (k.murid_id == null) {
      baruBaru(butir.kunci_sumber, butir.kunci_nama, butir.nama);
    } else {
      // Hanya kandidat registri sekolah ini (punya periode, C3); murid asing atau yatim ditolak.
      if (!Object.hasOwn(registri, k.murid_id)) {
        tolak(k, "murid_tak_dikenal");
        continue;
      }
      // Satu murid tidak boleh dipakai dua siswa.
      if (dipakai.has(k.murid_id)) {
        tolak(k, "murid_sudah_dipakai");
        continue;
      }
      dipakai.add(k.murid_id);
      peta[butir.kunci_sumber] = k.murid_id;
      const diusulkan = (butir.usulan ?? []).some((u) => u.murid_id === k.murid_id);
      catatan.push({
        kunci_sumber: butir.kunci_sumber,
        murid_id: k.murid_id,
        cara: "konfirmasi_admin",
        ...(diusulkan ? {} : { di_luar_usulan: true }),
      });
      const dikenal = registri[k.murid_id]?.kunci ?? [];
      if (!dikenal.includes(butir.kunci_nama)) alias_baru.push({ murid_id: k.murid_id, kunci_nama: butir.kunci_nama, cara: "konfirmasi_admin" });
      ubahNama(k.murid_id, butir.nama);
    }
    terjawab.add(k.kunci_sumber);
  }

  return {
    peta,
    murid_baru,
    alias_baru,
    murid_ubah_nama,
    keputusan: catatan,
    ditolak,
    sisa_antrian: [...butirAntrian.keys()].filter((k) => !terjawab.has(k)).length,
  };
}
