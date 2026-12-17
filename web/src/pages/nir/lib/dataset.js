// Mesin dataset rapor (analisis.md bagian 1, aturan R1 sampai R16 panduan formula).
// Semua angka aturan, nama karakter, dan teks dibaca dari template; berkas ini tidak memuat
// jumlah karakter, ambang, atau nama karakter apa pun.

import { bacaNilai, bulatGeser, keTeks, persenTampil, rata, samaNilai } from "./angka.js";
import { buatIsu } from "./isu.js";
import { jenjangDariKunci, kunciKelas, pembandingJenjang, bandingAlami } from "./kelas.js";
import { TOLERANSI_SERI } from "./kontrak.js";
import { daftarIndikator, nilaiKategori, normalisasiTemplate, tingkatBelumDinilai } from "./template.js";
import { bandingCodePoint, kunciNama, namaTampil, spasiTunggal } from "./teks.js";
import { kunciSel, validasiPenarikan } from "./validasi.js";

/** Urutkan kode menurut nilai turun; seri (toleransi) dipecah urutan instrumen. */
function urutNilaiTurun(butir) {
  return [...butir].sort((a, b) => {
    if (samaNilai(a.nilai, b.nilai, TOLERANSI_SERI)) return a.indeks - b.indeks;
    return b.nilai - a.nilai;
  });
}

function urutNilaiNaik(butir) {
  return [...butir].sort((a, b) => {
    if (samaNilai(a.nilai, b.nilai, TOLERANSI_SERI)) return a.indeks - b.indeks;
    return a.nilai - b.nilai;
  });
}

/**
 * Indikator yang mendapat tindak lanjut. `untuk = "semua"`: setiap indikator yang sudah dinilai
 * (perlu perhatian lebih dulu, urutan `perlu_perhatian`, lalu sisanya urut instrumen); penguatan
 * untuk tingkat perlu perhatian, praktik baik untuk tingkat lain. Selain itu hanya perlu perhatian.
 */
function kodeTindakLanjut(untuk, perluPerhatian, indikator) {
  if (untuk !== "semua") return perluPerhatian;
  const sudah = new Set(perluPerhatian);
  const lain = indikator.filter((i) => !i.belum_dinilai && i.nilai != null && i.kategori != null && !sudah.has(i.kode)).map((i) => i.kode);
  return [...perluPerhatian, ...lain];
}

/** Judul kolom tampil untuk alamat galat. */
function judulKolom(dok, spek) {
  if (dok.kunci_kolom === "id") {
    const k = (dok.kolom ?? []).find((x) => x.id === spek.id);
    return k?.judul ?? spek.judul ?? spek.id;
  }
  return spek.judul;
}

/**
 * Hitung satu siswa dari nilai indikator dan kolom sumber yang sudah dibaca.
 * @param {object} t template ternormalisasi
 * @param {object} masukan { indikator: Record<kode, {nilai, tingkat}>, karakterKolom: Record<kode, number|null>, nilaiAkhirKolom }
 */
function hitungSiswa(t, masukan) {
  const a = t.aturan;
  const nol = a.belum_dinilai_dalam_rata === "nol";
  const skala = t.skala;
  const tingkatBelum = tingkatBelumDinilai(skala);
  const desimal = a.pembulatan.desimal_persen ?? 0;

  const indikator = [];
  const karakter = [];
  let indeksInd = 0;
  t.instrumen.karakter.forEach((kar) => {
    const nilaiInd = [];
    let jumlahDinilai = 0;
    for (const ind of kar.indikator) {
      const baca = masukan.indikator[ind.kode] ?? { nilai: null, tingkat: null };
      const belum = baca.tingkat == null || baca.tingkat.belum_dinilai;
      const tingkat = belum ? tingkatBelum : baca.tingkat;
      let nilai;
      if (belum) nilai = nol ? (typeof baca.nilai === "number" ? baca.nilai : 0) : null;
      else nilai = baca.nilai;
      if (!belum) jumlahDinilai++;
      if (nilai != null && (nol || !belum)) nilaiInd.push(nilai);
      indikator.push({
        kode: ind.kode,
        karakter: kar.kode,
        nilai,
        persen: persenTampil(nilai, desimal),
        kategori: tingkat?.kode ?? null,
        tercapai: !!tingkat?.tercapai,
        perlu_perhatian: !!tingkat?.perlu_perhatian,
        belum_dinilai: !!belum,
        indeks: indeksInd++,
      });
    }
    const rataInd = rata(nilaiInd);
    let nilai;
    if (a.nilai_karakter.cara === "kolom") {
      nilai = masukan.karakterKolom[kar.kode] ?? null;
      if (nilai == null && nol) nilai = 0;
    } else {
      nilai = rataInd;
    }
    if (!nol && jumlahDinilai === 0) nilai = null;
    karakter.push({
      kode: kar.kode,
      nilai,
      persen: persenTampil(nilai, desimal),
      jumlah_indikator: kar.indikator.length,
      jumlah_dinilai: jumlahDinilai,
      tercapai: nilai != null && nilai >= a.ambang_tercapai_karakter - TOLERANSI_SERI,
      rata_indikator: rataInd,
    });
  });

  const karakterBernilai = karakter.filter((k) => k.nilai != null);
  let nilaiAkhir;
  if (a.nilai_akhir.cara === "kolom") {
    nilaiAkhir = masukan.nilaiAkhirKolom ?? null;
    if (nilaiAkhir == null && nol) nilaiAkhir = 0;
  } else if (a.nilai_akhir.cara === "berbobot") {
    const bobot = a.nilai_akhir.bobot ?? {};
    let jumlahBobot = 0;
    let jumlah = 0;
    for (const k of karakterBernilai) {
      const w = bobot[k.kode] ?? 0;
      jumlahBobot += w;
      jumlah += w * k.nilai;
    }
    nilaiAkhir = jumlahBobot > 0 ? jumlah / jumlahBobot : null;
  } else {
    nilaiAkhir = rata(karakterBernilai.map((k) => k.nilai));
  }
  if (!nol && karakterBernilai.length === 0) nilaiAkhir = null;
  const rataKarakter = rata(karakterBernilai.map((k) => k.nilai));

  // R8 dan C2: urutan karakter, bernilai dulu urut nilai turun, lalu null menurut instrumen.
  const urutBernilai = urutNilaiTurun(karakter.map((k, i) => ({ ...k, indeks: i })).filter((k) => k.nilai != null));
  const urutan_karakter = [...urutBernilai.map((k) => k.kode), ...karakter.filter((k) => k.nilai == null).map((k) => k.kode)];
  const top_karakter = urutBernilai.slice(0, a.top_n).map((k) => k.kode);

  // R9 dan A2: indikator bernilai tertinggi di karakter teratas, hanya yang sudah dinilai.
  let berita_baik = null;
  if (top_karakter.length) {
    let calon = indikator.filter((i) => i.karakter === top_karakter[0] && !i.belum_dinilai && i.nilai != null);
    if (a.berita_baik_wajib_tercapai) calon = calon.filter((i) => i.tercapai);
    if (calon.length) berita_baik = urutNilaiTurun(calon)[0].kode;
  }

  // R6 dan R10.
  const perlu_perhatian = urutNilaiNaik(indikator.filter((i) => i.perlu_perhatian && i.nilai != null)).map((i) => i.kode);
  const indikator_belum_dinilai = indikator.filter((i) => i.belum_dinilai).map((i) => i.kode);
  const jumlahDinilai = indikator.length - indikator_belum_dinilai.length;

  const nilai_akhir_persen = persenTampil(nilaiAkhir, desimal);
  let alasan_tahan = null;
  if (a.tahan_pdf.tanpa_nilai_akhir && nilaiAkhir == null) alasan_tahan = "tanpa_nilai_akhir";
  else if (indikator.length && jumlahDinilai / indikator.length < a.tahan_pdf.proporsi_dinilai_kurang_dari - TOLERANSI_SERI) {
    alasan_tahan = "proporsi_dinilai";
  }

  const kategoriDari = new Map(indikator.map((i) => [i.kode, i.kategori]));
  return {
    nilai_akhir: nilaiAkhir,
    nilai_akhir_persen,
    nilai_tercapai: nilai_akhir_persen == null ? null : nilai_akhir_persen >= a.ambang_warna_bar_dashboard,
    karakter: karakter.map(({ rata_indikator: _r, ...k }) => k),
    indikator: indikator.map(({ indeks: _i, ...i }) => i),
    urutan_karakter,
    top_karakter,
    karakter_tercapai: karakter.filter((k) => k.tercapai).length,
    total_karakter: karakter.length,
    indikator_tercapai: indikator.filter((i) => i.tercapai).length,
    total_indikator: indikator.length,
    perlu_perhatian,
    jumlah_perlu_perhatian: perlu_perhatian.length,
    perlu_perhatian_pdf: perlu_perhatian.slice(0, a.maks_perlu_perhatian_pdf),
    berita_baik,
    indikator_belum_dinilai,
    penilaian_belum_lengkap: indikator_belum_dinilai.length > 0,
    pdf_ditahan: alasan_tahan != null,
    alasan_tahan,
    badge_perlu_perhatian: nilai_akhir_persen != null && nilai_akhir_persen < a.badge.perlu_perhatian_di_bawah_persen,
    tindak_lanjut: t.tindak_lanjut.aktif
      ? kodeTindakLanjut(t.tindak_lanjut.untuk, perlu_perhatian, indikator).map((kode) => ({ indikator: kode, kategori: kategoriDari.get(kode) }))
      : [],
    _cek: { karakter, rataKarakter },
  };
}

/**
 * Frasa alasan tahan PDF untuk dibaca admin. Kode mentahnya tetap di lokasi.alasan_tahan isu.
 * @param {{ alasan_tahan: string|null, indikator?: object[], indikator_belum_dinilai?: string[] }} siswa
 * @param {{ proporsi_dinilai_kurang_dari?: number }} [tahanPdf]
 */
export function frasaAlasanTahan(siswa, tahanPdf) {
  if (siswa.alasan_tahan === "tanpa_nilai_akhir") return "belum ada nilai akhir";
  if (siswa.alasan_tahan === "manual") return "ditahan admin";
  if (siswa.alasan_tahan !== "proporsi_dinilai") return "alasan tidak dikenal";
  const total = siswa.indikator?.length ?? 0;
  const dinilai = total - (siswa.indikator_belum_dinilai?.length ?? 0);
  const ambang = tahanPdf?.proporsi_dinilai_kurang_dari;
  const batas = ambang === 0.5 ? "separuh" : ambang == null ? null : `${Math.round(ambang * 100)}%`;
  const rincian = total ? `baru ${dinilai} dari ${total} indikator yang dinilai` : "indikator yang dinilai terlalu sedikit";
  return batas ? `${rincian}, kurang dari ${batas}` : rincian;
}

/**
 * Bangun dataset satu periode dari sumber (arsitektur.md 9.1).
 * @param {object} sumber { jalur, dokumen: SumberDokumen[], kelengkapan }
 * @param {object} template
 * @param {{ sekolah_nama?: string }} [opsi]
 * @returns {{ periode: object, kelas: object[], siswa: object[], validasi: {galat: object[], peringatan: object[]} }}
 */
export function bangunDataset(sumber, template, opsi = {}) {
  const t = normalisasiTemplate(template);
  const a = t.aturan;
  const val = validasiPenarikan(sumber, template);
  const galat = [...val.galat];
  const peringatan = [...val.peringatan];
  const formatNilai = t.sumber.format_nilai;
  const formatKolomTurunan = formatNilai === "kode_tingkat" ? "otomatis" : formatNilai;
  const langkahKunci = t.sumber.nama_siswa.kunci ?? undefined;
  const caraJenjang = t.sumber.jenjang?.cara;
  const indikatorTemplate = daftarIndikator(t);
  const toleransiCek = a.cek_silang.toleransi ?? 0.0001;

  const siswaMentah = [];
  const kunciSumberTerpakai = new Map();

  (sumber?.dokumen ?? []).forEach((dok, iDok) => {
    const petunjuk = dok.petunjuk_jenjang ?? "";
    const infoDok = val.dokumen[iDok];
    const kol = t.sumber.kolom;
    const kNama = kunciSel(kol.nama, dok.kunci_kolom);
    const kKelas = kunciSel(kol.kelas, dok.kunci_kolom);
    const kJenjang = caraJenjang === "kolom" ? kunciSel(kol.jenjang, dok.kunci_kolom) : null;
    const namaDiDokumen = new Map();

    (dok.baris ?? []).forEach((baris, iBaris) => {
      const nomor = dok.nomor_baris?.[iBaris] ?? iBaris + 2;
      // Jalur CSV: baris terpotong atau bergeser (mis. koma desimal tanpa kutip) membuat sel
      // terbaca di kolom yang salah. Baris dilewati dan diberi galat, tidak ditebak.
      const jumlahSel = dok.jumlah_sel?.[iBaris];
      if (jumlahSel != null && dok.jumlah_judul != null && jumlahSel !== dok.jumlah_judul) {
        galat.push(buatIsu("jumlah_sel_tidak_cocok",
          `Baris ${nomor} di "${petunjuk}" berisi ${jumlahSel} sel, sedangkan judulnya ${dok.jumlah_judul} kolom. Baris terpotong atau bergeser (mis. koma desimal tanpa tanda kutip).`,
          { dokumen: petunjuk, baris: nomor }));
        return;
      }
      const namaMentah = keTeks(baris?.[kNama]);
      if (namaMentah.trim() === "") return; // kasus 17: baris tanpa nama dilewati
      const nama_sumber = spasiTunggal(namaMentah);
      const kunci_nama = kunciNama(namaMentah, langkahKunci);
      const kelasMentah = keTeks(baris?.[kKelas]);
      const kelas_kunci = kunciKelas(kelasMentah, t.sumber.kelas);
      const lokasiDasar = { dokumen: petunjuk, baris: nomor, kunci_nama, kelas: kelas_kunci };

      if (!kelas_kunci) {
        galat.push(buatIsu("kelas_kosong", `Baris ${nomor} di "${petunjuk}" tanpa kelas.`, lokasiDasar));
        return;
      }

      let jenjang = null;
      if (caraJenjang === "dokumen") jenjang = infoDok?.jenjang ?? null;
      else if (caraJenjang === "pola_kelas") jenjang = jenjangDariKunci(kelas_kunci, t.sumber.jenjang.pola ?? []);
      else if (caraJenjang === "kolom") jenjang = spasiTunggal(keTeks(baris?.[kJenjang])).toUpperCase() || null;
      else if (caraJenjang === "peta_kelas") jenjang = t.sumber.jenjang.peta?.[kelas_kunci] ?? null;
      if (!jenjang && caraJenjang !== "dokumen") {
        galat.push(buatIsu("jenjang_tak_terbaca", `Jenjang tidak terbaca untuk kelas ${kelas_kunci}.`, lokasiDasar));
      }
      if (jenjang && t.sumber.kelas.token_pertama_wajib_jenjang && kelas_kunci.split("|")[0] !== jenjang) {
        galat.push(buatIsu("jenjang_kelas_tidak_cocok", `Kelas ${kelas_kunci} tidak sesuai jenjang ${jenjang} di "${petunjuk}".`, lokasiDasar));
      }

      const kunci_sumber = `${kelas_kunci}|${kunci_nama}`;
      const lokasi = { ...lokasiDasar, kunci_sumber };
      namaDiDokumen.set(kunci_nama, (namaDiDokumen.get(kunci_nama) ?? 0) + 1);
      if (namaDiDokumen.get(kunci_nama) === 2) {
        galat.push(buatIsu("nama_ganda", `Nama ${nama_sumber} muncul lebih dari sekali di "${petunjuk}".`, lokasi));
      }
      if (kunciSumberTerpakai.has(kunci_sumber)) {
        galat.push(buatIsu("kunci_sumber_ganda", `Siswa ${nama_sumber} di kelas ${kelas_kunci} muncul lebih dari sekali.`, lokasi));
        return;
      }
      kunciSumberTerpakai.set(kunci_sumber, true);

      const bacaSel = (spek, format, wajibTingkat) => {
        const kunci = kunciSel(spek, dok.kunci_kolom);
        const judul = judulKolom(dok, spek);
        const hasil = bacaNilai(baris?.[kunci], format, t.skala);
        if (hasil.galat) {
          galat.push(buatIsu(hasil.galat, `Nilai "${keTeks(baris?.[kunci])}" di kolom ${judul} baris ${nomor} "${petunjuk}" tidak sah.`, { ...lokasi, kolom: judul }));
          return { nilai: null, tingkat: null, rusak: true };
        }
        if (hasil.nilai == null) {
          if (t.skala.sel_kosong === "galat" && wajibTingkat) {
            galat.push(buatIsu("sel_kosong", `Sel kosong di kolom ${judul} baris ${nomor} "${petunjuk}".`, { ...lokasi, kolom: judul }));
          }
          return { nilai: null, tingkat: null, kosong: true };
        }
        if (!wajibTingkat) return { nilai: hasil.nilai };
        const kat = nilaiKategori(hasil.nilai, t.skala);
        if (kat.galat) {
          galat.push(buatIsu(kat.galat, `Nilai ${hasil.nilai} di kolom ${judul} baris ${nomor} "${petunjuk}" tidak cocok dengan tingkat skala.`, { ...lokasi, kolom: judul }));
          return { nilai: null, tingkat: null, rusak: true };
        }
        return { nilai: hasil.nilai, tingkat: kat.tingkat };
      };

      const indikator = {};
      for (const ind of indikatorTemplate) {
        const spek = kol.indikator[ind.kode];
        if (spek) indikator[ind.kode] = bacaSel(spek, formatNilai, true);
      }
      const karakterKolom = {};
      const karakterKosong = new Set();
      if (a.nilai_karakter.cara === "kolom") {
        for (const kar of t.instrumen.karakter) {
          const spek = kol.karakter[kar.kode];
          if (!spek) continue;
          const sel = bacaSel(spek, formatKolomTurunan, false);
          karakterKolom[kar.kode] = sel.nilai ?? null;
          if (sel.kosong) karakterKosong.add(kar.kode);
        }
      }
      let nilaiAkhirKolom = null;
      let nilaiAkhirKosong = false;
      if (a.nilai_akhir.cara === "kolom" && kol.nilai_akhir) {
        const sel = bacaSel(kol.nilai_akhir, formatKolomTurunan, false);
        nilaiAkhirKolom = sel.nilai ?? null;
        nilaiAkhirKosong = !!sel.kosong;
      }

      const hasil = hitungSiswa(t, { indikator, karakterKolom, nilaiAkhirKolom });

      // Kolom turunan kosong padahal ada indikator yang dinilai: rumus sekolah rusak atau sel
      // terhapus. Tanpa galat ini nilai terbaca 0 (mode nol) atau siswa dianggap belum dinilai
      // (mode abaikan), dan rapor yang salah bisa terbit. Berlaku walau cek silang dimatikan.
      for (const k of hasil._cek.karakter) {
        if (karakterKosong.has(k.kode) && k.jumlah_dinilai > 0) {
          const judul = judulKolom(dok, kol.karakter[k.kode]);
          galat.push(buatIsu("kolom_turunan_kosong", `Kolom ${judul} baris ${nomor} "${petunjuk}" kosong, padahal ${k.jumlah_dinilai} indikatornya sudah dinilai.`, { ...lokasi, kolom: judul }));
        }
      }
      if (nilaiAkhirKosong && hasil._cek.karakter.some((k) => k.jumlah_dinilai > 0)) {
        const judul = judulKolom(dok, kol.nilai_akhir);
        galat.push(buatIsu("kolom_turunan_kosong", `Kolom ${judul} baris ${nomor} "${petunjuk}" kosong, padahal ada indikator yang sudah dinilai.`, { ...lokasi, kolom: judul }));
      }

      // Cek silang: kolom sumber dibanding rata-rata turunannya.
      if (a.cek_silang.aktif) {
        if (a.nilai_karakter.cara === "kolom") {
          for (const k of hasil._cek.karakter) {
            const kolomNilai = karakterKolom[k.kode];
            if (kolomNilai != null && k.rata_indikator != null && Math.abs(kolomNilai - k.rata_indikator) > toleransiCek + TOLERANSI_SERI) {
              const judul = judulKolom(dok, kol.karakter[k.kode]);
              galat.push(buatIsu("cek_silang_gagal", `Kolom ${judul} (${kolomNilai}) beda dari rata-rata indikatornya (${k.rata_indikator}).`, { ...lokasi, kolom: judul }));
            }
          }
        }
        if (a.nilai_akhir.cara === "kolom" && nilaiAkhirKolom != null && hasil._cek.rataKarakter != null &&
          Math.abs(nilaiAkhirKolom - hasil._cek.rataKarakter) > toleransiCek + TOLERANSI_SERI) {
          const judul = judulKolom(dok, kol.nilai_akhir);
          galat.push(buatIsu("cek_silang_gagal", `Kolom ${judul} (${nilaiAkhirKolom}) beda dari rata-rata karakter (${hasil._cek.rataKarakter}).`, { ...lokasi, kolom: judul }));
        }
      }
      delete hasil._cek;

      siswaMentah.push({
        kunci_sumber,
        murid_id: null,
        jenjang,
        kelas_kunci,
        nama_sumber,
        nama: namaTampil(namaMentah, t.sumber.nama_siswa.tampil),
        no: null,
        ...hasil,
        _kunci_nama: kunci_nama,
        _dokumen: petunjuk,
      });
    });
  });

  // Kelengkapan kelas (C5).
  const kelengkapan = sumber?.kelengkapan ?? { periode: {}, kelas: [] };
  const petaKelengkapan = new Map();
  for (const k of kelengkapan.kelas ?? []) {
    const kunci = kunciKelas(k.kunci ?? k.label, t.sumber.kelas);
    if (!petaKelengkapan.has(kunci)) petaKelengkapan.set(kunci, k);
  }

  // Kelompokkan siswa per kelas.
  const perKelas = new Map();
  for (const s of siswaMentah) {
    if (!perKelas.has(s.kelas_kunci)) perKelas.set(s.kelas_kunci, []);
    perKelas.get(s.kelas_kunci).push(s);
  }
  for (const kunci of perKelas.keys()) {
    if (!petaKelengkapan.has(kunci)) {
      galat.push(buatIsu("kelas_tanpa_kelengkapan", `Kelas ${kunci} tidak ada di kelengkapan periode.`, { kelas: kunci }));
    }
  }
  for (const [kunci, k] of petaKelengkapan) {
    if (!perKelas.has(kunci)) {
      peringatan.push(buatIsu("kelas_tanpa_siswa", `Kelas ${k.label ?? kunci} ada di kelengkapan tetapi tanpa siswa; kelas tidak dibuat.`, { kelas: kunci, label_kelas: k.label }));
    }
  }

  const desimalRata = a.pembulatan.desimal_rata_kelas ?? 2;
  const kelasDaftar = [];
  for (const [kunci, anggota] of perKelas) {
    const kel = petaKelengkapan.get(kunci);
    anggota.sort((x, y) => bandingCodePoint(x.nama, y.nama));
    anggota.forEach((s, i) => { s.no = i + 1; });
    const bernilai = anggota.filter((s) => s.nilai_akhir != null);
    // "tidak_ada": template ini tidak memberi badge Terbaik (mis. rubrik ABK, yang kelompoknya kecil
    // dan tidak dibandingkan dengan rubrik reguler di kelas yang sama).
    const persenTertinggi = bernilai.length ? Math.max(...bernilai.map((s) => s.nilai_akhir_persen)) : null;
    const adaTerbaik = a.badge.terbaik !== "tidak_ada";
    for (const s of anggota) {
      s.badge_terbaik = adaTerbaik && s.nilai_akhir_persen != null && s.nilai_akhir_persen === persenTertinggi;
      // Perlu Perhatian didahulukan (keputusan pemilik produk 2026-12-18, berlaku umum): siswa
      // tertinggi di kelas yang nilai akhirnya di bawah ambang tidak mendapat lencana Terbaik.
      // badge_terbaik tetap mencatat tertinggi di kelas apa adanya; yang tampil dan dihitung `badge`.
      s.badge = [
        ...(s.badge_terbaik && !s.badge_perlu_perhatian ? ["terbaik"] : []),
        ...(s.badge_perlu_perhatian ? ["perlu_perhatian"] : []),
        ...(s.penilaian_belum_lengkap ? ["belum_lengkap"] : []),
      ];
    }
    const rataRata = rata(bernilai.map((s) => s.nilai_akhir));
    kelasDaftar.push({
      jenjang: anggota[0].jenjang,
      kelas_kunci: kunci,
      kelas_label: kel?.label ?? kunci,
      urutan: null,
      wali_kelas: kel?.wali_kelas ?? "",
      total_siswa: anggota.length,
      jumlah_bernilai: bernilai.length,
      rata_rata: rataRata,
      rata_rata_persen: rataRata == null ? null : bulatGeser(rataRata, 2, desimalRata),
      persen_tertinggi: persenTertinggi,
      jumlah_terbaik: anggota.filter((s) => s.badge.includes("terbaik")).length,
      jumlah_perlu_perhatian: anggota.filter((s) => s.badge_perlu_perhatian).length,
      jumlah_belum_lengkap: anggota.filter((s) => s.penilaian_belum_lengkap).length,
      jumlah_pdf_ditahan: anggota.filter((s) => s.pdf_ditahan).length,
      jumlah_pdf: anggota.filter((s) => !s.pdf_ditahan).length,
      jumlah_tindak_lanjut: anggota.reduce((n, s) => n + s.tindak_lanjut.length, 0),
      jumlah_siswa_tindak_lanjut: anggota.filter((s) => s.tindak_lanjut.length > 0).length,
      _anggota: anggota,
    });
  }

  const urutanJenjang = t.sumber.jenjang?.urutan ?? "alami";
  const bandingJ = pembandingJenjang(urutanJenjang);
  kelasDaftar.sort((x, y) => bandingJ(x.jenjang ?? "", y.jenjang ?? "") || bandingAlami(x.kelas_label, y.kelas_label) || bandingCodePoint(x.kelas_kunci, y.kelas_kunci));
  kelasDaftar.forEach((k, i) => { k.urutan = i + 1; });

  const siswa = [];
  for (const k of kelasDaftar) {
    for (const s of k._anggota) {
      if (s.nilai_akhir == null) {
        peringatan.push(buatIsu("siswa_tanpa_nilai", `${s.nama} belum dinilai sama sekali; tidak ikut rata-rata kelas.`, { kunci_sumber: s.kunci_sumber, kelas: s.kelas_kunci, kunci_nama: s._kunci_nama }));
      }
      if (s.pdf_ditahan) {
        peringatan.push(buatIsu("tahan_pdf_otomatis", `PDF ${s.nama} ditahan otomatis: ${frasaAlasanTahan(s, a.tahan_pdf)}.`, { kunci_sumber: s.kunci_sumber, kelas: s.kelas_kunci, kunci_nama: s._kunci_nama, alasan_tahan: s.alasan_tahan }));
      }
      const { _kunci_nama: _k, _dokumen: _d, ...bersih } = s;
      siswa.push(urutKunciSiswa(bersih));
    }
    delete k._anggota;
  }

  // Ringkasan periode.
  const tingkatUrut = (t.skala.tingkat ?? []).map((x) => x.kode);
  const perKategori = {};
  const kunciTerpakai = new Set();
  for (const s of siswa) {
    for (const tl of s.tindak_lanjut) {
      perKategori[tl.kategori] = (perKategori[tl.kategori] ?? 0) + 1;
      kunciTerpakai.add(`${tl.indikator}|${tl.kategori}`);
    }
  }
  const tindak_lanjut_per_kategori = {};
  for (const kode of tingkatUrut) if (perKategori[kode]) tindak_lanjut_per_kategori[kode] = perKategori[kode];

  const indeksInd = new Map(indikatorTemplate.map((x, i) => [x.kode, i]));
  const indeksTingkat = new Map(tingkatUrut.map((x, i) => [x, i]));
  const kunci_tindak_lanjut_terpakai = [...kunciTerpakai].sort((x, y) => {
    const [ix, kx] = x.split("|");
    const [iy, ky] = y.split("|");
    return (indeksInd.get(ix) - indeksInd.get(iy)) || (indeksTingkat.get(kx) - indeksTingkat.get(ky));
  });

  const per_jenjang = {};
  for (const k of kelasDaftar) {
    const j = k.jenjang ?? "";
    per_jenjang[j] = per_jenjang[j] ?? { siswa: 0, kelas: 0, siswa_tindak_lanjut: 0 };
    per_jenjang[j].siswa += k.total_siswa;
    per_jenjang[j].kelas += 1;
    per_jenjang[j].siswa_tindak_lanjut += k.jumlah_siswa_tindak_lanjut;
  }

  const p = kelengkapan.periode ?? {};
  const periode = {
    label: p.label ?? "",
    sekolah_nama: opsi.sekolah_nama ?? "",
    tempat: p.tempat ?? "",
    tanggal: p.tanggal ?? "",
    kepala_sekolah: p.kepala_sekolah ?? "",
    template: JSON.parse(JSON.stringify(template)),
    sumber: {
      jalur: sumber?.jalur ?? null,
      dokumen: (sumber?.dokumen ?? []).map((d, i) => ({
        petunjuk_jenjang: d.petunjuk_jenjang ?? "",
        jenjang: val.dokumen[i]?.jenjang ?? null,
        kunci_kolom: d.kunci_kolom,
        jumlah_baris: (d.baris ?? []).length,
        ditarik_pada: d.ditarik_pada ?? null,
      })),
    },
    sidik_formula_hasil: val.sidik,
    jumlah_siswa: siswa.length,
    jumlah_kelas: kelasDaftar.length,
    jumlah_terbaik: siswa.filter((s) => s.badge.includes("terbaik")).length,
    jumlah_perlu_perhatian: siswa.filter((s) => s.badge_perlu_perhatian).length,
    jumlah_belum_lengkap: siswa.filter((s) => s.penilaian_belum_lengkap).length,
    jumlah_pdf_ditahan: siswa.filter((s) => s.pdf_ditahan).length,
    jumlah_pdf: siswa.filter((s) => !s.pdf_ditahan).length,
    jumlah_tindak_lanjut: siswa.reduce((n, s) => n + s.tindak_lanjut.length, 0),
    jumlah_siswa_tindak_lanjut: siswa.filter((s) => s.tindak_lanjut.length > 0).length,
    tindak_lanjut_per_kategori,
    per_jenjang,
    kunci_tindak_lanjut_terpakai,
    validasi: { galat, peringatan },
  };

  return { periode, kelas: kelasDaftar, siswa, validasi: { galat, peringatan } };
}

const URUTAN_KUNCI_SISWA = [
  "kunci_sumber", "murid_id", "jenjang", "kelas_kunci", "nama_sumber", "nama", "no",
  "nilai_akhir", "nilai_akhir_persen", "nilai_tercapai", "karakter", "indikator",
  "urutan_karakter", "top_karakter", "karakter_tercapai", "total_karakter",
  "indikator_tercapai", "total_indikator", "perlu_perhatian", "jumlah_perlu_perhatian",
  "perlu_perhatian_pdf", "berita_baik", "indikator_belum_dinilai", "penilaian_belum_lengkap",
  "pdf_ditahan", "alasan_tahan", "badge_terbaik", "badge_perlu_perhatian", "badge", "tindak_lanjut",
];

/** Susun kunci siswa menurut tabel kontrak 1.1 supaya keluaran JSON mudah dibaca dan stabil. */
function urutKunciSiswa(s) {
  const hasil = {};
  for (const k of URUTAN_KUNCI_SISWA) if (k in s) hasil[k] = s[k];
  for (const k of Object.keys(s)) if (!(k in hasil)) hasil[k] = s[k];
  return hasil;
}

/**
 * Tahan atau lepas PDF satu siswa secara manual (A1, aturan.tahan_pdf.manual).
 * Mengembalikan salinan siswa; tidak mengubah ringkasan kelas (dashboard menghitung ulang, C15).
 */
export function aturTahanManual(siswa, tahan) {
  return { ...siswa, pdf_ditahan: !!tahan, alasan_tahan: tahan ? "manual" : null };
}
