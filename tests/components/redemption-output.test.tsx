// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { bundleSchema } from "@mierkhat/sdk";
import { RedemptionOutput } from "../../src/components/RedemptionOutput.js";
import deployments from "../../src/deployments.json";

const baseBundle = bundleSchema.parse({
  ...deployments[0],
  enabled: true,
  reviewed: true,
});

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

it("explains zero, one, and two conversions for the selected pinned output token", async () => {
  const tokens = [
    baseBundle.tokens[0]!,
    { ...baseBundle.tokens[0]!, address: "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM", symbol: "EURC" },
    { ...baseBundle.tokens[0]!, address: "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFCT4", symbol: "XLM" },
  ];

  // 0 conversions (direct settlement)
  await act(() =>
    root.render(
      createElement(RedemptionOutput, {
        bundle: {
          ...baseBundle,
          tokens,
          profile: {
            ...baseBundle.profile,
            settlement: tokens[0]!.address,
            assets: [{ asset: tokens[0]!.address, weightBps: 10000 }],
          },
        },
      }),
    ),
  );
  expect(host.querySelector("[data-route-conversions]")?.getAttribute("data-route-conversions")).toBe("0");
  expect(host.textContent).toContain("Direct settlement");

  // 1 conversion
  await act(() =>
    root.render(
      createElement(RedemptionOutput, {
        bundle: {
          ...baseBundle,
          tokens,
          profile: {
            ...baseBundle.profile,
            settlement: tokens[0]!.address,
            assets: [
              { asset: tokens[0]!.address, weightBps: 5000 },
              { asset: tokens[1]!.address, weightBps: 5000 },
            ],
          },
        },
      }),
    ),
  );
  expect(host.querySelector("[data-route-conversions]")?.getAttribute("data-route-conversions")).toBe("1");
  expect(host.textContent).toContain("1 conversion before payment");
  expect(host.textContent).toContain("EURC");

  // 2 conversions
  await act(() =>
    root.render(
      createElement(RedemptionOutput, {
        bundle: {
          ...baseBundle,
          tokens,
          profile: {
            ...baseBundle.profile,
            settlement: tokens[0]!.address,
            assets: [
              { asset: tokens[1]!.address, weightBps: 5000 },
              { asset: tokens[2]!.address, weightBps: 5000 },
            ],
          },
        },
      }),
    ),
  );
  expect(host.querySelector("[data-route-conversions]")?.getAttribute("data-route-conversions")).toBe("2");
  expect(host.textContent).toContain("2 conversions before payment");
  expect(host.textContent).toContain("EURC, XLM");
});
