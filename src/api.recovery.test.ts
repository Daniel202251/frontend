import { afterEach, expect, it, vi } from "vitest";
import type { Observation } from "@mierkhat/sdk";

const { decodeKnownReceipt } = vi.hoisted(() => ({
  decodeKnownReceipt: vi.fn(),
}));
vi.mock("@mierkhat/sdk", async (importOriginal) => {
  const real = await importOriginal<typeof import("@mierkhat/sdk")>();
  return { ...real, decodeKnownReceipt };
});

import { api } from "./api.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("verifies the existing receipt hash through chain lookup when the API is unavailable", async () => {
  const hash = "ab".repeat(32),
    observation: Observation = {
      state: "succeeded",
      hash,
      observedAt: new Date().toISOString(),
    };
  decodeKnownReceipt.mockResolvedValue(observation);
  const fetch = vi.fn().mockResolvedValue({
    ok: false,
    status: 503,
    json: async () => ({ retryable: true }),
  });
  vi.stubGlobal("fetch", fetch);

  await expect(api.status(hash)).resolves.toBe(observation);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0]![0]).toContain(
    "/v1/transactions/" + hash,
  );
  expect(decodeKnownReceipt).toHaveBeenCalledWith(
    expect.anything(),
    expect.any(Array),
    hash,
  );
  vi.unstubAllGlobals();
});
