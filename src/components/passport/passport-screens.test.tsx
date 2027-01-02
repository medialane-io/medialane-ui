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
const { StampDoor } = await import("./stamp-door.js");
const { PassportCreate } = await import("../launchpad/passport-create.js");

const addr = (n: number) => "0x" + n.toString(16).padStart(64, "0");
const [PASS, BAND, ANA, RIO, SP, BH] = [0xfa55, 0xba, 0xaa, 0x11, 0x12, 0x13].map(addr) as [string, string, string, string, string, string];

/** What the contracts answer, changed by a test as the chain would change. */
let chain: { passport: string[]; held: string[]; stamps: string[]; required: number; claimed: string[] };
let intents: { kind: string; params: Record<string, unknown> }[];

beforeEach(() => {
  open = true;
  chain = { passport: [], held: [], stamps: [RIO, SP, BH], required: 2, claimed: [] };
  intents = [];
});
afterEach(() => cleanup());

const felt = (yes: boolean) => [yes ? "0x1" : "0x0", "0x0"];
function client(): MedialaneClient {
  const names: Record<string, string> = { [RIO]: "Rio", [SP]: "São Paulo", [BH]: "BH" };
  const passport = (holder?: string) => ({
    contractAddress: PASS, organizer: BAND, name: "Night Tour", symbol: "NT", description: "Five shows", image: null, required: chain.required, holders: 1, createdBlock: "1",
    stamps: chain.stamps.map((contractAddress) => ({ contractAddress, name: names[contractAddress] ?? null, image: null })),
    ...(holder ? { held: chain.held, tokenId: chain.passport.includes(holder) ? "7" : null } : {}),
  });
  return {
    provider: {
      getTransactionReceipt: async () => ({ execution_status: "SUCCEEDED", events: [] }),
      callContract: async ({ contractAddress, entrypoint, calldata }: { contractAddress: string; entrypoint: string; calldata: string[] }) => {
        if (entrypoint === "organizer") return [BAND];
        if (entrypoint === "required") return ["0x" + chain.required.toString(16)];
        if (entrypoint === "stamps") return ["0x" + chain.stamps.length.toString(16), ...chain.stamps];
        if (entrypoint === "is_complete") return felt(chain.held.length >= chain.required);
        if (entrypoint === "has_claimed") return felt(chain.claimed.includes(addr(Number(BigInt(calldata[0]!)))));
        return felt(contractAddress === PASS ? chain.passport.includes(calldata[0]!) : chain.held.includes(contractAddress));
      },
    },
    createIntent: async (kind: string, params: Record<string, unknown>) => { intents.push({ kind, params }); return { id: "i1", requiresSignature: false, calls: [{}] }; },
    api: {
      passports: {
        find: async (contract: string, opts: { holder?: string } = {}) => (contract === PASS ? passport(opts.holder) : null),
        list: async (q: { holder?: string; organizer?: string; query?: string }) => ({ data: q.organizer === BAND || (!q.holder && !q.organizer && "night tour".includes(q.query ?? "")) || (q.holder && chain.passport.includes(q.holder)) ? [passport(q.holder)] : [] }),
        holders: async () => ({ data: [{ address: ANA, tokenId: "7", held: chain.held.length, complete: chain.held.length >= chain.required }], meta: { page: 1, limit: 50, total: 1, complete: chain.held.length >= chain.required ? 1 : 0 } }),
      },
      collections: { list: async () => ({ data: [RIO, SP, BH, addr(0x14)].map((contractAddress, i) => ({ contractAddress, name: ["Rio", "São Paulo", "BH", "Recife"][i], image: null })) }) },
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
  await waitFor(() => expect(view.getByText("Any 2 of 3 complete the passport.")).toBeTruthy());
  expect(view.queryByText("Manage")).toBeNull();
  fireEvent.click(view.getByText("Get this passport", { selector: "button" }));
  expect([asked, intents.length]).toEqual([1, 0]);
});

test("a person gets the passport for their own address", async () => {
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Get this passport", { selector: "button" })).toBeTruthy());
  fireEvent.click(view.getByText("Get this passport", { selector: "button" }));
  await waitFor(() => expect(view.getByText("The passport is yours")).toBeTruthy());
  expect(intents).toEqual([{ kind: "passport-manage", params: { owner: ANA, collection: PASS, action: "mint" } }]);
});

test("stamps the person already had count, and the held ones are inked", async () => {
  chain.passport = [ANA];
  chain.held = [SP];
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Show my code")).toBeTruthy());
  expect(view.getByText("1 of 2 stamps")).toBeTruthy();
  expect(view.container.querySelectorAll('[data-stamp="held"]')).toHaveLength(1);
  expect(view.container.querySelectorAll('[data-stamp="waiting"]')).toHaveLength(2);
  expect(view.queryByText(/is in your passport/)).toBeNull();
});

test("a stamp that arrives while the code is shown takes its place", async () => {
  chain.passport = [ANA];
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Show my code")).toBeTruthy());
  await act(async () => { await reread(); });
  fireEvent.click(view.getByText("Show my code"));
  expect(view.getByText("Show it at the event to get your stamp.")).toBeTruthy();
  chain.held = [RIO];
  await act(async () => { await reread(); });
  await waitFor(() => expect(view.getByText("Rio is in your passport")).toBeTruthy());
  expect(view.getByText("1 more stamp to complete Night Tour.")).toBeTruthy();
  expect(view.queryByText("Show it at the event to get your stamp.")).toBeNull();
  fireEvent.click(view.getByText("See my passport"));
  await waitFor(() => expect(view.queryByText("Rio is in your passport")).toBeNull());
  chain.held = [RIO, BH];
  await act(async () => { await reread(); });
  await waitFor(() => expect(view.getByText("Night Tour is complete.")).toBeTruthy());
});

test("removing the passport needs a second tap and names its token", async () => {
  chain.passport = [ANA];
  const view = show(<PassportPage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Remove from my account")).toBeTruthy());
  fireEvent.click(view.getByText("Remove from my account"));
  expect(intents).toEqual([]);
  fireEvent.click(view.getByText("Remove", { selector: "button" }));
  await waitFor(() => expect(intents).toEqual([{ kind: "passport-manage", params: { owner: ANA, collection: PASS, action: "burn", tokenId: "7" } }]));
});

test("only the organizer manages a passport", async () => {
  const view = show(<PassportManagePage contract={PASS} />, ANA);
  await waitFor(() => expect(view.getByText("Only its organizer can manage this passport.")).toBeTruthy());
});

test("the organizer adds an event after being told it stays", async () => {
  const view = show(<PassportManagePage contract={PASS} />, BAND);
  await waitFor(() => expect(view.getByLabelText("Add Recife")).toBeTruthy());
  expect(view.queryByLabelText("Add Rio")).toBeNull();
  fireEvent.click(view.getByLabelText("Add Recife"));
  expect(view.getByText("An added event can't be removed from the passport.")).toBeTruthy();
  fireEvent.click(view.getByText("Add stamp", { selector: "button" }));
  await waitFor(() => expect(view.getByText("Stamp added")).toBeTruthy());
  expect(intents).toEqual([{ kind: "passport-manage", params: { owner: BAND, collection: PASS, action: "add_stamp", stamp: addr(0x14) } }]);
});

test("with nobody complete there is no list to save", async () => {
  const view = show(<PassportManagePage contract={PASS} />, BAND);
  await waitFor(() => expect(view.getByText("Save the list").closest("button")!.disabled).toBe(false));
  fireEvent.click(view.getByText("Save the list"));
  await waitFor(() => expect(view.getByText("No one has completed it yet.")).toBeTruthy());
});

test("a person's passports show their progress", async () => {
  chain.passport = [ANA];
  chain.held = [RIO, SP];
  const view = show(<HeldPassports address={ANA} />, ANA);
  await waitFor(() => expect(view.getByText("Complete")).toBeTruthy());
  expect(view.getByLabelText("Night Tour").getAttribute("href")).toBe(`/passports/${PASS}`);
});

test("a passport is found by its name, or by the organizer's link", async () => {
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

test("creating: the chosen events are the stamps, and the number follows them", async () => {
  const view = show(<PassportCreate />, BAND);
  await waitFor(() => expect(view.getByText("Rio")).toBeTruthy());
  fireEvent.change(view.getByPlaceholderText("Night Tour 2027"), { target: { value: "夜のツアー" } });
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(view.getByText("Choose at least one event")).toBeTruthy());
  for (const event of ["São Paulo", "Rio", "BH"]) fireEvent.click(view.getByText(event));
  expect(view.getByText("3 of 3")).toBeTruthy();
  fireEvent.click(view.getByLabelText("Fewer"));
  fireEvent.click(view.getByText("BH"));
  expect(view.getByText("2 of 2")).toBeTruthy();
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(view.getByText("Passport created")).toBeTruthy());
  expect(intents).toEqual([{ kind: "create-collection", params: { owner: BAND, name: "夜のツアー", symbol: "PASSPORT", baseUri: "ipfs://passport", stamps: [SP, RIO], required: 2, service: "nft-passport" } }]);
});

test("nothing offers to create a passport before its contract is deployed", () => {
  open = false;
  const form = show(<PassportCreate />, BAND);
  expect(form.getByText("Passports are not open yet.")).toBeTruthy();
  cleanup();
  expect(show(<PassportsPage />, BAND).queryByText("Create a passport")).toBeNull();
});

test("at the door: a code is read, the stamp is given, and the next person is scanned", async () => {
  const view = show(<StampDoor collection={RIO} name="Rio" onClose={() => {}} />, BAND);
  act(() => scan("https://example.com"));
  await waitFor(() => expect(view.getByText("This is not a passport code.")).toBeTruthy());
  act(() => { scan(ANA); scan(addr(0xbb)); });
  await waitFor(() => expect(view.getByText("Give the stamp")).toBeTruthy());
  expect(intents).toEqual([]);
  fireEvent.click(view.getByText("Give the stamp"));
  await waitFor(() => expect(view.getByText("Stamp given")).toBeTruthy());
  expect(intents).toEqual([{ kind: "pop-manage", params: { owner: BAND, collection: RIO, action: "issue", recipient: ANA } }]);
  fireEvent.click(view.getByText("Next person"));
  chain.claimed = [ANA];
  act(() => scan(ANA));
  await waitFor(() => expect(view.getByText("This person already received this stamp.")).toBeTruthy());
  expect(view.queryByText("Give the stamp")).toBeNull();
});
