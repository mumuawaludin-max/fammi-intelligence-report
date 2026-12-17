// Layar Penarikan Periode (arsitektur 7.1 sampai 7.4): daftar periode sekolah, lalu alur
// sumber -> kelengkapan -> validasi -> identitas -> pratinjau -> simpan draf -> terbit.
// Semua langkah sebelum "Simpan draf" hanya bekerja di memori browser.

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowCounterClockwise, Plus } from "@phosphor-icons/react";
import { useNir } from "./konteks.js";
import { useSekolah } from "./useSekolah.js";
import { muatPeriode, muatTemplate, pastikan } from "./data.js";
import { POLA_KODE_PERIODE, labelDariKode, namaPeriode, penghalangLabelPeriode, penghalangTemplatePeriode, peringatanLabelPeriode, pesanGalatNir, pilihanTemplatePeriode, tanggalAcuanDariKode, templateAwalPeriode, usulanPeriode } from "./alat.js";
import PemilihSekolah from "./PemilihSekolah.jsx";
import PeriodeSumber from "./PeriodeSumber.jsx";
import PeriodeKelengkapan from "./PeriodeKelengkapan.jsx";
import PeriodeValidasi from "./PeriodeValidasi.jsx";
import PeriodeIdentitas from "./PeriodeIdentitas.jsx";
import PeriodePratinjau from "./PeriodePratinjau.jsx";
import PeriodeSimpan from "./PeriodeSimpan.jsx";
import PeriodeTerbit from "./PeriodeTerbit.jsx";
import { ChipStatus, Isian, Kartu, Kosong, Pesan, PilihBidang } from "./ui.jsx";
import c from "./nirCms.module.css";

const LANGKAH = [
  { id: "sumber", label: "Sumber" },
  { id: "kelengkapan", label: "Kelengkapan" },
  { id: "validasi", label: "Validasi" },
  { id: "identitas", label: "Identitas" },
  { id: "pratinjau", label: "Pratinjau" },
  { id: "simpan", label: "Simpan draf" },
  { id: "terbit", label: "Terbitkan" },
];

export default function LayarPeriode() {
  const { klien, beriTahu, tanya, sekolahId, bolehPindah } = useNir();
  const { sekolah, ulang: ulangSekolah } = useSekolah();
  const [dataPeriode, setDataPeriode] = useState({ sekolahId: "", daftar: null });
  const [template, setTemplate] = useState(null);
  const [muatKe, setMuatKe] = useState(0);
  const [alurMentah, setAlur] = useState(null);

  const kini = useMemo(() => (sekolah ?? []).find((s) => s.id === sekolahId) ?? null, [sekolah, sekolahId]);
  const ulang = useCallback(() => setMuatKe((x) => x + 1), []);

  // Alur dan daftar periode milik satu sekolah; ganti sekolah otomatis menutupnya.
  const alur = alurMentah?.sekolahId === sekolahId ? alurMentah : null;
  const periode = dataPeriode.sekolahId === sekolahId ? dataPeriode.daftar : null;

  useEffect(() => {
    let batal = false;
    if (!sekolahId) return undefined;
    muatPeriode(klien, sekolahId)
      .then((p) => { if (!batal) setDataPeriode({ sekolahId, daftar: p }); })
      .catch((e) => { if (!batal) { setDataPeriode({ sekolahId, daftar: [] }); beriTahu(pesanGalatNir(e), "bahaya"); } });
    return () => { batal = true; };
  }, [klien, beriTahu, sekolahId, muatKe]);

  useEffect(() => {
    let batal = false;
    muatTemplate(klien).then((t) => { if (!batal) setTemplate(t); }).catch((e) => beriTahu(pesanGalatNir(e), "bahaya"));
    return () => { batal = true; };
  }, [klien, beriTahu]);

  // Template bawaan sekolah (nir_sekolah), hanya untuk peringatan dan pilihan awal.
  const tpl = useMemo(() => {
    if (!kini?.nir || !template) return null;
    return template.find((t) => t.kode === kini.nir.template_kode && Number(t.versi) === Number(kini.nir.template_versi)) ?? null;
  }, [kini, template]);

  // Template ditetapkan per periode: sekolah dengan dua rubrik menarik tiap rubrik sebagai
  // periode sendiri (mis. 2026-11-kbtka dan 2026-11-tkb).
  const pilihanTpl = useMemo(
    () => pilihanTemplatePeriode({ daftarTemplate: template ?? [], nirSekolah: kini?.nir ?? null, daftarPeriode: periode ?? [] }),
    [template, kini, periode],
  );

  function mulaiAlur(dari) {
    const usul = usulanPeriode(new Date(), periode ?? []);
    setAlur({
      sekolahId,
      langkah: "sumber",
      templateKunci: templateAwalPeriode(pilihanTpl, dari),
      kode: dari?.kode ?? usul.kode,
      label: dari?.label ?? usul.label,
      tanggal_acuan: dari?.tanggal_acuan ?? usul.tanggal_acuan,
      // Label ikut kode selama admin belum menyuntingnya sendiri.
      labelManual: !!dari,
      periodeLama: dari ?? null,
    });
  }

  // Label yang sudah terbawa ke kelengkapan ikut berubah bila belum disunting di sana.
  const setelLabel = (a, label) => ({
    label,
    kelengkapan: a.kelengkapan && a.kelengkapan.periode?.label === a.label
      ? { ...a.kelengkapan, periode: { ...a.kelengkapan.periode, label } }
      : a.kelengkapan,
  });

  function ubahKode(v) {
    const kode = v.trim();
    setAlur((a) => ({
      ...a,
      kode,
      tanggal_acuan: tanggalAcuanDariKode(kode) ?? a.tanggal_acuan,
      ...(a.labelManual ? {} : setelLabel(a, labelDariKode(kode) ?? a.label)),
    }));
  }

  function ubahLabel(v) {
    setAlur((a) => ({ ...a, ...setelLabel(a, v), labelManual: v.trim() !== "" && v.trim() !== labelDariKode(a.kode) }));
  }

  async function tarikTerbit(p) {
    const ok = await tanya({
      judul: `Tarik terbit ${p.label} (${p.kode})?`,
      isi: "Periode kembali menjadi draf. Wali kelas dan orang tua tidak bisa membuka rapor periode ini sampai diterbitkan lagi. Tautan dan akun tidak berubah.",
      aksi: "Tarik terbit",
      bahaya: true,
    });
    if (!ok) return;
    try {
      await pastikan(klien.rpc("nir_tarik_terbit", { p_periode: p.id }));
      beriTahu(`${p.label} (${p.kode}) kembali menjadi draf.`, "aman");
      ulang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  const ubah = (patch) => setAlur((a) => ({ ...a, ...patch }));
  // Ganti template membuang semua hasil langkah sesudah Sumber.
  const gantiTemplate = (kunci) => setAlur((a) => (a.templateKunci === kunci ? a
    : { ...a, templateKunci: kunci, sumber: null, kelengkapan: null, dataset: null, validasiLolos: false, identitas: null, keputusan: null, draf: null, langkah: "sumber" }));
  const tplAlur = alur ? pilihanTpl.find((x) => x.kunci === alur.templateKunci)?.template ?? null : null;
  const ke = (langkah) => setAlur((a) => ({ ...a, langkah }));
  const indeks = alur ? LANGKAH.findIndex((l) => l.id === alur.langkah) : -1;
  // Langkah yang boleh dibuka: yang datanya sudah ada.
  const terbuka = (id) => {
    if (!alur) return false;
    if (!tplAlur && id !== "terbit") return false;
    switch (id) {
      case "sumber": return true;
      case "kelengkapan": return !!alur.sumber;
      case "validasi": return !!alur.kelengkapan;
      case "identitas": return !!alur.dataset && alur.validasiLolos;
      case "pratinjau": return !!alur.keputusan;
      case "simpan": return !!alur.keputusan;
      case "terbit": return !!alur.draf;
      default: return false;
    }
  };
  const periodeSama = alur && (periode ?? []).find((p) => p.kode === alur.kode);
  const peringatanLabel = alur ? peringatanLabelPeriode({ kode: alur.kode, label: alur.label }) : [];
  const labelKembar = alur ? penghalangLabelPeriode({ kode: alur.kode, label: alur.label, daftar: periode ?? [] }) : null;
  const templateBentrok = alur ? penghalangTemplatePeriode({ kode: alur.kode, template: tplAlur, daftar: periode ?? [] }) : null;
  const kodeSah = alur && POLA_KODE_PERIODE.test(alur.kode) && alur.label?.trim() && !labelKembar && !templateBentrok;

  return (
    <div className={c.tumpuk}>
      <PemilihSekolah sekolah={sekolah} hanyaTerpasang />
      {kini?.nir && !kini.modulAktif && <Pesan nada="peringatan">Modul Rapor Karakter sekolah ini nonaktif. Draf tetap bisa disimpan, tetapi terbit ditolak sampai modul diaktifkan di layar Sekolah.</Pesan>}
      {kini?.nir && template && !tpl && <Pesan nada="bahaya">Template {kini.nir.template_kode} v{kini.nir.template_versi} tidak ditemukan.</Pesan>}
      {kini?.nir && tpl && tpl.status !== "aktif" && <Pesan nada="peringatan">Template bawaan sekolah ini berstatus {tpl.status}. Pilih template aktif saat menarik periode, atau ganti bawaannya di layar Sekolah.</Pesan>}
      {kini?.nir && template && pilihanTpl.length === 0 && <Pesan nada="bahaya">Belum ada template aktif. Aktifkan template di layar Template Laporan sebelum menarik periode.</Pesan>}

      {kini?.nir && !alur && (
        <Kartu
          judul="Periode"
          sub="Periode terbit bisa ditarik kembali menjadi draf untuk dikoreksi."
          aksi={<button type="button" className={c.tombolUtama} onClick={() => mulaiAlur(null)} disabled={pilihanTpl.length === 0}><Plus size={16} weight="bold" aria-hidden="true" /> Tarik periode baru</button>}
        >
          {periode == null && <p className={c.redup}>Memuat periode...</p>}
          {periode?.length === 0 && <Kosong>Belum ada periode untuk sekolah ini.</Kosong>}
          {periode?.length > 0 && (
            <div className={c.gulir}>
              <table className={c.tabel}>
                <thead><tr><th>Kode</th><th>Label</th><th>Status</th><th>Template</th><th>Kelas</th><th>Siswa</th><th /></tr></thead>
                <tbody>
                  {periode.map((p) => (
                    <tr key={p.id}>
                      <td className={c.mono}>{p.kode}</td>
                      <td className={c.tebal}>{p.label}</td>
                      <td><ChipStatus status={p.status} />{p.status === "draf" && !p.draf_lengkap && <span className={c.kecil}> belum lengkap</span>}</td>
                      <td className={c.mono}>{p.template_kode} v{p.template_versi}</td>
                      <td className={c.angka}>{p.jumlah_kelas ?? ""}</td>
                      <td className={c.angka}>{p.jumlah_siswa ?? ""}</td>
                      <td>
                        <div className={c.baris}>
                          {p.status === "draf" && <button type="button" className={`${c.tombolLembut} ${c.kecilTombol}`} aria-label={`Tarik ulang ${namaPeriode(p)}`} onClick={() => mulaiAlur(p)}>Tarik ulang</button>}
                          {p.status === "draf" && p.draf_lengkap && <button type="button" className={`${c.tombolUtama} ${c.kecilTombol}`} aria-label={`Terbitkan ${namaPeriode(p)}`} onClick={() => setAlur({ sekolahId, langkah: "terbit", kode: p.kode, label: p.label, tanggal_acuan: p.tanggal_acuan, periodeLama: p, draf: { periode_id: p.id, jumlah_kelas: p.jumlah_kelas, jumlah_siswa: p.jumlah_siswa } })}>Terbitkan</button>}
                          {p.status === "terbit" && <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label={`Tarik terbit ${namaPeriode(p)}`} onClick={() => tarikTerbit(p)}><ArrowCounterClockwise size={14} aria-hidden="true" /> Tarik terbit</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Kartu>
      )}

      {/* Langkah Terbitkan tidak memakai template, jadi tetap terbuka walau templatenya sudah diarsipkan. */}
      {alur && kini?.nir && (tplAlur || alur.langkah === "terbit") && (
        <Kartu
          judul={alur.label ? `Periode ${alur.label} (${alur.kode})` : `Periode ${alur.kode}`}
          sub={tplAlur ? `${kini.nama} · template ${tplAlur.kode} v${tplAlur.versi}` : kini.nama}
          aksi={<button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} onClick={async () => { if (!(await bolehPindah())) return; setAlur(null); ulang(); }}>Kembali ke daftar</button>}
        >
          <div className={c.langkahBaris} role="tablist" aria-label="Langkah penarikan">
            {LANGKAH.map((l, i) => (
              <button key={l.id} type="button" role="tab" aria-selected={l.id === alur.langkah} className={c.langkah} data-status={l.id === alur.langkah ? "aktif" : i < indeks ? "selesai" : undefined} disabled={!terbuka(l.id)} onClick={() => ke(l.id)}>
                <span className={c.langkahNomor}>{i + 1}</span>{l.label}
              </button>
            ))}
          </div>

          {alur.langkah === "sumber" && (
            <div className={c.tumpuk}>
              {pilihanTpl.length > 1 && (
                <PilihBidang
                  label="Template"
                  bantu="Sekolah dengan lebih dari satu rubrik menarik tiap rubrik sebagai periode sendiri, dengan kode berakhiran."
                  judul={tplAlur.nama}
                  nilai={alur.templateKunci}
                  pilihan={pilihanTpl.map((x) => ({
                    nilai: x.kunci,
                    label: `${x.template.kode} v${x.template.versi}`,
                    keterangan: [x.bawaan ? "Bawaan sekolah" : x.pernah ? "Pernah dipakai sekolah ini" : null, x.template.nama].filter(Boolean).join(" · "),
                  }))}
                  onUbah={gantiTemplate}
                />
              )}
              <div className={c.grid3}>
                <Isian label="Kode periode" bantu="Format TTTT-BB, mis. 2026-11. Kode yang sama menimpa draf lama." nilai={alur.kode} onUbah={ubahKode} disabled={!!alur.periodeLama} />
                <Isian label="Label periode" bantu={alur.labelManual ? "Disunting manual." : "Mengikuti kode periode."} nilai={alur.label} onUbah={ubahLabel} />
                <Isian label="Tanggal acuan" tipe="date" nilai={alur.tanggal_acuan} onUbah={(v) => ubah({ tanggal_acuan: v })} />
              </div>
              {templateBentrok && <Pesan nada="bahaya" judul="Kode periode bentrok">{templateBentrok}</Pesan>}
              {labelKembar && <Pesan nada="bahaya" judul="Label periode kembar">{labelKembar}</Pesan>}
              {peringatanLabel.length > 0 && <Pesan nada="peringatan" judul="Periksa label periode">{peringatanLabel.join(" ")}</Pesan>}
              {periodeSama?.status === "terbit" && <Pesan nada="bahaya">Periode {alur.kode} sudah terbit. Tarik terbit dulu dari daftar, atau pakai kode lain.</Pesan>}
              {periodeSama?.status === "draf" && !alur.periodeLama && !templateBentrok && <Pesan nada="peringatan">Draf {alur.kode} sudah ada. Simpan draf nanti akan menimpanya.</Pesan>}
              {kodeSah && periodeSama?.status !== "terbit" ? (
                <PeriodeSumber key={alur.templateKunci} template={tplAlur.isi} alur={alur} onSelesai={(sumber) => ubah({ sumber, kelengkapan: null, dataset: null, keputusan: null, draf: null, langkah: "kelengkapan" })} />
              ) : (
                <p className={c.redup}>Isi kode dan label periode yang sah untuk lanjut.</p>
              )}
            </div>
          )}
          {alur.langkah === "kelengkapan" && (
            <PeriodeKelengkapan template={tplAlur.isi} sekolah={kini} alur={alur} daftarPeriode={periode ?? []} onSimpanBawaan={ulangSekolah}
              onSelesai={(kelengkapan, tanpaGelar) => ubah({ kelengkapan, tanpaGelar, dataset: null, keputusan: null, draf: null, langkah: "validasi" })} />
          )}
          {alur.langkah === "validasi" && (
            <PeriodeValidasi template={tplAlur.isi} sekolah={kini} alur={alur} ubah={ubah}
              onSelesai={() => ubah({ keputusan: null, draf: null, langkah: "identitas" })} />
          )}
          {alur.langkah === "identitas" && (
            <PeriodeIdentitas template={tplAlur.isi} alur={alur} ubah={ubah}
              onSelesai={(keputusan) => ubah({ keputusan, draf: null, langkah: "pratinjau" })} />
          )}
          {alur.langkah === "pratinjau" && (
            <PeriodePratinjau template={tplAlur.isi} sekolah={kini} alur={alur} ubah={ubah} onSelesai={() => ke("simpan")} />
          )}
          {alur.langkah === "simpan" && (
            <PeriodeSimpan template={tplAlur.isi} sekolah={kini} alur={alur} daftarPeriode={periode ?? []} onSelesai={(draf) => { setAlur((a) => ({ ...a, draf, langkah: "terbit", label: a.kelengkapan?.periode?.label || a.label })); ulang(); }} />
          )}
          {alur.langkah === "terbit" && (
            <PeriodeTerbit sekolah={kini} alur={alur} onSelesai={() => { setAlur(null); ulang(); ulangSekolah(); }} />
          )}
        </Kartu>
      )}
    </div>
  );
}
