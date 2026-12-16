// Langkah Sumber (7.1 langkah 2): pilih folder Superhuman dan cocokkan dokumen ke jenjang, atau
// unggah CSV per jenjang. Struktur dan sidik dibaca dulu, validasiPenarikan dijalankan sebelum
// baris ditarik, baru kemudian tarik-baris untuk kolom yang dipetakan saja. Hanya membaca.

import { useCallback, useEffect, useMemo, useState } from "react";
import { CloudArrowDown, FileCsv, Trash } from "@phosphor-icons/react";
import { sumberDokumenCsv } from "../../../nir/lib/csv.js";
import { jenjangDokumen, validasiPenarikan } from "../../../nir/lib/validasi.js";
import { daftarDokumen, daftarFolder, sidikFormulaDokumen, strukturDokumen, tarikSemuaBaris } from "../../../nir/lib/superhuman/klien.js";
import { keSumberDokumen, kolomUntukTarik, permintaanSidik, pilihTabelSiswa } from "../../../nir/lib/superhuman/bentukSumber.js";
import { useNir } from "./konteks.js";
import { cocokkanDokumenJenjang, petunjukUntukJenjang, urutanJenjang } from "./alat.js";
import { Chip, DaftarIsu, PilihBidang, Pesan, Unggah } from "./ui.jsx";
import { Pilih } from "../katalogBuku/Pilih";
import c from "./nirCms.module.css";

/** Pilihan jenjang untuk koreksi manual. */
function pilihanJenjang(template, terdeteksi) {
  const urut = urutanJenjang(template) ?? [];
  const semua = [...new Set([...urut, ...terdeteksi.filter(Boolean)])];
  return [{ nilai: "", label: "(tidak terbaca)" }, ...semua.map((j) => ({ nilai: j, label: `Jenjang ${j}` }))];
}

export default function PeriodeSumber({ template, onSelesai }) {
  const { klien, beriTahu, berkasContoh } = useNir();
  const jalurTemplate = template.sumber?.jalur ?? ["csv"];
  const [jalur, setJalur] = useState(jalurTemplate.includes("superhuman") ? "superhuman" : "csv");
  const caraDokumen = template.sumber?.jenjang?.cara === "dokumen";
  const pola = useMemo(() => template.sumber?.jenjang?.pola ?? [], [template]);

  // ── Superhuman ──
  const [folder, setFolder] = useState(null);
  const [folderId, setFolderId] = useState("");
  const [dokumen, setDokumen] = useState(null);
  const [kemajuan, setKemajuan] = useState("");
  const [galat, setGalat] = useState([]);

  useEffect(() => {
    if (jalur !== "superhuman" || folder != null) return undefined;
    let batal = false;
    daftarFolder(klien).then((r) => {
      if (batal) return;
      if (!r.ok) beriTahu(r.pesan, "bahaya");
      setFolder(r.ok ? r.folder : []);
    });
    return () => { batal = true; };
  }, [jalur, folder, klien, beriTahu]);

  async function pilihFolder(id) {
    setFolderId(id);
    setDokumen(null);
    if (!id) return;
    const r = await daftarDokumen(klien, id);
    if (!r.ok) return beriTahu(r.pesan, "bahaya");
    setDokumen(cocokkanDokumenJenjang(r.dokumen, template).map((d) => ({ ...d, jenjangAsli: d.jenjang, pakai: !caraDokumen || !!d.jenjang })));
  }

  async function tarikSuperhuman() {
    const dipakai = (dokumen ?? []).filter((d) => d.pakai);
    if (!dipakai.length) return beriTahu("Pilih minimal satu dokumen.", "bahaya");
    if (caraDokumen && dipakai.some((d) => !d.jenjang)) return beriTahu("Setiap dokumen yang dipakai wajib punya jenjang.", "bahaya");
    setGalat([]);
    const hasil = [];
    try {
      // Tahap 1: struktur dan sidik semua dokumen, lalu validasi sebelum menarik baris.
      for (const [i, d] of dipakai.entries()) {
        setKemajuan(`Membaca struktur ${i + 1} dari ${dipakai.length}: ${d.judul}`);
        const s = await strukturDokumen(klien, d.id);
        if (!s.ok) throw new Error(`${d.judul}: ${s.pesan}`);
        const struktur = { dokumen: s.dokumen, tabel: s.tabel };
        const tabel = pilihTabelSiswa(struktur, template)?.tabel;
        if (!tabel) throw new Error(`${d.judul}: tabel siswa template tidak ditemukan. Periksa pemetaan template.`);
        setKemajuan(`Merekam sidik formula ${i + 1} dari ${dipakai.length}`);
        const req = permintaanSidik(template, tabel.id);
        const sidik = req.kolom_ids.length ? await sidikFormulaDokumen(klien, { dokumen_id: d.id, ...req }) : null;
        if (sidik && !sidik.ok) throw new Error(`${d.judul}: ${sidik.pesan}`);
        const petunjuk = caraDokumen ? (petunjukUntukJenjang(d.judul, d.jenjang, pola) ?? d.judul) : d.judul;
        hasil.push({ d, struktur, tabel, sidik, petunjuk });
      }
      const awal = hasil.map((h) => keSumberDokumen({ dokumen: { id: h.d.id, judul: h.petunjuk }, struktur: h.struktur, baris: [], sidik: h.sidik, template, tabel_id: h.tabel.id }));
      const v = validasiPenarikan({ jalur: "superhuman", dokumen: awal }, template);
      if (v.galat.length) { setGalat(v.galat); setKemajuan(""); return; }

      // Tahap 2: tarik baris kolom yang dipetakan.
      const kolom = kolomUntukTarik(template);
      const dok = [];
      for (const [i, h] of hasil.entries()) {
        const r = await tarikSemuaBaris(klien, { dokumen_id: h.d.id, tabel_id: h.tabel.id, kolom_ids: kolom }, {
          onKemajuan: (x) => setKemajuan(`Menarik ${h.d.judul} (${i + 1} dari ${hasil.length}): ${x?.baris ?? x?.jumlah ?? ""} baris`),
        });
        if (!r.ok) throw new Error(`${h.d.judul}: ${r.pesan}`);
        dok.push(keSumberDokumen({ dokumen: { id: h.d.id, judul: h.petunjuk }, struktur: h.struktur, baris: r.baris, sidik: h.sidik, template, tabel_id: h.tabel.id }));
      }
      setKemajuan("");
      beriTahu(`${dok.length} dokumen, ${dok.reduce((n, x) => n + x.baris.length, 0)} baris ditarik.`, "aman");
      onSelesai({ jalur: "superhuman", dokumen: dok, ringkas: dok.map((x, i) => ({ judul: hasil[i].d.judul, jenjang: hasil[i].d.jenjang, baris: x.baris.length })) });
    } catch (e) {
      setKemajuan("");
      beriTahu(String(e?.message ?? e), "bahaya");
    }
  }

  // ── CSV ──
  const [csv, setCsv] = useState([]);
  const tambahCsv = useCallback((daftar) => {
    setCsv((lama) => {
      const baru = [...lama.filter((x) => !daftar.some((d) => d.nama === x.nama))];
      for (const d of daftar) {
        const j = caraDokumen ? jenjangDokumen(d.nama, pola) : null;
        baru.push({ nama: d.nama, teks: d.teks, jenjang: j, jenjangAsli: j });
      }
      return baru;
    });
  }, [caraDokumen, pola]);

  async function unggahCsv(berkas) {
    const daftar = await Promise.all((Array.isArray(berkas) ? berkas : [berkas]).map(async (b) => ({ nama: b.name, teks: await b.text() })));
    tambahCsv(daftar);
  }

  function lanjutCsv() {
    if (!csv.length) return beriTahu("Unggah minimal satu berkas CSV.", "bahaya");
    const dok = csv.map((x) => sumberDokumenCsv(x.teks, caraDokumen ? (petunjukUntukJenjang(x.nama, x.jenjang, pola) ?? x.nama) : x.nama));
    const v = validasiPenarikan({ jalur: "csv", dokumen: dok }, template);
    setGalat(v.galat);
    if (v.galat.length) return;
    onSelesai({ jalur: "csv", dokumen: dok, ringkas: csv.map((x, i) => ({ judul: x.nama, jenjang: x.jenjang, baris: dok[i].baris.length })) });
  }

  const pilihanCsv = useMemo(() => pilihanJenjang(template, csv.map((x) => x.jenjangAsli)), [template, csv]);
  const pilihanDok = useMemo(() => pilihanJenjang(template, (dokumen ?? []).map((x) => x.jenjangAsli)), [template, dokumen]);

  return (
    <div className={c.tumpuk}>
      {jalurTemplate.length > 1 && (
        <PilihBidang label="Jalur sumber" nilai={jalur} pilihan={[{ nilai: "superhuman", label: "Superhuman (utama)" }, { nilai: "csv", label: "Unggah CSV (cadangan)" }]} onUbah={(v) => { setJalur(v); setGalat([]); }} />
      )}

      {jalur === "superhuman" && (
        <>
          {folder == null && <p className={c.redup}>Memuat folder Superhuman...</p>}
          {folder?.length === 0 && <Pesan nada="peringatan">Folder tidak terbaca. Periksa layar Integrasi Superhuman, atau pakai jalur CSV.</Pesan>}
          {folder?.length > 0 && <PilihBidang label="Folder" nilai={folderId} pilihan={[{ nilai: "", label: "(pilih folder)" }, ...folder.map((f) => ({ nilai: f.id, label: f.nama }))]} onUbah={pilihFolder} />}
          {dokumen && (
            <div className={c.gulir}>
              <table className={c.tabel}>
                <thead><tr><th>Pakai</th><th>Dokumen</th>{caraDokumen && <th style={{ minWidth: 180 }}>Jenjang</th>}<th>Diperbarui</th></tr></thead>
                <tbody>
                  {dokumen.map((d, i) => (
                    <tr key={d.id}>
                      <td><input type="checkbox" aria-label={`Pakai ${d.judul}`} checked={d.pakai} onChange={(e) => setDokumen((x) => x.map((y, j) => (j === i ? { ...y, pakai: e.target.checked } : y)))} /></td>
                      <td>{d.judul}</td>
                      {caraDokumen && (
                        <td>
                          <div className={c.baris}>
                            <Pilih nilai={d.jenjang ?? ""} pilihan={pilihanDok} label={`Jenjang ${d.judul}`} onUbah={(v) => setDokumen((x) => x.map((y, j) => (j === i ? { ...y, jenjang: v || null, pakai: y.pakai || !!v } : y)))} />
                            {d.jenjang && d.jenjang !== d.jenjangAsli && <Chip nada="peringatan">dikoreksi</Chip>}
                          </div>
                        </td>
                      )}
                      <td className={c.kecil}>{d.diperbarui_pada ? new Date(d.diperbarui_pada).toLocaleString("id-ID") : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {kemajuan && <p className={c.redup} aria-live="polite">{kemajuan}</p>}
          {dokumen && (
            <button type="button" className={c.tombolUtama} style={{ alignSelf: "flex-start" }} onClick={tarikSuperhuman} disabled={!!kemajuan}>
              <CloudArrowDown size={16} weight="bold" aria-hidden="true" /> Tarik data
            </button>
          )}
        </>
      )}

      {jalur === "csv" && (
        <>
          <Unggah judul="Unggah CSV ekspor Superhuman" keterangan={caraDokumen ? "Satu berkas per jenjang. Jenjang dibaca dari nama berkas dan bisa dikoreksi." : "Satu atau beberapa berkas."} terima=".csv,text/csv" jamak onBerkas={unggahCsv} />
          {berkasContoh?.csv?.length > 0 && (
            <button type="button" className={`${c.tombolLembut} ${c.kecilTombol}`} style={{ alignSelf: "flex-start" }} onClick={() => tambahCsv(berkasContoh.csv)}>
              <FileCsv size={14} aria-hidden="true" /> Pakai berkas pratinjau ({berkasContoh.label})
            </button>
          )}
          {csv.length > 0 && (
            <div className={c.gulir}>
              <table className={c.tabel}>
                <thead><tr><th>Berkas</th>{caraDokumen && <th style={{ minWidth: 180 }}>Jenjang</th>}<th>Ukuran</th><th /></tr></thead>
                <tbody>
                  {csv.map((x, i) => (
                    <tr key={x.nama}>
                      <td>{x.nama}</td>
                      {caraDokumen && (
                        <td>
                          <div className={c.baris}>
                            <Pilih nilai={x.jenjang ?? ""} pilihan={pilihanCsv} label={`Jenjang ${x.nama}`} onUbah={(v) => setCsv((l) => l.map((y, j) => (j === i ? { ...y, jenjang: v || null } : y)))} />
                            {x.jenjang && x.jenjang !== x.jenjangAsli && <Chip nada="peringatan">dikoreksi</Chip>}
                          </div>
                        </td>
                      )}
                      <td className={c.kecil}>{Math.round(x.teks.length / 1024)} KB</td>
                      <td><button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label={`Buang ${x.nama}`} onClick={() => setCsv((l) => l.filter((_, j) => j !== i))}><Trash size={14} aria-hidden="true" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <button type="button" className={c.tombolUtama} style={{ alignSelf: "flex-start" }} onClick={lanjutCsv} disabled={!csv.length}>Baca berkas</button>
        </>
      )}

      {galat.length > 0 && <Pesan nada="bahaya" judul="Sumber belum bisa dipakai"><DaftarIsu isu={galat} /></Pesan>}
      {jalur === "csv" && <p className={c.kecil}>Jalur CSV tidak membawa formula, jadi sidik formula tidak diperiksa (peringatan, bukan penghalang terbit).</p>}
    </div>
  );
}
