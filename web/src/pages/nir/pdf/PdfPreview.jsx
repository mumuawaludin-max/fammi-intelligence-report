// Pratinjau dev PDF rapor: ?preview=nir-pdf (arsitektur 8.4). Hanya didaftarkan main.jsx di dev
// server. Parameter:
//   &data=telkom|variasi-a|variasi-b|bundle   sumber data (bundle = data asli lewat /__nir-bundle/)
//   &siswa=<kunci_sumber atau nomor urut>     siswa yang dirender
//   &ekstrem=1                                uji ekstrem template (dataset sintetis terpanjang)
// PDF dibuat di browser, ditampilkan di bingkai lewat blob URL, dan bisa diunduh satu per satu
// atau sekelas (ZIP). Token QR diambil dari Supabase tiruan hasil semai, sama dengan
// ?preview=nir-rapor, jadi tautan di QR bisa dibuka di pratinjau rapor. Nama siswa tidak pernah
// dicatat ke konsol.

import { useEffect, useMemo, useRef, useState } from "react";
import BilahPreview from "../bersama/BilahPreview.jsx";
import { SUMBER_PRATINJAU, siapkanPratinjau } from "../bersama/SemaiPreview.js";
import { tautanRapor } from "../bersama/tautan.js";
import tokens from "../nirTokens.module.css";
import cssPreview from "../bersama/preview.module.css";
import { siapkanTtd } from "../walas/ttdAlat.js";
import { buatPdfSiswa, bytesTtd, namaBerkasPdf, saringSiswaZip, simpanBerkas, ujiEkstrem, unduhZipKelas } from "./index.js";
import css from "./pdfPreview.module.css";

function pilihSiswa(dataset, param) {
  const bawaan = dataset.siswa.find((s) => !s.pdf_ditahan && (s.perlu_perhatian ?? []).length > 0) ?? dataset.siswa[0];
  if (!param) return bawaan;
  if (/^\d+$/.test(param)) return dataset.siswa[Number(param) - 1] ?? bawaan;
  return dataset.siswa.find((s) => s.kunci_sumber === param) ?? bawaan;
}

function konteksDari(siap, siswa) {
  const p = siap.dataset.periode;
  const k = siap.dataset.kelas.find((x) => x.kelas_kunci === siswa.kelas_kunci) ?? {};
  return {
    template: siap.template,
    periode: { label: p.label, tempat: p.tempat, tanggal: p.tanggal, kepala_sekolah: p.kepala_sekolah, identitas: { sekolah_nama: p.sekolah_nama, logo_url: null } },
    kelas: { label: k.kelas_label ?? "", wali_kelas_nama: k.wali_kelas ?? "" },
    tindakLanjut: {},
  };
}

const ukuranKb = (n) => `${(n / 1024).toFixed(1)} KB`;

export default function PdfPreview() {
  const param = useMemo(() => new URLSearchParams(window.location.search), []);
  const data = param.get("data") ?? "telkom";
  const ekstrem = param.get("ekstrem") === "1";
  const [siap, setSiap] = useState(null);
  const [galat, setGalat] = useState(null);
  const [logo, setLogo] = useState(null);
  const [ttd, setTtd] = useState(null);
  const [ttdKepsek, setTtdKepsek] = useState(null);
  const [hasil, setHasil] = useState(null);
  const [kemajuan, setKemajuan] = useState(null);
  const [pesan, setPesan] = useState(null);
  const urlRef = useRef(null);

  useEffect(() => {
    let batal = false;
    siapkanPratinjau(data).then(
      (h) => !batal && setSiap(h),
      (e) => !batal && setGalat(String(e?.message ?? e)),
    );
    return () => {
      batal = true;
    };
  }, [data]);

  const siswa = siap ? pilihSiswa(siap.dataset, param.get("siswa")) : null;
  const terbaru = siap?.periode.at(-1);
  const token = siswa ? terbaru?.murid[siswa.kunci_sumber]?.token ?? null : null;

  // Render PDF setiap kali sumber, siswa, mode ekstrem, atau logo berubah.
  useEffect(() => {
    if (!siap || !siswa) return undefined;
    let batal = false;
    const mulai = performance.now();
    const kerja = ekstrem
      ? ujiEkstrem(siap.template, { logo }).then((r) => ({ pdf: r.pdf, luber: r.luber, nama: r.nama_berkas }))
      : (async () => {
          const konteks = konteksDari(siap, siswa);
          const r = await buatPdfSiswa({
            ...konteks,
            siswa: { nama: siswa.nama, data: siswa },
            tautan: token ? tautanRapor(token) : null,
            logo,
            ttd: bytesTtd(ttd),
            ttdKepsek: bytesTtd(ttdKepsek),
          });
          const nama = namaBerkasPdf(siap.template, { nama: siswa.nama, kelas_label: konteks.kelas.label, periode_label: konteks.periode.label });
          return { ...r, nama };
        })();
    kerja.then(
      (r) => {
        if (batal) return;
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        const blob = new Blob([r.pdf], { type: "application/pdf" });
        urlRef.current = URL.createObjectURL(blob);
        setHasil({ ...r, blob, url: urlRef.current, ms: Math.round(performance.now() - mulai) });
        setGalat(null);
      },
      (e) => !batal && setGalat(String(e?.message ?? e)),
    );
    return () => {
      batal = true;
    };
  }, [siap, siswa, token, ekstrem, logo, ttd, ttdKepsek]);

  useEffect(() => () => urlRef.current && URL.revokeObjectURL(urlRef.current), []);

  async function pilihLogo(e) {
    const f = e.target.files?.[0];
    setLogo(f ? new Uint8Array(await f.arrayBuffer()) : null);
  }

  // Tanda tangan uji diolah sama persis dengan dashboard wali kelas (siapkanTtd).
  const pilihTtd = (simpan) => async (e) => {
    const f = e.target.files?.[0];
    if (!f) return simpan(null);
    const h = await siapkanTtd(f);
    if (h.ok) simpan(h.gambar);
    else setPesan(`Tanda tangan uji ditolak: ${h.kode}`);
  };

  async function unduhKelas() {
    const konteks = konteksDari(siap, siswa);
    const daftar = siap.dataset.siswa
      .filter((s) => s.kelas_kunci === siswa.kelas_kunci)
      .map((s) => ({ nama: s.nama, data: s, token: terbaru?.murid[s.kunci_sumber]?.token ?? null, pdf_ditahan: s.pdf_ditahan }));
    setPesan(null);
    setKemajuan({ selesai: 0, total: saringSiswaZip(daftar).masuk.length, tahap: "pdf" });
    try {
      const r = await unduhZipKelas(daftar, { ...konteks, ttdWaliKelas: ttd, ttdKepalaSekolah: ttdKepsek }, { onKemajuan: setKemajuan });
      setPesan(r.ok ? `ZIP ${r.nama}: ${r.jumlah} PDF, ${r.dilewati.length} dilewati (${r.dilewati.map((d) => d.alasan).join(", ") || "tidak ada"}).` : `ZIP gagal: ${r.kode}`);
    } catch (e) {
      setPesan(`ZIP gagal: ${String(e?.message ?? e)}`);
    } finally {
      setKemajuan(null);
    }
  }

  const opsiSiswa = siap
    ? siap.dataset.siswa.map((s, i) => {
        const k = siap.dataset.kelas.find((x) => x.kelas_kunci === s.kelas_kunci);
        return { nilai: s.kunci_sumber, label: `${i + 1}. ${k?.kelas_label ?? s.kelas_kunci} ${s.nama}${s.pdf_ditahan ? " (ditahan)" : ""}` };
      })
    : [];

  return (
    <>
      <BilahPreview
        judul="Pratinjau PDF Rapor"
        catatan={galat ? `Galat: ${galat}` : siap?.catatan}
        pilihan={[
          { nama: "data", label: "Data", nilai: data, hapus: ["siswa"], opsi: SUMBER_PRATINJAU.map((s) => ({ nilai: s, label: s })) },
          { nama: "siswa", label: "Siswa", nilai: siswa?.kunci_sumber ?? "", opsi: opsiSiswa },
          { nama: "ekstrem", label: "Mode", nilai: ekstrem ? "1" : "", opsi: [{ nilai: "", label: "Siswa" }, { nilai: "1", label: "Uji ekstrem" }] },
        ]}
      />
      {!siap && !galat && <p className={cssPreview.memuat}>Menyiapkan data pratinjau…</p>}
      {siap && (
        <div className={`${tokens.scope} ${css.halaman}`}>
          <aside className={css.panel}>
            <dl className={css.info}>
              <dt>Berkas</dt>
              <dd>{hasil?.nama ?? "…"}</dd>
              <dt>Ukuran</dt>
              <dd>{hasil ? `${ukuranKb(hasil.pdf.length)}, ${hasil.ms} ms` : "…"}</dd>
              <dt>Satu halaman</dt>
              <dd className={hasil?.luber.length ? css.buruk : css.baik}>{hasil ? (hasil.luber.length ? "Tidak" : "Ya") : "…"}</dd>
              {hasil?.luber.length > 0 && (
                <>
                  <dt>Terpotong</dt>
                  <dd>{hasil.luber.join(", ")}</dd>
                </>
              )}
              {!ekstrem && (
                <>
                  <dt>QR</dt>
                  <dd>{token ? "Tautan rapor" : "Belum ada token (kotak QR menyusul)"}</dd>
                </>
              )}
            </dl>
            <label className={css.logo}>
              <span>Logo uji (PNG/JPEG)</span>
              <input type="file" accept="image/png,image/jpeg" onChange={pilihLogo} />
            </label>
            {!ekstrem && (
              <label className={css.logo}>
                <span>Tanda tangan wali kelas uji (PNG/JPEG/WEBP)</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pilihTtd(setTtd)} />
              </label>
            )}
            {!ekstrem && (
              <label className={css.logo}>
                <span>Tanda tangan kepala sekolah uji (PNG/JPEG/WEBP)</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pilihTtd(setTtdKepsek)} />
              </label>
            )}
            <div className={css.tombol}>
              <button type="button" className={css.utama} disabled={!hasil} onClick={() => simpanBerkas(hasil.blob, hasil.nama)}>
                Unduh PDF
              </button>
              {!ekstrem && (
                <button type="button" className={css.kedua} disabled={!!kemajuan} onClick={unduhKelas}>
                  {kemajuan ? `${kemajuan.tahap === "zip" ? "Menyusun ZIP" : "Membuat PDF"} ${kemajuan.selesai}/${kemajuan.total}` : "Unduh ZIP kelas"}
                </button>
              )}
            </div>
            {kemajuan && (
              <div className={css.kemajuan} role="progressbar" aria-valuemin={0} aria-valuemax={kemajuan.total} aria-valuenow={kemajuan.selesai}>
                <span style={{ width: `${kemajuan.total ? (100 * kemajuan.selesai) / kemajuan.total : 0}%` }} />
              </div>
            )}
            {pesan && <p className={css.pesan} role="status">{pesan}</p>}
          </aside>
          <div className={css.bingkai}>
            {hasil ? <iframe title="Pratinjau PDF" src={hasil.url} /> : <p className={cssPreview.memuat}>Membuat PDF…</p>}
          </div>
        </div>
      )}
    </>
  );
}
