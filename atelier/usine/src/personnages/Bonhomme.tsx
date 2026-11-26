import React from "react";
import { random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Expression, Pose } from "../types";

/**
 * Personnage « bonhomme » façon dessin animé simple (grosse tête, membres fins).
 * viewBox 300×700, pieds vers y=670. Un même dessin sert à tous les personnages :
 * seul le « style » change (peau, vêtements, coiffure, lunettes…).
 */
export type StylePerso = {
  peau: string;
  peauOmbre: string;
  haut: string;
  hautOmbre: string;
  bas: string;
  chaussure: string;
  semelle: string;
  coiffure: "degrade" | "foulard" | "casquette" | "afro";
  couleurCoiffure: string;
  couleurCoiffure2?: string;
  lunettes?: boolean;
  barbe?: boolean;
  robe?: boolean;
  montre?: boolean;
  boucles?: boolean;
};

const TRAIT = "#1E1A17";
const E = 4; // épaisseur du contour

// angles (épaule, coude) en degrés ; positif = vers l'extérieur du corps
const BRAS: Record<Pose, { centre: [number, number]; exterieur: [number, number] }> = {
  repos: { centre: [5, -4], exterieur: [5, -4] },
  explique: { centre: [24, -96], exterieur: [24, -96] },
  pointe: { centre: [132, 6], exterieur: [6, -4] },
  pouce: { centre: [24, -142], exterieur: [6, -4] },
  salut: { centre: [6, -4], exterieur: [150, 24] },
  reflechit: { centre: [16, -150], exterieur: [22, -104] },
};

const Bras: React.FC<{ s: StylePerso; epaule: number; coude: number; pouce?: boolean; montre?: boolean }> = ({ s, epaule, coude, pouce, montre }) => (
  <g style={{ rotate: `${epaule}deg`, transformOrigin: "0px 0px" }}>
    <line x1={0} y1={0} x2={0} y2={84} stroke={TRAIT} strokeWidth={20} strokeLinecap="round" />
    <line x1={0} y1={0} x2={0} y2={84} stroke={s.peau} strokeWidth={13} strokeLinecap="round" />
    <line x1={0} y1={-4} x2={0} y2={30} stroke={TRAIT} strokeWidth={31} strokeLinecap="round" />
    <line x1={0} y1={-4} x2={0} y2={30} stroke={s.haut} strokeWidth={24} strokeLinecap="round" />
    <g style={{ translate: "0px 84px" }}>
      <g style={{ rotate: `${coude}deg`, transformOrigin: "0px 0px" }}>
        <line x1={0} y1={0} x2={0} y2={76} stroke={TRAIT} strokeWidth={19} strokeLinecap="round" />
        <line x1={0} y1={0} x2={0} y2={76} stroke={s.peau} strokeWidth={12} strokeLinecap="round" />
        {montre ? <rect x={-9} y={58} width={18} height={10} rx={3} fill="#111" /> : null}
        <circle cx={0} cy={86} r={12} fill={s.peau} stroke={TRAIT} strokeWidth={E} />
        {pouce ? <rect x={-5} y={56} width={10} height={24} rx={5} fill={s.peau} stroke={TRAIT} strokeWidth={3} style={{ rotate: "180deg", transformOrigin: "0px 68px" }} /> : null}
      </g>
    </g>
  </g>
);

export type BonhommeProps = {
  style: StylePerso;
  cote: "gauche" | "droite"; // où il se tient à l'écran (il se tourne vers le centre)
  pose: Pose;
  posePrecedente: Pose;
  depuisPose: number; // image où la pose a changé
  expr: Expression;
  ouverture: number; // bouche 0..1 (0 quand il ne parle pas)
  ecoute: boolean; // l'autre parle : petits hochements
  graine: string;
};

export const Bonhomme: React.FC<BonhommeProps> = ({ style: s, cote, pose, posePrecedente, depuisPose, expr, ouverture: o, ecoute, graine }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = spring({ frame: f - depuisPose, fps, config: { damping: 14, stiffness: 130, mass: 0.7 } });
  const a = BRAS[posePrecedente];
  const b = BRAS[pose];
  const mix = (x: number, y: number) => x + (y - x) * t;
  const parle = o > 0.05;
  const agite = parle && (pose === "explique" || pose === "reflechit") ? Math.sin(f / 3.3) * 7 * o : 0;
  const vague = pose === "salut" ? Math.sin(f / 2.8) * 16 : 0;
  const centre: [number, number] = [mix(a.centre[0], b.centre[0]), mix(a.centre[1], b.centre[1]) + agite];
  const ext: [number, number] = [mix(a.exterieur[0], b.exterieur[0]), mix(a.exterieur[1], b.exterieur[1]) - agite + vague];
  // bras gauche à l'écran = bras « centre » si le perso est à droite
  const bg = cote === "droite" ? centre : ext;
  const bd = cote === "droite" ? ext : centre;

  const cycle = Math.round(fps * 3.4);
  const dec = Math.floor(random(`${graine}-${Math.floor(f / cycle)}`) * fps * 1.6);
  const tc = (f % cycle) - dec;
  const paup = tc >= 0 && tc < 5 ? [1, 0.4, 0.06, 0.4, 1][tc] : 1;

  const sec = f / fps;
  const teteRot = Math.sin(sec * 1.5 + (cote === "gauche" ? 1 : 0)) * 2.5 + (parle ? Math.sin(f / 4.4) * 3 * o : 0) + (ecoute ? Math.sin(sec * 2.2) * 2 : 0) + (cote === "gauche" ? 3 : -3);
  const rebond = parle ? -o * 5 : 0;
  const balance = Math.sin(sec * 1.2) * 1.4;
  const sourcils = expr === "surpris" ? -9 : expr === "serieux" ? 4 : 0;
  const regard = cote === "gauche" ? 3 : -3;

  const forme = random(`${graine}-v-${Math.floor(f / 3)}`);
  const hB = 3 + o * 22;
  const lB = (forme > 0.65 ? 18 : 28) + o * 4;

  return (
    <svg viewBox="0 0 300 700" style={{ overflow: "visible", width: "100%", height: "100%" }}>
      <ellipse cx={150} cy={672} rx={72} ry={9} fill="rgba(0,0,0,0.12)" />
      <g style={{ rotate: `${balance}deg`, transformOrigin: "150px 670px" }}>
        {/* jambes */}
        {s.robe ? (
          <>
            {[132, 168].map((x) => (
              <g key={x}>
                <line x1={x} y1={460} x2={x + (x < 150 ? -4 : 4)} y2={650} stroke={TRAIT} strokeWidth={17} strokeLinecap="round" />
                <line x1={x} y1={460} x2={x + (x < 150 ? -4 : 4)} y2={650} stroke={s.peau} strokeWidth={10} strokeLinecap="round" />
              </g>
            ))}
            <path d="M106 330 L194 330 L222 480 Q150 494 78 480 Z" fill={s.bas} stroke={TRAIT} strokeWidth={E} strokeLinejoin="round" />
            <path d="M92 440 Q150 452 208 440" stroke={s.hautOmbre} strokeWidth={6} fill="none" />
          </>
        ) : (
          [132, 168].map((x) => (
            <g key={x}>
              <line x1={x} y1={396} x2={x + (x < 150 ? -5 : 5)} y2={650} stroke={TRAIT} strokeWidth={26} strokeLinecap="round" />
              <line x1={x} y1={396} x2={x + (x < 150 ? -5 : 5)} y2={650} stroke={s.bas} strokeWidth={18} strokeLinecap="round" />
            </g>
          ))
        )}
        {/* chaussures */}
        {[122, 178].map((x) => (
          <g key={x} style={{ translate: `${x}px 660px`, scale: `${x < 150 ? -1 : 1} 1` }}>
            <path d="M-14 -8 Q6 -14 22 -4 Q30 2 28 8 L-16 8 Q-20 0 -14 -8 Z" fill={s.chaussure} stroke={TRAIT} strokeWidth={3.5} strokeLinejoin="round" />
            <rect x={-18} y={6} width={48} height={7} rx={3.5} fill={s.semelle} stroke={TRAIT} strokeWidth={3} />
          </g>
        ))}
        {/* torse */}
        <path d="M110 236 Q150 224 190 236 Q204 244 202 300 L198 410 Q150 418 102 410 L98 300 Q96 244 110 236 Z" fill={s.haut} stroke={TRAIT} strokeWidth={E} strokeLinejoin="round" />
        <path d="M112 380 Q150 392 188 380" stroke={s.hautOmbre} strokeWidth={5} fill="none" />
        {/* cou */}
        <rect x={140} y={196} width={20} height={40} rx={6} fill={s.peau} stroke={TRAIT} strokeWidth={E} />
        <path d="M130 238 Q150 252 170 238" stroke={s.hautOmbre} strokeWidth={6} fill="none" strokeLinecap="round" />
        {/* bras */}
        <g style={{ translate: "112px 252px" }}>
          <Bras s={s} epaule={bg[0]} coude={bg[1]} montre={s.montre} pouce={pose === "pouce" && cote === "droite"} />
        </g>
        <g style={{ translate: "188px 252px" }}>
          <g style={{ scale: "-1 1" }}>
            <Bras s={s} epaule={bd[0]} coude={bd[1]} pouce={pose === "pouce" && cote === "gauche"} />
          </g>
        </g>

        {/* tête */}
        <g style={{ rotate: `${teteRot}deg`, transformOrigin: "150px 200px", translate: `0px ${rebond}px` }}>
          {s.coiffure === "afro" ? <circle cx={150} cy={104} r={82} fill={s.couleurCoiffure} stroke={TRAIT} strokeWidth={E} /> : null}
          <circle cx={88} cy={140} r={12} fill={s.peau} stroke={TRAIT} strokeWidth={E} />
          <circle cx={212} cy={140} r={12} fill={s.peau} stroke={TRAIT} strokeWidth={E} />
          {s.boucles ? (
            <>
              <circle cx={88} cy={158} r={6} fill="#E8B530" stroke={TRAIT} strokeWidth={2.5} />
              <circle cx={212} cy={158} r={6} fill="#E8B530" stroke={TRAIT} strokeWidth={2.5} />
            </>
          ) : null}
          <ellipse cx={150} cy={134} rx={62} ry={70} fill={s.peau} stroke={TRAIT} strokeWidth={E} />
          <ellipse cx={150} cy={176} rx={42} ry={20} fill={s.peauOmbre} opacity={0.22} />

          {/* coiffures */}
          {s.coiffure === "degrade" ? (
            <>
              <path d="M90 128 C84 64 216 64 210 128 C204 104 186 90 150 90 C114 90 96 104 90 128 Z" fill={s.couleurCoiffure2 ?? "#3A302B"} />
              <path d="M98 108 C92 52 208 52 202 108 C196 94 180 86 150 86 C120 86 104 94 98 108 Z" fill={s.couleurCoiffure} stroke={TRAIT} strokeWidth={E} strokeLinejoin="round" />
              {[[118, 76], [140, 68], [162, 68], [184, 76], [128, 90], [152, 84], [176, 90]].map(([x, y], i) => (
                <path key={i} d={`M${x - 6} ${y} q6 -7 12 0`} stroke="#4A3F38" strokeWidth={3} fill="none" strokeLinecap="round" />
              ))}
            </>
          ) : null}
          {s.coiffure === "foulard" ? (
            <>
              <path d="M84 120 C78 40 222 40 216 120 C204 92 180 80 150 80 C120 80 96 92 84 120 Z" fill={s.couleurCoiffure} stroke={TRAIT} strokeWidth={E} strokeLinejoin="round" />
              <circle cx={176} cy={46} r={22} fill={s.couleurCoiffure} stroke={TRAIT} strokeWidth={E} />
              <path d="M96 96 Q150 70 204 96 M100 110 Q150 86 200 110" stroke={s.couleurCoiffure2 ?? "#F2C14E"} strokeWidth={5} fill="none" strokeLinecap="round" />
            </>
          ) : null}
          {s.coiffure === "casquette" ? (
            <>
              <path d="M88 112 C88 50 212 50 212 112 Z" fill={s.couleurCoiffure} stroke={TRAIT} strokeWidth={E} strokeLinejoin="round" />
              <path d={cote === "gauche" ? "M200 110 Q244 104 252 116 Q226 122 196 118 Z" : "M100 110 Q56 104 48 116 Q74 122 104 118 Z"} fill={s.couleurCoiffure} stroke={TRAIT} strokeWidth={E} strokeLinejoin="round" />
              <circle cx={150} cy={58} r={6} fill={s.couleurCoiffure2 ?? "#fff"} stroke={TRAIT} strokeWidth={2.5} />
            </>
          ) : null}

          {/* sourcils */}
          <g style={{ translate: `0px ${sourcils}px` }}>
            <path d="M114 110 Q128 103 142 108" stroke={TRAIT} strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d="M158 108 Q172 103 186 110" stroke={TRAIT} strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
          {/* yeux */}
          <g style={{ scale: `1 ${paup}`, transformOrigin: "150px 138px" }}>
            {[128, 172].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy={138} rx={11} ry={expr === "surpris" ? 14 : 12} fill="#fff" stroke={TRAIT} strokeWidth={2.5} />
                <circle cx={x + regard} cy={140} r={6.5} fill="#21120A" />
                <circle cx={x + regard + 2} cy={136} r={2.2} fill="#fff" />
              </g>
            ))}
          </g>
          {s.lunettes ? (
            <g>
              <rect x={106} y={121} width={44} height={35} rx={8} fill="rgba(255,255,255,0.08)" stroke="#111" strokeWidth={5.5} />
              <rect x={150} y={121} width={44} height={35} rx={8} fill="rgba(255,255,255,0.08)" stroke="#111" strokeWidth={5.5} />
              <path d="M106 130 L92 134 M194 130 L208 134" stroke="#111" strokeWidth={4.5} strokeLinecap="round" />
            </g>
          ) : null}
          {/* nez */}
          <path d="M150 150 Q144 164 146 168 Q150 172 156 168" stroke={s.peauOmbre} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          {/* bouche */}
          {o < 0.07 ? (
            expr === "surpris" ? (
              <ellipse cx={150} cy={186} rx={7} ry={9} fill="#3A1410" stroke={TRAIT} strokeWidth={3} />
            ) : (
              <path d={expr === "serieux" ? "M138 186 L162 186" : "M134 182 Q150 196 166 182"} stroke={TRAIT} strokeWidth={4} fill="none" strokeLinecap="round" />
            )
          ) : (
            <g>
              <path d={`M${150 - lB / 2} 182 Q150 ${182 + hB * 1.6} ${150 + lB / 2} 182 Q150 179 ${150 - lB / 2} 182 Z`} fill="#3A1410" stroke={TRAIT} strokeWidth={3} strokeLinejoin="round" />
              {o > 0.45 ? <ellipse cx={150} cy={182 + hB * 0.7} rx={lB / 4} ry={hB / 5} fill="#C9524A" /> : null}
            </g>
          )}
          {s.barbe ? (
            <>
              <path d="M134 174 Q150 166 166 174 Q150 171 134 174 Z" fill={s.couleurCoiffure} stroke={s.couleurCoiffure} strokeWidth={3} strokeLinejoin="round" />
              <path d="M140 200 Q150 218 160 200 Q150 205 140 200 Z" fill={s.couleurCoiffure} style={{ translate: `0px ${o * 6}px` }} />
            </>
          ) : null}
        </g>
      </g>
    </svg>
  );
};
