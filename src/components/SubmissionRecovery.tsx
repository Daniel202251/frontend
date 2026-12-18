import { useEffect, useRef, useState } from "react";
import { t } from "../copy.js";
import { Busy, Identity } from "./Shared.js";
export function SubmissionRecovery({
  hash,
  saved,
  retry,
}: {
  hash: string;
  saved: boolean;
  retry: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false),
    inFlight = useRef(false);
  useEffect(() => {
    inFlight.current = false;
    setBusy(false);
    setFailed(false);
  }, [hash]);
  async function handleRetry() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await retry();
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="notice storage-recovery" aria-live="polite">
      <p>
        {t(saved ? "receipt.submission_unknown" : "app.storage_before_send")}
      </p>
      <p>{t("receipt.keep_open")}</p>
      <dl className="review-facts recovery-status">
        <div>
          <dt>{t("receipt.confirmation_status")}</dt>
          <dd data-confirmation-status="unconfirmed">
            {t("receipt.confirmation_unconfirmed")}
          </dd>
        </div>
        <div>
          <dt>{t("receipt.retry_status")}</dt>
          <dd
            data-retry-status={
              busy ? "in_progress" : failed ? "failed" : "idle"
            }
            role={failed ? "alert" : "status"}
            aria-live={failed ? "assertive" : "polite"}
          >
            {busy ? (
              <Busy label={t("receipt.retry_in_progress")} />
            ) : failed ? (
              t("receipt.retry_failed")
            ) : (
              t("receipt.retry_idle")
            )}
          </dd>
        </div>
      </dl>
      <Identity label={t("receipt.hash")} value={hash} />
      <a href={"/receipt/" + hash} target="_blank" rel="noreferrer">
        {t("pending.recovery_link")}
      </a>
      <button
        type="button"
        className="button"
        disabled={busy}
        aria-busy={busy}
        onClick={() => void handleRetry()}
      >
        {busy ? (
          <Busy label={t("receipt.retry_in_progress")} />
        ) : (
          t(saved ? "receipt.retry_submit" : "app.storage_continue")
        )}
      </button>
    </section>
  );
}
