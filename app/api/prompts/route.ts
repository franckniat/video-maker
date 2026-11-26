import { gerer, json } from "@/lib/api";
import { fabriquerPrompt } from "@/lib/prompts";

export const POST = gerer(async (req: Request) => json({ prompt: fabriquerPrompt(await req.json()) }));
