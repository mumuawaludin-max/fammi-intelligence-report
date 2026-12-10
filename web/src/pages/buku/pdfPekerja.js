// URL worker pdf.js (build legacy), dipisah supaya bisa dipakai pembaca maupun simpan offline.
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import rendererUrl from "pdfjs-dist/legacy/build/pdf.renderer.min.mjs?url";

export const URL_WORKER = workerUrl;
// Worker penggambar: halaman dirender ke OffscreenCanvas di luar main thread, jadi animasi balik
// halaman tidak tersendat. Browser tanpa OffscreenCanvas otomatis kembali merender di main thread.
export const URL_RENDERER = rendererUrl;
