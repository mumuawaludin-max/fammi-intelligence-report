// Layar Template Laporan (arsitektur 8.3): daftar template per kode beserta versinya, wizard
// untuk versi baru, uji teks terpanjang, aktivasi, dan arsip. Versi aktif atau arsip terkunci di
// database (trigger nir_template_jaga); layar ini hanya membuat versi baru.

import { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, CheckCircle, Copy, Eye, PencilSimple, Plus, TestTube, Trash } from "@phosphor-icons/react";
import { validasiTemplate } from "../../../nir/lib/template.js";
import { useNir } from "./konteks.js";
import { muatTemplate, pastikan } from "./data.js";
import { penghalangSidikAcuan, pesanGalatNir, templateVersiBaru } from "./alat.js";
import { kerangkaTemplate } from "./kerangka.js";
import { ujiEkstrem } from "./pdfAlat.js";
import WizardTemplate from "./WizardTemplate.jsx";
import { HasilUjiEkstrem } from "./HasilUjiEkstrem.jsx";
import { ChipStatus, Chip, Kartu, Kosong, Pesan, DaftarIsu } from "./ui.jsx";
import c from "./nirCms.module.css";

const fmtTanggal = (x) => (x ? new Date(x).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "");

export default function LayarTemplate() {
  const { klien, beriTahu, tanya, izinkanTanpaPdf } = useNir();
  const [daftar, setDaftar] = useState(null);
  const [versiMuat, setVersiMuat] = useState(0);
  const [wizard, setWizard] = useState(null);
  const [lihat, setLihat] = useState(null);
  const [uji, setUji] = useState(null);
  const [sibuk, setSibuk] = useState("");

  const muatUlang = useCallback(() => setVersiMuat((v) => v + 1), []);
  useEffect(() => {
    let batal = false;
    muatTemplate(klien)
      .then((d) => { if (!batal) setDaftar(d); })
      .catch((e) => { if (!batal) { setDaftar([]); beriTahu(pesanGalatNir(e), "bahaya"); } });
    return () => { batal = true; };
  }, [klien, beriTahu, versiMuat]);

  const kelompok = useMemo(() => {
    const peta = new Map();
    for (const t of daftar ?? []) {
      if (!peta.has(t.kode)) peta.set(t.kode, []);
      peta.get(t.kode).push(t);
    }
    for (const v of peta.values()) v.sort((a, b) => b.versi - a.versi);
    return [...peta.entries()];
  }, [daftar]);

  async function jalankanUji(baris) {
    setSibuk(`uji:${baris.id}`);
    const hasil = await ujiEkstrem(baris.isi);
    setSibuk("");
    setUji({ id: baris.id, hasil });
    return hasil;
  }

  async function aktifkan(baris) {
    const penghalang = penghalangSidikAcuan(baris.isi);
    if (penghalang.length) {
      return beriTahu(`Aktivasi ditolak. ${penghalang[0]} Buka Sunting (atau Versi baru dari ini) untuk memperbaikinya.`, "bahaya");
    }
    const hasil = await jalankanUji(baris);
    const lewatPdf = izinkanTanpaPdf && hasil.pdfTersedia === false && !hasil.galat.length;
    if (!hasil.lolos && !lewatPdf) return beriTahu("Aktivasi ditolak: uji teks terpanjang belum lolos.", "bahaya");
    const ok = await tanya({
      judul: `Aktifkan ${baris.kode} v${baris.versi}?`,
      isi: "Versi aktif tidak bisa disunting lagi. Sekolah yang memakai kode ini bisa dipindah ke versi ini di layar Sekolah.",
      aksi: "Aktifkan",
    });
    if (!ok) return;
    try {
      await pastikan(klien.from("nir_template").update({ status: "aktif" }).eq("id", baris.id));
      beriTahu(`${baris.kode} v${baris.versi} aktif.`, "aman");
      muatUlang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  async function arsipkan(baris) {
    const ok = await tanya({ judul: `Arsipkan ${baris.kode} v${baris.versi}?`, isi: "Periode yang sudah memakai versi ini tetap utuh. Versi arsip bisa diaktifkan lagi.", aksi: "Arsipkan" });
    if (!ok) return;
    try {
      await pastikan(klien.from("nir_template").update({ status: "arsip" }).eq("id", baris.id));
      muatUlang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  async function hapus(baris) {
    const ok = await tanya({ judul: `Hapus draf ${baris.kode} v${baris.versi}?`, isi: "Draf dihapus permanen. Versi aktif dan arsip tidak tersentuh.", aksi: "Hapus draf", bahaya: true });
    if (!ok) return;
    try {
      await pastikan(klien.from("nir_template").delete().eq("id", baris.id));
      muatUlang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  if (wizard) {
    return (
      <WizardTemplate
        key={wizard.kunci}
        awal={wizard.awal}
        mode={wizard.mode}
        baris={wizard.baris ?? null}
        semua={daftar ?? []}
        onBatal={() => setWizard(null)}
        onSelesai={() => { setWizard(null); muatUlang(); }}
      />
    );
  }

  return (
    <div className={c.tumpuk}>
      <div className={c.barisAntara}>
        <p className={c.subjudul}>Satu kode template untuk satu jenis instrumen. Setiap perubahan disimpan sebagai versi baru; periode lama tetap memakai versi yang dipakainya.</p>
        <button type="button" className={c.tombolUtama} onClick={() => setWizard({ kunci: Date.now(), mode: "baru", awal: kerangkaTemplate() })}>
          <Plus size={16} weight="bold" aria-hidden="true" /> Template baru
        </button>
      </div>
      {daftar == null && <p className={c.redup}>Memuat template...</p>}
      {daftar?.length === 0 && <Kosong>Belum ada template. Buat template pertama dengan tombol Template baru.</Kosong>}
      {kelompok.map(([kode, versi]) => (
        <Kartu key={kode} judul={versi[0].nama} sub={<span className={c.mono}>{kode}</span>}>
          <div className={c.tumpukRapat}>
            {versi.map((b) => {
              const v = validasiTemplate(b.isi);
              const ujiIni = uji?.id === b.id ? uji.hasil : null;
              return (
                <div key={b.id} className={c.versi}>
                  <div className={c.barisAntara}>
                    <div className={c.baris}>
                      <span className={c.versiNomor}>v{b.versi}</span>
                      <ChipStatus status={b.status} />
                      {v.galat.length > 0 && <Chip nada="bahaya">{v.galat.length} galat</Chip>}
                      {penghalangSidikAcuan(b.isi).length > 0 && <Chip nada="peringatan">sidik acuan belum sah</Chip>}
                      <span className={c.kecil}>{b.status === "aktif" ? `aktif sejak ${fmtTanggal(b.diaktifkan_pada)}` : `diperbarui ${fmtTanggal(b.diperbarui_pada)}`}</span>
                    </div>
                    <div className={c.baris}>
                      <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} onClick={() => setLihat(lihat === b.id ? null : b.id)}><Eye size={14} aria-hidden="true" /> Lihat</button>
                      <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} onClick={() => jalankanUji(b)} disabled={sibuk === `uji:${b.id}`}><TestTube size={14} aria-hidden="true" /> {sibuk === `uji:${b.id}` ? "Menguji..." : "Uji teks terpanjang"}</button>
                      {b.status === "draf" && <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} onClick={() => setWizard({ kunci: Date.now(), mode: "sunting", awal: b.isi, baris: b })}><PencilSimple size={14} aria-hidden="true" /> Sunting</button>}
                      <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} onClick={() => setWizard({ kunci: Date.now(), mode: "versi", awal: templateVersiBaru(b.isi, Math.max(...versi.map((x) => x.versi))) })}><Copy size={14} aria-hidden="true" /> Versi baru dari ini</button>
                      {b.status !== "aktif" && <button type="button" className={`${c.tombolUtama} ${c.kecilTombol}`} onClick={() => aktifkan(b)}><CheckCircle size={14} weight="bold" aria-hidden="true" /> Aktifkan</button>}
                      {b.status === "aktif" && <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} onClick={() => arsipkan(b)}><Archive size={14} aria-hidden="true" /> Arsipkan</button>}
                      {b.status === "draf" && <button type="button" className={`${c.tombolBahaya} ${c.kecilTombol}`} onClick={() => hapus(b)}><Trash size={14} aria-hidden="true" /> Hapus</button>}
                    </div>
                  </div>
                  {b.catatan && <p className={c.kecil} style={{ marginTop: 6 }}>{b.catatan}</p>}
                  {lihat === b.id && <RingkasanTemplate t={b.isi} validasi={v} />}
                  {ujiIni && <div style={{ marginTop: 12 }}><HasilUjiEkstrem hasil={ujiIni} izinkanTanpaPdf={izinkanTanpaPdf} /></div>}
                </div>
              );
            })}
          </div>
        </Kartu>
      ))}
    </div>
  );
}

function RingkasanTemplate({ t, validasi }) {
  const karakter = t.instrumen?.karakter ?? [];
  const sumber = t.sumber ?? {};
  return (
    <div className={c.tumpukRapat} style={{ marginTop: 12 }}>
      {validasi.galat.length > 0 && <Pesan nada="bahaya" judul="Galat validasi"><DaftarIsu isu={validasi.galat} /></Pesan>}
      {validasi.peringatan.length > 0 && <Pesan nada="peringatan"><DaftarIsu isu={validasi.peringatan} /></Pesan>}
      <div className={c.grid3}>
        <div><p className={c.label}>Jalur sumber</p><p>{(sumber.jalur ?? []).join(", ")}</p></div>
        <div><p className={c.label}>Jenjang</p><p>{sumber.jenjang?.cara} · {(sumber.jenjang?.pola ?? []).join("  ")}</p></div>
        <div><p className={c.label}>Kelengkapan / tindak lanjut</p><p>{sumber.kelengkapan?.jalur} / {sumber.tindak_lanjut?.jalur}, {t.tindak_lanjut?.jumlah_tahap} tahap</p></div>
        <div><p className={c.label}>Skala</p><p>{t.skala?.jenis}: {(t.skala?.tingkat ?? []).map((x) => x.label).join(", ")}</p></div>
        <div><p className={c.label}>Sidik formula</p><p>{Object.keys(t.sidik_formula?.kolom ?? {}).length} kolom, {(t.sidik_formula?.tabel_acuan ?? []).length} tabel acuan</p></div>
        <div><p className={c.label}>Judul</p><p>{t.tampilan?.judul_pdf} / {t.tampilan?.judul_web}</p></div>
      </div>
      <div className={c.gulir}>
        <table className={c.tabel}>
          <thead><tr><th>Karakter</th><th>Indikator</th></tr></thead>
          <tbody>
            {karakter.map((k) => (
              <tr key={k.kode}><td className={c.tebal}>{k.kode} {k.nama}</td><td>{k.indikator.map((i) => `${i.kode}: ${i.teks}`).join(" · ")}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
