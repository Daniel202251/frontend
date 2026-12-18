export interface DraftGuardState {
  mode: "exit" | "deposit";
  shares: string;
  target: string;
  minimum: string;
  minimumEdited: boolean;
  quote?: unknown;
  review?: unknown;
  setup?: unknown;
  unsent?: unknown;
  signing: boolean;
}

const typed = (value: string) => value.trim().length > 0;

/** Only an unsigned withdrawal draft with real input survives here. */
export function hasUnsavedUnsignedWithdrawal(state: DraftGuardState) {
  if (state.mode !== "exit") return false;
  if (state.signing || state.unsent || state.setup) return false;
  return (
    !!state.quote ||
    !!state.review ||
    typed(state.shares) ||
    typed(state.target) ||
    (state.minimumEdited && typed(state.minimum))
  );
}

export function warnOnBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = "";
}
