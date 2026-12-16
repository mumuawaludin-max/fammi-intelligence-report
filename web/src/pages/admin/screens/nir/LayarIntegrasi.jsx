// Layar Integrasi Superhuman: status secret lewat aksi uji koneksi (daftar-folder). Token tidak
// pernah dibaca browser; yang terlihat hanya berhasil atau kode galat dari Edge Function.

import { useState } from "react";
import { ArrowSquareOut, PlugsConnected } from "@phosphor-icons/react";
import { ujiKoneksi, daftarFolder } from "../../../nir/lib/superhuman/klien.js";
import { useNir } from "./konteks.js";
import { Kartu, Pesan, Stat } from "./ui.jsx";
import c from "./nirCms.module.css";

/** Runbook pemasangan secret dan Edge Function (diperbarui orkestrator bila dokumennya pindah). */
export const TAUTAN_RUNBOOK = "https://github.com/mumuawaludin-max/fammi-intelligence-report/blob/master/docs/nir/superhuman-api.md#6-pemasangan";

const SARAN = {
  belum_dikonfigurasi: "Secret SUPERHUMAN_API_TOKEN belum dipasang di Supabase. Pasang lewat Dashboard > Project Settings > Edge Functions > Secrets, lalu uji lagi.",
  fungsi_tidak_tersedia: "Edge Function nir-superhuman belum dideploy. Deploy lewat Dashboard > Edge Functions sesuai runbook.",
  tidak_berizin: "Superhuman menolak token. Buat token baru (baca saja) lalu ganti nilai secret.",
  bukan_admin: "Akun ini bukan Admin Fammi.",
  tidak_masuk: "Sesi habis. Masuk ulang lalu uji lagi.",
};

export default function LayarIntegrasi() {
  const { klien } = useNir();
  const [hasil, setHasil] = useState(null);
  const [folder, setFolder] = useState(null);
  const [sibuk, setSibuk] = useState(false);

  async function uji() {
    setSibuk(true);
    setFolder(null);
    const r = await ujiKoneksi(klien);
    setHasil({ ...r, waktu: new Date() });
    if (r.ok) {
      const f = await daftarFolder(klien);
      if (f.ok) setFolder(f.folder);
    }
    setSibuk(false);
  }

  return (
    <div className={c.tumpuk}>
      <Kartu
        judul="Koneksi ke Superhuman Docs"
        sub="Token API disimpan sebagai secret Edge Function nir-superhuman. Browser tidak pernah memegang token; layar ini hanya menguji apakah fungsi bisa membaca daftar folder."
        aksi={(
          <button type="button" className={c.tombolUtama} onClick={uji} disabled={sibuk}>
            <PlugsConnected size={18} weight="bold" aria-hidden="true" />
            {sibuk ? "Menguji..." : "Uji koneksi"}
          </button>
        )}
      >
        {!hasil && <Pesan nada="ungu">Belum diuji di sesi ini. Tekan Uji koneksi.</Pesan>}
        {hasil?.ok && (
          <div className={c.tumpuk}>
            <Pesan nada="aman" judul="Terhubung">Secret terpasang dan Superhuman menjawab. Diuji {hasil.waktu.toLocaleTimeString("id-ID")}.</Pesan>
            <div className={c.statGrid}>
              <Stat angka={hasil.jumlah_folder} label="Folder terbaca" />
            </div>
            {folder?.length > 0 && (
              <div className={c.gulir}>
                <table className={c.tabel}>
                  <thead><tr><th>Folder</th><th>ID</th></tr></thead>
                  <tbody>
                    {folder.slice(0, 20).map((f) => <tr key={f.id}><td>{f.nama}</td><td className={c.mono}>{f.id}</td></tr>)}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        {hasil && !hasil.ok && (
          <Pesan nada={hasil.kode === "belum_dikonfigurasi" ? "peringatan" : "bahaya"} judul={hasil.kode === "belum_dikonfigurasi" ? "Secret belum dipasang" : "Koneksi gagal"}>
            <p>{hasil.pesan}</p>
            {SARAN[hasil.kode] && <p style={{ marginTop: 6 }}>{SARAN[hasil.kode]}</p>}
            <p className={c.kecil} style={{ marginTop: 6 }}>Kode: <span className={c.mono}>{hasil.kode}</span></p>
          </Pesan>
        )}
      </Kartu>
      <Kartu judul="Pemasangan" sub="Langkah lengkap, termasuk deploy Edge Function dan cara membatalkannya, ada di runbook.">
        <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
          <li>Buat token API Superhuman yang hanya bisa membaca folder rapor sekolah.</li>
          <li>Tambahkan secret <span className={c.mono}>SUPERHUMAN_API_TOKEN</span> di Supabase Dashboard.</li>
          <li>Deploy Edge Function <span className={c.mono}>nir-superhuman</span> dengan Verify JWT aktif.</li>
          <li>Kembali ke layar ini dan tekan Uji koneksi.</li>
          <li>Tangkap ulang sidik formula template lewat Template Laporan, lalu simpan sebagai versi baru.</li>
        </ol>
        <p style={{ marginTop: 14 }}>
          <a className={c.tautan} href={TAUTAN_RUNBOOK} target="_blank" rel="noopener noreferrer">
            Buka runbook <ArrowSquareOut size={14} weight="bold" aria-hidden="true" style={{ verticalAlign: "-2px" }} />
          </a>
        </p>
      </Kartu>
    </div>
  );
}
