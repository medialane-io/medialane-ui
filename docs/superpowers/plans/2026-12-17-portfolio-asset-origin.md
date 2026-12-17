# Portfolio Asset Origin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every asset in the medialane.io portfolio shows where it came from, read live from the chain. The portfolio adapts to one-item newcomers and many-item collectors.

**Architecture:** An SDK reader (`readAssetOrigin`, `readAssetArrival`) detects the contract family by class hash and makes view calls or event reads. The backend serves it statelessly next to the existing live chain reads (`chain-reads.ts`). `@medialane/ui` consumes it through one hook, used by the token card, the portfolio and the asset page. medialane.io bumps the packages.

**Tech Stack:** TypeScript, starknet.js 10, zod 4, Hono, React, SWR, bun test, @testing-library/react.

**Spec:** `medialane-ui/docs/superpowers/specs/2026-12-17-portfolio-asset-origin-design.md`

## Global Constraints

- The chain is the source of truth. No database writes, tables or stored fields for origin data, in any task.
- The paymaster sends the transactions, so a transaction's `sender_address` is never used as a creator or minter.
- Repos and order: `medialane-sdk` (Tasks 1–3) → `medialane-backend` (Task 4) → `medialane-ui` (Tasks 5–9) → `medialane-io` (Task 10). Each repo works on branch `portfolio-asset-origin`. Never commit to `main`.
- Versions: `@medialane/sdk` 0.256.0 → 0.257.0. `@medialane/ui` 0.438.0 → 0.439.0.
- Commit messages are technical only. End each with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- UI copy: never "you/your/we", no chain names, no "!". Every new string goes through `t()` and gets a `pt` entry.
- The theme can be light or dark. Use only the existing tokens (`bg-card`, `text-muted-foreground`, …).
- Addresses are compared with `normalizeAddress("STARKNET", …)`, and class hashes by `BigInt`, never as raw strings.

## Review Focus

1. A token that no longer exists (a burned POP) or a view call that reverts. Expected: that field is `null`, and the rest of the origin still renders. Tested in Task 1.
2. A ticket or membership whose `start_time` / `end_time` is `0`. Expected: `null`, never a 1970 date. Tested in Task 1.
3. A holder who sold the token and later received it again. Expected: the arrival is the latest transfer to them. Tested in Task 2.
4. ERC-1155 transfers of other ids to the same holder. Expected: ignored. Tested in Task 2.
5. A batch request with more than 20 ids, a malformed id, or one contract that fails. Expected: 400 for the first two, and `null` at that index for a failure, without failing the whole batch. Tested in Task 4.

---

### Task 1: SDK reader for asset origin (view calls)

**Files:**
- Create: `medialane-sdk/src/starknet/asset-origin.ts`
- Test: `medialane-sdk/src/starknet/asset-origin.test.ts`
- Modify: `medialane-sdk/src/starknet/index.ts` (export the new names)

**Interfaces:**
- Produces:
  ```ts
  export type AssetFamily = "ip-nft" | "edition" | "pop" | "drop" | "ticket" | "membership" | "license" | "external";
  export interface AssetOrigin {
    family: AssetFamily;
    standard: "ERC721" | "ERC1155" | null;
    creator: string | null;          // normalized address
    createdAt: number | null;        // unix seconds
    collection: { address: string; name: string | null; symbol: string | null };
    soulbound: boolean;
    window: { start: number | null; end: number | null } | null;
    license: { asset: { contract: string; tokenId: string }; expiresAt: number | null; transferable: boolean } | null;
  }
  export type OriginProvider = Pick<ProviderInterface, "callContract" | "getClassHashAt" | "getEvents" | "getBlockWithTxHashes">;
  export function detectAssetFamily(provider: Pick<ProviderInterface, "getClassHashAt">, contract: string): Promise<AssetFamily>;
  export function readAssetOrigin(provider: OriginProvider, contract: string, tokenId: string): Promise<AssetOrigin>;
  export const ASSET_FAMILY_START_BLOCK: Record<AssetFamily, number>;
  ```

Family detection uses `getStarknetCoordinates("STARKNET")`. It compares `BigInt(getClassHashAt(contract))` against `ipNftClassHash` (ip-nft), `collection1155ClassHash` (edition), `popCollectionClassHash` (pop), `dropCollectionClassHash` (drop), `ipTicketCollectionClassHash` (ticket) and `ipClubCollectionClassHash` (membership). The contract address equal to `ipSponsorship` is license. Anything else is external. Keep the lists in one `const FAMILY_CLASSES: Record<…, string[]>`, so an upgraded class hash is one added entry.

Per family (calldata for the token id is `[low, high]` from `cairo.uint256`):

| family | standard | creator | createdAt | window | soulbound |
|---|---|---|---|---|---|
| ip-nft | ERC721 | `get_token_creator(id)` | `get_token_registered_at(id)` | null | false |
| edition | ERC1155 | `get_token_creator(id)` | `get_token_registered_at(id)` | null | false |
| pop | ERC721 | `organizer()` | null | null | true |
| drop | ERC721 | `organizer()` | null | null | false |
| ticket | ERC1155 | `owner()` | null | `get_ticket(id)` felts [4], [5] | false |
| membership | ERC1155 | `owner()` | null | `get_membership(id)` felts [4], [5] | false |
| external | via `supports_interface` (SRC5 ids `0x33eb2f…943` ERC721, `0x6114a8…b52` ERC1155) | null | null | null | false |

For every family, `collection.name` and `collection.symbol` come from `name()` / `symbol()` on the token contract, decoded with `byteArray.stringFromByteArray` from starknet. If that fails, fall back to a shortstring felt. Each view call is wrapped: a revert gives `null` for that field only. The license family is filled in by Task 2 (`readLicenseOrigin`). Until then, `readAssetOrigin` returns `family: "license"` with null fields.

`ASSET_FAMILY_START_BLOCK`: ip-nft `min(collection721StartBlock, dataTokenization721StartBlock)`, edition `collection1155StartBlock`, pop `popFactoryStartBlock`, drop `dropFactoryStartBlock`, ticket `ipTicketsStartBlock`, membership `ipClubFactoryStartBlock`, license `ipSponsorshipStartBlock`, external `0`.

- [ ] **Step 1: Write the failing tests** (fake provider in the style of `drop-state.test.ts`: `getClassHashAt` returns a class hash; `callContract` answers by entrypoint)

```ts
test("ip-nft: creator and registration time come from the token contract", async () => {
  // getClassHashAt → SN.ipNftClassHash; get_token_creator → ["0xabc"]; get_token_registered_at → ["0x65"]; name → byteArray("Kittens"), symbol → byteArray("KAT")
  expect(await readAssetOrigin(p, NFT, "7")).toEqual({ family: "ip-nft", standard: "ERC721", creator: pad("0xabc"), createdAt: 101,
    collection: { address: pad(NFT), name: "Kittens", symbol: "KAT" }, soulbound: false, window: null, license: null });
});
test("pop: issuer is the organizer and the item is soulbound", …expect(o.creator).toBe(pad("0x1")); expect(o.soulbound).toBe(true));
test("ticket: window from get_ticket; zero times are null", …get_ticket → ["0x64","0x0","0x3","0x0","0x0","0x2710", …] → window {start:null,end:10000});
test("a reverted view call nulls that field only", …get_token_creator throws → creator null, createdAt 101);
test("an upgraded class hash in FAMILY_CLASSES is detected", …);
test("unknown class hash is external, standard from supports_interface", …);
test("class hashes compare by value, not by leading zeros", …getClassHashAt → "0x12d3ae…" without padding → "ip-nft");
```

- [ ] **Step 2: Run to verify failure.** Run `cd medialane-sdk && bun test src/starknet/asset-origin.test.ts`. Expected: FAIL, "Cannot find module './asset-origin.js'".
- [ ] **Step 3: Implement** `detectAssetFamily` and `readAssetOrigin` in `src/starknet/asset-origin.ts`, and export them, the types, `OriginProvider` and `ASSET_FAMILY_START_BLOCK` from `src/starknet/index.ts`.
- [ ] **Step 4: Run the tests and typecheck.** Run `bun test src/starknet/asset-origin.test.ts && bun run typecheck`. Expected: PASS, no type errors.
- [ ] **Step 5: Commit.**
```bash
git checkout -b portfolio-asset-origin
git add src/starknet/asset-origin.ts src/starknet/asset-origin.test.ts src/starknet/index.ts
git commit -m "Read an asset's family, creator and collection from its contract"
```

### Task 2: SDK event reads, for arrival and sponsorship licenses

**Files:**
- Create: `medialane-sdk/src/starknet/asset-events.ts`
- Test: `medialane-sdk/src/starknet/asset-events.test.ts`
- Modify: `medialane-sdk/src/starknet/asset-origin.ts` (the license family calls `readLicenseOrigin`), `src/starknet/index.ts`

**Interfaces:**
- Consumes: `OriginProvider`, `AssetFamily`, `ASSET_FAMILY_START_BLOCK`, `detectAssetFamily` from Task 1.
- Produces:
  ```ts
  export interface AssetArrival { from: string; operator: string | null; at: number; minted: boolean }
  export function readAssetArrival(provider: OriginProvider, contract: string, tokenId: string, holder: string): Promise<AssetArrival | null>;
  export function readLicenseOrigin(provider: OriginProvider, tokenId: string): Promise<Pick<AssetOrigin, "creator" | "createdAt" | "license">>;
  ```

Event reads page through `provider.getEvents({ address, from_block: { block_number: ASSET_FAMILY_START_BLOCK[family] }, to_block: "latest", keys, chunk_size: 100, continuation_token })` until there's no token.

- ERC-721 (`ip-nft`, `pop`, `drop`, `external` 721): keys `[[sel("Transfer")], [], [holder], [low], [high]]`. `from = keys[1]`, `operator = null`.
- ERC-1155 (`edition`, `ticket`, `membership`, `external` 1155): keys `[[sel("TransferSingle")], [], [], [holder]]`. Keep events where `data[0..1]` as u256 equals the id. `operator = keys[1]`, `from = keys[2]`. Also read `TransferBatch` with the same keys. Its data is `ids` (a length-prefixed u256 array) then `values`. Keep it if `ids` contains the id.
- The arrival is the matching event with the highest `block_number`. Events come in ascending order, so read every page of the holder-filtered matches and take the last. `at = getBlockWithTxHashes(block_number).timestamp`. `minted = BigInt(from) === 0n`. No match gives `null`.
- License: on `SN.ipSponsorship`, keys `[[sel("LicenseMinted")], [low], [high]]`. Keys are `[sel, id.low, id.high, recipient, author]`. Data is `asset_contract, asset_token_id(low, high), expires_at, transferable, royalty_bps, license_terms_uri(ByteArray: n_full, …words, pending, pending_len), minted_at`. `creator = author`, `createdAt = minted_at`, and `expiresAt` is `0 → null`.

- [ ] **Step 1: Write the failing tests**
```ts
test("ERC-721 arrival: latest transfer to the holder wins", …two Transfer events to holder at blocks 10 and 30 → from of block 30, at = timestamp of block 30);
test("a mint has minted true and from 0x0", …);
test("ERC-1155 arrival ignores other ids to the same holder", …TransferSingle id 5 at block 40, id 7 at block 20, ask 7 → block 20);
test("ERC-1155 arrival finds the id inside a TransferBatch", …);
test("operator is kept for ERC-1155 and null for ERC-721", …);
test("pages are followed through continuation_token", …match only on page 2 → found);
test("no transfer to the holder gives null", …);
test("license origin decodes author, asset, expiry and minted_at past the ByteArray", …license_terms_uri of 1 full word + pending → minted_at read at the right offset);
```
- [ ] **Step 2: Run to verify failure.** Run `bun test src/starknet/asset-events.test.ts`. Expected: FAIL, missing module.
- [ ] **Step 3: Implement** `readAssetArrival` and `readLicenseOrigin` in `src/starknet/asset-events.ts`. Wire the license family in `readAssetOrigin` (`standard: "ERC721"`, `collection` from `name()` / `symbol()`). Export from `src/starknet/index.ts`.
- [ ] **Step 4: Run.** Run `bun test src/starknet && bun run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Read an asset's arrival and sponsorship license from its events"`

### Task 3: SDK wire schema, client methods, app allowlist, release 0.257.0

**Files:**
- Modify: `medialane-sdk/src/contract/chainReads.ts`, `src/contract/index.ts`, `src/api/domains/chainReads.ts`, `src/server/app-allowlist.ts`, `src/index.ts`, `package.json` (version), `CHANGELOG.md`
- Test: `medialane-sdk/src/api/domains.test.ts` (or a new `src/api/client.assetOrigin.test.ts` following `client.sponsorship.test.ts`), `src/server/app-allowlist.test.ts`

**Interfaces:**
- Consumes: `AssetOrigin`, `AssetArrival` (Tasks 1–2).
- Produces:
  ```ts
  export const assetOriginSchema: z.ZodType<AssetOrigin>;            // src/contract/chainReads.ts
  export const assetArrivalSchema: z.ZodType<AssetArrival>;
  // ChainReadsApi additions:
  assetOrigin(contract: string, tokenId: string, opts?: { holder?: string }): Promise<{ origin: AssetOrigin; arrival: AssetArrival | null } | null>;
  assetOrigins(ids: ReadonlyArray<{ contract: string; tokenId: string }>): Promise<(AssetOrigin | null)[]>;
  ```
- Paths: `GET /v1/assets/{contract}/{tokenId}/origin[?holder=]` and `GET /v1/assets/origins?ids=contract:tokenId,contract:tokenId`. Addresses go through `t.addr`. The client splits more than 20 ids into requests of 20 and concatenates the results in order.
- `BASE_APP_ALLOW.GET` gains `/^assets\/[^/]+\/[^/]+\/origin$/` and `/^assets\/origins$/`.

- [ ] **Step 1: Write the failing tests.** `assetOrigin` calls the origin path with `holder` normalized and parses the envelope. `assetOrigins` with 45 ids makes 3 requests (20, 20, 5) and returns 45 entries in order. The allowlist accepts `assets/0xabc/7/origin` and `assets/origins`, and rejects `assets/0xabc/7`.
- [ ] **Step 2: Run to verify failure.** Run `bun test src/api src/server/app-allowlist.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the schemas, client methods and allowlist entries. Bump `package.json` to `0.257.0` and add a CHANGELOG entry.
- [ ] **Step 4: Run the full gate.** Run `bun run typecheck && bun test && bun run build`. Expected: all pass, and `dist/` builds.
- [ ] **Step 5: Commit.** `git commit -m "Asset origin schemas, chain-read client methods and app routes; release 0.257.0"`

### Task 4: Backend routes (stateless)

**Files:**
- Modify: `medialane-backend/src/api/routes/chain-reads.ts`, `package.json` (`@medialane/sdk` 0.257.0)
- Test: `medialane-backend/src/api/routes/chain-reads.test.ts`

**Interfaces:**
- Consumes: `readAssetOrigin`, `readAssetArrival` from `@medialane/sdk/starknet`. The provider is the route factory's `provider()` (a fake in tests, `createProvider()` in production).
- Produces: `GET /v1/assets/:contract/:tokenId/origin` → `{ data: { origin, arrival } | null }`, and `GET /v1/assets/origins?ids=` → `{ data: (AssetOrigin | null)[] }`.

Rules:
- `tokenId` must match `/^\d+$/`. `ids` has at most 20 entries, each `0x…:digits`. Otherwise 400 `{ error }`.
- A thrown `readAssetOrigin` gives `data: null` (single route) or `null` at that index (batch).
- `Cache-Control`:
  - `public, max-age=86400` when every origin's family is in `ip-nft | edition | pop | drop | license | external` and there is no `holder`.
  - `public, max-age=60` when any origin is a `ticket` or `membership`.
  - `private, max-age=60` with `holder`.
- No `prisma` import in this file. Grep for it in Step 4.

- [ ] **Step 1: Write the failing tests** (extend `build()` with `getClassHashAt`, `getEvents` and `getBlockWithTxHashes` fakes)
```ts
test("origin of an IP NFT is read live and cached for a day", …status 200, data.origin.creator, header "public, max-age=86400");
test("holder adds arrival and makes the response private", …);
test("a ticket origin is cached for a minute", …);
test("a contract that fails gives data null", …);
test("batch keeps order and nulls the failing id", …3 ids, middle fails → [o, null, o]);
test("batch over 20 ids or a malformed id is 400", …21 ids → 400; "0xabc:x" → 400);
```
- [ ] **Step 2: Run to verify failure.** Run `bun test src/api/routes/chain-reads.test.ts`. Expected: FAIL (404).
- [ ] **Step 3: Implement** both routes in `createChainReadRoutes`, and bump `@medialane/sdk` to `0.257.0` (`bun install`).
- [ ] **Step 4: Run.** Run `bun test src/api/routes/chain-reads.test.ts && bun run typecheck && ! grep -n prisma src/api/routes/chain-reads.ts`. Expected: PASS, and no prisma match.
- [ ] **Step 5: Commit.** `git commit -m "Serve an asset's origin and arrival from live chain reads"`

### Task 5: UI hook `useAssetOrigin` / `useAssetOrigins`

**Files:**
- Create: `medialane-ui/src/utils/use-asset-origin.ts`
- Test: `medialane-ui/src/utils/use-asset-origin.test.tsx`
- Modify: `medialane-ui/package.json` (`@medialane/sdk` devDependency 0.257.0, peer `>=0.257.0 <1.0.0`), `src/index.ts` (export the hooks)

**Interfaces:**
- Consumes: `client.api.chainReads.assetOrigin` / `assetOrigins` (Task 3), via `useMedialaneApp().getClient()` as in `use-tiers.ts`.
- Produces:
  ```ts
  export function originKey(t: { contractAddress: string; tokenId: string }): string; // `${normalized contract}:${tokenId}`
  export function useAssetOrigin(token: { contractAddress: string; tokenId: string } | null, opts?: { holder?: string | null }):
    { origin: AssetOrigin | null; arrival: AssetArrival | null; isLoading: boolean };
  export function useAssetOrigins(tokens: ReadonlyArray<{ contractAddress: string; tokenId: string }>):
    { origins: ReadonlyMap<string, AssetOrigin>; isLoading: boolean };
  ```
SWR keys: `["asset-origin", key, holder ?? ""]` for one token. `useAssetOrigins` splits the tokens into chunks of 20 in list order and keeps one SWR entry per chunk, keyed `["asset-origins", ...chunkKeys]`, so earlier pages are not fetched again as more load.

- [ ] **Step 1: Write the failing tests.** One request per page of 20 tokens. Origins come back keyed by `originKey`. Scrolling to a second page requests only the new ids. `holder` changes the key.
- [ ] **Step 2: Run to verify failure.** Run `cd medialane-ui && bun test src/utils/use-asset-origin.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Run `bun test src/utils/use-asset-origin.test.tsx && bun run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git checkout -b portfolio-asset-origin && git commit -m "useAssetOrigin and useAssetOrigins hooks over the chain-read client"`

### Task 6: Origin line and owner card actions

**Files:**
- Create: `medialane-ui/src/components/asset-origin-line.tsx`
- Modify: `medialane-ui/src/components/token-card.tsx`
- Test: `medialane-ui/src/components/asset-origin-line.test.tsx`, `src/components/token-card.test.tsx`

**Interfaces:**
- Consumes: `AssetOrigin`, `AssetArrival`. `useCreatorProfile(address)` gives the label (`profile?.name`, else `shortenAddress("STARKNET", address)`). `useFormat()` formats dates.
- Produces:
  ```ts
  export function AssetOriginLine(props: { origin: AssetOrigin; arrival?: AssetArrival | null; className?: string }): JSX.Element | null;
  // TokenCardProps gains: origin?: AssetOrigin | null
  ```

Copy, exact, through `t()`:
- creator by family: ip-nft and edition `Created by {name}`; pop `Issued by {name}`; drop `Released by {name}`; ticket and membership `Organized by {name}`; license `Licensed by {name}`; external: no creator line.
- date, when `createdAt`: ` · {date}`
- arrival: minted `Received on {date}`; otherwise `Received from {name} on {date}`
- The line links the name to the creator's profile (`profileHref({ address })`).

Owner card (`isOwner`):
- Below the name, `<AssetOriginLine origin={origin} />` when `origin` is present.
- The main button depends on `origin?.family ?? tokenKind`:
  - pop: `ShareButton` (`title` = name, `url` = `window.location.origin + assetHref`)
  - ticket and membership: a link `Open` to the asset page
  - everything else: a link `View` to the asset page
- `Sell` leaves the main row. It stays in the ⋯ menu (it is already there) and, for tradable items (`!soulbound && !listingOrder && onList`), also appears as an overlay button on the image, shown only on `md:group-hover`.
- The non-owner card is unchanged.

- [ ] **Step 1: Write the failing tests**
```ts
test("certificate card: share is the main action, no sell", …);
test("ticket card: Open links to the asset page", …);
test("tradable owner card keeps Sell in the menu and the hover overlay, View as main", …);
test("origin line: 'Created by' with profile name and date; short address without a profile", …);
test("origin line: external family shows no creator line", …);
test("arrival: minted reads 'Received on', a transfer reads 'Received from … on …'", …);
test("non-owner card unchanged", …existing tests keep passing);
```
- [ ] **Step 2: Run to verify failure.** Run `bun test src/components/token-card.test.tsx src/components/asset-origin-line.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Run the same command plus `bun run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Origin line on owner cards; main action follows the asset family"`

### Task 7: Portfolio assets: showcase for a few items, toolbar for many

**Files:**
- Create: `medialane-ui/src/components/portfolio-showcase.tsx`, `src/components/portfolio-assets-toolbar.tsx`
- Modify: `medialane-ui/src/components/portfolio-assets.tsx`
- Test: `medialane-ui/src/components/portfolio-assets.test.tsx`

**Interfaces:**
- Consumes: `useAssetOrigins(tokens)` (Task 5), `TokenCard` with `origin` and `AssetOriginLine` (Task 6), `tokenKind` (`utils/token-kind.ts`), the existing `useActions`.
- Produces: `export const SHOWCASE_MAX = 4;` from `portfolio-assets.tsx`.

Behavior:
- `tokens.length <= SHOWCASE_MAX && !hasMore` shows `PortfolioShowcase`. There's one large row per item: the image (square, up to 320px, stacked above the text on phones), then the kind label, name, `AssetOriginLine`, the description clamped to 3 lines, and the same main action and ⋯ menu as the card, plus a `Download` link (`<a download>` to the resolved image URL) when the item has an image.
- Otherwise it shows the existing `CARD_GRID` with `PortfolioAssetsToolbar` above it:
  - a search input (matches `metadata.name`, case-insensitive)
  - kind chips (`All` plus one chip per `tokenKind` present among the loaded tokens)
  - a sort select: `Newest` (server order) or `Name`
- Filtering and sorting apply to the loaded tokens. `LoadMoreSentinel` keeps loading.
- The empty state is unchanged.

- [ ] **Step 1: Write the failing tests.** Two tokens render the showcase, with descriptions, origin lines and a Download link. Five tokens render the grid and toolbar. Searching "piece 2" leaves one card. The ticket chip leaves only tickets. Name sort orders A→Z.
- [ ] **Step 2: Run to verify failure.** Run `bun test src/components/portfolio-assets.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Run `bun test src/components/portfolio-assets.test.tsx && bun run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Portfolio shows a few assets as a showcase and many with search, kind filters and sort"`

### Task 8: Portfolio header and tabs

**Files:**
- Modify: `medialane-ui/src/components/portfolio-header.tsx`, `src/components/portfolio-shell.tsx`
- Test: `medialane-ui/src/components/portfolio-shell.test.tsx`

**Interfaces:**
- Consumes: `useCollectionsByOwner(address)` (`utils/use-collections.ts`), `useActivitiesByAddress(address)` (the hook `portfolio-activity.tsx` uses), `visiblePortfolioTabs`.

Behavior:
- The header title is `Portfolio`. The address moves from the subtitle to a compact `AddressDisplay` (`chars={4}`, `text-xs text-muted-foreground`, copy kept) in the action area. The score chip renders only when `totalXp > 0`.
- `collections` and `activity` in `PORTFOLIO_TABS` get `hideWhenEmpty: true`, with presence from `collections.length > 0` and `activities.length > 0` (`undefined` while loading). `assets` stays always visible.

- [ ] **Step 1: Write the failing tests.** A new account with no collections and no activity shows only Assets. An account with a collection shows Collections. On `/portfolio/collections` that tab stays visible even when empty. 0 XP shows no chip, and 20 XP shows it. The full address is not rendered as the subtitle.
- [ ] **Step 2: Run to verify failure.** Run `bun test src/components/portfolio-shell.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Run `bun test src/components/portfolio-shell.test.tsx && bun run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Portfolio header without the address lead; empty Collections and Activity tabs hidden"`

### Task 9: Asset page origin, translations, release 0.439.0

**Files:**
- Modify: `medialane-ui/src/components/asset-page.tsx` (render `AssetOriginLine` under `AssetCollectionBar`), `src/i18n/catalog/pt.ts`, `package.json` (0.439.0), `CHANGELOG.md` if present
- Test: `medialane-ui/src/components/asset-page.test.tsx` (existing)

**Interfaces:**
- Consumes: `useAssetOrigin({ contractAddress, tokenId }, { holder: market.isOwner ? walletAddress : null })` and `AssetOriginLine` with `arrival`.

- [ ] **Step 1: Write the failing tests.** The page shows "Issued by …" for a POP. A holder sees "Received on …". A visitor who doesn't hold it sees no arrival, and no `holder` is sent.
- [ ] **Step 2: Run to verify failure.** Run `bun test src/components/asset-page.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Add the `pt` entries for every new string from Tasks 6–9 and bump to `0.439.0`.
- [ ] **Step 4: Run the full gate.** Run `bun run i18n:missing && bun run typecheck && bun test && bun run build`. Expected: no missing strings, and everything passes.
- [ ] **Step 5: Commit.** `git commit -m "Asset page shows origin and the holder's arrival; pt strings; release 0.439.0"`

### Task 10: medialane.io picks up the packages

**Files:**
- Modify: `medialane-io/package.json` (`@medialane/sdk` 0.257.0, `@medialane/ui` 0.439.0), `bun.lock`
- Test: `medialane-io/src/app/api/proxy/v1/[...path]/allowlist.access.test.ts`. Also update `allowlist.snapshot.test.ts`, which records the full allowlist and changes with the SDK.

- [ ] **Step 1: Write the failing test.** Add to `allowlist.access.test.ts` that `isPathAllowed("GET", "assets/0xabc/7/origin")` and `isPathAllowed("GET", "assets/origins")` are `true`.
- [ ] **Step 2: Run to verify failure.** Run `cd medialane-io && bun test src/app/api/proxy`. Expected: FAIL (sdk 0.255.0 lacks the routes).
- [ ] **Step 3: Bump both packages** on branch `portfolio-asset-origin` and run `bun install`.
- [ ] **Step 4: Run the full gate.** Run `bun test && bunx tsc --noEmit && bun run build`. Expected: all pass.
- [ ] **Step 5: Commit.** `git commit -m "@medialane/sdk 0.257.0, @medialane/ui 0.439.0: portfolio asset origin"`
