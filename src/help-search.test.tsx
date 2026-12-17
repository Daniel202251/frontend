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

it("filters help questions and answers locally and shows a clear no-results message", async () => {
  await act(async () => {
    root.render(createElement(Help));
  });

  const allDetails = host.querySelectorAll(".condition-list details");
  expect(allDetails.length).toBe(7);

  const input = host.querySelector<HTMLInputElement>("#help-search-input")!;
  expect(input).not.toBeNull();
  expect(host.querySelector("label[for='help-search-input']")).not.toBeNull();

  // Filter to a matching topic
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    setter.call(input, "testnet");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  const matchedDetails = host.querySelectorAll(".condition-list details");
  expect(matchedDetails.length).toBeGreaterThan(0);
  expect(matchedDetails.length).toBeLessThan(7);
  expect(host.querySelector(".help-no-results")).toBeNull();

  // Filter to a non-matching query
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    setter.call(input, "zzzz-nonexistent-topic");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  expect(host.querySelectorAll(".condition-list details").length).toBe(0);
  const noResults = host.querySelector(".help-no-results");
  expect(noResults?.getAttribute("role")).toBe("status");
  expect(noResults?.textContent).toContain("No matching help topics found.");
});

it("keeps the unaffected Contracts route rendering as before", async () => {
  await act(async () => {
    root.render(createElement(Contracts, { bundle: bundles[0]! }));
  });

  expect(host.querySelector(".contract-grid")).not.toBeNull();
});
