import { useState } from "react";
import { MOCK_LAPORAN_AGREGAT_SC, MOCK_LAPORAN_INDIVIDU_SC } from "../../src/pages/sc/sc.mock";

// Pengganti useScData.js di bundel Teacher Growth: data contoh sc.mock.ts, tanpa Supabase.
// Bentuk kembaliannya sama dengan hook aslinya supaya ScPage dan ScKaryawanPage dipakai apa adanya.

export function useScAgregat() {
  return { loading: false, error: null, data: MOCK_LAPORAN_AGREGAT_SC };
}

export function useScIndividu() {
  return { loading: false, error: null, data: MOCK_LAPORAN_INDIVIDU_SC[0] };
}

export function useScRespondenList() {
  return { loading: false, error: null, respondenList: MOCK_LAPORAN_INDIVIDU_SC };
}

// Komitmen 30 hari hanya disimpan di memori halaman selama dibuka; tidak ada penyimpanan.
export function useScKomitmen(scRespondenId, periodeId) {
  const [komitmen, setKomitmen] = useState(null);
  async function simpan(patch, { commit = false } = {}) {
    const baris = {
      ...(komitmen || {}),
      ...patch,
      sc_personal_id: scRespondenId,
      periode_id: periodeId,
      status: commit ? "committed" : "draft",
      committed_at: commit ? new Date().toISOString() : komitmen?.committed_at ?? null,
      updated_at: new Date().toISOString(),
    };
    setKomitmen(baris);
    return baris;
  }
  return { loading: false, error: null, komitmen, simpan };
}
