import { getService } from "@medialane/sdk";

/** Whether the passport contract is deployed. Until it is, nothing offers to create one. */
export function passportAvailable(): boolean {
  return !!getService("nft-passport")?.onchain?.STARKNET;
}
