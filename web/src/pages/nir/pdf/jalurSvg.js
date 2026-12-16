// Pengurai path SVG menjadi segmen absolut M, L, C, Z untuk penggambar PDF. pdf-lib tidak
// mengekspor pengurai path-nya, dan drawSvgPath bawaan selalu mengisi dengan aturan nonzero,
// padahal ikon ballot dan fact_check butuh evenodd. Murni, tanpa pustaka.
//
// Mendukung M L H V C S Q T A Z (huruf besar absolut, huruf kecil relatif). Busur A diubah ke
// kurva Bezier kubik per potongan paling besar 90 derajat (SVG 1.1 lampiran F.6).

const POLA_TOKEN = /[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
const JUMLAH_ARGUMEN = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/** Pecah teks path menjadi perintah dan angka, termasuk bendera busur yang ditulis rapat. */
function token(d) {
  const teks = String(d);
  // Selain token sah hanya boleh ada pemisah (spasi, koma); huruf asing berarti path rusak.
  if (/[^\s,]/.test(teks.replace(POLA_TOKEN, ""))) throw new Error("nir:path_tidak_sah");
  const hasil = [];
  for (const m of teks.matchAll(POLA_TOKEN)) hasil.push(m[0]);
  return hasil;
}

function busurKeKubik(x1, y1, rx, ry, sudut, besar, sapu, x2, y2) {
  if (rx === 0 || ry === 0) return [[x1, y1, x2, y2, x2, y2]];
  const phi = (sudut * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const tanda = besar === sapu ? -1 : 1;
  const pembilang = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const penyebut = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const koef = tanda * Math.sqrt(Math.max(0, pembilang / penyebut));
  const cxp = (koef * rx * y1p) / ry;
  const cyp = (-koef * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const sudutVektor = (ux, uy, vx, vy) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const t1 = sudutVektor(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dt = sudutVektor((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sapu && dt > 0) dt -= 2 * Math.PI;
  if (sapu && dt < 0) dt += 2 * Math.PI;
  const potong = Math.max(1, Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-9));
  const langkah = dt / potong;
  const k = (4 / 3) * Math.tan(langkah / 4);
  const titik = (t) => {
    const ct = Math.cos(t);
    const st = Math.sin(t);
    return [cx + rx * ct * cos - ry * st * sin, cy + rx * ct * sin + ry * st * cos, -rx * st * cos - ry * ct * sin, -rx * st * sin + ry * ct * cos];
  };
  const hasil = [];
  let t = t1;
  for (let i = 0; i < potong; i++) {
    const [ax, ay, adx, ady] = titik(t);
    const [bx, by, bdx, bdy] = titik(t + langkah);
    hasil.push([ax + k * adx, ay + k * ady, bx - k * bdx, by - k * bdy, bx, by]);
    t += langkah;
  }
  // Titik akhir persis sama dengan tujuan supaya tidak ada celah pembulatan.
  const akhir = hasil[hasil.length - 1];
  akhir[4] = x2;
  akhir[5] = y2;
  return hasil;
}

/**
 * Urai path SVG ke segmen absolut.
 * @param {string} d
 * @returns {Array<['M', number, number] | ['L', number, number] | ['C', number, number, number, number, number, number] | ['Z']>}
 */
export function uraiJalur(d) {
  const tk = token(d);
  const hasil = [];
  let i = 0;
  let cx = 0;
  let cy = 0;
  let awalX = 0;
  let awalY = 0;
  let kontrolC = null; // titik kontrol kedua kubik terakhir (untuk S)
  let kontrolQ = null; // titik kontrol kuadratik terakhir (untuk T)
  let perintah = null;

  const angka = () => {
    if (i >= tk.length || /[A-Za-z]/.test(tk[i])) throw new Error("nir:path_tidak_sah");
    return Number(tk[i++]);
  };
  // Bendera busur: satu digit 0/1, boleh menempel dengan angka berikutnya ("011").
  const bendera = () => {
    if (i >= tk.length) throw new Error("nir:path_tidak_sah");
    const t = tk[i];
    if (t === "0" || t === "1") {
      i++;
      return Number(t);
    }
    if (/^[01]/.test(t)) {
      tk[i] = t.slice(1);
      return Number(t[0]);
    }
    throw new Error("nir:path_tidak_sah");
  };

  while (i < tk.length) {
    if (/[A-Za-z]/.test(tk[i])) perintah = tk[i++];
    else if (perintah === null) throw new Error("nir:path_tidak_sah");
    else if (perintah === "M") perintah = "L";
    else if (perintah === "m") perintah = "l";
    const besar = perintah.toUpperCase();
    const rel = perintah !== besar;
    const ox = rel ? cx : 0;
    const oy = rel ? cy : 0;
    if (besar === "Z") {
      hasil.push(["Z"]);
      cx = awalX;
      cy = awalY;
      kontrolC = kontrolQ = null;
      continue;
    }
    if (JUMLAH_ARGUMEN[besar] === undefined) throw new Error("nir:path_tidak_sah");
    if (besar === "M") {
      cx = ox + angka();
      cy = oy + angka();
      awalX = cx;
      awalY = cy;
      hasil.push(["M", cx, cy]);
      kontrolC = kontrolQ = null;
    } else if (besar === "L" || besar === "H" || besar === "V") {
      if (besar !== "V") cx = ox + angka();
      if (besar !== "H") cy = oy + angka();
      hasil.push(["L", cx, cy]);
      kontrolC = kontrolQ = null;
    } else if (besar === "C" || besar === "S") {
      let x1;
      let y1;
      if (besar === "C") {
        x1 = ox + angka();
        y1 = oy + angka();
      } else {
        x1 = kontrolC ? 2 * cx - kontrolC[0] : cx;
        y1 = kontrolC ? 2 * cy - kontrolC[1] : cy;
      }
      const x2 = ox + angka();
      const y2 = oy + angka();
      const x = ox + angka();
      const y = oy + angka();
      hasil.push(["C", x1, y1, x2, y2, x, y]);
      kontrolC = [x2, y2];
      kontrolQ = null;
      cx = x;
      cy = y;
    } else if (besar === "Q" || besar === "T") {
      let qx;
      let qy;
      if (besar === "Q") {
        qx = ox + angka();
        qy = oy + angka();
      } else {
        qx = kontrolQ ? 2 * cx - kontrolQ[0] : cx;
        qy = kontrolQ ? 2 * cy - kontrolQ[1] : cy;
      }
      const x = ox + angka();
      const y = oy + angka();
      hasil.push(["C", cx + (2 / 3) * (qx - cx), cy + (2 / 3) * (qy - cy), x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), x, y]);
      kontrolQ = [qx, qy];
      kontrolC = null;
      cx = x;
      cy = y;
    } else if (besar === "A") {
      const rx = angka();
      const ry = angka();
      const sudut = angka();
      const b = bendera();
      const s = bendera();
      const x = ox + angka();
      const y = oy + angka();
      for (const c of busurKeKubik(cx, cy, rx, ry, sudut, b, s, x, y)) hasil.push(["C", ...c]);
      kontrolC = kontrolQ = null;
      cx = x;
      cy = y;
    }
  }
  return hasil;
}

