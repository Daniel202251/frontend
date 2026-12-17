import test from "node:test";
import assert from "node:assert/strict";
import { t } from "./index.js";

test("preserves leading zeros in formatted placeholder values", () => {
  const result = t("action.minimum_summary", {
    amount: "007.5000000",
    token: "USDC",
  });
  assert.equal(result, "Receive 007.5000000 USDC or more");
});

test("preserves public hash identifiers without modification", () => {
  const hash =
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  const result = t("app.expiry_ledger", { ledger: hash });
  assert.equal(result, `Before ledger ${hash}`);
});

test("preserves raw integer strings without locale separators", () => {
  const result = t("app.expiry_ledger", { ledger: "1000000000" });
  assert.equal(result, "Before ledger 1000000000");
});

test("throws when a required placeholder value is missing", () => {
  assert.throws(() => t("app.expiry_ledger", {}), /Missing copy value: ledger/);
});
