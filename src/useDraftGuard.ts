import { useCallback, useEffect, useRef } from "react";
import { warnOnBeforeUnload } from "./draftGuard.js";

/** Keeps the live guard value in a ref so receipt navigation can bypass it immediately. */
export function useDraftGuard(active: boolean) {
  const activeRef = useRef(active);
  activeRef.current = active;
  const allowReceiptNavigation = useCallback(() => {
    activeRef.current = false;
  }, []);
  useEffect(() => {
    const listener = (event: BeforeUnloadEvent) => {
      if (activeRef.current) warnOnBeforeUnload(event);
    };
    window.addEventListener("beforeunload", listener);
    return () => window.removeEventListener("beforeunload", listener);
  }, []);
  return allowReceiptNavigation;
}
