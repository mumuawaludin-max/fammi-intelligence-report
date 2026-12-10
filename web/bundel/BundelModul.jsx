import { useEffect, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { ArrowRight } from "@phosphor-icons/react";
import DemoReportViewer from "../src/pages/demo/DemoReportViewer";
import IkonSistem from "../src/pages/demo/IkonSistem";
import { cariSistem, cariTampilan } from "../src/pages/demo/demoSystems";
import { JaringLatar, JanjiFammi, MerekFammi } from "../src/pages/login/MerekFammi";
import { CATATAN_DEMO } from "../src/pages/demo/DemoBilah";
import tokens from "../src/pages/login/loginTokens.module.css";
import styles from "./BundelModul.module.css";
import { laporanHtml, tampilanLain } from "virtual:bundel-ekstra";

/**
 * Pembuka bundel satu modul: daftar sudut pandang (peran) modul itu, lalu penampil demo yang sama
 * dengan aplikasi. Tidak ada kode demo dan tidak ada panggilan server untuk prototipe; tampilan
 * berjenis "akun" diisi lewat tampilanLain dari modul virtual bundel (lihat bangun.mjs).
 */
const TAMPILAN_LAIN = tampilanLain;

function idDariHash(sistemId) {
  const id = decodeURIComponent(window.location.hash.slice(1));
  const t = cariTampilan(id);
  return t && t.sistem === sistemId ? id : null;
}

export default function BundelModul({ sistemId }) {
  const sistem = cariSistem(sistemId);
  const [tampilanId, setTampilanId] = useState(() => idDariHash(sistemId));
  const sesi = {
    availableSystems: [sistemId],
    htmlReports: [sistemId],
    expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
  };

  useEffect(() => {
    const dengar = () => setTampilanId(idDariHash(sistemId));
    window.addEventListener("hashchange", dengar);
    return () => window.removeEventListener("hashchange", dengar);
  }, [sistemId]);

  useEffect(() => {
    document.title = `${sistem.judul} · Demo Fammi`;
  }, [sistem]);

  function buka(id) {
    window.location.hash = id ? encodeURIComponent(id) : "";
    setTampilanId(id);
    window.scrollTo(0, 0);
  }

  const tampilan = tampilanId ? cariTampilan(tampilanId) : null;
  const Lain = tampilan && TAMPILAN_LAIN[tampilan.jenis];

  return (
    <MotionConfig reducedMotion="user">
      {tampilan && Lain ? (
        <Lain tampilan={tampilan} sistem={sistem} onKembali={() => buka(null)} />
      ) : tampilan ? (
        <DemoReportViewer
          tampilanId={tampilanId}
          sesi={sesi}
          onKembali={() => buka(null)}
          ambilLaporanHtml={async () => ({ status: "ok", html: laporanHtml })}
          onSesiMati={() => {}}
        />
      ) : (
        <Pemilih sistem={sistem} onBuka={buka} />
      )}
    </MotionConfig>
  );
}

function Pemilih({ sistem, onBuka }) {
  return (
    <div className={`${tokens.scope} ${styles.layar}`}>
      <div className={styles.latar} aria-hidden="true">
        <JaringLatar />
      </div>
      <header className={styles.atas}>
        <MerekFammi />
      </header>
      <main className={styles.isi}>
        <motion.section
          className={`${styles.kartu} ${styles[`warna_${sistem.warna}`]}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.kepala}>
            <span className={styles.ikon}><IkonSistem nama={sistem.ikon} size={30} /></span>
            <span className={styles.nomor}>{sistem.nomor}</span>
          </div>
          <h1 className={styles.judul}>{sistem.judul}</h1>
          <p className={styles.desk}>{sistem.deskripsi}</p>
        </motion.section>

        <h2 className={styles.subjudul}>Pilih tampilan</h2>
        <ul className={styles.daftar}>
          {sistem.tampilan.map((t, i) => (
            <motion.li
              key={t.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            >
              <button type="button" className={styles.tombol} onClick={() => onBuka(t.id)}>
                <span>
                  <span className={styles.grup}>{t.grup}</span>
                  <span className={styles.label}>{t.label}</span>
                </span>
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </button>
            </motion.li>
          ))}
        </ul>
        <p className={styles.catatan}>{CATATAN_DEMO}</p>
      </main>
      <footer className={styles.bawah}>
        <JanjiFammi />
      </footer>
    </div>
  );
}
