import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

it("ensures long contract identifiers wrap and remain selectable in receipt, help, and review surfaces", () => {
  const css = readFileSync(resolve(process.cwd(), "src/style.css"), "utf8");
  expect(css).toContain(".receipt-paper code");
  expect(css).toContain(".review-panel code");
  expect(css).toContain(".contract-grid code");
  expect(css).toContain("overflow-wrap: anywhere");
  expect(css).toContain("user-select: text");
});
