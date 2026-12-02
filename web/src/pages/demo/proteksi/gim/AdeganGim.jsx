/**
 * Adegan beranimasi gim Sekolah Proteksi: lima panel prolog, adegan kantin (Misi Penolong remaja),
 * adegan rumah (Misi Penolong orang tua), dan adegan sesudah menolong. Gambar datar dari bentuk
 * sederhana; gerak lewat kelas CSS di gim.module.css (transform dan opacity saja), dimatikan bila
 * pengguna meminta gerak dikurangi. Tokoh punya rig (napas, kedip, ekspresi) dan bereaksi pada pilihan pemain lewat posisi, warna, dan ekspresi.
 */

import { Penjaga } from "./GambarGim";

const KULIT = "#f2c29b";
const RAMBUT = "#3b2a20";
const TINTA = "#2a1f10";

/** Mulut per ekspresi (koordinat kepala, pusat 0,-11). */
const MULUT = {
  biasa: "M-3 -5 q3 1.6 6 0",
  senang: "M-3.4 -6 q3.4 4 6.8 0",
  ketawa: "M-3.6 -6.4 q3.6 5.4 7.2 0 Z",
  sedih: "M-3 -4.4 q3 -2.4 6 0",
  kaget: "",
  ragu: "M-3 -5 q1.5 -1.2 3 0 q1.5 1.2 3 0",
};

/**
 * Satu orang dengan rig: akar (reaksi saat ekspresi berganti), tubuh (napas), kepala (goyang
 * pelan), mata (kedip), alis dan mulut per ekspresi: biasa, senang, ketawa, sedih, kaget, ragu.
 * Posisi lewat atribut transform di grup luar; animasi CSS hanya di grup dalam supaya keduanya
 * tidak saling menimpa. `tunda` membuat tiap orang bernapas dan berkedip di ritme berbeda.
 */
function Orang({ x, y, baju, tinggi = 1, ekspresi = "biasa", rambut = RAMBUT, kelas = "", label, tunda = 0 }) {
  const e = MULUT[ekspresi] !== undefined ? ekspresi : "biasa";
  const sedih = e === "sedih";
  return (
    <g className={`ga-orang ${kelas}`} transform={`translate(${x} ${y}) scale(${tinggi})`}>
      <ellipse cx="0" cy="33" rx="12" ry="3" fill="#000000" opacity="0.28" filter="url(#gpr-blur-lembut)" />
      <g key={e} className={`ga-rig e-${e}`} style={{ "--tunda": `${tunda}s` }}>
        <rect x="-7" y="18" width="5" height="14" rx="2.5" fill="#4a4458" />
        <rect x="2" y="18" width="5" height="14" rx="2.5" fill="#4a4458" />
        <g className="ga-tubuh">
          <rect className="ga-lengan kiri" x="-13" y="0" width="5" height="16" rx="2.5" fill={baju} />
          <rect className="ga-lengan kanan" x="8" y="0" width="5" height="16" rx="2.5" fill={baju} />
          <rect x="-10" y="-2" width="20" height="24" rx="8" fill={baju} />
          <rect x="-10" y="-2" width="20" height="24" rx="8" fill="url(#gpr-bayang-baju)" />
        </g>
        <g className={`ga-kepala${sedih ? " tunduk" : ""}`}>
          <circle cx="0" cy="-11" r="9" fill={KULIT} />
          <circle cx="0" cy="-11" r="9" fill="url(#gpr-kilau)" />
          <path d="M-9 -12 a9 9 0 0 1 18 0 q-9 -4 -18 0 Z" fill={rambut} />
          {e === "senang" || e === "ketawa" ? (
            <g>
              <path d="M-4.6 -9.6 q1.4 -2 2.8 0" stroke={TINTA} strokeWidth="1.3" fill="none" strokeLinecap="round" />
              <path d="M1.8 -9.6 q1.4 -2 2.8 0" stroke={TINTA} strokeWidth="1.3" fill="none" strokeLinecap="round" />
            </g>
          ) : (
            <g className="ga-mata">
              <circle cx={e === "ragu" ? -4 : -3} cy="-10" r={e === "kaget" ? 1.8 : 1.3} fill={TINTA} />
              <circle cx={e === "ragu" ? 2 : 3} cy="-10" r={e === "kaget" ? 1.8 : 1.3} fill={TINTA} />
            </g>
          )}
          {sedih && <path d="M-5 -14 l3 1 M5 -14 l-3 1" stroke={TINTA} strokeWidth="1.1" strokeLinecap="round" />}
          {e === "kaget" && <path d="M-5 -15 l3 -0.6 M5 -15 l-3 -0.6" stroke={TINTA} strokeWidth="1.1" strokeLinecap="round" />}
          {(e === "senang" || e === "ketawa") && (
            <>
              <ellipse cx="-5.6" cy="-7" rx="1.6" ry="1" fill="#f19a86" opacity="0.6" />
              <ellipse cx="5.6" cy="-7" rx="1.6" ry="1" fill="#f19a86" opacity="0.6" />
            </>
          )}
          {e === "kaget" ? (
            <ellipse cx="0" cy="-5" rx="1.8" ry="2.2" fill={TINTA} />
          ) : (
            <path d={MULUT[e]} stroke={TINTA} strokeWidth="1.4" fill={e === "ketawa" ? TINTA : "none"} strokeLinecap="round" strokeLinejoin="round" />
          )}
        </g>
      </g>
      {label && (
        <text y="44" textAnchor="middle" className="ga-label">
          {label}
        </text>
      )}
    </g>
  );
}

function BayanganAdegan({ x, y, skala = 1, kelas = "" }) {
  return (
    <g className={`ga-bayangan ${kelas}`} style={{ transform: `translate(${x}px, ${y}px) scale(${skala})`, opacity: skala < 0.3 ? 0 : 1 }}>
      <path d="M-14 20 Q-16 -22 0 -22 Q16 -22 14 20 Q7 15 0 20 Q-7 15 -14 20 Z" fill="var(--gp-bayangan)" />
      <circle cx="-5" cy="-7" r="2.2" fill="#fff" />
      <circle cx="5" cy="-7" r="2.2" fill="#fff" />
    </g>
  );
}

function Gedung({ x, y, lebar = 90, atap = "var(--gp-kabut-tua)", terang = false }) {
  const t = lebar * 0.62;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-lebar / 2} y={-t} width={lebar} height={t} rx="4" fill={terang ? "#fff" : "var(--gp-kabut)"} />
      <polygon points={`${-lebar / 2 - 6},${-t + 2} 0,${-t - lebar * 0.28} ${lebar / 2 + 6},${-t + 2}`} fill={atap} />
      {[-0.3, 0, 0.3].map((p) => (
        <rect key={p} x={p * lebar - 6} y={-t + 10} width="12" height="10" rx="2" fill={terang ? "var(--gp-emas)" : "var(--gp-kabut-tua)"} />
      ))}
      <rect x="-7" y={-t * 0.45} width="14" height={t * 0.45} rx="2" fill={atap} />
    </g>
  );
}

/** Kabut lembut (blur) yang bergeser pelan; makin tipis saat tempat makin aman. */
function Kabut({ tebal = 1 }) {
  return (
    <g className="ga-kabut" style={{ opacity: tebal }}>
      <g filter="url(#gpr-blur-kabut)">
        <ellipse className="ga-kabutgerak" cx="60" cy="60" rx="110" ry="22" fill="#eef0f3" />
        <ellipse className="ga-kabutgerak dua" cx="290" cy="48" rx="110" ry="20" fill="#e9ecf0" />
        <ellipse className="ga-kabutgerak" cx="170" cy="168" rx="200" ry="20" fill="#f1f2f5" />
      </g>
    </g>
  );
}

/** Latar ruangan: dinding dengan cahaya jatuh, alas dinding, dan lantai bergradasi. */
function Latar({ malam = false, lantai = "var(--gp-lantai)" }) {
  return (
    <>
      <rect x="0" y="0" width="340" height="200" rx="16" fill={malam ? "#e9e6f4" : "var(--gp-langit)"} />
      <rect x="0" y="0" width="340" height="150" fill="url(#gpr-dinding-bayang)" opacity="0.55" />
      <rect x="0" y="146" width="340" height="5" fill="#000000" opacity="0.1" />
      <rect x="0" y="150" width="340" height="50" fill={lantai} />
      <rect x="0" y="150" width="340" height="50" fill="url(#gpr-lantai-bayang)" />
    </>
  );
}

/** Jendela kecil dengan kaca hangat dan sinar matahari yang jatuh ke lantai. */
function Jendela({ x, y }) {
  return (
    <g>
      <polygon points={`${x},${y + 40} ${x + 64},${y + 40} ${x + 104},150 ${x + 16},150`} fill="url(#gpr-sinar-jendela)" opacity="0.6" />
      <rect x={x - 3} y={y - 3} width="70" height="46" rx="6" fill="#f6f1e8" />
      <rect x={x} y={y} width="64" height="40" rx="4" fill="url(#gpr-kaca)" />
      <rect x={x + 30} y={y} width="4" height="40" fill="#f6f1e8" />
    </g>
  );
}

/* ================================ Prolog ================================ */

/** Panel prolog: pagi berkabut, bayangan, Pak Darto menyapu, keping di tangan, perisai terpasang. */
export function AdeganProlog({ adegan }) {
  return (
    <svg viewBox="0 0 340 200" className={`ga-adegan ga-${adegan}`} role="img" aria-label={LABEL_PROLOG[adegan]}>
      <Latar />
      {adegan === "pagi" && (
        <>
          <Gedung x={170} y={150} lebar={130} />
          <Kabut />
          {[0, 1, 2].map((i) => (
            <g key={i} className="ga-jalan" style={{ "--i": i }}>
              <Orang x={0} y={148 - 12} baju={["#b9a3f0", "#9fd0c0", "#f0b89a"][i]} tinggi={0.8} ekspresi="sedih" tunda={-i * 0.7} />
            </g>
          ))}
        </>
      )}
      {adegan === "bayangan" && (
        <>
          <Gedung x={96} y={150} lebar={100} />
          <Gedung x={250} y={150} lebar={90} />
          <rect x="54" y="128" width="70" height="6" rx="3" fill="var(--gp-meja)" />
          <BayanganAdegan x={110} y={118} kelas="ga-goyang" />
          <BayanganAdegan x={252} y={126} kelas="ga-goyang lambat" />
          <rect x="248" y="112" width="8" height="3" rx="1.5" fill="var(--gp-kabut)" className="ga-goyang lambat" />
          <Kabut />
        </>
      )}
      {adegan === "darto" && (
        <>
          <Gedung x={250} y={150} lebar={120} />
          <Kabut tebal={0.8} />
          <Orang x={120} y={124} baju="#5e5b68" rambut="#9a948a" ekspresi="biasa" />
          <g className="ga-sapu">
            <rect x="132" y="104" width="4" height="50" rx="2" fill="var(--gp-meja)" transform="rotate(-20 134 104)" />
            <path d="M142 150 l14 6 l-6 -16 z" fill="#c9a76b" />
          </g>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={160 + i * 14} cy={152} r="3" fill="var(--sp-hijau-garis)" className="ga-daun" style={{ "--i": i }} />
          ))}
        </>
      )}
      {adegan === "keping" && (
        <>
          <Kabut tebal={0.6} />
          <Orang x={150} y={124} baju="#5e5b68" rambut="#9a948a" ekspresi="senang" />
          <g className="ga-keping">
            <circle cx="196" cy="112" r="20" fill="var(--gp-emas-tipis)" />
            <path d="M196 98 l12 5 l-1 12 q-3 9 -11 13 q-8 -4 -11 -13 l-1 -12 z" fill="var(--gp-emas)" />
            <path d="M196 98 l12 5 l-1 12 q-3 9 -11 13 z" fill="var(--gp-emas-tua)" />
          </g>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={186 + i * 7} y="84" width="3" height="7" rx="1.5" fill="var(--gp-emas)" className="ga-kilau" style={{ "--i": i }} />
          ))}
        </>
      )}
      {adegan === "perisai" && (
        <>
          {[70, 170, 270].map((x, i) => (
            <g key={x}>
              <Gedung x={x} y={150} lebar={80} terang atap={["var(--gp-jingga)", "var(--sp-ungu)", "var(--gp-biru)"][i]} />
              <g transform={`translate(${x} 56)`}>
                <g className="ga-perisai" style={{ "--i": i }}>
                  <path d="M0 -16 l13 5 l-1 15 q-4 10 -12 14 q-8 -4 -12 -14 l-1 -15 z" fill="var(--gp-emas)" />
                  <path d="M0 -16 l13 5 l-1 15 q-4 10 -12 14 z" fill="var(--gp-emas-tua)" />
                </g>
              </g>
            </g>
          ))}
          <g className="ga-kabutpergi">
            <Kabut />
          </g>
        </>
      )}
    </svg>
  );
}

const LABEL_PROLOG = {
  pagi: "Sekolah berkabut, anak-anak berjalan menunduk",
  bayangan: "Bayangan duduk sendirian di kantin dan di depan ruang BK",
  darto: "Pak Darto, penjaga sekolah, menyapu halaman",
  keping: "Pak Darto memegang satu keping perisai yang bersinar",
  perisai: "Perisai emas muncul di atas tiga bangunan, kabut menghilang",
};

/* ================================ Kantin ================================ */

/**
 * Adegan kantin Misi Penolong remaja. `pilihan` = jurus yang sudah dipakai; `kerumunan` = keadaan tiap
 * penonton; `terakhir` = jurus terakhir. Tiap jurus memicu tiga hal sekaligus: penjaga pengajarnya
 * muncul di atas "Kamu" dengan percikan, balon kata contoh, dan ekspresi tokoh yang berganti
 * (Sasa dkk berhenti ketawa, Nia berani mengangkat kepala, Putra ikut menolong).
 */
export function AdeganKantin({ pilihan, kerumunan, terakhir, contoh }) {
  const berhenti = pilihan.alihkan || pilihan.bicara || pilihan.panggil;
  const kemajuan = ["alihkan", "bicara", "panggil", "temani"].filter((j) => pilihan[j]).length;
  const sesudah = (id) => kerumunan[id] === "sesudah";
  const ekspresiSasa = berhenti ? (pilihan.bicara || pilihan.panggil ? "kaget" : "ragu") : "ketawa";
  const ekspresiNia = pilihan.temani ? "senang" : berhenti ? "ragu" : "sedih";
  const posisiKamu = pilihan.temani ? { x: 174, y: 126 } : { x: 196, y: 150 };
  return (
    <svg viewBox="0 0 340 200" className="ga-adegan" role="img" aria-label="Kantin: Nia memegang nampan, Sasa dan temannya duduk, beberapa anak menonton, kamu di depan">
      <Latar />
      <Jendela x={20} y={24} />
      <Jendela x={250} y={24} />
      <Kabut tebal={Math.max(0.1, 1 - kemajuan * 0.25)} />
      <rect x="40" y="118" width="150" height="8" rx="4" fill="var(--gp-meja)" />
      <rect x="48" y="126" width="6" height="26" fill="var(--gp-meja)" />
      <rect x="176" y="126" width="6" height="26" fill="var(--gp-meja)" />
      <g className={berhenti ? "" : "ga-ketawa"}>
        <Orang x={66} y={100} baju="#e0705a" tinggi={0.85} ekspresi={ekspresiSasa} tunda={-0.3} />
        <Orang x={96} y={100} baju="#e0705a" tinggi={0.85} ekspresi={ekspresiSasa} tunda={-1.4} />
      </g>
      <text x="81" y="80" textAnchor="middle" className="ga-label">Sasa dkk</text>
      <BayanganAdegan x={200} y={108} skala={Math.max(0.2, 1 - kemajuan * 0.22)} kelas="ga-goyang" />
      <g className={pilihan.temani ? "" : "ga-gemetar"}>
        <Orang x={150} y={108} baju="#1d9e75" ekspresi={ekspresiNia} tunda={-2.1} />
        <rect x="136" y="114" width="28" height="5" rx="2" fill="#fff" />
      </g>
      <text x="150" y="84" textAnchor="middle" className="ga-label">Nia</text>
      <g className="ga-kerumunan">
        <g className={`ga-penonton${sesudah("penyorak") ? " sesudah" : ""}`}>
          <Orang x={262} y={104} baju={sesudah("penyorak") ? "#b9a3f0" : "#b8b4c1"} tinggi={0.85} ekspresi={sesudah("penyorak") ? "biasa" : "ketawa"} tunda={-0.8} />
        </g>
        <g className={`ga-penonton${sesudah("diam") ? " sesudah" : ""}`} style={{ transform: sesudah("diam") ? "translateX(-20px)" : "none" }}>
          <Orang x={300} y={104} baju={sesudah("diam") ? "#b9a3f0" : "#b8b4c1"} tinggi={0.85} ekspresi={sesudah("diam") ? "senang" : "ragu"} tunda={-2.6} />
        </g>
        <g className="ga-penonton" style={{ transform: sesudah("putra") ? "translate(-60px, -8px)" : "none" }}>
          <Orang x={292} y={152} baju={sesudah("putra") ? "#7c4ddb" : "#b8b4c1"} tinggi={0.85} ekspresi={sesudah("putra") ? "senang" : "ragu"} label="Putra" tunda={-1.9} />
        </g>
      </g>
      <g className="ga-guru" style={{ transform: pilihan.panggil ? "translateX(0)" : "translateX(-80px)", opacity: pilihan.panggil ? 1 : 0 }}>
        <Orang x={24} y={140} baju="#7c4ddb" label="Guru piket" ekspresi={pilihan.panggil ? "kaget" : "biasa"} />
      </g>
      <g className="ga-kamu" style={{ transform: pilihan.temani ? "translate(-22px, -24px)" : "none" }}>
        <Orang x={196} y={150} baju="#4f1db8" label="Kamu" ekspresi={kemajuan ? "senang" : "biasa"} tunda={-1.1} />
      </g>
      {terakhir && <JurusMuncul key={terakhir.id} penjaga={terakhir.penjaga} x={posisiKamu.x + 34} y={posisiKamu.y - 26} />}
      {terakhir && contoh && <Balon key={`b${terakhir.id}`} x={posisiKamu.x} y={posisiKamu.y - 46} teks={contoh} />}
    </svg>
  );
}

/* ================================ Rumah ================================ */

/** Adegan makan malam Misi Penolong orang tua: Ibu dan Kirana. Kirana mengangkat kepala setelah didengar. */
export function AdeganRumah({ pilihan, terakhir, contoh }) {
  const kemajuan = Object.values(pilihan).filter(Boolean).length;
  const tenang = Boolean(pilihan.dengar);
  const ekspresiAnak = pilihan.hargai || pilihan.bantu || pilihan.kabari ? "senang" : tenang ? "biasa" : "sedih";
  return (
    <svg viewBox="0 0 340 200" className="ga-adegan" role="img" aria-label="Ruang makan malam hari: Ibu dan Kirana duduk di meja, Kirana menunduk">
      <Latar malam lantai="#efe6da" />
      <rect x="230" y="20" width="76" height="56" rx="6" fill="#cfd8f0" />
      <circle cx="282" cy="40" r="10" fill="#fff4d6" className="ga-bulan" />
      <line x1="120" y1="0" x2="120" y2="30" stroke="#8a8794" strokeWidth="2" />
      <path d="M106 30 h28 l-6 12 h-16 z" fill="var(--gp-emas)" />
      <circle cx="120" cy="52" r="26" fill="var(--gp-emas-tipis)" className="ga-lampu" />
      <BayanganAdegan x={250} y={118} skala={Math.max(0.2, 1 - kemajuan * 0.2)} kelas="ga-goyang" />
      <g className="ga-ibu" style={{ transform: tenang ? "translateX(14px)" : "none" }}>
        <Orang x={110} y={110} baju="#b9a3f0" rambut="#2a1f10" ekspresi={kemajuan ? "senang" : "biasa"} tunda={-0.6} />
      </g>
      <g className={tenang ? "" : "ga-gemetar"}>
        <Orang x={196} y={112} baju="#6fa8e8" tinggi={0.92} rambut="#2a1f10" ekspresi={ekspresiAnak} label="Kirana" tunda={-2.2} />
      </g>
      <rect x="70" y="128" width="170" height="8" rx="4" fill="var(--gp-meja)" />
      <ellipse cx="120" cy="126" rx="14" ry="4" fill="#fff" />
      <ellipse cx="196" cy="126" rx="14" ry="4" fill="#fff" />
      <rect x="80" y="136" width="6" height="18" fill="var(--gp-meja)" />
      <rect x="224" y="136" width="6" height="18" fill="var(--gp-meja)" />
      {pilihan.kabari && (
        <g className="ga-muncul">
          <rect x="34" y="96" width="30" height="46" rx="6" fill="#2b2833" />
          <rect x="37" y="101" width="24" height="34" rx="3" fill="#fff" />
          <path d="M43 118 l5 5 l9 -10" stroke="var(--sp-hijau-batang)" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {terakhir && <JurusMuncul key={terakhir.id} penjaga={terakhir.penjaga} x={72} y={84} />}
      {terakhir && contoh && <Balon key={`b${terakhir.id}`} x={tenang ? 124 : 110} y={84} teks={contoh} />}
    </svg>
  );
}

/**
 * Efek jurus dipakai: penjaga pengajarnya melompat keluar di atas penolong dengan percikan, lalu
 * memudar. Diputar ulang tiap jurus baru (komponen di-remount lewat key).
 */
function JurusMuncul({ penjaga, x, y }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <g className="ga-jurus">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((s, i) => (
          <g key={s} transform={`rotate(${s})`}>
            <circle cy="-6" r={i % 2 ? 2 : 2.8} fill={i % 3 ? "var(--gp-emas)" : "var(--gp-emas-tua)"} className="ga-percik" />
          </g>
        ))}
        <g transform="translate(-15 -15)">
          <Penjaga id={penjaga} tingkat={3} ukuran={30} ekspresi="senang" />
        </g>
      </g>
    </g>
  );
}

/** Pecah teks jadi baris pendek supaya balon tidak pernah memotong kalimat. */
function barisBalon(teks, maks = 22) {
  const baris = [];
  for (const kata of teks.replace(/"/g, "").split(" ")) {
    const akhir = baris[baris.length - 1];
    if (akhir !== undefined && `${akhir} ${kata}`.length <= maks) baris[baris.length - 1] = `${akhir} ${kata}`;
    else baris.push(kata);
  }
  return baris;
}

/** Balon kata di atas pembicara: teks dibungkus beberapa baris, dijepit di dalam adegan, ekor menunjuk ke pembicara. */
function Balon({ x, y, teks }) {
  const baris = barisBalon(teks);
  const lebar = Math.min(170, 16 + Math.max(...baris.map((b) => b.length)) * 5.8);
  const tinggi = 10 + baris.length * 14;
  const kiri = Math.min(Math.max(x - lebar / 2, 6), 334 - lebar);
  const ekor = Math.min(Math.max(x - kiri, 12), lebar - 12);
  return (
    <g transform={`translate(${kiri} ${y - tinggi - 8})`}>
      <g className="ga-balon">
        <rect width={lebar} height={tinggi} rx="10" fill="#fff" />
        <path d={`M${ekor - 5} ${tinggi} l5 7 l5 -7 z`} fill="#fff" />
        <text x={lebar / 2} y="17" textAnchor="middle" className="ga-balonteks">
          {baris.map((b, i) => (
            <tspan key={b} x={lebar / 2} dy={i ? 14 : 0}>
              {b}
            </tspan>
          ))}
        </text>
      </g>
    </g>
  );
}

/* ================================ Sesudah menolong ================================ */

/** Adegan sesudah tuntas: korban tidak sendirian lagi, bayangan jadi kunang-kunang. */
export function AdeganSesudah({ adegan }) {
  const rumah = adegan === "rumah";
  return (
    <svg viewBox="0 0 340 200" className="ga-adegan" role="img" aria-label={rumah ? "Ibu memeluk Kirana, kunang-kunang beterbangan" : "Nia duduk bersama kamu dan Putra, kunang-kunang beterbangan"}>
      <Latar malam={rumah} lantai={rumah ? "#efe6da" : undefined} />
      {rumah ? (
        <>
          <Orang x={150} y={110} baju="#b9a3f0" rambut="#2a1f10" ekspresi="senang" />
          <Orang x={184} y={118} baju="#6fa8e8" tinggi={0.8} ekspresi="ketawa" tunda={-1.3} />
          <path d="M150 108 q18 10 34 6" stroke="#b9a3f0" strokeWidth="8" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="90" y="124" width="160" height="8" rx="4" fill="var(--gp-meja)" />
          <Orang x={130} y={110} baju="#4f1db8" ekspresi="senang" label="Kamu" />
          <Orang x={170} y={110} baju="#1d9e75" ekspresi="ketawa" label="Nia" tunda={-1.6} />
          <Orang x={210} y={110} baju="#7c4ddb" ekspresi="senang" label="Putra" tunda={-0.7} />
        </>
      )}
      {Array.from({ length: 7 }, (_, i) => (
        <circle key={i} cx={60 + i * 36} cy={40 + (i % 3) * 18} r="3.5" fill="var(--gp-emas)" className="ga-kunang" style={{ "--i": i }} />
      ))}
    </svg>
  );
}
