"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Clapperboard } from "lucide-react";
import { api } from "./api";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogFooter } from "./ui/dialog";
import { Champ, Select } from "./ui/input";

export const MOTEURS = [
  { id: "defaut", label: "Selon cles.txt (ElevenLabs par défaut)" },
  { id: "elevenlabs", label: "ElevenLabs" },
  { id: "gemini", label: "Gemini (10 répliques / jour en gratuit)" },
  { id: "hors-ligne", label: "Sans voix (hors ligne, pour tester)" },
];

export const ChoixFormats = ({ formats, setFormats }: { formats: string[]; setFormats: (f: string[]) => void }) => (
  <div className="flex flex-wrap gap-2">
    {[
      { id: "9x16", l: "9:16", d: "TikTok, Reels, statuts" },
      { id: "1x1", l: "1:1", d: "Instagram, LinkedIn" },
      { id: "16x9", l: "16:9", d: "YouTube, X" },
    ].map((f) => {
      const actif = formats.includes(f.id);
      return (
        <button
          key={f.id}
          type="button"
          onClick={() => setFormats(actif ? formats.filter((x) => x !== f.id) : [...formats, f.id])}
          className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${actif ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted"}`}
        >
          <div className="font-semibold">{f.l}</div>
          <div className="text-[11px] text-muted-foreground">{f.d}</div>
        </button>
      );
    })}
  </div>
);

export function DialogueLot({ ouvert, setOuvert, nombre, onLance }: { ouvert: boolean; setOuvert: (o: boolean) => void; nombre: number; onLance: (id: string) => void }) {
  const [formats, setFormats] = useState(["9x16", "1x1", "16x9"]);
  const [moteur, setMoteur] = useState("defaut");
  return (
    <Dialog open={ouvert} onOpenChange={setOuvert}>
      <DialogContent titre="Fabriquer tout le lot" description={`Les ${nombre} script(s) de scripts/a-faire/ sont fabriqués l'un après l'autre (lot.mjs), puis rangés dans faits/. Compte 2 à 3 minutes par format et par vidéo.`}>
        <Champ label="Formats"><ChoixFormats formats={formats} setFormats={setFormats} /></Champ>
        <Champ label="Voix"><Select value={moteur} onChange={(e) => setMoteur(e.target.value)}>{MOTEURS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</Select></Champ>
        {moteur === "hors-ligne" ? <p className="text-xs text-amber-800">Sans voix : les scripts restent dans a-faire/.</p> : null}
        <DialogFooter>
          <Button
            disabled={!formats.length || !nombre}
            onClick={async () => {
              try {
                const r = await api<{ tache: string }>("/api/taches", { corps: { action: "lot", formats, moteur } });
                toast.success("Lot ajouté à la file");
                setOuvert(false);
                onLance(r.tache);
              } catch (e) { toast.error((e as Error).message); }
            }}
          >
            <Clapperboard /> Lancer le lot
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
