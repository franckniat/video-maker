import React from "react";
import { AbsoluteFill, Composition, Img, staticFile, type CalculateMetadataFunction } from "remotion";
import { VideoExplicative } from "./Video";
import type { Video } from "./types";
import apercu from "./apercu.json";

// La vidéo affichée dans le Studio = la dernière préparée (src/apercu.json).
// Au rendu, outils/video.mjs passe la vidéo voulue en « inputProps ».
type Props = { video: Video };
const meta: CalculateMetadataFunction<Props> = ({ props }) => ({
  durationInFrames: Math.max(30, Math.ceil(props.video.duree * props.video.fps)),
  fps: props.video.fps,
});

const Planche: React.FC<{ images: string[]; colonnes: number }> = ({ images, colonnes }) => (
  <AbsoluteFill style={{ background: "#222", display: "grid", gridTemplateColumns: `repeat(${colonnes}, 1fr)`, gap: 8, padding: 8 }}>
    {images.map((src) => (
      <Img key={src} src={staticFile(src)} style={{ width: "100%" }} />
    ))}
  </AbsoluteFill>
);

const video = apercu as unknown as Video;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Video-9x16" component={VideoExplicative} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{ video }} calculateMetadata={meta} />
    <Composition id="Video-1x1" component={VideoExplicative} width={1080} height={1080} fps={30} durationInFrames={300} defaultProps={{ video }} calculateMetadata={meta} />
    <Composition id="Video-16x9" component={VideoExplicative} width={1920} height={1080} fps={30} durationInFrames={300} defaultProps={{ video }} calculateMetadata={meta} />
    <Composition
      id="Planche"
      component={Planche}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={1}
      defaultProps={{ images: [] as string[], colonnes: 6 }}
      calculateMetadata={({ props }) => ({ height: Math.ceil(props.images.length / props.colonnes) * Math.round(((1920 - 8) / props.colonnes - 8) * (16 / 9) + 8) + 8 })}
    />
  </>
);
