import * as React from "react";
import { cn } from "@/lib/utils";

export const Card = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn("rounded-xl border border-border bg-card text-card-foreground shadow-xs", className)} {...p} />;
export const CardHeader = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn("flex flex-col gap-1 p-5 pb-3", className)} {...p} />;
export const CardTitle = ({ className, ...p }: React.HTMLAttributes<HTMLHeadingElement>) => <h3 className={cn("font-display text-base font-semibold leading-tight", className)} {...p} />;
export const CardDescription = ({ className, ...p }: React.HTMLAttributes<HTMLParagraphElement>) => <p className={cn("text-sm text-muted-foreground", className)} {...p} />;
export const CardContent = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn("p-5 pt-0", className)} {...p} />;

export const Badge = ({ className, ton = "neutre", ...p }: React.HTMLAttributes<HTMLSpanElement> & { ton?: "neutre" | "ok" | "attention" | "erreur" | "info" | "accent" }) => {
  const tons = {
    neutre: "bg-muted text-muted-foreground border-border",
    ok: "bg-emerald-50 text-emerald-800 border-emerald-200",
    attention: "bg-amber-50 text-amber-800 border-amber-200",
    erreur: "bg-red-50 text-red-700 border-red-200",
    info: "bg-sky-50 text-sky-800 border-sky-200",
    accent: "bg-primary/10 text-primary border-primary/20",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap [&_svg]:size-3", tons[ton], className)} {...p} />;
};

export const Progression = ({ valeur, className }: { valeur: number; className?: string }) => (
  <div className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}>
    <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.round(Math.max(0, Math.min(1, valeur)) * 100)}%` }} />
  </div>
);

export const Vide = ({ icone, titre, children }: { icone?: React.ReactNode; titre: string; children?: React.ReactNode }) => (
  <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border px-6 py-10 text-center">
    {icone ? <div className="text-muted-foreground [&_svg]:size-8">{icone}</div> : null}
    <p className="font-medium">{titre}</p>
    {children ? <div className="max-w-md text-sm text-muted-foreground">{children}</div> : null}
  </div>
);
