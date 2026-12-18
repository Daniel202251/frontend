// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { WithdrawalProgress } from "../../src/components/WithdrawalProgress.js";
import { t } from "@mierkhat/copy";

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

function liveRegion() {
  return host.querySelector("[role='status'][aria-live='assertive']");
}

it("marks the active step with aria-current=step and renders all four steps", async () => {
  await act(() => root.render(createElement(WithdrawalProgress, { stage: 1 })));

  const items = Array.from(host.querySelectorAll("ol.withdrawal-progress > li"));
  expect(items).toHaveLength(4);

  const current = items.filter((li) => li.getAttribute("aria-current") === "step");
  expect(current).toHaveLength(1);
  expect(current[0]!.textContent).toContain(t("withdrawal.step_amount"));

  // Steps before the active one should be marked complete.
  expect(items[0]!.getAttribute("data-complete")).toBe("true");
  expect(items[1]!.getAttribute("data-complete")).toBe("false");
});

it("announces the new step when advancing from stage 0 to stage 1", async () => {
  await act(() => root.render(createElement(WithdrawalProgress, { stage: 0 })));

  // No announcement on initial render.
  expect(liveRegion()?.textContent).toBe("");

  await act(() => root.render(createElement(WithdrawalProgress, { stage: 1 })));

  expect(liveRegion()?.textContent).toBe(
    t("withdrawal.step_active", {
      step: 2,
      total: 4,
      name: t("withdrawal.step_amount"),
    }),
  );
});

it("announces the correct step when returning to an earlier stage", async () => {
  await act(() => root.render(createElement(WithdrawalProgress, { stage: 2 })));
  await act(() => root.render(createElement(WithdrawalProgress, { stage: 1 })));

  expect(liveRegion()?.textContent).toBe(
    t("withdrawal.step_active", {
      step: 2,
      total: 4,
      name: t("withdrawal.step_amount"),
    }),
  );
});
