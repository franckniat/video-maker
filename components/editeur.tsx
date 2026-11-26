"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from "@codemirror/language";
import { Tag } from "@lezer/highlight";
import { lintGutter, setDiagnostics, type Diagnostic } from "@codemirror/lint";

/* ── Langage des scripts de l'usine ── */
const T = {
  separateur: Tag.define(), enteteCle: Tag.define(), entete: Tag.define(), bloc: Tag.define(), blocArg: Tag.define(),
  nom: Tag.define(), pose: Tag.define(), texte: Tag.define(), nombre: Tag.define(), commentaire: Tag.define(), image: Tag.define(),
};
type Etat = { entete: 0 | 1 | 2; mode: "" | "bloc" | "texte" | "cle" };

const langage = StreamLanguage.define<Etat>({
  name: "script-usine",
  startState: () => ({ entete: 0, mode: "" }),
  copyState: (s) => ({ ...s }),
  token(stream, s) {
    if (stream.sol()) {
      s.mode = "";
      if (stream.match(/^---\s*$/)) {
        s.entete = s.entete === 0 ? 1 : 2;
        return "separateur";
      }
      if (s.entete === 1) {
        if (stream.match(/^\s*[A-Za-zéè_]+\s*:/)) { s.mode = "cle"; return "enteteCle"; }
        stream.skipToEnd();
        return "entete";
      }
      if (stream.match(/^\s*(#|\/\/).*/)) return "commentaire";
      if (stream.match(/^\s*\[[^\]]+\]/)) { s.mode = "bloc"; return "bloc"; }
      if (stream.match(/^\s*[A-Za-zÀ-ÿ][\wÀ-ÿ-]*(?=\s*(\([^)]*\))?\s*:)/)) { s.mode = "texte"; return "nom"; }
    }
    if (s.mode === "cle") { stream.skipToEnd(); return "entete"; }
    if (s.mode === "texte" && stream.match(/^\s*\([^)]*\)/)) return "pose";
    if (stream.eatSpace()) return s.mode === "bloc" ? "blocArg" : s.mode === "texte" ? "texte" : null;
    if (stream.match(/^\{[^|}]*\|[^}]*\}/)) return "nombre";
    if (s.mode === "bloc" && stream.match(/^[^\s|{]+\.(png|jpe?g|webp)(#[\d.,]+)?/i)) return "image";
    stream.next();
    while (!stream.eol() && !/[{\s]/.test(stream.peek() ?? "")) stream.next();
    return s.mode === "bloc" ? "blocArg" : s.mode === "texte" ? "texte" : null;
  },
  tokenTable: {
    separateur: T.separateur, enteteCle: T.enteteCle, entete: T.entete, bloc: T.bloc, blocArg: T.blocArg,
    nom: T.nom, pose: T.pose, texte: T.texte, nombre: T.nombre, commentaire: T.commentaire, image: T.image,
  },
});

const style = HighlightStyle.define([
  { tag: T.separateur, class: "tok-separateur" },
  { tag: T.enteteCle, class: "tok-entete-cle" },
  { tag: T.entete, class: "tok-entete" },
  { tag: T.bloc, class: "tok-bloc" },
  { tag: T.blocArg, class: "tok-bloc-arg" },
  { tag: T.nom, class: "tok-nom" },
  { tag: T.pose, class: "tok-pose" },
  { tag: T.texte, class: "tok-texte" },
  { tag: T.nombre, class: "tok-nombre" },
  { tag: T.commentaire, class: "tok-commentaire" },
  { tag: T.image, class: "tok-image" },
]);

export type EditeurAPI = {
  /** Insère des lignes après la ligne du curseur (ou remplace la ligne si elle est vide). */
  insererLignes: (texte: string) => void;
  allerLigne: (n: number) => void;
  valeur: () => string;
  remplacer: (texte: string) => void;
};

export type Marque = { ligne?: number; message: string; niveau: "error" | "warning" };

export const Editeur = forwardRef<EditeurAPI, { valeur: string; onChange: (v: string) => void; onSauver?: () => void; marques: Marque[] }>(function Editeur({ valeur, onChange, onSauver, marques }, ref) {
  const hote = useRef<HTMLDivElement>(null);
  const vue = useRef<EditorView | null>(null);
  const cb = useRef({ onChange, onSauver });
  cb.current = { onChange, onSauver };

  useEffect(() => {
    if (!hote.current) return;
    const v = new EditorView({
      parent: hote.current,
      state: EditorState.create({
        doc: valeur,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          drawSelection(),
          history(),
          lintGutter(),
          EditorView.lineWrapping,
          placeholder("---\nappli: ma-tontine\ntitre: …\n---"),
          langage,
          syntaxHighlighting(style),
          keymap.of([
            { key: "Mod-s", preventDefault: true, run: () => { cb.current.onSauver?.(); return true; } },
            indentWithTab,
            ...defaultKeymap,
            ...historyKeymap,
          ]),
          EditorView.updateListener.of((u) => { if (u.docChanged) cb.current.onChange(u.state.doc.toString()); }),
        ],
      }),
    });
    vue.current = v;
    return () => v.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // marques du validateur → soulignés + gouttière
  useEffect(() => {
    const v = vue.current;
    if (!v) return;
    const doc = v.state.doc;
    const diags: Diagnostic[] = marques
      .filter((m) => m.ligne && m.ligne <= doc.lines)
      .map((m) => {
        const l = doc.line(m.ligne!);
        return { from: l.from, to: Math.max(l.from, l.to), severity: m.niveau, message: m.message };
      });
    v.dispatch(setDiagnostics(v.state, diags));
  }, [marques]);

  useImperativeHandle(ref, () => ({
    insererLignes(texte) {
      const v = vue.current;
      if (!v) return;
      const pos = v.state.selection.main.head;
      const ligne = v.state.doc.lineAt(pos);
      const vide = ligne.text.trim() === "";
      const from = vide ? ligne.from : ligne.to;
      const to = vide ? ligne.to : ligne.to;
      const ins = vide ? texte : `\n${texte}`;
      v.dispatch({ changes: { from, to, insert: ins }, selection: { anchor: from + ins.length }, scrollIntoView: true });
      setTimeout(() => v.focus(), 30);
    },
    allerLigne(n) {
      const v = vue.current;
      if (!v) return;
      const l = v.state.doc.line(Math.max(1, Math.min(n, v.state.doc.lines)));
      v.dispatch({ selection: { anchor: l.from, head: l.to }, scrollIntoView: true });
      v.focus();
    },
    valeur: () => vue.current?.state.doc.toString() ?? "",
    remplacer(texte) {
      const v = vue.current;
      if (!v) return;
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: texte } });
    },
  }));

  return <div ref={hote} className="h-full min-h-[480px] overflow-hidden rounded-b-xl" />;
});
