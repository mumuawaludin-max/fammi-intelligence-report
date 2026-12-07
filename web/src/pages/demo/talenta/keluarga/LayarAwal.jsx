import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CircleNotch, Minus, Plus, WarningCircle, WhatsappLogo } from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { JENJANG, cariJenjang } from "../data/instrumen.js";
import { cariSkenario } from "../data/hasilContoh.js";
import { anakAktif, ortuAktif, putaranAktif, putaranLengkap } from "../keadaan.js";
import { IlusDuaSisi, IlusMisi, IlusRoda, IlusTumbuh } from "./ilustrasi";

const USIA_AWAL = { tk: 5, sd: 10, smp: 13, sma: 16 };

function jenjangDariUsia(usia) {
  if (usia <= 6) return "tk";
  if (usia <= 12) return "sd";
  return usia <= 15 ? "smp" : "sma";
}

/** Kepala layar alur penuh: tombol kembali dan penanda langkah. */
export function KepalaAlur({ onKembali, langkah, total, label = "Kembali" }) {
  return (
    <header className="a-kepala">
      {onKembali ? (
        <button type="button" className="tb-ikon" onClick={onKembali} aria-label={label}>
          <ArrowLeft size={21} weight="bold" />
        </button>
      ) : <span className="a-ruang" />}
      {total > 0 && (
        <div className="a-langkah" role="img" aria-label={`Langkah ${langkah} dari ${total}`}>
          {Array.from({ length: total }, (_, i) => <i key={i} className={i < langkah ? "isi" : ""} />)}
        </div>
      )}
      <span className="a-ruang" />
    </header>
  );
}

/** Layar pembuka: logo sebentar, lalu menghilang sendiri. */
export function Pembuka() {
  const [tampil, setTampil] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setTampil(false), 1500);
    return () => window.clearTimeout(t);
  }, []);
  if (!tampil) return null;
  return (
    <div className="a-pembuka" role="status" aria-label="Membuka Fammi Minat Bakat">
      <img src="/favicon-512.png" alt="" width="84" height="84" />
      <p className="a-pembuka-nama">Fammi</p>
      <p className="a-pembuka-sub">Minat Bakat</p>
      <CircleNotch size={22} weight="bold" className="a-putar" aria-hidden="true" />
    </div>
  );
}

const HALAMAN = [
  {
    gambar: IlusDuaSisi,
    judul: "Kenali minat anak dari dua sisi",
    teks: "Anak menjawab, Anda mengamati. Hasilnya dibaca berdampingan.",
  },
  {
    gambar: IlusMisi,
    judul: "Pilih satu fokus, lalu coba",
    teks: "Checkpoint harian dan satu proyek nyata.",
  },
  {
    gambar: IlusTumbuh,
    judul: "Lihat ia bertumbuh",
    teks: "Karya dan refleksinya terkumpul. Enam bulan lagi, cek ulang.",
  },
];

/** Perkenalan tiga halaman pada pemakaian pertama. */
export function Kenalan() {
  const { sudahKenal } = useTalenta();
  const [i, setI] = useState(0);
  const halaman = HALAMAN[i];
  const Gambar = halaman.gambar;
  const akhir = i === HALAMAN.length - 1;
  return (
    <div className="a-layar a-kenalan">
      <header className="a-kepala">
        <span className="a-ruang" />
        <span className="a-ruang" />
        {!akhir && <button type="button" className="tb teks kecil" onClick={sudahKenal}>Lewati</button>}
      </header>
      <div className="a-tengah" key={i}>
        <div className="a-gambar"><Gambar /></div>
        <h1 data-judul-layar tabIndex={-1}>{halaman.judul}</h1>
        <p>{halaman.teks}</p>
      </div>
      <div className="a-bawah">
        <div className="a-titik" role="img" aria-label={`Halaman ${i + 1} dari ${HALAMAN.length}`}>
          {HALAMAN.map((h, n) => <i key={h.judul} className={n === i ? "kini" : ""} />)}
        </div>
        <button type="button" className="tb utama penuh" onClick={() => (akhir ? sudahKenal() : setI(i + 1))}>
          {akhir ? "Mulai" : "Lanjut"}
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Selamat datang: coba screening tanpa daftar, buat akun, atau masuk. */
export function Landing() {
  const { k, buka } = useTalenta();
  const p = putaranAktif(k);
  const lengkap = putaranLengkap(k, p);
  const anak = anakAktif(k);
  return (
    <div className="a-layar a-selamat">
      <div className="a-tengah">
        <div className="a-gambar"><IlusRoda /></div>
        <p className="a-merek"><img src="/favicon-512.png" alt="" width="26" height="26" /> Fammi Minat Bakat</p>
        <h1 data-judul-layar tabIndex={-1}>Bantu anak menemukan <mark>arahnya</mark></h1>
        <p>Mulai dari screening singkat.</p>
      </div>
      <div className="a-bawah">
        {p ? (
          <button type="button" className="tb utama penuh" onClick={() => buka(lengkap ? "hasil" : "screening")}>
            {lengkap ? `Lihat hasil ${anak.nama}` : `Lanjutkan screening ${anak.nama}`}
            <ArrowRight size={17} weight="bold" aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className="tb utama penuh" onClick={() => buka("usia")}>
            Coba Screening
            <ArrowRight size={17} weight="bold" aria-hidden="true" />
          </button>
        )}
        <button type="button" className="tb kedua penuh" onClick={() => buka("daftar")}>Daftar</button>
        <button type="button" className="tb teks penuh" onClick={() => buka("login")}>Sudah punya akun? <strong>Masuk</strong></button>
        <p className="a-kecil">Dengan melanjutkan, Anda menyetujui Ketentuan dan Kebijakan Privasi.</p>
      </div>
    </div>
  );
}

function IsianAnak({ nilai, onUbah }) {
  const info = cariJenjang(nilai.jenjang);
  return (
    <div className="kolom longgar">
      <div>
        <label className="label" htmlFor="anak-nama">Nama panggilan anak</label>
        <input id="anak-nama" className="isian besar" value={nilai.nama} maxLength={24} autoComplete="off" onChange={(e) => onUbah({ nama: e.target.value, namaDiubah: true })} />
      </div>
      <div>
        <p className="label" id="lbl-usia">Usia</p>
        <div className="a-usia" role="group" aria-labelledby="lbl-usia">
          <button type="button" className="tb-ikon" disabled={nilai.usia <= 4} onClick={() => onUbah({ usia: nilai.usia - 1 })} aria-label="Kurangi usia">
            <Minus size={18} weight="bold" />
          </button>
          <span aria-live="polite"><strong>{nilai.usia}</strong> tahun</span>
          <button type="button" className="tb-ikon" disabled={nilai.usia >= 18} onClick={() => onUbah({ usia: nilai.usia + 1 })} aria-label="Tambah usia">
            <Plus size={18} weight="bold" />
          </button>
        </div>
      </div>
      <div>
        <p className="label" id="lbl-jenjang">Jenjang sekolah</p>
        <div className="a-jenjang" role="radiogroup" aria-labelledby="lbl-jenjang">
          {JENJANG.map((j) => (
            <button key={j.id} type="button" role="radio" aria-checked={nilai.jenjang === j.id} className={nilai.jenjang === j.id ? "nyala" : ""} onClick={() => onUbah({ jenjang: j.id })}>
              {j.label}
            </button>
          ))}
        </div>
        <p className="a-bantuan">
          {info.form.length > 1
            ? `${info.label}: anak dan ortu mengisi form masing-masing.`
            : `${info.label}: diisi ortu dari pengamatan.`}
        </p>
      </div>
    </div>
  );
}

// Nama bawaan mengikuti jenjang (contoh SD dan contoh SMP), sampai pengguna mengetik namanya sendiri.
function namaBawaan(k, jenjang) {
  const ortuSaja = cariJenjang(jenjang).form.length === 1;
  return cariSkenario(ortuSaja ? "sd" : k.skenario === "sd" ? "berbeda" : k.skenario).anak.nama;
}

function useIsianAnak() {
  const { k } = useTalenta();
  const awal = anakAktif(k);
  const [nilai, setNilai] = useState({ nama: awal.nama, usia: awal.usia, jenjang: awal.jenjang, namaDiubah: Boolean(k.profil?.nama) });
  const ubah = (baru) => {
    setNilai((n) => {
      const hasil = { ...n, ...baru };
      if (baru.usia !== undefined) hasil.jenjang = jenjangDariUsia(baru.usia);
      if (baru.jenjang !== undefined) hasil.usia = USIA_AWAL[baru.jenjang];
      if (!hasil.namaDiubah) hasil.nama = namaBawaan(k, hasil.jenjang);
      return hasil;
    });
  };
  return [nilai, ubah];
}

/** Jalur trial: data anak, lalu langsung ke screening tanpa akun. */
export function PilihUsia() {
  const { kirim, buka, kembali } = useTalenta();
  const [nilai, ubah] = useIsianAnak();
  const sah = nilai.nama.trim().length >= 2;
  return (
    <div className="a-layar">
      <KepalaAlur onKembali={kembali} />
      <div className="a-isi">
        <h1 data-judul-layar tabIndex={-1}>Tentang anak Anda</h1>
        <p className="a-sub">Untuk memilih pertanyaan yang sesuai.</p>
        <IsianAnak nilai={nilai} onUbah={ubah} />
      </div>
      <div className="a-bawah">
        <button
          type="button"
          className="tb utama penuh"
          disabled={!sah}
          onClick={() => {
            kirim({ jenis: "mulai-trial", jenjang: nilai.jenjang, usia: nilai.usia, nama: nilai.nama });
            buka("screening");
          }}
        >
          Lanjut
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

const hanyaAngka = (teks) => teks.replace(/[^0-9]/g, "");

function formatWa(angka) {
  return angka.replace(/^(\d{3})(\d{0,4})(\d{0,6}).*$/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" "));
}

function IsianWa({ nilai, onUbah, galat }) {
  return (
    <div>
      <label className="label" htmlFor="wa">Nomor WhatsApp</label>
      <div className={`a-wa ${galat ? "salah" : ""}`}>
        <span aria-hidden="true">+62</span>
        <input id="wa" inputMode="numeric" autoComplete="off" placeholder="812 3456 7890" value={formatWa(nilai)} aria-invalid={Boolean(galat)} aria-describedby={galat ? "wa-galat" : undefined} onChange={(e) => onUbah(hanyaAngka(e.target.value).replace(/^0+/, "").slice(0, 12))} />
      </div>
      {galat && <p className="a-galat" id="wa-galat"><WarningCircle size={15} weight="fill" aria-hidden="true" /> {galat}</p>}
    </div>
  );
}

function waSah(wa) {
  return /^8\d{8,11}$/.test(wa);
}

/**
 * Kode verifikasi empat angka. Kodenya terisi sendiri sesaat kemudian, seperti aplikasi yang membaca
 * pesan masuk; pengguna juga bisa mengetiknya. Tidak ada pesan yang benar-benar dikirim.
 */
function KodeVerifikasi({ wa, onKembali, onBerhasil }) {
  const [kode, setKode] = useState("");
  const [detik, setDetik] = useState(30);
  const [periksa, setPeriksa] = useState(false);
  const isianRef = useRef(null);
  const berhasilRef = useRef(onBerhasil);

  useEffect(() => {
    berhasilRef.current = onBerhasil;
  });
  useEffect(() => {
    isianRef.current?.focus({ preventScroll: true });
    const hitung = window.setInterval(() => setDetik((d) => (d > 0 ? d - 1 : 0)), 1000);
    const isi = window.setTimeout(() => setKode((x) => x || "4827"), 1600);
    return () => {
      window.clearInterval(hitung);
      window.clearTimeout(isi);
    };
  }, []);
  useEffect(() => {
    if (kode.length < 4) return undefined;
    const t1 = window.setTimeout(() => setPeriksa(true), 250);
    const t2 = window.setTimeout(() => berhasilRef.current(), 1250);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [kode]);

  return (
    <div className="a-layar">
      <KepalaAlur onKembali={onKembali} />
      <div className="a-isi">
        <span className="ubin besar hijau" aria-hidden="true"><WhatsappLogo size={26} weight="fill" /></span>
        <h1 data-judul-layar tabIndex={-1}>Kode verifikasi</h1>
        <p className="a-sub">Dikirim ke WhatsApp <strong>+62 {formatWa(wa)}</strong></p>
        <label className="a-kode">
          <span className="sr">Kode verifikasi 4 angka</span>
          <input ref={isianRef} inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={kode} disabled={periksa} onChange={(e) => setKode(hanyaAngka(e.target.value).slice(0, 4))} />
          <span className="a-kode-kotak" aria-hidden="true">
            {[0, 1, 2, 3].map((n) => <i key={n} className={kode.length === n ? "kini" : kode[n] ? "isi" : ""}>{kode[n] || ""}</i>)}
          </span>
        </label>
        <p className="a-sub" role="status">
          {periksa ? (
            <span className="baris rapat"><CircleNotch size={16} weight="bold" className="a-putar" aria-hidden="true" /> Memeriksa kode</span>
          ) : detik > 0 ? `Kirim ulang dalam 0:${String(detik).padStart(2, "0")}` : (
            <button type="button" className="tb teks kecil" onClick={() => setDetik(30)}>Kirim ulang kode</button>
          )}
        </p>
      </div>
    </div>
  );
}

/** Daftar Akun: akun ortu, data awal anak (bila belum diisi saat trial), lalu kode verifikasi. */
export function DaftarAkun() {
  const { k, kirim, buka, kembali, toast } = useTalenta();
  const ortu = ortuAktif(k);
  const adaTrial = k.putaran.length > 0;
  const [tahap, setTahap] = useState("akun");
  const [nama, setNama] = useState(k.akun.nama || ortu.nama);
  const [wa, setWa] = useState(k.akun.wa || "81234567890");
  const [sentuh, setSentuh] = useState(false);
  const [anak, ubahAnak] = useIsianAnak();
  const total = adaTrial ? 2 : 3;
  const galatWa = sentuh && !waSah(wa) ? "Nomor belum benar. Awali dengan 8." : "";
  const namaSah = nama.trim().length >= 2;

  if (tahap === "kode") {
    return (
      <KodeVerifikasi
        wa={wa}
        onKembali={() => setTahap(adaTrial ? "akun" : "anak")}
        onBerhasil={() => {
          kirim({ jenis: "daftar", namaOrtu: nama, wa, jenjang: adaTrial ? undefined : anak.jenjang, usia: adaTrial ? undefined : anak.usia, nama: adaTrial ? undefined : anak.nama });
          toast("Akun dibuat.");
          buka("paket");
        }}
      />
    );
  }

  if (tahap === "anak") {
    return (
      <div className="a-layar">
        <KepalaAlur onKembali={() => setTahap("akun")} langkah={2} total={total} />
        <div className="a-isi">
          <h1 data-judul-layar tabIndex={-1}>Data anak</h1>
          <IsianAnak nilai={anak} onUbah={ubahAnak} />
        </div>
        <div className="a-bawah">
          <button type="button" className="tb utama penuh" disabled={anak.nama.trim().length < 2} onClick={() => setTahap("kode")}>
            Kirim kode
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="a-layar">
      <KepalaAlur onKembali={kembali} langkah={1} total={total} />
      <div className="a-isi">
        <h1 data-judul-layar tabIndex={-1}>Daftar akun</h1>
        <p className="a-sub">
          {adaTrial ? `Jawaban screening ${anakAktif(k).nama} tersimpan.` : "Untuk menyimpan hasil dan perkembangan anak."}
        </p>
        <div className="kolom longgar">
          <div>
            <label className="label" htmlFor="ortu-nama">Nama Anda</label>
            <input id="ortu-nama" className="isian besar" value={nama} maxLength={24} autoComplete="off" onChange={(e) => setNama(e.target.value)} />
          </div>
          <IsianWa nilai={wa} onUbah={setWa} galat={galatWa} />
        </div>
      </div>
      <div className="a-bawah">
        <button
          type="button"
          className="tb utama penuh"
          disabled={!namaSah}
          onClick={() => {
            setSentuh(true);
            if (!waSah(wa)) return;
            setTahap(adaTrial ? "kode" : "anak");
          }}
        >
          {adaTrial ? "Kirim kode" : "Lanjut"}
        </button>
        <button type="button" className="tb teks penuh" onClick={() => buka("login")}>Sudah punya akun? <strong>Masuk</strong></button>
      </div>
    </div>
  );
}

export function Login() {
  const { k, kirim, buka, kembali, toast } = useTalenta();
  const [tahap, setTahap] = useState("nomor");
  const [wa, setWa] = useState(k.akun.wa || "81234567890");
  const [sentuh, setSentuh] = useState(false);
  const galatWa = sentuh && !waSah(wa) ? "Nomor belum benar. Awali dengan 8." : "";

  if (tahap === "kode") {
    return (
      <KodeVerifikasi
        wa={wa}
        onKembali={() => setTahap("nomor")}
        onBerhasil={() => {
          kirim({ jenis: "masuk" });
          toast("Selamat datang kembali.");
          buka("beranda");
        }}
      />
    );
  }
  return (
    <div className="a-layar">
      <KepalaAlur onKembali={kembali} />
      <div className="a-isi">
        <h1 data-judul-layar tabIndex={-1}>Masuk</h1>
        <p className="a-sub">Pakai nomor WhatsApp terdaftar.</p>
        <IsianWa nilai={wa} onUbah={setWa} galat={galatWa} />
      </div>
      <div className="a-bawah">
        <button
          type="button"
          className="tb utama penuh"
          onClick={() => {
            setSentuh(true);
            if (waSah(wa)) setTahap("kode");
          }}
        >
          Kirim kode
        </button>
        <button type="button" className="tb teks penuh" onClick={() => buka("daftar")}>Belum punya akun? <strong>Daftar</strong></button>
      </div>
    </div>
  );
}
