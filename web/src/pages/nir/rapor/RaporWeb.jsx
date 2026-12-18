// Halaman rapor web orang tua (tanpa login). Satu RPC publik, saringan periode di halaman
// (bawaan periode terbit terbaru), dan keadaan memuat, tidak berlaku, batas laju, serta gagal
// jaringan. Tidak ada formulir dan tidak ada penyimpanan di perangkat (K11, K12).

import { useEffect, useMemo, useRef, useState } from "react";
import tokens from "../nirTokens.module.css";
import { IkonKotak, Kartu, KeadaanPesan, Kerangka, Pemilih } from "../bersama/Ui.jsx";
import { logoAman } from "../bersama/tautan.js";
import RaporIsi from "./RaporIsi.jsx";
import { useRaporPublik } from "./useRaporPublik.js";
import { JUDUL_HALAMAN, META_RAPOR, opsiPeriode, pilihPeriode, seriTren, trenAktif } from "./raporAlat.js";
import css from "./rapor.module.css";

/** Pasang meta noindex dan no-referrer serta judul generik selama halaman terbuka. */
function useMetaRapor() {
  useEffect(() => {
    const dipulihkan = [];
    for (const { name, content } of META_RAPOR) {
      const ada = document.head.querySelector(`meta[name="${name}"]`);
      if (ada) {
        const asli = ada.getAttribute("content") ?? "";
        ada.setAttribute("content", content);
        dipulihkan.push(() => ada.setAttribute("content", asli));
      } else {
        const baru = document.createElement("meta");
        baru.setAttribute("name", name);
        baru.setAttribute("content", content);
        document.head.appendChild(baru);
        dipulihkan.push(() => baru.remove());
      }
    }
    const judulAsli = document.title;
    document.title = JUDUL_HALAMAN;
    return () => {
      document.title = judulAsli;
      for (const pulihkan of dipulihkan) pulihkan();
    };
  }, []);
}

function Kepala({ periode }) {
  const logo = logoAman(periode?.sekolah?.logo_url);
  const [logoGagal, setLogoGagal] = useState(false);
  const tt = periode?.template;
  return (
    <header className={css.kepala}>
      <div className={css.kepalaIsi}>
        {logo && !logoGagal ? (
          <img className={css.logo} src={logo} alt="" referrerPolicy="no-referrer" onError={() => setLogoGagal(true)} />
        ) : (
          <IkonKotak nama="school" nada="lembut" />
        )}
        <span className={css.pemisah} aria-hidden="true" />
        <div>
          <div className={css.kepalaJudul}>{tt?.tampilan?.judul_web || tt?.nama || "Rapor"}</div>
          {periode?.sekolah?.nama && <div className={css.kepalaSekolah}>{periode.sekolah.nama}</div>}
        </div>
      </div>
    </header>
  );
}

function Memuat() {
  return (
    <Kartu className={css.memuat} aria-busy="true" aria-live="polite">
      <span className={css.catatan} style={{ textAlign: "left" }}>Memuat rapor…</span>
      <Kerangka lebar="60%" tinggi={20} />
      <Kerangka lebar="35%" tinggi={40} />
      <Kerangka tinggi={12} />
      <Kerangka tinggi={72} />
    </Kartu>
  );
}

function Pesan({ keadaan, onCoba }) {
  if (keadaan === "batas_laju") {
    return (
      <Kartu>
        <KeadaanPesan ikon="warning" nada="merah" judul="Terlalu Banyak Percobaan">
          Tunggu beberapa menit, lalu muat ulang halaman ini.
        </KeadaanPesan>
      </Kartu>
    );
  }
  if (keadaan === "gagal") {
    return (
      <Kartu>
        <KeadaanPesan
          ikon="error"
          nada="abu"
          judul="Rapor Belum Bisa Dimuat"
          aksi={
            <button type="button" className={css.tombolCoba} onClick={onCoba}>
              Coba Lagi
            </button>
          }
        >
          Periksa sambungan internet, lalu coba lagi.
        </KeadaanPesan>
      </Kartu>
    );
  }
  return (
    <Kartu>
      <KeadaanPesan ikon="block" nada="abu" judul="Tautan Tidak Berlaku">
        Tautan rapor ini tidak berlaku. Mintalah tautan terbaru kepada wali kelas.
      </KeadaanPesan>
    </Kartu>
  );
}

/**
 * @param {{ token: string|null, klien: { rpc: Function } }} props
 */
export default function RaporWeb({ token, klien }) {
  useMetaRapor();
  const { keadaan, rapor, muatUlang } = useRaporPublik(klien, token);
  const [idPeriode, setIdPeriode] = useState(null);
  const daftar = useMemo(() => rapor?.periode ?? [], [rapor]);
  // Sekolah bertren: selalu bulan terakhir, bulan lain dibaca lewat grafik tren (tanpa pemilih).
  const bertren = keadaan === "siap" && trenAktif(rapor);
  const tren = useMemo(() => (bertren ? seriTren(daftar) : null), [bertren, daftar]);
  const periode = keadaan === "siap" ? (bertren ? daftar[0] : pilihPeriode(daftar, idPeriode)) : null;
  const l = periode?.template?.tampilan?.label ?? {};
  // Isi rapor dipasang ulang per periode, jadi fokus dikembalikan ke pemilih sesudah ganti.
  const fokusUlang = useRef(false);
  useEffect(() => {
    if (!fokusUlang.current) return;
    fokusUlang.current = false;
    document.getElementById("nir-pilih-periode")?.focus({ preventScroll: true });
  }, [periode?.id]);
  const gantiPeriode = (id) => {
    fokusUlang.current = true;
    setIdPeriode(id);
  };

  return (
    <div className={`${tokens.scope} ${css.halaman}`}>
      <Kepala periode={periode} />
      <main className={css.utama}>
        {keadaan === "memuat" && <Memuat />}
        {keadaan !== "memuat" && keadaan !== "siap" && <Pesan keadaan={keadaan} onCoba={muatUlang} />}
        {periode && (
          <>
            <RaporIsi
              key={periode.id}
              periode={periode}
              tren={tren}
              pemilihPeriode={
                bertren ? null : <Pemilih
                  id="nir-pilih-periode"
                  judul="Periode"
                  ikon="description"
                  gaya="pil"
                  pilihan={opsiPeriode(daftar)}
                  nilai={periode.id}
                  onGanti={gantiPeriode}
                />
              }
            />
            <p className={css.catatan}>
              {l.catatan_tautan ?? "Tautan ini khusus untuk orang tua atau wali. Mohon tidak dibagikan ke orang lain."}
            </p>
          </>
        )}
      </main>
    </div>
  );
}
