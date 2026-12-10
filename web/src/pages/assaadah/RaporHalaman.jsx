import { createContext, useContext } from "react";
import { motion } from "motion/react";
import { Lightbulb } from "@phosphor-icons/react";
import { Ikon } from "./ikonRapor";
import BisaDijelaskan from "./InfoCara";
import { INFO_CONTOH } from "./raporMeta";
import { lebarBatang, nadaBatangSah, nadaSah, tinggiKolom } from "./raporAturan";
import s from "./rapor.module.css";

const GERAK = [0.22, 1, 0.36, 1];

// Data contoh tidak punya penjelasan per kartu; dialog cara hitungnya memakai INFO_CONTOH.
const KonteksContoh = createContext(false);

/** Angka atau kartu yang diklik untuk membuka cara hitungnya (pengganti tombol (i)). */
function Jelas({ info, ...lain }) {
  const contoh = useContext(KonteksContoh);
  return <BisaDijelaskan info={info ?? (contoh ? INFO_CONTOH : null)} {...lain} />;
}

/** Isi satu halaman rapor (di bawah baris judul). Tata letak umum, kecuali halaman Keluarga. */
export default function RaporHalaman({ halaman, contoh = false }) {
  return <KonteksContoh.Provider value={contoh}>{halaman.tata === "keluarga" ? <TataKeluarga isi={halaman.keluarga} /> : <TataUmum halaman={halaman} />}</KonteksContoh.Provider>;
}

function TataUmum({ halaman }) {
  return (
    <div className={s.grid}>
      <Muncul urutan={0}>
        <KartuKpi kpi={halaman.kpi} catatan={halaman.kpiCatatan} />
      </Muncul>
      <Muncul urutan={1}>
        <KartuTemuan temuan={halaman.temuan} />
      </Muncul>
      {(halaman.panel ?? []).map((p, i) => (
        <Muncul key={i} urutan={2 + i}>
          <Panel panel={p} />
        </Muncul>
      ))}
    </div>
  );
}

function Muncul({ urutan, children }) {
  return (
    <motion.div
      style={{ minWidth: 0, minHeight: 0, display: "grid" }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.05 + urutan * 0.06, ease: GERAK }}
    >
      {children}
    </motion.div>
  );
}

function Chip({ chip, className = "" }) {
  if (!chip?.teks) return null;
  return (
    <span className={`${s.chip} ${s[`c_${nadaSah(chip.nada, "netral")}`]} ${className}`} title={chip.teks}>
      {chip.ikon && <Ikon nama={chip.ikon} size={12} />}
      {chip.teks}
    </span>
  );
}

function Ubin({ ikon, nada = "ungu", besar = 18 }) {
  return (
    <span className={`${s.ubin} ${s[`u_${nadaSah(nada)}`]}`}>
      <Ikon nama={ikon} size={besar} />
    </span>
  );
}

function KartuKpi({ kpi = [], catatan }) {
  return (
    <section className={s.kartu} aria-label="Angka kunci">
      <div className={s.kpiDeret} data-jumlah={kpi.length}>
        {kpi.map((k, i) => (
          <Jelas key={i} info={k.info} judul={k.label} className={s.kpi} aria-label={`${k.label} ${k.nilai}`}>
            <Ubin ikon={k.ikon} nada={k.ikonNada ?? k.nada} />
            <p className={`${s.kpiNilai} ${s[`t_${nadaSah(k.nada)}`]}`}>{k.nilai}</p>
            <p className={s.kpiLabel}>{k.label}</p>
            <Chip chip={k.chip} />
          </Jelas>
        ))}
      </div>
      {catatan?.teks && (
        <p className={s.kpiCatatan}>
          <Ikon nama={catatan.ikon} size={15} />
          {catatan.teks}
        </p>
      )}
    </section>
  );
}

function KartuTemuan({ temuan }) {
  return (
    <Jelas as="section" info={temuan.info} judul={temuan.label} className={s.kartu} aria-label={temuan.label}>
      <div className={s.temuanKepala}>
        <span className={s.labelTemuan}>{temuan.label}</span>
        <span className={s.lampu} aria-hidden="true">
          <Lightbulb size={18} weight="fill" />
        </span>
      </div>
      {Array.isArray(temuan.butir) && temuan.butir.length ? (
        <ol className={s.temuanButir}>
          {temuan.butir.map((b, i) => (
            <li key={i}>
              <span className={s.nomorButir}>{i + 1}</span>
              {b}
            </li>
          ))}
        </ol>
      ) : (
        <p className={s.temuanTeks}>{temuan.teks}</p>
      )}
    </Jelas>
  );
}

function KepalaPanel({ panel }) {
  return (
    <div className={s.panelKepala}>
      <Ubin ikon={panel.ikon} besar={17} />
      <h3 className={s.panelJudul}>{panel.judul}</h3>
      {panel.catatan && <span className={s.panelCatatan}>{panel.catatan}</span>}
    </div>
  );
}

function Panel({ panel }) {
  if (panel.jenis === "unit") return <PanelUnit panel={panel} />;
  return (
    <Jelas as="section" info={panel.info} judul={panel.judul} className={s.kartu} aria-label={panel.judul}>
      <KepalaPanel panel={panel} />
      {panel.jenis === "kolom" && <GrafikKolom kolom={panel.kolom} lebar={panel.lebar} />}
      {panel.jenis === "batang" && <DaftarBatang baris={panel.baris} maks={panel.maks} labelNada={panel.labelNada} />}
      {panel.jenis === "status" && (
        <ul className={s.statusDaftar}>
          {panel.baris.map((b, i) => (
            <li key={i} className={s.statusBaris}>
              <span>{b.label}</span>
              <Chip chip={b.chip} />
            </li>
          ))}
        </ul>
      )}
      {panel.jenis === "agenda" && (
        <ul className={s.statusDaftar}>
          {panel.baris.map((b, i) => (
            <li key={i} className={s.agendaBaris}>
              <Ubin ikon={b.ikon} nada={b.nada} besar={16} />
              <span className={s.agendaTeks}>{b.label}</span>
              <Chip chip={b.chip} />
            </li>
          ))}
        </ul>
      )}
      {panel.kaki?.teks && (
        <p className={s.kaki}>
          <Ikon nama={panel.kaki.ikon} size={17} className={s.kakiIkon} />
          {panel.kaki.teks}
        </p>
      )}
    </Jelas>
  );
}

function PanelUnit({ panel }) {
  return (
    <Jelas as="section" info={panel.info} judul={panel.nama} className={s.kartu} aria-label={panel.nama}>
      <div className={s.unitKepala}>
        <span className={s.unitKode}>{panel.kode}</span>
        <div>
          <p className={s.unitNama}>{panel.nama}</p>
          <p className={s.unitSub}>{panel.sub}</p>
        </div>
        {panel.status && (
          <span className={s.unitStatus}>
            <Chip chip={{ ...panel.status, ikon: panel.status.nada === "aman" ? "cek" : "awas" }} />
          </span>
        )}
      </div>
      <DaftarBatang baris={panel.baris} />
    </Jelas>
  );
}

function DaftarBatang({ baris = [], maks = 100, labelNada }) {
  return (
    <div className={s.batangDaftar}>
      {baris.map((b, i) => {
        const nada = nadaBatangSah(b.nada, "netral");
        const label = labelNada ? nadaBatangSah(labelNada) : nada;
        return (
          <div key={i} className={s.batangBaris} data-chip={b.chip ? "ya" : "tidak"}>
            <div style={{ minWidth: 0 }}>
              <div className={s.batangAtas}>
                <span className={`${s.batangLabel} ${s[`l_${label}`]}`}>{b.label}</span>
                <span className={`${s.batangNilai} ${s[`l_${label}`]}`}>{b.teks}</span>
              </div>
              <div className={s.jalur}>
                <motion.div
                  className={`${s.isi} ${s[`b_${nada}`]}`}
                  style={{ width: `${lebarBatang(b.nilai, maks)}%` }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.8, delay: 0.15 + i * 0.07, ease: GERAK }}
                />
              </div>
            </div>
            {b.chip && <Chip chip={b.chip} className={s.chipKanan} />}
          </div>
        );
      })}
    </div>
  );
}

function GrafikKolom({ kolom = [], lebar }) {
  const tinggi = tinggiKolom(kolom);
  return (
    <div className={s.kolomGrafik} data-lebar={lebar ? "ya" : "tidak"} role="img" aria-label={kolom.map((k) => `${k.label} ${k.teks}`).join(", ")}>
      {kolom.map((k, i) => {
        const t = tinggi[i];
        const kosong = t === null || t === 0;
        return (
          <div key={i} className={s.kolom}>
            <span className={s.kolomAngka} data-kosong={kosong ? "ya" : "tidak"}>
              {k.teks}
            </span>
            {kosong ? (
              <span className={s.batangKolom} data-kosong="ya" />
            ) : (
              <motion.span
                className={s.batangKolom}
                data-sorot={k.sorot ? "ya" : "tidak"}
                style={{ height: `calc((100% - 44px) * ${t / 100})` }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.7, delay: 0.15 + i * 0.04, ease: GERAK }}
              />
            )}
            <span className={s.kolomLabel}>{k.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function TataKeluarga({ isi }) {
  return (
    <>
      <div className={s.keluargaAtas}>
        <Muncul urutan={0}>
          <Jelas as="section" info={isi.info} judul={isi.kepala[0]?.judul ?? "Pencatatan di rumah"} className={s.kartu} aria-label="Pencatatan di rumah">
            <div className={s.keluargaKepala}>
              {isi.kepala.map((k, i) => (
                <div key={i} className={s.keluargaJudul}>
                  <Ubin ikon={k.ikon} besar={17} />
                  <div>
                    <h3>{k.judul}</h3>
                    <p>{k.sub}</p>
                  </div>
                </div>
              ))}
            </div>
            <GrafikKolom kolom={isi.kolom} />
          </Jelas>
        </Muncul>
        <div className={s.sorotanTumpuk}>
          {isi.sorotan.map((o, i) => (
            <Muncul key={i} urutan={1 + i}>
              <Sorotan sorotan={o} />
            </Muncul>
          ))}
        </div>
      </div>
      <Muncul urutan={3}>
        <Jelas as="section" info={isi.infoBulanan} judul="Salat per Bulan" className={`${s.kartu} ${s.bulanan}`} aria-label="Rekap per bulan">
          {isi.bulanan.map((b, i) => (
            <div key={i} className={s.bulananBaris}>
              <span className={s.bulananLabel}>{b.label}</span>
              {b.sel.map((c, j) => (
                <span key={j} className={`${s.sel} ${s[`c_${nadaSah(c.nada, "netral")}`]}`}>
                  {c.label} <b>{c.teks}</b>
                </span>
              ))}
            </div>
          ))}
        </Jelas>
      </Muncul>
      {isi.catatan?.teks && (
        <Muncul urutan={4}>
          <Jelas as="p" info={isi.catatan.info} judul="Catatan Salat" className={s.catatanHijau}>
            <Ikon nama={isi.catatan.ikon} size={22} />
            <span style={{ flex: 1 }}>{isi.catatan.teks}</span>
          </Jelas>
        </Muncul>
      )}
    </>
  );
}

function Sorotan({ sorotan }) {
  const nada = sorotan.nada === "aman" ? "aman" : "perhatian";
  return (
    <Jelas as="section" info={sorotan.info} judul={sorotan.judul} className={`${s.sorotan} ${s[`s_${nada}`]}`} aria-label={sorotan.judul}>
      <div>
        <div className={s.sorotanJudul}>
          <Ubin ikon={sorotan.ikon} nada={nada} besar={16} />
          {sorotan.judul}
        </div>
        <p className={s.sorotanNilai}>{sorotan.nilai}</p>
        <p className={s.sorotanSub}>{sorotan.sub}</p>
      </div>
      {sorotan.rincian?.length ? (
        <ul className={s.rincian}>
          {sorotan.rincian.map((r) => (
            <li key={r.label}>
              <span>{r.label}</span>
              <b>{r.teks}</b>
            </li>
          ))}
        </ul>
      ) : sorotan.cincin !== undefined ? (
        <Cincin nilai={sorotan.cincin} ikon={sorotan.ikon} />
      ) : null}
    </Jelas>
  );
}

function Cincin({ nilai, ikon }) {
  const r = 24;
  const keliling = 2 * Math.PI * r;
  const isi = Math.max(0, Math.min(100, Number(nilai) || 0)) / 100;
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r={r} fill="none" stroke="var(--as-perhatian-muda)" strokeWidth="7" />
      <motion.circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        stroke="var(--as-perhatian)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={keliling}
        transform="rotate(-90 32 32)"
        initial={{ strokeDashoffset: keliling }}
        animate={{ strokeDashoffset: keliling * (1 - isi) }}
        transition={{ duration: 1, delay: 0.25, ease: GERAK }}
      />
      <foreignObject x="20" y="20" width="24" height="24">
        <span style={{ display: "grid", placeItems: "center", width: 24, height: 24, color: "var(--as-perhatian)" }}>
          <Ikon nama={ikon} size={18} />
        </span>
      </foreignObject>
    </svg>
  );
}
