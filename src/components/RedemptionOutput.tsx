import type { DeploymentBundle } from "@mierkhat/sdk";
import { t } from "../copy.js";

/** The wallet's payment is separate from the vault's internal redemption legs. */
export function RedemptionOutput({ bundle }: { bundle: DeploymentBundle }) {
  const output = bundle.tokens.find(
    (token) => token.address === bundle.profile.settlement,
  )!;
  const directAssets = bundle.profile.assets
    .filter((asset) => asset.asset === output.address)
    .map(
      (asset) =>
        bundle.tokens.find((token) => token.address === asset.asset)!.symbol,
    );
  const convertedAssets = bundle.profile.assets
    .filter((asset) => asset.asset !== output.address)
    .map(
      (asset) =>
        bundle.tokens.find((token) => token.address === asset.asset)!.symbol,
    );
  const conversions = convertedAssets.length;
  const routeExplanation =
    conversions === 0
      ? t("redemption.direct", { token: output.symbol })
      : conversions === 1
        ? directAssets.length > 0
          ? t("redemption.route_one", {
              converted: convertedAssets.join(", "),
              direct: directAssets.join(", "),
              token: output.symbol,
            })
          : t("redemption.route_one_all", {
              converted: convertedAssets.join(", "),
              token: output.symbol,
            })
        : t("redemption.route_many", {
            count: String(conversions),
            converted: convertedAssets.join(", "),
            token: output.symbol,
          });
  return (
    <div
      className="redemption-output"
      role="group"
      aria-label={t("redemption.output")}
    >
      <div>
        <span>{t("redemption.output")}</span>
        <strong>{output.symbol}</strong>
      </div>
      <p>{t("redemption.only_output", { token: output.symbol })}</p>
      <p data-route-conversions={conversions}>{routeExplanation}</p>
      <details className="redemption-breakdown">
        <summary>
          {t("redemption.underlying_breakdown", {
            count: String(bundle.profile.assets.length),
          })}
        </summary>
        <ol>
          {bundle.profile.assets.map((asset) => {
            const token = bundle.tokens.find(
              (item) => item.address === asset.asset,
            )!;
            const isSettlement = asset.asset === output.address;
            return (
              <li key={asset.asset}>
                <span>{token.symbol}</span>{" "}
                <span>
                  {isSettlement
                    ? t("redemption.settlement_badge")
                    : t("redemption.converted_badge", {
                        token: output.symbol,
                      })}
                </span>
              </li>
            );
          })}
        </ol>
      </details>
    </div>
  );
}
