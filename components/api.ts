"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Appel JSON vers l'API locale ; lève une erreur lisible. */
export const api = async <T = unknown,>(url: string, opts: { method?: string; corps?: unknown; form?: FormData } = {}): Promise<T> => {
  const r = await fetch(url, {
    method: opts.method ?? (opts.corps || opts.form ? "POST" : "GET"),
    headers: opts.form ? undefined : { "Content-Type": "application/json" },
    body: opts.form ?? (opts.corps !== undefined ? JSON.stringify(opts.corps) : undefined),
    cache: "no-store",
  });
  const type = r.headers.get("content-type") || "";
  const j = type.includes("json") ? await r.json() : null;
  if (!r.ok || (j && j.erreur)) throw new Error(j?.erreur || `Erreur ${r.status}`);
  return j as T;
};

/** Lecture d'une URL, avec rechargement manuel et rafraîchissement périodique facultatif. */
export const useApi = <T,>(url: string | null, intervalle?: number) => {
  const [data, setData] = useState<T | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [charge, setCharge] = useState(true);
  const urlRef = useRef(url);
  urlRef.current = url;
  const recharger = useCallback(async () => {
    if (!urlRef.current) return;
    try {
      const d = await api<T>(urlRef.current);
      setData(d);
      setErreur(null);
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setCharge(false);
    }
  }, []);
  useEffect(() => {
    setCharge(true);
    void recharger();
    if (!intervalle) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") void recharger(); }, intervalle);
    return () => clearInterval(t);
  }, [url, intervalle, recharger]);
  return { data, erreur, charge, recharger, setData };
};

export const copier = async (texte: string) => {
  try {
    await navigator.clipboard.writeText(texte);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = texte;
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
};
