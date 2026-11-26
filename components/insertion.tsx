"use client";
import { useState } from "react";
import { MessageSquarePlus, Plus } from "lucide-react";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogFooter } from "./ui/dialog";
import { Champ, Input, Select, Textarea } from "./ui/input";

type TypeChamp = "texte" | "long" | "image" | "select" | "items" | "personnage" | "pose" | "expression";
type ChampDef = { id: string; label: string; type?: TypeChamp; options?: string[]; aide?: string; defaut?: string; place?: string };
type BlocDef = { id: string; label: string; aide: string; champs: ChampDef[]; construire: (v: Record<string, string>) => string };

const liste = (s: string) =>
  s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => (/^(✗|x |X |- )/.test(l) ? `✗ ${l.replace(/^(✗|x |X |- )\s*/, "")}` : `✓ ${l.replace(/^✓\s*/, "")}`)).join(" | ");
const note = (n?: string) => (n?.trim() ? ` — ${n.trim()}` : "");

export const BLOCS_DEF: BlocDef[] = [
  { id: "etiquette", label: "Étiquette", aide: "Titre incliné en haut ; il reste jusqu'à la prochaine étiquette.", champs: [{ id: "t", label: "Titre court", place: "Taxi : combien par mois ?" }], construire: (v) => `[etiquette] ${v.t}` },
  { id: "texte", label: "Texte", aide: "Grande phrase sur autocollant.", champs: [{ id: "t", label: "Phrase forte", place: "Ton argent ne disparaît pas." }, { id: "n", label: "Petite note (facultatif)", place: "il part en petites dépenses" }], construire: (v) => `[texte] ${v.t}${note(v.n)}` },
  { id: "liste", label: "Liste", aide: "2 à 6 lignes cochées ou barrées, une par une. Chaque mot doit être prononcé dans la réplique.", champs: [{ id: "i", label: "Éléments (un par ligne ; commence par « x » pour barrer)", type: "items", place: "Ghana\nNigeria\nx Maroc" }], construire: (v) => `[liste] ${liste(v.i)}` },
  { id: "prix", label: "Prix", aide: "Montant qui défile.", champs: [{ id: "m", label: "Montant", place: "270 000 FCFA" }, { id: "n", label: "Note (facultatif)", place: "aller-retour" }], construire: (v) => `[prix] ${v.m}${note(v.n)}` },
  {
    id: "calcul", label: "Calcul", aide: "Opération posée.",
    champs: [{ id: "a", label: "Premier nombre", place: "1 500 F" }, { id: "op", label: "Opération", type: "select", options: ["×", "+", "−", "÷"], defaut: "×" }, { id: "b", label: "Second nombre", place: "22 jours" }, { id: "r", label: "Résultat", place: "33 000 F" }],
    construire: (v) => `[calcul] ${v.a} ${v.op || "×"} ${v.b} = ${v.r}`,
  },
  { id: "jauge", label: "Jauge", aide: "Barre qui se remplit.", champs: [{ id: "l", label: "Libellé", place: "Alimentation" }, { id: "p", label: "Pourcentage", place: "80" }, { id: "n", label: "Note (facultatif)", place: "plafond : 40 000 F" }], construire: (v) => `[jauge] ${v.l} ${String(v.p).replace(/\s*%$/, "")} %${note(v.n)}` },
  { id: "comparaison", label: "Comparaison", aide: "Deux colonnes et l'écart en %.", champs: [{ id: "a", label: "Gauche (libellé + valeur)", place: "Septembre 52 000 F" }, { id: "b", label: "Droite (libellé + valeur)", place: "Octobre 44 000 F" }], construire: (v) => `[comparaison] ${v.a} / ${v.b}` },
  { id: "calendrier", label: "Calendrier", aide: "Mois surlignés.", champs: [{ id: "a", label: "De", place: "juin" }, { id: "b", label: "À", place: "septembre" }, { id: "n", label: "Note (facultatif)", place: "saison sèche" }], construire: (v) => `[calendrier] ${v.a} -> ${v.b}${note(v.n)}` },
  {
    id: "photo", label: "Photo", aide: "Polaroïd (jusqu'à 3).",
    champs: [{ id: "i1", label: "Image 1", type: "image" }, { id: "l1", label: "Légende 1", place: "Douala, 7 h 30" }, { id: "i2", label: "Image 2 (facultatif)", type: "image" }, { id: "l2", label: "Légende 2" }, { id: "i3", label: "Image 3 (facultatif)", type: "image" }, { id: "l3", label: "Légende 3" }],
    construire: (v) => `[photo] ${[1, 2, 3].filter((k) => v[`i${k}`]).map((k) => `${v[`i${k}`]} ${v[`l${k}`] ?? ""}`.trim()).join(" | ")}`,
  },
  {
    id: "telephone", label: "Téléphone", aide: "Écran de l'appli : une capture, ou une liste (chaque mot prononcé dans la réplique).",
    champs: [{ id: "i", label: "Capture (laisser vide pour une liste)", type: "image" }, { id: "n", label: "Note sous la capture", place: "Tout est classé" }, { id: "l", label: "…ou liste (un élément par ligne)", type: "items", place: "Taxi 1 000 F\nBeignets 300 F" }],
    construire: (v) => (v.i ? `[telephone] ${v.i} ${v.n ?? ""}`.trim() : `[telephone] ${v.l.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).join(" | ")}`),
  },
  {
    id: "ecran", label: "Écran", aide: "Écran d'ordinateur (logiciels). Zoom facultatif vers un point (x %, y %).",
    champs: [{ id: "i", label: "Capture", type: "image" }, { id: "x", label: "Zoom : x %", place: "55" }, { id: "y", label: "Zoom : y %", place: "40" }, { id: "z", label: "Zoom : facteur", place: "1.5" }, { id: "n", label: "Note", place: "Restaurer en deux clics" }],
    construire: (v) => `[ecran] ${v.i}${v.x && v.y ? `#${v.x},${v.y},${v.z || "1.5"}` : ""} ${v.n ?? ""}`.trim(),
  },
  { id: "notification", label: "Notification", aide: "Notification qui tombe.", champs: [{ id: "a", label: "Titre (nom de l'appli)", place: "Wallo" }, { id: "m", label: "Message", place: "Tu as utilisé 80 % de ton budget" }], construire: (v) => `[notification] ${v.a} | ${v.m}` },
  { id: "citation", label: "Citation", aide: "Citation ou verset.", champs: [{ id: "t", label: "Texte", type: "long", place: "Ta parole est une lampe à mes pieds" }, { id: "r", label: "Référence", place: "Psaume 119:105" }], construire: (v) => `[citation] ${v.t}${note(v.r)}` },
  { id: "carte", label: "Carte", aide: "Trajet entre villes et pays surlignés (villes connues : usine/src/blocs/geo.ts).", champs: [{ id: "a", label: "Départ", place: "Douala" }, { id: "b", label: "Arrivée", place: "Kigali" }, { id: "p", label: "Pays surlignés (séparés par des virgules)", place: "Cameroun, Rwanda" }], construire: (v) => `[carte] ${v.a} -> ${v.b}${v.p ? ` | ${v.p}` : ""}` },
  { id: "fin", label: "Fin", aide: "Logo, lien, phrase de partage.", champs: [{ id: "t", label: "Phrase de partage", place: "Envoie ça à ton pote qui finit le mois à sec." }], construire: (v) => `[fin] ${v.t}` },
];

const REPLIQUE: BlocDef = {
  id: "replique", label: "Réplique", aide: "Nom (pose, expression): texte. Nombres : {affiché|prononcé}.",
  champs: [{ id: "qui", label: "Personnage", type: "personnage" }, { id: "pose", label: "Pose", type: "pose", defaut: "explique" }, { id: "expr", label: "Expression", type: "expression", defaut: "neutre" }, { id: "t", label: "Texte (2 phrases, 200 caractères max)", type: "long" }],
  construire: (v) => {
    const nom = (v.qui || "franck").charAt(0).toUpperCase() + (v.qui || "franck").slice(1);
    const mods = [v.pose || "explique", v.expr && v.expr !== "neutre" ? v.expr : ""].filter(Boolean).join(", ");
    return `${nom} (${mods}): ${v.t}`;
  },
};

type Props = {
  onInserer: (texte: string) => void;
  images: string[];
  personnages: { id: string; nom: string }[];
  poses: string[];
  expressions: string[];
  parleurs: string[];
};

export function BarreInsertion({ onInserer, images, personnages, poses, expressions, parleurs }: Props) {
  const [bloc, setBloc] = useState<BlocDef | null>(null);
  const [v, setV] = useState<Record<string, string>>({});
  const [nombre, setNombre] = useState({ aff: "", dit: "" });
  const ouvrir = (b: BlocDef) => {
    const init: Record<string, string> = {};
    for (const c of b.champs) if (c.defaut) init[c.id] = c.defaut;
    if (b.id === "replique") init.qui = parleurs[0] || "franck";
    setV(init);
    setNombre({ aff: "", dit: "" });
    setBloc(b);
  };
  const apercu = bloc ? bloc.construire(Object.fromEntries(bloc.champs.map((c) => [c.id, v[c.id] ?? ""]))) : "";
  const champ = (c: ChampDef) => {
    const val = v[c.id] ?? "";
    const set = (x: string) => setV({ ...v, [c.id]: x });
    switch (c.type) {
      case "long": return <Textarea value={val} onChange={(e) => set(e.target.value)} placeholder={c.place} rows={3} />;
      case "items": return <Textarea value={val} onChange={(e) => set(e.target.value)} placeholder={c.place} rows={4} className="font-mono text-xs" />;
      case "select": return <Select value={val} onChange={(e) => set(e.target.value)}>{c.options?.map((o) => <option key={o}>{o}</option>)}</Select>;
      case "image":
        return (
          <Select value={val} onChange={(e) => set(e.target.value)}>
            <option value="">{images.length ? "— choisir une image —" : "— aucune capture pour cette appli —"}</option>
            {images.map((i) => <option key={i} value={i}>{i}</option>)}
          </Select>
        );
      case "personnage":
        return (
          <Select value={val} onChange={(e) => set(e.target.value)}>
            {[...new Set([...parleurs, ...personnages.map((p) => p.id)])].map((id) => <option key={id} value={id}>{personnages.find((p) => p.id === id)?.nom ?? id}{parleurs.includes(id) ? " (dans ce script)" : ""}</option>)}
          </Select>
        );
      case "pose": return <Select value={val} onChange={(e) => set(e.target.value)}>{poses.map((p) => <option key={p}>{p}</option>)}</Select>;
      case "expression": return <Select value={val} onChange={(e) => set(e.target.value)}>{expressions.map((p) => <option key={p}>{p}</option>)}</Select>;
      default: return <Input value={val} onChange={(e) => set(e.target.value)} placeholder={c.place} />;
    }
  };
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-[#fbf7ef] px-3 py-2">
        <Button size="sm" className="h-7" onClick={() => ouvrir(REPLIQUE)}><MessageSquarePlus /> Réplique</Button>
        <span className="mx-1 h-5 w-px bg-border" />
        {BLOCS_DEF.map((b) => (
          <Button key={b.id} size="sm" variant="outline" className="h-7 px-2 text-xs" title={b.aide} onClick={() => ouvrir(b)}>
            <Plus className="!size-3" />{b.label}
          </Button>
        ))}
      </div>
      <Dialog open={!!bloc} onOpenChange={(o) => !o && setBloc(null)}>
        {bloc ? (
          <DialogContent titre={bloc.id === "replique" ? "Insérer une réplique" : `Insérer le bloc [${bloc.id}]`} description={bloc.aide} onCloseAutoFocus={(e) => e.preventDefault()}>
            <div className="grid gap-3 sm:grid-cols-2">
              {bloc.champs.map((c) => (
                <Champ key={c.id} label={c.label} className={["long", "items"].includes(c.type ?? "") || bloc.champs.length === 1 ? "sm:col-span-2" : ""}>{champ(c)}</Champ>
              ))}
            </div>
            {bloc.id === "replique" ? (
              <div className="rounded-lg border border-dashed border-border p-3">
                <div className="mb-2 text-xs font-medium text-muted-foreground">Ajouter un nombre affiché / prononcé</div>
                <div className="flex flex-wrap items-end gap-2">
                  <Input className="w-36" value={nombre.aff} onChange={(e) => setNombre({ ...nombre, aff: e.target.value })} placeholder="26 000 F" />
                  <Input className="flex-1" value={nombre.dit} onChange={(e) => setNombre({ ...nombre, dit: e.target.value })} placeholder="vingt-six mille francs" />
                  <Button size="sm" variant="outline" disabled={!nombre.aff || !nombre.dit} onClick={() => { setV({ ...v, t: `${(v.t ?? "").trimEnd()}${v.t ? " " : ""}{${nombre.aff}|${nombre.dit}}` }); setNombre({ aff: "", dit: "" }); }}>Ajouter</Button>
                </div>
              </div>
            ) : null}
            <pre className="whitespace-pre-wrap break-words rounded-md bg-muted p-2.5 font-mono text-xs">{apercu}</pre>
            <DialogFooter>
              <Button onClick={() => { onInserer(apercu); setBloc(null); }} disabled={!bloc.champs.some((c) => (v[c.id] ?? "").trim() && !c.defaut)}>Insérer</Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  );
}
