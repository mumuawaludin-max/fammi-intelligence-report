// Langkah Kelengkapan (7.1 langkah 3): satu formulir untuk label periode, tempat dan tanggal tanda
// tangan, kepala sekolah, serta wali kelas per kelas. Diisi dari sheet (jalur xlsx) atau dari isian
// bawaan sekolah (jalur cms), lalu boleh disunting admin.

import { useMemo, useState } from "react";
import { ArrowRight, FloppyDisk } from "@phosphor-icons/react";
import { bacaKelengkapan } from "../../../nir/lib/sumber.js";
import { useNir } from "./konteks.js";
import { pastikan } from "./data.js";
import { penghalangLabelPeriode, peringatanLabelPeriode, pesanGalatNir } from "./alat.js";
import { templateUntukKelengkapan } from "./pemetaan.js";
import { bukaBukuKerja, pilihSheet } from "./xlsx.js";
import { gabungKelas, galatKelengkapan, kelasDiData, kelasUntukBawaan, kelengkapanBawaan, rapikanKelengkapan } from "./periode.js";
import { buangGelar, gabungSimpanan, kembalikanGelar } from "./gelar.js";
import { Chip, DaftarIsu, Isian, Kartu, Pesan, PilihanGelar, Unggah } from "./ui.jsx";
import c from "./nirCms.module.css";

export default function PeriodeKelengkapan({ template, sekolah, alur, daftarPeriode = [], onSelesai, onSimpanBawaan }) {
  const { klien, beriTahu, berkasContoh } = useNir();
  const diData = useMemo(() => kelasDiData(alur.sumber, template), [alur.sumber, template]);
  // Pilihan gelar: dari langkah ini sebelumnya bila admin kembali, selain itu dari pengaturan sekolah.
  const [tanpaGelar, setTanpaGelar] = useState(() => alur.tanpaGelar ?? !!sekolah.nir?.kelengkapan_bawaan?.tanpa_gelar);
  const [simpananGelar, setSimpananGelar] = useState(null);
  const [form, setForm] = useState(() => {
    const awal = alur.kelengkapan ?? kelengkapanBawaan(sekolah.nir, alur.label);
    const f = { periode: { ...awal.periode, label: awal.periode.label || alur.label }, kelas: gabungKelas(awal.kelas, diData) };
    if (!tanpaGelar) return f;
    const b = buangGelar({ kepala: f.periode.kepala_sekolah, kelas: f.kelas });
    return { periode: { ...f.periode, kepala_sekolah: b.kepala }, kelas: b.kelas };
  });
  const [galatSheet, setGalatSheet] = useState([]);
  const jalurXlsx = template.sumber?.kelengkapan?.jalur === "xlsx";
  const tKel = templateUntukKelengkapan(template);

  const rapi = useMemo(() => rapikanKelengkapan({ ...form, kelas: form.kelas.filter((k) => !k.tanpaSiswa) }, template), [form, template]);
  const galat = galatKelengkapan(rapi);
  const peringatanLabel = peringatanLabelPeriode({ kode: alur.kode, label: rapi.periode.label });
  const labelKembar = penghalangLabelPeriode({ kode: alur.kode, label: rapi.periode.label, daftar: daftarPeriode });

  const setP = (k) => (v) => setForm((f) => ({ ...f, periode: { ...f.periode, [k]: v } }));
  function ubahGelar(nilai) {
    const nama = { kepala: form.periode.kepala_sekolah, kelas: form.kelas };
    let hasil;
    if (nilai) {
      hasil = buangGelar(nama);
      setSimpananGelar((s) => gabungSimpanan(s, hasil.simpanan));
    } else {
      hasil = kembalikanGelar(nama, simpananGelar);
    }
    setTanpaGelar(nilai);
    setForm((f) => ({ ...f, periode: { ...f.periode, kepala_sekolah: hasil.kepala }, kelas: hasil.kelas }));
  }

  const setK = (i, k, v) => setForm((f) => ({ ...f, kelas: f.kelas.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));

  async function bacaSheet(buffer) {
    try {
      const bk = await bukaBukuKerja(buffer);
      const nama = pilihSheet(bk.sheet, tKel.sumber.kelengkapan.sheet);
      const dibaca = bacaKelengkapan(bk.baris(nama) ?? [], tKel);
      const g = dibaca.galat;
      let kelengkapan = dibaca.kelengkapan;
      if (tanpaGelar) {
        const b = buangGelar({ kepala: kelengkapan.periode.kepala_sekolah, kelas: kelengkapan.kelas });
        setSimpananGelar((s) => gabungSimpanan(s, b.simpanan));
        kelengkapan = { ...kelengkapan, periode: { ...kelengkapan.periode, kepala_sekolah: b.kepala }, kelas: b.kelas };
      }
      setGalatSheet(g);
      setForm((f) => ({
        periode: {
          label: f.periode.label || kelengkapan.periode.label,
          tempat: kelengkapan.periode.tempat || f.periode.tempat,
          tanggal: kelengkapan.periode.tanggal || f.periode.tanggal,
          kepala_sekolah: kelengkapan.periode.kepala_sekolah || f.periode.kepala_sekolah,
        },
        kelas: gabungKelas(kelengkapan.kelas, diData),
      }));
      beriTahu(`Sheet ${nama}: ${kelengkapan.kelas.length} kelas.`, g.length ? "bahaya" : "aman");
    } catch (e) {
      beriTahu(`Sheet tidak terbaca: ${e?.message ?? e}`, "bahaya");
    }
  }

  async function simpanBawaan() {
    try {
      await pastikan(klien.from("nir_sekolah").update({
        kelengkapan_bawaan: {
          periode: { tempat: rapi.periode.tempat, tanggal: rapi.periode.tanggal, kepala_sekolah: rapi.periode.kepala_sekolah },
          kelas: kelasUntukBawaan(form, template),
          ...(tanpaGelar ? { tanpa_gelar: true } : {}),
        },
      }).eq("school_id", sekolah.id));
      beriTahu("Tersimpan sebagai isian bawaan sekolah.", "aman");
      onSimpanBawaan?.();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  function lanjut() {
    if (galat.length) return beriTahu(galat[0], "bahaya");
    if (labelKembar) return beriTahu(labelKembar, "bahaya");
    if (galatSheet.length) return beriTahu("Sheet kelengkapan masih punya galat.", "bahaya");
    onSelesai(rapi, tanpaGelar);
  }

  const kurang = form.kelas.filter((k) => !k.tanpaSiswa && !k.wali_kelas.trim()).length;

  return (
    <div className={c.tumpuk}>
      {jalurXlsx && (
        <Kartu judul="Sheet kelengkapan" sub={`Sheet ${tKel.sumber.kelengkapan.sheet}. Tempat, tanggal, dan kepala sekolah wajib seragam di semua baris.`}
          aksi={berkasContoh?.kelengkapanXlsx && <button type="button" className={`${c.tombolLembut} ${c.kecilTombol}`} onClick={() => bacaSheet(berkasContoh.kelengkapanXlsx)}>Pakai berkas pratinjau</button>}>
          <Unggah judul="Unggah berkas Excel kelengkapan" terima=".xlsx,.xls" onBerkas={async (b) => bacaSheet(await b.arrayBuffer())} />
          {galatSheet.length > 0 && <div style={{ marginTop: 12 }}><Pesan nada="bahaya" judul="Sheet punya galat"><DaftarIsu isu={galatSheet} /></Pesan></div>}
        </Kartu>
      )}
      <div className={c.grid2}>
        <Isian label="Label periode" bantu="Tampil di rapor, mis. November 2026." nilai={form.periode.label} onUbah={setP("label")} />
        <Isian label="Kota tanda tangan" nilai={form.periode.tempat} onUbah={setP("tempat")} />
        <Isian label="Tanggal tanda tangan" nilai={form.periode.tanggal} onUbah={setP("tanggal")} placeholder="mis. 5 Desember 2026" />
        <Isian label="Kepala sekolah" nilai={form.periode.kepala_sekolah} onUbah={setP("kepala_sekolah")} />
      </div>
      <PilihanGelar tanpaGelar={tanpaGelar} onUbah={ubahGelar} />
      {labelKembar && <Pesan nada="bahaya" judul="Label periode kembar">{labelKembar}</Pesan>}
      {peringatanLabel.length > 0 && <Pesan nada="peringatan" judul={`Periksa label periode ${alur.kode}`}>{peringatanLabel.join(" ")}</Pesan>}
      <div className={c.barisAntara}>
        <p className={c.tebal}>Wali kelas ({diData.length} kelas di data{kurang ? `, ${kurang} belum diisi` : ""})</p>
      </div>
      <div className={c.gulir}>
        <table className={c.tabel}>
          <thead><tr><th>Kunci</th><th>Label kelas</th><th>Wali kelas</th><th /></tr></thead>
          <tbody>
            {form.kelas.map((k, i) => (
              <tr key={k.kunci || i}>
                <td className={c.mono}>{k.kunci}</td>
                <td><input className={`${c.isian} ${c.isianKecil}`} aria-label={`Label ${k.kunci}`} value={k.label} onChange={(e) => setK(i, "label", e.target.value)} /></td>
                <td><input className={`${c.isian} ${c.isianKecil}`} aria-label={`Wali kelas ${k.kunci}`} placeholder="Nama, gelar; nama kedua bila dua wali kelas" value={k.wali_kelas} onChange={(e) => setK(i, "wali_kelas", e.target.value)} /></td>
                <td>{k.tanpaSiswa ? <Chip>tanpa siswa, diabaikan</Chip> : !k.wali_kelas.trim() ? <Chip nada="bahaya">wali kosong</Chip> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {galat.length > 0 && <Pesan nada="peringatan"><ul>{galat.map((g) => <li key={g}>{g}</li>)}</ul></Pesan>}
      <div className={c.barisAntara}>
        <button type="button" className={c.tombolAbu} onClick={simpanBawaan}><FloppyDisk size={16} aria-hidden="true" /> Simpan sebagai bawaan sekolah</button>
        <button type="button" className={c.tombolUtama} onClick={lanjut} disabled={galat.length > 0 || !!labelKembar}>Bangun dan validasi <ArrowRight size={16} weight="bold" aria-hidden="true" /></button>
      </div>
    </div>
  );
}
