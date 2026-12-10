import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import RaporYayasanAssaadah from "./RaporYayasanAssaadah";
import { periksaLaporan } from "./raporAturan";
import s from "./rapor.module.css";

/**
 * Shell akun Yayasan yang yayasannya bertampilan 'rapor-yayasan' (tabel yayasan, migration
 * 20261210120000). Membaca dataset rapor dari tabel rapor_yayasan (RLS: hanya akun Yayasan yang
 * cakupannya yayasan itu, dan Admin Fammi), lalu menampilkannya apa adanya. Tidak menghitung apa pun:
 * angkanya hasil skrip web/scripts/assaadah/hitung-rapor.mjs.
 */
export default function RaporYayasanApp({ session, onLogout }) {
  const yayasanId = session.yayasan_id;
  const [daftar, setDaftar] = useState(null);
  const [galat, setGalat] = useState("");
  const [periodeId, setPeriodeId] = useState(null);

  useEffect(() => {
    let hidup = true;
    supabase
      .from("rapor_yayasan")
      .select("periode_id, label, data")
      .eq("yayasan_id", yayasanId)
      .order("periode_id", { ascending: false })
      .then(({ data, error }) => {
        if (!hidup) return;
        if (error) setGalat(error.message);
        else setDaftar(data ?? []);
      });
    return () => {
      hidup = false;
    };
  }, [yayasanId]);

  const laporan = useMemo(() => {
    if (!daftar?.length) return null;
    const baris = daftar.find((r) => r.periode_id === periodeId) ?? daftar[0];
    const periodeTersedia = daftar.map((r) => ({ id: r.periode_id, label: r.label }));
    return { ...baris.data, periode: { id: baris.periode_id, label: baris.label }, periodeTersedia };
  }, [daftar, periodeId]);

  const rusak = useMemo(() => (laporan ? periksaLaporan(laporan) : []), [laporan]);

  if (galat || rusak.length) {
    return <Keadaan judul="Laporan belum bisa dibuka" isi={galat ? "Data laporan gagal dimuat. Coba muat ulang halaman." : "Data laporan periode ini tidak lengkap. Hubungi tim Fammi."} onLogout={onLogout} />;
  }
  if (!daftar) return <Keadaan judul="Memuat laporan" isi="Sebentar, laporan yayasan sedang disiapkan." />;
  if (!laporan) return <Keadaan judul="Laporan belum tersedia" isi="Tim Fammi sedang mengolah rekap terbaru dari sekolah." onLogout={onLogout} />;

  return <RaporYayasanAssaadah key={laporan.periode.id} data={laporan} onGantiPeriode={setPeriodeId} onKeluar={onLogout} />;
}

function Keadaan({ judul, isi, onLogout }) {
  return (
    <div className={`${s.scope} ${s.halaman}`}>
      <div className={s.bingkai}>
        <main className={s.kartuUtama} style={{ textAlign: "center", padding: "48px 24px" }}>
          <h1 className={s.judul} style={{ marginBottom: 8 }}>
            {judul}
          </h1>
          <p style={{ margin: 0, color: "var(--as-tinta-2)" }}>{isi}</p>
          {onLogout && (
            <button type="button" className={s.laciKeluar} style={{ width: "auto", marginTop: 24 }} onClick={onLogout}>
              Keluar
            </button>
          )}
        </main>
      </div>
    </div>
  );
}
