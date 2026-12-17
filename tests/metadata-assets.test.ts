import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

const rootDir = resolve(import.meta.dirname, "..");

it("verifies emitted icon and social share assets referenced in index.html exist in public/", () => {
  const html = readFileSync(resolve(rootDir, "index.html"), "utf8");
  const referencedAssets = [
    "/favicon.svg",
    "/favicon.png",
    "/apple-touch-icon.png",
    "/share.png",
  ];

  for (const asset of referencedAssets) {
    expect(html).toContain(asset);
    const assetPath = resolve(rootDir, "public", asset.slice(1));
    expect(existsSync(assetPath)).toBe(true);
  }
});

it("verifies page metadata references title, site name, and testnet scope without a live provider", () => {
  const html = readFileSync(resolve(rootDir, "index.html"), "utf8");
  expect(html).toContain('<meta property="og:title"');
  expect(html).toContain('<meta property="og:image" content="/share.png"');
  expect(html).toContain('<meta property="og:site_name"');
  expect(html).toContain("<title>");

  const copy = JSON.parse(
    readFileSync(resolve(rootDir, "copy/src/en.json"), "utf8"),
  ) as Record<string, string>;
  const metadataText = Object.entries(copy)
    .filter(([key]) => key.startsWith("meta.") || key.startsWith("app."))
    .map(([, value]) => value)
    .join(" ")
    .toLowerCase();
  expect(metadataText).toContain("testnet");
});
