import fs from "node:fs";
import path from "node:path";
import { gerer, json, type Ctx } from "@/lib/api";
import { chemins, dans, nomSur } from "@/lib/config";
import { listerCaptures } from "@/lib/usine";

export const dynamic = "force-dynamic";
const IMAGE = /\.(png|jpe?g|webp)$/i;
const sousDossier = (d: unknown) => (d === "photos" ? "photos" : "captures");
/** Noms simples, en minuscules, sans espaces (comme dans les scripts). */
const propre = (n: string) => {
  const ext = path.extname(n).toLowerCase();
  const base = path.basename(n, path.extname(n)).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-|-$/g, "");
  return nomSur(`${base || "image"}${ext}`);
};

export const GET = gerer(async (_req: Request, ctx: Ctx<{ appli: string }>) => {
  const { appli } = await ctx.params;
  return json({ captures: listerCaptures(appli) });
});

export const POST = gerer(async (req: Request, ctx: Ctx<{ appli: string }>) => {
  const { appli } = await ctx.params;
  const form = await req.formData();
  const d = dans(chemins().projets, appli, "captures");
  fs.mkdirSync(d, { recursive: true });
  const ajoutees: string[] = [];
  for (const f of form.getAll("fichiers")) {
    if (!(f instanceof File)) continue;
    if (!IMAGE.test(f.name)) throw new Error(`${f.name} : PNG, JPG ou WEBP seulement`);
    const nom = propre(f.name);
    fs.writeFileSync(path.join(d, nom), Buffer.from(await f.arrayBuffer()));
    ajoutees.push(nom);
  }
  return json({ ok: true, ajoutees });
});

export const PATCH = gerer(async (req: Request, ctx: Ctx<{ appli: string }>) => {
  const { appli } = await ctx.params;
  const b = await req.json();
  const sous = sousDossier(b.dossier);
  const ancien = dans(chemins().projets, appli, sous, nomSur(b.ancien));
  let nouveauNom = propre(b.nouveau);
  if (!path.extname(nouveauNom)) nouveauNom += path.extname(ancien);
  if (!IMAGE.test(nouveauNom)) throw new Error("Le nom doit finir par .png, .jpg ou .webp");
  const nouveau = dans(chemins().projets, appli, sous, nouveauNom);
  if (!fs.existsSync(ancien)) throw new Error("Image introuvable");
  if (fs.existsSync(nouveau)) throw new Error(`« ${nouveauNom} » existe déjà`);
  fs.renameSync(ancien, nouveau);
  return json({ ok: true, nom: nouveauNom });
});

export const DELETE = gerer(async (req: Request, ctx: Ctx<{ appli: string }>) => {
  const { appli } = await ctx.params;
  const u = new URL(req.url);
  const f = dans(chemins().projets, appli, sousDossier(u.searchParams.get("dossier")), nomSur(u.searchParams.get("nom") || ""));
  fs.rmSync(f);
  return json({ ok: true });
});
