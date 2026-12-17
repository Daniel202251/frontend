// @vitest-environment happy-dom
import { act, createElement, lazy, Suspense } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePageMotion } from "./motion.js";

let host: HTMLDivElement;
let root: Root;

function createMockMatchMedia(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const mql = {
    get matches() {
      return matches;
    },
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => true,
    setMatches(next: boolean) {
      matches = next;
      const event = { matches: next, media: "(prefers-reduced-motion: reduce)" } as MediaQueryListEvent;
      for (const listener of listeners) listener(event);
    },
  };
  return mql;
}

class MockIntersectionObserver {
  private callback: IntersectionObserverCallback;
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
  }
  observe(target: Element) {
    this.callback(
      [{ target, isIntersecting: true } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("keeps arriving lazy content visible without starting a reveal animation when reduced-motion is enabled mid-load", async () => {
  const mql = createMockMatchMedia(false);
  vi.stubGlobal("matchMedia", vi.fn(() => mql));
  const animateSpy = vi.fn(() => ({
    cancel: vi.fn(),
    onfinish: null,
    oncancel: null,
  }));
  Element.prototype.animate = animateSpy as unknown as typeof Element.prototype.animate;

  let resolveLazy!: (mod: { default: () => ReturnType<typeof createElement> }) => void;
  const LazyTaskPage = lazy(
    () =>
      new Promise<{ default: () => ReturnType<typeof createElement> }>((resolve) => {
        resolveLazy = resolve;
      }),
  );

  function App({ path }: { path: string }) {
    usePageMotion(path);
    return createElement(
      "main",
      null,
      createElement(
        Suspense,
        { fallback: createElement("div", { className: "loading" }, "Loading...") },
        createElement(LazyTaskPage),
      ),
    );
  }

  await act(async () => {
    root.render(createElement(App, { path: "/withdraw" }));
  });

  expect(host.querySelector(".loading")?.textContent).toBe("Loading...");

  // Toggle prefers-reduced-motion to reduce while the lazy page is still loading
  act(() => {
    mql.setMatches(true);
  });

  await act(async () => {
    resolveLazy({
      default: () => createElement("h1", { className: "page-heading" }, "Withdraw"),
    });
    await Promise.resolve();
  });

  const heading = host.querySelector(".page-heading");
  expect(heading?.textContent).toBe("Withdraw");
  expect(animateSpy).not.toHaveBeenCalled();
});

it("continues to animate arriving content on an unaffected route when reduced-motion stays off", async () => {
  const mql = createMockMatchMedia(false);
  vi.stubGlobal("matchMedia", vi.fn(() => mql));
  const animateSpy = vi.fn(() => ({
    cancel: vi.fn(),
    onfinish: null,
    oncancel: null,
  }));
  Element.prototype.animate = animateSpy as unknown as typeof Element.prototype.animate;

  function UnaffectedRoute() {
    usePageMotion("/information");
    return createElement("main", null, createElement("h1", { className: "page-heading" }, "Information"));
  }

  await act(async () => {
    root.render(createElement(UnaffectedRoute));
  });

  expect(host.querySelector(".page-heading")?.textContent).toBe("Information");
  expect(animateSpy).toHaveBeenCalledTimes(1);
});
