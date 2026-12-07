import { useCallback, useEffect, useRef, useState } from "react";
import { Ikon } from "../komponen";
import Wajah from "../bersama/Wajah";
import { AdeganProlog } from "./AdeganGim";
import GimPenolong from "./GimPenolong";
import GimPeta, { GimKawasan } from "./GimPeta";
import GimTempa from "./GimTempa";
import { LembarBagikan } from "./GimPoster";
import GimDefs from "./GimDefs";
import GimTur from "./GimTur";
import RuangTempat, { KabutRuang } from "./RuangTempat";


import { Bayangan, GambarNetral, GedungKecil, Kabut, Penjaga, Perisai, PerisaiSekolah } from "./GambarGim";
import {
  BAYANGAN,
  BUKTI_MIN,
  DAERAH,
  EVOLUSI,
  GELAR,
  LENCANA,
  PENJAGA,
  PENJAGA_IDS,
  PROLOG,
  REAKSI,
  SAMBUTAN,
  SKENARIO,
  STAT,
  STAT_IDS,
  STAT_MAKS,
  TINGKAT,
} from "./gimData";
import {
  cariMisi,
  dunia,
  gimReducer,
  kemajuan,
  langkahBerikutnya,
  misiProfil,
  namaKecil,
  namaTingkat,
  pratinjauTempa,
  profilDari,
  ringkasKarakter,
  ringkasKawasan,
  ringkasSekolah,
  tempatBerikutnya,
  tempatUntuk,
  tujuanTempa,
  urutanTempat,
  xpUntukLevel,
} from "./gimAturan";
import css from "./gim.module.css";

/**
 * Gim Sekolah Proteksi untuk remaja dan orang tua (Tahap 0, data contoh tanpa Supabase). Terbuka
 * sebagai lapisan di atas aplikasi lewat kartu di Beranda; fitur aplikasi yang lain tetap seperti
 * semula. Keadaan gim dipegang aplikasinya (gimReducer) supaya Lapor Aman bisa memberi rekognisi.
 *
 * Alur: prolog, pilih karakter, pilih daerah, keping pertama, lalu main. Beranda gim langsung
 * menunjukkan sekolah yang berkabut dan petanya: tempat rawan perundungan dari gerbang sampai
 * Sekolah PROTEKSI. Karakter berdiri di tempat berkabut berikutnya; keping dari misi selalu ditempa
 * di sana. Karakter naik level dari XP misi. Setelah sekolah sendiri menyala, pemain memilih sekolah
 * sekitar untuk dibantu.
 */

const TAB_GIM = [
  { id: "peta", label: "Peta" },
  { id: "misi", label: "Misi" },
  { id: "karakter", label: "Karakter" },
  { id: "kabar", label: "Kabar" },
];

const angka = (n) => n.toLocaleString("id-ID");
const misiBaru = (state) => misiProfil(state).filter((m) => !state.misiSelesai[m.id]).length;
const hadiahTeks = (m) => `+${m.keping} keping · +${m.xp} XP`;

/** Teks yang berbeda nada antara remaja (santai) dan orang tua (sopan, hangat). */
function kataUntuk(p) {
  const ortu = p.id === "ortu";
  return {
    ortu,
    kartuAwal: ortu ? "Sekolah Kirana berkabut. Ibu bisa ikut menerangi." : "Sekolahmu berkabut. Bantu usir, yuk.",
    bannerKita: ortu ? "Sekolah Kirana berkabut. Butuh bantuan Ibu." : "Sekolahmu berkabut. Butuh bantuanmu!",
    bannerLain: (nama) => (ortu ? `${nama} berkabut. Mari bantu.` : `${nama} berkabut. Bantu, yuk!`),
    bannerSub: (n, total, depan) => `${n} dari ${total} tempat masih berkabut. Paling dekat: ${depan}.`,
    bannerProteksi: ortu ? "Sekolah Kirana sudah jadi Sekolah PROTEKSI. Sekolah sekitar masih berkabut." : "Sekolahmu udah jadi Sekolah PROTEKSI. Sekolah sekitar masih berkabut.",
    caraMain: ortu
      ? [
          ["Kerjakan misi", "Setiap misi memberi keping dan XP."],
          ["Tempa di tempat berkabut", "Keping jadi perisai di tempat yang ditandai karakter Ibu."],
          ["Naik level, usir kabut", "Semua tempat aman, sekolah Kirana jadi Sekolah PROTEKSI."],
        ]
      : [
          ["Beresin misi", "Tiap misi ngasih keping dan XP."],
          ["Tempa di tempat berkabut", "Keping jadi perisai di tempat yang ditandai karaktermu."],
          ["Naik level, usir kabut", "Semua tempat aman, sekolahmu jadi Sekolah PROTEKSI."],
        ],
    karakterJudul: ortu ? "Pilih karakter Ibu" : "Pilih karaktermu",
    karakterSub: ortu ? "Karakter Ibu naik level setiap misi selesai." : "Karaktermu naik level tiap misi beres.",
    daerahJudul: ortu ? "Ibu tinggal di mana?" : "Kamu tinggal di mana?",
    daerahSub: ortu ? "Dipakai untuk membuat nama sekolah di gim. Nama aslinya tidak tampil." : "Dipakai buat bikin nama sekolah di gim. Nama aslinya nggak tampil.",
    sambutan: (sekolah, tempat) =>
      ortu
        ? `Di gim, sekolah Kirana bernama ${sekolah}. Kabut paling dekat ada di ${tempat}. Tempa keping pertama Ibu di sana.`
        : `Di gim, sekolahmu bernama ${sekolah}. Kabut paling dekat ada di ${tempat}. Tempa keping pertamamu di sana.`,
    misiAwal: ortu ? "Kerjakan misi" : "Beresin misi",
    tempaSub: ortu ? "Kabut di sana makin tipis." : "Biar kabut di sana makin tipis.",
    bantuJudul: ortu ? "Pilih sekolah berikutnya" : "Selamatkan sekolah berikutnya",
    bantuSub: ortu ? "Sekolah sekitar masih berkabut." : "Sekolah sekitar masih berkabut.",
    mingguJudul: "Misi minggu ini selesai",
    mingguSub: ortu ? "Lanjut ke minggu depan untuk misi baru." : "Lanjut ke minggu depan buat misi baru.",
    misiIntro: ortu ? "Checklist Raka adalah misi personal Ibu. Misi Dunia Proteksi melindungi sekolah Kirana." : "Misi personal dari hasil Screening HEART-mu, dan Misi Dunia Proteksi buat sekolahmu.",
    pribadi: ortu ? "Hanya Ibu yang bisa membaca ini." : "Cuma kamu yang bisa baca.",
    galat: ortu ? "Tulis sedikit lagi. Satu kalimat pendek sudah cukup." : "Tulis dikit lagi. Satu kalimat pendek cukup.",
    reaksi: ortu ? "Bagaimana rasanya?" : "Gimana rasanya?",
    cerita: ortu ? "Ceritakan dalam satu kalimat" : "Ceritain satu kalimat",
    beres: ortu ? "Selesaikan" : "Beresin",
    teman: p.sebut.teman,
    tanpaKeping: ortu ? "Kerjakan misi untuk dapat keping" : "Beresin misi buat dapat keping",
    puncakKutipan: (siswa) => (ortu ? `"Orang tua dan siswa memasangnya bersama," kata Pak Darto. "${siswa} anak sekarang aman di bawahnya."` : `"Kalian masangnya bareng-bareng," kata Pak Darto. "${siswa} siswa sekarang aman di bawahnya."`),
    lencanaKosong: "Belum ada. Lencana pertama biasanya dari keping pertama.",
    jurusUntuk: ortu ? "Jurus untuk diajarkan ke Kirana" : "Jurus khas",
    bannerTunggu: ortu ? "Semua tempat sudah terang. Sekolah PROTEKSI menyala saat 80% siswa menjalankan misi." : "Semua tempat udah terang. Sekolah PROTEKSI nyala kalau 80% siswa beresin misi.",
    bannerNyala: ortu ? "Sekolah PROTEKSI menyala. Skin keluarga terbuka saat 80% orang tua ikut menjalankan misi." : "Sekolah PROTEKSI nyala. Ajak orang tua ikut, skin keluarga kebuka di 80%.",
    bannerKeluarga: ortu ? "Sekolah PROTEKSI berskin keluarga: siswa dan orang tua sama-sama ikut." : "Sekolah PROTEKSI berskin keluarga. Siswa dan orang tua kompak.",
    misiDuniaKet: (tujuan) => (tujuan ? `Usir kabut di peta sekolah. Kepingnya ditempa di ${tujuan}.` : "Usir kabut di peta sekolah."),
    misiPribadiKet: ortu ? "Checklist Raka dari hasil Screening HEART. Tiap butir +2 keping." : "Tindak lanjut hasil Screening HEART-mu. Tiap misi beres +2 keping.",
    misiDuniaJudul: "Misi Sekolah PROTEKSI",
    misiPribadiJudul: "Misi personal",
    pribadiSama: ortu ? "Daftar yang sama ada di menu Checklist." : "Daftar yang sama ada di menu Misi.",
    pasanganNama: ortu ? "Kirana, anak Ibu" : "Ibu Dewi, ibumu",
    pasanganBelum: ortu ? "Kirana belum mulai main." : "Ibumu belum mulai main.",
  };
}

/* ================================ Kartu Beranda ================================ */

/** Kartu di Beranda aplikasi: sekolah berkabut, karakter, dan badge misi baru. */
export function KartuGim({ state, onBuka }) {
  const r = ringkasSekolah(state, "kita");
  const k = kataUntuk(profilDari(state));
  const kar = ringkasKarakter(state);
  const main = state.fase === "main";
  const baru = main ? misiBaru(state) : 0;
  return (
    <button type="button" className={`${css.kartu} rj-kartu rj-putih rj-lebar`} onClick={onBuka}>
      <span className="gp-kartugambar">
        <GedungKecil id="kita" tingkat={r.proteksi ? 1 : 0} lebar={72} />
        {!r.proteksi && <Kabut tebal={0.85} />}
        {kar.penjaga ? (
          <span className="gp-kartupahlawan">
            <Penjaga id={kar.penjaga.id} tingkat={kar.wujud} ukuran={32} />
          </span>
        ) : (
          <span className="gp-kartuperisai">
            <Perisai tingkat={r.proteksi ? 2 : 1} bintang={r.bintang} ukuran={28} />
          </span>
        )}
      </span>
      <span className="gp-kartuteks">
        <b>{r.proteksi ? "Sekolah PROTEKSI" : "Sekolah Proteksi"}</b>
        <span>{main ? `Lv ${kar.level} · ${r.terang} dari ${r.total} tempat aman` : k.kartuAwal}</span>
        <span className="gp-bar kecil" aria-hidden="true">
          <span style={{ width: `${(r.terang / r.total) * 100}%` }} />
        </span>
      </span>
      {baru > 0 ? (
        <span className="gp-badge" aria-label={`${baru} misi baru`}>
          {baru}
        </span>
      ) : (
        <Ikon nama="kanan" size={20} />
      )}
    </button>
  );
}

/* ================================ Gim ================================ */

export default function GimSekolah({ state, kirim, onTutup, onLapor, guruBk, tabAwal, pasangan, pribadi = [], onPribadi }) {
  const p = profilDari(state);
  const kata = kataUntuk(p);
  const [tab, setTab] = useState(tabAwal === "misi" ? "misi" : "peta");
  const [syarat, setSyarat] = useState(false);
  const [lihat, setLihat] = useState("sekolah");
  const [detail, setDetail] = useState(null);
  const [misiBuka, setMisiBuka] = useState(null);
  const [tempa, setTempa] = useState(null);
  const [hadiah, setHadiah] = useState(null);
  // Walkthrough "kenapa ikut Sekolah PROTEKSI": terbuka sendiri sekali di awal, lalu lewat tombol info.
  const [tur, setTur] = useState(!state.caraMainTerlihat);
  const [bagikan, setBagikan] = useState(false);
  const [kabarDibaca, setKabarDibaca] = useState(0);
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const gulir = useRef(null);

  const beriTahu = useCallback((teks) => {
    window.clearTimeout(timer.current);
    setToast({ teks, n: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const nama = (id) => tempatUntuk(state, id).nama;

  function pilihTab(id, sub = "sekolah") {
    setTab(id);
    if (id === "peta") setLihat(sub);
    if (id === "kabar") setKabarDibaca(state.nKabar);
    if (gulir.current) gulir.current.scrollTop = 0;
  }

  /** Semua keping ditempa dulu di tempat tujuan; perisai baru dipasang setelah tempa selesai. */
  function mulaiTempa() {
    const pr = pratinjauTempa(state);
    if (pr) setTempa(pr);
  }

  function selesaiTempa() {
    const pr = tempa;
    kirim({ jenis: "tempa" });
    setTempa(null);
    setDetail(null);
    const sesudah = gimReducer(state, { jenis: "tempa" });
    const depan = tempatBerikutnya(sesudah);
    if (pr.terang) beriTahu(depan ? `${nama(pr.id)} terang. Berikutnya: ${namaKecil(nama(depan))}.` : `${nama(pr.id)} terang.`);
    else beriTahu(pr.naik ? `${nama(pr.id)} naik ke ${namaTingkat(pr.ke)}.` : `${pr.n} keping masuk ke ${namaKecil(nama(pr.id))}.`);
  }

  function selesaiMisi(id) {
    const aksi = { jenis: "misiSelesai", id };
    const sesudah = gimReducer(state, aksi);
    kirim(aksi);
    setMisiBuka(null);
    setHadiah({ misi: cariMisi(id), tujuan: tujuanTempa(sesudah) });
  }

  function majukan() {
    kirim({ jenis: "majukanMinggu" });
    beriTahu(kata.ortu ? "Seminggu berlalu. Keluarga dan siswa lain ikut menyumbang." : "Seminggu lewat. Warga sekolah ikut nyumbang.");
  }

  function bantu(id) {
    kirim({ jenis: "bantuSekolah", id });
    pilihTab("peta", "sekolah");
    beriTahu(`Sekarang ${kata.ortu ? "Ibu" : "kamu"} bantu ${dunia(state).sekolah[id]}.`);
  }

  function tutupTur() {
    setTur(false);
    if (!state.caraMainTerlihat) kirim({ jenis: "lihatCaraMain" });
  }

  const r = ringkasSekolah(state);
  const kw = ringkasKawasan(state);
  const d = dunia(state);
  const kar = ringkasKarakter(state);
  const main = state.fase === "main";
  const naikLevel = main && state.naikLevel && !tempa ? state.naikLevel : null;
  const puncak = main && !naikLevel && !tempa && r.proteksi && !state.dirayakan[state.aktif];
  const puncakKawasan = main && !naikLevel && !puncak && kw.kawasanProteksi && !state.kawasanDirayakan;
  const nMisi = misiBaru(state) + pribadi.filter((m) => !m.selesai).length;
  const rKita = ringkasSekolah(state, "kita");
  const puncakKeluarga = main && !naikLevel && !tempa && !puncak && rKita.skin === "keluarga" && state.dirayakan.kita && !state.dirayakan["kita-keluarga"];
  const misiTerbuka = misiBuka ? cariMisi(misiBuka) : null;

  return (
    <div className={css.gim} role="dialog" aria-modal="true" aria-label="Gim Sekolah Proteksi">
      <GimDefs />
      <header className="gp-kepala">
        <button type="button" className="gp-ikonb" onClick={onTutup} aria-label="Kembali ke aplikasi">
          <Ikon nama="kembali" size={20} />
        </button>
        {main && kar.penjaga ? (
          <button type="button" className="gp-hud" onClick={() => pilihTab("karakter")} aria-label={`${kar.penjaga.nama}, level ${kar.level}. Buka karakter`}>
            <span className="gp-hudwajah">
              <Penjaga id={kar.penjaga.id} tingkat={kar.wujud} ukuran={32} />
            </span>
            <span className="gp-hudteks">
              <b>{`Lv ${kar.level} · ${kar.gelar}`}</b>
              <span className="gp-bar kecil xp" aria-hidden="true">
                <span style={{ width: `${kar.persen}%` }} />
              </span>
            </span>
          </button>
        ) : (
          <b className="gp-judul">Sekolah Proteksi</b>
        )}
        <span className="gp-chip" title="Keping yang belum ditempa">
          <Perisai tingkat={1} ukuran={16} />
          {state.keping}
        </span>
        {state.caraMainTerlihat && (
          <button type="button" className="gp-ikonb kecil" onClick={() => setTur(true)} aria-label="Kenapa ikut Sekolah PROTEKSI dan cara main">
            <Ikon nama="info" size={18} />
          </button>
        )}
      </header>

      {state.fase === "prolog" && <Prolog panel={PROLOG[p.id]} onMulai={() => kirim({ jenis: "mulai" })} />}
      {state.fase === "karakter" && <PilihKarakter kata={kata} onPilih={(id) => kirim({ jenis: "pilihKarakter", id })} />}
      {state.fase === "daerah" && <PilihDaerah kata={kata} profil={p.id} onPilih={(kota, kecamatan) => kirim({ jenis: "pilihDaerah", kota, kecamatan })} />}
      {state.fase === "sambutan" && <Sambutan state={state} kata={kata} sekolah={d.sekolah.kita} onTempa={mulaiTempa} />}
      {main && (
        <>
          <nav className="gp-tab" aria-label="Menu gim">
            {TAB_GIM.map((t) => (
              <button key={t.id} type="button" className={tab === t.id ? "on" : ""} aria-pressed={tab === t.id} onClick={() => pilihTab(t.id)}>
                {t.label}
                {t.id === "misi" && nMisi > 0 && <i className="gp-badge kecil">{nMisi}</i>}
                {t.id === "kabar" && state.nKabar > kabarDibaca && tab !== "kabar" && <i className="gp-titik" aria-label="Ada kabar baru" />}
              </button>
            ))}
          </nav>
          <div ref={gulir} className="gp-gulir">
            {tab === "peta" && (
              <>
                <div className="gp-isi rapat">
                  <div className="gp-segmen" role="tablist" aria-label="Pilih peta">
                    <button type="button" role="tab" aria-selected={lihat === "sekolah"} className={lihat === "sekolah" ? "on" : ""} onClick={() => setLihat("sekolah")}>
                      {state.aktif === "kita" ? (kata.ortu ? "Sekolah Kirana" : "Sekolahku") : "Sedang dibantu"}
                    </button>
                    <button type="button" role="tab" aria-selected={lihat === "kawasan"} className={lihat === "kawasan" ? "on" : ""} onClick={() => setLihat("kawasan")}>
                      Sekolah sekitar
                      {ringkasSekolah(state, "kita").proteksi && state.aktif === "kita" && kw.proteksi < kw.total && <i className="gp-titik" aria-label="Bisa dibantu" />}
                    </button>
                  </div>
                </div>
                {lihat === "sekolah" ? (
                  <TabPeta
                    state={state}
                    kata={kata}
                    pasangan={pasangan}
                    onSyarat={() => setSyarat(true)}
                    namaSekolah={d.sekolah[state.aktif]}
                    onTempat={setDetail}
                    onMisi={setMisiBuka}
                    onTempa={mulaiTempa}
                    onMinggu={majukan}
                    onKawasan={() => setLihat("kawasan")}
                  />
                ) : (
                  <GimKawasan state={state} onBantu={bantu} onPulang={() => { kirim({ jenis: "pulangSekolah" }); setLihat("sekolah"); }} />
                )}
              </>
            )}
            {tab === "misi" && (
              <>
                <LangkahBerikutnya state={state} kata={kata} onMisi={setMisiBuka} onTempa={mulaiTempa} onMinggu={majukan} onKawasan={() => pilihTab("peta", "kawasan")} />
                <TabMisi state={state} kata={kata} onMisi={setMisiBuka} pribadi={pribadi} onPribadi={onPribadi} />
              </>
            )}
            {tab === "karakter" && <TabKarakter state={state} kata={kata} pasangan={pasangan} onBagikan={() => setBagikan(true)} />}
            {tab === "kabar" && <TabKabar state={state} />}
          </div>
        </>
      )}

      {detail && (
        <DetailTempat
          id={detail}
          state={state}
          kata={kata}
          onTutup={() => setDetail(null)}
          onTempa={mulaiTempa}
          onBuka={setDetail}
          onMisi={() => {
            setDetail(null);
            pilihTab("misi");
          }}
        />
      )}

      {misiTerbuka?.jenis === "Misi Penolong" && (
        <GimPenolong
          skenario={SKENARIO[misiTerbuka.id]}
          hadiah={hadiahTeks(misiTerbuka)}
          onTutup={() => setMisiBuka(null)}
          onSelesai={() => selesaiMisi(misiTerbuka.id)}
          onLapor={onLapor}
          guruBk={guruBk}
        />
      )}
      {misiTerbuka && misiTerbuka.jenis !== "Misi Penolong" && <LembarMisi misi={misiTerbuka} kata={kata} onTutup={() => setMisiBuka(null)} onSelesai={() => selesaiMisi(misiTerbuka.id)} />}

      {hadiah && (
        <LembarHadiah
          hadiah={hadiah}
          namaTujuan={hadiah.tujuan ? nama(hadiah.tujuan) : null}
          onTempa={() => {
            setHadiah(null);
            mulaiTempa();
          }}
          onTutup={() => setHadiah(null)}
        />
      )}

      {tempa && (
        <GimTempa
          nama={nama(tempa.id)}
          penjaga={tempatUntuk(state, tempa.id).penjaga}
          tempat={tempa.id}
          pratinjau={tempa}
          ortu={kata.ortu}
          onSelesai={selesaiTempa}
          onBatal={() => setTempa(null)}
        />
      )}

      {tur && <GimTur profil={p.id} kata={kata} onSelesai={tutupTur} />}

      {naikLevel && (
        <NaikLevel
          naik={naikLevel}
          kar={kar}
          kata={kata}
          onTutup={() => kirim({ jenis: "tutupNaikLevel" })}
          onBagikan={() => {
            kirim({ jenis: "tutupNaikLevel" });
            setBagikan(true);
          }}
        />
      )}

      {bagikan && <LembarBagikan state={state} onTutup={() => setBagikan(false)} onToast={beriTahu} />}

      {puncak && (
        <Puncak
          judul="SEKOLAH PROTEKSI"
          skin={r.skin === "keluarga" ? "keluarga" : "nyala"}
          sub={d.sekolah[state.aktif]}
          teks="Kabut terakhir hilang. Semua bayangan jadi kunang-kunang di atas gerbang."
          kutipan={kata.puncakKutipan(angka(r.siswa))}
          bintang={r.bintang}
          aksi={kw.kawasanProteksi ? "Lihat sekolah" : kata.bantuJudul}
          aksiLain={kw.kawasanProteksi ? null : "Lihat sekolah ini"}
          onLanjut={() => {
            kirim({ jenis: "rayakan", id: state.aktif });
            if (!kw.kawasanProteksi) pilihTab("peta", "kawasan");
          }}
          onLain={() => kirim({ jenis: "rayakan", id: state.aktif })}
          onBagikan={() => {
            kirim({ jenis: "rayakan", id: state.aktif });
            setBagikan(true);
          }}
        />
      )}
      {syarat && <LembarSyarat state={state} kata={kata} onTutup={() => setSyarat(false)} />}

      {puncakKeluarga && (
        <Puncak
          judul="SKIN KELUARGA"
          sub={d.sekolah.kita}
          skin="keluarga"
          teks="80% orang tua ikut menjalankan misi. Sekolah PROTEKSI kini berskin keluarga: perisai bersayap dan bermahkota."
          kutipan={kata.ortu ? "Terima kasih sudah ikut menjaga bersama Kirana, Bu." : "Kamu dan ibumu sama-sama ikut jaga. Keren."}
          bintang={rKita.bintang}
          aksi="Lihat sekolah"
          onLanjut={() => kirim({ jenis: "rayakan", id: "kita-keluarga" })}
          onBagikan={() => {
            kirim({ jenis: "rayakan", id: "kita-keluarga" });
            setBagikan(true);
          }}
        />
      )}

      {puncakKawasan && (
        <Puncak
          judul="KAWASAN PROTEKSI"
          sub={d.kawasan}
          teks="Semua sekolah di kawasan ini sudah menyala. Para penjaga berkumpul di lapangan."
          kutipan={kata.ortu ? "Terima kasih sudah ikut menjaga, Bu." : "Makasih udah ikut jaga sampai akhir."}
          bintang={0}
          aksi="Lihat kawasan"
          onLanjut={() => {
            kirim({ jenis: "rayakanKawasan" });
            pilihTab("peta", "kawasan");
          }}
        />
      )}

      <div className="gp-toastwadah" role="status">
        {toast && (
          <div key={toast.n} className="gp-toast">
            <Ikon nama="sukses" size={18} />
            {toast.teks}
          </div>
        )}
      </div>
    </div>
  );
}

/* ================================ Onboarding ================================ */

function Prolog({ panel, onMulai }) {
  const [i, setI] = useState(0);
  const pn = panel[i];
  const akhir = i === panel.length - 1;
  return (
    <div className="gp-prolog">
      <div className="gp-panggungadegan besar" key={pn.id}>
        <AdeganProlog adegan={pn.adegan} />
        {pn.tokoh && <span className="gp-tokohpanel">{pn.tokoh}</span>}
      </div>
      <p className="gp-proloteks" key={`t${pn.id}`}>
        {pn.teks}
      </p>
      <div className="gp-titikbaris" aria-label={`Panel ${i + 1} dari ${panel.length}`}>
        {panel.map((x, n) => (
          <i key={x.id} className={n === i ? "on" : ""} />
        ))}
      </div>
      <div className="gp-isi-spasi" />
      <div className="gp-duatombol">
        {!akhir && (
          <button type="button" className="gp-tombol lembut" onClick={() => setI(panel.length - 1)}>
            Lewati
          </button>
        )}
        <button type="button" className="gp-tombol" onClick={() => (akhir ? onMulai() : setI(i + 1))}>
          {akhir ? "Mulai" : "Lanjut"}
        </button>
      </div>
    </div>
  );
}

/** Langkah onboarding 1 dari 3: memilih karakter dari enam penjaga. */
function PilihKarakter({ kata, onPilih }) {
  const [pilih, setPilih] = useState(null);
  const pj = pilih ? PENJAGA[pilih] : null;
  return (
    <div className="gp-prolog kiri">
      <div className="gp-langkahonboarding" aria-hidden="true">
        <i className="on" />
        <i />
        <i />
      </div>
      <h2 className="gp-judulbesar kiri">{kata.karakterJudul}</h2>
      <p className="gp-paragraf kiri">{kata.karakterSub}</p>
      <div className="gp-pilihkarakter" role="radiogroup" aria-label={kata.karakterJudul}>
        {PENJAGA_IDS.map((id) => {
          const x = PENJAGA[id];
          return (
            <button key={id} type="button" role="radio" aria-checked={pilih === id} className={pilih === id ? "on" : ""} onClick={() => setPilih(id)}>
              <Penjaga id={id} tingkat={pilih === id ? 3 : 2} ukuran={56} />
              <b>{x.nama}</b>
              <span className="gp-peran">{x.peran}</span>
            </button>
          );
        })}
      </div>
      {pj && (
        <div className="gp-karakterinfo" key={pj.id}>
          <span className="gp-teks">
            <b>{`${pj.nama} · ${pj.peran}`}</b>
            <span>{`${pj.ket} Jurus khas: ${pj.namaJurus}. Kuat di ${STAT[pj.stat].label}.`}</span>
          </span>
        </div>
      )}
      <div className="gp-isi-spasi" />
      <button type="button" className="gp-tombol" disabled={!pj} onClick={() => onPilih(pilih)}>
        {pj ? `Pilih ${pj.nama}` : "Pilih satu karakter"}
      </button>
    </div>
  );
}

/** Langkah onboarding 2 dari 3: pilih daerah asli (kota lalu kecamatan), hanya untuk merangkai nama fiksi. */
function PilihDaerah({ kata, profil, onPilih }) {
  const [kota, setKota] = useState(null);
  const [kecamatan, setKecamatan] = useState(null);
  const daftar = DAERAH.find((x) => x.kota === kota)?.kecamatan || [];
  const pratinjau = kota && kecamatan ? dunia({ profil, daerah: { kota, kecamatan } }) : null;
  return (
    <div className="gp-prolog kiri">
      <div className="gp-langkahonboarding" aria-hidden="true">
        <i className="on" />
        <i className="on" />
        <i />
      </div>
      <h2 className="gp-judulbesar kiri">{kata.daerahJudul}</h2>
      <p className="gp-paragraf kiri">{kata.daerahSub}</p>
      <fieldset className="gp-pilihan">
        <legend className="gp-bagian">Kota atau kabupaten</legend>
        <div className="gp-chips">
          {DAERAH.map((x) => (
            <button
              key={x.kota}
              type="button"
              className={`gp-chippilih${kota === x.kota ? " on" : ""}`}
              aria-pressed={kota === x.kota}
              onClick={() => {
                setKota(x.kota);
                setKecamatan(null);
              }}
            >
              {x.kota}
            </button>
          ))}
        </div>
      </fieldset>
      {kota && (
        <fieldset className="gp-pilihan">
          <legend className="gp-bagian">Kecamatan</legend>
          <div className="gp-chips">
            {daftar.map((k) => (
              <button key={k} type="button" className={`gp-chippilih${kecamatan === k ? " on" : ""}`} aria-pressed={kecamatan === k} onClick={() => setKecamatan(k)}>
                {k}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {pratinjau && (
        <div className="gp-pratinjaudaerah">
          <Ikon nama="sekolah" size={20} />
          <span className="gp-teks">
            <span className="gp-label">Di gim, sekolahnya jadi</span>
            <b>{pratinjau.sekolah.kita}</b>
          </span>
        </div>
      )}
      <div className="gp-isi-spasi" />
      <button type="button" className="gp-tombol" disabled={!kecamatan} onClick={() => onPilih(kota, kecamatan)}>
        Lanjut
      </button>
    </div>
  );
}

/** Langkah onboarding 3 dari 3: keping pertama dari Screening HEART, ditempa di tempat berkabut terdekat. */
function Sambutan({ state, kata, sekolah, onTempa }) {
  const depan = tempatBerikutnya(state);
  const def = tempatUntuk(state, depan);
  const k = kemajuan(state, depan);
  const kar = ringkasKarakter(state);
  return (
    <div className="gp-prolog">
      <div className="gp-langkahonboarding" aria-hidden="true">
        <i className="on" />
        <i className="on" />
        <i className="on" />
      </div>
      <div className="gp-adegan kecil" aria-hidden="true">
        <svg className="gp-ruangdetail" viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice">
          <RuangTempat id={depan} />
          <KabutRuang tebal={1} />
          <rect width="360" height="300" fill="url(#gpr-vinyet)" />
        </svg>
        <span className="gp-adeganbayangankiri">
          <Bayangan id={def.bayangan} ukuran={44} />
        </span>
        {kar.penjaga && (
          <span className="gp-adeganpahlawan">
            <Penjaga id={kar.penjaga.id} tingkat={kar.wujud} ukuran={56} />
          </span>
        )}
      </div>
      <h2 className="gp-judulbesar">{`+${SAMBUTAN.keping} keping dari Screening HEART`}</h2>
      <p className="gp-proloteks kecil">{kata.sambutan(sekolah, namaKecil(def.nama))}</p>
      <p className="gp-ket tengah">{`${def.nama}: kurang ${k.sisa} keping lagi`}</p>
      <div className="gp-isi-spasi" />
      <button type="button" className="gp-tombol" onClick={onTempa}>
        Tempa sekarang
      </button>
    </div>
  );
}

/* ================================ Peta ================================ */

const persen = (v) => Math.floor(v * 100);

/** Dua bilah warga sekolah: siswa dan orang tua yang sudah menjalankan misi, dengan garis target 80%. */
function WargaMini({ w }) {
  return (
    <div className="gp-warga">
      {[
        ["Siswa", w.siswa],
        ["Orang tua", w.ortu],
      ].map(([label, v]) => (
        <div key={label} className={`gp-wargabaris${v >= 0.8 ? " cukup" : ""}`}>
          <span>{label}</span>
          <span className="gp-wargabar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, v * 100)}%` }} />
            <i />
          </span>
          <b>{`${persen(v)}%`}</b>
        </div>
      ))}
    </div>
  );
}

/** Beranda gim: ajakan sekolah berkabut, satu langkah berikutnya, lalu peta tempat rawan. */
function TabPeta({ state, kata, namaSekolah, pasangan, onTempat, onMisi, onTempa, onMinggu, onKawasan, onSyarat }) {
  const r = ringkasSekolah(state);
  const depan = tempatBerikutnya(state);
  const kita = state.aktif === "kita";
  const terang = r.proteksi;
  let judul;
  let sub = null;
  if (!r.semuaTerang) {
    judul = kita ? kata.bannerKita : kata.bannerLain(namaSekolah);
    sub = kata.bannerSub(r.berkabut, r.total, namaKecil(tempatUntuk(state, depan).nama));
  } else if (!r.proteksi) judul = kata.bannerTunggu;
  else if (!kita) judul = kata.bannerProteksi;
  else judul = r.skin === "keluarga" ? kata.bannerKeluarga : kata.bannerNyala;
  return (
    <>
      <div className="gp-isi rapat">
        <section className={`gp-banner${terang ? " terang" : ""}`} aria-label="Status sekolah">
          {terang ? (
            <span className="gp-bannerperisai" aria-hidden="true">
              <PerisaiSekolah skin={r.skin} ukuran={56} />
            </span>
          ) : (
            <>
              <Kabut tebal={0.7} />
              <span className="gp-bannerbayangan" aria-hidden="true">
                <Bayangan id={depan ? tempatUntuk(state, depan).bayangan : "sepi"} ukuran={44} />
              </span>
            </>
          )}
          <span className="gp-teks">
            <span className="gp-label">{`${namaSekolah} · minggu ${state.minggu}`}</span>
            <b>{judul}</b>
            {sub && <span>{sub}</span>}
            {kita && r.warga && (
              <button type="button" className="gp-wargatombol" onClick={onSyarat} aria-label="Lihat syarat Sekolah PROTEKSI">
                <WargaMini w={r.warga} />
              </button>
            )}
          </span>
        </section>
      </div>
      <LangkahBerikutnya state={state} kata={kata} onMisi={onMisi} onTempa={onTempa} onMinggu={onMinggu} onKawasan={onKawasan} />
      <div className="gp-isi">
        <GimPeta state={state} pasangan={pasangan} onTempat={onTempat} onUjung={() => (kita ? onSyarat() : onKawasan())} />
        <ul className="gp-legenda" aria-label="Keterangan peta">
          <li>
            <Perisai tingkat={1} ukuran={16} />
            Terlindungi
          </li>
          <li>
            <Perisai tingkat={0} ukuran={16} />
            Berkabut
          </li>
          <li>
            <i className="gp-legendakini" aria-hidden="true" />
            Tujuan kepingmu
          </li>
        </ul>
        <p className="gp-ket">Ketuk tempat atau Sekolah PROTEKSI untuk melihat detailnya.</p>
        <div className="gp-majukan">
          <button type="button" className="gp-tombol lembut" onClick={onMinggu}>
            <Ikon nama="jam" size={18} />
            Lanjut ke minggu depan
          </button>
          <p className="gp-ket tengah">Demo: warga sekolah ikut menyumbang, laporan dibaca, misi baru muncul.</p>
        </div>
      </div>
    </>
  );
}

/** Syarat Sekolah PROTEKSI: tempat terang, 80% siswa, dan 80% orang tua untuk skin keluarga. */
function LembarSyarat({ state, kata, onTutup }) {
  const r = ringkasSekolah(state, "kita");
  const w = r.warga;
  const baris = [
    { id: "tempat", judul: "Semua tempat terlindungi", nilai: `${r.terang}/${r.total}`, isi: r.terang / r.total, beres: r.semuaTerang, ket: "Langkah pertama: usir kabut di peta." },
    { id: "siswa", judul: "80% siswa menjalankan misi", nilai: `${persen(w.siswa)}% · ${w.nSiswa}/${w.totalSiswa}`, isi: Math.min(1, w.siswa / 0.8), beres: w.siswa >= 0.8, ket: "Syarat Sekolah PROTEKSI benar-benar menyala." },
    { id: "ortu", judul: "80% orang tua menjalankan misi", nilai: `${persen(w.ortu)}% · ${w.nOrtu}/${w.totalOrtu}`, isi: Math.min(1, w.ortu / 0.8), beres: w.ortu >= 0.8, ket: "Membuka skin keluarga yang jauh lebih megah." },
  ];
  return (
    <div className="gp-lapis" onClick={onTutup}>
      <section className="gp-laci" role="dialog" aria-modal="true" aria-label="Syarat Sekolah PROTEKSI" onClick={(e) => e.stopPropagation()}>
        <span className="gp-pegangan" aria-hidden="true" />
        <div className="gp-lacikepala">
          <div>
            <span className="gp-label">Ujung peta</span>
            <h2 className="gp-judulkartu">Syarat Sekolah PROTEKSI</h2>
          </div>
          <button type="button" className="gp-ikonb" onClick={onTutup} aria-label="Tutup">
            <Ikon nama="tutup" size={20} />
          </button>
        </div>
        <ol className="gp-skin" aria-label="Tiga tampilan Sekolah PROTEKSI">
          {[
            ["redup", "Belum menyala"],
            ["nyala", "Menyala"],
            ["keluarga", "Skin keluarga"],
          ].map(([id, label]) => (
            <li key={id} className={r.skin === id ? "kini" : ""}>
              <PerisaiSekolah skin={id} ukuran={64} />
              <span>{label}</span>
            </li>
          ))}
        </ol>
        <ul className="gp-syaratlist">
          {baris.map((b) => (
            <li key={b.id} className={b.beres ? "beres" : ""}>
              <Ikon nama={b.beres ? "centang" : "jam"} size={18} />
              <span className="gp-teks">
                <span className="gp-barisjudul">
                  <b>{b.judul}</b>
                  <em>{b.nilai}</em>
                </span>
                <span className="gp-bar kecil" aria-hidden="true">
                  <span style={{ width: `${b.isi * 100}%` }} />
                </span>
                <span>{b.ket}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="gp-ket">{kata.ortu ? "Misi personal dan Misi Dunia Proteksi sama-sama dihitung. Satu orang dihitung sekali." : "Misi personal dan Misi Dunia Proteksi sama-sama dihitung. Satu orang dihitung sekali."}</p>
        <div className="gp-lacikaki">
          <button type="button" className="gp-tombol" onClick={onTutup}>
            Oke
          </button>
        </div>
      </section>
    </div>
  );
}

/** Kartu satu aksi yang paling penting sekarang: tempa, bantu sekolah lain, kerjakan misi, atau ganti minggu. */
function LangkahBerikutnya({ state, kata, onMisi, onTempa, onMinggu, onKawasan }) {
  const l = langkahBerikutnya(state);
  if (!l) return null;
  let judul;
  let sub;
  let tombol;
  let aksi;
  if (l.jenis === "tempa") {
    judul = `Tempa ${l.n} keping di ${namaKecil(tempatUntuk(state, l.id).nama)}`;
    sub = kata.tempaSub;
    tombol = "Tempa";
    aksi = onTempa;
  } else if (l.jenis === "bantu") {
    judul = kata.bantuJudul;
    sub = kata.bantuSub;
    tombol = "Pilih";
    aksi = onKawasan;
  } else if (l.jenis === "misi") {
    judul = `${kata.misiAwal}: ${l.misi.judul}`;
    sub = `Hadiahnya ${hadiahTeks(l.misi)}.`;
    tombol = "Mulai";
    aksi = () => onMisi(l.id);
  } else {
    judul = kata.mingguJudul;
    sub = kata.mingguSub;
    tombol = "Lanjut";
    aksi = onMinggu;
  }
  return (
    <div className="gp-isi rapat">
      <section className="gp-langkah" aria-label="Langkah berikutnya">
        <span className="gp-langkahikon" aria-hidden="true">
          {l.jenis === "tempa" ? <Perisai tingkat={1} ukuran={28} /> : l.jenis === "misi" ? <Ikon nama="ceklis" size={22} /> : l.jenis === "bantu" ? <Ikon nama="sekolah" size={22} /> : <Ikon nama="jam" size={22} />}
        </span>
        <span className="gp-teks">
          <span className="gp-label">Langkah berikutnya</span>
          <b>{judul}</b>
          <span>{sub}</span>
        </span>
        <button type="button" className="gp-tombol kecil" onClick={aksi}>
          {tombol}
        </button>
      </section>
    </div>
  );
}

/** Lembar satu tempat: apa yang terjadi di sana, seberapa tebal kabutnya, dan satu aksi yang menempel di bawah. */
function DetailTempat({ id, state, kata, onTutup, onTempa, onBuka, onMisi }) {
  const def = tempatUntuk(state, id);
  const urut = urutanTempat(state);
  const k = kemajuan(state, id);
  const t = k.tingkat;
  const bay = BAYANGAN[def.bayangan];
  const penjaga = PENJAGA[def.penjaga];
  const tujuan = tujuanTempa(state);
  const depan = tempatBerikutnya(state);
  const iniTujuan = id === tujuan;

  let kaki;
  if (iniTujuan && state.keping > 0) {
    kaki = (
      <button type="button" className="gp-tombol" onClick={onTempa}>
        <Perisai tingkat={1} ukuran={20} />
        {`Tempa ${state.keping} keping di sini`}
      </button>
    );
  } else if (iniTujuan) {
    kaki = (
      <button type="button" className="gp-tombol" onClick={onMisi}>
        {kata.tanpaKeping}
      </button>
    );
  } else if (t === 0 && depan) {
    kaki = (
      <>
        <p className="gp-ket tengah">{`Keping ${kata.ortu ? "Ibu" : "kamu"} masuk ke ${namaKecil(tempatUntuk(state, depan).nama)} dulu. ${kata.ortu ? "Siswa dan keluarga lain" : "Teman-temanmu"} sedang membantu di sini.`}</p>
        <button type="button" className="gp-tombol lembut" onClick={() => onBuka(depan)}>
          {`Lihat ${namaKecil(tempatUntuk(state, depan).nama)}`}
        </button>
      </>
    );
  } else {
    kaki = (
      <button type="button" className="gp-tombol lembut" onClick={onTutup}>
        Tutup
      </button>
    );
  }

  return (
    <div className="gp-lapis" onClick={onTutup}>
      <section className="gp-laci" role="dialog" aria-modal="true" aria-label={def.nama} onClick={(e) => e.stopPropagation()}>
        <span className="gp-pegangan" aria-hidden="true" />
        <div className="gp-lacikepala">
          <div>
            <span className="gp-label">{`Tempat ${urut.indexOf(id) + 1} dari ${urut.length}${def.online ? " · online" : ""}`}</span>
            <h2 className="gp-judulkartu">{def.nama}</h2>
          </div>
          <button type="button" className="gp-ikonb" onClick={onTutup} aria-label="Tutup">
            <Ikon nama="tutup" size={20} />
          </button>
        </div>

        <div className={`gp-panggung${t ? " terang" : ""}`}>
          <svg className="gp-ruangdetail" viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <RuangTempat id={id} />
            <KabutRuang tebal={t === 0 ? 1 : t === 1 ? 0.25 : 0} />
            <rect width="360" height="300" fill="url(#gpr-vinyet)" />
          </svg>
          <span className="gp-panggungperisai" key={t}>
            <Perisai tingkat={t} penjaga={def.penjaga} ukuran={48} label={namaTingkat(t)} />
          </span>
          {t < 2 && (
            <span className="gp-panggungbayangan" style={{ transform: `scale(${1 - t * 0.3})` }}>
              <Bayangan id={def.bayangan} ukuran={44} />
            </span>
          )}
          {t >= 1 && (
            <span className="gp-panggungpenjaga">
              <Penjaga id={def.penjaga} tingkat={Math.min(4, t + 1)} ukuran={48} label={penjaga.nama} />
            </span>
          )}
        </div>

        <div className="gp-statusbaris">
          <span className={`gp-tag${t ? " emas" : ""}`}>{namaTingkat(t)}</span>
          {iniTujuan && <span className="gp-tag ungu">Tujuan kepingmu</span>}
        </div>

        <div className="gp-rawan">
          <span className="gp-label">Yang sering terjadi di sini</span>
          <p>{def.rawan}</p>
          {t === 0 && <span className="gp-ket">{`${bay.nama} tinggal di sini: ${namaKecil(bay.takut)}.`}</span>}
        </div>

        <div className="gp-kemajuan">
          <div className="gp-barisjudul">
            <span>{k.maks ? "Perisai sudah penuh" : t === 0 ? "Kabut tinggal" : `Menuju ${namaTingkat(t + 1)}`}</span>
            <b>{k.maks ? "Bercahaya" : `${angka(k.sisa)} keping lagi`}</b>
          </div>
          <span className="gp-bar" aria-hidden="true">
            <span style={{ width: `${k.persen}%` }} />
          </span>
          <span className="gp-ket">{`Tiap minggu ${state.aktif === "kita" ? kata.teman : "warga sekolah ini"} menambah sekitar ${k.mingguan} keping di sini.`}</span>
        </div>

        <div className="gp-kutipan">
          <GambarNetral label={`Foto ${def.cerita.korban}`} className="avatar" />
          <span className="gp-teks">
            <span className="gp-label">{def.cerita.korban}</span>
            <q>{t >= 2 ? def.cerita.sesudah : def.cerita.sebelum}</q>
            {t < 2 && <span className="gp-kunci">Lanjutan ceritanya terbuka di Perisai Berbingkai</span>}
          </span>
        </div>

        <ul className="gp-barang" aria-label="Yang terpasang">
          {def.barang.map((b, i) => (
            <li key={b} className={t >= i + 2 ? "buka" : ""}>
              <Ikon nama={t >= i + 2 ? "centang" : "gembok"} size={16} />
              <span>{b}</span>
              <em>{TINGKAT[i + 2].nama.replace("Perisai ", "")}</em>
            </li>
          ))}
        </ul>

        <div className="gp-lacikaki">{kaki}</div>
      </section>
    </div>
  );
}

/** Lembar hadiah setelah misi: keping dan XP, lalu langsung tawarkan tempa di tempat tujuan. */
function LembarHadiah({ hadiah, namaTujuan, onTempa, onTutup }) {
  const { misi } = hadiah;
  return (
    <div className="gp-lapis" onClick={onTutup}>
      <section className="gp-laci tengah" role="dialog" aria-modal="true" aria-label="Hadiah misi" onClick={(e) => e.stopPropagation()}>
        <span className="gp-pegangan" aria-hidden="true" />
        <div className="gp-hadiahbesar" aria-hidden="true">
          {Array.from({ length: Math.min(misi.keping, 6) }, (_, i) => (
            <span key={i} style={{ "--i": i }}>
              <Perisai tingkat={1} ukuran={32} />
            </span>
          ))}
        </div>
        <h2 className="gp-judulbesar">{hadiahTeks(misi)}</h2>
        <p className="gp-paragraf">{namaTujuan ? `Kabut paling dekat ada di ${namaKecil(namaTujuan)}. Tempa sekarang supaya menipis.` : `${misi.judul} selesai. Kepingnya tersimpan.`}</p>
        <div className="gp-lacikaki">
          {namaTujuan && (
            <button type="button" className="gp-tombol" onClick={onTempa}>
              {`Tempa di ${namaKecil(namaTujuan)}`}
            </button>
          )}
          <button type="button" className={namaTujuan ? "gp-tombol lembut" : "gp-tombol"} onClick={onTutup}>
            {namaTujuan ? "Nanti saja" : "Oke"}
          </button>
        </div>
      </section>
    </div>
  );
}

/* ================================ Misi ================================ */

/**
 * Tab Misi gim: dua jenis misi yang jelas dibedakan. Dunia Proteksi = misi untuk mengusir kabut di
 * peta. Personal = tindak lanjut hasil Screening HEART (misi Kirana, atau checklist Raka untuk Ibu),
 * daftar yang SAMA dengan menu Misi/Checklist aplikasi: mencentang di salah satu tempat tercatat di
 * keduanya, dan centang pertama tiap minggu memberi keping.
 */
function TabMisi({ state, kata, onMisi, pribadi, onPribadi }) {
  const [jenis, setJenis] = useState("dunia");
  const tujuan = tujuanTempa(state);
  const sisaDunia = misiProfil(state).filter((m) => !state.misiSelesai[m.id]).length;
  const sisaPribadi = pribadi.filter((m) => !m.selesai).length;
  const totalDunia = misiProfil(state).length;
  return (
    <div className="gp-isi">
      <div className="gp-judulbaris">
        <h2 className="gp-judulbesar kiri">Misi minggu ini</h2>
        <span className="gp-ket">{`Minggu ${state.minggu}`}</span>
      </div>
      <div className="gp-jenismisi" role="tablist" aria-label="Jenis misi">
        {[
          { id: "dunia", judul: kata.misiDuniaJudul, ket: "Usir kabut di peta", selesai: totalDunia - sisaDunia, total: totalDunia, sisa: sisaDunia },
          { id: "pribadi", judul: kata.misiPribadiJudul, ket: "Dari hasil Screening HEART", selesai: pribadi.length - sisaPribadi, total: pribadi.length, sisa: sisaPribadi },
        ].map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={jenis === x.id} className={`gp-jenis ${x.id}${jenis === x.id ? " on" : ""}`} onClick={() => setJenis(x.id)}>
            <span className="gp-jenisatas">
              <span className="gp-jenisikon" aria-hidden="true">
                {x.id === "dunia" ? <PerisaiSekolah skin="nyala" ukuran={34} /> : <Ikon nama="hati" size={22} />}
              </span>
              {x.sisa > 0 && <i className="gp-badge kecil">{x.sisa}</i>}
            </span>
            <b>{x.judul}</b>
            <span>{x.ket}</span>
            <span className="gp-bar kecil" aria-hidden="true">
              <span style={{ width: `${x.total ? (x.selesai / x.total) * 100 : 0}%` }} />
            </span>
            <em>{`${x.selesai} dari ${x.total} selesai`}</em>
          </button>
        ))}
      </div>
      {jenis === "dunia" ? (
        <>
          <p className="gp-ket">{kata.misiDuniaKet(tujuan ? namaKecil(tempatUntuk(state, tujuan).nama) : null)}</p>
          {misiProfil(state).map((m) => {
            const beres = Boolean(state.misiSelesai[m.id]);
            return (
              <button key={m.id} type="button" className={`gp-misi${beres ? " beres" : ""}`} disabled={beres} onClick={() => onMisi(m.id)}>
                <GambarNetral label={`Sampul ${m.judul}`} putar={m.jenis === "Tonton dan Jawab"} />
                <span className="gp-teks">
                  <span className="gp-tagjenis dunia">{m.jenis}</span>
                  <b>{m.judul}</b>
                  <span>{m.ket}</span>
                  <span className="gp-hadiah">
                    {beres ? (
                      <>
                        <Ikon nama="centang" size={14} />
                        Selesai minggu ini
                      </>
                    ) : (
                      <>
                        <Perisai tingkat={1} ukuran={14} />
                        {hadiahTeks(m)}
                      </>
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </>
      ) : (
        <>
          <p className="gp-ket">{kata.misiPribadiKet}</p>
          <div className={`gp-bonuspribadi${state.bonusPribadi ? " dapat" : ""}`}>
            <span className="gp-bonusikon" aria-hidden="true">
              <Ikon nama={state.bonusPribadi ? "centang" : "bintang"} size={18} />
            </span>
            <span className="gp-teks">
              <b>{state.bonusPribadi ? "Bonus minggu ini sudah didapat" : "Selesaikan semua, dapat bonus"}</b>
              <span>{state.bonusPribadi ? "+5 keping dan +50 XP masuk." : `+5 keping dan +50 XP. Tinggal ${sisaPribadi} lagi.`}</span>
            </span>
          </div>
          <ul className="gp-pribadi">
            {pribadi.map((m) => (
              <li key={m.id}>
                <label className={m.selesai ? "beres" : ""}>
                  <input type="checkbox" checked={m.selesai} onChange={() => onPribadi?.(m.id)} />
                  <span className="gp-centang" aria-hidden="true">
                    <Ikon nama="centang" size={16} />
                  </span>
                  <span className="gp-teks">
                    <span className="gp-tagjenis pribadi">Personal</span>
                    <b>{m.judul}</b>
                    <span className="gp-hadiah">{state.pribadiSelesai?.[m.id] ? "+2 keping didapat" : m.selesai ? "Selesai" : "+2 keping · +20 XP"}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="gp-ket">{kata.pribadiSama}</p>
        </>
      )}
    </div>
  );
}

/** Lembar misi Praktikkan, Tonton dan Jawab, dan Jawab dan Renungkan. Bukti hanya terlihat pemiliknya. */
function LembarMisi({ misi, kata, onTutup, onSelesai }) {
  const [pilih, setPilih] = useState(null);
  const [reaksi, setReaksi] = useState(null);
  const [teks, setTeks] = useState("");
  const [tonton, setTonton] = useState(false);
  const praktik = misi.jenis === "Praktikkan";
  const video = misi.jenis === "Tonton dan Jawab";
  const pendek = teks.trim().length > 0 && teks.trim().length < BUKTI_MIN;
  const studi = misi.jenis === "Studi Kasus";
  const tepat = studi && misi.pilihan.find((o) => o.id === pilih)?.tepat;
  const siap = studi ? tepat : teks.trim().length >= BUKTI_MIN && (!praktik || reaksi) && (!video || tonton);
  return (
    <div className="gp-lapis" onClick={onTutup}>
      <section className="gp-laci" role="dialog" aria-modal="true" aria-label={misi.judul} onClick={(e) => e.stopPropagation()}>
        <span className="gp-pegangan" aria-hidden="true" />
        <div className="gp-lacikepala">
          <div>
            <span className="gp-label">{misi.jenis}</span>
            <h2 className="gp-judulkartu">{misi.judul}</h2>
          </div>
          <button type="button" className="gp-ikonb" onClick={onTutup} aria-label="Tutup">
            <Ikon nama="tutup" size={20} />
          </button>
        </div>
        <p className="gp-paragraf kiri">{misi.ket}</p>
        {video && (
          <button type="button" className={`gp-video${tonton ? " ditonton" : ""}`} onClick={() => setTonton(true)} aria-label="Putar video Fammi">
            <GambarNetral label="Video Fammi" putar={!tonton} durasi={misi.durasi} className="lebar" />
            {tonton && <span className="gp-videoselesai">Sudah ditonton</span>}
          </button>
        )}
        {praktik && (
          <>
            <p className="gp-bagian">{kata.reaksi}</p>
            <div className="gp-reaksi" role="radiogroup" aria-label={kata.reaksi}>
              {REAKSI.map((x) => (
                <button key={x.id} type="button" role="radio" aria-checked={reaksi === x.id} className={reaksi === x.id ? "on" : ""} onClick={() => setReaksi(x.id)}>
                  <Wajah isi={x.isi} mulut={x.mulut} ukuran={32} />
                  {x.label}
                </button>
              ))}
            </div>
          </>
        )}
        {studi ? (
          <>
            <div className="gp-kasus">
              <span className="gp-label">Kejadian di rumah</span>
              <p>{misi.kasus}</p>
            </div>
            <p className="gp-bagian">{misi.tanya}</p>
            <div className="gp-opsikasus" role="radiogroup" aria-label={misi.tanya}>
              {misi.pilihan.map((o) => {
                const dipilih = pilih === o.id;
                return (
                  <button key={o.id} type="button" role="radio" aria-checked={dipilih} className={dipilih ? (o.tepat ? "tepat" : "kurang") : ""} onClick={() => setPilih(o.id)}>
                    <span className="gp-opsihuruf" aria-hidden="true">
                      {dipilih ? <Ikon nama={o.tepat ? "centang" : "info"} size={16} /> : o.id.toUpperCase()}
                    </span>
                    <span className="gp-teks">
                      <b>{o.teks}</b>
                      {dipilih && <span className="gp-alasan">{`${o.tepat ? "Tepat. " : "Kurang tepat. "}${o.alasan}`}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <label className="gp-bagian" htmlFor="gp-bukti">
              {video ? misi.tanya : praktik ? kata.cerita : "Jawaban"}
            </label>
            <textarea id="gp-bukti" className="gp-input" rows={3} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={kata.pribadi} />
            {pendek && <p className="gp-galat">{kata.galat}</p>}
          </>
        )}
        <div className="gp-lacikaki">
          <button type="button" className="gp-tombol" disabled={!siap} onClick={onSelesai}>
            {studi && !tepat ? "Pilih respons yang tepat" : `${kata.beres} · ${hadiahTeks(misi)}`}
          </button>
        </div>
      </section>
    </div>
  );
}

/* ================================ Karakter ================================ */

/** Tonggak level: gelar, wujud, dan tingkat jurus yang terbuka di level tertentu. */
function tonggak(penjaga) {
  const peta = new Map();
  for (const g of GELAR.filter((x) => x.dari > 1)) peta.set(g.dari, [...(peta.get(g.dari) || []), `Gelar ${g.nama}`]);
  for (const e of EVOLUSI.filter((x) => x.dari > 1)) peta.set(e.dari, [...(peta.get(e.dari) || []), e.nama, `${penjaga.namaJurus} tingkat ${e.jurus}`]);
  return [...peta.entries()].sort((a, b) => a[0] - b[0]);
}

/** Pasangan keluarga: remaja dan orang tua jalan sendiri-sendiri di sekolah yang sama. */
function KartuPasangan({ pasangan, kata }) {
  if (!pasangan) return null;
  const kp = ringkasKarakter(pasangan);
  const main = pasangan.fase === "main" && kp.penjaga;
  const beres = misiProfil(pasangan).filter((m) => pasangan.misiSelesai[m.id]).length + Object.keys(pasangan.pribadiSelesai || {}).length;
  return (
    <section className="gp-pasangan" aria-label="Pasangan keluarga">
      <span className="gp-pasanganwajah" aria-hidden="true">
        {main ? <Penjaga id={kp.penjaga.id} tingkat={kp.wujud} ukuran={48} /> : <GambarNetral label="" className="avatar" />}
      </span>
      <span className="gp-teks">
        <span className="gp-label">Pasangan keluarga</span>
        <b>{kata.pasanganNama}</b>
        <span>{main ? `${kp.penjaga.nama} · Lv ${kp.level} · ${beres} misi minggu ini` : kata.pasanganBelum}</span>
      </span>
      <span className="gp-tag">Satu sekolah</span>
    </section>
  );
}

function TabKarakter({ state, kata, pasangan, onBagikan }) {
  const kar = ringkasKarakter(state);
  const pj = kar.penjaga;
  const punya = Object.values(LENCANA).filter((l) => state.lencana[l.id]);
  if (!pj) return null;
  return (
    <div className="gp-isi">
      <section className={`gp-pahlawankartu w-${pj.id}`} aria-label="Karakter">
        <span className="gp-pahlawanpanggung">
          <Penjaga id={pj.id} tingkat={kar.wujud} ukuran={136} label={pj.nama} ekspresi={kar.level > 1 ? "senang" : "biasa"} />
        </span>
        <span className="gp-teks tengah">
          <span className="gp-tag">{pj.peran}</span>
          <b className="gp-herojudul">{`${pj.nama} · Lv ${kar.level}`}</b>
          <span>{kar.gelar}</span>
        </span>
        <div className="gp-xp">
          <div className="gp-barisjudul">
            <span>{kar.maks ? "Level tertinggi" : `Menuju level ${kar.level + 1}`}</span>
            <b>{kar.maks ? "Penuh" : `${angka(kar.xpLevel)}/${angka(kar.xpPerlu)} XP`}</b>
          </div>
          <span className="gp-bar xp" aria-hidden="true">
            <span style={{ width: `${kar.persen}%` }} />
          </span>
        </div>
        <button type="button" className="gp-tombol lembut" onClick={onBagikan}>
          <Ikon nama="kirim" size={18} />
          {kata.ortu ? "Bagikan pencapaian" : "Pamerin pencapaianmu"}
        </button>
      </section>

      <KartuPasangan pasangan={pasangan} kata={kata} />

      <section className="gp-kartuputih" aria-labelledby="gp-evolusi">
        <div className="gp-judulbaris">
          <h2 id="gp-evolusi" className="gp-judulkartu">
            Jalur tumbuh
          </h2>
          <span className="gp-ket">{kar.evolusiBerikut ? `${angka(xpUntukLevel(kar.evolusiBerikut.dari) - state.xp)} XP lagi` : "Sudah wujud tertinggi"}</span>
        </div>
        <ol className="gp-evolusi">
          {EVOLUSI.map((e) => {
            const status = kar.level >= e.dari ? (kar.wujud === e.wujud ? "kini" : "lewat") : "kunci";
            return (
              <li key={e.dari} className={status}>
                <span className="gp-evolusigambar">
                  <Penjaga id={pj.id} tingkat={e.wujud} ukuran={64} siluet={status === "kunci"} />
                </span>
                <b>{e.nama}</b>
                <span>{status === "kunci" ? `Lv ${e.dari}` : status === "kini" ? "Sekarang" : "Sudah"}</span>
              </li>
            );
          })}
        </ol>
        <p className="gp-ket">{kata.ortu ? "Setiap misi menambah XP. Karakter Ibu tumbuh di level 5 dan 10." : "Rajin beresin misi, karaktermu tumbuh di level 5 dan 10."}</p>
      </section>

      <section className="gp-kartuputih" aria-labelledby="gp-kekuatan">
        <div className="gp-judulbaris">
          <h2 id="gp-kekuatan" className="gp-judulkartu">
            Kekuatan
          </h2>
          <span className="gp-ket">Naik tiap misi</span>
        </div>
        <ul className="gp-stat">
          {STAT_IDS.map((s) => (
            <li key={s}>
              <span>{STAT[s].label}</span>
              <span className="gp-bar kecil" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (state.stat[s] / STAT_MAKS) * 100)}%` }} />
              </span>
              <b>{state.stat[s]}</b>
            </li>
          ))}
        </ul>
        <p className="gp-ket">{`${pj.nama} kuat di ${STAT[pj.stat].label}: tumbuh satu poin lebih banyak tiap misi.`}</p>
      </section>

      <section className="gp-kartuputih" aria-labelledby="gp-jurus">
        <div className="gp-judulbaris">
          <h2 id="gp-jurus" className="gp-judulkartu">
            {`${kata.jurusUntuk}: ${pj.namaJurus}`}
          </h2>
          <span className="gp-tingkatjurus" aria-label={`Tingkat ${kar.tingkatJurus} dari 3`}>
            {[1, 2, 3].map((n) => (
              <i key={n} className={n <= kar.tingkatJurus ? "on" : ""} />
            ))}
          </span>
        </div>
        <ol className="gp-tips">
          {pj.tips.map((tip, i) => {
            const buka = i < kar.tingkatJurus;
            return (
              <li key={tip} className={buka ? "buka" : ""}>
                <Ikon nama={buka ? "centang" : "gembok"} size={16} />
                <span>{buka ? tip : `Terbuka di level ${EVOLUSI[i].dari}`}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="gp-kartuputih" aria-labelledby="gp-jalurlevel">
        <h2 id="gp-jalurlevel" className="gp-judulkartu">
          Jalur level
        </h2>
        <ul className="gp-barang">
          {tonggak(pj).map(([lv, isi]) => (
            <li key={lv} className={kar.level >= lv ? "buka" : ""}>
              <Ikon nama={kar.level >= lv ? "centang" : "gembok"} size={16} />
              <span>{isi.join(", ")}</span>
              <em>{`Lv ${lv}`}</em>
            </li>
          ))}
        </ul>
        <p className="gp-ket">{kata.ortu ? "Level hanya dibandingkan dengan diri sendiri. Tidak ada papan peringkat." : "Level cuma dibandingin sama dirimu sendiri. Nggak ada papan peringkat."}</p>
      </section>

      <section className="gp-kartuputih" aria-labelledby="gp-lencana">
        <div className="gp-judulbaris">
          <h2 id="gp-lencana" className="gp-judulkartu">
            Lencana
          </h2>
          <span className="gp-ket">Hanya terlihat oleh pemiliknya</span>
        </div>
        {punya.length ? (
          <ul className="gp-lencana">
            {punya.map((l) => (
              <li key={l.id}>
                <Perisai tingkat={3} penjaga={l.id === "beraniBersuara" ? "gema" : pj.id} ukuran={36} />
                <span className="gp-teks">
                  <b>{l.nama}</b>
                  <span>{l.ket}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="gp-ket">{kata.lencanaKosong}</p>
        )}
      </section>
    </div>
  );
}

/** Perayaan naik level: wujud baru, gelar, dan apa yang terbuka. */
function NaikLevel({ naik, kar, kata, onTutup, onBagikan }) {
  const pj = kar.penjaga;
  const buka = [
    ...GELAR.filter((g) => g.dari > naik.dari && g.dari <= naik.ke).map((g) => `Gelar baru: ${g.nama}`),
    ...EVOLUSI.filter((e) => e.dari > naik.dari && e.dari <= naik.ke).map((e) => `${e.nama} dan ${pj.namaJurus} tingkat ${e.jurus}`),
  ];
  return (
    <div className="gp-naiklevel" role="dialog" aria-modal="true" aria-label={`Naik ke level ${naik.ke}`}>
      <div className="gp-kunang" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ "--i": i }} />
        ))}
      </div>
      <span className="gp-naikpahlawan">
        <Penjaga id={pj.id} tingkat={kar.wujud} ukuran={128} label={pj.nama} ekspresi="senang" />
      </span>
      <span className="gp-label">{`${pj.nama} · ${pj.peran}`}</span>
      <h2 className="gp-puncakjudul">{`LEVEL ${naik.ke}`}</h2>
      <p className="gp-paragraf">{kar.gelar}</p>
      {buka.length > 0 && (
        <ul className="gp-terbuka">
          {buka.map((b) => (
            <li key={b}>
              <Ikon nama="bintang" size={16} />
              {b}
            </li>
          ))}
        </ul>
      )}
      {!buka.length && kar.evolusiBerikut && <p className="gp-ket tengah">{`Berikutnya di level ${kar.evolusiBerikut.dari}: ${namaKecil(kar.evolusiBerikut.nama)}.`}</p>}
      <button type="button" className="gp-tombol" onClick={onTutup}>
        {kata.ortu ? "Lanjutkan" : "Lanjut"}
      </button>
      <button type="button" className="gp-tombol lembut" onClick={onBagikan}>
        <Ikon nama="kirim" size={18} />
        Bagikan
      </button>
    </div>
  );
}

/* ================================ Kabar ================================ */

function TabKabar({ state }) {
  return (
    <div className="gp-isi">
      <h2 className="gp-judulbesar kiri">Kabar</h2>
      {state.kabar.length ? (
        <ul className="gp-kabar">
          {state.kabar.map((k) => (
            <li key={k.id}>
              <i className={`gp-kabartitik ${k.nada}`} aria-hidden="true" />
              <span className="gp-teks">
                <span>{k.teks}</span>
                <span className="gp-label">{`Minggu ${k.minggu}`}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="gp-ket">Belum ada kabar.</p>
      )}
    </div>
  );
}

/* ================================ Puncak ================================ */

function Puncak({ judul, sub, teks, kutipan, bintang, aksi, aksiLain, onLanjut, onLain, onBagikan, skin = "nyala" }) {
  return (
    <div className="gp-puncak" role="dialog" aria-modal="true" aria-label={judul}>
      <div className="gp-konfeti" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ "--i": i }} />
        ))}
      </div>
      <div className="gp-kunang" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ "--i": i }} />
        ))}
      </div>
      <div className="gp-puncakperisai">
        <PerisaiSekolah skin={judul.startsWith("KAWASAN") ? "keluarga" : skin} bintang={bintang} ukuran={168} label={`Perisai ${judul}`} />
      </div>
      <span className="gp-label">{sub}</span>
      <h2 className="gp-puncakjudul">{judul}</h2>
      <p className="gp-paragraf">{teks}</p>
      <p className="gp-ket tengah">{kutipan}</p>
      <button type="button" className="gp-tombol" onClick={onLanjut}>
        {aksi}
      </button>
      {aksiLain && (
        <button type="button" className="gp-tombol lembut" onClick={onLain}>
          {aksiLain}
        </button>
      )}
      {onBagikan && (
        <button type="button" className="gp-tautanbagikan" onClick={onBagikan}>
          <Ikon nama="kirim" size={16} />
          Bagikan
        </button>
      )}
    </div>
  );
}
