import { gerer, json } from "@/lib/api";
import { valider } from "@/lib/usine";

export const POST = gerer(async (req: Request) => {
  const { texte } = await req.json();
  return json(await valider(String(texte ?? "")));
});
