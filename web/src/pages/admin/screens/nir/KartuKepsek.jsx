// Kartu akun kepala sekolah di layar Akun & Tautan (migration 20261217120000). Satu akun per
// sekolah, username <kode_akun>.kepsek, PIN 6 angka dari create-user yang hanya tampil sekali.
// Perannya SENGAJA WaliKelas dengan cakupan {nir:kepsek}, bukan KepalaSekolah: peran
// KepalaSekolah membuka baca seluruh sekolah di modul lain lewat RLS lama, sedangkan akun ini
// hanya mengatur nama dan tanda tangan kepala sekolah di rapor.

import { useCallback, useEffect, useState } from "react";
import { DownloadSimple, Key, ShieldWarning, UserPlus } from "@phosphor-icons/react";
import { useNir } from "./konteks.js";
import { detailGalatFungsi, pastikan } from "./data.js";
import { pesanGalatNir } from "./alat.js";
import { peringatanRahasia, unduhPin } from "./eksporPin.js";
import { Chip, Isian, Kartu, Kosong, Pesan } from "./ui.jsx";
import { CAKUPAN_KEPSEK, profilKepsekSah, usernameKepsek } from "./kepsekAkun.js";
import c from "./nirCms.module.css";

/**
 * @param {{ kini: { id: string, nama?: string, nir: object } }} props
 */
export default function KartuKepsek({ kini }) {
  const { klien, beriTahu, tanya } = useNir();
  const [akun, setAkun] = useState({ status: "memuat", baris: null });
  const [nama, setNama] = useState(() => kini.nir?.kelengkapan_bawaan?.periode?.kepala_sekolah ?? "");
  const [pin, setPin] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const [muatKe, setMuatKe] = useState(0);
  const ulang = useCallback(() => setMuatKe((x) => x + 1), []);

  useEffect(() => {
    let batal = false;
    Promise.resolve(klien.from("nir_kepsek").select("school_id, profile_id, username, ttd").eq("school_id", kini.id).maybeSingle())
      .then((r) => {
        if (batal) return;
        if (r.error) setAkun({ status: "tidak_tersedia", baris: null });
        else setAkun({ status: "siap", baris: r.data ?? null });
      }, () => !batal && setAkun({ status: "tidak_tersedia", baris: null }));
    return () => { batal = true; };
  }, [klien, kini.id, muatKe]);

  const sekolahNama = kini.nir?.identitas?.nama_tampil || kini.nama || "";
  const terikat = akun.baris?.profile_id ? akun.baris : null;

  async function ikat(profileId, username) {
    await pastikan(klien.rpc("nir_ikat_kepsek", { p_school: kini.id, p_profile: profileId, p_username: username }));
  }

  async function buatAkun() {
    const n = nama.trim().replace(/\s+/g, " ");
    if (!n) {
      beriTahu("Isi nama kepala sekolah dulu.", "bahaya");
      return;
    }
    setSibuk(true);
    try {
      // Username yang sudah ada: dipakai ulang bila memang akun kepala sekolah sekolah ini (mis.
      // pengikatan sebelumnya gagal), selain itu dicari username berikutnya.
      const calon = [1, 2, 3, 4, 5].map((u) => usernameKepsek(kini.nir.kode_akun, u));
      const ada = await pastikan(klien.from("profiles").select("id, username, peran, school_id, cakupan").in("username", calon));
      const per = new Map((ada ?? []).map((p) => [p.username, p]));
      const lama = calon.map((u) => per.get(u)).find((p) => profilKepsekSah(p, kini.id));
      if (lama) {
        await ikat(lama.id, lama.username);
        beriTahu(`Akun ${lama.username} yang sudah ada dihubungkan. PIN lama tetap berlaku; reset bila tidak diketahui.`, "aman");
        ulang();
        return;
      }
      const username = calon.find((u) => !per.has(u));
      if (!username) throw new Error("Username kepala sekolah sudah dipakai. Hubungi tim teknis.");
      const { data, error } = await klien.functions.invoke("create-user", {
        body: { users: [{ nama: n, username, peran: "WaliKelas", school_id: kini.id, cakupan: [...CAKUPAN_KEPSEK] }] },
      });
      if (error) throw new Error(await detailGalatFungsi(error, "create-user gagal dipanggil."));
      const h = data?.results?.[0];
      if (!h?.ok) throw new Error(h?.error ?? "Akun belum dibuat.");
      await ikat(h.user_id, h.username);
      setPin([{ nama: n, kelas: ["Kepala Sekolah"], username: h.username, pin: h.password }]);
      beriTahu("Akun kepala sekolah dibuat. Unduh Excel PIN sekarang.", "aman");
      ulang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk(false);
    }
  }

  async function resetPin() {
    if (!terikat) return;
    const ok = await tanya({ judul: "Reset PIN kepala sekolah?", isi: "PIN lama langsung tidak berlaku. PIN baru tampil sekali di halaman ini.", aksi: "Reset PIN", bahaya: true });
    if (!ok) return;
    setSibuk(true);
    try {
      const { data, error } = await klien.functions.invoke("create-user", { body: { reset_users: [{ user_id: terikat.profile_id, username: terikat.username }] } });
      if (error) throw new Error(await detailGalatFungsi(error, "create-user gagal dipanggil."));
      const h = data?.results?.[0];
      if (!h?.ok) throw new Error(h?.error ?? "PIN belum direset.");
      setPin([{ nama: "Kepala Sekolah", kelas: ["Kepala Sekolah"], username: terikat.username, pin: h.password }]);
      beriTahu("PIN direset. Unduh Excel PIN sekarang.", "aman");
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <Kartu
      judul="Akun kepala sekolah"
      sub="Satu akun per sekolah. Kepala sekolah masuk untuk mengganti namanya dan mengunggah tanda tangan yang tercetak di PDF rapor. Akun ini tidak membuka data siswa."
    >
      {akun.status === "memuat" && <Kosong>Memuat…</Kosong>}
      {akun.status === "tidak_tersedia" && (
        <Pesan nada="peringatan" judul="Belum aktif">Tabel akun kepala sekolah belum ada. Jalankan migration 20261217120000_nir_kepsek_nama.sql di SQL Editor.</Pesan>
      )}
      {akun.status === "siap" && terikat && (
        <div className={c.tumpukRapat}>
          <div className={c.baris}>
            <span className={c.mono}>{terikat.username}</span>
            <Chip nada="aman">Terhubung</Chip>
            <Chip nada={terikat.ttd ? "aman" : undefined}>{terikat.ttd ? "Tanda tangan ada" : "Tanda tangan belum diunggah"}</Chip>
          </div>
          <button type="button" className={c.tombolLembut} style={{ alignSelf: "flex-start" }} onClick={resetPin} disabled={sibuk}>
            <Key size={16} aria-hidden="true" /> Reset PIN
          </button>
        </div>
      )}
      {akun.status === "siap" && !terikat && (
        <div className={c.tumpukRapat}>
          <Isian label="Nama kepala sekolah" bantu="Dipakai sebagai nama akun. Kepala sekolah bisa mengubah nama di rapor sendiri setelah masuk." nilai={nama} onUbah={setNama} />
          <p className={c.kartuSub}>Username: <span className={c.mono}>{usernameKepsek(kini.nir.kode_akun)}</span></p>
          <button type="button" className={c.tombolUtama} style={{ alignSelf: "flex-start" }} onClick={buatAkun} disabled={sibuk || !nama.trim()}>
            <UserPlus size={16} weight="bold" aria-hidden="true" /> Buat akun kepala sekolah
          </button>
        </div>
      )}
      {pin?.length > 0 && (
        <div className={c.tumpukRapat} style={{ marginTop: 16 }}>
          <Pesan nada="peringatan" judul="Rahasia"><ShieldWarning size={16} weight="fill" aria-hidden="true" style={{ verticalAlign: "-3px" }} /> {peringatanRahasia("kepala sekolah")}</Pesan>
          <div className={c.gulir}>
            <table className={c.tabel}>
              <thead><tr><th>Akun</th><th>Username</th><th>PIN</th></tr></thead>
              <tbody>{pin.map((p) => <tr key={p.username}><td>{p.nama}</td><td className={c.mono}>{p.username}</td><td className={c.mono}>{p.pin}</td></tr>)}</tbody>
            </table>
          </div>
          <div className={c.baris}>
            <button type="button" className={c.tombolUtama} onClick={() => unduhPin({ baris: pin, sekolah: sekolahNama, periode: "", jenis: "kepala sekolah" }).catch((e) => beriTahu(String(e?.message ?? e), "bahaya"))}>
              <DownloadSimple size={16} weight="bold" aria-hidden="true" /> Unduh Excel PIN
            </button>
            <button type="button" className={c.tombolAbu} onClick={() => setPin(null)}>Tutup dan hapus dari layar</button>
          </div>
        </div>
      )}
    </Kartu>
  );
}
