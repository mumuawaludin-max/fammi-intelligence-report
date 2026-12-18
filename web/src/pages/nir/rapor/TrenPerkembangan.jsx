// Tren perkembangan bulan ke bulan di rapor web orang tua (pemilik produk 2026-12-18). Tampil hanya
// bila sekolah menyalakan sakelar tren di CMS (rapor.tren) dan murid punya paling sedikit dua
// periode terbit dengan template yang sama. Grafiknya satu garis: pencapaian keseluruhan, atau satu
// karakter lewat chip saringan. Bulan dipilih dengan mengetuk titik atau tombol bulan di bawahnya,
// lalu rinciannya tampil di bawah grafik. Semua angka dibaca apa adanya dari data tiap periode;
// tidak ada selisih atau rata-rata yang dihitung di sini. Tindak lanjut tetap hanya di bagian
// bulan terakhir.

import { useEffect, useMemo, useRef, useState } from "react";
import { BarPersen } from "../bersama/Ui.jsx";
import Ikon from "../bersama/Ikon.jsx";
import { varNir, warnaKategori } from "../bersama/warna.js";
import { formatPersen } from "../lib/tampil.js";
import { karakterBelumDinilai, nilaiSeri, petaKarakter, warnaKarakter } from "./raporAlat.js";
import css from "./rapor.module.css";

const TINGGI = 196;
const ATAS = 28;
const BAWAH = 12;
const KIRI = 34;
const KANAN = 8;
// Jarak titik pertama dan terakhir dari tepi plot, supaya label angka tidak menabrak sumbu.
const SISIP = 28;
// Garis bantu tiap seperempat skala 0-100.
const GARIS_Y = [0, 1, 2, 3, 4].map((i) => i * 25);
const STRIP = "–";

function useLebar(ref, awal = 560) {
  const [lebar, setLebar] = useState(awal);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const amati = new ResizeObserver(([m]) => setLebar(Math.max(240, Math.round(m.contentRect.width))));
    amati.observe(el);
    return () => amati.disconnect();
  }, [ref]);
  return lebar;
}

function teks(persen, pembulatan) {
  return typeof persen === "number" ? formatPersen(persen, pembulatan) : STRIP;
}

/**
 * @param {{ id: string, seri: ReturnType<typeof import("./raporAlat.js").seriTren> }} props
 */
export default function TrenPerkembangan({ id, seri }) {
  const terbaru = seri[seri.length - 1].periode;
  const tt = terbaru.template;
  const l = tt.tampilan?.label ?? {};
  const pembulatan = tt.aturan?.pembulatan;
  const namaKar = useMemo(() => petaKarakter(tt), [tt]);

  const pilihanSeri = useMemo(
    () => [
      { id: "akhir", label: l.pencapaian ?? "Pencapaian" },
      ...(terbaru.siswa?.karakter ?? []).map((k) => ({ id: k.kode, label: namaKar.get(k.kode)?.nama ?? k.kode })),
    ],
    [terbaru, namaKar, l.pencapaian],
  );
  const [seriAktif, setSeriAktif] = useState("akhir");
  const [pilih, setPilih] = useState(seri.length - 1);
  const [sorot, setSorot] = useState(null);

  const wadah = useRef(null);
  const lebar = useLebar(wadah);
  const lebarPlot = lebar - KIRI - KANAN;
  const tinggiPlot = TINGGI - ATAS - BAWAH;
  const lebarTitik = lebarPlot - 2 * SISIP;
  const x = (i) => KIRI + SISIP + (seri.length === 1 ? lebarTitik / 2 : (i * lebarTitik) / (seri.length - 1));
  const y = (v) => ATAS + tinggiPlot * (1 - Math.min(100, Math.max(0, v)) / 100);

  const nilai = seri.map((t) => nilaiSeri(t, seriAktif));
  // Garis putus di bulan tanpa nilai (karakter belum dinilai), bukan disambung melompati.
  const ruas = [];
  let jalur = [];
  nilai.forEach((v, i) => {
    if (typeof v === "number") jalur.push(`${jalur.length ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`);
    else if (jalur.length) {
      ruas.push(jalur.join(""));
      jalur = [];
    }
  });
  if (jalur.length) ruas.push(jalur.join(""));

  const tanda = sorot ?? pilih;
  const titik = seri[pilih];
  const labelSeri = pilihanSeri.find((p) => p.id === seriAktif)?.label ?? "";
  const lebarKolom = seri.length > 1 ? lebarTitik / (seri.length - 1) : lebarTitik;
  const lebarTombol = Math.min(lebarKolom - 4, 72);

  return (
    <section id={id} className={css.bagian} aria-labelledby="nir-judul-tren">
      <div className={css.bagianKepala}>
        <h2 id="nir-judul-tren" className={css.judulBagian}>{l.tren_perkembangan ?? "Tren Perkembangan"}</h2>
      </div>

      <div className={css.saring} role="group" aria-label="Pilih grafik">
        {pilihanSeri.map((p) => (
          <button key={p.id} type="button" className={css.saringTombol} aria-pressed={seriAktif === p.id} onClick={() => setSeriAktif(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className={`${css.kartu} ${css.tren}`}>
        <p className={css.trenKet}>
          {labelSeri} per bulan. Ketuk titik atau bulan untuk melihat rinciannya.
        </p>
        <div ref={wadah} className={css.trenGrafik}>
          <svg width={lebar} height={TINGGI} viewBox={`0 0 ${lebar} ${TINGGI}`} role="img" aria-label={`Grafik ${labelSeri} per bulan`} onMouseLeave={() => setSorot(null)}>
            {GARIS_Y.map((g) => (
              <g key={g}>
                <line x1={KIRI} x2={lebar - KANAN} y1={y(g)} y2={y(g)} stroke={varNir("abu")} strokeWidth="1" />
                <text x={KIRI - 8} y={y(g)} dy="0.35em" textAnchor="end" className={css.trenSumbu}>{g}</text>
              </g>
            ))}
            {tanda != null && <line x1={x(tanda)} x2={x(tanda)} y1={ATAS} y2={ATAS + tinggiPlot} stroke={varNir("ungu-muda")} strokeWidth="2" />}
            {ruas.map((d) => (
              <path key={d} d={d} fill="none" stroke={varNir("ungu")} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className={css.trenGaris} />
            ))}
            {nilai.map((v, i) =>
              typeof v === "number" ? (
                <circle key={seri[i].id} cx={x(i)} cy={y(v)} r={i === tanda ? 7 : 5} fill={i === pilih ? varNir("ungu") : varNir("putih")} stroke={varNir("ungu")} strokeWidth="2.5" />
              ) : null,
            )}
            {typeof nilai[tanda] === "number" && (
              <text x={x(tanda)} y={y(nilai[tanda]) - 14} textAnchor="middle" className={css.trenNilai}>{teks(nilai[tanda], pembulatan)}</text>
            )}
            {/* Area ketuk selebar kolom bulan, lebih besar dari titiknya. Tombol bulan di bawah grafik
                adalah padanan untuk keyboard dan pembaca layar. */}
            {seri.map((t, i) => (
              <rect
                key={t.id}
                x={x(i) - lebarKolom / 2}
                y={0}
                width={lebarKolom}
                height={TINGGI}
                fill="transparent"
                aria-hidden="true"
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setSorot(i)}
                onClick={() => setPilih(i)}
              />
            ))}
          </svg>
        </div>
        <div className={css.trenBulan} style={{ width: lebar }} role="group" aria-label="Pilih bulan">
          {seri.map((t, i) => (
            <button
              key={t.id}
              type="button"
              className={css.trenBulanTombol}
              style={{ left: x(i) - lebarTombol / 2, width: lebarTombol }}
              aria-pressed={i === pilih}
              aria-label={`${t.bulan}: ${teks(nilai[i], pembulatan)}`}
              onClick={() => setPilih(i)}
            >
              {t.pendek}
            </button>
          ))}
        </div>

        <table className={css.srOnly}>
          <caption>{labelSeri} per bulan</caption>
          <tbody>
            {seri.map((t, i) => (
              <tr key={t.id}>
                <th scope="row">{t.bulan}</th>
                <td>{teks(nilai[i], pembulatan)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <RincianBulan titik={titik} terakhir={pilih === seri.length - 1} namaKar={namaKar} />
    </section>
  );
}

function RincianBulan({ titik, terakhir, namaKar }) {
  const p = titik.periode;
  const tt = p.template;
  const l = tt.tampilan?.label ?? {};
  const pembulatan = tt.aturan?.pembulatan;
  const karakter = p.siswa?.karakter ?? [];

  return (
    <div className={`${css.kartu} ${css.trenRinci}`} aria-live="polite">
      <div className={css.trenRinciKepala}>
        <span className={css.trenRinciBulan}>
          <Ikon nama="trending_up" ukuran={18} />
          {titik.bulan}
        </span>
        <b className={css.trenRinciAngka}>{teks(titik.persen, pembulatan)}</b>
      </div>
      <ul className={css.trenDaftar}>
        {karakter.map((k) => {
          const belum = karakterBelumDinilai(k);
          const kode = warnaKarakter(k);
          const w = warnaKategori(kode);
          return (
            <li key={k.kode} className={css.trenButir}>
              <span className={css.trenButirNama}>{namaKar.get(k.kode)?.nama ?? k.kode}</span>
              <span className={css.trenButirAngka} style={{ color: belum ? varNir("tinta-2") : w.teks }}>
                {belum ? l.nilai_belum_dinilai ?? STRIP : teks(k.persen, pembulatan)}
              </span>
              <BarPersen persen={belum ? 0 : k.persen} warna={w.isi} tebal="kecil" className={css.trenButirBar} />
            </li>
          );
        })}
      </ul>
      {!terakhir && <p className={css.trenCatatan}>Panduan tindak lanjut ada di rapor bulan terakhir.</p>}
    </div>
  );
}
