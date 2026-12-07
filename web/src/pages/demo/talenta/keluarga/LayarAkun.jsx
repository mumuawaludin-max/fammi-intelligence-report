import { useState } from "react";
import {
  ArrowsLeftRight, BellRinging, CaretRight, Headset, LockKey, Receipt, SealCheck, SignOut, Student, WhatsappLogo,
} from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { Lembar } from "../komponen";
import { labelPaket, hargaPaket, rupiah } from "../data/paket.js";
import { akses, anakAktif, formatTanggal, ortuAktif } from "../keadaan.js";

const TANYA = [
  { t: "Kapan screening diulang?", j: "Tiap enam bulan. Hasil lama tetap tersimpan." },
  { t: "Siapa yang bisa membaca refleksi anak?", j: "Hanya anak. Ortu melihat ringkasan dan karya yang dibagikan." },
  { t: "Bisakah paket ditingkatkan?", j: "Bisa, lewat menu Paket." },
];

function Baris({ ikon: Ikon, judul, teks, onKlik, akhir }) {
  const isi = (
    <>
      <span className="ubin" aria-hidden="true"><Ikon size={19} weight="fill" /></span>
      <span className="isi-sisa">
        <strong>{judul}</strong>
        {teks && <small>{teks}</small>}
      </span>
      {akhir || (onKlik && <CaretRight size={16} weight="bold" aria-hidden="true" />)}
    </>
  );
  return onKlik ? <button type="button" className="k-baris" onClick={onKlik}>{isi}</button> : <div className="k-baris">{isi}</div>;
}

/** Akun: profil yang sedang dipakai, paket dan struk, pengingat, bantuan, dan keluar. */
export default function Akun() {
  const { k, kirim, peran, buka, gantiPeran, toast } = useTalenta();
  const [lembar, setLembar] = useState(null);
  const [ingat, setIngat] = useState(true);
  const anak = anakAktif(k);
  const ortu = ortuAktif(k);
  const sebagaiOrtu = peran === "ortu";
  const orang = sebagaiOrtu ? ortu : anak;
  const lain = sebagaiOrtu ? anak : ortu;

  return (
    <div className="kolom longgar">
      <h1 className="sr" data-judul-layar tabIndex={-1}>Akun</h1>
      <section className="k-profil">
        <span className={`p-avatar raksasa ${peran}`} aria-hidden="true">{orang.inisial}</span>
        <div>
          <p className="p-judul-2">{orang.nama}</p>
          <p className="kecil redup">
            {sebagaiOrtu ? (ortu.wa ? `+62 ${ortu.wa.replace(/^0/, "").replace(/^(\d{3})(\d{4})(\d+)$/, "$1 $2 $3")}` : "Orang tua") : `${anak.usia} tahun · ${anak.labelJenjang}${anak.kelas ? ` · ${anak.kelas}` : ""}`}
          </p>
        </div>
      </section>

      <section className="kartu k-daftar" aria-label="Profil">
        <Baris
          ikon={ArrowsLeftRight}
          judul={`Beralih ke profil ${lain.nama}`}
          teks={sebagaiOrtu ? "Misi, checkpoint, portofolio" : "Tampilan orang tua"}
          onKlik={() => {
            gantiPeran(sebagaiOrtu ? "anak" : "ortu");
            toast(`Beralih ke profil ${lain.nama}.`);
          }}
        />
        {sebagaiOrtu && <Baris ikon={Student} judul={anak.nama} teks={`${anak.usia} tahun · ${anak.labelJenjang}${anak.kelas ? ` · ${anak.kelas}` : ""}`} />}
      </section>

      {sebagaiOrtu && (
        <section className="kartu k-daftar" aria-label="Paket">
          <Baris ikon={SealCheck} judul={labelPaket(k.paket)} teks={akses(k) === "screening" ? "Tingkatkan ke pendampingan" : k.paket ? "Paket aktif" : "Pilih paket untuk memulai"} onKlik={() => buka("paket")} />
          {k.pembayaran && <Baris ikon={Receipt} judul="Riwayat pembayaran" teks={`${k.pembayaran.nomor} · ${formatTanggal(k.pembayaran.hari)}`} onKlik={() => setLembar("struk")} />}
        </section>
      )}

      <section className="kartu k-daftar" aria-label="Pengaturan">
        <Baris
          ikon={BellRinging}
          judul={sebagaiOrtu ? "Pengingat panduan harian" : "Pengingat checkpoint"}
          teks={ingat ? "Aktif, pukul 19.00" : "Nonaktif"}
          akhir={
            <button type="button" role="switch" aria-checked={ingat} aria-label="Pengingat harian" className={`k-sakelar ${ingat ? "nyala" : ""}`} onClick={() => setIngat((v) => !v)}>
              <i />
            </button>
          }
        />
        <Baris ikon={LockKey} judul="Privasi" teks={sebagaiOrtu ? "Refleksi anak tetap pribadi" : "Refleksimu tetap pribadi"} />
        <Baris ikon={Headset} judul="Bantuan" teks="Pertanyaan umum" onKlik={() => setLembar("bantuan")} />
      </section>

      {sebagaiOrtu && (
        <button
          type="button"
          className="tb garis penuh"
          onClick={() => {
            kirim({ jenis: "keluar" });
            toast("Anda keluar dari akun.");
          }}
        >
          <SignOut size={17} weight="bold" aria-hidden="true" /> Keluar
        </button>
      )}
      <p className="a-kecil">Fammi Minat Bakat · versi 1.0</p>

      {lembar === "struk" && k.pembayaran && (
        <Lembar judul="Riwayat pembayaran" onTutup={() => setLembar(null)}>
          <dl className="b-struk">
            <dt>No. pesanan</dt><dd>{k.pembayaran.nomor}</dd>
            <dt>Paket</dt><dd>{labelPaket(k.paket)}</dd>
            <dt>Tanggal</dt><dd>{formatTanggal(k.pembayaran.hari)}</dd>
            <dt>Total</dt><dd className="p-harga">{rupiah(hargaPaket(k.paket))}</dd>
            <dt>Status</dt><dd><span className="pil ok">Berhasil</span></dd>
          </dl>
        </Lembar>
      )}
      {lembar === "bantuan" && (
        <Lembar judul="Bantuan" onTutup={() => setLembar(null)}>
          <dl className="k-tanya">
            {TANYA.map((x) => (
              <div key={x.t}>
                <dt>{x.t}</dt>
                <dd>{x.j}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="tb kedua penuh" style={{ marginTop: 16 }} onClick={() => toast("Tim Fammi akan membalas lewat WhatsApp.")}>
            <WhatsappLogo size={18} weight="fill" aria-hidden="true" /> Hubungi tim Fammi
          </button>
        </Lembar>
      )}
    </div>
  );
}
