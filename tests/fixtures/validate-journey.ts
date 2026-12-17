export type JourneyFixtureMode = "historical" | "fresh";

export interface JourneyFixtureMetadata {
  network: string;
  mode?: JourneyFixtureMode;
  expectedEpoch?: number;
  operations: {
    exit: {
      hash: string;
      ledger: number;
      observedAt?: string;
      receipt: {
        intentId: string;
        intentHash: string;
        profileHash: string;
      };
    };
  };
}

const EXPECTED_TESTNET_NETWORK = "Test SDF Network ; September 2015";
const HEX_64_PATTERN = /^[0-9a-f]{64}$/i;

export function validateJourneyFixture(
  fixture: JourneyFixtureMetadata,
  requiredMode?: JourneyFixtureMode,
): { mode: JourneyFixtureMode } {
  if (fixture.network !== EXPECTED_TESTNET_NETWORK) {
    throw new Error(
      `Invalid fixture network "${fixture.network}": expected "${EXPECTED_TESTNET_NETWORK}"`,
    );
  }

  const exit = fixture.operations?.exit;
  if (!exit || !Number.isInteger(exit.ledger) || exit.ledger <= 0) {
    throw new Error("Invalid fixture ledger/epoch: expected a positive integer");
  }

  if (
    fixture.expectedEpoch !== undefined &&
    (!Number.isInteger(fixture.expectedEpoch) || fixture.expectedEpoch <= 0)
  ) {
    throw new Error("Invalid fixture expectedEpoch: expected a positive integer");
  }

  const hashes: Array<[string, string | undefined]> = [
    ["operations.exit.hash", exit.hash],
    ["operations.exit.receipt.intentId", exit.receipt?.intentId],
    ["operations.exit.receipt.intentHash", exit.receipt?.intentHash],
    ["operations.exit.receipt.profileHash", exit.receipt?.profileHash],
  ];
  for (const [label, value] of hashes) {
    if (!value || !HEX_64_PATTERN.test(value)) {
      throw new Error(`Invalid hash format for ${label}: expected 64-char hex string`);
    }
  }

  const mode: JourneyFixtureMode =
    fixture.mode ?? (exit.observedAt ? "historical" : "fresh");

  if (requiredMode && mode !== requiredMode) {
    throw new Error(
      `Fixture mode mismatch: expected "${requiredMode}" but got "${mode}"`,
    );
  }

  return { mode };
}
