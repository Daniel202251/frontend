// @vitest-environment happy-dom
import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WalletDialog } from "../../src/components/WalletDialog.js";
import { t } from "../../src/copy.js";

type Availability = "available" | "missing" | "unavailable";

const wallet = vi.hoisted(() => ({
  getFreighterAvailability: vi.fn<() => Promise<Availability>>(),
}));
vi.mock("../../src/wallet.js", () => ({
  getFreighterAvailability: wallet.getFreighterAvailability,
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function Host({
  connecting,
  error,
  onSelect,
  onClose,
}: {
  connecting: boolean;
  error: unknown;
  onSelect: () => Promise<void>;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  return createElement(
    "div",
    null,
    createElement(
      "button",
      { type: "button", onClick: () => setOpen(true) },
      t("wallet.connect"),
    ),
    open
      ? createElement(WalletDialog, {
          connecting,
          error,
          onSelect,
          onClose: () => {
            onClose?.();
            setOpen(false);
          },
        })
      : null,
  );
}

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  wallet.getFreighterAvailability.mockReset();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

async function renderHost(props: Parameters<typeof Host>[0]) {
  await act(() => root.render(createElement(Host, props)));
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function resolveDetection(
  detection: { resolve: (value: Availability) => void },
  value: Availability,
) {
  await act(async () => {
    detection.resolve(value);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function openDialog(props: Parameters<typeof Host>[0] = {
  connecting: false,
  error: undefined,
  onSelect: vi.fn(async () => {}),
}) {
  await renderHost(props);
  const opener = host.querySelector<HTMLButtonElement>("button")!;
  opener.focus();
  await act(() => opener.click());
  const dialog = host.querySelector<HTMLDialogElement>("dialog")!;
  await settle();
  return { opener, dialog, props };
}

function tabbable(dialog: HTMLDialogElement) {
  return Array.from(
    dialog.querySelectorAll<HTMLElement>(
      'a[href], button, [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => !element.hasAttribute("disabled"));
}

function expectFocusInside(dialog: HTMLDialogElement) {
  expect(dialog.contains(document.activeElement)).toBe(true);
}

/** Native modal dialogs cycle Tab inside the dialog; happy-dom does not. */
async function pressTab(dialog: HTMLDialogElement, reverse = false) {
  const items = tabbable(dialog);
  expect(items.length).toBeGreaterThan(0);
  const current = items.indexOf(document.activeElement as HTMLElement);
  const next =
    current === -1
      ? reverse
        ? items[items.length - 1]!
        : items[0]!
      : items[
          (current + (reverse ? -1 : 1) + items.length) % items.length
        ]!;
  await act(() => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        shiftKey: reverse,
        bubbles: true,
        cancelable: true,
      }),
    );
    next.focus();
  });
  expectFocusInside(dialog);
  return next;
}

async function pressEscape(dialog: HTMLDialogElement) {
  await act(() => {
    dialog.dispatchEvent(
      new Event("cancel", { bubbles: true, cancelable: true }),
    );
  });
}

it("keeps focus on the close control while detecting and opens the option when available", async () => {
  const detection = deferred<Availability>();
  wallet.getFreighterAvailability.mockReturnValueOnce(detection.promise);
  const { dialog } = await openDialog();
  const close = dialog.querySelector<HTMLButtonElement>(".dialog-close")!;
  const option = dialog.querySelector<HTMLButtonElement>(".wallet-option")!;

  expect(dialog.open).toBe(true);
  expect(document.activeElement).toBe(close);
  expect(option.disabled).toBe(true);
  expect(option.textContent).toContain(t("wallet.detecting"));
  expect(option.querySelector(".wallet-spinner")).not.toBeNull();
  expect(tabbable(dialog)).toEqual([close]);
  expect(await pressTab(dialog)).toBe(close);
  expect(await pressTab(dialog, true)).toBe(close);

  await resolveDetection(detection, "available");
  expect(option.disabled).toBe(false);
  expect(option.textContent).toContain(t("wallet.available"));
  expect(tabbable(dialog)).toEqual([close, option]);
  expect(await pressTab(dialog)).toBe(option);
  expect(await pressTab(dialog, true)).toBe(close);
  expectFocusInside(dialog);
});

it("moves focus to the close control when the retry control disappears and returns it to the opener on cancel", async () => {
  const detection = deferred<Availability>();
  wallet.getFreighterAvailability.mockReturnValueOnce(detection.promise);
  const onClose = vi.fn();
  const { opener, dialog } = await openDialog({
    connecting: false,
    error: undefined,
    onSelect: vi.fn(async () => {}),
    onClose,
  });
  const close = dialog.querySelector<HTMLButtonElement>(".dialog-close")!;
  const option = dialog.querySelector<HTMLButtonElement>(".wallet-option")!;

  expect(document.activeElement).toBe(close);
  await resolveDetection(detection, "unavailable");
  const retry =
    dialog.querySelector<HTMLButtonElement>(".wallet-dialog-status button")!;
  expect(document.activeElement).toBe(close);
  expect(option.disabled).toBe(true);
  expect(option.textContent).toContain(t("wallet.detection_failed"));
  expect(retry.textContent).toContain(t("wallet.check_again"));
  expect(tabbable(dialog)).toEqual([close, retry]);
  expect(await pressTab(dialog)).toBe(retry);
  expect(await pressTab(dialog)).toBe(close);
  expect(await pressTab(dialog, true)).toBe(retry);

  const retryCheck = deferred<Availability>();
  wallet.getFreighterAvailability.mockReturnValueOnce(retryCheck.promise);
  await act(() => retry.click());
  expect(document.activeElement).toBe(close);
  expect(dialog.querySelector(".wallet-dialog-status button")).toBeNull();
  expect(option.textContent).toContain(t("wallet.detecting"));

  await resolveDetection(retryCheck, "missing");
  const link = dialog.querySelector<HTMLAnchorElement>("a.wallet-option")!;
  const retryMissing =
    dialog.querySelector<HTMLButtonElement>(".wallet-dialog-status button")!;
  expect(link.getAttribute("href")).toBe("https://www.freighter.app/");
  expect(tabbable(dialog)).toEqual([close, link, retryMissing]);
  await act(() => link.focus());
  expect(await pressTab(dialog)).toBe(retryMissing);
  expect(await pressTab(dialog)).toBe(close);

  await pressEscape(dialog);
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(host.querySelector("dialog")).toBeNull();
  expect(document.activeElement).toBe(opener);
});

it("moves focus out of the disabled option during approval and keeps it in the dialog until close", async () => {
  const detection = deferred<Availability>();
  wallet.getFreighterAvailability.mockReturnValueOnce(detection.promise);
  const onSelect = vi.fn(async () => {});
  const onClose = vi.fn();
  const { opener, dialog } = await openDialog({
    connecting: false,
    error: undefined,
    onSelect,
    onClose,
  });
  const close = dialog.querySelector<HTMLButtonElement>(".dialog-close")!;
  const option = dialog.querySelector<HTMLButtonElement>(".wallet-option")!;

  await resolveDetection(detection, "available");
  expect(await pressTab(dialog)).toBe(option);
  await act(() => option.click());
  expect(onSelect).toHaveBeenCalledTimes(1);

  await renderHost({ connecting: true, error: undefined, onSelect, onClose });
  expect(option.disabled).toBe(true);
  expect(document.activeElement).toBe(close);
  expectFocusInside(dialog);
  const status = dialog.querySelector(".wallet-dialog-status")!;
  expect(status.textContent).toContain(t("wallet.connecting"));
  expect(status.textContent).toContain(t("wallet.connecting_note"));
  expect(dialog.querySelector(".wallet-dialog-status button")).toBeNull();
  expect(tabbable(dialog)).toEqual([close]);
  expect(await pressTab(dialog)).toBe(close);

  const failure = new Error("rejected");
  await renderHost({ connecting: false, error: failure, onSelect, onClose });
  expect(option.disabled).toBe(false);
  expect(dialog.querySelector('[role="alert"]')?.textContent).toContain(
    t("service.unavailable"),
  );
  expect(document.activeElement).toBe(close);
  expect(tabbable(dialog)).toEqual([close, option]);
  expect(await pressTab(dialog)).toBe(option);
  expect(await pressTab(dialog, true)).toBe(close);

  await act(() => close.click());
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(host.querySelector("dialog")).toBeNull();
  expect(document.activeElement).toBe(opener);
});

it("drops late detection after cancellation and starts fresh when reopened", async () => {
  const first = deferred<Availability>();
  wallet.getFreighterAvailability.mockReturnValueOnce(first.promise);
  const onClose = vi.fn();
  const onSelect = vi.fn(async () => {});
  const { opener, dialog } = await openDialog({
    connecting: false,
    error: undefined,
    onSelect,
    onClose,
  });

  await pressEscape(dialog);
  expect(host.querySelector("dialog")).toBeNull();
  expect(document.activeElement).toBe(opener);

  await resolveDetection(first, "available");
  expect(host.querySelector("dialog")).toBeNull();
  expect(onClose).toHaveBeenCalledTimes(1);

  const second = deferred<Availability>();
  wallet.getFreighterAvailability.mockReturnValueOnce(second.promise);
  await act(() => opener.click());
  const reopened = host.querySelector<HTMLDialogElement>("dialog")!;
  const close = reopened.querySelector<HTMLButtonElement>(".dialog-close")!;
  expect(document.activeElement).toBe(close);
  expect(reopened.querySelector(".wallet-option")?.textContent).toContain(
    t("wallet.detecting"),
  );
  expect(reopened.querySelector<HTMLButtonElement>(".wallet-option")!.disabled).toBe(true);

  await resolveDetection(second, "available");
  expect(reopened.querySelector<HTMLButtonElement>(".wallet-option")!.disabled).toBe(false);
  expect(reopened.querySelector<HTMLButtonElement>(".wallet-option")!.textContent).toContain(
    t("wallet.available"),
  );
});
