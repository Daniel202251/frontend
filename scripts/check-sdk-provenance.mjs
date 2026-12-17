import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const manifestPath = path.join(root, ".vendor", "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

for (const field of ["package", "version", "archive", "sha256", "source_commit"]) {
  if (!manifest[field] || typeof manifest[field] !== "string") {
    throw new Error(`Missing or invalid manifest field: ${field}`);
  }
}

const archivePath = path.join(root, ".vendor", manifest.archive);
if (!fs.existsSync(archivePath)) {
  throw new Error(`Missing SDK archive: ${archivePath}`);
}

const actualSha = crypto
  .createHash("sha256")
  .update(fs.readFileSync(archivePath))
  .digest("hex");
if (actualSha !== manifest.sha256) {
  throw new Error(
    `SDK archive checksum mismatch: expected ${manifest.sha256}, got ${actualSha}`,
  );
}

const pkgPaths = [
  path.join(root, "package.json"),
  path.join(root, "embed", "package.json"),
].filter((p) => fs.existsSync(p));

const refs = pkgPaths.map((p) => {
  const pkg = JSON.parse(fs.readFileSync(p, "utf8"));
  const dep =
    pkg.dependencies?.[manifest.package] ??
    pkg.devDependencies?.[manifest.package];
  if (!dep || !dep.endsWith(manifest.archive)) {
    throw new Error(
      `${p} does not reference archive ${manifest.archive} (found: ${dep ?? "none"})`,
    );
  }
  return { path: p, dep };
});

console.log(
  `SDK provenance verified: ${manifest.package}@${manifest.version} (${manifest.archive}, commit ${manifest.source_commit}) across ${refs.length} package(s).`,
);
