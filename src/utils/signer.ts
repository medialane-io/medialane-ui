import type { Call, TypedData } from "starknet";

export interface MedialaneSigner {
  readonly address: string;
  execute(calls: Call[], opts?: { intentIds?: string[] }): Promise<{ txHash: string }>;
  signTypedData(data: TypedData): Promise<string[]>;
}
