import { NextResponse } from "next/server";
import { nettoyer } from "./cles";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Enveloppe un gestionnaire : toute erreur devient { erreur } (sans clé API). */
export const gerer =
  <A extends unknown[]>(fn: (...a: A) => Promise<Response> | Response) =>
  async (...a: A) => {
    try {
      return await fn(...a);
    } catch (e) {
      return json({ erreur: nettoyer((e as Error).message || String(e)) }, 400);
    }
  };

export type Ctx<P> = { params: Promise<P> };
