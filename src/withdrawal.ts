import { formatAmount, parseAmount, rawAmount } from "@mierkhat/sdk";

/** Floor presets in raw units so a percentage can never overspend a position. */
export function sharePreset(total: string, percent: number, decimals: number) {
  if (!Number.isInteger(percent) || percent < 1 || percent > 100)
    throw Error("Invalid withdrawal percentage");
  return formatAmount(
    ((rawAmount(total, false) * BigInt(percent)) / 100n).toString(),
    decimals,
  );
}

/** Keeps an explicitly typed or watched bound stable while quote estimates move. */
export function minimumAfterQuote({
  receiveRaw,
  movementBps,
  decimals,
  minimum,
  minimumEdited,
  watchedMinimum,
}: {
  receiveRaw: string;
  movementBps: number | string;
  decimals: number;
  minimum: string;
  minimumEdited: boolean;
  watchedMinimum?: string;
}) {
  if (watchedMinimum !== undefined)
    return formatAmount(watchedMinimum, decimals);
  if (minimumEdited) return minimum;
  const bound = (BigInt(receiveRaw) * (10000n - BigInt(movementBps))) / 10000n;
  return formatAmount(bound.toString(), decimals);
}

export function remainingPosition(
  total: string,
  amount: string,
  decimals: number,
) {
  try {
    const remaining =
      rawAmount(total, false) - BigInt(parseAmount(amount, decimals));
    return remaining >= 0n
      ? formatAmount(remaining.toString(), decimals)
      : undefined;
  } catch {
    return undefined;
  }
}
