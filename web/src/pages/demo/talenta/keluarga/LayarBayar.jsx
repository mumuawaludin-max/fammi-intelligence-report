import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, Bank, Check, CheckCircle, CircleNotch, Copy, CreditCard, QrCode, ShieldCheck, Timer, Wallet,
} from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { CATATAN_LANJUTAN, DURASI, PAKET, hargaPaket, labelPaket, rupiah } from "../data/paket.js";
import { anakAktif, formatTanggal, putaranAktif, putaranLengkap } from "../keadaan.js";
import { KepalaAlur } from "./LayarAwal";
import { PolaQr } from "./ilustrasi";

function DaftarIsi({ isi }) {
  return (
    <ul className="p-daftar">
      {isi.map((x) => (
        <li key={x}>
          <Check size={15} weight="bold" aria-hidden="true" />
          {x}
        </li>
      ))}
    </ul>
  );
}

/** Pilih Paket: Screening Saja atau Screening + Pendampingan dengan durasi 3 bulan, 6 bulan, 1 tahun. */
export function PilihPaket() {
  const { k, kirim, buka } = useTalenta();
  const awal = k.paketPilihan || k.paket || { jenis: "pendampingan", durasi: 3 };
  const [jenis, setJenis] = useState(awal.jenis);
  const [durasi, setDurasi] = useState(awal.durasi || 3);
  const pilihan = jenis === "screening" ? { jenis } : { jenis, durasi };
  const anak = anakAktif(k);

  return (
    <div className="kolom longgar">
      <div>
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>Pilih paket untuk {anak.nama}</h1>
        <p className="redup">{k.paket ? `Paket aktif: ${labelPaket(k.paket)}.` : "Bisa ditingkatkan nanti."}</p>
      </div>

      <div role="radiogroup" aria-label="Paket" className="kolom">
        <div className={`kartu pad p-paket ${jenis === "pendampingan" ? "nyala" : ""}`}>
          <button type="button" role="radio" aria-checked={jenis === "pendampingan"} className="p-paket-kepala" onClick={() => setJenis("pendampingan")}>
            <span className="baris antara atas">
              <span className="p-paket-nama">{PAKET.pendampingan.label}</span>
              <span className="p-radio" aria-hidden="true" />
            </span>
            <span className="kecil redup">{PAKET.pendampingan.ringkas}</span>
          </button>
          <div className="p-durasi" role="radiogroup" aria-label="Durasi pendampingan">
            {DURASI.map((d) => (
              <button
                key={d.bulan}
                type="button"
                role="radio"
                aria-checked={jenis === "pendampingan" && durasi === d.bulan}
                className={jenis === "pendampingan" && durasi === d.bulan ? "nyala" : ""}
                onClick={() => {
                  setJenis("pendampingan");
                  setDurasi(d.bulan);
                }}
              >
                <strong>{d.label}</strong>
                <span>{rupiah(d.harga)}</span>
                <small>{d.catatan}</small>
              </button>
            ))}
          </div>
          <DaftarIsi isi={PAKET.pendampingan.isi} />
          <p className="kecil redup">{CATATAN_LANJUTAN}</p>
        </div>

        <button type="button" role="radio" aria-checked={jenis === "screening"} className={`kartu pad p-paket ${jenis === "screening" ? "nyala" : ""}`} onClick={() => setJenis("screening")}>
          <span className="baris antara atas">
            <span>
              <span className="p-paket-nama">{PAKET.screening.label}</span>
              <span className="p-harga" style={{ display: "block" }}>{rupiah(PAKET.screening.harga)}</span>
            </span>
            <span className="p-radio" aria-hidden="true" />
          </span>
          <span className="kecil redup">{PAKET.screening.ringkas}</span>
          <DaftarIsi isi={PAKET.screening.isi} />
        </button>
      </div>

      <div className="p-kaki">
        <div>
          <p className="kecil redup">Total</p>
          <p className="p-harga besar">{rupiah(hargaPaket(pilihan))}</p>
        </div>
        <button
          type="button"
          className="tb utama"
          onClick={() => {
            kirim({ jenis: "pilih-paket", jenis_paket: jenis, durasi });
            buka("bayar");
          }}
        >
          Lanjut bayar
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

const METODE = [
  { id: "qris", label: "QRIS", teks: "Pindai dari aplikasi bank", ikon: QrCode },
  { id: "va", label: "Transfer virtual account", teks: "Dicek otomatis", ikon: Bank },
  { id: "dompet", label: "Dompet digital", teks: "Lanjut di aplikasi dompet", ikon: Wallet },
  { id: "kartu", label: "Kartu debit atau kredit", teks: "Halaman aman penerbit kartu", ikon: CreditCard },
];

const cariMetode = (id) => METODE.find((m) => m.id === id) || METODE[0];

function HitungMundur() {
  const [sisa, setSisa] = useState(15 * 60);
  useEffect(() => {
    const t = window.setInterval(() => setSisa((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, []);
  return <strong>{String(Math.floor(sisa / 60)).padStart(2, "0")}:{String(sisa % 60).padStart(2, "0")}</strong>;
}

/**
 * Pembayaran simulasi: pilih metode, layar instruksi (kode atau nomor virtual account), cek status,
 * lalu struk. Tidak ada tagihan sungguhan; tombol cek status yang mengubah akses sesuai paket.
 */
export function Pembayaran() {
  const { k, kirim, buka, kembali, toast } = useTalenta();
  const pilihan = k.paketPilihan;
  const lunas = Boolean(k.paket) && Boolean(k.pembayaran) && JSON.stringify(k.paket) === JSON.stringify(pilihan);
  const [metode, setMetode] = useState("qris");
  const [fase, setFase] = useState("metode");
  const timerRef = useRef(null);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const p = putaranAktif(k);
  const lengkap = putaranLengkap(k, p);

  if (!pilihan) {
    return (
      <div className="a-layar">
        <KepalaAlur onKembali={kembali} />
        <div className="a-tengah">
          <h1 data-judul-layar tabIndex={-1}>Belum ada paket yang dipilih</h1>
        </div>
        <div className="a-bawah">
          <button type="button" className="tb utama penuh" onClick={() => buka("paket")}>Pilih paket</button>
        </div>
      </div>
    );
  }

  const total = hargaPaket(pilihan);

  if (lunas) {
    const m = cariMetode(k.pembayaran.metode);
    return (
      <div className="a-layar">
        <div className="a-tengah">
          <span className="q-lencana hijau b-berhasil" aria-hidden="true"><CheckCircle size={52} weight="fill" /></span>
          <h1 data-judul-layar tabIndex={-1}>Pembayaran berhasil</h1>
          <p>
            {pilihan.jenis === "pendampingan" ? "Hasil lengkap dan pendampingan terbuka." : "Hasil lengkap terbuka."}
          </p>
          <dl className="b-struk">
            <dt>No. pesanan</dt><dd>{k.pembayaran.nomor}</dd>
            <dt>Paket</dt><dd>{labelPaket(pilihan)}</dd>
            <dt>Metode</dt><dd>{m.label}</dd>
            <dt>Tanggal</dt><dd>{formatTanggal(k.pembayaran.hari)}</dd>
            <dt>Total</dt><dd className="p-harga">{rupiah(total)}</dd>
          </dl>
        </div>
        <div className="a-bawah">
          <button type="button" className="tb utama penuh" onClick={() => buka(lengkap ? "hasil" : "screening")}>
            {lengkap ? "Buka Hasil Lengkap" : "Mulai Screening"}
            <ArrowRight size={17} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  if (fase === "metode") {
    return (
      <div className="a-layar">
        <KepalaAlur onKembali={kembali} />
        <div className="a-isi">
          <h1 data-judul-layar tabIndex={-1}>Pembayaran</h1>
          <div className="b-ringkas">
            <div>
              <p className="kecil redup">{labelPaket(pilihan)}</p>
              <p className="p-harga besar">{rupiah(total)}</p>
            </div>
            <button type="button" className="tb teks kecil" onClick={() => buka("paket")}>Ubah</button>
          </div>
          <p className="label" id="lbl-metode" style={{ marginTop: 18 }}>Metode pembayaran</p>
          <div className="b-metode" role="radiogroup" aria-labelledby="lbl-metode">
            {METODE.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={metode === m.id} className={metode === m.id ? "nyala" : ""} onClick={() => setMetode(m.id)}>
                <span className="ubin" aria-hidden="true"><m.ikon size={20} weight="fill" /></span>
                <span className="isi-sisa">
                  <strong>{m.label}</strong>
                  <small>{m.teks}</small>
                </span>
                <span className="p-radio" aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="a-kecil baris rapat" style={{ justifyContent: "center", marginTop: 16 }}>
            <ShieldCheck size={15} weight="fill" aria-hidden="true" /> Mode demo: tidak ada tagihan.
          </p>
        </div>
        <div className="a-bawah">
          <button type="button" className="tb utama penuh" onClick={() => setFase("bayar")}>Bayar {rupiah(total)}</button>
        </div>
      </div>
    );
  }

  const m = cariMetode(metode);
  const cek = fase === "cek";
  return (
    <div className="a-layar">
      <KepalaAlur onKembali={cek ? null : () => setFase("metode")} />
      <div className="a-isi b-instruksi">
        <p className="kecil redup">{m.label}</p>
        <h1 data-judul-layar tabIndex={-1}>{rupiah(total)}</h1>
        <p className="b-waktu"><Timer size={16} weight="fill" aria-hidden="true" /> Selesaikan dalam <HitungMundur /></p>

        {metode === "qris" && (
          <div className="b-qr">
            <PolaQr />
            <p className="kecil redup">Pindai dari aplikasi bank atau dompet digital.</p>
          </div>
        )}
        {metode === "va" && (
          <div className="b-va">
            <p className="kecil redup">Nomor virtual account</p>
            <p className="b-va-nomor">8808 0812 3456 7890</p>
            <button type="button" className="tb kedua kecil" onClick={() => toast("Nomor virtual account disalin.")}>
              <Copy size={15} weight="bold" aria-hidden="true" /> Salin nomor
            </button>
            <p className="kecil redup">Penerima: Fammi Minat Bakat</p>
          </div>
        )}
        {(metode === "dompet" || metode === "kartu") && (
          <div className="b-va">
            <span className="ubin besar" aria-hidden="true"><m.ikon size={26} weight="fill" /></span>
            <p className="kecil redup">
              {metode === "dompet" ? "Selesaikan di aplikasi dompet Anda." : "Selesaikan di halaman penerbit kartu."}
            </p>
          </div>
        )}
      </div>
      <div className="a-bawah">
        <button
          type="button"
          className="tb utama penuh"
          disabled={cek}
          onClick={() => {
            setFase("cek");
            timerRef.current = window.setTimeout(() => kirim({ jenis: "bayar", metode }), 1500);
          }}
        >
          {cek ? <><CircleNotch size={18} weight="bold" className="a-putar" aria-hidden="true" /> Memeriksa pembayaran</> : "Cek status pembayaran"}
        </button>
      </div>
    </div>
  );
}
