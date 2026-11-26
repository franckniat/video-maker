import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Polices embarquées dans public/fonts : aucun accès Internet nécessaire au rendu.
const polices: [string, string, string, "normal" | "italic"][] = [
  ["Bricolage Grotesque", "bricolage-grotesque-latin-500-normal.woff2", "500", "normal"],
  ["Bricolage Grotesque", "bricolage-grotesque-latin-600-normal.woff2", "600", "normal"],
  ["Bricolage Grotesque", "bricolage-grotesque-latin-700-normal.woff2", "700", "normal"],
  ["Bricolage Grotesque", "bricolage-grotesque-latin-800-normal.woff2", "800", "normal"],
  ["Instrument Serif", "instrument-serif-latin-400-normal.woff2", "400", "normal"],
  ["Instrument Serif", "instrument-serif-latin-400-italic.woff2", "400", "italic"],
  ["Geist Mono", "geist-mono-latin-400-normal.woff2", "400", "normal"],
  ["Geist Mono", "geist-mono-latin-500-normal.woff2", "500", "normal"],
  ["Caveat", "caveat-latin-500-normal.woff2", "500", "normal"],
  ["Caveat", "caveat-latin-700-normal.woff2", "700", "normal"],
];

polices.forEach(([family, fichier, weight, style]) => loadFont({ family, url: staticFile(`fonts/${fichier}`), weight, style }));
