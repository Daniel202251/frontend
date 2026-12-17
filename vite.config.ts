import { gzipSync } from "node:zlib";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import copy from "./copy/src/en.json" with { type: "json" };

function bundleDiagnosticsPlugin(): Plugin {
  const routeGroups = [
    { name: "home", pattern: /(?:^|\/)(?:index|home)[^/]*\.js$/i, budgetKb: 350 },
    { name: "wallet", pattern: /wallet[^/]*\.js$/i, budgetKb: 250 },
    { name: "transaction", pattern: /(?:transaction|withdraw|tx)[^/]*\.js$/i, budgetKb: 300 },
  ];

  return {
    name: "mierkhat-bundle-diagnostics",
    apply: "build",
    generateBundle(_options, bundle) {
      const totals: Record<string, { rawBytes: number; gzipBytes: number; files: string[] }> = {
        home: { rawBytes: 0, gzipBytes: 0, files: [] },
        wallet: { rawBytes: 0, gzipBytes: 0, files: [] },
        transaction: { rawBytes: 0, gzipBytes: 0, files: [] },
      };

      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type !== "chunk") continue;
        const group = routeGroups.find((g) => g.pattern.test(fileName));
        if (!group) continue;
        const rawBytes = Buffer.byteLength(output.code, "utf8");
        const gzipBytes = gzipSync(output.code).byteLength;
        totals[group.name].rawBytes += rawBytes;
        totals[group.name].gzipBytes += gzipBytes;
        totals[group.name].files.push(fileName);
      }

      for (const group of routeGroups) {
        const entry = totals[group.name];
        const gzipKb = (entry.gzipBytes / 1024).toFixed(2);
        const rawKb = (entry.rawBytes / 1024).toFixed(2);
        console.info(
          `[bundle-diagnostics] ${group.name}: ${gzipKb} kB gzip (${rawKb} kB raw) [${entry.files.join(", ") || "none"}]`,
        );
        if (entry.gzipBytes / 1024 > group.budgetKb) {
          console.warn(
            `[bundle-diagnostics] WARNING: ${group.name} gzip size (${gzipKb} kB) exceeds ${group.budgetKb} kB budget`,
          );
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    bundleDiagnosticsPlugin(),
    {
      name: "mierkhat-metadata",
      transformIndexHtml(html, context) {
        if (context.server)
          html = html
            .replace(
              "script-src 'self'; style-src 'self';",
              "script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';",
            )
            .replace("ws://localhost:5173;", "ws:;");
        return html
          .replaceAll("%TITLE%", copy["title.home"])
          .replaceAll("%ALT%", copy["brand.alt"]);
      },
    },
  ],
  server: { host: "0.0.0.0", proxy: { "/v1": "http://127.0.0.1:3001" } },
  preview: { host: "0.0.0.0", proxy: { "/v1": "http://127.0.0.1:3001" } },
  build: { chunkSizeWarningLimit: 1100 },
});
