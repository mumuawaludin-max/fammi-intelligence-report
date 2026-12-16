// Excel username dan PIN wali kelas (arsitektur 7.3 langkah 4, K33). PIN hanya ada di memori
// halaman: berkas ini dibuat dari hasil create-user lalu langsung diunduh, tidak disimpan di
// tabel mana pun. Baris pertama lembar memuat peringatan "RAHASIA".

export const PERINGATAN_RAHASIA =
  "RAHASIA. Berisi username dan PIN wali kelas. Jangan dibagikan di grup. Simpan di tempat yang hanya bisa dibuka admin, lalu hapus setelah PIN diserahkan.";

const JENIS_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const KOLOM = ["Wali kelas", "Kelas", "Username", "PIN"];

const isi = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });

/**
 * Susun buku kerja. `ExcelJS` dioper dari luar supaya bisa diuji di Node.
 * @param {object} ExcelJS
 * @param {{ baris: Array<{nama, kelas: string[], username, pin}>, sekolah?: string, periode?: string, dibuat?: Date }} p
 */
export function susunBukuKerjaPin(ExcelJS, { baris, sekolah = "", periode = "", dibuat = new Date() }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Fammi Intelligence Report";
  wb.created = dibuat;
  const ws = wb.addWorksheet("Akun wali kelas", { views: [{ state: "frozen", ySplit: 3 }] });
  ws.columns = [{ width: 34 }, { width: 30 }, { width: 34 }, { width: 12 }];

  ws.mergeCells("A1:D1");
  const peringatan = ws.getCell("A1");
  peringatan.value = PERINGATAN_RAHASIA;
  peringatan.font = { bold: true, color: { argb: "FFD6455A" } };
  peringatan.fill = isi("FFFBE7EA");
  peringatan.alignment = { wrapText: true, vertical: "middle" };
  ws.getRow(1).height = 48;

  ws.mergeCells("A2:D2");
  ws.getCell("A2").value = [sekolah, periode].filter(Boolean).join(" · ") || "Rapor Karakter";
  ws.getCell("A2").font = { color: { argb: "FF4A4458" } };

  const kepala = ws.getRow(3);
  kepala.values = KOLOM;
  kepala.height = 22;
  kepala.eachCell((sel) => {
    sel.font = { bold: true, color: { argb: "FFFFFFFF" } };
    sel.fill = isi("FF6323DA");
    sel.alignment = { vertical: "middle" };
  });

  for (const b of baris) {
    const r = ws.addRow([b.nama ?? "", (b.kelas ?? []).join(", "), b.username ?? "", b.pin ?? ""]);
    // PIN disimpan sebagai teks supaya nol di depan tidak hilang.
    r.getCell(4).numFmt = "@";
    r.alignment = { vertical: "top", wrapText: true };
  }
  return wb;
}

/** Nama berkas aman untuk Excel PIN. */
export function namaBerkasPin(sekolah, periode) {
  const dasar = `PIN wali kelas ${sekolah ?? ""} ${periode ?? ""}`.replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim();
  return `${dasar || "PIN wali kelas"}.xlsx`;
}

/** Buat lalu unduh Excel PIN di browser. Mengembalikan nama berkas. */
export async function unduhPin({ baris, sekolah, periode }) {
  const modul = await import("exceljs");
  const ExcelJS = modul.default ?? modul;
  const wb = susunBukuKerjaPin(ExcelJS, { baris, sekolah, periode });
  const buffer = await wb.xlsx.writeBuffer();
  const nama = namaBerkasPin(sekolah, periode);
  const url = URL.createObjectURL(new Blob([buffer], { type: JENIS_XLSX }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return nama;
}
