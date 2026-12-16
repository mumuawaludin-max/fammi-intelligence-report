// Pemilih sekolah bersama untuk layar Sekolah, Periode, Tindak Lanjut, dan Akun.

import { useEffect, useMemo } from "react";
import { useNir } from "./konteks.js";
import { PilihBidang, Chip } from "./ui.jsx";
import c from "./nirCms.module.css";

/**
 * @param {{ sekolah: object[]|null, hanyaTerpasang?: boolean, label?: string, aksi?: any }} props
 *   hanyaTerpasang: hanya sekolah yang sudah punya nir_sekolah.
 */
export default function PemilihSekolah({ sekolah, hanyaTerpasang = false, label = "Sekolah", aksi = null }) {
  const { sekolahId, setSekolahId } = useNir();
  const daftar = useMemo(() => (sekolah ?? []).filter((s) => !hanyaTerpasang || s.nir), [sekolah, hanyaTerpasang]);
  useEffect(() => {
    if (daftar.length && !daftar.some((s) => s.id === sekolahId)) setSekolahId(daftar[0].id);
  }, [daftar, sekolahId, setSekolahId]);
  if (!sekolah) return <p className={c.redup}>Memuat sekolah...</p>;
  if (!daftar.length) return <p className={c.redup}>{hanyaTerpasang ? "Belum ada sekolah yang diatur untuk Rapor Karakter. Atur dulu di layar Sekolah." : "Belum ada sekolah."}</p>;
  const pilihan = daftar.map((s) => ({
    nilai: s.id,
    label: s.nama || s.id,
    keterangan: s.nir ? `${s.id} · kode akun ${s.nir.kode_akun}${s.modulAktif ? "" : " · modul mati"}` : `${s.id} · belum diatur`,
  }));
  const kini = daftar.find((s) => s.id === sekolahId);
  return (
    <div className={c.pemilihSekolah}>
      <PilihBidang label={label} nilai={sekolahId} pilihan={pilihan} onUbah={setSekolahId} />
      {kini && (
        <div className={c.baris} style={{ paddingBottom: 8 }}>
          {kini.nir ? <Chip nada="ungu">Template {kini.nir.template_kode} v{kini.nir.template_versi}</Chip> : <Chip nada="peringatan">Belum diatur</Chip>}
          <Chip nada={kini.modulAktif ? "aman" : "bahaya"}>{kini.modulAktif ? "Modul aktif" : "Modul nonaktif"}</Chip>
        </div>
      )}
      {aksi}
    </div>
  );
}
