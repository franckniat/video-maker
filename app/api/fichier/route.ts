import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { gerer, json } from "@/lib/api";
import { DONNEES, chemins, dans } from "@/lib/config";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  ".mp4": "video/mp4", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".svg": "image/svg+xml", ".wav": "audio/wav", ".mp3": "audio/mpeg", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".ico": "image/x-icon",
};

const racine = (r: string) => {
  const c = chemins();
  const m: Record<string, string> = { projets: c.projets, exports: c.exports, rendu: c.rendu, apercus: path.join(DONNEES, "apercus"), personnages: path.join(DONNEES, "personnages") };
  if (!m[r]) throw new Error("Racine inconnue");
  return m[r];
};

/** Sert un fichier de l'usine (images, vidéos avec lecture partielle « Range », sons). */
export const GET = gerer(async (req: Request) => {
  const u = new URL(req.url);
  const f = dans(racine(u.searchParams.get("racine") || ""), u.searchParams.get("chemin") || "");
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return json({ erreur: "Fichier introuvable" }, 404);
  const taille = fs.statSync(f).size;
  const type = TYPES[path.extname(f).toLowerCase()] ?? "application/octet-stream";
  const entetes: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "no-cache" };
  if (u.searchParams.get("telecharger")) entetes["Content-Disposition"] = `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(f))}`;
  const plage = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (plage) {
    const debut = plage[1] ? Number(plage[1]) : Math.max(0, taille - Number(plage[2]));
    const fin = plage[1] && plage[2] ? Math.min(Number(plage[2]), taille - 1) : taille - 1;
    if (debut >= taille) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${taille}` } });
    const flux = Readable.toWeb(fs.createReadStream(f, { start: debut, end: fin })) as ReadableStream;
    return new Response(flux, { status: 206, headers: { ...entetes, "Content-Range": `bytes ${debut}-${fin}/${taille}`, "Content-Length": String(fin - debut + 1) } });
  }
  const flux = Readable.toWeb(fs.createReadStream(f)) as ReadableStream;
  return new Response(flux, { headers: { ...entetes, "Content-Length": String(taille) } });
});
