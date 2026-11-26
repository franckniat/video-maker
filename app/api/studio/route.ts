import { gerer, json } from "@/lib/api";
import { arreterStudio, demarrerStudio, etatStudio } from "@/lib/studio";

export const dynamic = "force-dynamic";
export const GET = gerer(async () => json(etatStudio()));
export const POST = gerer(async () => json(demarrerStudio()));
export const DELETE = gerer(async () => json(arreterStudio()));
