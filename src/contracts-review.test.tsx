// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { bundles } from "./api.js";
import { Contracts, Help } from "./pages/Information.js";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
});

it("explains the distinction between a reviewed deployment and an independent audit without suggesting mainnet availability", async () => {
  const bundle = bundles[0]!;
  await act(async () => {
    root.render(createElement(Contracts, { bundle }));
  });

  const distinction = host.querySelector(".review-distinction");
  expect(distinction).not.toBeNull();
  const text = distinction!.textContent ?? "";
  expect(text).toContain("Reviewed deployment");
  expect(text).toContain("Independent audit");
  expect(text).toContain("Public evidence status");
  expect(text.toLowerCase()).toContain("testnet");
  expect(text.toLowerCase()).toContain("does not indicate mainnet availability");
});

it("keeps the unaffected Help route rendering its questions as before", async () => {
  await act(async () => {
    root.render(createElement(Help));
  });

  expect(host.querySelectorAll(".condition-list details").length).toBeGreaterThan(0);
});
