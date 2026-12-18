// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { WithdrawalQuoteUnits } from "../../src/components/WithdrawalQuoteUnits.js";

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

it("previews share, output, and fee values with their own precision and units without controls", async () => {
  await act(() =>
    root.render(
      createElement(WithdrawalQuoteUnits, {
        quote: {
          sharesRaw: "123456789",
          withdrawnRaw: ["123456789"],
          swappedRaw: ["23456789"],
          receiveRaw: "123456789012",
          ledger: 42,
          timestamp: "0",
        },
        shareDecimals: 7,
        feeCeilingStroops: "50000000",
        outputDecimals: 6,
        outputSymbol: "USDC",
      }),
    ),
  );

  const values = Array.from(host.querySelectorAll("dd"));
  expect(host.querySelector("section")?.getAttribute("aria-label")).toBe(
    "Withdrawal quote units",
  );
  expect(values.map((value) => value.textContent)).toEqual([
    "12.3456789Vault shares",
    "123456.789012USDC",
    "5XLM",
  ]);
  expect(host.querySelector("input, button")).toBeNull();
  expect(host.textContent).toContain(
    "The exact maximum fee for this transaction is shown in the reviewed transaction.",
  );
});
