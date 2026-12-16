// Muat daftar sekolah beserta status modul nir dan pengaturan nir_sekolah.

import { useCallback, useEffect, useState } from "react";
import { useNir } from "./konteks.js";
import { muatSekolah } from "./data.js";
import { pesanGalatNir } from "./alat.js";

export function useSekolah() {
  const { klien, beriTahu } = useNir();
  const [sekolah, setSekolah] = useState(null);
  const [versi, setVersi] = useState(0);
  const ulang = useCallback(() => setVersi((v) => v + 1), []);
  useEffect(() => {
    let batal = false;
    muatSekolah(klien)
      .then((s) => { if (!batal) setSekolah(s); })
      .catch((e) => { if (!batal) { setSekolah([]); beriTahu(pesanGalatNir(e), "bahaya"); } });
    return () => { batal = true; };
  }, [klien, beriTahu, versi]);
  return { sekolah, ulang };
}
