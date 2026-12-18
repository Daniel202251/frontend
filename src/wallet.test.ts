import { beforeEach, expect, it, vi } from "vitest";
import {
  getAddress,
  getNetworkDetails,
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import { connectWallet, getFreighterAvailability, wallet } from "./wallet.js";

vi.mock("@stellar/freighter-api", () => ({
  getAddress: vi.fn(),
  getNetworkDetails: vi.fn(),
  isConnected: vi.fn(),
  requestAccess: vi.fn(),
  signTransaction: vi.fn(),
}));

const oldAddress = "GOLDLOCALACCOUNT",
  newAddress = "GNEWLOCALACCOUNT",
  newNetwork = "Public Global Stellar Network ; September 2015";

function newSnapshot() {
  vi.mocked(getAddress).mockResolvedValue({ address: newAddress } as never);
  vi.mocked(getNetworkDetails).mockResolvedValue({
    networkPassphrase: newNetwork,
  } as never);
}

beforeEach(() => {
  vi.resetAllMocks();
});

it("rejects a mixed account and network snapshot and returns identity on the next consistent read", async () => {
  vi.mocked(getAddress)
    .mockResolvedValueOnce({ address: oldAddress } as never)
    .mockResolvedValue({ address: newAddress } as never);
  vi.mocked(getNetworkDetails).mockResolvedValue({
    networkPassphrase: newNetwork,
  } as never);
  await expect(wallet.identity()).rejects.toMatchObject({
    code: "WalletChanged",
    copyKey: "wallet.changed",
  });
  expect(getAddress).toHaveBeenCalledTimes(2);
  expect(getNetworkDetails).toHaveBeenCalledTimes(2);
  await expect(wallet.identity()).resolves.toEqual({
    address: newAddress,
    networkPassphrase: newNetwork,
  });
  expect(getAddress).toHaveBeenCalledTimes(4);
  expect(signTransaction).not.toHaveBeenCalled();
});

it("rejects a network change between the account and network reads", async () => {
  vi.mocked(getAddress).mockResolvedValue({ address: newAddress } as never);
  vi.mocked(getNetworkDetails)
    .mockResolvedValueOnce({
      networkPassphrase: "Test SDF Network ; September 2015",
    } as never)
    .mockResolvedValue({
      networkPassphrase: newNetwork,
    } as never);
  await expect(wallet.identity()).rejects.toMatchObject({
    code: "WalletChanged",
    copyKey: "wallet.changed",
  });
});

it("makes the connect flow recheck instead of returning a mixed snapshot", async () => {
  vi.mocked(requestAccess).mockResolvedValue({
    address: newAddress,
  } as never);
  vi.mocked(getAddress)
    .mockResolvedValueOnce({ address: oldAddress } as never)
    .mockResolvedValue({ address: newAddress } as never);
  vi.mocked(getNetworkDetails).mockResolvedValue({
    networkPassphrase: newNetwork,
  } as never);
  await expect(connectWallet()).rejects.toMatchObject({
    code: "WalletChanged",
    copyKey: "wallet.changed",
  });
  expect(requestAccess).toHaveBeenCalledTimes(1);
  expect(signTransaction).not.toHaveBeenCalled();
  await expect(connectWallet()).resolves.toEqual({
    address: newAddress,
    networkPassphrase: newNetwork,
  });
  expect(requestAccess).toHaveBeenCalledTimes(2);
});

it("keeps a stable identity, signer check and availability detection unchanged", async () => {
  newSnapshot();
  await expect(wallet.identity()).resolves.toEqual({
    address: newAddress,
    networkPassphrase: newNetwork,
  });
  vi.mocked(signTransaction)
    .mockResolvedValueOnce({
      signedTxXdr: "signed-envelope",
      signerAddress: newAddress,
    } as never)
    .mockResolvedValueOnce({
      signedTxXdr: "signed-envelope",
      signerAddress: oldAddress,
    } as never);
  await expect(
    wallet.sign("unsigned-envelope", newNetwork, newAddress),
  ).resolves.toBe("signed-envelope");
  await expect(
    wallet.sign("unsigned-envelope", newNetwork, newAddress),
  ).rejects.toMatchObject({ code: "WalletChanged", copyKey: "wallet.changed" });
  vi.mocked(isConnected)
    .mockResolvedValueOnce({ isConnected: true } as never)
    .mockResolvedValueOnce({ isConnected: false } as never)
    .mockResolvedValueOnce({ error: "Extension unavailable" } as never);
  await expect(getFreighterAvailability()).resolves.toBe("available");
  await expect(getFreighterAvailability()).resolves.toBe("missing");
  await expect(getFreighterAvailability()).resolves.toBe("unavailable");
});
