// pdf.js build legacy dengan worker, dimuat sekali saat layar Tempel TTD Rapor dibuka.
let janji = null;

export function muatPdfjs() {
  if (!janji) {
    janji = Promise.all([
      import("pdfjs-dist/legacy/build/pdf.mjs"),
      import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
    janji.catch(() => { janji = null; });
  }
  return janji;
}
