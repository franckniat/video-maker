import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  turbopack: {
    // Application locale : l'accès dynamique aux dossiers de l'usine est voulu (pas de déploiement en ligne).
    ignoreIssue: [{ path: "**/lib/**", title: /Dynamic filesystem access/ }],
  },
};

export default nextConfig;
