import { useState } from "react";
import { Ikon } from "../komponen";
import { AdeganKantin } from "./AdeganGim";
import { Bayangan, Penjaga, Perisai, PerisaiSekolah } from "./GambarGim";
import RuangTempat, { KabutRuang } from "./RuangTempat";
import { TUR } from "./gimData";

/**
 * Walkthrough "Kenapa ikut gerakan Sekolah PROTEKSI" (masukan pemilik produk 2026-12-02): terbuka
 * sendiri SEKALI di awal gim, sesudahnya hanya lewat tombol info di kepala gim. Tiap langkah memberi
 * satu alasan ikut beserta manfaatnya di dunia nyata, lalu langkah terakhir menjelaskan cara main.
 * Isi per profil di TUR (gimData.js). Ilustrasi memakai adegan dan ruangan gim yang sama.
 */
export default function GimTur({ profil, kata, onSelesai }) {
  const langkah = TUR[profil] || TUR.remaja;
  const [i, setI] = useState(0);
  const l = langkah[i];
  const akhir = i === langkah.length - 1;
  return (
    <div className="gp-tur" role="dialog" aria-modal="true" aria-label="Kenapa ikut Sekolah PROTEKSI">
      <header className="gp-turkepala">
        <span className="gp-label">{`Kenapa ikut Sekolah PROTEKSI · ${i + 1} dari ${langkah.length}`}</span>
        {!akhir && (
          <button type="button" className="gp-turlewati" onClick={onSelesai}>
            Lewati
          </button>
        )}
      </header>
      <div className="gp-turgulir">
        <div className="gp-turgambar" key={l.id}>
          <Ilustrasi id={l.gambar} />
        </div>
        <div className="gp-turteks" key={`t${l.id}`}>
          <h2 className="gp-judulbesar kiri">{l.judul}</h2>
          <p className="gp-paragraf kiri">{l.isi}</p>
          {l.manfaat && (
            <div className="gp-manfaat">
              <span className="gp-manfaatikon" aria-hidden="true">
                <Ikon nama="bintang" size={18} />
              </span>
              <span className="gp-teks">
                <span className="gp-label">Manfaat di dunia nyata</span>
                <b>{l.manfaat}</b>
              </span>
            </div>
          )}
          {l.id === "cara" && (
            <ol className="gp-caramain">
              {kata.caraMain.map(([judul, isi], n) => (
                <li key={judul} style={{ "--i": n }}>
                  <span className="gp-nomor">{n + 1}</span>
                  <span className="gp-caragambar" aria-hidden="true">
                    {n === 0 && <Ikon nama="ceklis" size={24} />}
                    {n === 1 && <Perisai tingkat={1} ukuran={28} />}
                    {n === 2 && <PerisaiSekolah skin="nyala" ukuran={32} />}
                  </span>
                  <span className="gp-teks">
                    <b>{judul}</b>
                    <span>{isi}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <footer className="gp-kaki">
        <div className="gp-titikbaris" aria-hidden="true">
          {langkah.map((x, n) => (
            <i key={x.id} className={n === i ? "on" : ""} />
          ))}
        </div>
        <div className="gp-duatombol">
          {i > 0 && (
            <button type="button" className="gp-tombol lembut" onClick={() => setI(i - 1)}>
              Kembali
            </button>
          )}
          <button type="button" className="gp-tombol" onClick={() => (akhir ? onSelesai() : setI(i + 1))}>
            {akhir ? "Mulai" : "Lanjut"}
          </button>
        </div>
      </footer>
    </div>
  );
}

/** Ilustrasi tiap langkah walkthrough. */
function Ilustrasi({ id }) {
  if (id === "rawan") {
    return (
      <div className="gp-turpanggung">
        <svg viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <RuangTempat id="lorong" />
          <KabutRuang tebal={0.9} />
          <rect width="360" height="300" fill="url(#gpr-vinyet)" />
        </svg>
        {["Kantin", "Lorong", "Toilet", "Grup kelas"].map((t, n) => (
          <span key={t} className="gp-turtempat" style={{ "--i": n }}>
            <Bayangan id={["sepi", "diam", "gelap", "rahasia"][n]} ukuran={20} kecil />
            {t}
          </span>
        ))}
      </div>
    );
  }
  if (id === "penonton") {
    return (
      <div className="gp-turpanggung terang">
        <AdeganKantin pilihan={{}} kerumunan={{ penyorak: "sebelum", diam: "sebelum", putra: "sebelum" }} terakhir={null} />
      </div>
    );
  }
  if (id === "latihan") {
    return (
      <div className="gp-turpanggung emas">
        {[
          ["lincah", "Berani"],
          ["rangkul", "Peduli"],
          ["teduh", "Tenang"],
        ].map(([pj, label], n) => (
          <span key={pj} className="gp-turpenjaga" style={{ "--i": n }}>
            <Penjaga id={pj} tingkat={3} ukuran={72} ekspresi="senang" />
            <b>{label}</b>
          </span>
        ))}
      </div>
    );
  }
  if (id === "bersama") {
    return (
      <div className="gp-turpanggung ungu">
        <span className="gp-turskin">
          <PerisaiSekolah skin="nyala" ukuran={88} />
          <b>80% siswa</b>
        </span>
        <span className="gp-turplus" aria-hidden="true">
          <Ikon nama="tambah" size={20} />
        </span>
        <span className="gp-turskin">
          <PerisaiSekolah skin="keluarga" ukuran={104} />
          <b>80% orang tua</b>
        </span>
      </div>
    );
  }
  return (
    <div className="gp-turpanggung emas">
      <PerisaiSekolah skin="keluarga" ukuran={132} />
    </div>
  );
}
