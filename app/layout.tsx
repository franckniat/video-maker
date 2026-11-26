import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import { Toaster } from "sonner";
import { BarreLaterale } from "@/components/barre-laterale";

export const metadata: Metadata = {
  title: "video-maker",
  description: "Pilote de l'usine à vidéos explicatives",
  icons: { icon: "/icone.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen">
        <div className="flex min-h-screen">
          <BarreLaterale />
          <main className="papier min-w-0 flex-1">
            <div className="mx-auto max-w-7xl px-6 py-8 lg:px-10">{children}</div>
          </main>
        </div>
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
