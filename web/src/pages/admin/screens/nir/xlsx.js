// Pembaca sheet Excel untuk CMS. SheetJS dimuat saat dipakai supaya tidak membebani menu lain.

/** Daftar nama sheet dan pembaca baris per sheet dari ArrayBuffer. */
export async function bukaBukuKerja(buffer) {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(buffer, { type: "array" });
  return {
    sheet: wb.SheetNames,
    baris(nama) {
      const ws = wb.Sheets[nama];
      return ws ? XLSX.utils.sheet_to_json(ws, { defval: null, raw: false }) : null;
    },
  };
}

/** Pilih sheet: nama yang diminta template bila ada, selain itu sheet pertama. */
export function pilihSheet(daftar, diminta) {
  if (diminta && daftar.includes(diminta)) return diminta;
  const kecil = String(diminta ?? "").trim().toLowerCase();
  return daftar.find((s) => s.trim().toLowerCase() === kecil) ?? daftar[0] ?? null;
}
