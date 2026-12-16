// Langkah Pratinjau (7.1 langkah 7): rapor web, dashboard per kelas, dan PDF beberapa siswa dari
// dataset di memori, sebelum apa pun ditulis. Tahan PDF manual dicatat di sini dan ikut disimpan.

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, FilePdf, Hand } from "@phosphor-icons/react";
import { bentukRaporPublik } from "../../../nir/lib/pratinjau.js";
import { logoAman } from "../../../nir/bersama/tautan.js";
import { useNir } from "./konteks.js";
import { muatMaster } from "./data.js";
import { pesanGalatNir } from "./alat.js";
import { buatPdf, petaTindakLanjut, TOKEN_PRATINJAU } from "./pdfAlat.js";
import { denganTahanManual, siswaContoh } from "./periode.js";
import { PenampilPdf, PratinjauDashboard, PratinjauRapor } from "./PratinjauRapor.jsx";
import { Chip, Isian, Kartu, Pesan } from "./ui.jsx";
import c from "./nirCms.module.css";

const LABEL_BADGE = { terbaik: "terbaik", perlu_perhatian: "perlu perhatian", belum_lengkap: "belum lengkap" };
const LABEL_TAHAN = { proporsi_dinilai: "terlalu sedikit indikator dinilai", tanpa_nilai_akhir: "tanpa nilai akhir", manual: "ditahan admin" };

export default function PeriodePratinjau({ template, sekolah, alur, ubah, onSelesai }) {
  const { klien, beriTahu, izinkanTanpaPdf } = useNir();
  const [master, setMaster] = useState(null);
  const [cari, setCari] = useState("");
  const [kunci, setKunci] = useState(() => siswaContoh(alur.dataset, 1)[0]?.kunci_sumber ?? null);
  const [pdf, setPdf] = useState(null);
  const [uji, setUji] = useState(null);
  const [sibuk, setSibuk] = useState("");

  useEffect(() => {
    let batal = false;
    muatMaster(klien, template.kode)
      .then((m) => { if (!batal) setMaster(m); })
      .catch((e) => { if (!batal) { setMaster([]); beriTahu(pesanGalatNir(e), "bahaya"); } });
    return () => { batal = true; };
  }, [klien, beriTahu, template.kode]);

  const peta = useMemo(() => petaTindakLanjut(master ?? [], sekolah.id), [master, sekolah.id]);
  const tahan = useMemo(() => alur.tahan ?? [], [alur.tahan]);
  const dataset = useMemo(() => denganTahanManual(alur.dataset, tahan), [alur.dataset, tahan]);
  const contoh = useMemo(() => siswaContoh(dataset, 5), [dataset]);
  const logoUrl = logoAman(sekolah.logo_url);
  const siswa = dataset.siswa.find((s) => s.kunci_sumber === kunci) ?? null;
  const hasilCari = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (q.length < 2) return [];
    return dataset.siswa.filter((s) => s.nama.toLowerCase().includes(q) || s.kelas_kunci.toLowerCase().includes(q)).slice(0, 12);
  }, [cari, dataset]);
  const rapor = useMemo(() => (kunci ? bentukRaporPublik(dataset, kunci, peta, { token: TOKEN_PRATINJAU, kelengkapan: alur.kelengkapan, logo_url: logoUrl }) : null), [dataset, kunci, peta, alur.kelengkapan, logoUrl]);

  function pilihSiswa(k) {
    setKunci(k);
    setPdf(null);
  }

  async function pdfSiswa() {
    setSibuk("pdf");
    try {
      const h = await buatPdf({ template, dataset, siswa, kelengkapan: alur.kelengkapan, tindakLanjut: peta, logoUrl });
      if (!h) return beriTahu("Modul PDF belum tersedia.", izinkanTanpaPdf ? "info" : "bahaya");
      setPdf(h);
    } catch (e) {
      beriTahu(`PDF gagal dibuat: ${e?.message ?? e}`, "bahaya");
    } finally {
      setSibuk("");
    }
  }

  async function ujiContoh() {
    setSibuk("uji");
    const hasil = [];
    try {
      for (const s of contoh) {
        const h = await buatPdf({ template, dataset, siswa: s, kelengkapan: alur.kelengkapan, tindakLanjut: peta, logoUrl });
        if (!h) { beriTahu("Modul PDF belum tersedia.", izinkanTanpaPdf ? "info" : "bahaya"); return; }
        hasil.push({ kunci_sumber: s.kunci_sumber, nama: s.nama, kelas: s.kelas_kunci, luber: h.luber ?? [], ditahan: s.pdf_ditahan });
      }
      setUji(hasil);
    } catch (e) {
      beriTahu(`PDF gagal dibuat: ${e?.message ?? e}`, "bahaya");
    } finally {
      setSibuk("");
    }
  }

  function aturTahan(tahanIni) {
    const baru = tahanIni ? [...new Set([...tahan, kunci])] : tahan.filter((k) => k !== kunci);
    ubah({ tahan: baru });
  }

  const bolehManual = template.aturan?.tahan_pdf?.manual !== false;
  const tahanManual = tahan.includes(kunci);

  return (
    <div className={c.tumpuk}>
      <div className={c.duaKolom}>
        <div className={c.tumpuk}>
          <Kartu judul="Rapor web">
            {rapor ? <PratinjauRapor rapor={rapor} /> : <p className={c.redup}>Pilih siswa.</p>}
          </Kartu>
          {pdf && (
            <Kartu judul="PDF" sub={pdf.luber?.length ? `${pdf.luber.length} bagian tidak muat` : "Semua bagian muat."}>
              {pdf.luber?.length > 0 && <Pesan nada="bahaya"><ul>{pdf.luber.map((x) => <li key={x}>{x}</li>)}</ul></Pesan>}
              <PenampilPdf pdf={pdf.pdf} judul={`PDF ${siswa?.nama ?? ""}`} />
            </Kartu>
          )}
        </div>
        <aside className={c.panelLekat}>
          <Kartu judul="Siswa">
            <div className={c.tumpukRapat}>
              <Isian label="Cari nama atau kelas" nilai={cari} onUbah={setCari} />
              {hasilCari.map((s) => (
                <button key={s.kunci_sumber} type="button" className={c.usulanPilih} data-aktif={s.kunci_sumber === kunci || undefined} onClick={() => pilihSiswa(s.kunci_sumber)}>{s.nama} <span className={c.kecil}>{s.kelas_kunci}</span></button>
              ))}
              <p className={c.label}>Contoh beragam</p>
              {contoh.map((s) => (
                <button key={s.kunci_sumber} type="button" className={c.usulanPilih} data-aktif={s.kunci_sumber === kunci || undefined} onClick={() => pilihSiswa(s.kunci_sumber)}>
                  {s.nama} <span className={c.kecil}>{s.kelas_kunci}{s.badge?.length ? ` · ${s.badge.map((b) => LABEL_BADGE[b] ?? b).join(", ")}` : ""}{s.pdf_ditahan ? " · PDF ditahan" : ""}</span>
                </button>
              ))}
            </div>
          </Kartu>
          {siswa && (
            <Kartu judul={siswa.nama} sub={siswa.kelas_kunci}>
              <div className={c.tumpukRapat}>
                {siswa.pdf_ditahan && <Chip nada="peringatan">PDF ditahan: {LABEL_TAHAN[siswa.alasan_tahan] ?? siswa.alasan_tahan}</Chip>}
                <button type="button" className={c.tombolLembut} onClick={pdfSiswa} disabled={sibuk === "pdf"}><FilePdf size={16} aria-hidden="true" /> {sibuk === "pdf" ? "Membuat..." : "Buat PDF siswa ini"}</button>
                {bolehManual && (!siswa.pdf_ditahan || tahanManual) && (
                  <button type="button" className={c.tombolAbu} onClick={() => aturTahan(!tahanManual)}><Hand size={16} aria-hidden="true" /> {tahanManual ? "Lepas tahan PDF" : "Tahan PDF siswa ini"}</button>
                )}
              </div>
            </Kartu>
          )}
          <Kartu judul="Uji PDF siswa contoh" sub={`${contoh.length} siswa dengan keadaan berbeda.`}>
            <div className={c.tumpukRapat}>
              <button type="button" className={c.tombolLembut} onClick={ujiContoh} disabled={sibuk === "uji"}>{sibuk === "uji" ? "Menguji..." : "Uji PDF"}</button>
              {uji && (
                <>
                  <p className={c.kecil}>{uji.filter((x) => x.luber.length).length} dari {uji.length} PDF punya bagian tidak muat.</p>
                  {uji.map((x) => <p key={x.kunci_sumber} className={c.kecil}>{x.nama}: {x.luber.length ? x.luber.join(", ") : "muat"}{x.ditahan ? " (ditahan)" : ""}</p>)}
                </>
              )}
            </div>
          </Kartu>
        </aside>
      </div>
      <Kartu judul="Dashboard per kelas" sub="Ringkasan yang dibaca dashboard wali kelas setelah terbit.">
        <PratinjauDashboard dataset={dataset} />
      </Kartu>
      <div className={c.barisAntara}>
        <p className={c.kecil}>{tahan.length ? `${tahan.length} PDF ditahan manual.` : ""}</p>
        <button type="button" className={c.tombolUtama} onClick={onSelesai}>Lanjut ke simpan draf <ArrowRight size={16} weight="bold" aria-hidden="true" /></button>
      </div>
    </div>
  );
}
