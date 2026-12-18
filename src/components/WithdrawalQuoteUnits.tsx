import { formatAmount, type ExitQuote } from "@mierkhat/sdk";
import { t } from "../copy.js";

type Props = {
  quote: ExitQuote;
  shareDecimals: number;
  feeCeilingStroops: string;
  outputDecimals: number;
  outputSymbol: string;
};

export function WithdrawalQuoteUnits({
  quote,
  shareDecimals,
  feeCeilingStroops,
  outputDecimals,
  outputSymbol,
}: Props) {
  return (
    <section
      className="withdrawal-quote-units"
      aria-label={t("exit.quote_units")}
    >
      <h4>{t("exit.quote_units")}</h4>
      <dl>
        <div>
          <dt>{t("exit.quote_shares")}</dt>
          <dd>
            <strong>{formatAmount(quote.sharesRaw, shareDecimals)}</strong>
            <span>{t("app.shares_unit")}</span>
          </dd>
        </div>
        <div>
          <dt>{t("exit.quote_output")}</dt>
          <dd>
            <strong>{formatAmount(quote.receiveRaw, outputDecimals)}</strong>
            <span>{outputSymbol}</span>
          </dd>
        </div>
        <div>
          <dt>{t("exit.quote_fee_ceiling")}</dt>
          <dd>
            <strong>{formatAmount(feeCeilingStroops, 7)}</strong>
            <span>XLM</span>
          </dd>
        </div>
      </dl>
      <p>{t("exit.quote_fee_note")}</p>
    </section>
  );
}
