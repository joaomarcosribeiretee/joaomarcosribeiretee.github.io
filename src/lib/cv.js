import { asset } from "./asset";

// Résumé PDFs live in public/docs and are generated from cv/ (see cv/README.md).
export const cvHref = (meta) => asset(`/docs/${meta.cvFile}`);
