// Langkah Simpan Draf (7.2): nir_mulai_draf, enam jenis batch berurutan, nir_tutup_draf. Galat
// jaringan diulang otomatis dengan muat_id yang sama; galat nir:* menampilkan langkahnya dan
// tombol "Ulangi simpan" yang memulai dari awal dengan muat_id baru.

import { useState } from "react";
import { CheckCircle, CircleNotch, FloppyDisk, XCircle } from "@phosphor-icons/react";
import { useNir } from "./konteks.js";
import { penghalangLabelPeriode, pesanGalatNir } from "./alat.js";
import { denganTahanManual, LABEL_TULIS, simpanDraf, URUTAN_TULIS } from "./periode.js";
import { Pesan, Stat } from "./ui.jsx";
import c from "./nirCms.module.css";

const SEMUA = ["mulai", ...URUTAN_TULIS, "tutup"];

export default function PeriodeSimpan({ template, alur, daftarPeriode = [], onSelesai }) {
  const { klien, beriTahu, sekolahId } = useNir();
  const [status, setStatus] = useState({});
  const [galat, setGalat] = useState(null);
  const [jalan, setJalan] = useState(false);
  const k = alur.keputusan;
  const ds = alur.dataset;
  // Label yang tersimpan adalah label kelengkapan; kembar dengan periode lain sekolah = blokir.
  const labelKembar = penghalangLabelPeriode({ kode: alur.kode, label: alur.kelengkapan?.periode?.label || alur.label, daftar: daftarPeriode });

  async function simpan() {
    if (labelKembar) return;
    setJalan(true);
    setGalat(null);
    setStatus({});
    let kini = null;
    try {
      const hasil = await simpanDraf({
        klien, schoolId: sekolahId, kode: alur.kode, tanggalAcuan: alur.tanggal_acuan, template,
        dataset: denganTahanManual(ds, alur.tahan), keputusan: k, kelengkapan: alur.kelengkapan,
        onLangkah: (langkah, info) => {
          setStatus((s) => ({ ...s, ...(kini && kini !== langkah ? { [kini]: { selesai: true } } : {}), [langkah]: { jalan: true, info } }));
          kini = langkah;
        },
      });
      setStatus((s) => ({ ...s, [kini]: { selesai: true } }));
      beriTahu(`Draf tersimpan: ${hasil.jumlah_kelas} kelas, ${hasil.jumlah_siswa} siswa.`, "aman");
      onSelesai(hasil);
    } catch (e) {
      const langkah = e.langkah ?? kini;
      setStatus((s) => ({ ...s, [langkah]: { gagal: true } }));
      setGalat({ langkah, pesan: pesanGalatNir(e) });
    } finally {
      setJalan(false);
    }
  }

  return (
    <div className={c.tumpuk}>
      <div className={c.statGrid}>
        <Stat angka={ds.siswa.length} label="Siswa" />
        <Stat angka={ds.kelas.length} label="Kelas" />
        <Stat angka={k.murid_baru.length} label="Murid baru" />
        <Stat angka={k.alias_baru.length} label="Alias baru" />
        <Stat angka={k.murid_ubah_nama.length} label="Perbaikan nama" />
        <Stat angka={(alur.tahan ?? []).length} label="Tahan PDF manual" />
      </div>
      <ol className={c.tumpukRapat} style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {SEMUA.map((l) => {
          const s = status[l] ?? {};
          const Ikon = s.gagal ? XCircle : s.selesai ? CheckCircle : s.jalan ? CircleNotch : null;
          return (
            <li key={l} className={c.baris}>
              <span style={{ width: 18, display: "inline-flex", color: s.gagal ? "var(--status-alert)" : s.selesai ? "var(--status-safe)" : "var(--ink-3)" }}>{Ikon && <Ikon size={18} weight={s.selesai || s.gagal ? "fill" : "bold"} aria-hidden="true" />}</span>
              <span className={s.jalan ? c.tebal : undefined}>{LABEL_TULIS[l]}</span>
              {s.jalan && s.info?.dari > 1 && <span className={c.kecil}>bagian {s.info.ke} dari {s.info.dari}</span>}
              {s.info?.baris != null && <span className={c.kecil}>{s.info.baris} baris</span>}
            </li>
          );
        })}
      </ol>
      {labelKembar && <Pesan nada="bahaya" judul="Label periode kembar">{labelKembar} Ubah label di langkah Kelengkapan.</Pesan>}
      {galat && <Pesan nada="bahaya" judul={`Gagal di langkah ${LABEL_TULIS[galat.langkah] ?? galat.langkah}`}>{galat.pesan}</Pesan>}
      <button type="button" className={c.tombolUtama} style={{ alignSelf: "flex-start" }} onClick={simpan} disabled={jalan || !!labelKembar}>
        <FloppyDisk size={16} weight="bold" aria-hidden="true" /> {jalan ? "Menyimpan..." : galat ? "Ulangi simpan" : "Simpan draf"}
      </button>
      <p className={c.kecil}>Draf belum terlihat oleh wali kelas maupun orang tua sampai diterbitkan.</p>
    </div>
  );
}
