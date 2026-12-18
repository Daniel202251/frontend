// @vitest-environment happy-dom
import { act, createElement, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { hasUnsavedUnsignedWithdrawal } from "./draftGuard.js";
import { useDraftGuard } from "./useDraftGuard.js";

let host: HTMLDivElement, root: Root;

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

function Fixture({
  active,
  capture,
}: {
  active: boolean;
  capture: (allow: () => void) => void;
}) {
  const allow = useDraftGuard(active);
  useEffect(() => capture(allow), [allow, capture]);
  return null;
}

function unload() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event;
}

it("warns only for meaningful unsigned withdrawal input", () => {
  const base = Object.freeze({
    mode: "exit" as const,
    shares: "1.25",
    target: "",
    minimum: "0.9",
    minimumEdited: true,
    quote: undefined,
    review: undefined,
    setup: undefined,
    unsent: undefined,
    signing: false,
  });
  const staleReview = Object.freeze({ intentHash: "old-review" });
  const typed = Object.freeze({ ...base, review: staleReview });

  expect(hasUnsavedUnsignedWithdrawal(base)).toBe(true);
  expect(hasUnsavedUnsignedWithdrawal(typed)).toBe(true);
  expect(typed.review).toBe(staleReview);
  expect(typed.minimum).toBe("0.9");
  expect(
    hasUnsavedUnsignedWithdrawal({
      ...base,
      shares: "",
      minimum: "",
      minimumEdited: false,
      quote: undefined,
      review: undefined,
    }),
  ).toBe(false);
  expect(hasUnsavedUnsignedWithdrawal({ ...base, mode: "deposit" })).toBe(false);
  expect(hasUnsavedUnsignedWithdrawal({ ...base, setup: {} })).toBe(false);
  expect(hasUnsavedUnsignedWithdrawal({ ...base, signing: true })).toBe(false);
  expect(hasUnsavedUnsignedWithdrawal({ ...base, unsent: {} })).toBe(false);
});

it("releases the warning before receipt navigation and keeps it released", async () => {
  let allow!: () => void;
  const capture = (fn: () => void) => {
    allow = fn;
  };
  await act(() =>
    root.render(createElement(Fixture, { active: true, capture })),
  );
  expect(unload().defaultPrevented).toBe(true);

  await act(() => allow());
  expect(unload().defaultPrevented).toBe(false);
  expect(unload().defaultPrevented).toBe(false);
});
