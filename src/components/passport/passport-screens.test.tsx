import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { SWRConfig, useSWRConfig } from "swr";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "../medialane-app.js";

mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));
mock.module("../../utils/media-wallet/confetti.js", () => ({ fireConfetti: () => {} }));
mock.module("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

let open = true;
mock.module("../../utils/passport-available.js", () => ({ passportAvailable: () => open }));
let scan: (text: string) => void = () => {};
mock.module("./qr-scanner.js", () => ({ QrScanner: ({ paused, onRead }: { paused: boolean; onRead: (text: string) => void }) => { scan = (text) => { if (!paused) onRead(text); }; return null; } }));

const { PassportPage } = await import("./passport-page.js");
const { PassportManagePage } = await import("./passport-manage-page.js");
const { FindPassports, HeldPassports, PassportsPage } = await import("./passports-page.js");
const { PopDoor } = await import("./pop-door.js");
const { PassportCreate } = await import("../launchpad/passport-create.js");

const addr = (n: number) => "0x" + n.toString(16).padStart(64, "0");
const [PASS, BAND, ANA, RIO, SP, BH, BLOBS, COIN] = [0xfa55, 0xba, 0xaa, 0x11, 0x12, 0x13, 0xb10b, 0xc0].map(addr) as [string, string, string, string, string, string, string, string];

/** What the contracts answer, changed by a test as the chain would change. */
let chain: { passport: string[]; held: Record<string, number>; collections: string[]; goal: number; claimed: string[] };
let intents: { kind: string; params: Record<string, unknown> }[];

beforeEach(() => {
  open = true;
  chain = { passport: [], held: {}, collections: [RIO, SP, BH], goal: 2, claimed: [] };
  intents = [];
});
afterEach(() => cleanup());

const felt = (n: number | boolean) => ["0x" + Number(n).toString(16), "0x0"];
const refusal = () => Object.assign(new Error("refused"), { baseError: { code: 21 } });
function client(): MedialaneClient {
  const names: Record<string, string> = { [RIO]: "Rio", [SP]: "São Paulo", [BH]: "BH" };
  const passport = (holder?: string) => ({
    contractAddress: PASS, creator: BAND, name: "Night Tour", symbol: "NT", description: "Five shows", image: null, goal: chain.goal, holders: 1, createdBlock: "1",
    collections: chain.collections.map((contractAddress) => ({ contractAddress, service: names[contractAddress] ? "pop-protocol" : null, name: names[contractAddress] ?? null, image: null })),
    ...(holder ? { tokenId: chain.passport.includes(holder) ? "7" : null } : {}),
  });
  const total = () => Object.values(chain.held).reduce((sum, n) => sum + n, 0);
  return {
    provider: {
      getTransactionReceipt: async () => ({ execution_status: "SUCCEEDED", events: [] }),
      callContract: async ({ contractAddress, entrypoint, calldata }: { contractAddress: string; entrypoint: string; calldata: string[] }) => {
        if (entrypoint === "name" && contractAddress === BLOBS) return ["0x426c6f6273"];
        if (entrypoint === "creator") return [BAND];
        if (entrypoint === "goal") return felt(chain.goal);
        if (entrypoint === "collections") return ["0x" + chain.collections.length.toString(16), ...chain.collections];
        if (entrypoint === "progress") return felt(total());
        if (entrypoint === "is_complete") return felt(chain.passport.includes(calldata[0]!) && total() >= chain.goal);
        if (entrypoint === "has_claimed") return felt(chain.claimed.includes(addr(Number(BigInt(calldata[0]!)))));
        if (entrypoint !== "balanceOf" || contractAddress === COIN) throw refusal();
        return felt(contractAddress === PASS ? chain.passport.includes(calldata[0]!) : (chain.held[contractAddress] ?? 0));
      },
    },
    createIntent: async (kind: string, params: Record<string, unknown>) => { intents.push({ kind, params }); return { id: "i1", requiresSignature: false, calls: [{}] }; },
    api: {
      passports: {
        find: async (contract: string, opts: { holder?: string } = {}) => (contract === PASS ? passport(opts.holder) : null),
        list: async (q: { holder?: string; creator?: string; query?: string }) => ({ data: q.creator === BAND || (!q.holder && !q.creator && "night tour".includes(q.query ?? "")) || (q.holder && chain.passport.includes(q.holder)) ? [passport(q.holder)] : [] }),
        holders: async () => ({ data: [{ address: ANA, tokenId: "7" }], meta: { page: 1, limit: 20, total: 1 } }),
      },
      collections: { list: async () => ({ data: [RIO, SP, BH, addr(0x14)].map((contractAddress, i) => ({ contractAddress, name: ["Rio", "São Paulo", "BH", "Recife"][i], image: null, standard: "ERC721" })) }) },
      search: async (q: string) => ({ data: { tokens: [], creators: [], collections: "jazz nights".includes(q) ? [{ contractAddress: addr(0x15), name: "Jazz Nights", image: null }, { contractAddress: COIN, name: "Jazz Coin", image: null }] : [] } }),
      creators: { findProfile: async () => null },
      intents: { syncTransaction: async () => ({ pending: false }) },
      metadata: { upload: async () => ({ data: { url: "ipfs://passport" } }) },
      rewards: { config: async () => ({ actions: [], levels: [] }) },
    },
  } as unknown as MedialaneClient;
}

/** What the page does every ten seconds, done now. */
let reread: () => Promise<unknown> = async () => {};
function Reread() {
  const { mutate } = useSWRConfig();
  reread = () => mutate((key) => Array.isArray(key) && key[0] === "passport-live");
  return null;
}

function show(ui: React.ReactNode, walletAddress: string | null, onRequireWallet = () => {}) {
  const c = client();
  const app = { getClient: () => c, getSigner: () => ({ address: walletAddress!, execute: async () => ({ txHash: "0xabc" }), signTypedData: async () => [] }), walletAddress, onRequireWallet } as unknown as MedialaneApp;
  return render(<SWRConfig value={{ provider: () => new Map() }}><MedialaneAppProvider value={app}>{ui}<Reread /></MedialaneAppProvider></SWRConfig>);
}

test("a visitor sees the passport and is asked to sign in to get it", async () => {
  let asked = 0;
  const view = show(<PassportPage contract={PASS} />, null, () => { asked++; });
  await waitFor(() => expect(view.getByText("Collect any 2 NFTs from these collections.")).toBeTruthy());
  expect(view.queryByText("Manage")).toBeNull();
  expect(view.queryByText(/collected/)).toBeNull();
  fireEvent.click(view.getByText("Get this passport", { selector: "button" }));
  expect([asked, intents.length]).toEqual([1, 0]);
});

test("a person gets the passport for their own address", async () => {
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Get this passport", { selector: "button" })).toBeTruthy());
  fireEvent.click(view.getByText("Get this passport", { selector: "button" }));
  await waitFor(() => expect(view.getByText("The passport is yours")).toBeTruthy());
  expect(intents).toEqual([{ kind: "passport-manage", params: { owner: ANA, passport: PASS, action: "mint" } }]);
});

test("what the person already had counts, and every NFT of one collection counts", async () => {
  chain.passport = [ANA];
  chain.goal = 5;
  chain.held = { [SP]: 3 };
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("3 of 5 collected")).toBeTruthy());
  expect(view.getByLabelText("São Paulo, 3 collected")).toBeTruthy();
  expect(view.getByLabelText("Rio")).toBeTruthy();
  expect(view.queryByText(/is in your passport/)).toBeNull();
});

test("a passport over a collection nobody indexed shows its name from the chain, and no event code", async () => {
  chain = { ...chain, passport: [ANA], collections: [BLOBS], goal: 3 };
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Blobs")).toBeTruthy());
  expect(view.getByText("Collect 3 NFTs from this collection.")).toBeTruthy();
  expect(view.queryByText("Show my code")).toBeNull();
});

test("an NFT that arrives while the code is shown takes its place", async () => {
  chain.passport = [ANA];
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Show my code")).toBeTruthy());
  await act(async () => { await reread(); });
  fireEvent.click(view.getByText("Show my code"));
  expect(view.getByText("Show it at an event to receive its NFT.")).toBeTruthy();
  chain.held = { [RIO]: 1 };
  await act(async () => { await reread(); });
  await waitFor(() => expect(view.getByText("Rio is in your passport")).toBeTruthy());
  expect(view.getByText("1 more to complete Night Tour.")).toBeTruthy();
  expect(view.queryByText("Show it at an event to receive its NFT.")).toBeNull();
  fireEvent.click(view.getByText("See my passport"));
  await waitFor(() => expect(view.queryByText("Rio is in your passport")).toBeNull());
  chain.held = { [RIO]: 2 };
  await act(async () => { await reread(); });
  await waitFor(() => expect(view.getByText("Night Tour is complete.")).toBeTruthy());
});

test("anyone can report a passport", async () => {
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Report")).toBeTruthy());
  fireEvent.click(view.getByText("Report"));
  await waitFor(() => expect(view.getByText('Report "Night Tour"')).toBeTruthy());
});

test("removing the passport needs a second tap and names its token", async () => {
  chain.passport = [ANA];
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Remove from my account")).toBeTruthy());
  fireEvent.click(view.getByText("Remove from my account"));
  expect(intents).toEqual([]);
  fireEvent.click(view.getByText("Remove", { selector: "button" }));
  await waitFor(() => expect(intents).toEqual([{ kind: "passport-manage", params: { owner: ANA, passport: PASS, action: "burn", tokenId: "7" } }]));
});

test("only the creator manages a passport", async () => {
  const view = show(<PassportManagePage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Only its creator can manage this passport.")).toBeTruthy());
});

test("the creator sees how far each person is, from the contract", async () => {
  chain.passport = [ANA];
  chain.held = { [RIO]: 1 };
  const view = show(<PassportManagePage contract={PASS} />, BAND);
  await waitFor(() => expect(view.getByText("1 of 2 collected")).toBeTruthy());
});

test("the creator adds a collection after being told it stays", async () => {
  const view = show(<PassportManagePage contract={PASS} />, BAND);
  await waitFor(() => expect(view.getByText("Recife")).toBeTruthy());
  fireEvent.click(view.getByText("Recife"));
  await waitFor(() => expect(view.getByText("Recife can't be removed from the passport later.")).toBeTruthy());
  expect(intents).toEqual([]);
  fireEvent.click(view.getByText("Add collection", { selector: "button" }));
  await waitFor(() => expect(view.getByText("Collection added")).toBeTruthy());
  expect(intents).toEqual([{ kind: "passport-manage", params: { owner: BAND, passport: PASS, action: "add_collection", collection: addr(0x14) } }]);
});

test("with nobody complete there is no list to save", async () => {
  const view = show(<PassportManagePage contract={PASS} />, BAND);
  await waitFor(() => expect(view.getByText("Save the list").closest("button")!.disabled).toBe(false));
  fireEvent.click(view.getByText("Save the list"));
  await waitFor(() => expect(view.getByText("No one has completed it yet.")).toBeTruthy());
});

test("a person's passports show their progress", async () => {
  chain.passport = [ANA];
  chain.held = { [RIO]: 1, [SP]: 1 };
  const view = show(<HeldPassports address={ANA} />, ANA);
  await waitFor(() => expect(view.getByText("Complete")).toBeTruthy());
  expect(view.getByLabelText("Night Tour").getAttribute("href")).toBe(`/passports/${PASS}`);
});

test("a passport is found by its name, or by its link", async () => {
  const view = show(<FindPassports />, null);
  const search = (value: string) => fireEvent.change(view.getByLabelText("Find a passport"), { target: { value } });
  await waitFor(() => expect(view.getByLabelText("Night Tour").getAttribute("href")).toBe(`/passports/${PASS}`));
  search("jazz");
  await waitFor(() => expect(view.getByText("No passport found")).toBeTruthy());
  search(`https://passport.example/passports/${PASS}`);
  await waitFor(() => expect(view.getByLabelText("Night Tour")).toBeTruthy());
  search(addr(0x99));
  await waitFor(() => expect(view.getByText("No passport found")).toBeTruthy());
});

test("creating: any collection, by choosing, searching or pasting its address, and a goal", async () => {
  const view = show(<PassportCreate />, BAND);
  await waitFor(() => expect(view.getByText("Rio")).toBeTruthy());
  const search = (value: string) => fireEvent.change(view.getByLabelText("Find a collection"), { target: { value } });
  fireEvent.change(view.getByPlaceholderText("Night Tour 2027"), { target: { value: "夜のツアー" } });
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(view.getByText("Choose at least one collection")).toBeTruthy());
  fireEvent.click(view.getByText("Rio"));
  await waitFor(() => expect(view.getByLabelText("Remove Rio")).toBeTruthy());
  search("jazz");
  await waitFor(() => expect(view.getByText("Jazz Nights")).toBeTruthy());
  fireEvent.click(view.getByText("Jazz Coin"));
  await waitFor(() => expect(view.getByText("This one can't be in a passport.")).toBeTruthy());
  fireEvent.click(view.getByText("Jazz Nights"));
  await waitFor(() => expect(view.getByLabelText("Remove Jazz Nights")).toBeTruthy());
  search(BLOBS);
  await waitFor(() => expect(view.getByText("Blobs")).toBeTruthy());
  fireEvent.click(view.getByText("Blobs"));
  await waitFor(() => expect(view.getByLabelText("Remove Blobs")).toBeTruthy());
  fireEvent.click(view.getByLabelText("Remove Rio"));
  fireEvent.click(view.getByLabelText("More"));
  fireEvent.change(view.getByLabelText("NFTs to collect"), { target: { value: "12" } });
  fireEvent.click(view.getByLabelText("Fewer"));
  expect(view.getByText("Collect any 11 NFTs from these collections.")).toBeTruthy();
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(view.getByText("Passport created")).toBeTruthy());
  expect(intents).toEqual([{ kind: "create-collection", params: { owner: BAND, name: "夜のツアー", symbol: "PASSPORT", baseUri: "ipfs://passport", collections: [addr(0x15), BLOBS], goal: 11, service: "nft-passport" } }]);
});

test("nothing offers to create a passport before its contract is deployed", () => {
  open = false;
  const form = show(<PassportCreate />, BAND);
  expect(form.getByText("Passports are not open yet.")).toBeTruthy();
  cleanup();
  expect(show(<PassportsPage />, BAND).queryByText("Create a passport")).toBeNull();
});

test("at the door: a code is read, the NFT is given, and the next person is scanned", async () => {
  const view = show(<PopDoor collection={RIO} name="Rio" onClose={() => {}} />, BAND);
  act(() => scan("https://example.com"));
  await waitFor(() => expect(view.getByText("This is not a passport code.")).toBeTruthy());
  act(() => { scan(ANA); scan(addr(0xbb)); });
  await waitFor(() => expect(view.getByText("Give the certificate")).toBeTruthy());
  expect(intents).toEqual([]);
  fireEvent.click(view.getByText("Give the certificate"));
  await waitFor(() => expect(view.getByText("Certificate given")).toBeTruthy());
  expect(intents).toEqual([{ kind: "pop-manage", params: { owner: BAND, collection: RIO, action: "issue", recipient: ANA } }]);
  fireEvent.click(view.getByText("Next person"));
  chain.claimed = [ANA];
  act(() => scan(ANA));
  await waitFor(() => expect(view.getByText("This person already received this certificate.")).toBeTruthy());
  expect(view.queryByText("Give the certificate")).toBeNull();
});
