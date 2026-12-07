import { useState } from "react";
import { ArrowCounterClockwise, CalendarBlank, FastForward, SlidersHorizontal, X } from "@phosphor-icons/react";
import { useTalenta } from "./konteks";
import { PERAN } from "./layarTalenta.js";
import { SKENARIO, SKENARIO_IDS } from "./data/hasilContoh.js";
import { TAHAP_CONTOH, formatTanggal, hariMenujuUlang } from "./keadaan.js";

/**
 * Isi Kontrol Demo: ganti peran, pakai data contoh, majukan tanggal sampai screening ulang, dan atur
 * ulang. Dibuka dari pegangan di tepi kanan (KontrolTepi), di luar layar aplikasi.
 */
export function IsiKontrol({ onSelesai }) {
  const { k, kirim, peran, gantiPeran, muatContoh, toast } = useTalenta();
  const sisaUlang = hariMenujuUlang(k);

  const maju = (hari) => {
    kirim({ jenis: "maju-hari", hari });
    toast(`Tanggal demo maju ${hari === 1 ? "satu hari" : `${hari} hari`}.`);
  };

  return (
    <div className="kd">
      <div className="kd-tanggal">
        <CalendarBlank size={18} weight="fill" color="var(--tl-ungu)" aria-hidden="true" />
        <span>
          Tanggal demo <strong>{formatTanggal(k.hariKe)}</strong>
        </span>
      </div>

      <div className="kd-bagian">
        <p className="kd-judul" id="kd-peran">Lihat sebagai</p>
        <div className="kd-peran" role="group" aria-labelledby="kd-peran">
          {PERAN.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip ${peran === p.id ? "nyala" : ""}`}
              aria-pressed={peran === p.id}
              onClick={() => {
                gantiPeran(p.id);
                onSelesai?.();
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="kd-bagian">
        <p className="kd-judul" id="kd-anak">Anak contoh</p>
        <div className="kd-pilih" role="group" aria-labelledby="kd-anak">
          {SKENARIO_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={`kd-opsi ${k.skenario === id ? "nyala" : ""}`}
              aria-pressed={k.skenario === id}
              onClick={() => {
                if (k.skenario === id) return;
                muatContoh(id, "awal");
                toast(`Demo dimulai ulang dengan ${SKENARIO[id].label}.`);
              }}
            >
              {SKENARIO[id].label}
            </button>
          ))}
        </div>
      </div>

      <div className="kd-bagian">
        <p className="kd-judul" id="kd-tahap">Pakai data contoh sampai tahap</p>
        <div className="kd-pilih" role="group" aria-labelledby="kd-tahap">
          {TAHAP_CONTOH.map((t) => (
            <button
              key={t.id}
              type="button"
              className="kd-opsi"
              onClick={() => {
                muatContoh(k.skenario, t.id);
                toast(`Data contoh dimuat: ${t.label.toLowerCase()}.`);
                onSelesai?.();
              }}
            >
              <span>
                {t.label}
                <small>{t.ringkas}</small>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="kd-bagian">
        <p className="kd-judul">Majukan tanggal</p>
        <div className="kd-waktu">
          <button type="button" className="tb kedua kecil" onClick={() => maju(1)}>+1 hari</button>
          <button type="button" className="tb kedua kecil" onClick={() => maju(30)}>+1 bulan</button>
          <button
            type="button"
            className="tb kedua kecil lebar"
            disabled={!sisaUlang}
            onClick={() => {
              kirim({ jenis: "maju-ke-ulang" });
              toast("Tanggal demo maju enam bulan. Screening ulang bisa diisi.");
              onSelesai?.();
            }}
          >
            <FastForward size={16} weight="fill" aria-hidden="true" />
            {sisaUlang === 0 ? "Screening ulang sudah bisa diisi" : "Majukan ke screening ulang"}
          </button>
        </div>
        {sisaUlang === null && <p className="redup" style={{ fontSize: 12.5 }}>Tersedia sesudah hasil lengkap terbuka.</p>}
      </div>

      <button
        type="button"
        className="tb garis kecil"
        onClick={() => {
          muatContoh(k.skenario, "awal");
          toast("Demo diatur ulang dari awal.");
          onSelesai?.();
        }}
      >
        <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" />
        Atur ulang demo
      </button>
    </div>
  );
}

/**
 * Pegangan Kontrol Demo di tepi kanan bingkai. Sengaja kecil dan tanpa keterangan di luar layar
 * aplikasi, supaya tampilan tetap seperti aplikasi sungguhan; panelnya baru terbuka saat ditekan.
 */
export function KontrolTepi() {
  const [buka, setBuka] = useState(false);
  return (
    <>
      {buka && (
        <>
          <div className="kd-tirai" onMouseDown={() => setBuka(false)} aria-hidden="true" />
          <div className="kd-melayang" role="dialog" aria-label="Kontrol Demo">
            <div className="baris antara" style={{ marginBottom: 12 }}>
              <p className="jk-judul">Kontrol Demo</p>
              <button type="button" className="tb-ikon" onClick={() => setBuka(false)} aria-label="Tutup Kontrol Demo">
                <X size={18} weight="bold" />
              </button>
            </div>
            <IsiKontrol onSelesai={() => setBuka(false)} />
          </div>
        </>
      )}
      <button type="button" className="kd-tepi" aria-expanded={buka} aria-label="Kontrol Demo" title="Kontrol Demo" onClick={() => setBuka((b) => !b)}>
        <SlidersHorizontal size={16} weight="bold" aria-hidden="true" />
      </button>
    </>
  );
}
