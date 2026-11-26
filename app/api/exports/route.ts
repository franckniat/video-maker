import { gerer, json } from "@/lib/api";
import { listerExports } from "@/lib/exports";

export const dynamic = "force-dynamic";
export const GET = gerer(async (req: Request) => json({ exports: listerExports(new URL(req.url).searchParams.get("appli") || undefined) }));
