// Langkah Terbit (7.3): periksa penghalang, rencana akun wali kelas (D4, D5), create-user untuk
// akun baru, Excel username dan PIN sekali unduh (K33), nir_ikat_walas, lalu nir_terbitkan.
// PIN hanya hidup di keadaan komponen ini; tidak pernah ditulis ke tabel atau penyimpanan browser.
// Seluruh alur aman diulang: akun yang sudah dibuat ditemukan lagi lewat username.

import { useCallback, useEffect, useState } from "react";
import { DownloadSimple, Key, RocketLaunch, ShieldWarning, UserCirclePlus } from "@phosphor-icons/react";
import { useNir } from "./konteks.js";
import { cariProfil, detailGalatFungsi, pastikan } from "./data.js";
import { calonUsername, LABEL_PENGHALANG, pesanGalatNir, potong, rencanaAkunWalas, usernameDasar } from "./alat.js";
import { PERINGATAN_RAHASIA, unduhPin } from "./eksporPin.js";
import { penghalangLain } from "./periode.js";
import { Centang, Chip, Kartu, Pesan } from "./ui.jsx";
import c from "./nirCms.module.css";

const LABEL_STATUS = { terikat: "sudah terikat", pakai_lama: "akun lama dipakai", baru: "akun baru" };

function rincianPenghalang(p) {
  const r = Array.isArray(p.rincian) ? p.rincian : p.rincian ? [p.rincian] : [];
  return r.length ? `: ${r.slice(0, 10).join(", ")}${r.length > 10 ? ` dan ${r.length - 10} lainnya` : ""}` : "";
}

export default function PeriodeTerbit({ sekolah, alur, onSelesai }) {
  const { klien, beriTahu, tanya, aturPenjaga, bolehPindah } = useNir();
  const periodeId = alur.draf.periode_id;
  const [periksa, setPeriksa] = useState(null);
  const [rencana, setRencana] = useState(null);
  const [profil, setProfil] = useState([]);
  const [pin, setPin] = useState(null);
  const [gagalAkun, setGagalAkun] = useState([]);
  const [diunduh, setDiunduh] = useState(false);
  // Dicentang "sudah dicatat" tanpa mengunduh; dipisah dari diunduh supaya chip tidak berbohong.
  const [dicatat, setDicatat] = useState(false);
  // PIN sengaja dihapus dari layar oleh admin, untuk membedakan dari akun lama yang PIN-nya tidak diketahui.
  const [pinDihapus, setPinDihapus] = useState(false);
  const [sibuk, setSibuk] = useState("");
  const [terbit, setTerbit] = useState(false);
  const kodeAkun = sekolah.nir.kode_akun;

  const diamankan = diunduh || dicatat;

  // PIN akun baru belum diamankan: pindah layar atau sekolah meminta konfirmasi dulu.
  useEffect(() => {
    aturPenjaga(pin?.length && !diamankan ? "PIN akun wali kelas baru belum diunduh dan akan hilang. Pemulihannya lewat Reset PIN di layar Akun & Tautan." : null);
    return () => aturPenjaga(null);
  }, [pin, diamankan, aturPenjaga]);

  // Periksa penghalang dan susun rencana akun (7.3 langkah 1 dan 2). Murni baca.
  const ambilPeriksa = useCallback(async () => {
    const p = await pastikan(klien.rpc("nir_periksa_terbit", { p_periode: periodeId }));
    const perlu = (p.walas ?? []).filter((w) => w.perlu_akun);
    const prof = perlu.length ? await cariProfil(klien, perlu.flatMap((w) => calonUsername(usernameDasar(kodeAkun, w.wali_kelas_nama), 20))) : [];
    return { periksa: p, profil: prof, rencana: rencanaAkunWalas(p.walas ?? [], { kodeAkun, schoolId: sekolah.id, profil: prof }) };
  }, [klien, periodeId, kodeAkun, sekolah.id]);

  const terapkanPeriksa = useCallback((h) => {
    setPeriksa(h.periksa);
    setProfil(h.profil);
    setRencana(h.rencana);
  }, []);

  useEffect(() => {
    let batal = false;
    ambilPeriksa().then((h) => { if (!batal) terapkanPeriksa(h); }).catch((e) => { if (!batal) beriTahu(pesanGalatNir(e), "bahaya"); });
    return () => { batal = true; };
  }, [ambilPeriksa, terapkanPeriksa, beriTahu]);

  async function jalankanPeriksa() {
    setSibuk("periksa");
    try {
      terapkanPeriksa(await ambilPeriksa());
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  const lain = penghalangLain(periksa);
  const baru = (rencana ?? []).filter((r) => r.status === "baru" && !r.profile_id);
  const sudahBuat = (rencana ?? []).filter((r) => r.status === "baru" && r.profile_id);
  const perluUnduh = pin && pin.length > 0 && !diamankan;
  const kelasBelumAkun = rencana
    ? rencana.filter((r) => !r.profile_id).reduce((n, r) => n + r.kelas.length, 0)
    : (periksa?.walas ?? []).filter((w) => w.perlu_akun).length;
  const akunLengkap = !!rencana && rencana.length > 0 && kelasBelumAkun === 0;

  async function buatAkun() {
    if (!baru.length) return;
    setSibuk("akun");
    try {
      const users = baru.map((r) => ({ nama: r.nama, username: r.username, peran: "WaliKelas", school_id: sekolah.id, cakupan: r.kelas.map((k) => `nir:${k.label}`) }));
      const hasil = [];
      for (const bagian of potong(users, 50)) {
        const { data, error } = await klien.functions.invoke("create-user", { body: { users: bagian } });
        if (error) throw new Error(await detailGalatFungsi(error, "create-user gagal dipanggil."));
        hasil.push(...(data?.results ?? []));
      }
      const sukses = new Map(hasil.filter((h) => h.ok).map((h) => [h.username, h]));
      setRencana((rs) => rs.map((r) => (sukses.has(r.username) ? { ...r, profile_id: sukses.get(r.username).user_id } : r)));
      setPin((lama) => [...(lama ?? []), ...baru.filter((r) => sukses.has(r.username)).map((r) => ({ nama: r.nama, kelas: r.kelas.map((k) => k.label), username: r.username, pin: sukses.get(r.username).password }))]);
      setDiunduh(false);
      setDicatat(false);
      setPinDihapus(false);
      const gagal = hasil.filter((h) => !h.ok);
      setGagalAkun(gagal);
      beriTahu(`${sukses.size} akun dibuat${gagal.length ? `, ${gagal.length} gagal` : ""}. Unduh Excel PIN sekarang.`, gagal.length ? "bahaya" : "aman");
    } catch (e) {
      beriTahu(String(e?.message ?? e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  async function unduh() {
    try {
      await unduhPin({ baris: pin, sekolah: sekolah.nir.identitas?.nama_tampil || sekolah.nama, periode: alur.label });
      setDiunduh(true);
    } catch (e) {
      beriTahu(`Excel gagal dibuat: ${e?.message ?? e}`, "bahaya");
    }
  }

  async function ikatDanTerbit() {
    const ikat = (rencana ?? []).filter((r) => r.profile_id).map((r) => ({ walas_kunci: r.walas_kunci, nama: r.nama, username: r.username, profile_id: r.profile_id }));
    const belumAkun = (rencana ?? []).filter((r) => !r.profile_id);
    if (belumAkun.length) return beriTahu(`${belumAkun.length} wali kelas belum punya akun. Buat akun dulu.`, "bahaya");
    const ok = await tanya({
      judul: `Terbitkan ${alur.label} (${alur.kode})?`,
      isi: "Wali kelas bisa masuk dan membagikan tautan rapor ke orang tua. Periode bisa ditarik kembali dari daftar periode bila perlu koreksi.",
      aksi: "Terbitkan",
    });
    if (!ok) return;
    setSibuk("terbit");
    try {
      for (const bagian of potong(ikat, 200)) {
        await pastikan(klien.rpc("nir_ikat_walas", { p_school: sekolah.id, p_walas: bagian }));
      }
      await pastikan(klien.rpc("nir_terbitkan", { p_periode: periodeId }));
      setTerbit(true);
      beriTahu(`${alur.label} (${alur.kode}) terbit.`, "aman");
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
      await jalankanPeriksa();
    } finally {
      setSibuk("");
    }
  }

  async function hapusPin() {
    if (!diamankan) {
      const ok = await tanya({
        judul: "Hapus PIN dari layar?",
        isi: "PIN belum diunduh atau dicatat. Setelah dihapus, PIN tidak bisa ditampilkan lagi; pemulihannya lewat Reset PIN di layar Akun & Tautan.",
        aksi: "Hapus PIN",
        bahaya: true,
      });
      if (!ok) return;
    }
    setPin(null);
    setPinDihapus(true);
  }

  async function keluar() {
    if (await bolehPindah()) onSelesai();
  }

  if (!periksa) return <p className={c.redup}>{sibuk === "periksa" ? "Memeriksa penghalang terbit..." : "Belum diperiksa."}</p>;

  return (
    <div className={c.tumpuk}>
      {terbit ? (
        <Pesan nada="aman" judul={`${alur.label} sudah terbit`}>Wali kelas bisa masuk memakai username dan PIN. Tautan siswa ada di layar Akun & Tautan.</Pesan>
      ) : periksa.boleh ? (
        <Pesan nada="aman">Tidak ada penghalang. Semua kelas sudah punya akun wali kelas.</Pesan>
      ) : lain.length > 0 ? (
        <Pesan nada="bahaya" judul="Terbit diblokir">
          <ul>{lain.map((p) => <li key={p.kode}>{LABEL_PENGHALANG[p.kode] ?? p.kode}{rincianPenghalang(p)}</li>)}</ul>
        </Pesan>
      ) : (
        <Pesan nada="peringatan">{akunLengkap
          ? `Akun sudah dibuat, belum terikat. ${pin?.length ? "Simpan PIN lalu tekan" : "Tekan"} Ikat akun dan terbitkan.`
          : `${kelasBelumAkun} kelas belum punya akun wali kelas. Buat akunnya di bawah, lalu terbitkan.`}</Pesan>
      )}

      {rencana && rencana.length > 0 && !terbit && (
        <Kartu judul="Akun wali kelas" sub={`Username ${kodeAkun}.nama-wali-kelas, PIN 6 angka. Akun lama di sekolah ini dipakai ulang tanpa PIN baru.`}>
          <div className={c.gulir}>
            <table className={c.tabel}>
              <thead><tr><th>Wali kelas</th><th>Kelas</th><th>Username</th><th>Status</th></tr></thead>
              <tbody>
                {rencana.map((r) => {
                  const p = profil.find((x) => x.id === r.profile_id);
                  // Setelah Periksa ulang, akun yang baru dibuat terbaca "pakai_lama"; PIN-nya masih di layar ini.
                  const dibuatDiSini = !!r.profile_id && (r.status === "baru" || !!pin?.some((x) => x.username === r.username));
                  const modulLain = r.status === "pakai_lama" && !dibuatDiSini && !(p?.cakupan ?? []).some((x) => String(x).startsWith("nir:"));
                  return (
                    <tr key={r.walas_kunci}>
                      <td>{r.nama}</td>
                      <td>{r.kelas.map((k) => k.label).join(", ")}</td>
                      <td className={c.mono}>{r.username}</td>
                      <td>
                        <div className={c.baris}>
                          <Chip nada={r.status === "baru" && !r.profile_id ? "ungu" : "aman"}>{dibuatDiSini ? "akun dibuat" : LABEL_STATUS[r.status]}</Chip>
                          {r.status === "pakai_lama" && !dibuatDiSini && <span className={c.kecil}>PIN lama; pakai Reset PIN bila hilang</span>}
                          {modulLain && <Chip nada="peringatan">akun dipakai modul lain, akan masuk tampilan Rapor Karakter</Chip>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {gagalAkun.length > 0 && <div style={{ marginTop: 12 }}><Pesan nada="bahaya" judul="Sebagian akun gagal dibuat"><ul>{gagalAkun.map((g) => <li key={g.username}>{g.username}: {g.error ?? "gagal"}</li>)}</ul><p>Periksa ulang lalu buat akun yang tersisa.</p></Pesan></div>}
          {baru.length > 0 && lain.length === 0 && (
            <button type="button" className={c.tombolLembut} style={{ marginTop: 12 }} onClick={buatAkun} disabled={sibuk === "akun"}>
              <UserCirclePlus size={16} weight="bold" aria-hidden="true" /> {sibuk === "akun" ? "Membuat akun..." : `Buat ${baru.length} akun wali kelas`}
            </button>
          )}
          {sudahBuat.length > 0 && !pin?.length && (
            <p className={c.kecil} style={{ marginTop: 8 }}>
              {pinDihapus ? "PIN sudah dihapus dari layar." : "Akun ditemukan dari upaya sebelumnya; PIN-nya tidak diketahui."} Pakai Reset PIN di layar Akun & Tautan bila PIN hilang.
            </p>
          )}
        </Kartu>
      )}

      {pin?.length > 0 && (
        <Kartu judul="Username dan PIN">
          <div className={c.tumpukRapat}>
            <Pesan nada="peringatan" judul="Rahasia"><ShieldWarning size={16} weight="fill" aria-hidden="true" style={{ verticalAlign: "-3px" }} /> {PERINGATAN_RAHASIA}</Pesan>
            <p className={c.kecil}>PIN hanya tampil sekali di halaman ini dan tidak disimpan di mana pun.</p>
            <div className={c.gulir}>
              <table className={c.tabel}>
                <thead><tr><th>Wali kelas</th><th>Kelas</th><th>Username</th><th>PIN</th></tr></thead>
                <tbody>{pin.map((p) => <tr key={p.username}><td>{p.nama}</td><td>{p.kelas.join(", ")}</td><td className={c.mono}>{p.username}</td><td className={c.mono}>{p.pin}</td></tr>)}</tbody>
              </table>
            </div>
            <div className={c.baris}>
              <button type="button" className={c.tombolUtama} onClick={unduh}><DownloadSimple size={16} weight="bold" aria-hidden="true" /> Unduh Excel username dan PIN</button>
              <button type="button" className={c.tombolAbu} onClick={hapusPin}>Tutup dan hapus dari layar</button>
              {diunduh && <Chip nada="aman">sudah diunduh</Chip>}
              {!diunduh && dicatat && <Chip nada="aman">PIN sudah dicatat</Chip>}
            </div>
            {!diunduh && <Centang label="PIN sudah saya catat di tempat aman tanpa mengunduh" nilai={dicatat} onUbah={setDicatat} />}
          </div>
        </Kartu>
      )}

      <div className={c.barisAntara}>
        <div className={c.baris}>
          <button type="button" className={c.tombolAbu} onClick={jalankanPeriksa} disabled={!!sibuk}><Key size={16} aria-hidden="true" /> Periksa ulang</button>
          <button type="button" className={c.tombolAbu} onClick={keluar}>{terbit ? "Selesai" : "Kembali ke daftar"}</button>
        </div>
        {!terbit && (
          <button type="button" className={c.tombolUtama} onClick={ikatDanTerbit} disabled={!!sibuk || lain.length > 0 || perluUnduh || (rencana ?? []).some((r) => !r.profile_id)}>
            <RocketLaunch size={16} weight="bold" aria-hidden="true" /> {sibuk === "terbit" ? "Menerbitkan..." : "Ikat akun dan terbitkan"}
          </button>
        )}
      </div>
      {perluUnduh && <p className={c.kecil}>Unduh Excel PIN dulu sebelum menerbitkan.</p>}
    </div>
  );
}
