# Portfolio redesign and on-chain asset origin

Date: 2026-12-17
Repos: `@medialane/sdk`, `medialane-backend`, `@medialane/ui`, `medialane-io`

## Intent

The portfolio on medialane.io serves two groups:

- People without crypto experience who received an asset by email (a certificate, ticket, membership, artwork, license…) and sign in to find it. They are almost all users: new accounts, no profile, one or a few items, nothing with money value.
- Experienced collectors with many items.

Each item must say what it is and where it came from (who created or issued it, when, how it arrived) for every service, not only certificates. The UI should be cleaner and more elegant.

## Decisions (from the user)

- The portfolio is the person's own space. It is not a place to introduce Medialane.
- The chain is the source of truth. The backend is not a copy of Starknet: no new stored fields or tables for origin data. Information is read from the chain when needed.
- Coverage: all asset services. Show who minted or transferred, the kind of asset and basic information.
- Long-term, clean solution, approved in this shape: a reader in the SDK, one stateless backend route, cheap reads on cards and transfer history on the item page, one UI hook, and a layout that adapts to the number of items.

## Non-goals

- Avatar, display name or profile-driven headers. New users have none.
- Money value, rights or earnings summaries for newcomers.
- Promoting the launchpad or other Medialane features on the portfolio.
- Storing, caching in the database or indexing origin data.
- The notice email and the sign-in redirect. Separate work.

## What the chain provides (verified from the deployed class ABIs)

| Family (registry service ids) | Creator / issuer | Created at | Other |
|---|---|---|---|
| IP NFT, ERC-721 (`mip-erc721`, `ip-erc721`, `data-tokenization-erc721`), class `ipNftClassHash` | `get_token_creator(token_id)` | `get_token_registered_at(token_id)` | `get_collection_id()`; parent contract `get_collection(id)` → `name`, `symbol`, `owner` |
| Editions, ERC-1155 (`mip-erc1155`), class `collection1155ClassHash` | `get_token_creator(token_id)`, `get_collection_creator()` | `get_token_registered_at(token_id)` | `IPMinted{token_id, recipient, value, uri, creator, registered_at}` |
| POP and certificates (`pop-protocol`, `certificate-emission`), class `popCollectionClassHash` | `organizer()`, fixed at deploy; only it can issue (`issue`) or publish the allowlist | mint `Transfer` block | soulbound (`Locked` event) |
| Drops (`drop-collection`), class `dropCollectionClassHash` | `organizer()`; buyers mint their own via `claim` | mint `Transfer` block | `terms`, `max_supply`, `total_minted` |
| Tickets (`ip-tickets`, `ip-ticketing`), class `ipTicketCollectionClassHash` | `owner()` | mint `TransferSingle` block | `get_ticket(id)` → `start_time`, `end_time`, `max_supply`, `minted` |
| Club (`ip-club`), class `ipClubCollectionClassHash` | `owner()` | mint `TransferSingle` block | `get_membership(id)` → same fields as tickets |
| Sponsorship licenses (`ip-sponsorship`), contract `ipSponsorship` | `LicenseMinted.author` | `LicenseMinted.minted_at` | `asset_contract`, `asset_token_id`, `expires_at`, `transferable`, `license_terms_uri` |
| External ERC-721 / ERC-1155 | none guaranteed | mint transfer block | `name()`, `symbol()`, standard via `supports_interface` |

Arrival, for every family: ERC-721 `Transfer{from, to, token_id}`, where all three are keys, and ERC-1155 `TransferSingle{operator, from, to, id, value}` / `TransferBatch`, where `operator`, `from` and `to` are keys and `id` is data. `from = 0x0` is a mint. The block gives the time (`starknet_getBlockWithTxHashes`). Transactions are sponsored by the paymaster, so the transaction's `sender_address` is never used as the minter. For ERC-1155, `operator` is the account that actually minted or transferred.

What can change after mint, which decides caching:

- Never changes: `get_token_creator` / `get_token_registered_at` (IP NFT, edition), POP and drop `organizer` (written only in the constructor), the IP collection `name` and `symbol` (no setter), license fields.
- Can change: ticket and club `owner()` (`transfer_ownership`), the IP collection `owner` (`transfer_collection_ownership`). For tickets and memberships, the issuer shown is the current organizer, `owner()`. The account that minted a given token is the `operator` of its mint event, and it is shown with the arrival on the item page.

Not verified: the source of the IP collection contracts (`collection721`, `dataTokenization721`) is not in the local repos. That `get_token_creator` is always the minting account rests on `mint(collection_id, recipient, token_uri, royalty_bps)` taking no creator argument. Confirm from the contract source before shipping.

## Design

### 1. SDK: `readAssetOrigin`

`@medialane/sdk`, new `src/starknet/asset-origin.ts`, following the `readDrop(provider, address)` pattern in `src/starknet/drop-state.ts`.

```ts
readAssetOrigin(provider: Pick<ProviderInterface, "callContract" | "getClassHashAt">, contract: string, tokenId: string): Promise<AssetOrigin>
```

- Detects the family on-chain with `getClassHashAt(contract)` against the class hashes in `src/chains.ts`, or the `ipSponsorship` address. Each family keeps a list of known class hashes, so an upgraded class can be added without code changes elsewhere.
- One adapter per family. Each adapter only makes `starknet_call` view calls, batched with `Promise.all`.
- Unknown class: falls back to the external adapter (`name`, `symbol`, standard).

```ts
interface AssetOrigin {
  family: "ip-nft" | "edition" | "pop" | "drop" | "ticket" | "membership" | "license" | "external";
  standard: "ERC721" | "ERC1155";
  creator: string | null;          // address returned by the contract
  createdAt: number | null;        // unix seconds, from the contract when it stores it
  collection: { address: string; name: string | null; symbol: string | null };
  soulbound: boolean;
  window?: { start: number | null; end: number | null };    // ticket, membership
  license?: { asset: { contract: string; tokenId: string }; expiresAt: number | null; transferable: boolean };
}
```

`readAssetArrival(provider, contract, tokenId, holder)` is separate and only for one token at a time. It runs `starknet_getEvents` filtered by keys: `to = holder`, plus the token id for ERC-721. ERC-1155 events are filtered to the id after reading, because `id` is not a key. It takes the latest match and reads its block timestamp. It returns `{ from, operator, at, minted: boolean }`.

### 2. Backend: one stateless route

- `GET /v1/assets/:contract/:tokenId/origin` → `AssetOrigin`. With `?holder=`, it also returns `arrival` from `readAssetArrival`.
- `GET /v1/assets/origins?ids=contract:tokenId,…` → `AssetOrigin[]` for portfolio pages, without arrival, capped at the page size of `/owned/:address` (20).
- Both routes live with the other live chain reads in `src/api/routes/chain-reads.ts`, call the SDK reader with the backend provider and write nothing to the database. `Cache-Control` follows what can change: long when every field is fixed (IP NFT, edition, POP, drop, license); short when the response holds `owner()` (ticket, club, IP collection owner) or `arrival`.
- SDK client: `client.api.chainReads.assetOrigin(contract, tokenId, { holder? })` and `client.api.chainReads.assetOrigins(ids)`. Both paths join `BASE_APP_ALLOW`.

The SDK reader also works against `createChainProvider` (the `/v1/rpc` proxy) for clients that want to read directly. The route exists so web, iOS, Android and agents get one answer and the RPC key stays on the server.

### 3. UI: one hook, the card, the portfolio

`@medialane/ui`:

- `useAssetOrigin(token, { holder? })` and `useAssetOrigins(tokens)` (batched, SWR, keyed by `contract:tokenId`).
- The creator label is the address the chain returned. If that address has a creator profile name, the name is shown as a label on it, never as the source.

Card (`token-card.tsx`, owner mode):

- Image, name, kind (from `family`), the creator or issuer and the date.
- The main action depends on the kind. Certificate or POP: share. Ticket or membership: open, showing the window status. Artwork or edition: view. Sell and transfer go in the ⋯ menu, and on desktop they appear on hover for tradable items.
- Share uses the existing `ShareButton` and the public asset page.

Portfolio (`portfolio-shell.tsx`, `portfolio-assets.tsx`, `portfolio-header.tsx`):

- Few items: the items are the page, shown large with their origin details and actions. They are not small cards in `CARD_GRID`.
- Many items: the grid, with search, filters by kind and sort.
- Tabs with no content are hidden. `Collections` and `Activity` join the existing `hideWhenEmpty` tabs.
- The header no longer leads with the address and XP chip.

Item page (`asset-page.tsx`): shows the origin details, and "received from / on" when the viewer holds the token (`useAssetOrigin(token, { holder })`).

External collections: kind and collection name only. No creator line, because the chain guarantees none.

Copy follows the existing voice: no "you/your", and no chain names in the interface.

## Approaches considered

1. Store origin fields in the backend (collection name, issuer, received date on `/owned`). Rejected: the backend would become a copy of the chain.
2. Each client reads the chain directly through the `/v1/rpc` proxy. Rejected as the main path: the logic would be repeated in Swift and Kotlin, and third-party app keys do not allow `starknet_getEvents`. Still possible through the SDK reader.
3. **Chosen:** an SDK reader with per-family adapters, served by one stateless backend route, with cheap view calls for lists and event reads only for a single item.

## Left to the builder

- The threshold between the few-items layout and the grid.
- The exact `Cache-Control` values.
- What "download" saves for each kind (the image, for a start).
- Performance of `starknet_getEvents`. Measure it on real tokens, bound the range by the collection's deploy block, and stop at the first (latest) match.

## Out of scope

- The Provenance tab (`/history`, all transfers by all holders) stays as it is. The full history of one ERC-1155 id can't be filtered by key on-chain (`id` is event data), so reading it live would mean scanning the whole collection. Arrival covers the holder's own question.
