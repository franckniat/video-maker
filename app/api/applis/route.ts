import fs from "node:fs";
import path from "node:path";
import { gerer, json } from "@/lib/api";
import { chemins, slugifier } from "@/lib/config";
import { listerApplis } from "@/lib/usine";

export const dynamic = "force-dynamic";

export const GET = gerer(async () => json({ applis: listerApplis() }));

/** Nouvelle appli : projets/<id>/marque.json + logo provisoire + captures/. */
export const POST = gerer(async (req: Request) => {
  const b = await req.json();
  const id = slugifier(String(b.id || b.nom || ""));
  if (!id) throw new Error("Donne un identifiant (ex. mon-appli)");
  const dossier = path.join(chemins().projets, id);
  if (fs.existsSync(dossier)) throw new Error(`Le dossier projets/${id} existe déjà`);
  const nom = String(b.nom || id);
  const accent = /^#[0-9a-f]{6}$/i.test(b.accent) ? b.accent : "#F7841E";
  fs.mkdirSync(path.join(dossier, "captures"), { recursive: true });
  const mrzLigne = (s: string) => s.toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9]+/g, "<").padEnd(44, "<").slice(0, 44);
  const marque = {
    nom,
    url: String(b.url || "").replace(/^https?:\/\//, "").replace(/\/$/, ""),
    accent,
    accent2: "#E5484D",
    encre: "#1B1A17",
    papier: "#F4EFE3",
    papierMotif: "#D8CEB8",
    logo: "logo.svg",
    stores: { appstore: false, playstore: false },
    mrz: `${mrzLigne(`P<CMR${nom}`)}\n${mrzLigne(String(b.url || nom))}`,
    hashtags: [`#${nom.replace(/\s+/g, "")}`, "#Cameroun", "#Douala"],
    musique: "calme",
    contexte: "",
  };
  fs.writeFileSync(path.join(dossier, "marque.json"), JSON.stringify(marque, null, 2) + "\n");
  const initiale = nom.trim().charAt(0).toUpperCase() || "A";
  fs.writeFileSync(
    path.join(dossier, "logo.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="${accent}"/><text x="50" y="68" text-anchor="middle" font-family="Arial, sans-serif" font-size="52" font-weight="700" fill="#fff">${initiale}</text></svg>\n`,
  );
  return json({ ok: true, id });
});
