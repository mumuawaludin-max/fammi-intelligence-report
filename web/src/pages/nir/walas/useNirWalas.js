// Data dashboard wali kelas lewat tabel nir_* dan RLS (arsitektur 9.4). Kelas yang tampil adalah
// kelas yang dikembalikan RLS untuk akun ini (walas_profile_id), bukan dari session.cakupan (A3).
// Semua query menyebut daftar kolom (K17). Tidak menghitung nilai: ringkasan dan badge dibaca dari
// kolom ringkasan dan data.

import { useCallback, useEffect, useMemo, useState } from "react";
import { hitungPdf, petaTindakLanjut } from "./walasAlat.js";

const KOLOM_PERIODE = "id, kode, label, tanggal_acuan, template_kode, template_tampil, identitas, tempat, tanggal, kepala_sekolah";
const KOLOM_KELAS = "id, periode_id, kelas_kunci, jenjang, label, urutan, wali_kelas_nama, ringkasan";
const KOLOM_SISWA = "murid_id, kelas_id, no, data, pdf_ditahan, alasan_tahan, nir_murid(token, aktif)";
const KOLOM_TL = "template_kode, school_id, indikator, kategori, tahap";

function bentukPeriode(p) {
  return {
    id: p.id, kode: p.kode, label: p.label, tanggal_acuan: p.tanggal_acuan, template_kode: p.template_kode,
    template: p.template_tampil ?? {}, identitas: p.identitas ?? {},
    tempat: p.tempat, tanggal: p.tanggal, kepala_sekolah: p.kepala_sekolah,
  };
}

function bentukSiswa(b) {
  const m = Array.isArray(b.nir_murid) ? b.nir_murid[0] : b.nir_murid;
  return {
    murid_id: b.murid_id, no: b.no, nama: b.data?.nama ?? "",
    token: m?.token ?? null, aktif: m ? m.aktif : null,
    pdf_ditahan: !!b.pdf_ditahan, alasan_tahan: b.alasan_tahan ?? null, data: b.data ?? {},
  };
}

/**
 * @param {object} klien klien Supabase (atau tiruan)
 * @param {{ user_id: string, school_id?: string }} session
 * @param {{ periodeId?: string|null, kelasId?: string|null }} pilihan
 */
export function useNirWalas(klien, session, { periodeId = null, kelasId = null } = {}) {
  const userId = session?.user_id ?? null;
  const schoolId = session?.school_id ?? null;
  const [dasar, setDasar] = useState({ status: "memuat", periode: [], templateWaMilik: null, galat: null });
  const [kelasState, setKelasState] = useState({ periodeId: null, kelas: [], status: "memuat" });
  const [siswaState, setSiswaState] = useState({ kelasId: null, siswa: [], tindakLanjut: {}, status: "memuat" });
  const [putaran, setPutaran] = useState(0);
  // Tanda tangan digital milik akun (migration 20261217110000). Dimuat terpisah supaya dashboard
  // tetap jalan bila tabelnya belum ada: status "tidak_tersedia" mematikan tombol unggah saja.
  const [ttd, setTtd] = useState({ status: "memuat", gambar: null });

  // Periode dan template pesan milik akun.
  useEffect(() => {
    let batal = false;
    (async () => {
      const [p, w] = await Promise.all([
        klien.from("nir_periode").select(KOLOM_PERIODE).order("tanggal_acuan", { ascending: false }),
        klien.from("nir_template_wa").select("isi, diperbarui_pada").maybeSingle(),
      ]);
      if (batal) return;
      if (p.error) {
        setDasar({ status: "galat", periode: [], templateWaMilik: null, galat: p.error });
        return;
      }
      const periode = (p.data ?? []).map(bentukPeriode);
      setDasar({ status: periode.length ? "siap" : "kosong", periode, templateWaMilik: w.error ? null : w.data?.isi ?? null, galat: null });
    })().catch((e) => !batal && setDasar({ status: "galat", periode: [], templateWaMilik: null, galat: e }));
    return () => {
      batal = true;
    };
  }, [klien, putaran]);

  useEffect(() => {
    if (!userId) return undefined;
    let batal = false;
    klien.from("nir_ttd_walas").select("gambar, diperbarui_pada").eq("profile_id", userId).maybeSingle()
      .then((r) => {
        if (batal) return;
        if (r.error) setTtd({ status: "tidak_tersedia", gambar: null });
        else setTtd({ status: "siap", gambar: r.data?.gambar ?? null });
      }, () => !batal && setTtd({ status: "tidak_tersedia", gambar: null }));
    return () => {
      batal = true;
    };
  }, [klien, userId]);

  // Tanda tangan kepala sekolah untuk PDF periode terpilih (nir_ttd_kepsek, migration
  // 20261217120000). Galat atau fungsi belum ada berarti kolom kepala sekolah tanpa gambar.
  const [ttdKepsek, setTtdKepsek] = useState({ periodeId: null, gambar: null });

  const periodeAktif = useMemo(
    () => dasar.periode.find((p) => p.id === periodeId) ?? dasar.periode[0] ?? null,
    [dasar.periode, periodeId],
  );

  // Kelas pada periode terpilih.
  useEffect(() => {
    if (!periodeAktif) return undefined;
    let batal = false;
    klien.from("nir_kelas").select(KOLOM_KELAS).eq("periode_id", periodeAktif.id).order("urutan")
      .then((r) => {
        if (batal) return;
        if (r.error) setKelasState({ periodeId: periodeAktif.id, kelas: [], status: "galat" });
        else setKelasState({ periodeId: periodeAktif.id, kelas: r.data ?? [], status: (r.data ?? []).length ? "siap" : "kosong" });
      }, () => !batal && setKelasState({ periodeId: periodeAktif.id, kelas: [], status: "galat" }));
    return () => {
      batal = true;
    };
  }, [klien, periodeAktif, putaran]);

  useEffect(() => {
    if (!periodeAktif) return undefined;
    let batal = false;
    Promise.resolve(klien.rpc("nir_ttd_kepsek", { p_periode: periodeAktif.id }))
      .then((r) => !batal && setTtdKepsek({ periodeId: periodeAktif.id, gambar: r?.error ? null : (typeof r?.data === "string" ? r.data : null) }),
        () => !batal && setTtdKepsek({ periodeId: periodeAktif.id, gambar: null }));
    return () => {
      batal = true;
    };
  }, [klien, periodeAktif]);

  const kelasAktif = useMemo(() => {
    if (kelasState.periodeId !== periodeAktif?.id) return null;
    return kelasState.kelas.find((k) => k.id === kelasId) ?? kelasState.kelas[0] ?? null;
  }, [kelasState, periodeAktif, kelasId]);

  // Siswa kelas terpilih dan master tindak lanjut yang disetujui.
  const muatSiswa = useCallback(async () => {
    if (!kelasAktif || !periodeAktif) return null;
    const [s, t] = await Promise.all([
      klien.from("nir_siswa_periode").select(KOLOM_SISWA).eq("kelas_id", kelasAktif.id).order("no"),
      klien.from("nir_tindak_lanjut").select(KOLOM_TL).eq("status", "disetujui").eq("template_kode", periodeAktif.template_kode),
    ]);
    if (s.error) return { kelasId: kelasAktif.id, siswa: [], tindakLanjut: {}, status: "galat" };
    return {
      kelasId: kelasAktif.id,
      siswa: (s.data ?? []).map(bentukSiswa),
      tindakLanjut: t.error ? {} : petaTindakLanjut(t.data, schoolId),
      status: "siap",
    };
  }, [klien, kelasAktif, periodeAktif, schoolId]);

  useEffect(() => {
    if (!kelasAktif) return undefined;
    let batal = false;
    muatSiswa().then(
      (h) => !batal && h && setSiswaState(h),
      () => !batal && setSiswaState({ kelasId: kelasAktif.id, siswa: [], tindakLanjut: {}, status: "galat" }),
    );
    return () => {
      batal = true;
    };
  }, [kelasAktif, muatSiswa, putaran]);

  const simpanTemplateWa = useCallback(async (isi) => {
    const r = await klien.from("nir_template_wa").upsert({ profile_id: userId, isi }).select("isi, diperbarui_pada");
    if (!r.error) setDasar((d) => ({ ...d, templateWaMilik: isi }));
    return r;
  }, [klien, userId]);

  /** Simpan tanda tangan (data URL PNG hasil siapkanTtd). Mengembalikan { error }. */
  const simpanTtd = useCallback(async (gambar) => {
    const r = await klien.from("nir_ttd_walas").upsert({ profile_id: userId, gambar }).select("gambar");
    if (!r.error) setTtd({ status: "siap", gambar });
    return r;
  }, [klien, userId]);

  const hapusTtd = useCallback(async () => {
    const r = await klien.from("nir_ttd_walas").delete().eq("profile_id", userId);
    if (!r.error) setTtd({ status: "siap", gambar: null });
    return r;
  }, [klien, userId]);

  /** Ganti nama wali kelas akun ini di semua kelas terbitnya (nir_walas_ubah_nama). */
  const ubahNama = useCallback(async (nama) => {
    const r = await klien.rpc("nir_walas_ubah_nama", { p_nama: nama });
    if (!r.error) setPutaran((n) => n + 1);
    return r;
  }, [klien]);

  /** Ganti token satu murid; baris siswa di layar diperbarui dengan token baru dari server. */
  const gantiToken = useCallback(async (muridId) => {
    const r = await klien.rpc("nir_ganti_token", { p_murid: muridId });
    const baru = r.data?.token;
    if (!r.error && baru) {
      setSiswaState((st) => ({ ...st, siswa: st.siswa.map((x) => (x.murid_id === muridId ? { ...x, token: baru } : x)) }));
    }
    return r;
  }, [klien]);

  const muatUlang = useCallback(() => setPutaran((n) => n + 1), []);

  const siswaSiap = siswaState.kelasId === kelasAktif?.id ? siswaState : { siswa: [], tindakLanjut: {}, status: "memuat" };
  const { jumlahPdf, jumlahPdfDitahan } = hitungPdf(siswaSiap.siswa);
  let status = dasar.status;
  if (status === "siap") {
    if (kelasState.periodeId !== periodeAktif?.id || kelasState.status === "memuat") status = "memuat";
    else if (kelasState.status !== "siap") status = kelasState.status;
    else if (siswaSiap.status !== "siap") status = siswaSiap.status === "memuat" ? "memuat_siswa" : siswaSiap.status;
  }

  return {
    status,
    galat: dasar.galat,
    periode: dasar.periode,
    periodeAktif: periodeAktif?.id ?? null,
    periodeObj: periodeAktif,
    kelas: kelasState.periodeId === periodeAktif?.id ? kelasState.kelas : [],
    kelasAktif: kelasAktif?.id ?? null,
    kelasObj: kelasAktif,
    siswa: siswaSiap.siswa,
    jumlahPdf,
    jumlahPdfDitahan,
    tindakLanjut: siswaSiap.tindakLanjut,
    templateWa: dasar.templateWaMilik ?? periodeAktif?.template?.pesan_wa_bawaan ?? "",
    simpanTemplateWa,
    ttd,
    simpanTtd,
    hapusTtd,
    ttdKepsek: ttdKepsek.periodeId === periodeAktif?.id ? ttdKepsek.gambar : null,
    ubahNama,
    gantiToken,
    muatUlang,
  };
}
