// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { bundles } from "./api.js";
import { Header, Identity, ThemeMenu, shorten } from "./components/Shared.js";
import { t } from "./copy.js";
import { Contracts, Help } from "./pages/Information.js";

let host: HTMLDivElement;
let root: Root;
const originalMatchMedia = window.matchMedia;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.colorScheme = "";
  document.querySelectorAll('meta[name="theme-color"]').forEach((el) => el.remove());
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
  vi.restoreAllMocks();
});

it("announces which public identifier was copied with noninterruptive status and supports repeated copies", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  const bundle = bundles[0]!;
  await act(async () => {
    root.render(createElement(Contracts, { bundle }));
  });

  const guardButton = host.querySelector<HTMLButtonElement>(
    `button[aria-label="${t("details.copy_labeled", { label: t("contracts.guard") })}"]`,
  )!;
  const vaultButton = host.querySelector<HTMLButtonElement>(
    `button[aria-label="${t("details.copy_labeled", { label: t("contracts.vault") })}"]`,
  )!;
  expect(guardButton).not.toBeNull();
  expect(vaultButton).not.toBeNull();
  expect(guardButton.type).toBe("button");

  const guardRow = guardButton.closest(".identity")!;
  const guardStatus = guardRow.querySelector<HTMLElement>('[role="status"]')!;
  expect(guardStatus.getAttribute("aria-live")).toBe("polite");
  expect(guardStatus.getAttribute("aria-atomic")).toBe("true");
  expect(guardStatus.textContent).toBe("");

  await act(async () => {
    guardButton.click();
  });
  expect(writeText).toHaveBeenCalledWith(bundle.guard);
  expect(guardStatus.textContent).toBe(
    t("details.copied_announcement", {
      label: t("contracts.guard"),
      value: shorten(bundle.guard),
    }),
  );

  await act(async () => {
    guardButton.click();
  });
  expect(guardStatus.textContent).toBe(
    t("details.copied_again_announcement", {
      label: t("contracts.guard"),
      value: shorten(bundle.guard),
    }),
  );

  const vaultRow = vaultButton.closest(".identity")!;
  const vaultStatus = vaultRow.querySelector<HTMLElement>('[role="status"]')!;
  await act(async () => {
    vaultButton.click();
  });
  expect(writeText).toHaveBeenCalledWith(bundle.profile.vault.address);
  expect(vaultStatus.textContent).toBe(
    t("details.copied_announcement", {
      label: t("contracts.vault"),
      value: shorten(bundle.profile.vault.address),
    }),
  );
  expect(guardRow.querySelector("code")!.textContent).toBe(bundle.guard);
  expect(vaultRow.querySelector("code")!.textContent).toBe(bundle.profile.vault.address);
});

it("announces contextual copy failure without removing selectable identifier text", async () => {
  const writeText = vi.fn(async () => {
    throw new Error("clipboard blocked");
  });
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  const account = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
  await act(async () => {
    root.render(
      createElement(Identity, { label: t("action.recipient"), value: account }),
    );
  });

  const copyButton = host.querySelector<HTMLButtonElement>("button")!;
  const status = host.querySelector<HTMLElement>('[role="status"]')!;
  await act(async () => {
    copyButton.click();
  });
  expect(status.textContent).toBe(
    t("details.copy_failed_labeled", { label: t("action.recipient") }),
  );
  expect(host.querySelector("code")!.textContent).toBe(account);
});

it("keeps navigation menus operable via keyboard Escape focus restoration and wrapping CSS", async () => {
  await act(async () => {
    root.render(createElement(Header, { currentPath: "/withdrawals" }));
  });

  const toggle = host.querySelector<HTMLButtonElement>(".nav-toggle")!;
  const nav = host.querySelector<HTMLElement>("nav")!;
  expect(toggle.type).toBe("button");
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(nav.classList.contains("open")).toBe(false);

  await act(async () => {
    toggle.click();
  });
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(nav.classList.contains("open")).toBe(true);

  const themeTrigger = host.querySelector<HTMLButtonElement>(".theme-trigger")!;
  await act(async () => {
    themeTrigger.click();
  });
  const themeMenu = host.querySelector<HTMLElement>('[role="menu"]')!;
  expect(themeMenu).not.toBeNull();

  await act(async () => {
    themeMenu.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
  });
  expect(host.querySelector('[role="menu"]')).toBeNull();
  expect(document.activeElement).toBe(themeTrigger);
  expect(nav.classList.contains("open")).toBe(true);

  await act(async () => {
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
  });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(nav.classList.contains("open")).toBe(false);
  expect(document.activeElement).toBe(toggle);

  const css = readFileSync(resolve(process.cwd(), "src/style.css"), "utf8").replace(/\r\n/g, "\n");
  expect(css).toContain("flex-wrap: wrap;");
  expect(css).toContain(".nav > a,\n.nav-current,\n.theme-trigger");
  expect(css).toContain("overflow-y: auto;");
  expect(css).toContain("overflow-x: hidden;");
  expect(css).toContain(".theme-options button:focus-visible,\n.nav.open a:focus-visible,\n.nav.open button:focus-visible");
});

it("keeps first-paint theme boot and ThemeMenu working when matchMedia or theme-color meta is unavailable", async () => {
  const themeScript = readFileSync(resolve(process.cwd(), "public/theme.js"), "utf8");
  const runThemeScript = () => new Function(themeScript)();

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: undefined,
  });
  expect(() => runThemeScript()).not.toThrow();
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(document.documentElement.style.colorScheme).toBe("light");

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: () => {
      throw new Error("matchMedia blocked");
    },
  });
  expect(() => runThemeScript()).not.toThrow();
  expect(document.documentElement.dataset.theme).toBe("light");

  localStorage.setItem("mierkhat.theme", "dark");
  expect(() => runThemeScript()).not.toThrow();
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(document.documentElement.style.colorScheme).toBe("dark");

  localStorage.clear();
  const meta = document.createElement("meta");
  meta.setAttribute("name", "theme-color");
  meta.setAttribute("content", "#DEDEDE");
  document.head.append(meta);
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
  expect(() => runThemeScript()).not.toThrow();
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(meta.getAttribute("content")).toBe("#000000");

  meta.remove();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: undefined,
  });
  await act(async () => {
    root.render(createElement("div", null, createElement(ThemeMenu), createElement(Help)));
  });
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(host.querySelectorAll(".condition-list details").length).toBeGreaterThan(0);

  const css = readFileSync(resolve(process.cwd(), "src/style.css"), "utf8").replace(/\r\n/g, "\n");
  expect(css).toContain("@media (prefers-color-scheme: dark)");
  expect(css).toContain(":root:not([data-theme])");
});
