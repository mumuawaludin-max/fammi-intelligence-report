import { ARAH } from "./data/instrumen.js";

/**
 * Grafik prototipe Talent & Life Design, semuanya SVG atau CSS sendiri tanpa pustaka grafik.
 * Tiap grafik membawa teks pengganti (aria-label) dan nilai yang tetap terbaca tanpa warna.
 */

const sudut = (i, n) => (-90 + (360 / n) * i) * (Math.PI / 180);

function titikPolar(pusat, jari, i, n) {
  const a = sudut(i, n);
  return [pusat + jari * Math.cos(a), pusat + jari * Math.sin(a)];
}

/**
 * Jaring laba-laba. sumbu: [{ id, label }]. seri: [{ id, label, nilai: { [idSumbu]: 0-100 }, warna }].
 * Seri pertama digambar paling belakang. maks = nilai di cincin terluar.
 */
export function Radar({ sumbu, seri, ukuran = 280, judul, tampilNilai = false, maks = 100, satuan = "" }) {
  const n = sumbu.length;
  const pusat = ukuran / 2;
  const jari = ukuran / 2 - 52;
  const cincin = [0.25, 0.5, 0.75, 1];
  const ringkas = seri
    .map((s) => `${s.label}: ${sumbu.map((x) => `${x.label} ${s.nilai[x.id]}`).join(", ")}`)
    .join(". ");

  return (
    <svg className="gf" viewBox={`0 0 ${ukuran} ${ukuran}`} role="img" aria-label={`${judul}. ${ringkas}`}>
      {cincin.map((c) => (
        <polygon key={c} className="gf-jaring" points={sumbu.map((_, i) => titikPolar(pusat, jari * c, i, n).join(",")).join(" ")} />
      ))}
      {sumbu.map((x, i) => {
        const [x2, y2] = titikPolar(pusat, jari, i, n);
        return <line key={x.id} className="gf-jari" x1={pusat} y1={pusat} x2={x2} y2={y2} />;
      })}
      {seri.map((s, urut) => {
        const titik = sumbu.map((x, i) => titikPolar(pusat, (jari * Math.min(s.nilai[x.id] || 0, maks)) / maks, i, n));
        return (
          <g key={s.id} className="gf-bidang" style={{ animationDelay: `${urut * 0.12}s` }}>
            <polygon points={titik.map((t) => t.join(",")).join(" ")} fill={s.warna} fillOpacity="0.16" stroke={s.warna} strokeWidth="2" strokeLinejoin="round" />
            {titik.map(([x, y], i) => (
              <circle key={sumbu[i].id} cx={x} cy={y} r="3.5" fill={s.warna} stroke="#fff" strokeWidth="1.5" />
            ))}
          </g>
        );
      })}
      {sumbu.map((x, i) => {
        const [lx, ly] = titikPolar(pusat, jari + 16, i, n);
        const cos = Math.cos(sudut(i, n));
        const jangkar = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
        const sin = Math.sin(sudut(i, n));
        const kata = x.label.split(" ");
        const dua = kata.length > 1 && jangkar !== "middle";
        return (
          <text key={x.id} className="gf-label" x={lx} y={ly + (sin < -0.5 ? -4 : sin > 0.5 ? 12 : 4)} textAnchor={jangkar}>
            {dua ? (
              <>
                <tspan x={lx} dy="-6">{kata[0]}</tspan>
                <tspan x={lx} dy="13">{kata.slice(1).join(" ")}</tspan>
              </>
            ) : x.label}
            {tampilNilai && seri.length === 1 && <tspan className="gf-nilai" dx="5">{seri[0].nilai[x.id]}{satuan}</tspan>}
          </text>
        );
      })}
    </svg>
  );
}

/** Cincin progres dengan angka di tengah. */
export function Cincin({ persen, ukuran = 92, tebal = 9, label = "Progres", children }) {
  const r = (ukuran - tebal) / 2;
  const keliling = 2 * Math.PI * r;
  const isi = Math.max(0, Math.min(100, persen));
  return (
    <span style={{ position: "relative", display: "inline-grid", placeItems: "center", width: ukuran, height: ukuran, flex: "none" }}>
      <svg width={ukuran} height={ukuran} viewBox={`0 0 ${ukuran} ${ukuran}`} role="img" aria-label={`${label} ${isi}%`}>
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke="var(--tl-ungu-pil)" strokeWidth={tebal} />
        {isi > 0 && <circle
          className="gf-garis"
          cx={ukuran / 2}
          cy={ukuran / 2}
          r={r}
          fill="none"
          stroke="var(--tl-ungu)"
          strokeWidth={tebal}
          strokeLinecap="round"
          transform={`rotate(-90 ${ukuran / 2} ${ukuran / 2})`}
          style={{ "--panjang": keliling, strokeDasharray: `${(keliling * isi) / 100} ${keliling}`, strokeDashoffset: 0 }}
        />}
      </svg>
      <span style={{ position: "absolute", textAlign: "center", lineHeight: 1.1 }}>
        {children || <strong style={{ fontSize: ukuran * 0.24, color: "var(--tl-ungu-tua)" }}>{isi}%</strong>}
      </span>
    </span>
  );
}

/**
 * Aktivitas dari hari ke hari. data: [{ hari, label, checkpoint, langkah }]. Batang = jumlah
 * checkpoint, belah ketupat = langkah proyek yang selesai hari itu.
 */
export function BatangHarian({ data, tinggi = 120 }) {
  const lebar = 320;
  const dasar = tinggi - 22;
  const maks = Math.max(2, ...data.map((d) => d.checkpoint));
  const jarak = lebar / Math.max(data.length, 1);
  const lebarBatang = Math.min(18, jarak * 0.56);
  const total = data.reduce((j, d) => j + d.checkpoint, 0);
  const tiap = data.length > 8 ? 2 : 1;
  return (
    <svg className="gf" viewBox={`0 0 ${lebar} ${tinggi}`} role="img" aria-label={`Aktivitas ${data.length} hari terakhir: ${total} checkpoint tercatat.`}>
      <line x1="0" y1={dasar} x2={lebar} y2={dasar} stroke="var(--tl-garis)" strokeWidth="1" />
      {data.map((d, i) => {
        const x = jarak * i + jarak / 2;
        const h = d.checkpoint ? Math.max(8, ((dasar - 14) * d.checkpoint) / maks) : 0;
        return (
          <g key={d.hari}>
            {d.checkpoint > 0 ? (
              <rect className="gf-batang" x={x - lebarBatang / 2} y={dasar - h} width={lebarBatang} height={h} rx="5" fill="var(--tl-ungu)" style={{ animationDelay: `${i * 0.03}s` }} />
            ) : (
              <circle cx={x} cy={dasar - 4} r="2.5" fill="var(--tl-ungu-garis)" />
            )}
            {d.langkah > 0 && (
              <rect x={x - 4.5} y={dasar - h - 15} width="9" height="9" rx="1.5" transform={`rotate(45 ${x} ${dasar - h - 10.5})`} fill="var(--tl-jingga)" />
            )}
            {(i % tiap === 0 || i === data.length - 1) && (
              <text className="gf-label" x={x} y={tinggi - 5} textAnchor="middle" style={{ fontSize: 10.5, fontWeight: i === data.length - 1 ? 700 : 500 }}>
                {d.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Dumbel dua sudut pandang. baris: [{ id, label, a, b }] dengan a = jawaban anak, b = pengamatan
 * ortu (0-100). Bila b kosong, hanya satu titik.
 */
export function Dumbel({ baris, labelA = "Jawaban Anak", labelB = "Pengamatan Ortu", warnaA = "var(--tl-seri-anak)", warnaB = "var(--tl-seri-ortu)" }) {
  return (
    <div className="dumbel">
      {baris.map((b) => {
        const dua = Number.isFinite(b.a) && Number.isFinite(b.b);
        const kiri = dua ? Math.min(b.a, b.b) : 0;
        const kanan = dua ? Math.max(b.a, b.b) : 0;
        const teks = [Number.isFinite(b.a) ? `${labelA} ${b.a}` : null, Number.isFinite(b.b) ? `${labelB} ${b.b}` : null].filter(Boolean).join(", ");
        return (
          <div key={b.id} style={{ display: "contents" }}>
            <span className="dumbel-label">{b.label}</span>
            <div className="dumbel-rel" role="img" aria-label={`${b.label}: ${teks}`}>
              {dua && <span className="dumbel-rentang" style={{ left: `${kiri}%`, width: `${kanan - kiri}%` }} />}
              {Number.isFinite(b.a) && <span className="dumbel-titik" style={{ left: `${b.a}%`, "--warna": warnaA }} />}
              {Number.isFinite(b.b) && <span className="dumbel-titik" style={{ left: `${b.b}%`, "--warna": warnaB }} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Batang tumpuk sebaran arah. hitung: { [arah]: jumlah }. */
export function TumpukArah({ hitung, label = "Sebaran arah minat" }) {
  const total = ARAH.reduce((j, a) => j + (hitung[a.id] || 0), 0) || 1;
  const teks = ARAH.filter((a) => hitung[a.id]).map((a) => `${a.label} ${hitung[a.id]}`).join(", ");
  return (
    <div className="tumpuk" role="img" aria-label={`${label}: ${teks}`}>
      {ARAH.filter((a) => hitung[a.id]).map((a) => (
        <span key={a.id} data-arah={a.id} style={{ width: `${(hitung[a.id] / total) * 100}%` }} title={`${a.label}: ${hitung[a.id]} siswa`} />
      ))}
    </div>
  );
}

/** Legenda enam arah, dengan jumlah bila `hitung` diberikan. */
export function LegendaArah({ hitung }) {
  return (
    <div className="legenda">
      {ARAH.map((a) => (
        <span key={a.id} data-arah={a.id} title={a.ringkas}>
          <i style={{ "--warna": "var(--arah)" }} />
          {a.label}
          {hitung && <strong style={{ color: "var(--tl-tinta)" }}>{hitung[a.id] || 0}</strong>}
        </span>
      ))}
    </div>
  );
}

/** Corong perjalanan. tahap: [{ ke, label, jumlah }], total = jumlah siswa yang sudah screening. */
export function Corong({ tahap, total }) {
  const dasar = Math.max(total, 1);
  return (
    <div className="corong">
      {tahap.map((t, i) => (
        <div className="corong-baris" key={t.ke}>
          <span>{t.label}</span>
          <div className="corong-rel" role="img" aria-label={`${t.label}: ${t.jumlah} dari ${total} siswa`}>
            <span style={{ width: `${(t.jumlah / dasar) * 100}%`, animationDelay: `${i * 0.07}s` }} />
          </div>
          <span className="corong-angka">{t.jumlah}</span>
        </div>
      ))}
    </div>
  );
}

/** Peta panas. baris: [{ id, label, hitung: { [arah]: jumlah }, onPilih? }]. */
export function PetaPanas({ baris, judulBaris = "Kelas" }) {
  const maks = Math.max(1, ...baris.flatMap((b) => ARAH.map((a) => b.hitung[a.id] || 0)));
  return (
    <table className="panas">
      <thead>
        <tr>
          <th className="kiri" scope="col">{judulBaris}</th>
          {ARAH.map((a) => (
            <th key={a.id} scope="col" title={a.ringkas}>{a.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {baris.map((b) => (
          <tr key={b.id}>
            <th className="kiri" scope="row">{b.label}</th>
            {ARAH.map((a) => {
              const n = b.hitung[a.id] || 0;
              const kuat = Math.round((n / maks) * 78);
              return (
                <td key={a.id} className={kuat > 50 ? "pekat" : ""} style={{ "--kuat": kuat }} title={`${b.label}, ${a.label}: ${n} siswa`}>
                  {n}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Perubahan dua periode. baris: [{ id, label, lalu, kini }]. Titik berongga = screening lalu, titik
 * penuh = screening terbaru, garis di antaranya menunjukkan arah perubahan.
 */
export function DuaPeriode({ baris, labelLalu = "Screening lalu", labelKini = "Screening terbaru" }) {
  return (
    <div className="dumbel" style={{ gridTemplateColumns: "minmax(84px, auto) 1fr 40px" }}>
      {baris.map((b) => {
        const selisih = b.kini - b.lalu;
        return (
          <div key={b.id} style={{ display: "contents" }} data-arah={b.id}>
            <span className="dumbel-label baris rapat"><i className="titik" />{b.label}</span>
            <div className="dumbel-rel" role="img" aria-label={`${b.label}: ${labelLalu} ${b.lalu}, ${labelKini} ${b.kini}`}>
              <span className="dumbel-rentang" style={{ left: `${Math.min(b.lalu, b.kini)}%`, width: `${Math.abs(selisih)}%`, background: "color-mix(in srgb, var(--arah) 40%, #fff)" }} />
              <span className="dumbel-titik" style={{ left: `${b.lalu}%`, "--warna": "#fff", boxShadow: "inset 0 0 0 2.5px var(--arah)" }} />
              <span className="dumbel-titik" style={{ left: `${b.kini}%`, "--warna": "var(--arah)" }} />
            </div>
            <span className="kecil tebal" style={{ textAlign: "right", color: selisih > 0 ? "var(--tl-hijau)" : selisih < 0 ? "var(--tl-kuning)" : "var(--tl-tinta-3)" }}>
              {selisih > 0 ? `+${selisih}` : selisih}
            </span>
          </div>
        );
      })}
    </div>
  );
}
