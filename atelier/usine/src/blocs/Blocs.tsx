import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import monde from "world-atlas/countries-110m.json";
import type { Plan, Video } from "../types";
import { Autocollant, POLICE, POLICE_MAIN, POLICE_MONO, POLICE_SERIF, TRAIT, entree, progres } from "../habillage";
import { PAYS, VILLES, norm } from "./geo";

/** Ce que reçoit chaque bloc. Les images sont relatives au début du plan. */
export type BlocProps = {
  arg: string;
  video: Video;
  plan: Plan;
  duree: number; // durée du plan en images
  quand: (motif: string, defaut: number) => number; // image où un mot est prononcé
};

const sansAccent = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
export const fabriqueQuand = (video: Video, plan: Plan, fps: number) => (motif: string, defaut: number) => {
  const cles = motif.split(/\s+/).map(sansAccent).filter((m) => m.length >= 3 && !/^\d+$/.test(m));
  const chiffres = motif.split(/\s+/).map(sansAccent).filter((m) => /^\d+$/.test(m));
  const debut = Math.round(plan.d * fps);
  for (const i of plan.repliques) {
    for (const m of video.repliques[i].mots) {
      const n = sansAccent(m.t);
      if (n.length === 0) continue;
      if (cles.some((c) => n.startsWith(c.slice(0, Math.max(3, Math.min(c.length, 6))))) || chiffres.some((c) => n === c)) {
        return Math.max(0, Math.round(m.d * fps) - debut - 3);
      }
    }
  }
  return defaut;
};

const montant = (s: string) => {
  const m = s.match(/^\s*([-−]?[\d][\d\s .,]*)\s*(.*)$/);
  if (!m) return { n: NaN, suffixe: s };
  return { n: Number(m[1].replace(/[\s .]/g, "").replace(",", ".")), suffixe: m[2] };
};
const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR").replace(/ | /g, " ");
const morceaux = (arg: string) => arg.split("|").map((x) => x.trim()).filter(Boolean);
const separeNote = (arg: string): [string, string | undefined] => {
  const i = arg.indexOf(" — ");
  return i < 0 ? [arg, undefined] : [arg.slice(0, i).trim(), arg.slice(i + 3).trim()];
};

const Zone: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={{ top: 130, justifyContent: "center", alignItems: "center", ...style }}>{children}</AbsoluteFill>
);

/* ───────── texte : une phrase forte ───────── */
const Texte: React.FC<BlocProps> = ({ arg, video }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = entree(f, fps);
  const [txt, note] = separeNote(arg);
  return (
    <Zone>
      <Autocollant style={{ padding: "44px 54px", maxWidth: 780, rotate: `${-1.5 + (1 - e) * 6}deg`, scale: `${e}` }}>
        <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 70, lineHeight: 1.05, color: TRAIT }}>{txt}</div>
        {note ? <div style={{ marginTop: 18, fontFamily: POLICE_MAIN, fontSize: 48, color: video.marque.accent2 }}>{note}</div> : null}
      </Autocollant>
    </Zone>
  );
};

/* ───────── liste : ✓ / ✗ un par un ───────── */
const Liste: React.FC<BlocProps> = ({ arg, video, duree, quand }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = morceaux(arg).slice(0, 6);
  const pas = Math.max(8, Math.floor((duree * 0.7) / Math.max(1, items.length)));
  return (
    <Zone>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, width: 760 }}>
        {items.map((it, i) => {
          const ok = !/^(✗|x |non |✘)/i.test(it);
          const txt = it.replace(/^(✓|✔|✗|✘|x |\+|-)\s*/i, "");
          const d = quand(txt, 6 + i * pas);
          const e = entree(f, fps, d);
          return (
            <Autocollant key={i} style={{ display: "flex", alignItems: "center", gap: 22, padding: "18px 26px", opacity: Math.min(1, e * 2), translate: `${(1 - e) * 80}px 0px`, rotate: `${i % 2 ? 1 : -1}deg` }}>
              <div style={{ width: 54, height: 54, borderRadius: 14, background: ok ? video.marque.accent : "#E5484D", border: `3px solid ${TRAIT}`, color: "#fff", fontSize: 38, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POLICE }}>
                {ok ? "✓" : "✕"}
              </div>
              <div style={{ fontFamily: POLICE, fontWeight: 700, fontSize: 44, color: TRAIT, textDecoration: ok ? "none" : "line-through", textDecorationThickness: 4 }}>{txt}</div>
            </Autocollant>
          );
        })}
      </div>
    </Zone>
  );
};

/* ───────── prix : montant qui défile ───────── */
const Prix: React.FC<BlocProps> = ({ arg, video }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [val, note] = separeNote(arg);
  const { n, suffixe } = montant(val);
  const p = interpolate(f, [4, 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
  const e = entree(f, fps);
  return (
    <Zone>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26, scale: `${e}` }}>
        {note ? <div style={{ fontFamily: POLICE_MAIN, fontSize: 56, color: TRAIT, rotate: "-3deg" }}>{note}</div> : null}
        <Autocollant style={{ padding: "34px 50px", rotate: "1.5deg", background: "#FFFDF8" }}>
          <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 120, color: video.marque.accent, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
            {isNaN(n) ? val : fmt(n * p)} <span style={{ fontSize: 62, color: TRAIT }}>{suffixe}</span>
          </div>
        </Autocollant>
      </div>
    </Zone>
  );
};

/* ───────── calcul : a × b = c ───────── */
const Calcul: React.FC<BlocProps> = ({ arg, video, duree, quand }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [gauche, resultat] = arg.split("=").map((s) => s.trim());
  const termes = gauche.split(/\s+([×x*+−\-÷/])\s+/);
  const pas = Math.max(6, Math.floor((duree * 0.5) / (termes.length + 1)));
  const dRes = quand(resultat ?? "", 8 + termes.length * pas);
  const eRes = entree(f, fps, dRes, 10);
  return (
    <Zone>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap", justifyContent: "center", maxWidth: 860 }}>
          {termes.map((t, i) => {
            const op = i % 2 === 1;
            const e = entree(f, fps, quand(t, 4 + i * pas));
            return op ? (
              <div key={i} style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 80, color: video.marque.accent2, scale: `${e}` }}>{t === "x" || t === "*" ? "×" : t}</div>
            ) : (
              <Autocollant key={i} style={{ padding: "16px 30px", scale: `${e}`, rotate: `${i % 4 ? 2 : -2}deg` }}>
                <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 66, color: TRAIT, whiteSpace: "nowrap" }}>{t}</div>
              </Autocollant>
            );
          })}
        </div>
        {resultat ? (
          <div style={{ display: "flex", alignItems: "center", gap: 20, scale: `${eRes}` }}>
            <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 80, color: TRAIT }}>=</div>
            <Autocollant style={{ padding: "18px 40px", background: video.marque.accent, rotate: "-2deg" }}>
              <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 96, color: "#fff", whiteSpace: "nowrap" }}>{resultat}</div>
            </Autocollant>
          </div>
        ) : null}
      </div>
    </Zone>
  );
};

/* ───────── jauge : barre qui se remplit ───────── */
const Jauge: React.FC<BlocProps> = ({ arg, video, duree }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [txt, note] = separeNote(arg);
  const m = txt.match(/^(.*?)\s*(\d+)\s*%\s*$/);
  const nom = m ? m[1] : txt;
  const cible = m ? Number(m[2]) : 50;
  const p = interpolate(f, [8, Math.max(20, duree * 0.55)], [0, cible], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const alerte = p >= 75;
  const coul = alerte ? video.marque.accent2 : video.marque.accent;
  return (
    <Zone>
      <Autocollant style={{ width: 780, padding: "36px 40px", scale: `${entree(f, fps)}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 52, color: TRAIT }}>{nom}</div>
          <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 76, color: coul, fontVariantNumeric: "tabular-nums" }}>{Math.round(p)} %</div>
        </div>
        <div style={{ height: 46, borderRadius: 23, border: `4px solid ${TRAIT}`, background: "#EFE9DC", marginTop: 24, overflow: "hidden" }}>
          <div style={{ width: `${p}%`, height: "100%", background: coul, borderRight: p > 0 ? `4px solid ${TRAIT}` : "none" }} />
        </div>
        {note ? <div style={{ marginTop: 20, fontFamily: POLICE_MAIN, fontSize: 46, color: TRAIT }}>{note}</div> : null}
      </Autocollant>
    </Zone>
  );
};

/* ───────── comparaison : deux colonnes ───────── */
const Comparaison: React.FC<BlocProps> = ({ arg, video, duree }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [txt, note] = separeNote(arg);
  const cotes = txt.split(/\s+\/\s+|\s+vs\s+/i).slice(0, 2).map((c) => {
    const m = c.match(/^(.*?)\s+([-−]?\d[\d\s .,]*.*)$/);
    return m ? { nom: m[1], val: m[2], n: montant(m[2]).n } : { nom: c, val: "", n: NaN };
  });
  const max = Math.max(...cotes.map((c) => (isNaN(c.n) ? 0 : c.n)), 1);
  const p = progres(f, 8, Math.max(24, duree * 0.4));
  const diff = cotes.length === 2 && !isNaN(cotes[0].n) && !isNaN(cotes[1].n) ? Math.round(((cotes[1].n - cotes[0].n) / cotes[0].n) * 100) : null;
  return (
    <Zone>
      <div style={{ display: "flex", gap: 60, alignItems: "flex-end", height: 600 }}>
        {cotes.map((c, i) => {
          const h = isNaN(c.n) ? 300 : (c.n / max) * 420 * p + 20;
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, scale: `${entree(f, fps, i * 10)}` }}>
              <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 46, color: TRAIT, whiteSpace: "nowrap" }}>{c.val}</div>
              <div style={{ width: 200, height: h, background: i === 1 ? video.marque.accent : "#D6CFC0", border: `4px solid ${TRAIT}`, borderRadius: "18px 18px 6px 6px", boxShadow: `6px 6px 0 ${TRAIT}` }} />
              <div style={{ fontFamily: POLICE_MAIN, fontSize: 52, color: TRAIT }}>{c.nom}</div>
            </div>
          );
        })}
        {diff !== null ? (
          <Autocollant style={{ position: "absolute", top: 20, right: 70, padding: "12px 24px", background: diff <= 0 ? video.marque.accent : video.marque.accent2, rotate: "6deg", scale: `${entree(f, fps, Math.round(duree * 0.45))}` }}>
            <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 52, color: "#fff" }}>{diff > 0 ? "+" : ""}{diff} %</div>
          </Autocollant>
        ) : null}
        {note ? <div style={{ position: "absolute", bottom: 0, fontFamily: POLICE_MAIN, fontSize: 44 }}>{note}</div> : null}
      </div>
    </Zone>
  );
};

/* ───────── calendrier : mois surlignés ───────── */
const MOIS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
const Calendrier: React.FC<BlocProps> = ({ arg, video }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [txt, note] = separeNote(arg);
  const idx = (s: string) => MOIS.findIndex((m) => m.startsWith(sansAccent(s).slice(0, 4)));
  const [a, b] = txt.split("->").map((s) => idx(s));
  const dbt = a >= 0 ? a : 0;
  const fin = b !== undefined && b >= 0 ? b : dbt;
  return (
    <Zone>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
        <div style={{ display: "flex", gap: 10 }}>
          {"JFMAMJJASOND".split("").map((l, i) => {
            const dans = dbt <= fin ? i >= dbt && i <= fin : i >= dbt || i <= fin;
            const e = entree(f, fps, 10 + i * 2);
            return (
              <div key={i} style={{ width: 62, height: 84, borderRadius: 12, border: `4px solid ${TRAIT}`, background: dans && e > 0.5 ? video.marque.accent2 : "#FFFDF8", boxShadow: `4px 4px 0 ${TRAIT}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POLICE, fontWeight: 800, fontSize: 40, color: TRAIT, translate: `0px ${dans ? -14 * e : 0}px` }}>
                {l}
              </div>
            );
          })}
        </div>
        <Autocollant style={{ padding: "14px 30px", background: video.marque.accent2, rotate: "-2deg", scale: `${entree(f, fps, 30)}` }}>
          <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 48, color: TRAIT }}>{txt.replace("->", "→")}</div>
        </Autocollant>
        {note ? <div style={{ fontFamily: POLICE_MAIN, fontSize: 50, color: TRAIT, opacity: progres(f, 40, 50) }}>{note}</div> : null}
      </div>
    </Zone>
  );
};

/* ───────── photo : polaroïds ───────── */
const Photo: React.FC<BlocProps> = ({ arg, video }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const photos = morceaux(arg).slice(0, 3).map((p) => {
    const [fichier, ...leg] = p.split(/\s+/);
    return { fichier, legende: leg.join(" ").replace(/^"|"$/g, "") };
  });
  const n = photos.length;
  return (
    <Zone>
      <div style={{ position: "relative", width: 860, height: 640 }}>
        {photos.map((p, i) => {
          const e = entree(f, fps, i * 12);
          const w = n === 1 ? 480 : n === 2 ? 380 : 300;
          const x = n === 1 ? 190 : n === 2 ? 40 + i * 400 : 10 + i * 280;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: 30 + (i % 2) * 40, width: w, background: "#fff", padding: 16, paddingBottom: 70, border: `4px solid ${TRAIT}`, boxShadow: `7px 7px 0 ${TRAIT}`, rotate: `${(i - (n - 1) / 2) * 6 + (1 - e) * 20}deg`, scale: `${e}` }}>
              <Img src={staticFile(`${video.medias}/${p.fichier}`)} style={{ width: "100%", height: w * 1.05, objectFit: "cover", display: "block" }} />
              <div style={{ position: "absolute", left: 18, bottom: 14, fontFamily: POLICE_MAIN, fontSize: 40, color: TRAIT }}>{p.legende}</div>
            </div>
          );
        })}
      </div>
    </Zone>
  );
};

/* ───────── téléphone : capture de l'appli ou liste ───────── */
const Telephone: React.FC<BlocProps> = ({ arg, video, duree, quand }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const image = /\.(png|jpe?g|webp)(\s|$)/i.test(arg) ? arg.split(/\s+/)[0] : null;
  const note = image ? arg.slice(image.length).trim().replace(/^"|"$/g, "") : null;
  const items = image ? [] : morceaux(arg);
  const e = entree(f, fps);
  const defil = interpolate(f, [15, duree], [0, -35], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Zone>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <div style={{ width: 340, height: 680, borderRadius: 52, background: "#1d1d1f", border: `4px solid ${TRAIT}`, padding: 12, boxShadow: `8px 8px 0 ${TRAIT}`, rotate: `${-3 + (1 - e) * 10}deg`, translate: `0px ${(1 - e) * 120}px` }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 42, overflow: "hidden", background: "#fff", position: "relative" }}>
            {image ? (
              <Img src={staticFile(`${video.medias}/${image}`)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${-defil * 2.8}%` }} />
            ) : (
              <div style={{ padding: "60px 18px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <Img src={staticFile(video.marque.logo)} style={{ width: 44, height: 44, borderRadius: 12 }} />
                  <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 30, color: TRAIT }}>{video.marque.nom}</div>
                </div>
                {items.map((it, i) => {
                  const ei = entree(f, fps, quand(it, 10 + i * 12));
                  const mm = it.match(/^(.*?)\s+([-−+]?\d.*)$/);
                  const [a, b] = mm ? [mm[1], mm[2]] : [it, ""];
                  return (
                    <div key={i} style={{ border: `3px solid ${TRAIT}`, borderRadius: 16, padding: "16px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", background: i === 0 ? `${video.marque.accent}22` : "#FBF8F1", opacity: ei, translate: `${(1 - ei) * 60}px 0px` }}>
                      <span style={{ fontFamily: POLICE, fontWeight: 700, fontSize: 30, color: TRAIT }}>{a}</span>
                      {b ? <span style={{ fontFamily: POLICE_MONO, fontWeight: 500, fontSize: 26, color: video.marque.accent, whiteSpace: "nowrap" }}>{b}</span> : null}
                    </div>
                  );
                })}
              </div>
            )}
            <div style={{ position: "absolute", top: 10, left: "50%", translate: "-50% 0", width: 100, height: 26, borderRadius: 13, background: "#000" }} />
          </div>
        </div>
        {note ? (
          <Autocollant style={{ padding: "18px 24px", maxWidth: 380, rotate: "3deg", scale: `${entree(f, fps, 20)}` }}>
            <div style={{ fontFamily: POLICE_MAIN, fontSize: 48, color: TRAIT, lineHeight: 1.05 }}>{note}</div>
          </Autocollant>
        ) : null}
      </div>
    </Zone>
  );
};

/* ───────── ecran (logiciel d'ordinateur) ─────────
   [ecran] capture.png Note                 → l'écran entier
   [ecran] capture.png#70,40,1.8 Note       → zoom progressif vers le point (x %, y %), facteur 1.8 */
const Ecran: React.FC<BlocProps> = ({ arg, video, duree }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const premier = arg.split(/\s+/)[0];
  const note = arg.slice(premier.length).trim().replace(/^"|"$/g, "");
  const [fichier, cadrage] = premier.split("#");
  const [cx, cy, cz] = (cadrage ?? "50,50,1").split(",").map(Number);
  const e = entree(f, fps);
  const zoom = interpolate(f, [18, Math.max(30, duree - 10)], [1, cz || 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  return (
    <Zone>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", translate: `0px ${(1 - e) * 120}px`, opacity: e, rotate: `${-1.5 + (1 - e) * 5}deg` }}>
        <div style={{ width: 860, borderRadius: 22, background: "#1d1d1f", border: `4px solid ${TRAIT}`, padding: 14, boxShadow: `8px 8px 0 ${TRAIT}` }}>
          <div style={{ width: "100%", aspectRatio: "16 / 10", borderRadius: 8, overflow: "hidden", background: "#fff", position: "relative" }}>
            <Img src={staticFile(`${video.medias}/${fichier}`)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%", transformOrigin: `${cx}% ${cy}%`, scale: `${zoom}` }} />
          </div>
        </div>
        <div style={{ width: 120, height: 46, background: "#2a2a2c", borderLeft: `4px solid ${TRAIT}`, borderRight: `4px solid ${TRAIT}` }} />
        <div style={{ width: 300, height: 20, borderRadius: 10, background: "#2a2a2c", border: `4px solid ${TRAIT}`, boxShadow: `6px 6px 0 ${TRAIT}` }} />
        {note ? (
          <Autocollant style={{ position: "absolute", right: -20, bottom: -30, padding: "16px 22px", maxWidth: 420, rotate: "3deg", scale: `${entree(f, fps, 20)}` }}>
            <div style={{ fontFamily: POLICE_MAIN, fontSize: 46, color: TRAIT, lineHeight: 1.05 }}>{note}</div>
          </Autocollant>
        ) : null}
      </div>
    </Zone>
  );
};

/* ───────── notification ───────── */
const Notification: React.FC<BlocProps> = ({ arg, video }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [qui, ...reste] = arg.split("|").map((s) => s.trim());
  const msg = reste.length ? reste.join(" | ") : qui;
  const titre = reste.length ? qui : video.marque.nom;
  const e = entree(f, fps, 4, 12);
  return (
    <Zone style={{ justifyContent: "flex-start", paddingTop: 80 }}>
      <Autocollant style={{ width: 800, padding: "24px 28px", display: "flex", gap: 22, alignItems: "center", translate: `0px ${(1 - e) * -300}px` }}>
        <Img src={staticFile(video.marque.logo)} style={{ width: 92, height: 92, borderRadius: 22, border: `3px solid ${TRAIT}` }} />
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: POLICE, fontSize: 30, color: "rgba(30,26,23,0.6)" }}>
            <b style={{ color: TRAIT }}>{titre}</b>
            <span>{(video as { meta?: { langue?: string } }).meta?.langue === "en" ? "now" : "maintenant"}</span>
          </div>
          <div style={{ fontFamily: POLICE, fontWeight: 600, fontSize: 40, color: TRAIT, lineHeight: 1.15 }}>{msg}</div>
        </div>
      </Autocollant>
    </Zone>
  );
};

/* ───────── citation (versets…) ───────── */
const Citation: React.FC<BlocProps> = ({ arg, video, duree }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [txt, ref] = separeNote(arg);
  const mots = txt.replace(/^[«"]\s*|\s*[»"]$/g, "").split(/\s+/);
  const n = Math.floor(interpolate(f, [6, Math.max(12, duree * 0.6)], [0, mots.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return (
    <Zone>
      <Autocollant style={{ width: 800, padding: "50px 56px", rotate: "-1deg", scale: `${entree(f, fps)}` }}>
        <div style={{ fontFamily: POLICE_SERIF, fontStyle: "italic", fontSize: 70, lineHeight: 1.12, color: TRAIT }}>
          « {mots.map((m, i) => (
            <span key={i} style={{ opacity: i < n ? 1 : 0.12 }}>{m} </span>
          ))}»
        </div>
        {ref ? <div style={{ marginTop: 26, fontFamily: POLICE, fontWeight: 800, fontSize: 40, color: video.marque.accent }}>— {ref}</div> : null}
      </Autocollant>
    </Zone>
  );
};

/* ───────── carte ───────── */
type Geo = { type: string; properties: { name: string }; geometry: unknown };
const PAYS_GEO = (feature(monde as never, (monde as never as { objects: { countries: never } }).objects.countries) as unknown as { features: Geo[] }).features;

const Carte: React.FC<BlocProps> = ({ arg, video, duree }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const villes: { nom: string; c: [number, number] }[] = [];
  const pays: string[] = [];
  let trajet = false;
  for (const p of morceaux(arg)) {
    if (p.includes("->")) trajet = true;
    for (const brut of p.split(/->|,/)) {
      const k = norm(brut);
      if (!k) continue;
      if (VILLES[k]) villes.push({ nom: brut.trim(), c: VILLES[k] });
      else if (PAYS[k]) pays.push(PAYS[k]);
    }
  }
  const choisis = PAYS_GEO.filter((g) => pays.includes(g.properties.name));
  const pts = { type: "FeatureCollection", features: [...choisis, ...villes.map((v) => ({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: v.c } }))] };
  const W = 860, H = 600;
  const proj = geoMercator();
  if (pts.features.length) proj.fitExtent([[120, 90], [W - 120, H - 90]], pts as never);
  else proj.fitExtent([[20, 20], [W - 20, H - 20]], { type: "FeatureCollection", features: PAYS_GEO } as never);
  if (villes.length === 1 && choisis.length === 0) proj.scale(1600).center(villes[0].c).translate([W / 2, H / 2]);
  const chemin = geoPath(proj);
  const xy = villes.map((v) => proj(v.c) as [number, number]);
  const p = progres(f, 12, Math.max(30, duree * 0.5));
  let route = "";
  if (trajet && xy.length >= 2) {
    const [a, b] = xy;
    const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 90;
    route = `M${a[0]} ${a[1]} Q${mx} ${my} ${b[0]} ${b[1]}`;
  }
  return (
    <Zone>
      <Autocollant style={{ width: W, height: H, overflow: "hidden", padding: 0, background: "#DDEEF0", scale: `${entree(f, fps)}`, rotate: "-0.8deg" }}>
        <svg width={W} height={H}>
          {PAYS_GEO.map((g, i) => {
            const on = choisis.includes(g);
            return <path key={i} d={chemin(g as never) ?? ""} fill={on ? video.marque.accent : "#F6F1E6"} fillOpacity={on ? 0.45 + 0.2 * p : 1} stroke={on ? TRAIT : "#A9A08F"} strokeWidth={on ? 2.5 : 1} />;
          })}
          {route ? <path d={route} stroke={TRAIT} strokeWidth={5} fill="none" strokeDasharray="14 12" pathLength={1000} strokeDashoffset={0} style={{ clipPath: `inset(0 ${100 - p * 100}% 0 0)` }} /> : null}
          {xy.map(([x, y], i) => (
            <g key={i} style={{ scale: `${entree(f, fps, 8 + i * 10)}`, transformOrigin: `${x}px ${y}px` }}>
              <circle cx={x} cy={y} r={13} fill={video.marque.accent2} stroke={TRAIT} strokeWidth={4} />
              <g style={{ translate: `${x + (x > W - 200 ? -200 : 22)}px ${y - 54}px` }}>
                <rect width={180} height={46} rx={12} fill="#fff" stroke={TRAIT} strokeWidth={3.5} />
                <text x={90} y={32} textAnchor="middle" fontFamily="Bricolage Grotesque" fontWeight={800} fontSize={27} fill={TRAIT}>{villes[i].nom}</text>
              </g>
            </g>
          ))}
        </svg>
      </Autocollant>
    </Zone>
  );
};

/* ───────── fin : logo, lien, stores ───────── */
const Badge: React.FC<{ haut: string; bas: string }> = ({ haut, bas }) => (
  <div style={{ background: "#111", color: "#fff", borderRadius: 14, padding: "10px 22px", border: `3px solid ${TRAIT}`, fontFamily: POLICE, lineHeight: 1.05 }}>
    <div style={{ fontSize: 18, opacity: 0.8 }}>{haut}</div>
    <div style={{ fontSize: 32, fontWeight: 800 }}>{bas}</div>
  </div>
);
const Fin: React.FC<BlocProps> = ({ arg, video }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = video.marque;
  const en = (video as { meta?: { langue?: string } }).meta?.langue === "en";
  return (
    <Zone>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, scale: `${entree(f, fps, 0, 10)}` }}>
          <Img src={staticFile(m.logo)} style={{ width: 130, height: 130, borderRadius: 32, border: `4px solid ${TRAIT}`, boxShadow: `6px 6px 0 ${TRAIT}` }} />
          <div style={{ fontFamily: POLICE, fontWeight: 800, fontSize: 104, color: TRAIT }}>{m.nom}</div>
        </div>
        <div style={{ background: m.encre, color: "#fff", fontFamily: POLICE_MONO, fontSize: 40, padding: "12px 28px", borderRadius: 16, border: `4px solid ${TRAIT}`, scale: `${entree(f, fps, 8)}`, rotate: "-2deg" }}>{m.url}</div>
        {(m.stores.appstore || m.stores.playstore) ? (
          <div style={{ display: "flex", gap: 18, scale: `${entree(f, fps, 14)}` }}>
            {m.stores.appstore ? (en ? <Badge haut="Download on the" bas="App Store" /> : <Badge haut="Télécharger dans" bas="l'App Store" />) : null}
            {m.stores.playstore ? (en ? <Badge haut="Get it on" bas="Google Play" /> : <Badge haut="Disponible sur" bas="Google Play" />) : null}
          </div>
        ) : null}
        {arg ? (
          <Autocollant style={{ padding: "18px 28px", maxWidth: 760, rotate: "2deg", scale: `${entree(f, fps, 22)}`, display: "flex", gap: 16, alignItems: "center" }}>
            <div style={{ fontSize: 46 }}>➜</div>
            <div style={{ fontFamily: POLICE, fontWeight: 700, fontSize: 42, color: TRAIT, lineHeight: 1.1 }}>{arg}</div>
          </Autocollant>
        ) : null}
      </div>
    </Zone>
  );
};

export const BLOCS: Record<string, React.FC<BlocProps>> = {
  ecran: Ecran,
  texte: Texte,
  liste: Liste,
  prix: Prix,
  calcul: Calcul,
  jauge: Jauge,
  comparaison: Comparaison,
  calendrier: Calendrier,
  photo: Photo,
  telephone: Telephone,
  notification: Notification,
  citation: Citation,
  carte: Carte,
  fin: Fin,
};
