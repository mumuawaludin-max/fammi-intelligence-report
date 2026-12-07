import {
  ArrowRight, ArrowsClockwise, CheckCircle, FolderOpen, HandHeart, Lock, NotePencil, ShareNetwork, Sparkle, Trophy,
} from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { Bukti, JudulKartu, Kosong } from "../komponen";
import { DuaPeriode } from "../grafik";
import { ARAH } from "../data/instrumen.js";
import {
  anakAktif, catatanProyek, formatTanggal, formatTanggalPendek, hasilUntuk, misiAktif, ortuAktif, progresMisi,
  putaranSelesai,
} from "../keadaan.js";
import { EntriCheckpoint } from "./LayarAnak";

/**
 * Refleksi & Portofolio. Isinya hanya dari aktivitas yang benar-benar tercatat. Anak melihat
 * refleksi dan semua karyanya; ortu melihat ringkasan, karya yang dibagikan, dan dukungannya
 * sendiri. Saat screening ulang sudah ada, hasil dua periode dihubungkan dengan rekam jejak misi.
 */
export default function Portofolio() {
  const { k, kirim, peran, buka, toast } = useTalenta();
  const misi = misiAktif(k);
  const anak = anakAktif(k);
  const ortu = ortuAktif(k);
  const sebagaiAnak = peran === "anak";

  const judul = (
    <div>
      <p className="mata">{sebagaiAnak ? "Yang sudah kamu jalani" : `Perjalanan ${anak.nama}`}</p>
      <h1 className="p-judul" data-judul-layar tabIndex={-1}>Refleksi & Portofolio</h1>
    </div>
  );

  const catatan = catatanProyek(k);
  const adaKegiatan = k.checkpoint.length > 0 || Object.keys(catatan.selesai).length > 0 || k.dukungan.length > 0;

  if (!misi || !adaKegiatan) {
    return (
      <div className="kolom longgar">
        {judul}
        <Kosong
          ikon={FolderOpen}
          judul="Portofolio masih kosong"
          teks={misi ? "Terisi dari checkpoint dan proyek." : "Terisi sesudah misi berjalan."}
        >
          {misi && sebagaiAnak && <button type="button" className="tb utama" onClick={() => buka("checkpoint")}>Isi checkpoint pertama</button>}
        </Kosong>
      </div>
    );
  }

  const progres = progresMisi(k);
  const tersimpan = catatan.tersimpanHari !== null;
  const terlihat = sebagaiAnak || catatan.dibagikan;
  const selesai = putaranSelesai(k);
  const duaPutaran = selesai.length > 1 ? selesai.slice(-2) : null;
  const tambahanSelesai = k.misiTambahan.filter((m) => m.selesaiHari !== null);

  return (
    <div className="kolom longgar">
      {judul}

      <section className="kartu kepala pad kolom">
        <div className="baris">
          <span className="ubin putih" aria-hidden="true"><Trophy size={20} weight="fill" /></span>
          <div className="isi-sisa">
            <p className="kecil">Rekap misi · sejak {formatTanggalPendek(k.fokus.hari)}</p>
            <p className="p-judul-2">{misi.judul}</p>
          </div>
        </div>
        <div className="p-rekap">
          <div><strong>{progres.checkpoint}</strong><span>Checkpoint</span></div>
          <div><strong>{progres.langkah}/{progres.totalLangkah}</strong><span>Langkah proyek</span></div>
          <div><strong>{tersimpan ? 1 : 0}</strong><span>Proyek selesai</span></div>
          <div><strong>{k.dukungan.length}</strong><span>Dukungan ortu</span></div>
        </div>
      </section>

      {duaPutaran && (
        <section className="kartu pad kolom">
          <JudulKartu ikon={ArrowsClockwise} jenis="hijau" judul="Dua periode, satu rekam jejak" sub={`${formatTanggal(duaPutaran[0].selesaiHari)} ke ${formatTanggal(duaPutaran[1].selesaiHari)}`} />
          <DuaPeriode
            baris={ARAH.map((a) => {
              const lalu = hasilUntuk(k, duaPutaran[0].ke);
              const kini = hasilUntuk(k, duaPutaran[1].ke);
              const sumber = kini.anak ? "anak" : "ortu";
              return { id: a.id, label: a.label, lalu: lalu[sumber][a.id], kini: kini[sumber][a.id] };
            })}
          />
          <p className="kecil redup">
            Di antara dua screening: {progres.checkpoint} checkpoint, {tersimpan ? "1 proyek selesai" : "proyek masih berjalan"}, dan {k.dukungan.length} dukungan ortu tercatat.
          </p>
          <button type="button" className="tb kedua kecil" onClick={() => buka("hasil")}>Bandingkan hasil lengkapnya</button>
        </section>
      )}

      <section className="kolom">
        <p className="p-seksi">Proyek</p>
        <div className="kartu pad kolom">
          <div className="baris antara atas">
            <div>
              <p className="tebal">{misi.proyek.judul}</p>
              <p className="kecil redup">{tersimpan ? `Selesai ${formatTanggal(catatan.tersimpanHari)}` : `Sedang berjalan · ${progres.langkah} dari ${progres.totalLangkah} langkah`}</p>
            </div>
            <span className={`pil ${catatan.dibagikan ? "ok" : "netral"}`}>
              {catatan.dibagikan ? <><ShareNetwork size={13} weight="fill" aria-hidden="true" /> Dibagikan</> : <><Lock size={13} weight="fill" aria-hidden="true" /> Belum dibagikan</>}
            </span>
          </div>

          {!terlihat ? (
            <p className="kecil redup">{anak.nama} belum membagikan karya ini.</p>
          ) : (
            <>
              {catatan.bukti.draf && (
                <div className="kolom rapat">
                  <p className="label" style={{ margin: 0 }}>Draf · {formatTanggalPendek(catatan.selesai.draf?.hari ?? k.fokus.hari)}</p>
                  <Bukti misi={misi} versi="draf" teks={catatan.isi.draf} />
                </div>
              )}
              {catatan.bukti.revisi && (
                <div className="kolom rapat">
                  <p className="label" style={{ margin: 0 }}>Revisi · {formatTanggalPendek(catatan.selesai.revisi?.hari ?? k.hariKe)}</p>
                  <Bukti misi={misi} versi="revisi" teks={catatan.isi.revisi} />
                </div>
              )}
              {!catatan.bukti.draf && <p className="kecil redup">Belum ada dokumentasi.</p>}
              {catatan.catatan?.inginUlang && (
                <p className="p-sumber"><span className="pil"><Sparkle size={13} weight="fill" aria-hidden="true" /> Ingin dicoba lagi</span>{catatan.catatan.inginUlang}</p>
              )}
              <div className="baris bungkus">
                <button type="button" className="tb kedua kecil" onClick={() => buka("proyek", { dari: "portofolio" })}>
                  Buka proyek <ArrowRight size={15} weight="bold" aria-hidden="true" />
                </button>
                {sebagaiAnak && tersimpan && (
                  <button
                    type="button"
                    className={`tb kecil ${catatan.dibagikan ? "garis" : "utama"}`}
                    onClick={() => {
                      kirim({ jenis: "bagikan", nilai: !catatan.dibagikan });
                      toast(catatan.dibagikan ? "Karya tidak lagi dibagikan." : `Karya dibagikan ke ${ortu.nama}.`);
                    }}
                  >
                    <ShareNetwork size={15} weight="fill" aria-hidden="true" />
                    {catatan.dibagikan ? "Batalkan berbagi" : `Bagikan ke ${ortu.nama}`}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {tambahanSelesai.map((m) => (
          <div className="kartu pad kolom rapat" key={m.id}>
            <div className="baris antara atas">
              <p className="tebal">{m.judul}</p>
              <span className={`pil ${m.sumber === "ortu" ? "tunggu" : "info"}`}>{m.sumber === "ortu" ? "Dari Ortu" : "Kegiatan luar"}</span>
            </div>
            <p className="kecil redup">Selesai {formatTanggal(m.selesaiHari)}</p>
            {m.catatan && sebagaiAnak && <p className="kecil">{m.catatan}</p>}
          </div>
        ))}
      </section>

      <section className="kolom">
        <div className="baris antara">
          <p className="p-seksi">Refleksi</p>
          <span className="pil netral"><Lock size={13} weight="fill" aria-hidden="true" /> Pribadi</span>
        </div>
        {sebagaiAnak ? (
          k.checkpoint.length ? [...k.checkpoint].reverse().map((c) => <EntriCheckpoint key={c.id} entri={c} />) : <p className="kecil redup">Belum ada refleksi.</p>
        ) : (
          <div className="kartu pad baris atas">
            <span className="ubin" aria-hidden="true"><NotePencil size={20} weight="fill" /></span>
            <p className="kecil isi-sisa">
              {k.checkpoint.length} refleksi pribadi tersimpan di akun {anak.nama}.
            </p>
          </div>
        )}
      </section>

      <section className="kolom">
        <p className="p-seksi">{sebagaiAnak ? `Dukungan dari ${ortu.nama}` : "Dukungan yang Anda catat"}</p>
        {k.dukungan.length === 0 && <p className="kecil redup">Belum ada dukungan yang dicatat.</p>}
        {k.dukungan.map((d) => (
          <div className="kartu pad baris atas" key={d.id}>
            <span className="ubin hijau" aria-hidden="true"><HandHeart size={20} weight="fill" /></span>
            <div className="isi-sisa">
              <p className="tebal">{d.judul}</p>
              <p className="kecil redup">{formatTanggal(d.hari)}</p>
              {d.catatan && !sebagaiAnak && <p className="kecil">{d.catatan}</p>}
            </div>
            <CheckCircle size={18} weight="fill" color="var(--tl-hijau)" aria-label="Sudah dilakukan" />
          </div>
        ))}
      </section>
    </div>
  );
}
