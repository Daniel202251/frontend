import { expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReviewSummary } from "./components/Review.js";
import { t } from "./copy.js";

const render = (quoteEstimateRaw: string, signedMinimumRaw: string) =>
  renderToStaticMarkup(
    createElement(ReviewSummary, {
      quoteEstimateRaw,
      signedMinimumRaw,
      decimals: 7,
      token: "USD-TEST",
    }),
  );

it("keeps the quote estimate and signed minimum separate when either changes", () => {
  const initial = render("12345678", "7654321");
  expect(initial).toContain(t("review.quote_estimate"));
  expect(initial).toContain(t("review.signed_minimum"));
  expect(initial).toContain("1.2345678 USD-TEST");
  expect(initial).toContain("0.7654321 USD-TEST");

  const quoteUpdated = render("22345678", "7654321");
  expect(quoteUpdated).toContain("2.2345678 USD-TEST");
  expect(quoteUpdated).toContain("0.7654321 USD-TEST");
  expect(quoteUpdated).not.toContain("1.2345678 USD-TEST");

  const minimumUpdated = render("22345678", "8654321");
  expect(minimumUpdated).toContain("2.2345678 USD-TEST");
  expect(minimumUpdated).toContain("0.8654321 USD-TEST");
  expect(minimumUpdated).not.toContain("0.7654321 USD-TEST");
});
