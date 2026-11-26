import { gerer, json } from "@/lib/api";
import { verifierDossier } from "@/lib/config";

export const POST = gerer(async (req: Request) => {
  const { dossier } = await req.json();
  return json(verifierDossier(String(dossier || "")));
});
