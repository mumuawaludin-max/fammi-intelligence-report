import { useEffect, useRef, useState } from "react";
import { Ikon } from "../komponen";
import { Penjaga, PerisaiSekolah } from "./GambarGim";
import RuangTempat from "./RuangTempat";
import { namaKecil, namaTingkat } from "./gimAturan";

/**
 * Tempa perisai di tempat tujuannya. Latar adegan adalah tempat itu sendiri (kantin, lorong, dan
 * seterusnya) yang masih berkabut; kabutnya menipis tiap ketukan. Alurnya mini-game singkat:
 * keping masuk tungku, lalu pemain mengetuk tombol palu secepatnya selama 10 detik (tiap ketukan =
 * satu pukulan, percikan, dan perisai penyok sedikit), dicelup sampai beruap, lalu perisai jadi dengan
 * nilai tempaan satu sampai tiga bintang. Ini gimik: jumlah ketukan tidak mengubah keping atau
 * tingkat perisai, dan tanpa ketukan pun tempaan tetap selesai. Animasi hanya transform dan opacity.
 */
const DURASI = 10000;
const LAMA = { panas: 900, dingin: 1000 };
/** Ketukan untuk kabut habis dan bilah panas penuh (sekitar empat ketukan per detik). */
const TARGET = 40;
const NILAI = [
  { min: 40, bintang: 3, nama: "Tempaan sempurna" },
  { min: 20, bintang: 2, nama: "Tempaan kuat" },
  { min: 0, bintang: 1, nama: "Tempaan rapi" },
];


const getar = (ms) => {
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(ms);
};

export default function GimTempa({ tempat, nama, penjaga, pratinjau, ortu = false, onSelesai, onBatal }) {
  const [fase, setFase] = useState("siap");
  const [ketukan, setKetukan] = useState(0);
  const [sisa, setSisa] = useState(DURASI / 1000);
  const [plus, setPlus] = useState([]);
  const timer = useRef(null);
  const jam = useRef(null);
  const mulaiPada = useRef(0);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearInterval(jam.current);
    },
    [],
  );

  function lanjutSetelah(ms, fn) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(fn, ms);
  }

  function mulai() {
    setFase("panas");
    getar(20);
    lanjutSetelah(LAMA.panas, () => {
      setFase("tempa");
      mulaiPada.current = Date.now();
      jam.current = window.setInterval(() => {
        setSisa(Math.max(0, Math.ceil((DURASI - (Date.now() - mulaiPada.current)) / 1000)));
      }, 200);
      lanjutSetelah(DURASI, selesaiKetuk);
    });
  }

  function selesaiKetuk() {
    window.clearInterval(jam.current);
    setSisa(0);
    setFase("dingin");
    getar(40);
    lanjutSetelah(LAMA.dingin, () => setFase("jadi"));
  }

  function ketuk() {
    if (fase !== "tempa") return;
    setKetukan((n) => n + 1);
    setPlus((p) => [...p.slice(-5), Date.now() + Math.random()]);
    getar(12);
  }

  function tekanTombol(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      ketuk();
    }
  }

  const panas = Math.min(1, ketukan / TARGET);
  const kabut = fase === "siap" || fase === "panas" ? 1 : fase === "tempa" ? Math.max(0.12, 1 - panas) : pratinjau.terang ? 0 : 0.4;
  const nilai = NILAI.find((x) => ketukan >= x.min);

  const judul = {
    siap: "Tempa perisai",
    panas: ortu ? "Sedang dipanaskan" : "Lagi dipanasin",
    tempa: "Ketuk secepatnya",
    dingin: "Dicelup ke air",
    jadi: pratinjau.terang ? "Kabut hilang" : pratinjau.naik ? `${namaTingkat(pratinjau.ke)} jadi` : ortu ? "Keping terpasang" : "Keping nempel",
  }[fase];

  return (
    <div className="gp-tempa" role="dialog" aria-modal="true" aria-label={`Tempa perisai ${nama}`}>
      <header className="gp-tempakepala">
        <div>
          <span className="gp-label">{`${pratinjau.n} keping · ${nama}`}</span>
          <h2 className="gp-judulkartu">{judul}</h2>
        </div>
        {fase === "siap" && (
          <button type="button" className="gp-ikonb" onClick={onBatal} aria-label="Batal">
            <Ikon nama="tutup" size={20} />
          </button>
        )}
      </header>

      <div className={`gp-bengkel fase-${fase}`} onPointerDown={ketuk}>
        <span className="gp-tempatlabel">
          <b>{nama}</b>
          {fase === "jadi" ? (pratinjau.terang ? "Kabut hilang" : "Kabut menipis") : `Kabut ${Math.round(kabut * 100)}%`}
        </span>
        {fase === "tempa" && (
          <div className="gp-panasbar" aria-hidden="true">
            <span style={{ transform: `scaleX(${panas})` }} />
          </div>
        )}
        <svg viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {/* latar realistis: tempat tujuan tempa */}
          <RuangTempat id={tempat} />

          {/* tungku batu dengan bara menyala */}
          <ellipse cx="59" cy="252" rx="54" ry="8" fill="#000000" opacity="0.35" filter="url(#gpr-blur)" />
          <circle cx="59" cy="198" r="72" fill="url(#gpr-cahaya-bara)" className="gp-cahayabara" />
          <rect x="44" y="70" width="30" height="56" fill="url(#gpr-tungku)" />
          <path d="M14 250 L14 152 Q14 120 59 120 Q104 120 104 152 L104 250 Z" fill="url(#gpr-tungku)" />
          {[150, 172, 194, 216, 238].map((y) => (
            <line key={y} x1="16" y1={y} x2="102" y2={y} stroke="#000000" strokeOpacity="0.22" strokeWidth="1.2" />
          ))}
          <rect x="30" y="174" width="58" height="48" rx="22" fill="#120c0a" />
          <ellipse cx="59" cy="206" rx="24" ry="15" fill="url(#gpr-bara)" className="gp-bararil" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${48 + i * 11} 206 q4 -14 0 -22 q8 10 3 22 z`} fill="#ffd36b" opacity="0.85" className="gp-lidahapi" style={{ "--i": i }} />
          ))}

          {fase === "panas" &&
            [0, 1, 2].map((i) => (
              <g key={i} className="gp-kepingmasuk" style={{ "--i": i }}>
                <path d="M0,-8 L7,-5 L6,3 Q5,8 0,10 Q-5,8 -6,3 L-7,-5 Z" fill="url(#gpr-emas)" transform="translate(250 60)" />
              </g>
            ))}

          {/* tunggul kayu dan landasan baja */}
          <ellipse cx="204" cy="262" rx="66" ry="9" fill="#000000" opacity="0.38" filter="url(#gpr-blur)" />
          <rect x="160" y="212" width="88" height="48" fill="url(#gpr-kayu)" />
          <ellipse cx="204" cy="212" rx="44" ry="9" fill="url(#gpr-kayu-atas)" />
          <ellipse cx="204" cy="212" rx="28" ry="5.5" fill="none" stroke="#6b4423" strokeOpacity="0.5" />
          <path d="M178 206 L230 206 L240 214 L168 214 Z" fill="#41464d" />
          <path d="M118 182 Q140 170 168 172 L268 172 Q278 172 278 181 L278 190 L248 190 Q236 196 234 206 L174 206 Q172 196 160 190 L152 190 Q128 190 118 182 Z" fill="url(#gpr-baja)" />
          <path d="M118 182 Q140 170 168 172 L268 172 Q278 172 278 181 L278 190 L248 190 Q236 196 234 206 L174 206 Q172 196 160 190 L152 190 Q128 190 118 182 Z" fill="url(#gpr-baja-sisi)" />
          <path d="M150 174 Q160 172 168 172 L268 172" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="1.6" fill="none" />

          {/* perisai: baja, membara saat ditempa, lalu keemasan */}
          <g transform="translate(212 136)" style={{ opacity: fase === "jadi" ? 0 : 1 }}>
            <circle r="56" fill="url(#gpr-cahaya-bara)" style={{ opacity: fase === "tempa" || fase === "panas" ? 0.35 + panas * 0.65 : 0 }} className="gp-pijarperisai" />
            <g key={`b${ketukan}`} className={ketukan ? "gp-penyok" : ""}>
              <path d="M0,-34 L28,-23 L26,12 Q20,30 0,38 Q-20,30 -26,12 L-28,-23 Z" fill="url(#gpr-baja)" />
              <path d="M0,-34 L28,-23 L26,12 Q20,30 0,38 Q-20,30 -26,12 L-28,-23 Z" fill="url(#gpr-panas)" style={{ opacity: fase === "panas" ? 0.6 : fase === "tempa" ? 0.55 + panas * 0.35 : 0 }} className="gp-lapisperisai" />
              <path d="M0,-34 L28,-23 L26,12 Q20,30 0,38 Q-20,30 -26,12 L-28,-23 Z" fill="url(#gpr-emas)" style={{ opacity: fase === "dingin" || fase === "jadi" ? 1 : fase === "tempa" ? Math.max(0, panas - 0.5) : 0 }} className="gp-lapisperisai" />
              <path d="M0,-34 L28,-23 L26,12 Q20,30 0,38 Z" fill="#000000" opacity="0.16" />
              <path d="M0,-26 L20,-18 L19,9 Q15,23 0,29 Q-15,23 -19,9 L-20,-18 Z" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" />
              <path d="M-20,-20 L-4,-27" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          </g>

          {ketukan > 0 && fase === "tempa" && (
            <g key={`p${ketukan}`} className="gp-percikan" transform="translate(212 104)" filter="url(#gpr-pijar)">
              {[-80, -50, -25, 0, 25, 50, 80, -110, 110].map((s, i) => (
                <rect key={s} x="-1.5" y="-1.5" width="3" height={i % 2 ? 11 : 7} rx="1.5" fill={i % 3 ? "#ffd66b" : "#ff8a2a"} style={{ "--sudut": `${s}deg` }} />
              ))}
            </g>
          )}
          {fase === "dingin" && (
            <g className="gp-uap" filter="url(#gpr-blur-lembut)">
              {[0, 1, 2, 3].map((i) => (
                <circle key={i} cx={186 + i * 18} cy="110" r={9 + (i % 2) * 5} fill="#f4f6f8" style={{ "--i": i }} />
              ))}
            </g>
          )}

          {/* palu: titik putar 330,230, kepalanya menghantam puncak perisai */}
          {fase !== "jadi" && (
            <g className="gp-palu" key={`h${ketukan}`} data-pukul={ketukan > 0 && fase === "tempa" ? "ya" : "tidak"}>
              <line x1="330" y1="230" x2="222" y2="112" stroke="url(#gpr-kayu)" strokeWidth="9" strokeLinecap="round" />
              <line x1="330" y1="230" x2="310" y2="208" stroke="#2f2015" strokeWidth="11" strokeLinecap="round" />
              <g transform="translate(214 104) rotate(-43)">
                <rect x="-27" y="-13" width="54" height="26" rx="5" fill="url(#gpr-baja)" />
                <rect x="-27" y="-13" width="54" height="26" rx="5" fill="url(#gpr-baja-sisi)" />
              </g>
            </g>
          )}

          {/* kabut lembut di seluruh ruangan, menipis tiap ketukan */}
          <g className="gp-kabutreal" style={{ opacity: kabut }}>
            <rect width="360" height="300" fill="#e6e8ec" opacity="0.38" />
            <g filter="url(#gpr-blur-kabut)">
              <ellipse className="k1" cx="80" cy="90" rx="140" ry="40" fill="#f1f2f5" opacity="0.9" />
              <ellipse className="k2" cx="290" cy="150" rx="150" ry="44" fill="#eceef2" opacity="0.85" />
              <ellipse className="k3" cx="160" cy="250" rx="220" ry="46" fill="#f3f4f6" opacity="0.95" />
            </g>
          </g>
          <rect width="360" height="300" fill="url(#gpr-vinyet)" />
        </svg>
      </div>

      <div className="gp-tempabawah">
        {fase === "siap" && (
          <>
            <p className="gp-ket tengah">Ketuk tombol palu secepatnya selama 10 detik.</p>
            <button type="button" className="gp-tombol gp-tombolmulai" onClick={mulai}>
              <IkonPalu />
              Mulai tempa
            </button>
          </>
        )}
        {fase === "panas" && <p className="gp-ket tengah">Tunggu sampai membara...</p>}
        {fase === "tempa" && (
          <div className="gp-arena">
            <span className="gp-angka">
              <b>{ketukan}</b>
              ketukan
            </span>
            <span className="gp-paluwadah">
              <svg className="gp-hitungmundur" viewBox="0 0 132 132" aria-hidden="true">
                <circle cx="66" cy="66" r="62" fill="none" stroke="var(--gp-abu-lembut)" strokeWidth="6" />
                <circle cx="66" cy="66" r="62" fill="none" stroke="var(--gp-emas-tua)" strokeWidth="6" strokeLinecap="round" pathLength="100" className="gp-sisawaktu" transform="rotate(-90 66 66)" />
              </svg>
              <button type="button" className="gp-tombolpalu" onPointerDown={ketuk} onKeyDown={tekanTombol} aria-label={`Pukul perisai, ${ketukan} ketukan`}>
                <IkonPalu besar />
                TEMPA!
              </button>
              {plus.map((k) => (
                <span key={k} className="gp-plus" aria-hidden="true">
                  +1
                </span>
              ))}
            </span>
            <span className="gp-angka">
              <b>{sisa}</b>
              detik
            </span>
          </div>
        )}
        {fase === "dingin" && <p className="gp-ket tengah">{ortu ? "Sedang didinginkan." : "Sssh. Lagi didinginin."}</p>}
      </div>

      {fase === "jadi" && (
        <div className="gp-sukses" role="alertdialog" aria-modal="true" aria-labelledby="gp-suksesjudul">
          <div className="gp-sukseskartu">
            <span className="gp-suksespanggung" aria-hidden="true">
              <svg className="gp-suksessinar" viewBox="-100 -100 200 200">
                <circle r="70" fill="#fff4d6" />
                {Array.from({ length: 16 }, (_, n) => (
                  <path key={n} d="M-6 -96 L6 -96 L2 -58 L-2 -58 Z" fill="#ffd24d" opacity={n % 2 ? 0.55 : 0.9} transform={`rotate(${n * 22.5})`} />
                ))}
              </svg>
              {Array.from({ length: 10 }, (_, n) => (
                <i key={n} className="gp-suksespercik" style={{ "--sudut": `${n * 36}deg`, "--i": n }} />
              ))}
              <span className="gp-suksesperisai">
                <PerisaiSekolah skin="nyala" ukuran={112} />
              </span>
              {pratinjau.ke >= 1 && (
                <span className="gp-suksespenjaga">
                  <Penjaga id={penjaga} tingkat={Math.min(4, pratinjau.ke + 1)} ukuran={56} ekspresi="senang" />
                </span>
              )}
            </span>
            <span className="gp-label">{nama}</span>
            <h2 id="gp-suksesjudul" className="gp-suksesjudul">
              {pratinjau.terang ? `Kabut di ${namaKecil(nama)} hilang` : pratinjau.naik ? `${nama} naik ke ${namaTingkat(pratinjau.ke)}` : `${pratinjau.n} keping ${ortu ? "terpasang" : "nempel"}`}
            </h2>
            <span className="gp-bintangtempa" aria-label={`${nilai.bintang} dari 3 bintang`}>
              {[1, 2, 3].map((n) => (
                <svg key={n} viewBox="-12 -12 24 24" width="36" height="36" className={n <= nilai.bintang ? "on" : ""} style={{ "--i": n }} aria-hidden="true">
                  <path d="M0,-11 L3.2,-3.4 L11,-3.4 L4.8,1.6 L7,9.4 L0,4.8 L-7,9.4 L-4.8,1.6 L-11,-3.4 L-3.2,-3.4 Z" />
                </svg>
              ))}
            </span>
            <p className="gp-ket tengah">{`${nilai.nama} · ${ketukan} ketukan`}</p>
            <div className="gp-hadiahbaris">
              <span className="gp-tag emas" style={{ "--i": 0 }}>{`+${pratinjau.n} keping`}</span>
              {pratinjau.terang && (
                <span className="gp-tag ungu" style={{ "--i": 1 }}>
                  +40 XP
                </span>
              )}
              {pratinjau.naik && !pratinjau.terang && (
                <span className="gp-tag ungu" style={{ "--i": 1 }}>
                  Perisai naik tingkat
                </span>
              )}
            </div>
            <button type="button" className="gp-tombol" onClick={onSelesai}>
              {`Pasang di ${namaKecil(nama)}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Ikon palu datar untuk tombol tempa. */
function IkonPalu({ besar = false }) {
  const u = besar ? 32 : 20;
  return (
    <svg viewBox="0 0 24 24" width={u} height={u} aria-hidden="true" className="gp-ikonpalu">
      <path d="M5 20 L14 11" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      <rect x="10" y="4.5" width="11" height="6.5" rx="2" transform="rotate(45 15.5 7.75)" fill="currentColor" />
    </svg>
  );
}
