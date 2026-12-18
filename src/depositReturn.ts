const FRESH_ACCOUNT_PARAM = "fresh_account";

/** A completed trustline receipt returns to the deposit form with a fresh read. */
export function depositReturnHref(hash: string) {
  return `/app?${FRESH_ACCOUNT_PARAM}=${encodeURIComponent(hash)}`;
}

export function readDepositReturn(
  search: string = typeof location === "undefined" ? "" : location.search,
) {
  const token = new URLSearchParams(search).get(FRESH_ACCOUNT_PARAM);
  return token || undefined;
}

export function completedTrustline(recordKind: string | undefined, success: boolean) {
  return success && recordKind === "trustlines";
}
