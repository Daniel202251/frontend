// @vitest-environment happy-dom
import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AccountState, WithdrawalReadiness } from "@mierkhat/sdk";
import { api, bundles } from "./api.js";
import { t } from "./copy.js";
import { Workspace } from "./pages/Workspace.js";

vi.mock("./api.js", async importOriginal => {
  const real = await importOriginal<typeof import("./api.js")>();
  return {
    ...real,
    api: { ...real.api, account: vi.fn(), readiness: vi.fn() },
  };
});

const bundle = bundles[0]!;
const owner = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

let host: HTMLDivElement, root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  localStorage.clear();
  sessionStorage.clear();
  vi.clearAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
});

function account(balanceRaw: string) {
  return {
    owner,
    funded: true,
    sharesRaw: "10000000",
    nativeBalanceRaw: "1000000000",
    tokens: bundle.tokens.map(token => ({
      address: token.address,
      decimals: token.decimals,
      balanceRaw,
      trusted: true,
    })),
  } as unknown as AccountState;
}

function Harness({ initialMode = "exit" }: { initialMode?: "exit" | "deposit" }) {
  const [mode, setMode] = useState<"exit" | "deposit">(initialMode);
  return createElement(Workspace, {
    bundle,
    identity: { address: owner, networkPassphrase: bundle.networkPassphrase },
    connect: async () => {},
    disconnect: () => {},
    mode,
    onModeChange: setMode,
    selection: createElement("p", null, "selection"),
    positionSelected: true,
  });
}

async function renderHarness(initialMode: "exit" | "deposit" = "exit") {
  vi.mocked(api.account).mockResolvedValue(account("10000000"));
  await act(async () => {
    root.render(createElement(Harness, { initialMode }));
  });
}

it("moves focus with arrow keys and keeps the panel ID associated with the focused tab", async () => {
  await renderHarness("exit");
  const exitTab = host.querySelector<HTMLButtonElement>(
    '[role="tab"][aria-selected="true"]',
  )!;
  expect(exitTab.textContent).toBe(t("workspace.exit"));
  exitTab.focus();
  const panel = document.getElementById(exitTab.getAttribute("aria-controls")!)!;
  expect(panel).not.toBeNull();
  expect(panel.getAttribute("role")).toBe("tabpanel");
  expect(panel.getAttribute("aria-labelledby")).toBe(exitTab.id);

  await act(async () => {
    exitTab.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  const depositTab = host.querySelector<HTMLButtonElement>(
    '[role="tab"][aria-selected="true"]',
  )!;
  expect(depositTab.textContent).toBe(t("workspace.deposit"));
  expect(document.activeElement).toBe(depositTab);
  expect(document.getElementById(depositTab.getAttribute("aria-controls")!)).toBe(
    panel,
  );
  expect(panel.getAttribute("aria-labelledby")).toBe(depositTab.id);

  await act(async () => {
    depositTab.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowLeft",
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  const exitAgain = host.querySelector<HTMLButtonElement>(
    '[role="tab"][aria-selected="true"]',
  )!;
  expect(exitAgain).toBe(exitTab);
  expect(document.activeElement).toBe(exitTab);
  expect(document.getElementById(exitAgain.getAttribute("aria-controls")!)).toBe(
    panel,
  );
  expect(panel.getAttribute("aria-labelledby")).toBe(exitTab.id);
});

it("keeps the focused tab, panel ID and typed bound stable during read-only refreshes", async () => {
  await renderHarness("exit");
  const next = [...host.querySelectorAll("button")].find(button =>
    button.textContent?.includes(t("withdrawal.next")),
  )!;
  await act(async () => {
    next.click();
  });

  const exitTab = host.querySelector<HTMLButtonElement>(
    '[role="tab"][aria-selected="true"]',
  )!;
  exitTab.focus();
  const panel = document.getElementById(exitTab.getAttribute("aria-controls")!)!;
  const sharesInput = host.querySelector<HTMLInputElement>(
    'input[inputmode="decimal"]',
  )!;
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!;
    setter.call(sharesInput, "2.5");
    sharesInput.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(sharesInput.value).toBe("2.5");

  vi.mocked(api.account).mockResolvedValue(account("20000000"));
  const refresh = host.querySelector<HTMLButtonElement>(
    `button[aria-label="${t("workspace.refresh")}"]`,
  )!;
  await act(async () => {
    refresh.click();
  });
  expect(host.querySelector('[role="tab"][aria-selected="true"]')).toBe(exitTab);
  expect(document.activeElement).toBe(exitTab);
  expect(document.getElementById(exitTab.getAttribute("aria-controls")!)).toBe(
    panel,
  );
  expect(
    host.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value,
  ).toBe("2.5");

  vi.mocked(api.readiness).mockResolvedValue({
    status: "full",
    observedLedger: 123,
    holdingsRaw: "10000000",
    testedSharesRaw: "10000000",
    estimatedReceiveRaw: "10000000",
    feeMaximumStroops: "100000",
    minimumReceiveRaw: "9000000",
  } as unknown as WithdrawalReadiness);
  const readinessButton = host.querySelector<HTMLButtonElement>(
    ".withdrawal-readiness button",
  )!;
  await act(async () => {
    readinessButton.click();
  });
  expect(host.querySelector('[role="tab"][aria-selected="true"]')).toBe(exitTab);
  expect(document.activeElement).toBe(exitTab);
  expect(document.getElementById(exitTab.getAttribute("aria-controls")!)).toBe(
    panel,
  );
  expect(
    host.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value,
  ).toBe("2.5");
  expect(host.textContent).not.toContain(t("review.heading"));
});
