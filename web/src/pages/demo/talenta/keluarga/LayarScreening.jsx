import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, ArrowsClockwise, Check, CheckCircle, Clock, HandHeart, HourglassMedium, ListChecks, MagnifyingGlass,
  Megaphone, PaintBrush, PencilSimple, Scales, WhatsappLogo, Wrench, X,
} from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { KEGIATAN, SKALA, pertanyaanForm } from "../data/instrumen.js";
import {
  akses, anakAktif, duaForm, formLengkap, formPerlu, formatTanggal, ortuAktif, putaranAktif, putaranLengkap, ulangTersedia,
} from "../keadaan.js";
import { IlusDuaSisi } from "./ilustrasi";

const IKON_KEGIATAN = { gambar: PaintBrush, tahu: MagnifyingGlass, bantu: HandHeart, rakit: Wrench, ajak: Megaphone, rapi: ListChecks };

const terjawab = (q, jawaban) => (q.jenis === "pilih" ? Array.isArray(jawaban) && jawaban.length > 0 : Number.isInteger(jawaban));

function teksJawaban(q, jawaban) {
  if (!terjawab(q, jawaban)) return "Belum dijawab";
  if (q.jenis === "pilih") return jawaban.map((id) => KEGIATAN.find((x) => x.id === id)?.label).join(", ");
  return SKALA[jawaban];
}

/** Kepala kuesioner: keluar atau kembali, bilah kemajuan, dan nomor pertanyaan. */
function KepalaKuesioner({ onKembali, onTutup, ke, total }) {
  return (
    <header className="q-kepala">
      <button type="button" className="tb-ikon" onClick={onKembali || onTutup} aria-label={onKembali ? "Pertanyaan sebelumnya" : "Tutup kuesioner"}>
        {onKembali ? <ArrowLeft size={21} weight="bold" /> : <X size={21} weight="bold" />}
      </button>
      <div className="q-kemajuan" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={ke} aria-label="Kemajuan kuesioner">
        <span style={{ width: `${(ke / total) * 100}%` }} />
      </div>
      <span className="q-hitung">{Math.min(ke + 1, total)}/{total}</span>
    </header>
  );
}

/**
 * Kuesioner satu form: perkenalan, satu pertanyaan per layar (jawaban skala langsung lanjut), lalu
 * tinjauan sebelum dikirim. Jawaban disimpan tiap dipilih, jadi kuesioner bisa dilanjutkan.
 */
function Kuesioner({ peran, putaran }) {
  const { k, kirim, kembali, toast } = useTalenta();
  const anak = anakAktif(k);
  const daftar = pertanyaanForm(peran, putaran.ke);
  const jawaban = putaran.form[peran].jawaban;
  const pertamaKosong = daftar.findIndex((q) => !terjawab(q, jawaban[q.id]));
  const adaJawaban = daftar.some((q) => terjawab(q, jawaban[q.id]));
  const [posisi, setPosisi] = useState(() => (!adaJawaban ? "intro" : pertamaKosong === -1 ? "tinjau" : pertamaKosong));
  const [dariTinjau, setDariTinjau] = useState(false);
  const timerRef = useRef(null);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const ulang = putaran.ke > 1;
  const total = daftar.length;
  const sesudah = (i) => (dariTinjau || i + 1 >= total ? "tinjau" : i + 1);

  if (posisi === "intro") {
    return (
      <div className="a-layar">
        <header className="a-kepala">
          <button type="button" className="tb-ikon" onClick={kembali} aria-label="Tutup">
            <X size={21} weight="bold" />
          </button>
        </header>
        <div className="a-tengah">
          <div className="a-gambar"><IlusDuaSisi /></div>
          <h1 data-judul-layar tabIndex={-1}>
            {peran === "anak" ? `Hai ${anak.nama}, ceritakan dirimu` : `Pengamatan Anda tentang ${anak.nama}`}
          </h1>
          <p>
            {ulang
              ? "Jawab dari enam bulan terakhir."
              : peran === "anak"
                ? "Pilih yang paling menggambarkan dirimu."
                : "Pilih yang paling sering terlihat di rumah."}
          </p>
          <ul className="q-info">
            <li><ListChecks size={18} weight="fill" aria-hidden="true" /> {total} pertanyaan</li>
            <li><Clock size={18} weight="fill" aria-hidden="true" /> 3 menit</li>
            <li><Scales size={18} weight="fill" aria-hidden="true" /> Tidak ada jawaban salah</li>
          </ul>
        </div>
        <div className="a-bawah">
          <button type="button" className="tb utama penuh" onClick={() => setPosisi(0)}>
            Mulai
            <ArrowRight size={17} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  if (posisi === "tinjau") {
    const lengkap = formLengkap(k, peran);
    return (
      <div className="a-layar">
        <KepalaKuesioner onKembali={() => setPosisi(total - 1)} ke={total} total={total} />
        <div className="a-isi">
          <h1 data-judul-layar tabIndex={-1}>Periksa jawaban</h1>
          <p className="a-sub">Ketuk untuk mengubah.</p>
          <ol className="q-tinjau">
            {daftar.map((q, i) => (
              <li key={q.id}>
                <button
                  type="button"
                  onClick={() => {
                    setDariTinjau(true);
                    setPosisi(i);
                  }}
                >
                  <span className="q-tinjau-teks">{q.teks}</span>
                  <span className={`q-tinjau-jawab ${terjawab(q, jawaban[q.id]) ? "" : "kosong"}`}>
                    {teksJawaban(q, jawaban[q.id])}
                    <PencilSimple size={14} weight="bold" aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="a-bawah">
          <button
            type="button"
            className="tb utama penuh"
            disabled={!lengkap}
            onClick={() => {
              kirim({ jenis: "kirim-form", peran });
              toast("Jawaban terkirim.");
            }}
          >
            Kirim jawaban
          </button>
        </div>
      </div>
    );
  }

  const q = daftar[posisi];
  const nilai = jawaban[q.id];
  const pilih = Array.isArray(nilai) ? nilai : [];
  const jawab = (v) => kirim({ jenis: "jawab", peran, id: q.id, nilai: v });

  return (
    <div className="a-layar">
      <KepalaKuesioner onKembali={posisi > 0 ? () => setPosisi(posisi - 1) : null} onTutup={() => setPosisi("intro")} ke={posisi} total={total} />
      <div className="a-isi q-badan" key={q.id}>
        <p className="q-tentang">{peran === "anak" ? "Tentang dirimu" : `Tentang ${anak.nama}`}</p>
        <h1 className="q-teks" id="q-teks" data-judul-layar tabIndex={-1}>{q.teks}</h1>

        {q.jenis === "skala" ? (
          <div className="q-pilihan" role="radiogroup" aria-labelledby="q-teks">
            {SKALA.map((s, i) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={nilai === i}
                className={nilai === i ? "nyala" : ""}
                onClick={() => {
                  jawab(i);
                  window.clearTimeout(timerRef.current);
                  timerRef.current = window.setTimeout(() => setPosisi(sesudah(posisi)), 260);
                }}
              >
                <span>{s}</span>
                <i aria-hidden="true">{nilai === i && <Check size={14} weight="bold" />}</i>
              </button>
            ))}
          </div>
        ) : (
          <>
            <p className="a-sub">Pilih maksimal dua · {pilih.length}/2</p>
            <div className="q-kegiatan" role="group" aria-labelledby="q-teks">
              {KEGIATAN.map((kg) => {
                const Ikon = IKON_KEGIATAN[kg.id];
                const nyala = pilih.includes(kg.id);
                return (
                  <button
                    key={kg.id}
                    type="button"
                    aria-pressed={nyala}
                    className={nyala ? "nyala" : ""}
                    data-arah={kg.arah}
                    // Pilihan ketiga menggantikan yang paling lama dipilih.
                    onClick={() => jawab(nyala ? pilih.filter((x) => x !== kg.id) : [...pilih, kg.id].slice(-2))}
                  >
                    <span className="q-kegiatan-ikon" aria-hidden="true"><Ikon size={24} weight="fill" /></span>
                    {kg.label}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      {q.jenis === "pilih" && (
        <div className="a-bawah">
          <button type="button" className="tb utama penuh" disabled={pilih.length === 0} onClick={() => setPosisi(sesudah(posisi))}>
            Lanjut
          </button>
        </div>
      )}
    </div>
  );
}

/** Layar sesudah satu form terkirim tetapi form lain belum: serah terima ponsel atau kirim tautan. */
function SerahTerima({ peran }) {
  const { k, gantiPeran, kembali, toast } = useTalenta();
  const [tautan, setTautan] = useState(false);
  const anak = anakAktif(k);
  const ortu = ortuAktif(k);
  const lain = peran === "ortu" ? anak : ortu;
  const tujuan = peran === "ortu" ? "anak" : "ortu";
  return (
    <div className="a-layar">
      <header className="a-kepala">
        <button type="button" className="tb-ikon" onClick={kembali} aria-label="Tutup"><X size={21} weight="bold" /></button>
      </header>
      <div className="a-tengah">
        <span className="q-lencana hijau" aria-hidden="true"><CheckCircle size={44} weight="fill" /></span>
        <h1 data-judul-layar tabIndex={-1}>Jawaban tersimpan</h1>
        <p>
          {peran === "ortu"
            ? `Sekarang giliran ${anak.nama}.`
            : `Menunggu ${ortu.nama} mengisi.`}
        </p>
        <ul className="q-status" aria-label="Status form">
          {formPerlu(k).map((f) => {
            const sudah = putaranAktif(k).form[f].terkirim;
            return (
              <li key={f} className={sudah ? "sudah" : ""}>
                {sudah ? <CheckCircle size={18} weight="fill" aria-hidden="true" /> : <HourglassMedium size={18} weight="fill" aria-hidden="true" />}
                <span>{f === "ortu" ? "Form Ortu" : "Form Anak"}</span>
                <strong>{sudah ? "selesai" : "belum diisi"}</strong>
              </li>
            );
          })}
        </ul>
        {tautan && <p className="q-catatan" role="status"><WhatsappLogo size={17} weight="fill" aria-hidden="true" /> Tautan terkirim ke {lain.nama}.</p>}
      </div>
      <div className="a-bawah">
        <button type="button" className="tb utama penuh" onClick={() => gantiPeran(tujuan, "screening")}>
          Berikan ponsel ke {lain.nama}
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </button>
        {peran === "ortu" && (
          <button
            type="button"
            className="tb kedua penuh"
            onClick={() => {
              setTautan(true);
              toast(`Tautan form dikirim ke WhatsApp ${anak.nama}.`);
            }}
          >
            <WhatsappLogo size={18} weight="fill" aria-hidden="true" />
            {tautan ? "Kirim ulang tautan" : "Kirim tautan WhatsApp"}
          </button>
        )}
      </div>
    </div>
  );
}

const LANGKAH_SUSUN = ["Membaca jawaban", "Membandingkan dua sudut pandang", "Memetakan arah minat", "Menyiapkan hasil"];

/** Layar tunggu singkat sesudah semua form terkirim, lalu hasil terbuka. Tampil sekali per putaran. */
function MenyusunHasil() {
  const { k, kirim, buka } = useTalenta();
  const [langkah, setLangkah] = useState(0);
  const selesaiRef = useRef(null);
  const dua = duaForm(k);
  const daftar = dua ? LANGKAH_SUSUN : LANGKAH_SUSUN.filter((_, i) => i !== 1);

  useEffect(() => {
    selesaiRef.current = () => {
      kirim({ jenis: "buka-hasil" });
      buka("hasil");
    };
  });
  useEffect(() => {
    const maju = window.setInterval(() => setLangkah((n) => n + 1), 650);
    const usai = window.setTimeout(() => selesaiRef.current(), 650 * daftar.length + 350);
    return () => {
      window.clearInterval(maju);
      window.clearTimeout(usai);
    };
  }, [daftar.length]);

  return (
    <div className="a-layar">
      <div className="a-tengah" role="status" aria-live="polite">
        <div className="q-susun" aria-hidden="true"><i /><i /><i /></div>
        <h1 data-judul-layar tabIndex={-1}>Menyusun hasil {anakAktif(k).nama}</h1>
        <ul className="q-langkah">
          {daftar.map((teks, i) => (
            <li key={teks} className={i < langkah ? "sudah" : i === langkah ? "kini" : ""}>
              <i aria-hidden="true">{i < langkah && <Check size={12} weight="bold" />}</i>
              {teks}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Pesan({ ikon: Ikon, jenis = "", judul, teks, children }) {
  const { kembali } = useTalenta();
  return (
    <div className="a-layar">
      <header className="a-kepala">
        <button type="button" className="tb-ikon" onClick={kembali} aria-label="Tutup"><X size={21} weight="bold" /></button>
      </header>
      <div className="a-tengah">
        <span className={`q-lencana ${jenis}`} aria-hidden="true"><Ikon size={44} weight="fill" /></span>
        <h1 data-judul-layar tabIndex={-1}>{judul}</h1>
        <p>{teks}</p>
      </div>
      <div className="a-bawah">{children}</div>
    </div>
  );
}

/**
 * Screening dan Screening Ulang. TK/SD: hanya form pengamatan ortu. SMP/SMA: form anak dan form
 * ortu terpisah untuk profil anak yang sama; hasil terbuka sesudah semua form yang perlu dikirim.
 */
export default function Screening() {
  const { k, kirim, peran, buka, gantiPeran, toast } = useTalenta();
  const anak = anakAktif(k);
  const ortu = ortuAktif(k);
  const p = putaranAktif(k);

  if (!p) {
    return peran === "ortu" ? (
      <Pesan ikon={ListChecks} judul="Screening belum dimulai" teks="Pilih paket untuk memulai.">
        <button type="button" className="tb utama penuh" onClick={() => buka("paket")}>Pilih paket</button>
      </Pesan>
    ) : (
      <Pesan ikon={HourglassMedium} jenis="kuning" judul={`Hai ${anak.nama}`} teks={`Screening dimulai dari ${ortu.nama}.`}>
        {!k.akun.masuk && <button type="button" className="tb utama penuh" onClick={() => gantiPeran("ortu")}>Berikan ponsel ke {ortu.nama}</button>}
      </Pesan>
    );
  }

  const lengkap = putaranLengkap(k, p);

  // Putaran terakhir sudah lengkap dan enam bulan sudah lewat: tawarkan putaran baru.
  if (lengkap && ulangTersedia(k)) {
    return (
      <Pesan ikon={ArrowsClockwise} judul="Sudah enam bulan" teks="Saatnya screening ulang. Hasil lama tetap tersimpan.">
        <button
          type="button"
          className="tb utama penuh"
          onClick={() => {
            kirim({ jenis: "mulai-ulang" });
            toast("Screening ulang dimulai.");
          }}
        >
          Isi Screening Ulang
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </button>
        <button type="button" className="tb kedua penuh" onClick={() => buka("hasil")}>Lihat hasil sebelumnya</button>
      </Pesan>
    );
  }

  if (lengkap) {
    // Anak yang mengisi di ponsel ortu (belum ada akun): kembalikan ponsel, ortu yang membuka hasil.
    if (peran === "anak" && !k.akun.masuk) {
      return (
        <Pesan ikon={CheckCircle} jenis="hijau" judul={`Terima kasih, ${anak.nama}`} teks={`Kembalikan ponsel ke ${ortu.nama}.`}>
          <button type="button" className="tb utama penuh" onClick={() => gantiPeran("ortu", "screening")}>
            Berikan ponsel ke {ortu.nama}
            <ArrowRight size={17} weight="bold" aria-hidden="true" />
          </button>
        </Pesan>
      );
    }
    if (!p.dibuka) return <MenyusunHasil key={p.ke} />;
    return (
      <Pesan ikon={CheckCircle} jenis="hijau" judul="Screening selesai" teks={`Terkirim ${formatTanggal(p.selesaiHari)}.`}>
        <button type="button" className="tb utama penuh" onClick={() => buka("hasil")}>
          {akses(k) === "tamu" ? "Lihat cuplikan hasil" : "Buka hasil"}
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </button>
      </Pesan>
    );
  }

  if (!formPerlu(k).includes(peran)) {
    return (
      <Pesan ikon={CheckCircle} jenis="kuning" judul="Screening diisi oleh ortu" teks={`Untuk ${anak.labelJenjang}, ${ortu.nama} yang mengisi.`}>
        {!k.akun.masuk && <button type="button" className="tb utama penuh" onClick={() => gantiPeran("ortu", "screening")}>Berikan ponsel ke {ortu.nama}</button>}
      </Pesan>
    );
  }

  if (p.form[peran].terkirim) return <SerahTerima peran={peran} />;
  return <Kuesioner key={`${peran}-${p.ke}`} peran={peran} putaran={p} />;
}
