"use client";
import * as React from "react";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export const DialogContent = ({ className, children, titre, description, ...p }: React.ComponentProps<typeof D.Content> & { titre: string; description?: React.ReactNode }) => (
  <D.Portal>
    <D.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
    <D.Content
      className={cn("fixed left-1/2 top-1/2 z-50 grid max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl", className)}
      {...p}
    >
      <div className="space-y-1">
        <D.Title className="font-display text-lg font-semibold">{titre}</D.Title>
        {description ? <D.Description className="text-sm text-muted-foreground">{description}</D.Description> : <D.Description className="sr-only">{titre}</D.Description>}
      </div>
      {children}
      <D.Close className="absolute right-4 top-4 rounded-sm opacity-60 hover:opacity-100" aria-label="Fermer">
        <X className="size-4" />
      </D.Close>
    </D.Content>
  </D.Portal>
);

export const DialogFooter = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn("flex flex-wrap justify-end gap-2 pt-2", className)} {...p} />;

/** Fenêtre de confirmation (suppression…). */
export const Confirmer = ({ ouvert, setOuvert, titre, message, action = "Supprimer", onConfirmer, danger = true }: { ouvert: boolean; setOuvert: (o: boolean) => void; titre: string; message: React.ReactNode; action?: string; onConfirmer: () => void | Promise<void>; danger?: boolean }) => (
  <Dialog open={ouvert} onOpenChange={setOuvert}>
    <DialogContent titre={titre} description={message}>
      <DialogFooter>
        <Button variant="outline" onClick={() => setOuvert(false)}>Annuler</Button>
        <Button variant={danger ? "destructive" : "default"} onClick={async () => { await onConfirmer(); setOuvert(false); }}>{action}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
