// Langkah Validasi (7.1 langkah 4): bangunDataset dan validasiPenarikan di memori. Galat
// menghentikan alur; peringatan wajib dicentang sebelum lanjut. Angka dibaca apa adanya dari
// dataset (mesin), layar ini tidak menghitung ulang.

import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { bangunDataset } from "../../../nir/lib/dataset.js";
import { validasiPenarikan } from "../../../nir/lib/validasi.js";
import { kunciBelumDisetujui } from "../../../nir/lib/sumber.js";
import { useNir } from "./konteks.js";
import { muatMaster } from "./data.js";
import { labelDokumen, pesanGalatNir, ringkasDataset } from "./alat.js";
import { petaTindakLanjut } from "./pdfAlat.js";
import { Centang, DaftarIsu, Kartu, Pesan, Stat } from "./ui.jsx";
import c from "./nirCms.module.css";

const LABEL_SIDIK = { cocok: "cocok", berubah: "berubah", tidak_diperiksa: "tidak diperiksa" };

export default function PeriodeValidasi({ template, sekolah, alur, ubah, onSelesai }) {
  const { klien, beriTahu, pindahLayar } = useNir();
  const [master, setMaster] = useState(null);
  const [terima, setTerima] = useState(false);

  const hasil = useMemo(() => {
    const sumber = { ...alur.sumber, kelengkapan: alur.kelengkapan };
    delete sumber.ringkas;
    const penarikan = validasiPenarikan(sumber, template);
    const dataset = bangunDataset(sumber, template, { sekolah_nama: sekolah.nir?.identitas?.nama_tampil || sekolah.nama });
    return { penarikan, dataset };
  }, [alur.sumber, alur.kelengkapan, template, sekolah]);

  useEffect(() => {
    let batal = false;
    muatMaster(klien, template.kode)
      .then((m) => { if (!batal) setMaster(m.filter((x) => x.school_id == null || x.school_id === sekolah.id)); })
      .catch((e) => { if (!batal) { setMaster([]); beriTahu(pesanGalatNir(e), "bahaya"); } });
    return () => { batal = true; };
  }, [klien, beriTahu, template.kode, sekolah.id]);

  const { penarikan, dataset } = hasil;
  const r = ringkasDataset(dataset);
  const galat = [...penarikan.galat, ...dataset.validasi.galat];
  const peringatan = [...penarikan.peringatan.filter((p) => !dataset.validasi.peringatan.some((q) => q.kode === p.kode && q.pesan === p.pesan)), ...dataset.validasi.peringatan];
  const tlAktif = !!template.tindak_lanjut?.aktif;
  const belumSetuju = master && tlAktif ? kunciBelumDisetujui(dataset.periode.kunci_tindak_lanjut_terpakai, petaTindakLanjut(master, sekolah.id)) : [];
  const sidik = Object.entries(dataset.periode.sidik_formula_hasil ?? penarikan.sidik ?? {});
  const sidikBerubah = Object.entries(penarikan.sidik ?? {}).filter(([, v]) => v === "berubah").map(([k]) => k);
  const perJenjang = Object.entries(r.per_jenjang);
  const boleh = !galat.length && (!peringatan.length || terima);

  function lanjut() {
    ubah({ dataset, penarikan, validasiLolos: true, tahan: [] });
    onSelesai();
  }

  return (
    <div className={c.tumpuk}>
      <div className={c.statGrid}>
        <Stat angka={r.jumlah_siswa} label={`Siswa${perJenjang.length > 1 ? ` (${perJenjang.map(([j, v]) => `${j} ${v.siswa}`).join(" / ")})` : ""}`} />
        <Stat angka={r.jumlah_kelas} label={`Kelas${perJenjang.length > 1 ? ` (${perJenjang.map(([j, v]) => `${j} ${v.kelas}`).join(" / ")})` : ""}`} />
        <Stat angka={r.jumlah_terbaik} label="Terbaik" nada="aman" />
        <Stat angka={r.jumlah_perlu_perhatian} label="Perlu Perhatian" nada="peringatan" />
        <Stat angka={r.jumlah_belum_lengkap} label="Belum Lengkap" />
        <Stat angka={r.jumlah_pdf_ditahan} label="PDF ditahan" />
        <Stat angka={r.jumlah_pdf} label="PDF dibuat" />
        <Stat angka={galat.length} label="Galat" nada={galat.length ? "bahaya" : "aman"} />
        {tlAktif && <Stat angka={r.jumlah_tindak_lanjut} label={`Tindak lanjut (${Object.entries(r.tindak_lanjut_per_kategori).map(([k, v]) => `${(template.skala?.tingkat ?? []).find((t) => t.kode === k)?.label ?? k} ${v}`).join(", ")})`} />}
        {tlAktif && <Stat angka={r.jumlah_siswa_tindak_lanjut} label="Siswa dengan tindak lanjut" />}
        {tlAktif && <Stat angka={r.jumlah_kunci_tindak_lanjut} label="Kunci tindak lanjut terpakai" />}
        <Stat angka={peringatan.length} label="Peringatan" nada={peringatan.length ? "peringatan" : undefined} />
      </div>

      {galat.length > 0 && (
        <Pesan nada="bahaya" judul={`${galat.length} galat menghentikan alur`}>
          <DaftarIsu isu={galat} batas={30} />
          <p>Perbaiki di sumber (dokumen Superhuman atau berkas), lalu tarik ulang. Kelas tanpa kelengkapan bisa diisi di langkah Kelengkapan.</p>
        </Pesan>
      )}

      {tlAktif && master && belumSetuju.length > 0 && (
        <Pesan nada="peringatan" judul={`${belumSetuju.length} kunci tindak lanjut belum disetujui`}>
          <p>Draf boleh disimpan, tetapi terbit diblokir sampai kunci ini disetujui: {belumSetuju.slice(0, 12).join(", ")}{belumSetuju.length > 12 ? ` dan ${belumSetuju.length - 12} lainnya` : ""}.</p>
          <button type="button" className={c.tombolTeks} onClick={() => pindahLayar("tindak-lanjut")}>Buka layar Tindak Lanjut</button>
        </Pesan>
      )}
      {tlAktif && master && !belumSetuju.length && r.jumlah_kunci_tindak_lanjut > 0 && <Pesan nada="aman">Semua {r.jumlah_kunci_tindak_lanjut} kunci tindak lanjut terpakai sudah punya master disetujui.</Pesan>}

      {sidikBerubah.length > 0 && <Pesan nada="bahaya" judul="Formula di Superhuman berubah">Kolom: {sidikBerubah.join(", ")}. Terbit akan diblokir. Periksa perubahan rumus bersama sekolah, lalu buat versi template baru dengan sidik baru bila perubahan disengaja.</Pesan>}

      {sidik.length > 0 && (
        <details>
          <summary className={c.tebal} style={{ cursor: "pointer" }}>Sidik formula ({sidik.length})</summary>
          <div className={c.baris} style={{ marginTop: 8 }}>{sidik.map(([k, v]) => <span key={k} className={c.chip} data-nada={v === "cocok" ? "aman" : v === "berubah" ? "bahaya" : undefined}>{k}: {LABEL_SIDIK[v] ?? v}</span>)}</div>
        </details>
      )}

      {peringatan.length > 0 && (
        <Kartu judul={`${peringatan.length} peringatan`}>
          <DaftarIsu isu={peringatan} batas={30} />
          <div style={{ marginTop: 12 }}>
            <Centang label="Saya sudah membaca peringatan di atas dan menerimanya untuk periode ini" nilai={terima} onUbah={setTerima} disabled={galat.length > 0} />
          </div>
        </Kartu>
      )}

      <div className={c.barisAntara}>
        <p className={c.kecil}>Dokumen: {(alur.sumber.ringkas ?? []).map((d) => `${labelDokumen(d.judul, d.jenjang)}: ${d.baris} baris`).join(" · ")}</p>
        <button type="button" className={c.tombolUtama} onClick={lanjut} disabled={!boleh}>Cocokkan identitas <ArrowRight size={16} weight="bold" aria-hidden="true" /></button>
      </div>
    </div>
  );
}
