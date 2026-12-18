import { useEffect, useRef } from "react";
import {
  Check,
  type LucideIcon,
  Layers,
  SlidersHorizontal,
  ClipboardCheck,
  Wallet,
} from "lucide-react";
import { t, type CopyKey } from "../copy.js";
import { icon } from "./Shared.js";

export function WithdrawalProgress({ stage }: { stage: number }) {
  const steps: [CopyKey, LucideIcon][] = [
    ["withdrawal.step_position", Layers],
    ["withdrawal.step_amount", SlidersHorizontal],
    ["withdrawal.step_review", ClipboardCheck],
    ["withdrawal.step_confirm", Wallet],
  ];

  const liveRef = useRef<HTMLSpanElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    // Skip the initial mount — the page heading already provides context.
    if (!initialized.current) {
      initialized.current = true;
      return;
    }
    if (!liveRef.current) return;
    const name = t(steps[stage]![0]);
    liveRef.current.textContent = t("withdrawal.step_active", {
      step: stage + 1,
      total: steps.length,
      name,
    });
  }, [stage]);

  return (
    <>
      <span
        ref={liveRef}
        role="status"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      />
      <ol className="withdrawal-progress" aria-label={t("withdrawal.progress")}>
        {steps.map(([label, Icon], index) => (
          <li
            key={label}
            aria-current={index === stage ? "step" : undefined}
            data-complete={index < stage}
          >
            <span>
              {index < stage ? <Check {...icon} /> : <Icon {...icon} />}
            </span>
            {t(label)}
          </li>
        ))}
      </ol>
    </>
  );
}
