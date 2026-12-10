import { useState } from "react";
import {
  ArrowRight, BatteryLow, CalendarBlank, Camera, Check, CheckCircle, CircleNotch, FolderOpen, Images, Lightbulb, Lock,
  MagnifyingGlass, NotePencil, Path, Plus, Question, ShareNetwork, Smiley, SmileyMeh, Sparkle, Target,
} from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { Bukti, C4, JudulKartu, Kosong, Lembar } from "../komponen";
import { Cincin } from "../grafik";
import { CATATAN_LANJUTAN } from "../data/paket.js";
import { CHECKPOINT, RASA, isiNama, langkahAktif, rencanaMisi } from "../data/misi.js";
import {
  aktivitasHarian, anakAktif, catatanContoh, catatanProyek, checkpointHariIni, formatTanggal, formatTanggalPendek, misiAktif,
  ortuAktif, pertanyaanCheckpoint, progresMisi, statusPerjalanan, tanggalHari, tindakanUtama,
} from "../keadaan.js";

const IKON_RASA = { senang: Smiley, penasaran: MagnifyingGlass, biasa: SmileyMeh, bingung: Question, lelah: BatteryLow };
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const SUMBER = { fammi: "Dari Fammi", ortu: "Dari Ortu", luar: "Kegiatan luar" };

export function KartuTindakan({ tindakan, onBuka }) {
  return (
    <section className="kartu kepala pad kolom p-tindakan">
      <p className="mata">Sekarang</p>
      <p className="p-judul-2">{tindakan.judul}</p>
      <p className="kecil">{tindakan.teks}</p>
      {tindakan.tombol && (
        <button type="button" className="tb utama" onClick={() => onBuka(tindakan.layar)}>
          {tindakan.tombol}
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

/** Tujuh hari terakhir: titik terisi berarti ada checkpoint hari itu. */
function PekanIni({ k }) {
  const data = aktivitasHarian(k, 7);
  return (
    <ol className="p-pekan" aria-label="Checkpoint tujuh hari terakhir">
      {data.map((d) => {
        const hariIni = d.hari === k.hariKe;
        return (
          <li key={d.hari} className={`${d.checkpoint ? "isi" : ""} ${hariIni ? "kini" : ""}`}>
            <span>{HARI[tanggalHari(d.hari).getDay()]}</span>
            <i aria-hidden="true">{d.checkpoint ? <Check size={13} weight="bold" /> : null}</i>
            <span className="sr">{d.checkpoint ? "checkpoint terisi" : "belum ada checkpoint"}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Enam tahap perjalanan dalam satu baris: ruas terisi untuk yang selesai, berdenyut untuk yang berjalan. */
export function LangkahRingkas({ status }) {
  const kini = status.findIndex((t) => t.status !== "selesai");
  const tahap = kini === -1 ? status.length : kini + 1;
  const label = kini === -1 ? "Perjalanan pertama tuntas" : status[kini].label;
  return (
    <div className="h-langkah">
      <ol aria-label="Tahap perjalanan">
        {status.map((t, i) => (
          // Ruasnya berurutan: terisi sampai tahap yang sedang berjalan, walau tahap sesudahnya sudah terbuka.
          <li key={t.id} className={kini === -1 || i < kini ? "selesai" : i === kini ? "aktif" : "nanti"}>
            <span className="sr">{t.label}: {t.status === "selesai" ? "selesai" : t.status === "aktif" ? "sedang berjalan" : "belum dimulai"}</span>
          </li>
        ))}
      </ol>
      <p><strong>Tahap {tahap} dari {status.length}</strong> · {label}</p>
    </div>
  );
}

export function BerandaAnak() {
  const { k, buka } = useTalenta();
  const anak = anakAktif(k);
  const misi = misiAktif(k);
  const progres = progresMisi(k);
  return (
    <div className="kolom longgar">
      <div>
        <h1 className="p-sapa" data-judul-layar tabIndex={-1}>Hai, {anak.nama}</h1>
        <p className="redup">{misi ? `Fokusmu: ${misi.fokus}` : "Kenali dirimu, pilih fokus, lalu coba."}</p>
      </div>
      <KartuTindakan tindakan={tindakanUtama(k, "anak")} onBuka={buka} />

      {misi && (
        <section className="kartu pad kolom">
          <div className="baris">
            <Cincin persen={progres.persen} ukuran={74} tebal={8} label="Progres misi" />
            <div className="isi-sisa kolom rapat">
              <p className="tebal">{misi.judul}</p>
              <p className="kecil redup">{progres.langkah} dari {progres.totalLangkah} langkah proyek · {progres.checkpoint} checkpoint</p>
            </div>
            <button type="button" className="tb-ikon" onClick={() => buka("misi")} aria-label="Buka Misi Saya">
              <ArrowRight size={20} weight="bold" />
            </button>
          </div>
          <PekanIni k={k} />
        </section>
      )}

      <section className="kartu pad kolom">
        <p className="p-seksi">Perjalananmu</p>
        <LangkahRingkas status={statusPerjalanan(k)} />
      </section>
    </div>
  );
}

/** Misi Saya: fokus, periode, progres, kegiatan berikutnya, rencana misi, dan misi tambahan. */
export function MisiSaya() {
  const { k, kirim, buka, toast } = useTalenta();
  const [tambah, setTambah] = useState(false);
  const [selesaiId, setSelesaiId] = useState(null);
  const misi = misiAktif(k);
  const anak = anakAktif(k);

  if (!misi) {
    return (
      <div className="kolom longgar">
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>Misi Saya</h1>
        <Kosong ikon={Target} judul="Belum ada misi" teks="Sepakati satu fokus dulu.">
          <button type="button" className="tb utama" onClick={() => buka("sepakat")}>Pilih fokus</button>
        </Kosong>
      </div>
    );
  }

  const durasi = k.paket?.durasi || 3;
  const progres = progresMisi(k);
  const catatan = catatanProyek(k);
  const aktif = langkahAktif(misi, catatan);
  const cpHariIni = checkpointHariIni(k);
  const rencana = rencanaMisi(misi.id, durasi);
  const akhir = k.fokus.hari + Math.round(durasi * 30.44);

  return (
    <div className="kolom longgar">
      <h1 className="p-judul" data-judul-layar tabIndex={-1}>Misi Saya</h1>

      <section className="kartu kepala pad baris">
        <div className="isi-sisa kolom rapat">
          <p className="mata">Fokus pilihan {anak.nama}</p>
          <p className="p-judul-2">{misi.fokus}</p>
          <p className="kecil">{misi.judul}</p>
          <p className="kecil baris rapat"><CalendarBlank size={15} weight="fill" aria-hidden="true" />{durasi === 12 ? "1 tahun" : `${durasi} bulan`} · {formatTanggalPendek(k.fokus.hari)} sampai {formatTanggal(akhir)}</p>
        </div>
        <Cincin persen={progres.persen} label="Progres misi" />
      </section>

      <section className="kolom">
        <p className="p-seksi">Kegiatan berikutnya</p>
        <button type="button" className="kartu pad baris" onClick={() => buka("checkpoint")}>
          <span className={`ubin ${cpHariIni ? "hijau" : "ungu"}`} aria-hidden="true">{cpHariIni ? <Check size={20} weight="bold" /> : <NotePencil size={20} weight="fill" />}</span>
          <span className="isi-sisa">
            <span className="tebal" style={{ display: "block" }}>Checkpoint hari ini</span>
            <span className="kecil redup">{cpHariIni ? "Tersimpan." : pertanyaanCheckpoint(k).teks}</span>
          </span>
          <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </button>
        <button type="button" className="kartu pad baris" onClick={() => buka("proyek")}>
          <span className={`ubin ${catatan.tersimpanHari !== null ? "hijau" : "ungu"}`} aria-hidden="true">{catatan.tersimpanHari !== null ? <Check size={20} weight="bold" /> : <Sparkle size={20} weight="fill" />}</span>
          <span className="isi-sisa">
            <span className="baris rapat bungkus">
              <span className="tebal">Proyek: {misi.proyek.judul}</span>
              <span className="pil">{SUMBER.fammi}</span>
            </span>
            <span className="kecil redup" style={{ display: "block" }}>
              {catatan.tersimpanHari !== null ? "Tersimpan di portofolio." : aktif ? `Langkah berikutnya: ${aktif.judul}` : "Tulis catatan proyekmu."}
            </span>
          </span>
          <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </button>
      </section>

      <section className="kolom">
        <div className="baris antara">
          <p className="p-seksi">Misi tambahan</p>
          <button type="button" className="tb teks kecil" onClick={() => setTambah(true)}><Plus size={15} weight="bold" aria-hidden="true" /> Kegiatan luar</button>
        </div>
        {k.misiTambahan.length === 0 && <p className="kecil redup">Misi dari ortu dan kegiatan luar muncul di sini.</p>}
        {k.misiTambahan.map((m) => (
          <div className="kartu pad kolom rapat" key={m.id}>
            <div className="baris antara atas">
              <p className="tebal">{m.judul}</p>
              <span className={`pil ${m.sumber === "ortu" ? "tunggu" : "info"}`}>{SUMBER[m.sumber]}</span>
            </div>
            {m.deskripsi && <p className="kecil">{m.deskripsi}</p>}
            {m.selesaiHari !== null ? (
              <p className="kecil baris rapat" style={{ color: "var(--tl-hijau)" }}><CheckCircle size={15} weight="fill" aria-hidden="true" /> Selesai {formatTanggalPendek(m.selesaiHari)}{m.catatan ? ` · ${m.catatan}` : ""}</p>
            ) : (
              <button type="button" className="tb kedua kecil" style={{ alignSelf: "flex-start" }} onClick={() => setSelesaiId(m.id)}>Tandai selesai</button>
            )}
          </div>
        ))}
      </section>

      <section className="kartu pad kolom">
        <JudulKartu ikon={Path} judul="Rencana misi" sub={`${durasi === 12 ? "1 tahun" : `${durasi} bulan`}`} />
        <ol className="p-rencana">
          {rencana.map((f) => (
            <li key={f.rentang} className={f.aktif ? "aktif" : ""}>
              <p className="kecil redup">{f.rentang}{f.aktif ? " · sedang berjalan" : ""}</p>
              <p className="tebal">{f.tahap}</p>
              <p className="kecil">{f.ulang ? "Screening ulang dan rekap portofolio" : `Proyek: ${f.proyek}`}</p>
              <span className="baris rapat bungkus">{f.c.map((c) => <C4 key={c} id={c} />)}</span>
            </li>
          ))}
        </ol>
        <p className="kecil redup">{CATATAN_LANJUTAN}</p>
      </section>

      {tambah && (
        <FormKegiatan
          judul="Tambah kegiatan luar"
          usul={[
            { judul: "Lomba poster sains sekolah", deskripsi: "Membuat poster tentang daur air untuk lomba kelas." },
            { judul: "Kelas menggambar akhir pekan", deskripsi: "Ikut kelas menggambar di sanggar dekat rumah." },
          ]}
          onTutup={() => setTambah(false)}
          onSimpan={(isi) => {
            kirim({ jenis: "tambah-misi", sumber: "luar", ...isi });
            toast("Kegiatan ditambahkan ke Misi Saya.");
            setTambah(false);
          }}
        />
      )}
      {selesaiId && (
        <Lembar judul="Tandai selesai" onTutup={() => setSelesaiId(null)}>
          <FormCatatan
            onSimpan={(teks) => {
              kirim({ jenis: "selesai-misi-tambahan", id: selesaiId, catatan: teks });
              toast("Misi tambahan ditandai selesai.");
              setSelesaiId(null);
            }}
          />
        </Lembar>
      )}
    </div>
  );
}

function FormCatatan({ onSimpan }) {
  const [teks, setTeks] = useState("");
  return (
    <div className="kolom">
      <div>
        <label className="label" htmlFor="catatan-selesai">Apa yang kamu dapat? (opsional)</label>
        <textarea id="catatan-selesai" className="isian" value={teks} onChange={(e) => setTeks(e.target.value)} />
      </div>
      <button type="button" className="tb utama penuh" onClick={() => onSimpan(teks)}>Simpan</button>
    </div>
  );
}

/** Form judul dan deskripsi, dipakai anak (kegiatan luar) dan ortu (misi tambahan). */
export function FormKegiatan({ judul, usul = [], onTutup, onSimpan }) {
  const [isi, setIsi] = useState({ judul: "", deskripsi: "" });
  return (
    <Lembar judul={judul} onTutup={onTutup}>
      <div className="kolom">
        {usul.length > 0 && (
          <div>
            <p className="label">Saran</p>
            <div className="kolom rapat">
              {usul.map((u) => (
                <button key={u.judul} type="button" className="kd-opsi" onClick={() => setIsi(u)}>
                  <span>{u.judul}<small>{u.deskripsi}</small></span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <label className="label" htmlFor="kegiatan-judul">Nama kegiatan</label>
          <input id="kegiatan-judul" className="isian" value={isi.judul} onChange={(e) => setIsi({ ...isi, judul: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="kegiatan-deskripsi">Penjelasan singkat</label>
          <textarea id="kegiatan-deskripsi" className="isian" value={isi.deskripsi} onChange={(e) => setIsi({ ...isi, deskripsi: e.target.value })} />
        </div>
        <button type="button" className="tb utama penuh" disabled={!isi.judul.trim()} onClick={() => onSimpan(isi)}>Simpan</button>
      </div>
    </Lembar>
  );
}

/** Detail Misi · Checkpoint Harian: pertanyaan singkat, catatan perasaan, dan rencana kecil. */
export function CheckpointHarian() {
  const { k, kirim, buka, toast } = useTalenta();
  const [teks, setTeks] = useState("");
  const [rasa, setRasa] = useState(null);
  const [rencana, setRencana] = useState("");
  const misi = misiAktif(k);

  if (!misi) {
    return (
      <div className="kolom longgar">
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>Checkpoint Harian</h1>
        <Kosong ikon={NotePencil} judul="Belum ada misi" teks="Sepakati satu fokus dulu.">
          <button type="button" className="tb utama" onClick={() => buka("sepakat")}>Pilih fokus</button>
        </Kosong>
      </div>
    );
  }

  const hariIni = checkpointHariIni(k);
  const tanya = pertanyaanCheckpoint(k);
  const riwayat = [...k.checkpoint].reverse();

  return (
    <div className="kolom longgar">
      <div>
        <p className="mata">{formatTanggal(k.hariKe)} · {misi.judul}</p>
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>Checkpoint Harian</h1>
      </div>

      {hariIni ? (
        <section className="kartu kepala pad kolom">
          <span className="ubin putih besar" aria-hidden="true"><CheckCircle size={26} weight="fill" color="var(--tl-hijau)" /></span>
          <p className="p-judul-2">Tersimpan</p>
          <p className="kecil">Berikutnya besok.</p>
          <div className="baris bungkus">
            <button type="button" className="tb utama" onClick={() => buka("proyek")}>Lanjutkan proyek</button>
            <button type="button" className="tb putih" onClick={() => buka("portofolio")}>Lihat portofolio</button>
          </div>
        </section>
      ) : (
        <section className="kartu pad kolom">
          <div className="baris rapat bungkus">
            <span className="pil">{tanya.jenis}</span>
            <C4 id={tanya.c} />
          </div>
          <label className="p-judul-2" htmlFor="cp-teks">{tanya.teks}</label>
          <textarea id="cp-teks" className="isian" value={teks} placeholder="Satu atau dua kalimat." onChange={(e) => setTeks(e.target.value)} />
          {!teks && <Saran teks={tanya.contoh} onPakai={() => { setTeks(tanya.contoh); setRasa((r) => r || tanya.rasa); }} />}
          <div>
            <p className="label" id="cp-rasa">Perasaanmu hari ini</p>
            <div className="p-rasa" role="radiogroup" aria-labelledby="cp-rasa">
              {RASA.map((r) => {
                const Ikon = IKON_RASA[r.id];
                return (
                  <button key={r.id} type="button" role="radio" aria-checked={rasa === r.id} className={rasa === r.id ? "nyala" : ""} onClick={() => setRasa(r.id)}>
                    <Ikon size={24} weight={rasa === r.id ? "fill" : "regular"} aria-hidden="true" />
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="cp-rencana">Rencana berikutnya (opsional)</label>
            <input id="cp-rencana" className="isian" value={rencana} placeholder="Satu hal yang mau kamu lakukan" onChange={(e) => setRencana(e.target.value)} />
          </div>
          <div className="baris">
            <button
              type="button"
              className="tb utama isi-sisa"
              disabled={!teks.trim()}
              onClick={() => {
                kirim({ jenis: "simpan-checkpoint", teks, rasa, rencana });
                toast("Checkpoint tersimpan.");
                setTeks("");
                setRasa(null);
                setRencana("");
              }}
            >
              Simpan checkpoint
            </button>
          </div>
        </section>
      )}

      <section className="kolom">
        <div className="baris antara">
          <p className="p-seksi">Catatanmu</p>
          <span className="pil netral"><Lock size={13} weight="fill" aria-hidden="true" /> Pribadi</span>
        </div>
        {riwayat.length === 0 && <p className="kecil redup">Belum ada catatan.</p>}
        {riwayat.map((c) => <EntriCheckpoint key={c.id} entri={c} />)}
      </section>
    </div>
  );
}

/** Saran jawaban yang bisa dipakai dengan satu ketukan, lalu disunting. */
function Saran({ teks, onPakai }) {
  return (
    <button type="button" className="p-saran" onClick={onPakai}>
      <Lightbulb size={16} weight="fill" aria-hidden="true" />
      <span><small>Butuh ide?</small>{teks}</span>
    </button>
  );
}

/** Tambah foto: pilih kamera atau galeri, lalu foto diunggah. Di prototipe fotonya ilustrasi. */
function TombolFoto({ onTerunggah }) {
  const [buka, setBuka] = useState(false);
  const [unggah, setUnggah] = useState(false);
  const pilih = () => {
    setBuka(false);
    setUnggah(true);
    window.setTimeout(onTerunggah, 900);
  };
  if (unggah) {
    return <p className="kecil redup baris rapat" role="status"><CircleNotch size={16} weight="bold" className="a-putar" aria-hidden="true" /> Mengunggah foto</p>;
  }
  return (
    <>
      <button type="button" className="tb garis kecil" style={{ alignSelf: "flex-start" }} onClick={() => setBuka(true)}>
        <Camera size={16} weight="fill" aria-hidden="true" /> Tambah foto
      </button>
      {buka && (
        <Lembar judul="Tambah foto" onTutup={() => setBuka(false)}>
          <div className="kolom rapat">
            <button type="button" className="p-baris-pesan" onClick={pilih}>
              <span className="ubin" aria-hidden="true"><Camera size={19} weight="fill" /></span>
              <span className="isi-sisa"><strong>Ambil foto</strong><small>Buka kamera</small></span>
            </button>
            <button type="button" className="p-baris-pesan" onClick={pilih}>
              <span className="ubin" aria-hidden="true"><Images size={19} weight="fill" /></span>
              <span className="isi-sisa"><strong>Pilih dari galeri</strong><small>Foto yang sudah ada</small></span>
            </button>
          </div>
        </Lembar>
      )}
    </>
  );
}

export function EntriCheckpoint({ entri }) {
  const tanya = CHECKPOINT.find((x) => x.id === entri.tanyaId);
  const Ikon = IKON_RASA[entri.rasa];
  const rasa = RASA.find((r) => r.id === entri.rasa);
  return (
    <div className="kartu pad kolom rapat">
      <div className="baris antara">
        <span className="kecil redup">{formatTanggal(entri.hari)}</span>
        {rasa && <span className="pil netral"><Ikon size={14} weight="fill" aria-hidden="true" /> {rasa.label}</span>}
      </div>
      <p className="kecil redup">{tanya?.teks}</p>
      <p>{entri.teks}</p>
      {entri.rencana && <p className="kecil baris rapat"><ArrowRight size={14} weight="bold" aria-hidden="true" /> Rencana: {entri.rencana}</p>}
    </div>
  );
}

/**
 * Detail Misi · Proyek. Anak mengerjakan langkahnya, menambah bukti, lalu menulis catatan proyek.
 * Ortu membuka layar yang sama dalam mode baca, hanya bila karyanya dibagikan.
 */
export function DetailProyek() {
  const { k, kirim, peran, buka, toast } = useTalenta();
  const [catatanIsi, setCatatanIsi] = useState({ kaitan: "", positif: "", tantangan: "", inginUlang: "" });
  const misi = misiAktif(k);
  const anak = anakAktif(k);
  const ortu = ortuAktif(k);
  const baca = peran === "ortu";

  if (!misi) {
    return (
      <div className="kolom longgar">
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>Detail Proyek</h1>
        <Kosong ikon={Sparkle} judul="Belum ada proyek" teks="Sepakati satu fokus dulu." />
      </div>
    );
  }

  const proyek = misi.proyek;
  const catatan = catatanProyek(k);
  const aktif = langkahAktif(misi, catatan);
  const tersimpan = catatan.tersimpanHari !== null;

  if (baca && !catatan.dibagikan) {
    return (
      <div className="kolom longgar">
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>{proyek.judul}</h1>
        <Kosong ikon={Lock} judul="Karya belum dibagikan" teks={`Dibagikan atas pilihan ${anak.nama}.`} />
      </div>
    );
  }

  return (
    <div className="kolom longgar">
      <div>
        <div className="baris rapat bungkus">
          <span className="pil">{SUMBER.fammi}</span>
          <span className="pil netral">{proyek.lama}</span>
          {tersimpan && <span className="pil ok">Selesai {formatTanggalPendek(catatan.tersimpanHari)}</span>}
          {!tersimpan && <span className="pil tunggu">Sedang berjalan</span>}
        </div>
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>{proyek.judul}</h1>
        <p className="redup">{proyek.ringkas}</p>
      </div>

      <ol className="p-langkah">
        {proyek.langkah.map((l, i) => {
          const beres = catatan.selesai[l.id];
          const sedang = !baca && aktif?.id === l.id;
          const isi = catatan.isi[l.id] || "";
          return (
            <li key={l.id} className={`kartu pad kolom ${beres ? "beres" : sedang ? "sedang" : "nanti"}`}>
              <div className="baris atas">
                <span className="p-langkah-nomor" aria-hidden="true">{beres ? <Check size={15} weight="bold" /> : i + 1}</span>
                <div className="isi-sisa">
                  <p className="tebal">{l.judul}</p>
                  {beres && <p className="kecil redup">Selesai {formatTanggalPendek(beres.hari)}</p>}
                </div>
                <C4 id={l.c} />
              </div>

              {sedang && (
                <>
                  <p className="kecil">{l.panduan}</p>
                  <div>
                    <label className="label" htmlFor={`langkah-${l.id}`}>{l.isian.label}</label>
                    <textarea id={`langkah-${l.id}`} className="isian" value={isi} onChange={(e) => kirim({ jenis: "isi-langkah", langkahId: l.id, teks: e.target.value })} />
                  </div>
                  {!isi && <Saran teks={isiNama(l.isian.contoh, anak.nama)} onPakai={() => kirim({ jenis: "isi-langkah", langkahId: l.id, teks: isiNama(l.isian.contoh, anak.nama) })} />}
                  {l.bukti && (catatan.bukti[l.bukti] ? (
                    <Bukti misi={misi} versi={l.bukti} teks={isi || isiNama(l.isian.contoh, anak.nama)} />
                  ) : (
                    <TombolFoto onTerunggah={() => kirim({ jenis: "bukti", bukti: l.bukti })} />
                  ))}
                  <button
                    type="button"
                    className="tb utama penuh"
                    disabled={!isi.trim()}
                    onClick={() => {
                      kirim({ jenis: "selesai-langkah", langkahId: l.id });
                      toast(`Langkah ${i + 1} selesai.`);
                    }}
                  >
                    Tandai selesai
                  </button>
                </>
              )}

              {beres && (
                <>
                  <p className="kecil"><span className="redup">{l.isian.label}: </span>{isi}</p>
                  {l.bukti && catatan.bukti[l.bukti] && <Bukti misi={misi} versi={l.bukti} teks={isi} />}
                </>
              )}
            </li>
          );
        })}
      </ol>

      {!baca && !aktif && !tersimpan && (
        <section className="kartu pad kolom">
          <JudulKartu ikon={NotePencil} jenis="ungu" judul="Catatan proyek" />
          {[
            ["kaitan", "Kaitan dengan fokusmu"],
            ["positif", "Hasil positif"],
            ["tantangan", "Tantangan"],
            ["inginUlang", "Ingin dicoba lagi"],
          ].map(([kunci, label]) => (
            <div key={kunci}>
              <label className="label" htmlFor={`catatan-${kunci}`}>{label}</label>
              <textarea id={`catatan-${kunci}`} className="isian" value={catatanIsi[kunci]} onChange={(e) => setCatatanIsi({ ...catatanIsi, [kunci]: e.target.value })} />
            </div>
          ))}
          <div className="baris">
            <button type="button" className="tb kedua" onClick={() => setCatatanIsi(catatanContoh(k))}>
              <Sparkle size={16} weight="fill" aria-hidden="true" /> Bantu tulis
            </button>
            <button
              type="button"
              className="tb utama isi-sisa"
              disabled={!catatanIsi.kaitan.trim() || !catatanIsi.positif.trim()}
              onClick={() => {
                kirim({ jenis: "simpan-proyek", catatan: catatanIsi });
                toast("Proyek tersimpan di Refleksi & Portofolio.");
              }}
            >
              Simpan proyek
            </button>
          </div>
        </section>
      )}

      {tersimpan && catatan.catatan && (
        <section className="kartu pad kolom">
          <JudulKartu ikon={NotePencil} judul="Catatan proyek" sub={`Ditulis ${anak.nama}`} />
          <dl className="p-dl">
            <dt>Kaitan dengan fokus</dt><dd>{catatan.catatan.kaitan}</dd>
            <dt>Hasil positif</dt><dd>{catatan.catatan.positif}</dd>
            {catatan.catatan.tantangan && <><dt>Tantangan</dt><dd>{catatan.catatan.tantangan}</dd></>}
            {catatan.catatan.inginUlang && <><dt>Ingin dicoba lagi</dt><dd>{catatan.catatan.inginUlang}</dd></>}
          </dl>
        </section>
      )}

      {!baca && tersimpan && (
        <section className="kartu kepala pad kolom">
          <div className="baris">
            <span className="ubin putih" aria-hidden="true"><ShareNetwork size={20} weight="fill" /></span>
            <div className="isi-sisa">
              <p className="tebal">{catatan.dibagikan ? `Dibagikan ke ${ortu.nama}` : `Bagikan ke ${ortu.nama}?`}</p>
              <p className="kecil">Refleksimu tetap pribadi.</p>
            </div>
          </div>
          <div className="baris bungkus">
            <button
              type="button"
              className={`tb ${catatan.dibagikan ? "putih" : "utama"}`}
              onClick={() => {
                kirim({ jenis: "bagikan", nilai: !catatan.dibagikan });
                toast(catatan.dibagikan ? "Karya tidak lagi dibagikan." : `Karya dibagikan ke ${ortu.nama}.`);
              }}
            >
              {catatan.dibagikan ? "Batalkan berbagi" : "Bagikan karya"}
            </button>
            <button type="button" className="tb putih" onClick={() => buka("portofolio")}><FolderOpen size={17} weight="fill" aria-hidden="true" /> Buka portofolio</button>
          </div>
        </section>
      )}
    </div>
  );
}
