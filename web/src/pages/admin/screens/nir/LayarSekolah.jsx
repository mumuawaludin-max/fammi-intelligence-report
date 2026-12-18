// Layar Pengaturan Sekolah (arsitektur 8.3): modul nir di school_modules, template dan versi,
// kode akun wali kelas, identitas tampil, logo (lewat admin-actions), dan isian bawaan periode
// termasuk wali kelas per kelas (sheet KELENGKAPAN atau diisi manual).
//
// Judul laporan dan pesan WhatsApp bawaan milik template (bukan per sekolah): diubah lewat versi
// template baru supaya sidik dan uji teks terpanjang tetap berlaku.

import { useEffect, useMemo, useState } from "react";
import { ChartLineUp, FloppyDisk, Plus, Power, Trash } from "@phosphor-icons/react";
import { bacaKelengkapan } from "../../../nir/lib/sumber.js";
import { kunciKelas } from "../../../nir/lib/kelas.js";
import { logoAman } from "../../../nir/bersama/tautan.js";
import { useNir } from "./konteks.js";
import { useSekolah } from "./useSekolah.js";
import { aturModul, detailGalatFungsi, muatTemplate, pastikan } from "./data.js";
import { POLA_KODE_AKUN, pesanGalatNir } from "./alat.js";
import { templateUntukKelengkapan } from "./pemetaan.js";
import { bukaBukuKerja, pilihSheet } from "./xlsx.js";
import PemilihSekolah from "./PemilihSekolah.jsx";
import { buangGelar, gabungSimpanan, kembalikanGelar } from "./gelar.js";
import { Chip, DaftarIsu, Isian, Kartu, Pesan, PilihanGelar, PilihBidang, Unggah } from "./ui.jsx";
import c from "./nirCms.module.css";

const KOSONG = { template_kode: "", template_versi: "", kode_akun: "", nama_tampil: "", singkatan: "", tempat: "", tanggal: "", kepala_sekolah: "", kelas: [], tanpa_gelar: false };

function formDari(sekolah) {
  const n = sekolah?.nir;
  if (!n) return { ...KOSONG, nama_tampil: sekolah?.nama ?? "" };
  const kb = n.kelengkapan_bawaan ?? {};
  return {
    template_kode: n.template_kode,
    template_versi: String(n.template_versi),
    kode_akun: n.kode_akun,
    nama_tampil: n.identitas?.nama_tampil ?? sekolah.nama ?? "",
    singkatan: n.identitas?.singkatan ?? "",
    tempat: kb.periode?.tempat ?? "",
    tanggal: kb.periode?.tanggal ?? "",
    kepala_sekolah: kb.periode?.kepala_sekolah ?? "",
    kelas: (kb.kelas ?? []).map((k) => ({ ...k })),
    tanpa_gelar: !!kb.tanpa_gelar,
  };
}

export default function LayarSekolah() {
  const { klien, beriTahu, tanya, sekolahId, berkasContoh } = useNir();
  const { sekolah, ulang } = useSekolah();
  const [template, setTemplate] = useState(null);
  const [form, setForm] = useState(KOSONG);
  const [galatSheet, setGalatSheet] = useState([]);
  const [sibuk, setSibuk] = useState("");
  const [simpananGelar, setSimpananGelar] = useState(null);

  const kini = useMemo(() => (sekolah ?? []).find((s) => s.id === sekolahId) ?? null, [sekolah, sekolahId]);

  useEffect(() => {
    let batal = false;
    muatTemplate(klien).then((d) => { if (!batal) setTemplate(d); }).catch((e) => beriTahu(pesanGalatNir(e), "bahaya"));
    return () => { batal = true; };
  }, [klien, beriTahu]);

  // Formulir diisi ulang setiap sekolah terpilih atau datanya berganti (state turunan dari prop,
  // diset saat render sesuai pola React, bukan lewat efek).
  // Kuncinya sekolah dan isi nir_sekolah, jadi memuat ulang daftar sekolah sesudah modul atau logo
  // diubah tidak menghapus isian yang belum disimpan.
  const tandaForm = `${kini?.id ?? ""}|${kini?.nir ? JSON.stringify(kini.nir) : ""}`;
  const [formUntuk, setFormUntuk] = useState(null);
  if (formUntuk !== tandaForm) {
    setFormUntuk(tandaForm);
    setForm(formDari(kini));
    setGalatSheet([]);
    setSimpananGelar(null);
  }

  const aktif = useMemo(() => (template ?? []).filter((t) => t.status === "aktif"), [template]);
  const kodeTemplate = useMemo(() => [...new Set(aktif.map((t) => t.kode))], [aktif]);
  const versiAktif = useMemo(() => aktif.filter((t) => t.kode === form.template_kode).sort((a, b) => b.versi - a.versi), [aktif, form.template_kode]);
  const terpilih = useMemo(() => aktif.find((t) => t.kode === form.template_kode && String(t.versi) === String(form.template_versi)) ?? null, [aktif, form]);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const kodeAkunDipakai = (sekolah ?? []).some((s) => s.id !== sekolahId && s.nir?.kode_akun === form.kode_akun);
  const galatForm = [];
  if (!form.template_kode || !form.template_versi) galatForm.push("Pilih template dan versi yang aktif.");
  if (!POLA_KODE_AKUN.test(form.kode_akun)) galatForm.push("Kode akun 2 sampai 12 huruf kecil atau angka, tanpa spasi.");
  if (kodeAkunDipakai) galatForm.push("Kode akun sudah dipakai sekolah lain.");
  if (!form.nama_tampil.trim()) galatForm.push("Nama tampil sekolah wajib diisi.");
  const kunciKembar = form.kelas.map((k) => k.kunci).filter((k, i, a) => k && a.indexOf(k) !== i);
  if (kunciKembar.length) galatForm.push(`Kelas ganda: ${[...new Set(kunciKembar)].join(", ")}.`);

  function ubahGelar(nilai) {
    const nama = { kepala: form.kepala_sekolah, kelas: form.kelas };
    let hasil;
    if (nilai) {
      hasil = buangGelar(nama);
      setSimpananGelar((s) => gabungSimpanan(s, hasil.simpanan));
    } else {
      hasil = kembalikanGelar(nama, simpananGelar);
    }
    setForm((f) => ({ ...f, tanpa_gelar: nilai, kepala_sekolah: hasil.kepala, kelas: hasil.kelas }));
  }

  async function ubahModul(nilai) {
    if (!nilai) {
      const ok = await tanya({ judul: "Matikan modul Rapor Karakter?", isi: "Wali kelas tidak bisa membuka dashboard dan terbit baru ditolak. Tautan orang tua yang sudah ada ikut tidak berlaku selama modul mati.", aksi: "Matikan", bahaya: true });
      if (!ok) return;
    }
    setSibuk("modul");
    try {
      await aturModul(klien, sekolahId, nilai);
      beriTahu(nilai ? "Modul Rapor Karakter aktif." : "Modul Rapor Karakter dimatikan.", "aman");
      ulang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  // Tren perkembangan di rapor web orang tua (20261218100000), disimpan langsung seperti sakelar
  // modul. Untuk sekolah yang gurunya menilai tiap bulan.
  async function ubahTren(nilai) {
    setSibuk("tren");
    try {
      await pastikan(klien.from("nir_sekolah").update({ tren_perkembangan: nilai }).eq("school_id", sekolahId));
      beriTahu(nilai ? "Tren perkembangan tampil di rapor orang tua." : "Tren perkembangan disembunyikan.", "aman");
      ulang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  async function unggahLogo(berkas) {
    if (berkas.type !== "image/png") return beriTahu("Logo wajib berkas PNG.", "bahaya");
    if (berkas.size > 512 * 1024) return beriTahu("Logo paling besar 512 KB.", "bahaya");
    const dataUrl = await new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = gagal; r.readAsDataURL(berkas); });
    setSibuk("logo");
    const { error } = await klien.functions.invoke("admin-actions", { body: { action: "edit-school", schoolId: sekolahId, logoBase64: dataUrl } });
    setSibuk("");
    if (error) return beriTahu(await detailGalatFungsi(error, "Logo gagal diunggah."), "bahaya");
    beriTahu("Logo tersimpan. Periode baru memakai logo ini; periode lama tetap memakai logo saat drafnya dibuat.", "aman");
    ulang();
  }

  async function bacaSheet(buffer) {
    if (!terpilih) return beriTahu("Pilih template dulu; nama kolom sheet dibaca dari template.", "bahaya");
    try {
      const t = templateUntukKelengkapan(terpilih.isi);
      const bk = await bukaBukuKerja(buffer);
      const nama = pilihSheet(bk.sheet, t.sumber.kelengkapan.sheet);
      const dibaca = bacaKelengkapan(bk.baris(nama) ?? [], t);
      const galat = dibaca.galat;
      let kelengkapan = dibaca.kelengkapan;
      if (form.tanpa_gelar) {
        const b = buangGelar({ kepala: kelengkapan.periode.kepala_sekolah, kelas: kelengkapan.kelas });
        setSimpananGelar((s) => gabungSimpanan(s, b.simpanan));
        kelengkapan = { ...kelengkapan, periode: { ...kelengkapan.periode, kepala_sekolah: b.kepala }, kelas: b.kelas };
      }
      setGalatSheet(galat);
      setForm((f) => ({
        ...f,
        tempat: kelengkapan.periode.tempat || f.tempat,
        tanggal: kelengkapan.periode.tanggal || f.tanggal,
        kepala_sekolah: kelengkapan.periode.kepala_sekolah || f.kepala_sekolah,
        kelas: kelengkapan.kelas,
      }));
      beriTahu(`Sheet ${nama}: ${kelengkapan.kelas.length} kelas terbaca${galat.length ? `, ${galat.length} galat` : ""}.`, galat.length ? "bahaya" : "aman");
    } catch (e) {
      beriTahu(`Sheet tidak terbaca: ${e?.message ?? e}`, "bahaya");
    }
  }

  async function simpan() {
    if (galatForm.length) return beriTahu(galatForm[0], "bahaya");
    const aturanKelas = terpilih?.isi?.sumber?.kelas;
    const kelas = form.kelas
      .filter((k) => k.label.trim())
      .map((k) => ({ kunci: k.kunci || kunciKelas(k.label, aturanKelas), label: k.label.trim(), wali_kelas: k.wali_kelas.trim() }));
    const baris = {
      school_id: sekolahId,
      template_kode: form.template_kode,
      template_versi: Number(form.template_versi),
      kode_akun: form.kode_akun,
      identitas: { nama_tampil: form.nama_tampil.trim(), ...(form.singkatan.trim() ? { singkatan: form.singkatan.trim() } : {}) },
      kelengkapan_bawaan: {
        periode: { tempat: form.tempat.trim(), tanggal: form.tanggal.trim(), kepala_sekolah: form.kepala_sekolah.trim() },
        kelas,
        ...(form.tanpa_gelar ? { tanpa_gelar: true } : {}),
      },
    };
    setSibuk("simpan");
    try {
      if (kini?.nir) {
        const { school_id: _s, ...ubah } = baris;
        await pastikan(klien.from("nir_sekolah").update(ubah).eq("school_id", sekolahId));
      } else {
        await pastikan(klien.from("nir_sekolah").insert(baris));
      }
      beriTahu("Pengaturan sekolah tersimpan.", "aman");
      ulang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  const ubahKelas = (i, kunci, nilai) => setForm((f) => ({ ...f, kelas: f.kelas.map((k, j) => (j === i ? { ...k, [kunci]: nilai, ...(kunci === "label" ? { kunci: kunciKelas(nilai, terpilih?.isi?.sumber?.kelas) } : {}) } : k)) }));
  const logo = logoAman(kini?.logo_url);

  return (
    <div className={c.tumpuk}>
      <PemilihSekolah sekolah={sekolah} />
      {kini && (
        <div className={c.duaKolom}>
          <div className={c.tumpuk}>
            <Kartu judul="Template dan akun" sub="Hanya versi template berstatus aktif yang bisa dipilih.">
              <div className={c.grid2}>
                <PilihBidang label="Template" judul={aktif.find((t) => t.kode === form.template_kode)?.nama} nilai={form.template_kode} pilihan={[{ nilai: "", label: "(pilih template)" }, ...kodeTemplate.map((k) => ({ nilai: k, label: k, keterangan: aktif.find((t) => t.kode === k)?.nama }))]} onUbah={(v) => setForm((f) => ({ ...f, template_kode: v, template_versi: String(aktif.filter((t) => t.kode === v).sort((a, b) => b.versi - a.versi)[0]?.versi ?? "") }))} />
                <PilihBidang label="Versi" nilai={form.template_versi} pilihan={versiAktif.length ? versiAktif.map((t) => ({ nilai: String(t.versi), label: `v${t.versi}`, keterangan: t.catatan ?? undefined })) : [{ nilai: "", label: "(tidak ada versi aktif)" }]} onUbah={set("template_versi")} />
                <Isian label="Kode akun wali kelas" bantu={`Username wali kelas: ${form.kode_akun || "kode"}.nama-wali-kelas`} nilai={form.kode_akun} onUbah={(v) => set("kode_akun")(v.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12))} disabled={!!kini.nir} />
              </div>
              {kini.nir && <p className={c.kecil} style={{ marginTop: 8 }}>Kode akun dikunci setelah tersimpan supaya username wali kelas tidak berubah.</p>}
            </Kartu>
            <Kartu judul="Identitas" sub="Tampil di kepala PDF dan rapor web. Disalin ke periode saat draf dibuat.">
              <div className={c.grid2}>
                <Isian label="Nama tampil sekolah" nilai={form.nama_tampil} onUbah={set("nama_tampil")} />
                <Isian label="Singkatan (opsional)" nilai={form.singkatan} onUbah={set("singkatan")} />
              </div>
              {terpilih && (
                <div className={c.grid2} style={{ marginTop: 12 }}>
                  <div><p className={c.label}>Judul laporan (dari template)</p><p>{terpilih.isi.tampilan?.judul_pdf} / {terpilih.isi.tampilan?.judul_web}</p></div>
                  <div><p className={c.label}>Pesan WhatsApp bawaan (dari template)</p><p className={c.kecil} style={{ whiteSpace: "pre-wrap" }}>{terpilih.isi.tampilan?.pesan_wa_bawaan}</p></div>
                </div>
              )}
              <p className={c.kecil} style={{ marginTop: 8 }}>Judul dan pesan WhatsApp diubah lewat versi template baru, supaya uji teks terpanjang ikut dijalankan ulang.</p>
            </Kartu>
            <Kartu judul="Isian bawaan periode" sub="Mengisi formulir periode baru. Bisa diubah lagi saat menarik periode.">
              <div className={c.grid3}>
                <Isian label="Kota (tempat tanda tangan)" nilai={form.tempat} onUbah={set("tempat")} />
                <Isian label="Tanggal tanda tangan" nilai={form.tanggal} onUbah={set("tanggal")} placeholder="mis. 5 Desember 2026" />
                <Isian label="Kepala sekolah" nilai={form.kepala_sekolah} onUbah={set("kepala_sekolah")} />
              </div>
              <div style={{ marginTop: 12 }}>
                <PilihanGelar tanpaGelar={form.tanpa_gelar} onUbah={ubahGelar}
                  catatan="Pilihan ini tersimpan untuk sekolah: sheet wali kelas berikutnya ikut dibaca dengan pilihan yang sama." />
              </div>
            </Kartu>
            <Kartu
              judul="Wali kelas per kelas"
              sub={`${form.kelas.length} kelas. Unggah sheet KELENGKAPAN atau isi manual.`}
              aksi={berkasContoh?.kelengkapanXlsx && <button type="button" className={`${c.tombolLembut} ${c.kecilTombol}`} onClick={() => bacaSheet(berkasContoh.kelengkapanXlsx)}>Pakai berkas pratinjau</button>}
            >
              <div className={c.tumpuk}>
                <Unggah judul="Unggah sheet KELENGKAPAN (.xlsx)" keterangan={terpilih ? `Sheet ${templateUntukKelengkapan(terpilih.isi).sumber.kelengkapan.sheet}, kolom ${Object.values(templateUntukKelengkapan(terpilih.isi).sumber.kelengkapan.kolom).join(", ")}` : "Pilih template dulu."} terima=".xlsx,.xls" onBerkas={async (b) => bacaSheet(await b.arrayBuffer())} />
                {galatSheet.length > 0 && <Pesan nada="bahaya" judul="Sheet punya galat"><DaftarIsu isu={galatSheet} /></Pesan>}
                <div className={c.gulir}>
                  <table className={`${c.tabel} ${c.tabelKartu}`}>
                    <thead><tr><th>Kelas</th><th>Kunci</th><th>Wali kelas</th><th><span className={c.sr}>Hapus</span></th></tr></thead>
                    <tbody>
                      {form.kelas.map((k, i) => (
                        <tr key={i}>
                          <td data-label="Kelas" data-sel="utama"><input className={`${c.isian} ${c.isianKecil}`} aria-label={`Label kelas ${k.kunci || `baris ${i + 1}`}`} value={k.label} onChange={(e) => ubahKelas(i, "label", e.target.value)} /></td>
                          <td className={c.mono} data-label="Kunci">{k.kunci || <span className={c.redup}>dibentuk dari label</span>}</td>
                          <td data-label="Wali kelas"><input className={`${c.isian} ${c.isianKecil}`} aria-label={`Wali kelas ${k.kunci || `baris ${i + 1}`}`} placeholder="Nama, gelar; nama kedua bila dua wali kelas" value={k.wali_kelas} onChange={(e) => ubahKelas(i, "wali_kelas", e.target.value)} /></td>
                          <td data-sel="aksi"><button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label={`Hapus kelas ${k.label || i + 1}`} onClick={() => setForm((f) => ({ ...f, kelas: f.kelas.filter((_, j) => j !== i) }))}><Trash size={14} aria-hidden="true" /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button type="button" className={c.tombolLembut} style={{ alignSelf: "flex-start" }} onClick={() => setForm((f) => ({ ...f, kelas: [...f.kelas, { kunci: "", label: "", wali_kelas: "" }] }))}>
                  <Plus size={16} weight="bold" aria-hidden="true" /> Tambah kelas
                </button>
              </div>
            </Kartu>
          </div>
          <aside className={c.panelLekat}>
            <Kartu judul="Modul">
              <div className={c.tumpukRapat}>
                <Chip nada={kini.modulAktif ? "aman" : "bahaya"}>{kini.modulAktif ? "Rapor Karakter aktif" : "Rapor Karakter nonaktif"}</Chip>
                <button type="button" className={kini.modulAktif ? c.tombolAbu : c.tombolLembut} onClick={() => ubahModul(!kini.modulAktif)} disabled={sibuk === "modul"}>
                  <Power size={16} weight="bold" aria-hidden="true" /> {kini.modulAktif ? "Matikan modul" : "Aktifkan modul"}
                </button>
              </div>
            </Kartu>
            {kini.nir && (
              <Kartu judul="Tren perkembangan" sub="Grafik bulan ke bulan di rapor web orang tua. Rencana tindak lanjut hanya untuk bulan terakhir.">
                <div className={c.tumpukRapat}>
                  <Chip nada={kini.nir.tren_perkembangan ? "aman" : undefined}>{kini.nir.tren_perkembangan ? "Tampil" : "Tidak tampil"}</Chip>
                  <button type="button" className={kini.nir.tren_perkembangan ? c.tombolAbu : c.tombolLembut} onClick={() => ubahTren(!kini.nir.tren_perkembangan)} disabled={sibuk === "tren"}>
                    <ChartLineUp size={16} weight="bold" aria-hidden="true" /> {kini.nir.tren_perkembangan ? "Sembunyikan tren" : "Tampilkan tren"}
                  </button>
                </div>
              </Kartu>
            )}
            <Kartu judul="Logo">
              <div className={c.tumpukRapat}>
                {logo ? <img src={logo} alt={`Logo ${kini.nama}`} style={{ width: 72, height: 72, objectFit: "contain" }} /> : <Chip nada="bahaya">Belum ada logo. Wajib sebelum simpan draf periode.</Chip>}
                <Unggah judul={sibuk === "logo" ? "Mengunggah..." : "Ganti logo (PNG)"} terima="image/png" onBerkas={unggahLogo} />
              </div>
            </Kartu>
            <Kartu judul="Simpan">
              <div className={c.tumpukRapat}>
                {galatForm.map((g) => <Pesan key={g} nada="peringatan">{g}</Pesan>)}
                <button type="button" className={c.tombolUtama} onClick={simpan} disabled={sibuk === "simpan" || galatForm.length > 0}>
                  <FloppyDisk size={16} weight="bold" aria-hidden="true" /> {sibuk === "simpan" ? "Menyimpan..." : kini.nir ? "Simpan perubahan" : "Simpan pengaturan"}
                </button>
              </div>
            </Kartu>
          </aside>
        </div>
      )}
    </div>
  );
}
