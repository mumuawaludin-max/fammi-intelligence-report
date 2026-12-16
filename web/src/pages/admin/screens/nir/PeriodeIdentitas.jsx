// Langkah Identitas (7.1 langkah 5 dan 6): cocokkan siswa periode ini dengan registri murid
// sekolah. Empat kelompok: cocok, perlu konfirmasi, baru, hilang. Keputusan admin atas antrian
// disimpan sebagai alias saat draf ditulis.

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, UserPlus } from "@phosphor-icons/react";
import { cocokkanIdentitas, keputusanBaruMassal, terapkanKeputusan } from "../../../nir/lib/identitas.js";
import { useNir } from "./konteks.js";
import { muatBahanRegistri } from "./data.js";
import { pesanGalatNir, registriIdentitas } from "./alat.js";
import { Chip, Kosong, Pesan } from "./ui.jsx";
import c from "./nirCms.module.css";

const LABEL_ALASAN = {
  lebih_dari_satu_calon: "lebih dari satu calon",
  calon_sudah_dipakai: "calon sudah dipakai siswa lain",
  ejaan_mirip: "ejaan mirip",
  nama_satu_kata: "nama satu kata",
  tanpa_calon: "tanpa calon",
};
const LABEL_CARA = { persis: "nama sama", alias: "lewat alias", pindah_kelas: "pindah kelas" };
const PER_HALAMAN = 50;

export default function PeriodeIdentitas({ template, alur, ubah, onSelesai }) {
  const { klien, beriTahu, sekolahId } = useNir();
  const [registri, setRegistri] = useState(null);
  const [pilihan, setPilihan] = useState(() => alur.identitas?.pilihan ?? {});
  const [tab, setTab] = useState("antrian");
  const [batas, setBatas] = useState(PER_HALAMAN);

  useEffect(() => {
    let batal = false;
    muatBahanRegistri(klien, sekolahId)
      .then((b) => { if (!batal) setRegistri(registriIdentitas(b)); })
      .catch((e) => { if (!batal) beriTahu(pesanGalatNir(e), "bahaya"); });
    return () => { batal = true; };
  }, [klien, beriTahu, sekolahId]);

  const cocok = useMemo(() => {
    if (!registri) return null;
    const urutan = template.sumber?.jenjang?.urutan;
    return cocokkanIdentitas(alur.dataset.siswa, registri, { urutan_jenjang: Array.isArray(urutan) ? urutan : "alami" });
  }, [registri, alur.dataset, template]);

  if (!cocok) return <p className={c.redup}>Membaca registri murid sekolah...</p>;

  const antrian = cocok.antrian;
  const belum = antrian.filter((a) => !(a.kunci_sumber in pilihan)).length;
  const tanpaUsulan = antrian.filter((a) => !a.usulan?.length && !(a.kunci_sumber in pilihan)).length;
  const dipakai = new Map(Object.entries(pilihan).filter(([, v]) => v).map(([k, v]) => [v, k]));
  const kelompok = [
    { id: "antrian", label: "Perlu konfirmasi", n: antrian.length, nada: belum ? "peringatan" : "aman" },
    { id: "cocok", label: "Cocok", n: cocok.cocok.length, nada: "aman" },
    { id: "baru", label: "Baru", n: cocok.baru.length, nada: "ungu" },
    { id: "hilang", label: "Hilang", n: cocok.hilang.length },
  ];

  function pilih(kunci, muridId) {
    setPilihan((p) => ({ ...p, [kunci]: muridId }));
  }

  function massal() {
    const k = keputusanBaruMassal(cocok).filter((x) => !(x.kunci_sumber in pilihan));
    setPilihan((p) => ({ ...p, ...Object.fromEntries(k.map((x) => [x.kunci_sumber, null])) }));
    beriTahu(`${k.length} siswa ditandai sebagai siswa baru.`, "aman");
  }

  function lanjut() {
    const keputusan = antrian.map((a) => ({ kunci_sumber: a.kunci_sumber, murid_id: pilihan[a.kunci_sumber] ?? null })).filter((x) => x.kunci_sumber in pilihan);
    const hasil = terapkanKeputusan(cocok, keputusan);
    if (hasil.ditolak.length) return beriTahu(`Keputusan ditolak: ${hasil.ditolak.map((d) => `${d.kunci_sumber} (${d.kode})`).join(", ")}`, "bahaya");
    if (hasil.sisa_antrian > 0) return beriTahu(`${hasil.sisa_antrian} siswa belum diputuskan.`, "bahaya");
    ubah({ identitas: { pilihan, ringkas: { cocok: cocok.cocok.length, baru: cocok.baru.length, hilang: cocok.hilang.length, antrian: antrian.length } } });
    onSelesai(hasil);
  }

  const daftar = tab === "antrian" ? antrian : tab === "cocok" ? cocok.cocok : tab === "baru" ? cocok.baru : cocok.hilang;

  return (
    <div className={c.tumpuk}>
      {!registri.ada_periode_terbit && <Pesan nada="ungu">Sekolah ini belum punya periode terbit. Semua siswa dicatat sebagai murid baru dan mendapat tautan baru.</Pesan>}
      <div className={c.kelompokTab} role="tablist" aria-label="Kelompok identitas">
        {kelompok.map((k) => (
          <button key={k.id} type="button" role="tab" aria-selected={tab === k.id} className={c.tab} data-aktif={tab === k.id || undefined} onClick={() => { setTab(k.id); setBatas(PER_HALAMAN); }}>
            {k.label} <Chip nada={k.nada}>{k.n}</Chip>
          </button>
        ))}
      </div>

      {tab === "antrian" && antrian.length > 0 && (
        <div className={c.barisAntara}>
          <p className={c.redup}>{belum ? `${belum} dari ${antrian.length} belum diputuskan.` : "Semua sudah diputuskan."}</p>
          <button type="button" className={c.tombolLembut} onClick={massal} disabled={!tanpaUsulan}>
            <UserPlus size={16} weight="bold" aria-hidden="true" /> Jadikan siswa baru ({tanpaUsulan} tanpa usulan)
          </button>
        </div>
      )}

      {!daftar.length && <Kosong>Tidak ada siswa di kelompok ini.</Kosong>}

      {tab === "antrian" && daftar.slice(0, batas).map((a) => {
        const p = pilihan[a.kunci_sumber];
        return (
          <div key={a.kunci_sumber} className={c.kartuLembut}>
            <div className={c.barisAntara}>
              <div>
                <p className={c.tebal}>{a.nama}</p>
                <p className={c.kecil}>{a.kelas_kunci} · {a.alasan.map((x) => LABEL_ALASAN[x] ?? x).join(", ")}</p>
              </div>
              {a.kunci_sumber in pilihan ? <Chip nada="aman">{p ? "sama dengan murid lama" : "siswa baru"}</Chip> : <Chip nada="peringatan">belum diputuskan</Chip>}
            </div>
            <div className={c.usulan} role="group" aria-label={`Pilihan identitas ${a.nama}`}>
              {a.usulan.map((u) => {
                const dipakaiLain = dipakai.has(u.murid_id) && dipakai.get(u.murid_id) !== a.kunci_sumber;
                return (
                  <button key={u.murid_id} type="button" className={c.usulanPilih} data-aktif={p === u.murid_id || undefined} aria-pressed={p === u.murid_id} disabled={dipakaiLain} onClick={() => pilih(a.kunci_sumber, u.murid_id)}>
                    Sama dengan siswa ini: <b>{u.nama}</b> ({u.kelas_terakhir ?? "-"}, kemiripan {Math.round(u.skor * 100)}%){dipakaiLain ? " · sudah dipilih untuk siswa lain" : ""}
                  </button>
                );
              })}
              <button type="button" className={c.usulanPilih} data-aktif={(a.kunci_sumber in pilihan && p === null) || undefined} aria-pressed={a.kunci_sumber in pilihan && p === null} aria-label={`Siswa baru (tautan baru) untuk ${a.nama}`} onClick={() => pilih(a.kunci_sumber, null)}>
                Siswa baru (tautan baru)
              </button>
            </div>
          </div>
        );
      })}

      {tab !== "antrian" && daftar.length > 0 && (
        <div className={c.gulir}>
          <table className={c.tabel}>
            <thead><tr><th>Nama</th><th>{tab === "hilang" ? "Kelas terakhir" : "Kunci"}</th>{tab === "cocok" && <th>Cara</th>}</tr></thead>
            <tbody>
              {daftar.slice(0, batas).map((x) => (
                <tr key={x.kunci_sumber ?? x.murid_id}>
                  <td>{x.nama}</td>
                  <td className={c.mono}>{tab === "hilang" ? x.kelas_terakhir ?? "-" : x.kunci_sumber}</td>
                  {tab === "cocok" && <td>{LABEL_CARA[x.cara] ?? x.cara}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {daftar.length > batas && <button type="button" className={c.tombolTeks} onClick={() => setBatas((b) => b + PER_HALAMAN)}>Tampilkan {Math.min(PER_HALAMAN, daftar.length - batas)} lagi</button>}
      {tab === "hilang" && cocok.hilang.length > 0 && <p className={c.kecil}>Siswa hilang tetap terdaftar. Bila lulus atau pindah, nonaktifkan di layar Akun & Tautan.</p>}

      <div className={c.barisAntara}>
        <p className={c.kecil}>Keputusan "sama dengan siswa ini" disimpan sebagai alias, jadi periode berikutnya cocok otomatis.</p>
        <button type="button" className={c.tombolUtama} onClick={lanjut} disabled={belum > 0}>Pratinjau <ArrowRight size={16} weight="bold" aria-hidden="true" /></button>
      </div>
    </div>
  );
}
