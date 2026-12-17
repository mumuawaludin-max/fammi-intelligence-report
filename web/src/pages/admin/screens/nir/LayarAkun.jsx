// Layar Akun & Tautan (arsitektur 7.4): siswa dan tautan rapornya (salin, ganti, nonaktifkan,
// alias, tahan PDF), serta akun wali kelas dan akun kepala sekolah dengan Reset PIN. PIN hasil reset hanya
// ditampilkan sekali di memori halaman dan bisa diunduh sebagai Excel.

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowsClockwise, Copy, DownloadSimple, Key, Prohibit, ShieldWarning, UserCheck } from "@phosphor-icons/react";
import { tautanRapor } from "../../../nir/bersama/tautan.js";
import { useNir } from "./konteks.js";
import { useSekolah } from "./useSekolah.js";
import { ambilSemua, detailGalatFungsi, KOLOM, muatPeriode, pastikan } from "./data.js";
import { pesanGalatNir, potong } from "./alat.js";
import { PERINGATAN_RAHASIA, unduhPin } from "./eksporPin.js";
import PemilihSekolah from "./PemilihSekolah.jsx";
import KartuKepsek from "./KartuKepsek.jsx";
import { Chip, DialogSalinManual, Isian, Kartu, Kosong, Pesan, PilihBidang } from "./ui.jsx";
import { salinTeks } from "./salin.js";
import { Pilih } from "../katalogBuku/Pilih";
import c from "./nirCms.module.css";

const PER_HALAMAN = 50;
const ALASAN = [{ nilai: "lulus", label: "Lulus" }, { nilai: "pindah", label: "Pindah sekolah" }, { nilai: "lainnya", label: "Lainnya" }];
const LABEL_TAHAN = { proporsi_dinilai: "otomatis: sedikit dinilai", tanpa_nilai_akhir: "otomatis: tanpa nilai akhir", manual: "manual" };

// Isi layar dipasang ulang per sekolah (key) supaya data sekolah sebelumnya tidak terbawa.
export default function LayarAkun() {
  const { sekolahId } = useNir();
  return <IsiAkun key={sekolahId || "kosong"} />;
}

function IsiAkun() {
  const { klien, beriTahu, tanya, sekolahId } = useNir();
  const { sekolah } = useSekolah();
  const kini = useMemo(() => (sekolah ?? []).find((s) => s.id === sekolahId) ?? null, [sekolah, sekolahId]);

  const [periode, setPeriode] = useState([]);
  const [periodeId, setPeriodeId] = useState("");
  const [murid, setMurid] = useState(null);
  const [alias, setAlias] = useState([]);
  // Data per periode, diberi kunci periode supaya ganti periode tidak menampilkan data lama.
  const [dataPeriode, setDataPeriode] = useState({ id: "", sp: [], kelas: [] });
  const [muatKe, setMuatKe] = useState(0);
  const [cari, setCari] = useState("");
  const [saring, setSaring] = useState("aktif");
  const [batas, setBatas] = useState(PER_HALAMAN);
  const [buka, setBuka] = useState(null);
  const [alasan, setAlasan] = useState("lulus");
  const [pinReset, setPinReset] = useState(null);
  const [pilihWalas, setPilihWalas] = useState(() => new Set());
  const [salinManual, setSalinManual] = useState(null);
  const tutupSalinManual = useCallback(() => setSalinManual(null), []);
  const ulang = useCallback(() => setMuatKe((x) => x + 1), []);

  useEffect(() => {
    let batal = false;
    if (!sekolahId) return undefined;
    Promise.all([
      muatPeriode(klien, sekolahId),
      ambilSemua(() => klien.from("nir_murid").select(KOLOM.nir_murid).eq("school_id", sekolahId).order("nama")),
      ambilSemua(() => klien.from("nir_murid_alias").select(KOLOM.nir_murid_alias).eq("school_id", sekolahId).order("dibuat_pada")),
    ]).then(([p, m, a]) => {
      if (batal) return;
      setPeriode(p);
      setMurid(m);
      setAlias(a);
      setPeriodeId((x) => (p.some((y) => y.id === x) ? x : (p.find((y) => y.status === "terbit") ?? p[0])?.id ?? ""));
    }).catch((e) => { if (!batal) { setMurid([]); beriTahu(pesanGalatNir(e), "bahaya"); } });
    return () => { batal = true; };
  }, [klien, beriTahu, sekolahId, muatKe]);

  useEffect(() => {
    let batal = false;
    if (!periodeId) return undefined;
    Promise.all([
      ambilSemua(() => klien.from("nir_siswa_periode").select(KOLOM.nir_siswa_periode_ringan).eq("periode_id", periodeId).order("murid_id")),
      ambilSemua(() => klien.from("nir_kelas").select("id, label, urutan").eq("periode_id", periodeId).order("urutan")),
    ]).then(([s, k]) => { if (!batal) setDataPeriode({ id: periodeId, sp: s, kelas: k }); }).catch((e) => beriTahu(pesanGalatNir(e), "bahaya"));
    return () => { batal = true; };
  }, [klien, beriTahu, periodeId, muatKe]);

  const sp = useMemo(() => (dataPeriode.id === periodeId ? dataPeriode.sp : []), [dataPeriode, periodeId]);
  const kelas = useMemo(() => (dataPeriode.id === periodeId ? dataPeriode.kelas : []), [dataPeriode, periodeId]);
  const spPer = useMemo(() => new Map(sp.map((x) => [x.murid_id, x])), [sp]);
  const kelasPer = useMemo(() => new Map(kelas.map((k) => [k.id, k])), [kelas]);
  const aliasPer = useMemo(() => {
    const m = new Map();
    for (const a of alias) { if (!m.has(a.murid_id)) m.set(a.murid_id, []); m.get(a.murid_id).push(a); }
    return m;
  }, [alias]);
  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (murid ?? []).filter((m) => {
      if (saring === "aktif" && !m.aktif) return false;
      if (saring === "nonaktif" && m.aktif) return false;
      if (saring === "periode" && !spPer.has(m.id)) return false;
      if (!q) return true;
      const k = kelasPer.get(spPer.get(m.id)?.kelas_id)?.label ?? "";
      return m.nama.toLowerCase().includes(q) || k.toLowerCase().includes(q);
    });
  }, [murid, cari, saring, spPer, kelasPer]);

  async function salin(m) {
    const teks = tautanRapor(m.token);
    if (await salinTeks(teks)) beriTahu(`Tautan ${m.nama} disalin.`, "aman");
    else setSalinManual({ judul: `Tautan rapor ${m.nama}`, teks });
  }

  async function gantiToken(m) {
    const ok = await tanya({
      judul: `Ganti tautan ${m.nama}?`,
      isi: "Tautan dan QR lama langsung mati, termasuk yang sudah tercetak di PDF. Orang tua perlu menerima tautan baru.",
      aksi: "Ganti tautan",
      bahaya: true,
    });
    if (!ok) return;
    try {
      const d = await pastikan(klien.rpc("nir_ganti_token", { p_murid: m.id }));
      setMurid((l) => l.map((x) => (x.id === m.id ? { ...x, token: d.token } : x)));
      beriTahu("Tautan baru siap disalin.", "aman");
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  async function aturAktif(m, aktif) {
    try {
      await pastikan(klien.rpc("nir_atur_murid_aktif", { p_murid: m.id, p_aktif: aktif, p_alasan: aktif ? null : alasan }));
      beriTahu(aktif ? `${m.nama} aktif lagi.` : `${m.nama} dinonaktifkan; tautannya tidak berlaku.`, "aman");
      setBuka(null);
      ulang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  async function aturTahan(m, tahan) {
    try {
      await pastikan(klien.from("nir_siswa_periode").update({ pdf_ditahan: tahan, alasan_tahan: tahan ? "manual" : null }).eq("periode_id", periodeId).eq("murid_id", m.id));
      setDataPeriode((d) => ({ ...d, sp: d.sp.map((x) => (x.murid_id === m.id ? { ...x, pdf_ditahan: tahan, alasan_tahan: tahan ? "manual" : null } : x)) }));
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  const walas = useMemo(() => Object.entries(kini?.nir?.wali_kelas ?? {}).map(([kunci, w]) => ({ walas_kunci: kunci, ...w })).sort((a, b) => String(a.nama).localeCompare(String(b.nama), "id")), [kini]);

  async function resetPin() {
    const target = walas.filter((w) => pilihWalas.has(w.walas_kunci));
    if (!target.length) return;
    const ok = await tanya({ judul: `Reset PIN ${target.length} wali kelas?`, isi: "PIN lama langsung tidak berlaku. PIN baru tampil sekali di halaman ini.", aksi: "Reset PIN", bahaya: true });
    if (!ok) return;
    try {
      const hasil = [];
      for (const bagian of potong(target, 50)) {
        const { data, error } = await klien.functions.invoke("create-user", { body: { reset_users: bagian.map((w) => ({ user_id: w.profile_id, username: w.username })) } });
        if (error) throw new Error(await detailGalatFungsi(error, "create-user gagal dipanggil."));
        hasil.push(...(data?.results ?? []));
      }
      const sukses = hasil.filter((h) => h.ok);
      setPinReset(sukses.map((h) => ({ nama: target.find((w) => w.username === h.username)?.nama ?? h.username, kelas: [], username: h.username, pin: h.password })));
      setPilihWalas(new Set());
      const gagal = hasil.length - sukses.length;
      beriTahu(`${sukses.length} PIN direset${gagal ? `, ${gagal} gagal` : ""}.`, gagal ? "bahaya" : "aman");
    } catch (e) {
      beriTahu(String(e?.message ?? e), "bahaya");
    }
  }

  const pilihanPeriode = periode.length ? periode.map((p) => ({ nilai: p.id, label: p.label, keterangan: `${p.kode} · ${p.status}` })) : [{ nilai: "", label: "(belum ada periode)" }];

  return (
    <div className={c.tumpuk}>
      <PemilihSekolah sekolah={sekolah} hanyaTerpasang />
      {kini?.nir && (
        <>
          <Kartu judul="Siswa dan tautan" sub="Tautan rapor orang tua per siswa. Siswa nonaktif tidak bisa membuka rapor.">
            <div className={c.tumpuk}>
              <div className={c.grid3}>
                <Isian label="Cari nama atau kelas" nilai={cari} onUbah={(v) => { setCari(v); setBatas(PER_HALAMAN); }} />
                <PilihBidang label="Periode (kelas dan tahan PDF)" nilai={periodeId} pilihan={pilihanPeriode} onUbah={setPeriodeId} />
                <PilihBidang label="Tampilkan" nilai={saring} pilihan={[{ nilai: "aktif", label: "Siswa aktif" }, { nilai: "nonaktif", label: "Siswa nonaktif" }, { nilai: "periode", label: "Ada di periode ini" }, { nilai: "semua", label: "Semua" }]} onUbah={(v) => { setSaring(v); setBatas(PER_HALAMAN); }} />
              </div>
              {murid == null && <p className={c.redup}>Memuat siswa...</p>}
              {murid && !daftar.length && <Kosong>Tidak ada siswa yang cocok.</Kosong>}
              {daftar.length > 0 && (
                <div className={c.gulir}>
                  <table className={c.tabel}>
                    <thead><tr><th>Nama</th><th>Kelas</th><th>Status</th><th>PDF</th><th>Aksi</th></tr></thead>
                    <tbody>
                      {daftar.slice(0, batas).map((m) => {
                        const s = spPer.get(m.id);
                        const al = aliasPer.get(m.id) ?? [];
                        return [
                          <tr key={m.id}>
                            <td>
                              <span className={c.tebal}>{m.nama}</span>
                              {al.length > 0 && <button type="button" className={c.tombolTeks} aria-label={`${al.length} alias ${m.nama}`} aria-expanded={buka?.id === m.id && buka.jenis === "alias"} onClick={() => setBuka(buka?.id === m.id && buka.jenis === "alias" ? null : { id: m.id, jenis: "alias" })}> · {al.length} alias</button>}
                            </td>
                            <td>{kelasPer.get(s?.kelas_id)?.label ?? <span className={c.redup}>-</span>}</td>
                            <td>{m.aktif ? <Chip nada="aman">aktif</Chip> : <Chip>{m.nonaktif_alasan ?? "nonaktif"}</Chip>}</td>
                            <td>
                              {!s ? <span className={c.redup}>-</span> : s.pdf_ditahan ? (
                                <div className={c.baris}>
                                  <Chip nada="peringatan">ditahan ({LABEL_TAHAN[s.alasan_tahan] ?? s.alasan_tahan})</Chip>
                                  {s.alasan_tahan === "manual" && <button type="button" className={c.tombolTeks} aria-label={`Lepas tahan PDF ${m.nama}`} onClick={() => aturTahan(m, false)}>Lepas</button>}
                                </div>
                              ) : <button type="button" className={c.tombolTeks} aria-label={`Tahan PDF ${m.nama}`} onClick={() => aturTahan(m, true)}>Tahan</button>}
                            </td>
                            <td>
                              <div className={c.baris}>
                                <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label={`Salin tautan ${m.nama}`} onClick={() => salin(m)} disabled={!m.token}><Copy size={14} aria-hidden="true" /> Salin tautan</button>
                                <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label={`Ganti tautan ${m.nama}`} onClick={() => gantiToken(m)}><ArrowsClockwise size={14} aria-hidden="true" /> Ganti</button>
                                {m.aktif
                                  ? <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label={`Nonaktifkan ${m.nama}, pilih alasan`} aria-expanded={buka?.id === m.id && buka.jenis === "nonaktif"} onClick={() => setBuka(buka?.id === m.id && buka.jenis === "nonaktif" ? null : { id: m.id, jenis: "nonaktif" })}><Prohibit size={14} aria-hidden="true" /> Nonaktifkan</button>
                                  : <button type="button" className={`${c.tombolLembut} ${c.kecilTombol}`} aria-label={`Aktifkan ${m.nama}`} onClick={() => aturAktif(m, true)}><UserCheck size={14} aria-hidden="true" /> Aktifkan</button>}
                              </div>
                            </td>
                          </tr>,
                          buka?.id === m.id && (
                            <tr key={`${m.id}-buka`}>
                              <td colSpan={5}>
                                {buka.jenis === "alias" && (
                                  <ul>{al.map((a) => <li key={a.id} className={c.kecil}><span className={c.mono}>{a.kunci_nama}</span> · {a.cara === "konfirmasi_admin" ? "dikonfirmasi admin" : "pindah kelas otomatis"} · {new Date(a.dibuat_pada).toLocaleDateString("id-ID")}</li>)}</ul>
                                )}
                                {buka.jenis === "nonaktif" && (
                                  <div className={c.baris}>
                                    <span>Alasan:</span>
                                    <div style={{ minWidth: 200 }}><Pilih nilai={alasan} pilihan={ALASAN} onUbah={setAlasan} label="Alasan nonaktif" /></div>
                                    <button type="button" className={`${c.tombolBahaya} ${c.kecilTombol}`} onClick={() => aturAktif(m, false)}>Nonaktifkan {m.nama}</button>
                                    <span className={c.kecil}>Tautan tidak berlaku selama nonaktif; bisa diaktifkan lagi.</span>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ),
                        ];
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {daftar.length > batas && <button type="button" className={c.tombolTeks} onClick={() => setBatas((b) => b + PER_HALAMAN)}>Tampilkan {Math.min(PER_HALAMAN, daftar.length - batas)} lagi dari {daftar.length - batas}</button>}
            </div>
          </Kartu>

          <Kartu judul="Akun wali kelas" sub={`${walas.length} akun terikat ke sekolah ini. PIN tidak pernah disimpan; bila hilang, reset.`}>
            {!walas.length && <Kosong>Belum ada akun wali kelas. Akun dibuat saat periode pertama diterbitkan.</Kosong>}
            {walas.length > 0 && (
              <div className={c.tumpukRapat}>
                <div className={c.gulir}>
                  <table className={c.tabel}>
                    <thead><tr><th><input type="checkbox" aria-label="Pilih semua" checked={pilihWalas.size === walas.length} onChange={(e) => setPilihWalas(e.target.checked ? new Set(walas.map((w) => w.walas_kunci)) : new Set())} /></th><th>Wali kelas</th><th>Username</th></tr></thead>
                    <tbody>
                      {walas.map((w) => (
                        <tr key={w.walas_kunci}>
                          <td><input type="checkbox" aria-label={`Pilih ${w.nama}`} checked={pilihWalas.has(w.walas_kunci)} onChange={(e) => setPilihWalas((p) => { const n = new Set(p); if (e.target.checked) n.add(w.walas_kunci); else n.delete(w.walas_kunci); return n; })} /></td>
                          <td>{w.nama}</td>
                          <td className={c.mono}>{w.username}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button type="button" className={c.tombolLembut} style={{ alignSelf: "flex-start" }} onClick={resetPin} disabled={!pilihWalas.size}><Key size={16} aria-hidden="true" /> Reset PIN ({pilihWalas.size})</button>
              </div>
            )}
            {pinReset?.length > 0 && (
              <div className={c.tumpukRapat} style={{ marginTop: 16 }}>
                <Pesan nada="peringatan" judul="Rahasia"><ShieldWarning size={16} weight="fill" aria-hidden="true" style={{ verticalAlign: "-3px" }} /> {PERINGATAN_RAHASIA}</Pesan>
                <div className={c.gulir}>
                  <table className={c.tabel}>
                    <thead><tr><th>Wali kelas</th><th>Username</th><th>PIN baru</th></tr></thead>
                    <tbody>{pinReset.map((p) => <tr key={p.username}><td>{p.nama}</td><td className={c.mono}>{p.username}</td><td className={c.mono}>{p.pin}</td></tr>)}</tbody>
                  </table>
                </div>
                <div className={c.baris}>
                  <button type="button" className={c.tombolUtama} onClick={() => unduhPin({ baris: pinReset, sekolah: kini.nir.identitas?.nama_tampil || kini.nama, periode: "Reset PIN" }).catch((e) => beriTahu(String(e?.message ?? e), "bahaya"))}><DownloadSimple size={16} weight="bold" aria-hidden="true" /> Unduh Excel PIN</button>
                  <button type="button" className={c.tombolAbu} onClick={() => setPinReset(null)}>Tutup dan hapus dari layar</button>
                </div>
              </div>
            )}
          </Kartu>

          <KartuKepsek kini={kini} />
        </>
      )}
      <DialogSalinManual isi={salinManual} onTutup={tutupSalinManual} />
    </div>
  );
}
