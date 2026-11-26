import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Pose, Video as VideoT } from "./types";
import { CANEVAS, disposition } from "./disposition";
import { Etiquette, Fond, Pastille } from "./habillage";
import { BLOCS, fabriqueQuand } from "./blocs/Blocs";
import { Bonhomme } from "./personnages/Bonhomme";
import { PERSONNAGES } from "./personnages/catalogue";
import "./polices";

const Perso: React.FC<{ video: VideoT; id: string; cote: "gauche" | "droite" }> = ({ video, id, cote }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const d = disposition(useVideoConfig().width, useVideoConfig().height);
  const place = cote === "droite" && !video.personnages.gauche ? d.solo : d[cote];
  const style = PERSONNAGES[id]?.style ?? PERSONNAGES.franck.style;
  const siennes = video.repliques.filter((r) => r.qui === id);
  // pose = celle de sa dernière réplique commencée ; « repos » 1,5 s après la fin
  let pose: Pose = "repos";
  let prec: Pose = "repos";
  let depuis = -100;
  let expr = siennes[0]?.expr ?? "neutre";
  for (const r of siennes) {
    if (t >= r.d - 0.15) {
      prec = pose;
      pose = r.pose;
      depuis = Math.round((r.d - 0.15) * fps);
      expr = r.expr;
      if (t > r.f + 1.5 && r.pose !== "repos") {
        prec = r.pose;
        pose = "repos";
        depuis = Math.round((r.f + 1.5) * fps);
      }
    }
  }
  const enCours = siennes.find((r) => t >= r.d && t <= r.f);
  const o = enCours ? video.bouche[f] ?? 0 : 0;
  const autreParle = !enCours && video.repliques.some((r) => r.qui !== id && t >= r.d && t <= r.f);
  const w = (place.h * 300) / 700;
  const entree = interpolate(f, [cote === "droite" ? 0 : 8, cote === "droite" ? 14 : 22], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: place.x - w / 2, top: place.pied - place.h * (670 / 700), width: w, height: place.h, translate: `0px ${entree * 60}px`, opacity: 1 - entree }}>
      <Bonhomme style={style} cote={cote} pose={pose} posePrecedente={prec} depuisPose={depuis} expr={expr} ouverture={o} ecoute={autreParle} graine={id} />
    </div>
  );
};

export const VideoExplicative: React.FC<{ video: VideoT }> = ({ video }) => {
  const { width, height, fps } = useVideoConfig();
  const f = useCurrentFrame();
  const d = disposition(width, height);
  const echelle = Math.min(d.zone.w / CANEVAS.w, d.zone.h / CANEVAS.h);
  const t = f / fps;
  // étiquette courante
  let titre: string | undefined;
  let depuisTitre = 0;
  for (const p of video.plans) {
    if (t >= p.d && p.titre !== undefined) {
      if (p.titre !== titre) depuisTitre = Math.round(p.d * fps);
      titre = p.titre;
    }
  }
  const fondu = interpolate(f, [0, 8], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fondu }}>
      <Fond marque={video.marque} d={d} />
      <div style={{ position: "absolute", left: d.zone.x + (d.zone.w - CANEVAS.w * echelle) / 2, top: d.zone.y + (d.zone.h - CANEVAS.h * echelle) / 2, width: CANEVAS.w, height: CANEVAS.h, scale: `${echelle}`, transformOrigin: "0 0" }}>
        {video.plans.map((p, i) => {
          if (!p.bloc) return null;
          const Bloc = BLOCS[p.bloc.type];
          if (!Bloc) return null;
          const from = Math.round(p.d * fps);
          const duree = Math.max(1, Math.round(p.f * fps) - from);
          return (
            <Sequence key={i} name={`${i + 1}. ${p.bloc.type}`} from={from} durationInFrames={duree} layout="none">
              <AbsoluteFill>
                <Bloc arg={p.bloc.arg} video={video} plan={p} duree={duree} quand={fabriqueQuand(video, p, fps)} />
              </AbsoluteFill>
            </Sequence>
          );
        })}
        {titre ? <Etiquette key={titre} texte={titre} marque={video.marque} depuis={depuisTitre} /> : null}
      </div>
      {video.personnages.gauche ? <Perso video={video} id={video.personnages.gauche} cote="gauche" /> : null}
      <Perso video={video} id={video.personnages.droite} cote="droite" />
      <Pastille video={video} d={d} />
      {video.audio.voix ? <Audio src={staticFile(video.audio.voix)} /> : null}
      {video.audio.musique ? <Audio src={staticFile(video.audio.musique)} volume={0.55} /> : null}
      {video.audio.sfx ? <Audio src={staticFile(video.audio.sfx)} volume={0.7} /> : null}
    </AbsoluteFill>
  );
};
