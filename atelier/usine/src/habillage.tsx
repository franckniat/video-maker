import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Marque, Video } from "./types";
import type { Disposition } from "./disposition";

export const TRAIT = "#1E1A17";
export const POLICE = "'Bricolage Grotesque', sans-serif";
export const POLICE_MAIN = "'Caveat', cursive";
export const POLICE_MONO = "'Geist Mono', monospace";
export const POLICE_SERIF = "'Instrument Serif', serif";

/** Boîte « autocollant » : fond clair, contour noir, ombre décalée. */
export const Autocollant: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; fond?: string }> = ({ children, style, fond = "#FFFDF8" }) => (
  <div
    style={{
      background: fond,
      border: `4px solid ${TRAIT}`,
      borderRadius: 22,
      boxShadow: `7px 7px 0 ${TRAIT}`,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Fond papier + guilloches + ligne façon passeport. */
export const Fond: React.FC<{ marque: Marque; d: Disposition }> = ({ marque, d }) => {
  const { width, height } = useVideoConfig();
  const lignes = Array.from({ length: Math.ceil(height / 46) }, (_, i) => i);
  const anneaux = Array.from({ length: 18 }, (_, i) => i);
  return (
    <AbsoluteFill style={{ background: marque.papier }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {lignes.map((i) => {
          const y = 23 + i * 46;
          let p = `M0 ${y}`;
          for (let x = 0; x <= width; x += 40) p += ` Q${x + 20} ${y + (i % 2 ? 7 : -7)} ${x + 40} ${y}`;
          return <path key={i} d={p} stroke={marque.papierMotif} strokeWidth={1.4} fill="none" opacity={0.45} />;
        })}
        {anneaux.map((i) => {
          const r = d.guilloche.r * (0.3 + i * 0.04);
          let p = "";
          for (let a = 0; a <= 360; a += 4) {
            const rad = (a * Math.PI) / 180;
            const rr = r + Math.sin(rad * 12 + i) * 6;
            p += `${a === 0 ? "M" : "L"}${d.guilloche.x + Math.cos(rad) * rr} ${d.guilloche.y + Math.sin(rad) * rr} `;
          }
          return <path key={`a${i}`} d={p + "Z"} stroke={marque.papierMotif} strokeWidth={1.2} fill="none" opacity={0.5} />;
        })}
        <circle cx={d.guilloche.x} cy={d.guilloche.y} r={d.guilloche.r * 0.26} fill={marque.papier} />
      </svg>
      {d.mrz ? (
        <div
          style={{
            position: "absolute",
            left: 60,
            right: 60,
            top: d.mrz.y,
            fontFamily: POLICE_MONO,
            fontSize: d.mrz.taille,
            letterSpacing: "0.12em",
            color: marque.papierMotif,
            lineHeight: 1.35,
            whiteSpace: "nowrap",
            overflow: "hidden",
          }}
        >
          {marque.mrz.split("\n").map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Pastille de sous-titre : 1 à 3 mots, le mot dit en couleur, le suivant estompé. */
export const Pastille: React.FC<{ video: Video; d: Disposition }> = ({ video, d }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const r = video.repliques.find((x) => t >= x.d - 0.05 && t <= x.f + 0.25);
  if (!r || r.mots.length === 0) return null;
  let i = r.mots.findIndex((m) => t >= m.d && t < m.f + 0.06);
  if (i < 0) i = t < r.mots[0].d ? 0 : r.mots.length - 1;
  const montres = [i - 1, i, i + 1].filter((k) => k >= 0 && k < r.mots.length);
  const e = spring({ frame: f - Math.round(r.d * fps), fps, config: { damping: 14 } });
  const T = d.pastille.taille;
  return (
    <div style={{ position: "absolute", left: d.pastille.x - 1000, width: 2000, top: d.pastille.y - T * 0.9, display: "flex", justifyContent: "center", scale: `${0.8 + 0.2 * e}` }}>
      <Autocollant style={{ display: "flex", alignItems: "center", gap: T * 0.3, padding: `${T * 0.18}px ${T * 0.4}px ${T * 0.18}px ${T * 0.18}px`, borderRadius: T * 0.35, boxShadow: `5px 5px 0 ${TRAIT}` }}>
        <div style={{ width: T * 1.1, height: T * 1.1, borderRadius: T * 0.28, background: video.marque.accent, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <Img src={staticFile(video.marque.logo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: T, color: TRAIT, display: "flex", gap: T * 0.25, whiteSpace: "nowrap" }}>
          {montres.map((k) => (
            <span key={k} style={{ color: k === i ? video.marque.accent2 : k > i ? "rgba(30,26,23,0.25)" : TRAIT }}>
              {r.mots[k].t}
            </span>
          ))}
        </div>
      </Autocollant>
    </div>
  );
};

/** Étiquette de titre inclinée en haut de la zone visuelle. */
export const Etiquette: React.FC<{ texte: string; marque: Marque; depuis: number }> = ({ texte, marque, depuis }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = spring({ frame: f - depuis, fps, config: { damping: 12, stiffness: 160 } });
  return (
    <div style={{ position: "absolute", left: 30, top: 18, rotate: `${-2.5 + (1 - e) * -8}deg`, scale: `${e}`, transformOrigin: "0% 50%", display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ width: 26, height: 4, background: TRAIT, borderRadius: 2 }} />
      <div style={{ background: marque.encre, color: "#fff", fontFamily: POLICE, fontWeight: 800, fontSize: 46, padding: "10px 26px", borderRadius: 18, border: `4px solid ${TRAIT}`, boxShadow: `6px 6px 0 ${marque.accent}`, maxWidth: 820 }}>
        {texte}
      </div>
    </div>
  );
};

export const entree = (f: number, fps: number, debut = 0, amorti = 13) => spring({ frame: f - debut, fps, config: { damping: amorti, stiffness: 150, mass: 0.7 } });
export const progres = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
