# Changelog

## [0.488.0] — 2027-01-02

Needs `@medialane/sdk` 0.267.0 and the new peer `jsqr`.

### Added

- NFT Passport screens: `PassportCreate`, `PassportsPage`, `PassportManagePage`, `PassportPage`, `HeldPassports` and `FindPassports`, with `PassportCover`, `PassportCollections`, `PassportProgress` and `PassportCodeDialog` for apps that lay out their own.
- The Launchpad lists NFT Passport once its contract is deployed (`passportAvailable`). Apps need `/passports/[contract]` and, for creators, `/launchpad/passport`, `/launchpad/passport/create` and `/launchpad/passport/[contract]/manage`.
- `PASSPORTS_TAB`: a portfolio tab for apps with a `/portfolio/passports` page.
- `LinkAccount`, `ApproveLink` and `LinkAccountSection`: use a wallet from another Medialane app. The app that holds it shows `ApproveLink` at `/link` with the list of apps that may ask (`otherWalletApps` in the SDK); the other passes `linkFrom` to `ConnectAccount` and `FinishAccount`. Needs the backend's `users/me/wallet/link`.
- `OnboardingGate`, `createMessages` and, from the new `@medialane/ui/i18n-routes`, `localeRewrites` and `localeRedirects`: what every app with the Media Wallet and several languages had a copy of. `@medialane/ui/i18n-tools` adds `catalogProblems` and `missingTranslations` to check an app's translations.
- `--ml-page-top`: the space pages leave at the top for a floating header, 5rem unless the app sets it.
- `PopDoor`, also on the POP event's page: read a person's code with the camera and give them the event's certificate. The app's `Permissions-Policy` must allow the camera.

### Changed

- Passports are soulbound everywhere, so they have no market, transfer or remix.

## [0.487.0] — 2027-01-02

### Added

- `CollapsibleSection` takes `tone`, `orange` or `rose`: it fills the section and marks what is selected inside it.
- `ClaimRail` takes `title`, the heading above what is included.

### Changed

- Every creation form, and the Sell and Offer windows, share one design: taller fields with a visible border, separate option buttons, more space, a large image area, and the moving brand border on the main button.
- NFT forms ask for the name, description and content type before the cover image. The links or document of a content type are next to it, no longer under More details.
- The Limited Edition form mints to the signed-in account. It no longer asks where to send the copies.
- The panel beside each form describes ownership, license and authorship in plain words.
- `--input` is darker, so field borders can be seen.
- NFT Drop, the claim forms and Add to Medialane use the same design. In a drop, the content type has its own field, outside the license terms.
- Launchpad forms and cards describe each feature without "you" or "your".

### Fixed

- Sell and Offer label the price of a Limited Edition "Price per copy" in every language. Sell shows how many copies the owner holds and refuses more.

### Removed

- The `tone` of `ToggleGroup`.

## [0.486.0] — 2026-12-31

### Added

- `CanvasDialog`: a phone-shaped window built on `Dialog`. While `busy` it stays open.
- `useTransaction` returns `maybeSent`: after a failure, whether the transaction was sent or may have been.

### Changed

- `MediaWalletOverlay` opens in `CanvasDialog`, at the same layer as other dialogs, so a dialog opened later is on top of it. Back returns to the previous screen.
- Sending a token has its own review and result screens. The review shows the whole recipient address. While a transfer runs, the wallet stays open on it.
- A transfer that was sent, or may have been, is not offered again. The result links to the transaction or to Activity.
- The command menu's keyboard shortcut does nothing while a dialog is open, where the menu could not be used.

### Fixed

- Sending a token reads a comma as the decimal mark, and shows amounts with the mark of the reader's language. An amount with several marks, or more decimals than the token has, is refused.
- Sending to the zero address, to the account's own address or to the token's contract is refused.

### Removed

- `useWalletWrite`. Use `useTransaction`.
- The Media Wallet's pull gesture and its hidden balances setting.

## [0.485.0] — 2026-12-30

### Added

- Private Subscriptions on the Launchpad, in the command menu and in the footer. It opens `/launchpad/subscriptions`, so an app needs that page before updating.

## [0.484.0] — 2026-12-30

### Added

- Private subscriptions: `SubscriptionsPage`, `SubscriptionCreate` and `SubscriptionPage`. They have no Launchpad card yet. Requires `@medialane/sdk` 0.266.0.

## [0.483.0] — 2026-12-30

### Changed

- Site footer: the feature descriptions and the "Open infrastructure" link from 0.481.0 are back.

## [0.482.0] — 2026-12-30

### Changed

- Site footer: plain descriptions of royalties, fees, open source and privacy.

### Removed

- Site footer: the "Open infrastructure" link and the open format, independent records and community governance lines.

## [0.481.0] — 2026-12-30

### Changed

- Redesigned Pix deposits: quick amounts, a price breakdown and a copy button. Requires `@medialane/sdk` 0.265.0.

### Removed

- Boleto deposits.

## [0.480.0] — 2026-12-30

### Changed

- Adding funds with Pix or boleto takes an amount in reais. Requires `@medialane/sdk` 0.264.0.

## [0.479.0] — 2026-12-28

### Added

- `FundAccountPanel`: add funds with Pix or boleto.

### Changed

- Requires `@medialane/sdk` 0.262.0.

## [0.478.0] — 2026-12-28

### Changed

- The network fee dialog says why Medialane is not covering the fee, and what happens with and without paying it.
- A transaction the contract refuses shows the contract's reason. It no longer reads "Check the balance and try again."
- Error messages from `describeError` say what happened and what to do next, without relying on a title.

### Removed

- `NOT_EXECUTABLE`.

## [0.477.0] — 2026-12-28

### Added

- `ConnectAccount`: the `/connect` page. Signs in by email, gets the Media Wallet working on this browser, then goes to `redirect_url` or the app's home.
- `FinishAccount`: the page that finishes the wallet of someone already signed in.
- `SignInFlow`: the same steps without the page around them. `newAccounts` says whether a new address is registered right away or confirms its email with a code first.
- `safeRelativePath`: a redirect target only when it stays on this site.
- The `value-prop-track` and `value-prop-fade` styles.

### Changed

- `checkWalletStep` no longer fails when the chain cannot say whether this browser's key is on the wallet: only a definite answer counts against the key.

## [0.476.0] — 2026-12-28

### Added

- `NewBrowserWallet`: the ways forward for someone signed in on a browser without their wallet's key: recovery key, link by email, new wallet, another email, support.
- `RecoveryKeyRestore`: opens the signed-in account's wallet on this browser with its recovery key.

### Changed

- `RecoverySettingsPage` takes `wallet` and the app's sign-in `gate`, and includes switching to another wallet with its recovery key.
- `WalletSettingsPage` and `DevicesSettingsPage` take the `AppWallet` as `wallet` and read the address, key and status themselves.
- A recovery key that is incomplete, does not open a wallet, or cannot be checked now says which.

## [0.475.0] — 2026-12-28

### Added

- `useWalletSession(wallet)`: the signed-in account's Media Wallet on this browser, with its signer and status. A saved key is used only when it belongs to the account's wallet and is still on it.
- `useWalletWrite(wallet)`: signs and sends with that wallet, and succeeds once the transaction went through onchain.
- `useWalletAdapter(wallet)`: the wallet part of `MedialaneAppProvider`'s value.
- `useSessionEmail`, `checkWalletStep` and `refreshWalletStep`.
- `createAppWallet` also returns `getClient`; its result is the new type `AppWallet`.

### Changed

- `MediaWalletOverlay` takes the `AppWallet` as `wallet` and reads the session, email and wallet itself.
- `EmailSettingsPage` only takes `api`.

### Removed

- `MediaWalletOverlay`'s `useWalletSession`, `useWriteAction`, `useAccountEmail` and `useEmailStatus`, and the types `MediaWalletSession` and `WalletWriteAction`.

## [0.474.0] — 2026-12-28

### Added

- `CoinPage`: price with its dollar value, supply, market cap, contract guarantees and description of a coin. `actions` adds what the app offers, such as trading; `settingsHref` links the creator to the coin's settings.
- `UsernameClaimSection`: check, claim and follow a username. `signIn` replaces the form in apps where signing in is a separate step.
- `ProfilePreview` and the `ProfileForm` type.
- `useCoins`, `useCoin` and `useCoinsByCreator`.

### Changed

- `CoinsPage` loads its own coins and prices, and only takes `action`. `CoinRow` reads its own price and links to the coin's page unless `href` is given.
- Portuguese: a coin's supply is "fornecimento", was "estoque".
- `CoinGuarantees` shows its details in the interface language.

### Removed

- `CoinsExplorer`, `useCoinSupply` and the types `UseCoins`, `UsePriceMap`, `UseCoinPrice` and `CoinCounts`.

## [0.473.0] — 2026-12-27

### Changed

- Sponsorship, collection, ticket, membership, mint, drop, POP, coin and comment screens create their transactions with `client.createIntent`: the app builds each one and the backend compares it with its own. A POP credential issued to an email is still built by the backend.
- The coin form says when a name or symbol has accents or emoji, which the coin contract can't store.
- Needs `@medialane/sdk` 0.260.0 or later.

## [0.472.0] — 2026-12-27

### Fixed

- `RemixMint` and `approveRemix` send the royalty with the mint. Before, it was only written in the metadata.
- `RemixMint` records the same license terms with or without a new image, and keeps "Share-Alike".
- `approveRemix` records derivatives as "Allowed", "Share-Alike" or "Not Allowed", the words every other asset uses.

### Changed

- `RemixMint` shows the full license terms and starts from the same license as the other forms, CC BY-SA.
- Drops show attribution and territory, which they already recorded.
- `EditionMint` and `PopCreate` use the same main button as the other forms and no longer fade in.
- After "Create another", collection and event forms suggest the profile link again.
- Creating a ticket, membership, event, coin or sponsorship refreshes the portfolio, as creating an NFT already did.

### Removed

- `ExternalLinkField`, which no app uses. `nameLabel` of the creation presets and `nameRequired` of the tier presets: the label is always "Name".

## [0.471.0] — 2026-12-27

### Fixed

- `CoinCreate`: when the market does not open, launching again finishes the coin already created instead of creating another.
- `RemixMint`: when linking to the original fails, trying again links the remix already created instead of creating another.
- `useTokenHistory` loads up to 100 events, was 20, and returns `total`.

## [0.470.0] — 2026-12-27

### Removed

- `FastMint`, `Dropzone` and `SuccessView`, with their types, and the `fastMint` prop of `LaunchpadPage`. The launchpad opens with its list of services, and each service has its own page.
- `onMintClick` of `AssetPicker`: the picker only picks.
- `existingDocument` of `IPTypeFields` and `format` of the launchpad service definitions, which only `FastMint` used.

### Changed

- `FastMintSigner` is now `MedialaneSigner`.

## [0.469.0] — 2026-12-23

### Fixed

- `RecoveryByEmailSection` reads the wallet's guardian and any key replacement from the chain. A wallet with its own guardian is told so instead of being offered recovery by email, which it cannot turn on, and a key replacement started by that guardian is called out.
- The card stays, with a way to try again, when the recovery status cannot be loaded.
- The recovery key card says to store the key safely; the recovery card on the wallet page no longer promises recovery by email when it is off; a wallet still being set up says so under its address.

## [0.468.0] — 2026-12-23

### Changed

- `useDialogClose` holds the one rule for closing a transaction dialog: open while the transaction runs, and otherwise every way of closing does the same thing. Every transaction dialog uses it in place of its own copy.
- No transaction dialog shows a close button while its transaction runs.

## [0.467.0] — 2026-12-23

### Changed

- Dialog buttons say what they do instead of Done: Close on finished and failed transactions, Back to assets in the drop asset editor.

### Fixed

- The default button of `MarketplaceErrorState` and of the Media Wallet success dialog is translated.

## [0.466.0] — 2026-12-23

### Added

- The account settings pages, shared by every app: `EmailSettingsPage`, `WalletSettingsPage`, `DevicesSettingsPage`, `RecoverySettingsPage`, `AccountSettingsRows` and `AccountStatus`, on `SettingsPage`, `SettingsGroup`, `SettingsRow` and `SettingsSection`. An app passes its session, wallet and API.
- `useWalletSecurity`: how many devices can sign and whether the account can be recovered. It can when the recovery key was shown on this browser, a second device can sign, or it has a guardian.

### Changed

- `AccountSection` takes a description only when there is one to show.
- The devices card is titled Approved devices; the recovery card names the account email instead of a guardian.

## [0.465.0] — 2026-12-23

### Fixed

- The sell, offer, buy, transfer and archive dialogs close with the close button, Escape or a click outside once they succeed, and refresh the page behind as their main button does.
- View portfolio after a purchase refreshes the page behind too.

### Changed

- After a listing, `ListingDialog` offers Done and View asset; Return to asset shows only with `onAssetPage`.

## [0.464.0] — 2026-12-23

### Added

- `StatusPill`: the state of an account setting, a coloured dot and its name. `AccountSection` takes `statusTone`.

### Changed

- The `soft` button and badge take their tint from the text colour, so they show on any surface in light and dark.
- `DevicesSection` is one `AccountSection`, and removing a device asks in a dialog instead of the browser's own prompt.

## [0.463.0] — 2026-12-22

### Added

- `MediaWalletActions`: the wallet's controls, starting with Devices and Recovery. An app adds its own `AccountSection` cards as children.
- `AccountSection` takes `status` and `className`.

### Changed

- `AccountSection`, `DevicesSection` and `GuardianRecoverySection` are solid cards with a plain icon and primary buttons.
- `MediaWalletFeatures` is information only and takes no props; Devices and Recovery moved to `MediaWalletActions`.
- `ExportKeySection` shows its main button in the primary colour.

## [0.462.0] — 2026-12-22

### Added

- `MediaWalletHero`: the Media Wallet settings page header, with the mark, the account's address and status, and buttons to open the wallet, add funds and view the account on the explorer.
- `MediaWalletFeatures`: what Media Wallet does, as a card grid. Devices and Recovery show the account's own state and link to their settings.

## [0.461.0] — 2026-12-22

### Added

- `MediaWalletIcon`, the Media Wallet mark as an inline SVG.

### Changed

- The Media Wallet header shows `MediaWalletIcon` instead of the app's `/icon.png` when the account has no avatar.
- `NavWalletTrigger` has no gradient ring; it keeps the blurred background it shares with `NavBrandButton`.

## [0.460.0] — 2026-12-22

### Changed

- `ListingDialog`'s success screen offers "Return to asset" and "View marketplace" instead of "Done". Both close the dialog and call `onSuccess`.
- `TransactionSuccess` outlines every action; the first is no longer primary.

## [0.459.0] — 2026-12-21

### Removed

- Reward badges. `BadgeShelf`, `BadgeCatalog`, `BadgeUnlocked` and the `BadgeSummary` type are gone. The rewards dashboard no longer has its badges panel or badge-unlocked banners, the journey page no longer has its badges section, and `CreatorScoreInline` no longer takes `showBadges` or `maxBadges`.
- `useRewardsCelebrations` tracks only level-ups and returns `{ leveledUpTo, dismiss }`.
- `useRewardsEvents` and the rewards dashboard's recent XP list. XP is read from Medialane contracts on-chain and no per-action history is kept.
- `REWARD_ACTION_LABELS` drops `complete_profile`, `create_remix` and `counter_offer`, which no longer earn XP, and the ticket, club and sponsorship actions, which never did. The rewards dashboard no longer lists tickets, clubs or sponsorships as ways to earn XP.

### Changed

- The journey page says XP is updated monthly.

## [0.458.0] — 2026-12-21

### Added

- `FileInput` is exported: a hidden file input that empties itself when it opens and, on Android, keeps Chrome out of the system photo picker.

### Changed

- An image upload that runs past 60 seconds reads "Upload timed out" (translated), not "the image service is slow right now — please try again". `UPLOAD_TIMED_OUT` is exported from `use-image-upload`.
- `useFileUpload` recognizes a declined signature with `isUserRejection` instead of comparing the failure title to "Upload failed".

## [0.457.0] — 2026-12-21

### Fixed

- Image uploads work on Android Chrome. When every accepted type is an image, Chrome on Android opens the system photo picker, whose file can report a size that does not match its bytes; every read then fails (`NotReadableError`, "Failed to fetch", no preview). On Android, `FileInput` adds one non-image type, `application/x-medialane-upload`, to its accept list, so Chrome opens its file chooser instead (images still filtered, Photos and Drive in its menu). Other platforms keep the accept list as given.

### Changed

- A failed file upload reads "Upload failed" (in the image field: "Image upload failed"), without "Try the upload again." `FILE_UPLOAD_FAILED` is now "Upload failed".

## [0.456.0] — 2026-12-21

### Fixed

- File pickers keep the picked file until they are opened again. They used to empty themselves right after a pick, before the file was read; on Android Chrome the file then could not be read, so uploads failed with "Failed to fetch" and the preview stayed blank. Every picker now uses one internal `FileInput`, which empties itself when it opens, so the same file can still be picked twice.

## [0.455.0] — 2026-12-20

### Changed

- The portfolio asset card is built like the certificate card: the art inset in a 44% column (full width on phones), the type in a `Pill` above the name, the collection under it, the facts in two columns of small-caps labels over values, then the rights. Type and Collection are no longer fact rows.
- Rights shows the license by name (`licenseName`), as the asset page does; terms without a named license read "Custom license". Each term is a `Pill`, the ruled-out ones muted, with no icons.
- `FactList` lays facts out in two columns, small-caps label over value; this applies to the certificate card's extra facts too.
- Owner actions sit in one row at the right with the price at its start; on phones they form a two-column grid. Buttons no longer stretch.
- The asset card drops its Share button; sharing is on the asset page.

## [0.454.0] — 2026-12-20

### Changed

- The portfolio certificate card (`CertificateLayout`) follows the certificate page at card size: the art fills about half the card (the full width on phones), and beside it the kind as a tinted `Pill`, the number ("No. {id}"), name, collection, and the issuer and date on signature lines next to the `SoulboundStamp`. `CertificateLayout` takes `serial`.
- The certificate card drops its Share button; sharing is on the asset page. An archived certificate shows the Archived label.
- "Remove from my account" spans its row on phones and sits at the right of the card.

## [0.453.0] — 2026-12-20

### Changed

- `AssetOverviewContent` (every asset page's Overview) is two panels of the same make: Details, then Rights. Each lists its facts as small-caps labels over values, in as many columns as there are facts, up to six; addresses use the body font. Rights opens with the license by name and what it allows in one sentence, then its terms, then the Berne Convention note. The bento tiles, solid pills and the separate Berne panel are removed.
- `AssetOverviewContent` takes `facts`, listed before the traits in Details.
- `CertificateCollectionOverview` passes the collection's contract, symbol, issuer, creation date and certificate count as `facts`, so the page has one Details panel. Standard and Holders are dropped, and so is the certificate's Creator trait when it is the issuer.
- The certificate collection hero is labelled "Certificate collection". `CertificateCollectionHero` no longer takes `template`.

## [0.452.0] — 2026-12-20

### Changed

- Certificate pages use the page's full width like every other page: `CertificateDocument` and the asset page's certificate layout drop `max-w-6xl`. The art column is capped at `80vh` and the text column at `max-w-3xl`.
- The certificate has one border, its brand-gradient frame: the inner panel border and fine rule are removed from `CertificateDocument` and the portfolio certificate card.
- `certificateLabel` ignores the default `NFT` type, so a certificate is never labelled NFT.

## [0.451.0] — 2026-12-20

### Changed

- Certificates are no longer labelled "Credential". `certificateLabel(service, ipType)` returns Certificate for the certificate service; for other POP items, the asset's own type from its metadata (`ipType`), or `null` when it names none. The certificate page, the portfolio card and the collection hero print no label then.
- `CertificateDocument`'s `kind` is optional. `CertificateCollectionHero` takes a `template` token to read the type from.
- `ASSET_KIND_LABEL.pop` reads Certificate.
- `CertificateDocument` reads more like a certificate: a fine rule inside its frame, its kind between short rules, an optional `serial` opposite it (the asset page prints "No. 60 of 102"), and a `SoulboundStamp` — "Soulbound • Permanent" around a fingerprint, in the brand gradient — beside the signature lines (beside its note on phones). The document now prints the "Immutable asset" note itself; `footnote` is for anything else, such as when it was received.

## [0.450.0] — 2026-12-19

### Changed

- `CertificateDocument` is a landscape document: the art fills one half at full size with the seal on its corner, and the kind, name, recipient, description, signature lines and notes sit left-aligned beside it; on phones the art is on top. It is as wide as the page content (`max-w-6xl`), and the certificate asset page's links, actions and tabs follow that width.
- `CertificateDocument` takes an `action`, closing its text; the certificate collection page's claim action sits there.
- A certificate's or credential's asset page shows its license again in the Overview tab, with its metadata. `AssetOverviewContent` drops the `rights` prop.
- `SignatureLine` takes `align` (`center` or `start`).
- `CertificateDocument` takes an `issuer` (the collection): it heads the certificate's text as a linked block with the collection's image and name. The certificate asset page passes its collection there and drops the separate collection pill.
- The certificate's art, the portfolio certificate card and the recipient rows carry no decorative seal; `.ml-certificate-seal` is removed.
- The non-transferable note reads "Immutable asset · A soulbound certificate is permanent on the account it was issued" on the certificate page, collection page, portfolio cards and `SoulboundCard`; `NonTransferableNote` drops its `short` variant.
- Certificate collection tabs: Overview (open first), Certificates and Provenance. `CertificateCollectionOverview` lists the collection's contract address, symbol, standard, issuer, creation date, certificate and holder counts, then the certificate's metadata and license via `AssetOverviewContent`, read from the first certificate.
- Recipient rows list each certificate's name and number with the holding account's address. The holder comes from the token's balances, where the index keeps it (the list's `owner` is empty), and the address is shown as is, with no profile lookup per row.

## [0.449.0] — 2026-12-19

### Changed

- Certificate and credential collections show the certificate itself instead of a grid of identical assets: a `CertificateDocument` with the collection's art, name, description, issuer and number of recipients, the collection's service action (claiming) beneath, and a Recipients tab listing who received it, each linking to their certificate. No Market tab or filters.
- A certificate's or credential's asset page is a certificate document: kind, art with seal, name, who it was presented to, description, issuer and issue date on signature lines, when the holder received it, and a non-transferable note. The collection strip, POP and NFT badges, market panel and license section are gone; a link to the collection, the share/report/explorer icons, the remove button for its holder, and Overview and Provenance tabs remain.
- "Soulbound" reads "Non-transferable" with a plain explanation everywhere it is shown: asset cards, token cards, `SoulboundCard` and the portfolio.
- New `certificate-document` (`CertificateDocument`, `CertificateEmblem`, `SignatureLine`, `NonTransferableNote`) and `certificate-collection` (`CertificateCollectionHero`, `CertificateRecipients`); the portfolio certificate card shares the signature line and note.
- `certificateLabel(service)` in `utils/token-kind`; `ArrivalLine` in `asset-origin-line`; `AssetOverviewContent` takes `rights={false}`.

## [0.448.0] — 2026-12-19

### Changed

- Portfolio certificates and credentials read as certificates: a brand-gradient frame, the kind printed on top, the art as an emblem with a seal, issuer and issue date on signature lines. No license section.
- Portfolio tickets read as tickets: the kind and the event status (upcoming, happening now, ended), the event fields beside the art, and a perforated stub with the event date and the number held. No license section.
- Other portfolio assets keep the media-beside-facts card.
- The certificate remove button reads "Remove from my account"; its confirmation no longer says "burning".
- The portfolio card picks a layout by asset kind: `CertificateLayout` (`portfolio-certificate`), `TicketLayout` (`portfolio-ticket`) and the default asset layout share media, title, share, facts, rights and bound-note parts from `portfolio-entry-parts`.
- `utils/event-window`: `windowStatus(start, end)` is the one upcoming / active / ended / always rule; the asset page's ticket and membership panels and the portfolio ticket share it.
- `medialane.css`: `.ml-certificate-frame`, `.ml-certificate-seal` and `.ml-ticket-perforation` (dashed rule with edge notches, across on phones, down from 640px).

## [0.447.0] — 2026-12-18

### Fixed

- Transferring or archiving from the portfolio warned "Cancel the active listing first" when the asset had only an offer. The warning now follows the holder's own live sale.
- The IP type page sorted by price using whatever order came first, an offer included; it sorts by the asset's sale.
- Asset cards on account, creator, collection and IP type pages no longer show expired sales.
- The report button on comments and the explorer link on activity rows show without hover.

### Changed

- `utils/orders`: `isSaleOrder`, `isOfferOrder` and `tokenSale(token, holder?)` replace the sale and offer checks repeated across pages, cards, counts and dialogs.
- `utils/license`: `readLicense(attributes, licenseType?)` is the one reading of an asset's license traits, case-insensitive. `licenseSummary`, `licensePills`, the asset page's Rights section and the portfolio card use it.
- `isRemixable(kind, family?)` in `utils/token-kind` is the one remix rule; the asset page and the portfolio card share it. The asset page's per-kind `remix` flag is gone.
- The portfolio's Sell and Transfer dialogs get the token's standard instead of reading it from the collection.

## [0.446.0] — 2026-12-17

### Changed

- `PortfolioAssetEntry` puts the square media beside the asset's facts, with the owner's actions across the bottom; on phones the media is a thumbnail beside the name. The name stands alone; the type and the collection (with its image) are facts, in plain text.
- The license reads in plain words under "Rights": the platform's sentence for the license type, never its code (a license the platform doesn't name shows as written), then its terms — commercial use, remixing, AI training and territory — each with a check, a crossed-out mark or a globe.
- A sale shows as "For sale" with its price beside Stop selling. Expired sales, offers and other sellers' listings don't show.
- Every owner action is a visible button: Sell, Transfer, Remix (for works, not editions, tickets, memberships, licenses or credentials), Archive (ERC-721) and, for credentials, Remove from my wallet.
- `PortfolioAssets` lays the cards out one to a row, two from `lg`.
- `PortfolioAssetActions.cancel` takes the order to cancel; without one it cancels the token's listing, never an offer.

## [0.445.0] — 2026-12-17

### Changed

- `PortfolioAssetEntry` is one compact card for every asset, the only one included: square media on top, or a thumbnail beside the name on phones; the type in its brand colour, the name and the collection; one list of what is known — who made or issued it and when, event dates, validity, expiry, quantity, listed price, license and its terms, up to three details and holder content; the soulbound note; Share as an icon beside the name; Sell or Cancel listing and Send as two equal buttons.
- Certificates and credentials say "Issued" for their date.
- `PortfolioAssets` lays the cards out one to a row on phones, then two, three and four.

### Removed

- The `featured` prop of `PortfolioAssetEntry` and `PortfolioAssetEntrySkeleton`.

## [0.444.0] — 2026-12-17

### Changed

- `PortfolioAssetEntry` shows square media filling its frame, as the platform's other grids do. Several assets are cards, one to a row on phones, two from `sm` and three from `xl`; the only asset (`featured`) sits beside its details on wide screens, as on the asset page.
- The asset's type is the brand pill (`IpTypeBadge` for IP types, the launchpad service icon for certificates, credentials, tickets, memberships, licenses and editions), with a Soulbound pill when the asset is bound.
- The collection is a row with its image and a link, the license and holder content sit in panels, and the listed price shows its currency icon.
- Actions use `ActionButton`: Sell with the brand ring, Send and Cancel listing, and Share as an icon button; Share has its label when it is the only action.
- `PortfolioAssetEntrySkeleton` takes `featured`.

## [0.443.0] — 2026-12-17

### Changed

- The portfolio shows each owned asset as a `PortfolioAssetEntry`: the media uncropped, its type (Certificate, Credential, Ticket, Membership, License, Edition, or the IP type), name and description; facts from the chain — who created, issued, organized or licensed it, when it was created, the event's start and end, how long a membership is valid, when a license expires — and from the listing: the quantity held of an edition and the listed price; the collection with a link; the asset's license (type and terms, or "No license terms set"); its metadata details; the collection's holder content when it is unlocked; and Share, Send, Sell or Cancel listing as buttons. One asset fills the width; more sit two to a row on wide screens.
- `PortfolioAssets` takes `useActions` again and renders the app's dialogs; origins load in one batch.
- `AssetPage` shows the origin as soon as it is read, and adds how the asset reached its owner when that slower read returns.
- License pills are translated; `licensePills(attributes)` is exported from `asset-license-summary`.
- `AccountName` is exported from `asset-origin-line`.

### Removed

- `PortfolioAssetCard`, `PortfolioAssetCardSkeleton`, `portfolioCardKind` and `PortfolioCardKind`.

## [0.442.0] — 2026-12-17

### Changed

- `PortfolioAssetCard` shows an asset as what it is, on a portrait card: an artwork is its picture with the name and origin on it; a certificate or credential is a framed sheet with the image as a seal and who issued it; a ticket is a stub with the event's day and month beside its name and organizer; a membership is a pass with the community's name and how long it is valid; a license is a sheet with the licensed work, who granted it and when it expires. The kind comes from the chain's family when the origin is known, otherwise from the collection's service. Still one link per card, with no menu, price or hover effect.
- `PortfolioAssetCard` takes `compact` for smaller type on phones; `PortfolioAssets` passes it for the two-to-a-row grid.

### Added

- `portfolioCardKind(token, origin)` and the `PortfolioCardKind` type.

## [0.441.0] — 2026-12-17

### Changed

- `PortfolioAssetCard` is the image, the title and one line under it: the type (Ticket, Membership, Edition, Credential, Archived) when it is not a plain asset, then who created or issued it, or the collection name when the creator is not known. The whole card opens the asset page, where Share, Sell, Transfer, Cancel listing, Remix and Report are. No menu, price or hover effect on the card; its props are only `token` and `origin`.
- `PortfolioAssets` shows the cards only: one to a row on phones for up to four assets, two to a row for more, loading more on scroll. No search, filters or sort.
- The portfolio header shows the title and the address, without the XP chip.

### Added

- `originShown(origin, viewer)`: whether `AssetOriginLine` has a creator sentence for that viewer.

### Removed

- `PortfolioAssets`' `useActions` prop and the portfolio's report dialog.
- `PortfolioHeader`'s `score` prop and the `PortfolioHeaderScore` type.
- `PortfolioAssetCard`'s `usdValue`, `onList`, `onTransfer`, `onCancel`, `onArchive` and `onReport` props.

`PortfolioAssetActions` and `UsePortfolioAssetActions` are still exported, now from `marketplace/portfolio-actions`, for the account and creator pages.

## [0.440.0] — 2026-12-17

### Added

- `PortfolioAssetCard` and `PortfolioAssetCardSkeleton`: the owned asset in the portfolio. The whole card opens the asset; a type badge (Edition, Ticket, Membership, Credential, Archived) on the image only when it applies; collection name, title, price when listed and a one-line origin below; Share, Sell, Cancel listing, Transfer, Remix, View collection, Permanent archive and Report in the ⋯ menu on the image (on hover on wide screens, always on phones).
- `AssetOriginLine` `links` option (`false` inside a card, which is already a link).

### Changed

- `PortfolioAssets` uses `PortfolioAssetCard`: up to four assets in a large grid (1–4 columns), more in a dense grid (2–5 columns) with search, kind filters and sort.
- `AssetOriginLine` reads "Created on {date}" for an asset the signed-in account created, and shows addresses without the chain's zero padding, as the header does.

### Removed

- `PortfolioShowcase` rows and their Download link.
- `TokenCard`'s `origin` prop, owner hover Sell and owner main action from 0.439.0, and the `TokenActions` export; `TokenCard` is as in 0.438.0.

## [0.439.0] — 2026-12-17

### Added

- `useAssetOrigin(token, { holder })`, `useAssetOrigins(tokens)` and `originKey(token)`: an asset's origin read live from the chain, and how it reached the holder.
- `AssetOriginLine`: "Created by", "Issued by", "Released by", "Organized by" or "Licensed by" the account the chain names, with the date, and "Received on" or "Received from … on …" for the holder.
- `TokenActions`: the main action and ⋯ menu of a token, shared by `TokenCard` and the portfolio showcase.
- `PortfolioShowcase` and `PortfolioAssetsToolbar`; `SHOWCASE_MAX` (4) and `ASSET_KIND_LABEL`.

### Changed

- `TokenCard` takes `origin`. On an owner's card the main action follows the asset: Share for a credential, Open for a ticket or membership, View otherwise. Sell is in the ⋯ menu and on hover over the image.
- `PortfolioAssets` shows up to four assets as a showcase with description, origin and download, and more as a grid with search by name, kind filters and sort.
- `PortfolioHeader` shows the address compactly beside the actions, and the XP chip only when there is XP.
- The Collections and Activity portfolio tabs are hidden while empty, unless open.
- `AssetPage` shows the asset's origin under the collection bar, and the holder's arrival.
- `useOwnedTokens` refetches the first page on a return visit explicitly; a re-render before swr/infinite's mount revalidation no longer skips it.
- Peer dependency `@medialane/sdk` `>=0.257.0 <1.0.0`.

## [0.438.0] — 2026-12-14

### Changed

- `toDisplayUrl` and `createImageResolver` return an https image URL as it is, in place of an `/api/img` proxy link. Plain http URLs resolve to the placeholder.

### Removed

- The `proxyPath` option of `DisplayUrlOptions`, and the `readBodyWithCap` and `CappedBody` exports.

## [0.437.0] — 2026-12-12

### Changed

- Shorter footer descriptions: Onchain royalties reads "Royalty is recorded and enforced onchain.", Interoperability "Assets use industry-standard formats." and Permissionless "Interact with the smart contracts directly."

## [0.436.0] — 2026-12-12

### Changed

- `SiteFooter` ends with the menu row: the copyright line and the links beside it are gone.
- On medialane.io and starknet, the first menu is called Platform instead of Marketplace. Launchpad lists all eleven launchpad options from the command menu. Documentation sits under Explore, and Terms and Privacy under Account.
- The portal's Medialane menu now includes Terms and Privacy.
- Footer feature columns: Programmable IP is now Digital assets, and Protection is now IP protection. In Digital assets, "Terms on every asset" is now Programmable terms, and "Creator royalties" is now Onchain royalties, with a new description. "Creators Fund" is replaced by Interoperability, about industry-standard token formats. In Open protocol, "Onchain as the source of truth" is now Onchain security ("Blockchain data is the source of truth."), and Permissionless and Zero-fee protocols have new descriptions.

### Removed

- The `bottomLinks` prop of `SiteFooter`, and the `SITE_FOOTER_LEGAL_LINKS` and `LAUNCHPAD_MARKETPLACE_FOOTER_BOTTOM_LINKS` exports. Apps that passed `bottomLinks` must drop it.

## [0.435.0] — 2026-12-12

### Changed

- `SiteFooter` opens with the feature columns. The logo, the tagline and the network icons now close the menu row as its last column, and on phones they sit below the menus.
- The network icons have no round border, and the Follow heading is gone (the list keeps "Follow" as its accessible name).
- The tagline is shorter: "Tokenization, IP protection, content licensing and monetization."
- The menu columns share the row in equal widths, with the same 3rem gap as the feature columns above.

## [0.434.0] — 2026-12-12

### Changed

- `IpTypeBadge` is a solid `brand-blue` pill with a white icon and label, for every IP type.
- `SiteFooter` sits further below the page content, and its top hairline is now `.ml-footer-line`: a 1px brand gradient (blue, purple, rose, orange) that drifts slowly, fades at both ends, and holds still under reduced motion.
- The asset page's Rights panels and Berne Convention panel are neutral, like the rest of the page, instead of brand-tinted.
- The Rights pills are filled with their brand colour and have white labels, through a new `solid` option on `Pill`.

## [0.433.0] — 2026-12-12

### Changed

- The drop page reads the drop's `collection.json` and first token file straight from IPFS (`readDropFile`), trying each gateway in turn, instead of through the backend's `metadata/resolve`.

## [0.432.0] — 2026-12-12

### Changed

- `SiteFooter` has a top border, so it reads apart from the page content.
- The footer features gain a fifth row: Creator-first economy, Protection compliance, Stark cryptography and Onchain as the source of truth, carried over from the Discover features carousel.

### Removed

- `DiscoverFeatures`, the features carousel on Discover, which the footer now covers.

## [0.428.0] — 2026-12-10

### Changed

- `SiteFooter` is back in the portal's layout: the logo and tagline on the first row, then the features, then the menus across the full width, then the bottom links. Follow is the last menu, with the icon links to X, YouTube, Instagram, Telegram and GitHub.
- Each site passes its own menus: `linkGroups` replaces `siteUrl`, and `bottomLinks` sets the links beside the copyright (Terms and Privacy when left out). `PORTAL_FOOTER_LINK_GROUPS` holds the portal's menus, with its pages as paths. `LAUNCHPAD_MARKETPLACE_FOOTER_LINK_GROUPS` holds the menus of medialane.io and starknet (Marketplace, Launchpad, Explore, Account), taken from their command menu, and `LAUNCHPAD_MARKETPLACE_FOOTER_BOTTOM_LINKS` adds Documentation beside Terms and Privacy.

### Removed

- `SITE_FOOTER_LINK_GROUPS`, `MEDIALANE_APP_URL`, `MEDIALANE_PORTAL_URL` and `MEDIALANE_STARKNET_URL`, which only `siteUrl` needed.

## [0.427.0] — 2026-12-10

### Added

- `SiteFooter`: the Medialane footer for every app. The features come first, then the logo and tagline beside three menus (Services, Build, Medialane), then a bottom bar with the legal links and icon links to X, YouTube, Instagram, Telegram and GitHub. Pass `siteUrl`, the address of the site showing it: links to that site open as paths inside it. Links to other Medialane sites open in the same tab, and links outside Medialane in a new one. On phones the features and the menus scroll sideways.
- The footer content and the Medialane site addresses are in `@medialane/ui/data/site-footer`; the brand icons (from Simple Icons) are in `@medialane/ui/social-icons`.
- Portuguese for the footer.

## [0.426.0] — 2026-12-10

### Added

- `buildSocialMetadata` takes an optional `path` and `locale`, which become `og:url` and `og:locale`.

### Changed

- Server reads (`fetchTokenMeta`, `fetchCollectionMeta`, `fetchDropMeta`, `fetchCoinMeta`, `fetchCreatorProfile` and the others from `createServerReads`) resolve to `null` when the item does not exist and to `undefined` when it could not be read. A page can return 404 for a missing item without returning 404 during a backend failure.

### Fixed

- Share tags always include `og:site_name` "Medialane". A page's own `openGraph` replaced the site one, so pages had no site name.
- A share title that already starts with "Medialane" no longer gets " | Medialane" added a second time.

## [0.425.2] — 2026-12-10

### Fixed

- Wallet setup notices say what happened and leave the retry to the Try again button: "The wallet setup did not finish.", "The wallet could not be created right now.", "Check the connection." and "Update the browser." A failed setup no longer shows "Try again." above a Try again button.

## [0.425.1] — 2026-12-08

### Fixed

- Portfolio assets: scrolling keeps the assets already shown. After coming back to the page, loading more replaced the first 20 with the next ones.
- `useOwnedTokens` refreshes each time its page opens, so a new asset shows on return.

## [0.425.0] — 2026-12-07

### Changed

- Asset and listing cards use one grid on every full-width page (`CARD_GRID`): two columns on phones, then three, four and five.
- `ListingCard` always has its button row: "View" shows when there is no Buy button.
- `ListingCard` no longer takes `onCart`, `inCart`, `primaryAction` or `compact`, which no app used.

### Fixed

- The Report window opened from a listing card stays open while you use it. The card's buttons and menu are no longer inside its link.
- Currency icons take the same space whatever their shape, so cards in a row line up.

## [0.424.1] — 2026-12-07

### Fixed

- Card buttons fit on every phone from 320px wide, in English and Portuguese. Below 390px the main button shows its label without the icon.
- The "…" button on listing cards has the same size and style as on asset cards.

## [0.424.0] — 2026-12-07

### Changed

- "Browse by type" shows all nine types on one line on desktop and as an even 3×3 grid on smaller screens.
- Asset cards no longer show the IP type icon. `AssetCard` no longer takes `ipType` or `ipTypeBaseUrl`.
- Cards with a section below the artwork have a hairline around that section.
- The IP type page shows only the number of assets, with the filter on the right.
- "Browse by type" no longer has a "View all" link, which opened only NFT.
- Each IP type has one icon everywhere, from `IP_TYPE_ICONS`.
- Discover loads recent listings once instead of twice.

### Fixed

- In Portuguese, "Posts" reads "Posts", so it no longer has the same name as "Publicações".
- Asset card buttons fit on phones, tablets and small laptops. "View" shows only on cards without a Buy, Offer or Sell button; the artwork still opens the asset.
- Content types are translated in the create forms and the marketplace filter.

## [0.423.0] — 2026-12-06

### Changed

- "Fund your account", its guides and NEAR Intents use the command menu's rows and brand tiles, numbered steps, soft brand notes and solid main buttons. "How to fund your account" is a row like the others.
- `ActionModal` takes `onBack` to show a back arrow beside the title, and moving between panels no longer flickers.
- "Receive with NEAR Intents" is now "Ramp funds with NEAR Intents".
- "Ramp funds with NEAR Intents": the refund address hint reads "Use your personal wallet on Base. Any USDC refund goes there."

## [0.422.0] — 2026-12-06

### Added

- Two guides in "Fund your account", with steps for money in and out: "Send or receive from your exchange (Binance, Kraken)" and "How to transfer crypto to your wallet account".

### Fixed

- The wallet home shows Send and Receive for an account that holds any of its tokens, not only STRK.

## [0.421.0] — 2026-12-06

### Added

- "Receive with NEAR Intents" in "Fund your account": send USDC, USDT, ETH or BTC from another network and receive STRK. Set `starknetFunding.nearIntentsStarknetApi` to the app's NEAR Intents route.
- `CurrencyIcon` shows BTC.

## [0.419.0] — 2026-12-03

### Added

- `AddressDisplay` takes `full` to show the whole address.
- `Button` variant `destructive-outline`: an outlined red button for actions that replace or remove something.

### Changed

- Explorer links read "View on explorer" instead of naming Voyager. The wallet activity link shows the arrow as an icon.

## [0.418.0] — 2026-12-03

### Removed

- `ExportKeySection` no longer shows its own "Recovery key" heading and description. The page places it in a section with its own heading.

## [0.417.0] — 2026-12-02

### Changed

- The drop page reads the drop from chain when it opens and again when Mint is pressed; the 15-second refresh is removed. The mint opens only if the fresh read still allows it.

### Removed

- `CreationRecord`, `useFullTokenData` and the creation record on the asset provenance tab. `AssetProvenanceTab` takes no `originalCreator` or `registeredAt` props.

## [0.416.0] — 2026-12-02

### Changed

- `MedialaneLogoFull` has no hover fade.

## [0.415.0] — 2026-12-02

### Changed

- The floating comments button is back on the asset page (without a shadow); the comment icon in the asset icon row is removed. `AssetUtilityIcons` no longer takes comment props.
- Success screens no longer repeat the asset name: a listing, offer, sale or counter shows the price; a transfer shows "To {to}"; a purchase of several copies shows the count; an archive shows only its title. `SuccessMessage.description` is optional.
- Comments dialog: plain header (icon, "Comments", count), a small empty state with one line, "Write a comment" placeholder, a "Post" button, no glow on focus.

### Removed

- The "Write the first comment" button, "Nothing here yet" and "Mint your message onchain" in comments.
- `ASSET_ACCENTS` and the tinted comments header; `AssetCommentsDialog` takes no name, image or accent props.

## [0.414.0] — 2026-12-02

### Changed

- Collection filters dialog: no footer button (choices apply as they are picked; the close icon closes it), and the "Filters" heading is not bold.
- No shadows in any component (`shadow-*`, `drop-shadow*`): tabs, switch, checkbox, search results, transaction success, showcase and mint images, cards and the comments button.
- Asset comments open from a comment icon (with the count) in the asset icon row, next to explorer, share and report. `AssetUtilityIcons` takes `commentTotal` and `onCommentsClick`.

### Removed

- `FloatingCommentsButton`: nothing on the asset page is fixed to the screen.

## [0.413.0] — 2026-12-02

### Changed

- `AddToMedialane` sends the request as a support message (`account.contactSupport`); it no longer takes `onIndexed`.

## [0.412.0] — 2026-12-02

### Added

- `AddToMedialane`: shown on the collection page when the collection is not indexed, and on the asset page when neither the token nor its collection is indexed. Its button sends `collections.requestAdd` after `ensureSignedIn`; an already indexed collection reloads the page.
- `useToken` and `useCollection` return `notFound` (404 from the backend). Other errors are retried and keep the loading state.

### Removed

- The "Optional" and "Optional · Berne Convention" notes beside the License terms and More details headings on the mint forms.
- The asset page's indexing wait: no repeated checks and no "Preparing this asset". `useToken` no longer returns `isIndexing`; `AssetUnavailable` takes no props and shows "Asset not found".

- `ClaimCollectionPanel` and the `claimCollection` page aside. `PortfolioCollections` takes no props and shows `AddToMedialane`. Coin claims use the new `ClaimCoinPanel` (onchain ownership check; a refused check shows the reason).
- Sticky positioning everywhere: collection tabs, underline tabs, launchpad filter bar, asset and mint side columns.

### Changed

- `AddToMedialane` shows an address field when no `contract` is given, and renders as a panel; pages wrap it in `PageContainer`.
- The launchpad service `claim-collection` is now `add-collection` ("Add to Medialane", `/claim/collection`).
- The fast mint License terms and More details panels and the tier mint License terms panel use `CollapsibleSection`.
- Portuguese: claim texts use "coletar" in place of "resgatar".
- Requires `@medialane/sdk` 0.246.0 or later.

## [0.411.1] — 2026-12-02

### Removed

- The license line on the collection success screen ("Collection created") for NFT and Limited Edition NFT collections. `CollectionCreatePreset.success.description` is optional.
- The license line on the Single NFT success screen ("NFT created").

### Changed

- `XpEarned` reads "Computed from onchain activity" in place of "Counts toward your score soon".
- `TransactionSuccess` shows every action after the first as a button with a border.

## [0.411.0] — 2026-12-02

### Changed

- Collection cards, the collection showcase, the activity ticker and the remix banner link to `/collections/<chain>/<contract>` and `/asset/<chain>/<contract>/<tokenId>`, built with `collectionHref` and `assetHref` from the item's `chain`. Under a language prefix these links now resolve (`/pt/collections/starknet/0x…`).
- The edition mint's suggested external link includes the chain.
- `AssetHeaderBlock` takes `parent: { chain, contract, tokenId }` in place of `parentContract` and `parentTokenId`. `ParentAttributionBanner` takes `chain`.

### Removed

- `CollectionCard.href`, `CollectionShowcase.getHref`, `ActivityTicker.getHref`, `DiscoverHero.getTickerHref` and the unused `DiscoverCollectionsStrip.getHref`. Each link comes from the item itself.

## [0.410.0] — 2026-12-01

### Added

- "Fund your account" (and Receive) opens `FundAccountPanel`: a list of ways to fund the Starknet account. "Receive from Starknet wallet" shows the address, QR, copy and share in the panel. "Add money with Ramp", "Add money with MoonPay" and "Ramp with Layerswap" open the provider in a new tab with the account address filled in.
- `MediaWalletAppProps.starknetFunding` (`StarknetFundingOptions`): `moonPayStarknetBuyUrl(address)`, `rampStarknet` (Ramp Network settings) and `layerswapStarknet`. Each row appears only when set.
- `rampStarknetUrl(address, config)` and `RampStarknetConfig`: the Ramp Network link that delivers Starknet USDC or STRK. `layerswapStarknetUrl(address)`: the Layerswap link that moves funds to the account on Starknet.

### Changed

- `MediaWalletView` home: `autoOpenReceive` is now `autoOpenFundAccount`. The token page's Receive opens "Fund your account".

## [0.409.0] — 2026-12-01

### Changed

- Menu sections have their own icon colors: top items and Documentation blue with white icons, Navigate muted with blue line icons, Launchpad orange, Account maeve. Search results keep their section's color. `NavCommandGroup.tone` and `NavGroupSpec.tone` set it.
- The Portfolio section is now Account and holds Account settings. Received offers, counter-offers and licensing are no longer in the menu.

### Removed

- `NAV_ITEMS` entries `portfolio-counter-offers` and `portfolio-licensing`.

## [0.408.0] — 2026-12-01

### Added

- `NAV_COMMANDS`: the navigation menu both apps show: Navigate (with the content types), Launchpad, Portfolio and Documentation.
- `NAV_ITEMS` entries `portfolio-counter-offers` and `portfolio-licensing`.

### Changed

- `IconTile` glyphs fill most of the tile, as in the Medialane icon: 22px in `sm`, 30px in `md`, 42px in `lg`, 24px in the navigation menu, with a 2.25 stroke.

## [0.407.0] — 2026-12-01

### Changed

- "Creator Coin" is now "Coin": the Launchpad service, the coin flow, rewards, search and the Coins page header ("Coins"). The Coins page tags only Unruggable coins and memecoins. Needs `@medialane/sdk` 0.245.0 for the kind label.

## [0.406.0] — 2026-11-30

### Added

- Marketplace dialogs and actions, moved from medialane-io: `PurchaseDialog`, `ListingDialog`, `OfferDialog`, `CounterOfferDialog`, `AcceptOfferDialog`, `CancelOrderDialog`, `TransferAssetDialog`, `ApproveMintFlow`, `MarketplaceDialog`; hooks `useMarketplaceTransaction`, `useCancelOrder`, `useAcceptOffer`, `useResolvedTokenStandard`, `useMarketActions`, `useAssetMarketActions`, `useListingActions`, `useOfferActions`, `useReceivedOfferActions`, `useCounterOfferActions`, `useAssetActions`; intents `createListing`, `makeOffer`, `fulfillOrder`, `cancelOrder`, `makeCounterOffer`, `transferNft`, `createSwapIntent`, `approveRemix`.
- `MedialaneApp.onTopUp` (optional): apps that can open a wallet get the Add funds link in the purchase dialog.
- `createAppClient`, `appBackendUrl`, `appApiKey`, `medialaneConfig`, `DURATION_OPTIONS`, `useDurationOptions`, and `createSeo` (`@medialane/ui/utils/seo`).
- `ClaimCollectionPanel`, moved from medialane-io; without a wallet it offers the app's connect action.
- `securityHeaders` (`@medialane/ui/utils/security-headers`): the Next.js security headers both apps send.

### Changed

- Home, discover, IP-type, creator, account, asset, collection and portfolio pages and `ListingsGrid` use the shared market actions unless the app passes its own; `CollectionPageSlots.useMarketActions` and `useGatedContent` are optional.
- `PortfolioLicensingPage` takes no props; it approves remixes through `ApproveMintFlow`.
- Animated components use LazyMotion (`m.*`); `MedialaneAppProvider` provides the features, loaded on demand. Animated components rendered outside the provider show without animation.
- `MarkdownText` shows plain text first and renders markdown once the renderer loads.
- `MarketplaceSignInGate` accepts `onClick` as an alternative to `href`.

## [0.405.0] — 2026-11-30

### Breaking

- Peer dependencies: `zod` `^4.6.7` and `@hookform/resolvers` `>=5.9.2`. medialane-io, medialane-starknet, medialane-portal, medialane-dao, medialane-docs and media-wallet must upgrade both with this release.

### Added

- `useGatedContent(contract)` and `useMyUsernameClaim()`, keyed by the app's wallet so switching accounts refetches.
- `PortfolioLicensingPage({ ApproveDialog })`: the portfolio licensing page; the app passes its approve dialog.
- `MEDIALANE_SWR_DEFAULTS`: `MedialaneAppProvider` now sets `revalidateOnFocus: false` and a 404-quiet `onError` for everything under it.

### Changed

- `MediaWalletOverlay`, `NavCommandMenu` and `NavAccountSheet` load their UI (and framer-motion, cmdk) the first time they open, prefetched when the browser is idle. Props and behavior are unchanged.
- `fireConfetti` loads canvas-confetti when fired and returns a promise.
- `relevanceFilter` and `matchCommands` live in `components/nav-command-match` (still exported from the package root).
- Royalty fields in the launchpad forms validate with `z.number()`; they already parse to a number on change.

## [0.404.0] — 2026-11-30

### Added

- `tokenKind`, `isSoulbound` and `detectAssetKind` in `utils/token-kind`, reading the token's optional `service`.

### Changed

- `TokenCard` never offers Sell or Transfer for certificates (POP collections) and shows the Soulbound badge.

## [0.403.0] — 2026-11-28

### Removed

- `ServerReadsOptions` `backendUrl` and `absoluteUrl`. `ipfsToHttpServer` returns the absolute image URL for every link.

## [0.402.0] — 2026-11-27

### Added

- `createServerReads`, `ServerReadCache` and `ServerReadsOptions` from `@medialane/ui/utils/server-reads`.

## [0.401.0] — 2026-11-27

### Changed

- `Link` defaults to `prefetch={false}`. Pass `prefetch` to opt in.
- `DropDetailPage` reads the address query inside a `Suspense` boundary.

## [0.400.0] — 2026-11-26

### Changed

- New service names, card descriptions and matching wording on forms, buttons, menus, side panels and messages, with Portuguese.
- Launchpad sections are now grouped by NFTs and collections, without section subtitles.
- The navigation menu has one entry per launchpad service, named like its card and opening its main page. The POP events browse entry is removed.

### Removed

- `subtitle`, `description` and `browseLinkLabel` on service definitions. Group `tagline` is now optional.

## [0.399.1] — 2026-11-26

### Changed

- Clearer limited edition wording on the form, success screen and side panels. The side panel heading is now "What you get".

## [0.399.0] — 2026-11-26

### Changed

- Plainer, shorter text on launchpad pages and side panels. Repeated helper lines, subtitles and extra boxes are removed.
- The limited edition form has a new title, name hint and button label.
- The collection preview card uses a neutral surface.
- Launchpad service cards show the title and short description.

### Fixed

- The limited edition form sends the royalty it collects.

### Breaking

- `CreateAside` and `CreateSponsorshipAside` are replaced by `PageAside`, which also covers the claim pages.
- `ClaimRail` no longer takes `trust`, `trustLead` or `trustIcon`.
- `TierMintForm` no longer takes `aside`.
- `ServiceDefinition` no longer has `features`.
- Collection create presets no longer have `shell.subtitle` or `copy.footnotes`.

## [0.398.0] — 2026-11-25

### Added

- `CreateAside`: the side panel of each create page.
- `scanUnmarkedMessages` in `i18n-tools`: finds validation and form error messages that are not marked for translation.

### Changed

- Create and publish forms, their progress and success screens, the launchpad cards and menu entries use plainer wording, with fewer helper lines. Optional fields are marked; required fields are not.
- The edition form shows the collection's name.
- Validation, file check and upload errors are translated. When uploads are unavailable, the interface shows its own message.
- `uploadError` returns `{ text, vars }`, ready to translate.
- Tier presets add `supplyLabel` and `supplyRequired`.

### Removed

- The `required` prop of `ImageUploadField`.
- `imageHelp`, `nameHint` and `descriptionHint` in collection create presets.

## [0.397.0] — 2026-11-25

### Added

- `ImageUploadField`: one image picker with upload progress, an error shown in the field, retry with the same file, and remove.
- `useFileUpload` and `useImageUpload`: upload state with `retry`, and `confirm`, which holds a submit while an upload is running, failed or required, and brings the field into view. Results that arrive after a file was removed or replaced are ignored.

### Changed

- Create and mint forms use `ImageUploadField`. Remix and single edition upload the image when it is picked.
- A form is not submitted without an image that failed to upload.
- Fast mint shows why a file was refused or an upload failed, with retry.
- The drop asset editor says why a replacement or feature image was not used.

### Removed

- `useLaunchpadImageUpload` (use `useImageUpload`).
- `imageFile` in `pinAssetMetadata` (upload first and pass `imageUri`).
- `hoverBorderClass` and `uploadedClass` in tier mint presets.

## [0.396.0] — 2026-11-24

### Added

- `PageState` and `PageStateSkeleton`: one centered full-page state (icon, title, description, actions) for not-found, not-allowed and sign-in screens. `WalletRequired`, portfolio, creator, sponsorship offer, license request, POP events, edition, tier and remix pages use it.
- `BackButton` takes `href` and `label`, so a page can link back to a fixed place with the same style as a history back.
- `PageContainer` variant `form` for form and detail pages (replaces per-page `max-w-*` overrides).
- `Section` takes an optional `action`.

### Changed

- POP manage page uses `Section`, `Input`, `BackButton` and `PageState`; its publish button label is a translatable plural.
- Transaction dialog titles, working labels and first-step labels are translated in every create flow; `TransactionDialog` translates its default first step.
- License request redirects in an effect instead of during render, and the license fee message is translated.
- Portuguese catalog updated.

### Removed

- Unused `tint` styles in the service collections page.

## [0.395.0] — 2026-11-24

### Changed

- `PageHeader` is the one page title block (`title`, `subtitle`, `icon`, `back`, `action`, children below), with `PageHeaderSkeleton` for loading states. Every page header uses it: launchpad, discover, collections, coins, search, asset types, accounts, rewards, journey, portfolio, account, service pages, create forms, remix, license request and POP events.
- `PageContainer` sets the page padding (`pt-20 pb-16`); pages no longer repeat width, padding or box classes.
- Page titles use one style. Kicker pills above titles and two-tone title words are removed, and `DiscoverHero` and `DiscoverPage` drop the `heroBadge` prop.
- Stat counts on pages use `StatPillRow`.
- `SectionHeading` is the one section title (`title`, optional `icon`, `subtitle`, `href` or `action`, `id`); it is exported, and page sections in launchpad, journey, rewards, portfolio, search and service pages use it. Small labels above section titles are removed.
- Portfolio and account headers show the page name as the title and the address below it.
- Shared pages: `ActivitiesPage`, `MyDropsPage`, `DropDetailPage`, `PopPage` and `CoinsPage` replace the copies each app kept. `JourneyContent` includes its page container. Apps keep their route files for metadata.
- Collection settings uses `SectionHeading` for its title.
- Portuguese catalog: obsolete keys removed, POP page keys added.

### Removed

- `ServiceHeader`; use `PageHeader`.

## [0.394.0] — 2026-11-22

### Changed

- Drop create assets accept media: images, video, audio and PDF ("Add media"). Video, audio and PDF assets need a feature image. Each token's `image` is the feature image (the file itself for images) and non-image media goes in `animation_url`, following the metadata baseline. Media and feature images upload once each.
- The collection's default feature image is the first asset's image.
- `DropPage` shows the collection's feature image as its main image instead of token #1.
- Drop settings: neutral toggles (`ToggleGroup` gains `tone="neutral"`, default unchanged), muted section icons, and the price summary no longer falls back to "Set a price" when another setting is incomplete (`salePriceLabel`).
- "Add media" uses foreground text.
- `ToggleGroup` options expose `aria-pressed`.

## [0.393.0] — 2026-11-22

### Changed

- `DropPage`: one action box in the info column at every size; the fixed mobile mint bar is removed.
- `actionBoxView` returns translatable phrases (`{ text, vars }`) for the status, button, total and eligibility, and takes an optional `locale` for dates. `DropActionBox`, `DropPage` and `DropMintDialog` render them through `t()`. Copy: "Mint {count}", "Starts {date}", "Ends {date}", "No end date", "Total {amount} with the platform fee", "On the list", "List only", "Open the claim link to mint", "Limit reached: {count} per wallet".
- Drop sale and draft validation return phrases; `FieldError` and the drop panels translate them. `collectorPriceLine` returns a phrase: "Collectors pay {total} with a {fee}% platform fee. The creator gets {price}."
- `DropFeatures` copy: "Copies per asset", "A sale window", "Open or by list", "Collectors own them".
- Portuguese catalog updated; obsolete keys removed.

## [0.392.0] — 2026-11-22

### Changed

- `DropCreate` is an overview of three panels that open in place, one at a time: Collection (cover, name, description, external link), Assets (a grid of images; each asset has its own name, description, traits and copies, edited in a dialog; bulk copies, traits and removal for a selection; "Mix the mint order") and Drop settings (price, start, end, limit per wallet, everyone or a wallet list, license terms, exclusive content). The launch button names the first missing item and opens its panel. The draft is saved in IndexedDB and restored with a "Start over" action. `DropCreate` takes an optional `store` and no longer takes `aside`.
- Drop metadata: tokens come from each asset repeated by its copies, in grid or mixed order; unnamed tokens are numbered by token id; `Edition` is set for assets with more than one copy; asset traits and the external link are written to each token; `collection.json` carries `external_link`.
- The launch dialog starts uploading when opened; the wallet signature confirms the launch.

### Removed

- The edition/collection draft fields (`kind`, `edition`, `supply`, `items`, `symbol`) and `DraftItem`; `DraftAsset` and `DropDraft` are exported instead.

## [0.391.0] — 2026-11-22

### Changed

- Shorter copy across shared components: messages, errors, success notices and placeholders are one short phrase. Portuguese catalog updated.
- Source comments removed.

## [0.390.0] — 2026-11-21

### Changed

- `DropCreate` follows the launchpad create layout (`ClaimRouteShell`), like `SingleEditionMint`: a "Collection drop" header with a description, the form in the main column (artwork upload, name, description, price, copies, who can mint, timing, then license terms and exclusive content in collapsible sections, and the launch button), and the live preview with the app's `aside` in the secondary column. One image is an edition with copies; adding more images makes a set of unique pieces, shown as removable thumbnails. The collection symbol is made from the name.
- `ClaimRail`: `trustLead` and `trust` are optional; without them the rail ends with the steps.

### Removed

- `DropItemList`; `DraftItem` now comes from the drop draft.
- `Dropzone`'s `multiple`, `onFilesSelected`, `title` and `subtitle` props.

## [0.389.0] — 2026-11-21

### Changed

- `DropCreate`: one screen, in the shared create layout (`ClaimRouteShell`) with a live preview card. It opens on an artwork dropzone: one image makes an edition with a number of copies, several images make a collection where each image is its own token, and more images can be added later. Below it come name, description, price and who can mint. Timing and limits, license terms and exclusive content sit in panels closed by default, each showing its current setting. The collection symbol is made from the name; the cover is the first image unless changed from the preview. The draft, validation and launch dialog are unchanged.
- `Dropzone`: `multiple` with `onFilesSelected`, and `title` / `subtitle` to replace the default copy.

### Removed

- `DraftSummary` (the preview is `MedialaneCollectionCard`).

## [0.388.0] — 2026-11-21

### Changed

- `NavCommandMenu`: taller rows (12px above and below each), more padding in the search bar, list and footer; the search placeholder reads "Navigate and search Medialane".

## [0.387.0] — 2026-11-21

### Changed

- `NavCommandMenu`: the Media Wallet's frame (390px wide, phone proportions, at most 85% of the screen height, solid background). Commands show 36px brand-blue tiles with 15px labels; no separators and no arrows, groups are set apart by spacing and their heading.
- `IconTile`: the `xs` size is removed.

## [0.386.0] — 2026-11-21

### Changed

- Brand blue is `#0000FF`, the logo's blue, in light and dark mode. `primary` and `accent` follow it; the lighter dark-mode override is gone.
- `IconTile`: corners are 30% of the side at every size, the logo's shape. New `xs` size (28px).
- `NavCommandMenu`: every command shows its icon on a brand-blue `IconTile`, one row size for every group, regular weight (medium for the first group), sentence-case group headings, and the arrow only on the selected row. The logo entry is shown uncropped.

## [0.385.1] — 2026-11-21

### Changed

- `AssetMarketplacePanel`: an owner who can buy more editions sees the price Buy now pays first, then one row of actions with Buy now ahead of Sell, Transfer and Cancel listing, the same order visitors see. Without another seller's listing, the owner's own listing price shows as before.

## [0.385.0] — 2026-11-21

### Added

- `PurchasePanel`: the body of a purchase dialog, given the `order`: the asset with its unit price, a quantity field for ERC-1155 listings (type or step, kept within what is left), one choice per coin the wallet can pay with showing its balance, the total in the chosen coin with the platform fee included (from `MedialaneClient.purchaseCost`), and the error shown right above the app's own action.
- `usePaymentOptions`: the purchase cost and the coins the wallet can pay with, built on `useTokenBalance` and `useSwapQuote`: the order's coin first, then every other coin it holds, each with its balance, what paying with it costs and whether it covers the purchase. `pickPayment` keeps the chosen coin while it covers the purchase, otherwise picks the first that does. `editionsAvailable`, `PAYMENT_COINS`.

### Changed

- `describeError`: the `insufficient_balance` failure code names the shortfall; `not_executable` reads "Nothing was sent. Check your balance and try again."; both can be retried.
- Requires `@medialane/sdk` 0.237.0.

### Fixed

- `installIpfsGatewayFallback` / `IpfsGatewayFallback`: IPFS images that failed before the fallback was installed (a server-rendered image can fail before the page hydrates) now switch to the next gateway when it is installed.

## [0.384.0] — 2026-11-20

### Changed

- Launchpad service cards and the launchpad strip return to their earlier look: a card with a border in the service's brand colour, a tinted icon tile in that colour, and a brand-gradient border on hover (`.ml-grad-hover-border`).

## [0.383.0] — 2026-11-20

### Added

- `IconTile`: an icon in the logo's shape, a white line icon on solid brand blue (`size` `sm` 32px, `md` 44px, `lg` 64px; `destructive` for errors and irreversible actions).
- `AccountSection` `destructive` prop.

### Changed

- Every icon tile in the package uses `IconTile`: the command menu, launchpad service cards and strip, claim rails (included items and step numbers), settings and account sections, empty and error states, IP type pages, rewards, mint landing, gated content, comments, activity timeline and Media Wallet activity. Inline icons in buttons, menus and labels stay plain.

### Removed

- `ClaimRail` `includedAccentClass`, `stepAccentClass` and `trustAccentClass`; `AccountSection` `iconColor` and `iconBg`; `SectionHeader` `iconClass` and `bgClass`; the `text` and `tint` fields of `SERVICE_HUES`.

## [0.382.0] — 2026-11-20

### Changed

- `IpfsGatewayFallback` retries a failed IPFS image on each of the SDK's public gateways (`IPFS_PUBLIC_GATEWAYS`) in turn, after the app's gateway. It takes only `primary`; with none set, images from the default gateway fall back too.
- `installIpfsGatewayFallback(chain)` and `gatewayFallbackSrc(src, chain)` take the ordered list of gateways to try.
- Requires `@medialane/sdk` 0.236.0 or later.

### Added

- `gatewayChain(primary)` and `PUBLIC_IMAGE_GATEWAYS`.

### Removed

- The `fallback` prop of `IpfsGatewayFallback`.

## [0.381.0] — 2026-11-20

### Changed

- Brand colours only: every non-brand Tailwind colour in the package maps to its nearest brand colour (emerald, green, teal, sky and blue to brand blue; violet, purple and indigo to brand purple; amber, yellow and orange to brand orange; red to `destructive`; zinc to muted), keeping opacity.
- Flat surfaces. Gradients remain only on the neutral `.panel` fade, the ring button, the wallet avatar ring, image scrims and loading shimmer. Image placeholders, icon tiles, badges, progress bars, chips, comment avatars and headline text use one flat colour.
- `ActionButton` has three flat looks: `solid` (brand blue), `ring` (a plain button inside a moving brand-colour border, the `.btn-ring` class) and the default grey. The icon takes the label colour. `small` is 40px high with 14px text. Buy uses `ring` on the token card, listing card, asset page and markets tab.
- `Panel` `tone` takes one brand colour and fills the panel with it at 12% opacity; `panelTint(color)` returns that style.
- The token card is a solid card like the listing card; View, Sell, Offer, cart and the overflow button are `ActionButton`s.
- `ASSET_ACCENTS` use flat brand blue or purple.
- Three radii: `rounded-2xl` for panels and large media, `rounded-xl` for elements inside panels (buttons, inputs, tiles, menu items), `rounded-full` for pills, avatars and skeleton text. Sizes are preserved where the preset allows (`rounded-lg` was already 16px). Checkboxes and the chat bubble tail keep their small radius.
- `ActivityTimelineRow` uses the shared `ACTIVITY_TYPE_CONFIG` colours instead of its own table.

### Removed

- The unused `rounded-brand` radius from the Tailwind preset.
- `actionFill`, `panelBackground`, `PanelTone`, `BRAND_GRADIENT`, `ACTION_PAIRS`, `ACTION_FOREGROUNDS`, `brandTint`, the `ActionKey`/`ToneKey` types, the `from`/`to` entries of `BRAND`, the `.gradient-text` class and the `Button` `premium` variant.
- `ActionButton` `action`, `tone` and `ghost` props, and the `QuickAction` `action` prop.

## [0.380.0] — 2026-11-20

### Changed

- One surface. The neutral panel recipe is the `.panel` stylesheet class (borderless, `rounded-2xl`-equivalent radius, soft gradient from the top-left corner); `Panel` uses it and adds an inline gradient only for brand tones. `.pill` is the shared chip class and `Pill` uses it.
- Every hand-written bordered box in the package is a panel; chips and small controls use the borderless inset (`bg-background/40`); segmented toggles use a `bg-muted/40` track; media frames lose their outline. Selection state on filter chips, toggles and option cards is a brand-tinted background instead of a border.
- Coloured callouts are brand-tone panels; non-brand emerald, green, yellow and Tailwind blue/purple callouts use brand colours. `Card` renders as a panel; `Alert` is borderless (destructive keeps its tint).
- Text inputs, popover menus, dashed upload zones, checkboxes, spinners and image selection rings keep their borders.

### Removed

- `.card-base`, `.bento-cell`, `.glass`, `.pill-badge`, `.ml-card-material` and `.ml-grad-hover-border` stylesheet classes; the unused `gradient-border` and `gradient-fill` `Button` variants. `panelBackground` takes a brand tone only (neutral panels use the `panel` class).

## [0.379.0] — 2026-11-20

### Changed

- One button system. `ActionButton` is the action button: soft brand-pair fill, `solid` (blue-led gradient, white text) for the one primary action on a surface, `small`/`big` sizes and new `asChild` for links. Every primary action — launchpad and fast-mint submits, transfer, connect prompts, license request and approval, drop launch and mint, sponsorship, filters, tickets and memberships — uses `ActionButton solid`; repeated row actions use small soft `ActionButton`s.
- Launchpad presets no longer set a button colour (`buttonClass` removed); each service keeps its brand colour on its icon.
- `Button` and `Badge` variant `outline` is renamed `soft` and is borderless (`bg-background/40`). `ShareButton` uses `buttonVariants`. Card actions (view, sell, offer, more) are borderless and share the small size.
- The media wallet quick action and the holder-exclusive card use brand fills instead of animated borders. New `actionFill` helper.

### Removed

- `GradientButton` (use `<ActionButton solid>`), the `.btn-border-animated`, `.ml-gbtn` and `.card-exclusive-wrapper` classes with their keyframes, and the `ACTION_GRADIENTS` and `TONE_GRADIENTS` tables (use `ACTION_PAIRS` with `actionFill`).

## [0.378.0] — 2026-11-20

### Changed

- Theme: `--primary` and `--accent` are brand blue (dark mode: the same blue one step lighter for text contrast); `--secondary` and `--ring` are brand purple. Theme tokens reference the brand tokens, which are declared once. Secondary `Button` and `Badge` variants are a soft purple tint.

### Removed

- Unused components: `CtaCardGrid`, `DiscoverFeedSection`, `FeaturedCarousel`, `LaunchpadCtaBanner`, `PortfolioSection`, `ScoreSummaryCard`, `StepNav`, `TokenGlyph`, `ActivityFeedShell`, `JourneyPath`.
- Unused stylesheet classes (`animate-float`, `animate-pulse-glow`, `animate-sparkle`, `animate-spin-slow`, `bg-grid`, `glass-light`, `gradient-text-full`, `gradient-text-gold`, `gradient-text-warm`, `ml-collection-ring`, `pb-safe`, `pt-safe`), the `float`, `pulse-glow` and `digit-in` keyframes, and the `sidebar` theme tokens.

## [0.377.0] — 2026-11-20

### Added

- `ActionButton` `solid`: full-strength brand gradient with white text for the one primary action on a surface. The asset page "Buy now" uses it.

### Changed

- Brand panels are stronger (first colour at 32%, second at 16%) so they keep their colour over the artwork background.
- `IpTypeBadge` sits on the shared pill surface (`bg-background/40`) with brand-coloured text and icon.

## [0.376.0] — 2026-11-20

### Added

- `Panel`: borderless `rounded-2xl` surface with a gradient from the top-left corner to transparent; `tone` is `"neutral"`, one brand colour or a pair. `Pill` (borderless chip) and `PANEL_INSET` (surface for controls on a panel). `brandTint`, `ACTION_PAIRS` and `TONE_PAIRS` in the brand data.

### Changed

- Asset page: every surface uses `Panel` — rights (license card, facts, copyright note), details, collection card, owners, markets lists, provenance rows, type panels, soulbound card, notices, document link and active offer. Decorative shapes, outlines and non-brand colours are removed.
- `ActionButton` is a borderless brand-gradient fill instead of an animated gradient border, with a `small` size for list rows; market Buy, Cancel and Accept use it. Outline buttons on the asset page use the panel inset.
- Provenance badges use the shared activity colours; IP type colours come from the brand palette.

## [0.375.0] — 2026-11-19

### Changed

- Asset page rights: fact tiles, the license card and the copyright strip use low-opacity brand tints with a matching ring and backdrop blur instead of solid fills. Text uses foreground and muted colours in light and dark themes; fact values are one size smaller. Detail cells get a thin ring.

## [0.373.3] — 2026-11-18

### Changed

- Navigation menu: "Create Limited Edition Contract" is now "Create Limited Edition Collection". The browse entries for drops, tickets, clubs and sponsorship, the collection drop entry and the four section-specific documentation entries are no longer shared items.

## [0.374.2] — 2026-11-19

### Changed

- Command menu footer: one quiet row. `NavLanguageSwitch` is a ghost control (globe, language name) over a native select that keeps its accessible name and keyboard behaviour, and `NavThemeToggle` is a single button that offers the other theme instead of a two-button group. The footer controls sit together on the left.
- Command menu rows are one line: `NavCommand.description` and the descriptions of the five primary entries are removed. "Docs — Overview" is now "Documentation".

## [0.374.1] — 2026-11-18

### Fixed

- Portuguese: text that still showed in English now goes through the translation function — marked tables (discover features, rewards, drop features, new-collection menu, filters and sort labels, empty states, section links, license option buttons) and their render sites, plus about 90 labels that had never been marked. `EmptyOrError`, `SectionHeading`, `ClaimRouteShell` and the option toggles translate the English text they are given. `ToggleGroup` now has a single implementation.
- Order counts and the connect prompts use plural and placeholder sentences instead of English string building.

## [0.374.0] — 2026-11-18

### Added

- Portuguese (`pt`, Brazil): a catalog for all 1,578 sentences in the package, loaded only when a visitor reads Portuguese. `LOCALES` now lists English and Portuguese, so `NavLanguageSwitch` offers both and `resolveLocale` accepts `/pt` paths and `pt` browser languages.
- `@medialane/ui/i18n-tools`: `scanSentences` and `readSources`, so an app can check its own catalog against the sentences its code uses. Needs `typescript`, and is for tests and scripts only.

## [0.373.4] — 2026-11-18

### Changed

- Ordinary labels and headings are in sentence case throughout (for example "Create offer", "Claim username", "Submit report", "My events"). Product and protocol names keep their capitals (Launchpad, POP, IP Club, Limited Editions), as do sample names shown in placeholders.
- "Licensing Terms" and "License Terms" are one label, "License terms".
- `ServiceHeader` and `ServiceFormShell`: `subtitle` is optional; a page whose first line below the heading would repeat the heading can leave it out.

## [0.373.2] — 2026-11-18

### Changed

- One wording for one label: 26 interface labels that appeared in both Title Case and sentence case now use sentence case (for example "Create membership", "Commercial use", "View collection"). "Limited Editions" keeps its capitals as a product name. Metadata trait names such as "Commercial Use" are data and are unchanged.

## [0.373.1] — 2026-11-18

### Fixed

- `media-wallet/back-button` carried a second `"use client"` line that an app build rejects. A test now checks that every directive appears once, before any code.

## [0.373.0] — 2026-11-18

### Added

- `@medialane/ui/i18n`: `I18nProvider`, `useT` (with `t.plural` and `t.rich`), `useLocale`, `useFormat`, `loadCatalog`, `resolveLocale`, `withLocale` and `msg`. The English sentence is the key, English needs no catalog, and a language's catalog loads only when that language is requested. An app that does not mount `I18nProvider` renders English exactly as before.
- `NavLanguageSwitch`: a language picker that remembers the choice and moves to the prefixed or unprefixed path.
- `Link`, `useRouter` and `usePathname` add the language prefix for non-English languages; `usePathname` returns the path without it.

### Changed

- The text, labels, tables, presets and messages of every component go through `t`, with their original English.
- `successMessages` helpers take an optional trailing `t`; `cancelled` takes `kind: "listing" | "offer"`.
- Numbers and dates format with the page language instead of the runtime's default locale, so the server and the browser produce the same text. English is the default. The price and number helpers in `utils/format` take an optional trailing language.
- `matchCommands`, `serviceMatchesQuery` and `selectLaunchpadServices` take an optional `translate` so search matches translated text as well as English.
- Form errors translate where they are shown.
- Components that read the language are client components; twelve that had no `"use client"` now have it.

## [0.372.1] — 2026-11-17

### Changed

- `TransferDialog` and `ArchiveAssetDialog` show "Confirming onchain…" while the transaction runs, like every other dialog.

## [0.372.0] — 2026-11-17

### Changed

- The owner's listed price shows above the Cancel listing button, like the buyer's price above Buy now. The Buy button for another seller's listing reads Buy now with its price above.
- `FeaturedListings` takes `heading` (default true); false shows the strip without its title and link.
- `ScrollSection` renders without a heading when no title is given.
- Asset details cells no longer show colored dots.

## [0.371.1] — 2026-11-17

### Fixed

- `Image` passes an `ipfs://` source through the app's image resolver, so every dialog, success screen and card shows it instead of an empty box. The per-dialog resolving added in 0.370.1 is removed.

## [0.371.0] — 2026-11-17

### Fixed

- `ArchiveAssetDialog` records the archive as an `archive-nft` intent and executes it with the intent id, so the call is sponsored like a transfer. Before, it sent a bare call that a wallet with a guardian could not pay for.

### Changed

- `@medialane/sdk` peer range starts at 0.234.0, which adds the `archive-nft` intent.
- `utils/archive-asset`: `archiveCall` is removed; the SDK builds the call.

## [0.370.1] — 2026-11-17

### Fixed

- The marketplace dialogs (list, cancel, transfer, archive, offer and the processing and error states) resolve the asset image through the app's image resolver, so an `ipfs://` image shows instead of an empty box.

## [0.370.0] — 2026-11-17

### Changed

- `CreatorLoading` shows the creator header block, the tab row and token cards, and the creator page uses it while the profile loads.
- `ActivitiesLoading` shows the title, the filter pills and the activity rows. `ActivityListSkeleton` is the one row skeleton for the activities feed, the portfolio activity tab and the loading screen.
- `PortfolioLoading` fills only the content area under the portfolio header with token cards. The portfolio assets, collections, activity and orders tabs show card, row and table skeletons that match their content.
- Launchpad and claim card copy no longer addresses the reader.

## [0.369.1] — 2026-11-16

### Fixed

- `ArchiveAssetDialog` is exported from the package; 0.369.0 shipped without the export.

## [0.369.0] — 2026-11-16

### Added

- `ArchiveAssetDialog`: a confirmation dialog that permanently archives a single NFT. It reads the collection id and archived state from chain, warns that archiving cannot be undone and flags an active listing, then sends one `archive` call to the registry.
- `TokenCard` takes `onArchive`, and shows "Permanent archive" in the owner's menu for ERC721 assets. `PortfolioAssetActions` takes an optional `archive`, passed through the account, creator and portfolio asset grids.
- `utils/archive-asset`: `archiveCall` and `readArchiveTarget`.
- Archived tokens: `TokenCard` and `AssetCard` show an "Archived" label, and an archived token offers no sell, transfer, offer, buy or archive action. The asset page replaces its market actions with a notice that the asset is permanently archived.

### Changed

- `@medialane/sdk` peer range starts at 0.233.0, which adds `ApiToken.isArchived`.
- An owner's `TokenCard` shows Sell only when the app provides a list action.

## [0.368.0] — 2026-11-16

### Added

- `CollectionLoading` and `IpTypeLoading`, loading screens for the single collection page and the IP type page.
- `utils/launchpad-rules`: the symbol, whole-number and web-link rules, as checks and as zod fields. The create pages, the edition and tier forms, the drop draft and `FastMint` use the same rules.
- `getLaunchpadService`, and `ServiceDefinition.format`: the name and hint a service shows in the `FastMint` picker, kept on the service itself.
- `COLLECTION_NAME_CLAIM`: the collection name claim, which is no longer a launchpad service.

### Changed

- The `FastMint` picker and the ticket and club pages take their names from the service definitions.
- Whole numbers reject leading zeros everywhere, as `FastMint` already did.
- `MarketplaceLoading` and `CollectionsLoading` follow their pages: the page container, a title with stat pills, and the same cards the pages show. `AssetCardSkeleton` matches the asset card.
- `CollectionPage` shows asset skeletons while the collection loads, in place of an empty tab.
- `AccountLoading` follows the account page: a text header, pill tabs and token cards, in place of the cover banner and round avatar. `TokenCardSkeleton` and `CollectionCardSkeleton` match the current cards.
- POP wording is certificate throughout: create fields, claim and burn buttons, the manage page and their messages. The create pages no longer address the creator.

### Removed

- The hidden-key list in `LaunchpadPage`; the collection name claim is not in the launchpad list.

## [0.367.0] — 2026-11-16

### Changed

- `FastMint` is one complete flow for every format. After the upload the creator picks Single NFT, Limited Editions, Immutable certificate, IP Ticket or IP Club, and publishes it without leaving the component. Title, description, link and image are entered once for all formats, and each format adds its own part: collection and licensing for NFTs, event details for a certificate, collection, supply and validity for tickets and clubs. A ticket or club collection that does not exist yet is created first, then the tickets or memberships are minted, shown as one progress with two steps. If the second step fails, the first is kept and the retry finishes it.
- `FastMint` reads a new collection's address from the transaction receipt for every format, in place of waiting for the index.
- The success screen shows the reward and the next steps for the format that was created.
- POP is described as immutable certificates: the launchpad card, the create page, and the section line, which also no longer addresses the creator.
- The launchpad section lines read neutrally.

### Added

- `utils/launchpad-actions`: the intents behind POP events, service collections and ticket or membership tiers, used by the create pages and `FastMint` alike.

### Removed

- `FastMint` props `successFooter` and `onNavigate`.
- The hand-off from `FastMint` to the create pages, and the `name` and `image` page-address values that carried it.

## [0.366.0] — 2026-11-16

### Added

- `FastMint`: after the upload, the creator chooses what to make with it: Single NFT, Limited Editions, POP badge, IP Ticket or IP Club. Single NFT and Limited Editions mint as before. The other three continue to that service's create page with the uploaded file and the title carried over. `FastMint` takes an optional `onNavigate(href)` for the hand-off.
- `PopCreate` and `CollectionCreateForm` fill the name and image from a `name` and an `ipfs://` `image` in the page address.

### Changed

- `FastMint`: the Asset Type picker is replaced by the format choice, shown first.

## [0.365.0] — 2026-11-16

### Changed

- The launchpad page shows each group as its own section with a heading and a short description: Single NFTs, Limited Editions, Coins, Membership, Licensing and Claims. A sticky bar with search and a button per section scrolls to each one.
- Claim Memecoin sits in Coins and IP Sponsorship in Licensing. The service groups `nfts` and `community` are now `single-nfts` and `membership`, and `licensing` is new.
- `LaunchpadFilterBar` takes `sections` in place of `groups`, `activeGroups` and `onToggleGroup`. `LaunchpadGroupedSections` takes `defs` from the new `selectLaunchpadServices`. `useLaunchpadFilter` returns `query`, `setQuery` and `clear`.

### Removed

- Claim Collection Name no longer appears on the launchpad.

## [0.364.0] — 2026-11-15

### Removed

- `claimedBy` from the coin and collection types, following SDK 0.232.0.

## [0.363.0] — 2026-11-15

### Changed

- The accounts directory lives at `/accounts`. The Accounts command and the "Browse accounts" link point there, and the navigation command id is now `accounts`.

## [0.362.0] — 2026-11-15

### Fixed

- `CollectionShowcase`: the cards have no border.
- `CollectionShowcase`: the blurred background crossfades between collections. Every collection's halo stays mounted and fades in or out, so the page background no longer shows through between images.

## [0.361.0] — 2026-11-15

### Changed

- `CollectionShowcase`: each card carries its name and item count in blurred pills, like the collection cards, and the title block below the cards is gone. The dots sit directly under the cards, which brings the content below closer to the top of the page. The active collection's name stays as a screen-reader heading.

## [0.360.0] — 2026-11-15

### Changed

- `CollectionShowcase`: larger cards on desktop (up to 440px, and 500px on wide screens, capped by the viewport height), so the fan fills more of the width. Mobile is unchanged.

## [0.359.0] — 2026-11-14

### Removed

- The Software, Patents and Custom IP types: their pages, filters, badges, mint options and templates. Existing assets keep their data and show without a type badge.

## [0.358.0] — 2026-11-14

### Changed

- `CollectionShowcase`: the halo behind the cards reaches the top edge, with no dark fade behind the header.

## [0.357.0] — 2026-11-14

### Changed

- Collection page: the "Set up your collection" panel is removed. Owners find a "Collection settings" link at the top of the options menu, before "View on explorer". `OwnerSetupPanel` is no longer exported. `MoreMenu` takes an optional `settingsHref`.

## [0.356.0] — 2026-11-14

### Changed

- `CollectionShowcase`: the arrow keys change the collection while the cards have focus, and the cards are announced as a carousel. More space above the cards on small screens so the header no longer overlaps them. The side cards are dimmed with a light black veil in both themes, the halo fades out behind the header, and rotation pauses while the tab is hidden.

## [0.355.0] — 2026-11-14

### Added

- `CollectionShowcase`: the featured collections as a fan of cards, with the active collection's name and item count below. Every card and the title link to the collection. It rotates slowly, pauses on hover and focus, and can be swiped or switched with the dots.

### Removed

- `HeroSlider` and `HeroSliderSkeleton`: `CollectionShowcase` replaces them on the home page.

## [0.354.0] — 2026-11-14

### Changed

- `AccountsPage`: each account is an asset card showing its most recently received visible asset, with a type of work filter. The collection and asset counts are removed.
- `useAccounts` takes the type of work.
- Requires `@medialane/sdk` 0.230.0 or later.

## [0.353.0] — 2026-11-14

### Added

- `AccountsPage` and `useAccounts`: the onchain accounts directory, listing every address with collections or assets, with an address search.

### Removed

- `CreatorsPage` and `useCreators`: the accounts directory replaces the list of creators that registered a name.

### Changed

- The navigation command and the creator page link say Accounts.
- Requires `@medialane/sdk` 0.229.0 or later.

## [0.352.0] — 2026-11-14

### Changed

- `DiscoverFeatures`: each feature card shows a short description under its title, and several titles are reworded.

## [0.351.0] — 2026-11-14

### Changed

- Recovery key, guardian, transfer, burn and transaction dialog copy reworded in a neutral style.
- `ExportKeySection`: the recovery key notice uses the default alert style.

## [0.350.0] — 2026-11-13

### Added

- `OrderFields`, `orderFormSchema`, `counterOfferFormSchema` and `LISTABLE_CURRENCIES`: the price, currency, quantity and duration fields and their validation, shared by the listing and offer forms.
- `useSession`, `refreshSession`, `sessionEmail` and `fetchSession`: the account session hook.

### Changed

- `GradientButton` takes `asChild`, and a disabled one ignores pointer events and dims.
- `DurationPicker` always shows three columns.

## [0.349.0] — 2026-11-13

### Changed

- `ListingAssetSummary`: no background or divider.
- `DurationPicker`: back to separate buttons.

### Removed

- `PriceCurrencyInput`.

## [0.348.0] — 2026-11-13

### Added

- `PriceCurrencyInput`: a large price field with the currency chosen from a dropdown inside it.
- `ListingAssetSummary`: a compact asset header with a thumbnail, name and optional badge.

### Changed

- `DurationPicker`: a segmented row with a brand-coloured selected option.

## [0.347.0] — 2026-11-13

### Changed

- Asset page: refined rights and details tiles, with readable labels in both themes and a solid copyright notice.

## [0.346.0] — 2026-11-13

### Changed

- Asset page: the rights and details sections use a colourful bento layout.

## [0.345.0] — 2026-11-13

### Changed

- `AssetCard`: the name and price are a little smaller and semibold instead of bold.

## [0.344.0] — 2026-11-13

### Changed

- `AssetCard`: larger name and price, and larger status chips.

## [0.343.0] — 2026-11-12

### Added

- `useSwapQuote` and `useRemixOffers`, shared by the apps. Both read the client and the wallet from `MedialaneAppProvider` and fetch only while `signedIn` is true.
- `MedialaneApp.signedIn`: whether a session exists for the current wallet.

## [0.342.0] — 2026-11-12

### Changed

- Lists, prices, comments, activity and collections load once instead of refreshing in the background. A viewed token's listings and counter offers, live drops, balances and the indexing wait still refresh.

### Removed

- Notifications: `useNotifications`, `NotificationRow`, the notification types and icons, the read-state helpers and the three notification formatters.
- The announcements banner on the activity feed.
- The `refreshMs` argument of `useTokensByOwner`.

## [0.341.0] — 2026-11-11

### Changed

- `AssetCard`: the artwork fills the card, with the price and name on glass pills over the image, like the collection card.
- Card images load on a soft translucent tint instead of solid grey.

## [0.340.0] — 2026-11-11

### Added

- `FeaturedListings`: the Featured strip of listed assets from featured collections, for pages other than the home page.

## [0.339.0] — 2026-11-11

### Removed

- Media wallet: the link to another wallet at the bottom, and the `externalWallet` prop.

## [0.338.0] — 2026-11-11

### Changed

- Media wallet: Fund your account is a soft button, Creator Launchpad comes after the NFTs, and the NFTs title shows only when there are NFTs.

## [0.337.0] — 2026-11-11

### Changed

- Rights: the facts use their original icons and color again.

## [0.336.0] — 2026-11-11

### Added

- Recovery key section: an optional `actions` slot puts extra buttons on the same row as the recovery key buttons.

## [0.335.0] — 2026-11-11

### Changed

- Rights: the license shows its full name and description in a full-width card, the small cards carry a status mark (allowed, not allowed, conditions), and the copyright note is its own card after them.

## [0.334.0] — 2026-11-10

### Changed

- Publication page: when a publication has full content, the article shows it, formatted, in place of the summary, and the overview no longer repeats it. Without full content, the summary shows as before.

## [0.333.0] — 2026-11-10

### Changed

- Asset page: it accepts the token and collection the server already loaded (`initialToken`, `initialCollection`), so the first HTML carries the title, details and main image with no skeleton and no second fetch. The browser still revalidates them. Without them it loads as before.
- Asset page: the main image is a high-priority image in a square frame that fills in as it loads, the entrance fades no longer hide the content before the page hydrates, and the blurred backdrop loads lazily after the main image.

## [0.332.0] — 2026-11-10

### Changed

- Discover page: Activities and Rewards are matching cards with the same header, row height and five rows each, so both end on the same line. The Rewards banner text now sits under its title.
- Discover page: the features carousel sits at the bottom of the page under the title "Medialane features".

## [0.331.0] — 2026-11-10

### Changed

- Discover page: the principles grid is replaced by a swipeable carousel of the platform's thirteen features, one icon and one name per card, in the same card style as the Launchpad strip.

## [0.330.0] — 2026-11-10

### Added

- Discover page: a new section of ten principles (creators keep 99%, privacy by design, open to everyone, and more), shown identically in every app.

## [0.329.0] — 2026-11-10

### Changed

- Prices read the same everywhere: the token amount first, then the USD estimate in a pill on the same line, for example "42 STRK  ≈ 1.63 USD". The estimate is labelled USD instead of a bare "$".
- Cards show the token icon without its name and shorten amounts from 1,000 (1.2K); the detail page and offer rows keep the name and the full amount.
- Stablecoin prices show the amount alone.

## [0.328.0] — 2026-11-09

### Changed

- Home page: the strips are titled "Marketplace" and "Featured".
- Section links read "View all" everywhere, replacing "See all" and the "Marketplace" link on the listing strips.

## [0.327.0] — 2026-11-09

### Added

- Home page: a "Featured listings" strip after New listings, with listings from featured collections. It is hidden when there are none.

### Changed

- Requires `@medialane/sdk` 0.225.0 or newer.

## [0.326.0] — 2026-11-09

### Changed

- The listing cards in the Activity strip on the discover page and in the home page strips are as wide as the collection cards, so every strip shows the same number of cards.

## [0.325.0] — 2026-11-09

### Changed

- The filters button shows only its icon on the marketplace, the single collection page and the IP type pages.

## [0.324.0] — 2026-11-09

### Changed

- The listing card price shows the currency icon instead of the symbol, and the card has its subtle panel colour again, still without a border.
- `hasCurrencyIcon(symbol)` tells whether a currency has an icon.

## [0.323.0] — 2026-11-09

### Changed

- "Browse by Type" and "Featured Collections" use the same section heading as the other sections.
- The Featured section on the discover page has its own icon, no longer shared with Collections.
- Collections page: sort moved into the filters panel, and the filters button shows only its icon.
- The collection card has no border and no longer says "Floor" next to the price.

## [0.322.0] — 2026-11-09

### Changed

- Muted text has more contrast: brighter on the dark theme and darker on the light theme.

## [0.321.0] — 2026-11-09

### Fixed

- Collection filters: long values stay on one line and are cut off with an ellipsis, with the full text on hover. The filter list no longer scrolls sideways, and long active-filter chips and section titles are cut off the same way.

## [0.320.0] — 2026-11-09

### Changed

- On the asset page the IP type pill sits on the owner line, before the owner, and the description text is larger.
- The soulbound card comes right after the owner line, before the collection.

## [0.319.0] — 2026-11-09

### Changed

- On the asset card in a portfolio the price sits under the title on the second line, right-aligned, instead of over the artwork.
- Prices on asset cards are in regular weight.

## [0.318.0] — 2026-11-09

### Changed

- The collections page shows 5 collections per row on wide screens, 10 featured collections, and loads 25 at a time so rows stay full.

## [0.317.0] — 2026-11-09

### Changed

- The listing card has no border or panel. The title is one line, and the price shows the dollar amount in bold with the token amount in small muted text beside it.

## [0.316.0] — 2026-11-09

### Changed

- Section headers on the home and discover pages are smaller and quieter: a muted icon, a small title and a small link, in the theme's neutral colors for light and dark.
- `ScrollSection` no longer takes `iconBg`; the three section header copies are one `SectionHeading`.

## [0.315.0] — 2026-11-09

### Removed

- `sitemapChunks`, `sitemapEntries`, `sitemapIndexXml` and the `SitemapChunk`, `SitemapEntry` and `SitemapKind` types. An app's sitemap lists its own pages in code and reads no backend data.

## [0.314.0] — 2026-11-09

### Changed

- Everywhere the app asks someone to put an asset up for sale it says "Sell" instead of "List": the marketplace panel, the empty marketplace, the home page, the rewards tasks, the minted-asset actions and the ready-to-sell hints on memberships and tickets.
- The error screen's Reload button reloads the page, and the line under the title is gone.

## [0.313.0] — 2026-11-09

### Changed

- The account page uses the portfolio's layout: the same page width and spacing, the same header, and the same pill tabs with counts.
- The asset card's List button and menu item read "Sell".

### Added

- `PortfolioHeader` accepts `label` and `trailing`.

## [0.312.0] — 2026-11-08

### Changed

- Sending a token from the Media Wallet and transferring collection ownership create their intents with `client.createIntent`, so the SDK builds them and sends the build for the backend to check (SDK 0.221.0 and later; earlier versions create them as before).
- Requires `@medialane/sdk` 0.218 or later.

### Added

- `sendToken(signer, client, { token, recipient, amount })`: the Media Wallet's token send.

## [0.311.0] — 2026-11-08

### Changed

- Every asset, token, listing, collection, drop, edition, remix, creator, activity and wallet card zooms its artwork the same way on hover: one smooth 500ms zoom, only on devices with hover and without reduced motion.
- `AnimatedTokenMedia` no longer overrides the transition of the artwork, which made the zoom snap.
- The listing, token and activity cards are now hover groups, so their artwork zooms.

## [0.310.0] — 2026-11-08

### Changed

- The network pill on the account page sits at the right edge of the header, without the dot. The address shows 6 characters at each end.
- The first button of an asset card reads View. The second View button is gone, so it is never shown twice.

## [0.309.0] — 2026-11-08

### Changed

- The Soulbound badge on asset cards sits below the title, so it does not cover the artwork.

## [0.308.0] — 2026-11-08

### Changed

- The Soulbound card uses the same translucent gradient as the collection panel, a fingerprint icon, and names the wallet it is bound to.
- The issue date is shown on two lines.
- `SoulboundCard` takes an optional `ownerAddress`.
- Items of a soulbound collection show a Soulbound badge on the collection page. `AssetCard` takes an optional `soulbound` prop.

### Fixed

- The external link default of the single edition mint form follows the selected collection. A link the person typed is kept.

## [0.307.0] — 2026-11-08

### Changed

- The Soulbound card on POP and certificate assets is a single translucent row with a brand-colored lock tile, the description and the issue date.
- `SoulboundCard` takes the history only.
- The POP badge uses a brand color.

## [0.306.0] — 2026-11-08

### Changed

- `CancelOrderConfirm` is the shared body of the cancel listing and cancel offer dialogs: the artwork, the price, one line and two equal buttons.
- The artwork in marketplace dialogs has no border.
- The `subtitle` of `OrderSummaryHero` is optional.
- The two buttons of `MarketplaceConfirmStep` have the same width.

## [0.305.0] — 2026-11-08

### Changed

- The account page is its own `AccountPage` component. It shows the address with the network and the Assets, Collections, Listings and Activity tabs.
- The account page loads more assets as you scroll.
- The Listings count shows from the start on the account page.
- `UnderlineTabs` is the shared tab bar of the account and creator pages. It has tab semantics, a soft focus ring for keyboard users and no line under the tabs.
- `useOwnedTokens` pages through the assets an address owns.
- `CreatorPage` takes a username only.

## [0.304.0] — 2026-11-07

### Changed

- Secondary text in the light theme is darker for easier reading.

### Fixed

- The collection Provenance thumbnails keep their size when the asset name links to the asset.

## [0.303.0] — 2026-11-07

### Changed

- The collection Provenance tab shows two columns on wide screens and leads with the asset when the history covers more than one asset.
- Activity event icon tints are stronger, most visibly in the dark theme.
- Asset cards have no border.

## [0.302.0] — 2026-11-07

### Changed

- The collection Provenance tab shows events as full-width cards with brand-colored icon tiles.
- Activity event colors use the brand palette.

## [0.301.0] — 2026-11-07

### Changed

- The collection Provenance tab is a timeline of events grouped by day, with an asset thumbnail only when the history covers more than one asset.

### Removed

- The collection Traits tab and `CollectionTraitsTab`.
- `CollectionActivityTab`, replaced by `CollectionProvenanceTab`.

## [0.300.0] — 2026-11-07

### Changed

- The collection picker's empty state says it may take a minute to display recently created collections.

## [0.299.0] — 2026-11-07

### Added

- Navigation menu entries can show an image in place of an icon (`iconSrc`). The first entry shows the Medialane logo.

## [0.298.0] — 2026-11-07

### Changed

- The network fee dialog says "Sponsored transactions are unavailable. You can pay with your wallet balance."

## [0.297.0] — 2026-11-07

### Added

- `SoulboundCard`: shown on POP assets (events and certificates). It names the asset as soulbound, explains it in one line, and shows the artwork linked to its owner's wallet with the issue date.

## [0.296.0] — 2026-11-07

### Changed

- `FastMint` is split into focused parts (media, collection, licensing, IP type, minting). Behavior and props are unchanged.

## [0.295.0] — 2026-11-07

### Added

- Shared pages: `RewardsPage`, `JourneyContent`, `PortfolioSnapshot`, `RewardsSnapshot`, `RouteError`, `CreateSponsorshipAside`, and the loading skeletons `AccountLoading`, `ActivitiesLoading`, `CollectionsLoading`, `CreatorLoading`, `MarketplaceLoading`, `PortfolioLoading`.
- `JourneyContent` opens sign-in through the app.

## [0.294.0] — 2026-11-07

### Added

- `useOnOpen`, `useCoinSupply` and `useCoinGuarantees`: shared hooks, read through the app client.

## [0.293.0] — 2026-11-07

### Added

- `useConfetti(when)` and `fireConfetti()`: one celebration for every success screen. `TransactionDialog` uses it.

## [0.292.0] — 2026-11-07

### Added

- `BRAND_COLOR`, `BRAND_GRADIENT`, `ACTION_GRADIENTS` and `ACTION_FOREGROUNDS`: the brand palette as theme tokens, defined once.

### Changed

- Fast mint, the drop dialogs and the network-fee dialog use the standard `Dialog`: focus stays inside, Escape closes, and screen readers get a title.
- Buttons, gradients, wallet icons and collection cards read their colors from the theme tokens instead of fixed values.

### Removed

- `ActionDialog`: use `Dialog`.

## [0.291.0] — 2026-11-07

### Added

- `ListingsGrid`: the marketplace listings grid, with paging, the empty state and a `onBuy` hook. Your own listings have no Buy button.

## [0.290.0] — 2026-11-07

### Added

- `ApproveMintDialog`: the form and screens for granting a license and minting the remix.

## [0.289.0] — 2026-11-07

### Added

- `ReportDialog`: the report form and its sign-in handling.

### Removed

- The `ReportDialog` slot on `MedialaneApp` and the `ReportDialogSlot` type. Reporting now uses `ReportDialog` directly, so report buttons always show.

## [0.288.0] — 2026-11-07

### Added

- `MintLanding` and `MintLandingCopy`: the airdrop landing page, driven by copy and a mint slot.

## [0.287.0] — 2026-11-07

### Added

- `CollectionSettings`: the collection settings screen, with the owner-only view, profile form, exclusive content and URL claim.
- `verifyEmailHref` on `MedialaneApp`: where the URL claim sends accounts that need to verify an email.

## [0.286.0] — 2026-11-06

### Added

- `MarketplaceSearch`, `SearchInput`, `useMarketplaceFilters`, `FiltersButton`, `ActiveFilters` and `FiltersDialog`: the marketplace search box and filters.
- `useDebouncedValue`.

## [0.285.0] — 2026-11-06

### Added

- `usdValueFor`: the dollar value of an amount in a currency, as text.

## [0.284.0] — 2026-11-06

### Added

- `TransferDialog`: asks for a recipient, confirms it, then shows the transaction progress, success or failure. The app supplies its own transaction state and the transfer action.

## [0.283.0] — 2026-11-06

### Changed

- `TransactionDialogStates` takes one `asset` for every screen, shows it while the transaction runs, and accepts `statusDescription`, `successActions` and `successChildren`.

## [0.282.0] — 2026-11-06

### Added

- `TransactionDialogStates`: shows the progress, success or failure screen for a dialog's transaction and the dialog's own content otherwise.
- `isBusyPhase`: whether a transaction phase is still in progress.

## [0.281.0] — 2026-11-06

### Added

- `OrderSummaryHero`: the image, name, subtitle and price shown at the top of the buy and cancel dialogs.

## [0.280.0] — 2026-11-05

### Changed

- The stylesheet defines the theme colors and the preset defines the Tailwind color and radius scale and the base element styles, so apps no longer repeat them.
- Requires `tailwindcss` 3.4 or newer below 4.
- `brand-blue` is `hsl(240 100% 62%)`.

## [0.279.0] — 2026-11-05

### Changed

- Accepts any `@medialane/sdk` from 0.215.0 below 1.0.0. CI checks ui against both the lowest supported SDK and the latest published one.

## [0.278.0] — 2026-11-05

### Changed

- Requires `@medialane/sdk` 0.215.

## [0.277.0] — 2026-11-04

### Changed

- A request the API refused with a reason is no longer offered again; the reason is shown and the dialog offers Close.

## [0.276.0] — 2026-11-03

### Removed

- The Analytics tab on the creator page.

## [0.275.0] — 2026-11-02

### Changed

- The Featured and Collections carousels on the discover page are spaced like the other sections.

## [0.274.0] — 2026-11-02

### Added

- The discover page shows a Featured carousel of featured collections above Collections. It is hidden when there are none.

## [0.273.0] — 2026-11-02

### Removed

- Clicking the image on the asset page no longer opens a full-screen view. `AssetLightbox` and its `AssetLightboxProps` type are no longer exported.

## [0.272.0] — 2026-11-02

### Added

- `IpfsGatewayFallback`: mount once per app with a `primary` and a `fallback` IPFS gateway. An image from the primary gateway that fails to load is loaded from the fallback instead, whichever component renders it. Also exported as `installIpfsGatewayFallback` and `gatewayFallbackSrc`.

## [0.271.0] — 2026-11-01

### Changed

- A collection card shows the item count and the floor price as two separate chips.

## [0.270.0] — 2026-11-01

### Changed

- Discover page hero: the badge shows only when `heroBadge` is passed (no default text), the stats show collections and assets only, and the divider under the ticker is gone.
- Less space between the discover hero and the collections strip.

## [0.269.0] — 2026-11-01

### Changed

- The blurred image behind collection and asset pages is stronger in light and dark themes: higher opacity, more saturation and a softer blur.

## [0.268.0] — 2026-11-01

### Changed

- A collection card's name and item count sit on a lighter dark layer, and the count shows just the number.

## [0.267.0] — 2026-11-01

### Fixed

- A collection card's name, item count and floor price stay readable over a white or light image: the labels have a dark translucent background behind the blur.

## [0.266.0] — 2026-10-31

### Added

- `DialogTransactionSuccess`: the success state for a dialog whose content has no padding of its own, so its actions no longer run edge to edge.

## [0.265.0] — 2026-10-31

### Changed

- Dialogs keep their content inside the dialog width, so long titles and prices no longer push content past the edge.
- On an asset page, the action buttons fit their labels and sit side by side on wide screens, and the companion app link is a text link under them.

## [0.264.0] — 2026-10-31

### Changed

- A collection card shows its name, item count and floor price in rounded labels with a background blur, with no dark layer over the image.
- The collections page leads with the total number of collections.
- The fast mint, single edition, multi edition and tier mint forms default the AI policy to Allowed.
- The companion app button on an asset page has no background.
- The license note on an asset page describes international copyright protection.

### Removed

- `MedialaneApp.connectDescription` and the line under the sign-in button.

## [0.263.0] — 2026-10-29

### Changed

- Works with `@medialane/sdk` 0.210.0.

## [0.262.0] — 2026-10-29

### Changed

- Works with `@medialane/sdk` 0.208.0.

## [0.261.3] — 2026-10-28

### Changed

- A collection card without an image shows its gradient background. The initial letter is gone.
- `Image` requests a failed image again after five seconds, up to six times, and hides it meanwhile. The caller's `onError` runs once the retries are used up.

## [0.261.2] — 2026-10-28

### Changed

- The price above the asset actions has no label. Its expiry is in the info icon beside it.

## [0.261.1] — 2026-10-28

### Changed

- The companion-app link is a plain outline button. `ActionButton` no longer takes `href`.

## [0.261.0] — 2026-10-28

### Added

- `react-markdown` is a peer dependency. The overview renders a token's `Content` as formatted text: emphasis, links and lists, with inline images left out.

### Changed

- The asset page shows the price above the actions for every viewer who does not own the asset, with the USD value and the expiry. Signed-in viewers have a "Buy now" button.
- Signed-out viewers see the sign-in and companion-app actions as `ActionButton`s in the Buy and Make offer colours.
- `ActionButton` takes an `href` and renders a link.
- A publication shows its description under the image again. Its `Content` moves to the overview.
- The external link of a general asset moves from the header to the overview as "Open link". `AssetHeaderBlock` no longer takes `externalUrl`.

## [0.260.0] — 2026-10-28

### Changed

- `successMessages` also words the purchase, comment, credential claim, sponsorship bid, accept, response and withdrawal, ownership transfer, and event credential and participant dialogs.
- The fast mint success view says "Asset published" and what was recorded.
- The default processing text reads "Keep this window open until it finishes."
- `successMessages` words the wallet activation and token transfer, and the license granted on a remix offer.
- `emptyMessages` words the empty activity, coin, asset, listing, offer and license lists: what appears there and what fills it.
- `TransactionSuccess` and the wallet success dialog have no check badge, and their message is announced as a status.
- The wallet success dialog links the transaction as "View transaction".

## [0.259.0] — 2026-10-28

### Changed

- After a collection is created, the success dialog leads with "View collection" and offers "Mint an asset" second.
- `TransactionSuccess` is the one success view for every transaction. It replaces `CreationSuccess`, `MarketplaceSuccessState` and `TransactionDone`: the image, the name, a `title`, a `description`, an optional `txHash` and a list of `actions`, the first filled and the rest outline. An action is a link or a button.
- Every launchpad success dialog states what was recorded.
- `successMessages` holds the title and description of the marketplace flows (list, offer, accept, counter, transfer, cancel), so every app words them the same way.
- The new collection's link comes from the registry on the chain, so it shows as soon as the collection is created.
- Requires `@medialane/sdk` 0.207.0.

## [0.258.0] — 2026-10-27

### Changed

- `describeError(error)` takes no fallback text. An error shows its own reason; one without a reason shows a reference to quote, and the full report goes to the console.
- A refused sponsored transaction is not retryable: the transaction dialog offers Close, and its heading is the flow's title.
- `ExportKeySection` has no `describeError` prop.
- Requires `@medialane/sdk` 0.206.0.

### Removed

- `GENERIC`, and every fixed "Something went wrong" text.

## [0.257.0] — 2026-10-27

### Changed

- A publication shows its title, image, text, author and link in that order, with the text in one size.
- A publication with a Content trait shows it as its text, and its Content card is left out of the details.

## [0.256.0] — 2026-10-27

### Changed

- The recovery key text says to paste it when signing in on a new phone or browser.

## [0.255.0] — 2026-10-27

### Changed

- The home page slider zooms in less on each image and no longer drifts.

## [0.254.0] — 2026-10-26

### Changed

- The featured collections on the collections page are two rows of four in the same grid and card as the rest, without a heading.

## [0.253.0] — 2026-10-26

### Changed

- The collections page opens with a Featured row and has a search box. The stat pills show how many collections are single NFTs and how many are multi editions, counting only collections with assets. Sort is a control beside Filters, active filters show as chips on their own line, and the line under the toolbar is gone.
- Collection cards show the name, item count and floor over one gradient. The grid is two columns on phones and loads 24 collections at a time.
- Empty collections are hidden by the server, so the count matches the grid.
- A single item reads "1 item", and a single edition reads "1 copy".

### Removed

- The Exclusive badge, card border and filter on collections, and the Featured only filter.

## [0.252.0] — 2026-10-25

### Changed

- Works with `@medialane/sdk` 0.205.0.
- A publication shows its author after the text, the `Author` trait or else the `Creator`, and its external URL as the "Read more" button instead of the `Website` trait. Other assets show their external URL as an "Open link" link after the description. The default `https://medialane.io` is not shown.

## [0.251.0] — 2026-10-25

### Changed

- Works with `@medialane/sdk` 0.204.0. Asset pages no longer show a "Registered" date taken from the metadata, and drops no longer write one.

## [0.250.0] — 2026-10-24

### Changed

- Works with `@medialane/sdk` 0.203.0.

## [0.249.0] — 2026-10-24

### Added

- `utils/upload-limits` (`UPLOAD_LIMITS`, `acceptFor`, `uploadError`) and `utils/field-limits` (`FIELD_LIMITS`): the file types and field lengths the forms use now live here, so apps can import them from the UI library.

## [0.248.0] — 2026-10-24

### Changed

- Sitemaps are split into chunks with no cap on assets, collections or creators. `sitemapChunks` lists the chunks, `sitemapEntries` builds one, and `sitemapIndexXml` builds the index. Assets are read oldest first, so existing chunks stay the same as new assets arrive. A page that cannot be read fails its chunk instead of publishing a partial list.
- `collectSitemapData`, `SitemapData` and `SitemapLimits` are removed.

## [0.247.0] — 2026-10-24

### Added

- `TransferCollectionOwnership`, `PopManagePage` and `CommentsSection`, on `useTransaction`. Comments can be reported through the app's report dialog.

### Changed

- `useTransaction().run` resolves to `true` when the transaction succeeded and `false` when it failed.
- `AssetPage` takes `useMarketActions` directly; the comments and POP burn slots are gone. `AssetPageSlots` is removed.
- `CollectionPage` no longer takes a `TransferOwnership` slot; it shows `TransferCollectionOwnership`.
- `ReportTarget` includes `{ type: "COMMENT"; commentId }`.
- `AssetCommentsDialog` no longer takes a `Comments` prop.

## [0.246.0] — 2026-10-24

### Added

- `PopClaimButton` and `PopBurnButton`: claim and remove a POP credential, on `useTransaction`.
- `SponsorshipOffersPage`, `SponsorshipOfferPage` and `PortfolioSponsorships`: browse offers, bid on an offer or accept bids on your own, and respond to proposals. Every action is checked on chain before it shows as done.
- `TransactionDone`: the standard success view inside a `TransactionDialog`.

## [0.245.0] — 2026-10-24

### Added

- `CoinCreate`: the Creator Coin flow. It deploys the coin, opens its market with the locked liquidity, and saves the coin's image and description, then ends on the standard success screen. The app gives it the link to trade the coin.

## [0.244.0] — 2026-10-24

### Added

- `PopCreate`: the flow for creating a POP event collection, on `useTransaction`, ending on the standard success screen.

## [0.243.0] — 2026-10-24

### Added

- `SponsorshipCreate`: the flow for offering an asset for sponsorship or proposing to sponsor one, with the owner's pending proposals. It runs on `useTransaction` and ends on the standard success screen.

## [0.242.0] — 2026-10-24

### Added

- `CollectionsPage`: the collections browse page, with the Exclusive and Drops filters. A filter's help icon sits beside its button, not inside it.

## [0.241.0] — 2026-10-24

### Added

- `IpTypePage`: the asset-type browse page. Every card has Buy or Offer, the type icon and the ⋯ menu, as on the account page.

### Fixed

- The asset-type icon on `AssetCard` and `TokenCard` sits beside the card link instead of inside it, so a link is no longer nested in a link.

## [0.240.0] — 2026-10-24

### Changed

- The territory field in the single-edition and tier mint forms is free text again, not a fixed list.

## [0.239.0] — 2026-10-24

### Added

- `RemixMint`: the flow for minting a remix of an asset the account may remix directly. It reads the new token id from the receipt and registers the remix against its parent. It sends anyone who may not remix directly back to the asset.

## [0.238.0] — 2026-10-24

### Changed

- The small hand-set text sizes (9, 10 and 11 pixels) use the one `text-2xs` size.

## [0.237.0] — 2026-10-24

### Added

- `EditionMint`: the multi-edition mint flow for a collection the account owns, on `useTransaction`. New editions default the AI and data-mining policy to "Not Allowed".

## [0.236.0] — 2026-10-24

### Added

- `SingleEditionMint`: the single-copy NFT mint flow, on `useTransaction`. It links to the new asset by the token id read from the receipt. New assets default the AI and data-mining policy to "Not Allowed".
- `CollectionPicker`: the searchable collection chooser.

## [0.235.0] — 2026-10-24

### Added

- `TierMintForm` with `CLUB_TIER_PRESET` and `TICKETS_TIER_PRESET`: one create-and-mint flow for membership tiers and ticket types. It creates the tier and mints its supply in one transaction.
- `runIntentsCalls`: sends the calls of several prebuilt intents as one transaction.

## [0.234.0] — 2026-10-24

### Added

- `CollectionCreateForm` with the `CLUB_PRESET`, `TICKETS_PRESET`, `EDITIONS_PRESET` and `SINGLE_PRESET` presets: one create-collection flow for clubs, tickets, edition collections and single-edition collections. It runs on `useTransaction`, shows `TransactionDialog` and `CreationSuccess`, and links to the new collection by the id read from the receipt.
- Requires `@hookform/resolvers` 3.10 or newer.

## [0.233.0] — 2026-10-24

### Added

- `WalletRequired`: the signed-out state for a flow, using the app's connect action; shows its children once there is a wallet.
- `ClaimRouteShell`: the launchpad form shell with a back button.
- `useLaunchpadImageUpload`: the cover image upload for launchpad forms, on the app's client and sign-in.
- `invalidatePortfolioCache`: refreshes an owner's assets and collections after a change.

### Changed

- `RewardEarned` is a component that reads the app's client; `createRewardEarned` is removed.

## [0.232.0] — 2026-10-24

### Added

- `useTransaction`: runs a flow on the app's signer (prepare, submit, verify, sync) and reports its phase, hash, receipt and error.
- `TransactionDialog`: the working, success and error dialog for a `useTransaction`, with chain-neutral step labels.
- `MedialaneApp.releaseSigner`: called once after each flow.

### Changed

- Requires `@medialane/sdk` 0.202.0 or newer, and the peer range stops below 0.203.0.

## [0.231.0] — 2026-10-24

### Changed

- A publication shows its author beside the Read more button after the text, instead of under the title.

## [0.230.0] — 2026-10-24

### Changed

- The level badge no longer appears beside a creator on their account page or beside an owner on an asset page; it stays on the rewards pages.
- The token card shows its IP type over the image, and no longer shows the creator address or description under the title.

## [0.229.0] — 2026-10-24

### Changed

- Activity rows no longer show the level badge next to the address, and `ActivityRow` loses its `actorLevel` prop.

## [0.228.0] — 2026-10-24

### Changed

- The Discover page no longer has the Explore Creators strip, and `DiscoverCreatorsStrip` is removed.
- The Discover rewards column is one compact card: a slim "Earn XP" header over the top five, in slim rows. `LeaderboardPanel` and `LeaderboardTable` take `compact`.

## [0.227.0] — 2026-10-24

### Changed

- Asset and listing card titles are regular size (not small), semibold.

## [0.226.0] — 2026-10-24

### Changed

- Asset and listing cards show a long title on up to two lines instead of cutting it to one, in a lighter, smaller title style.

## [0.225.0] — 2026-10-24

### Changed

- `CollectionCreated` is now `CreationSuccess`, and serves minted assets as well as collections. The image leads, with the name, a caption, up to two buttons and a quiet "again" link.

## [0.224.0] — 2026-10-24

### Added

- `CollectionCreated`: the screen shown after a collection is created. The cover image leads, with the collection name, a "View collection" button next to the main action, and a quiet "Create another" link.

## [0.223.0] — 2026-10-24

### Changed

- The drop create form takes its name, symbol and description limits from the SDK's `FIELD_LIMITS` (names 255, descriptions 2000).
- Requires `@medialane/sdk` 0.201.0 or newer, and the peer range stops below 0.202.0.

## [0.222.0] — 2026-10-23

### Changed

- The remix browse card says "Derivatives: Allowed" (the list is already filtered to works that allow derivatives); the API never sent the term.
- Requires `@medialane/sdk` 0.200.0 or newer, and the peer range stops below 0.202.0.

## [0.221.0] — 2026-10-23

### Changed

- The components, hooks and tests call the SDK through its domains (`client.api.orders.list()`, `client.api.tokens.get()`, `client.api.intents.create("mint", params)` and so on).
- `runIntentCalls` takes a function that returns the created intent itself (it took `{ data: intent }`).
- `EmailCodeApi` is the SDK's `account` domain (`client.api.account`); it was the whole API client.
- Requires `@medialane/sdk` 0.199.0 or newer, and the peer range stops below 0.201.0.

## [0.220.0] — 2026-10-23

### Added

- `ExternalLinkField`: the External link field of the collection forms, prefilled with the account page (`accountPageUrl`) when empty.
- `PortfolioCollections`: the portfolio collections page, with the claim panel passed in.

### Changed

- Requires `@medialane/sdk` 0.198.0 or newer.

## [0.219.0] — 2026-10-23

### Changed

- `PortfolioShell` hides the tabs Listings, Offers received, Offers sent, Counter-offers, Licensing and Sponsorships until they have something to show. The tab you are on stays visible. `PortfolioTab.hideWhenEmpty` marks a tab as hideable.
- `PortfolioShell` takes `licensing` (`{ present, isLoading }`); without it the Licensing tab is always shown.
- `useMySponsorshipDealCounts` also returns `hasAny`, covering proposals, offers and licenses.
- `derivePortfolioCounts` also returns `offers`.

## [0.218.0] — 2026-10-23

### Added

- `NewCollectionMenu` and `CollectionTypeChoices`: the two collection types, single edition and multi edition, each linking to its creation page. `COLLECTION_TYPES` lists them.
- `EmptyOrError` takes `emptyActions`, shown under the empty-state buttons.

## [0.217.0] — 2026-10-23

### Changed

- `describeWalletFailure` for a passkey without PRF (`no-prf`) suggests updating the browser or opening Medialane on another device, as passkeys are saved on this device from `@medialane/sdk` 0.195.0.

## [0.216.0] — 2026-10-22

### Changed

- Fast mint, the document field and the drop image pickers take their file types from the SDK (`UPLOAD_LIMITS`, `acceptFor`, `uploadError`, `@medialane/sdk` 0.192.0). Image pickers offer only the accepted types; AVIF is accepted.
- `DocUploadConfig` no longer has `accept`; use `acceptFor("document")`.

## [0.215.0] — 2026-10-22

### Changed

- Fast mint and the document field check file size with the SDK's `uploadSizeError`, one size for every kind (`@medialane/sdk` 0.191.0). The dropzone hint no longer lists sizes.
- `DocUploadConfig` no longer has `maxMb`.

## [0.214.0] — 2026-10-21

### Added

- Asset page: audio with a Spotify or SoundCloud link opens with the cover art beside the title, the player right under it, a creator row with the share and report icons and a description card on the left, and the marketplace panel, owner and more from the collection on the right. The overview no longer repeats the player.
- `AssetAudio`, `audioEmbed`; `AssetRelatedList` takes `shape` (`video` or `square`).

## [0.213.1] — 2026-10-21

### Added

- `NAV_ITEMS.publications`: a Publications entry for the nav search.

## [0.213.0] — 2026-10-21

### Added

- Asset page: videos with a YouTube, Vimeo or TikTok link open as a watch page, with the player first, the title, a creator row with the share and report icons, and a description card on the left, and the marketplace panel, owner and more from the collection on the right. The overview no longer repeats the player.
- `AssetVideo`, `AssetRelatedList`, `videoEmbed`; `getEmbedSrc` is exported from `ip-type-display`.

## [0.212.3] — 2026-10-21

### Changed

- Asset page: the type icon shows its label beside it (`IpTypeBadge` takes `showLabel`).

## [0.212.2] — 2026-10-21

### Changed

- Asset page: publications and posts split two thirds article, one third sidebar, with wider page margins and column spacing. The cover keeps its original proportions, as on other assets.

## [0.212.1] — 2026-10-21

### Changed

- Asset page: publications and posts give the article the wider column and a narrow sidebar with more space between them. The sidebar holds the type icon, the marketplace panel (cards stacked) and the collection card. The website is a "Read more" button after the text, the publisher row above the title is gone, and the overview shows the rights at full width like other assets.
- `AssetMarketplacePanel` takes an optional `compact` prop that stacks the access cards.
- `AssetRightsCard` is removed and `AssetPublication` no longer takes publisher or date props.

## [0.212.0] — 2026-10-21

### Changed

- Asset page: publications and posts read as an article, with the publisher, date and website above the headline, the first paragraph as the lead, and the cover after it. The licence terms sit in the right column beside the marketplace panel, and no longer in the overview.
- `AssetPublication` and `AssetRightsCard` replace `AssetPublicationHeader` and `AssetPublicationText`.

## [0.211.2] — 2026-10-21

### Changed

- Asset page: publications and posts use the two-column layout, with the article on the left and the marketplace panel and collection card on the right.

## [0.211.1] — 2026-10-21

### Changed

- Asset page: publications and posts read in one centred column with the platform's text size, the cover as a short banner, and the website beside the byline instead of in the overview.

## [0.211.0] — 2026-10-21

### Added

- Asset page: publications and posts open in a reading layout, with the description as the article and the marketplace panel and collection card beside it.
- `AssetPublicationHeader` and `AssetPublicationText`.

## [0.209.1] — 2026-10-21

### Changed

- Asset page: incoming offers sit on the page without background panels (rows split by a thin divider); the explorer, share and report icons move below the collection card.

## [0.209.0] — 2026-10-21

### Changed

- Asset page: no stats row (Floor, Last sale) and no owner "Listed for" line. Cancel listing carries the listed price, its USD value and the expiry; the collection card shows the collection floor.
- `AssetMarketplacePanel` no longer takes `floorPriceRaw` / `lastSaleRaw`; `AssetCollectionBar` takes `floorPriceRaw`.

### Fixed

- Asset zoom (`AssetLightbox`) is centred and fits the screen; on wide screens it was held to the small dialog width and spilled off the right edge.

## [0.208.0] — 2026-10-21

### Added

- `LicenseRequestPage` — the license request form; it calls `MedialaneApp.ensureSignedIn` (optional; the app's own account sign-in), then sends through the SDK. Signed-out visitors see `SignInPrompt`.
- `MedialaneApp.ensureSignedIn` (optional).

## [0.207.0] — 2026-10-21

### Added

- `CreatorPage` — one page for `/account/[address]` and `/creator/[username]`: profile header, assets (USD values; owner list/transfer/cancel through the app's `useAssetActions`, visitor Buy/Offer through the app's `useMarketActions`), collections, edition and unique listings, analytics, activity, and a More options menu (explorer, share, report).
- `MoreMenu` (shared by the collection and creator pages), `useCreatorByUsername`, and a `CREATOR` report target.

### Changed

- `CreatorHeader` no longer shows the raw wallet address line or its own share button (share is in the More options menu).
- `TokenCard` shows Buy or Offer to visitors only when the page passes `onBuy` / `onOffer`, and View otherwise.

## [0.206.0] — 2026-10-21

### Added

- `LaunchpadPage` (the app passes its quick-mint form; optional `hideGroups` / `excludeKeys`), `RemixBrowsePage`, `ServiceCollectionsPage` (tickets, club), `EditionsPage`, `DropsPage`, `PopMyEventsPage`.
- `SignInPrompt` — a sign-in card with the app's `connectLabel` / `onRequireWallet`.
- `BackButton` — goes back, or to `/launchpad`.

## [0.205.1] — 2026-10-21

### Changed

- Collection header: no "Single NFT" chip on ERC-721 collections; "Multi-edition" stays for ERC-1155.

## [0.205.0] — 2026-10-21

### Changed

- Collection header: no owner buttons for editions and settings, no contract address line.
- Collection tab row: Filters sits at the end of the row (icon only on phones; active filter chips stay above the grid), with a "More options" menu for View on explorer, Share and Report. Tabs start at the left and scroll on phones.
- `CollectionHeader` no longer takes `onReportClick`.

### Added

- `CollectionMoreMenu`, `CollectionActiveFilters`, and `shareOrCopy` (used by `ShareButton` and the menu).

## [0.204.0] — 2026-10-21

### Added

- `RewardsDashboard`, `REWARD_ACTION_LABELS` and `LeaderboardPanel` — rewards sign in through `MedialaneApp`; leaderboard rows show names and avatars and link to profiles.
- `DiscoverPage`, `DiscoverCommunitySection`, `IpTypeNav`, `HomePage` and `CreatorsPage` — the app passes its market actions (Buy) and hero wording.
- `CollectionNameClaim`.
- `orderUsd` — a listing's USD value.

### Changed

- `ActivityRow` links to the configured explorer (`NEXT_PUBLIC_EXPLORER_URL`) by default.
- Tests skip animations; every `next/navigation` test mock provides `useRouter`, `useSearchParams` and `usePathname`.

## [0.203.0] — 2026-10-20

### Added

- `PortfolioShell` and `PORTFOLIO_TABS` — portfolio header, tabs with counts, and a sign-in state that uses the app's `connectLabel` / `onRequireWallet`.
- `PortfolioOrders` — listings, offers sent, offers received and counter-offers; the app passes its own actions (`cancel`, `accept`, `counter`, `dialogs`).
- `PortfolioAssets` — owned assets with USD values; the app passes its own list, transfer and cancel actions.
- `getSeenOffers` / `markOffersAsSeen`.
- `MedialaneApp.walletLoading` (optional) — shows a loading state instead of the sign-in prompt while a wallet reconnects.
- The router module also exports `usePathname`.

### Changed

- Offers received, and their count, come from offers on the owner's tokens (`useReceivedOffers`).
- `derivePortfolioCounts` takes named inputs, including `receivedOffers`.
- Offer senders link to their profile (`profileHref`).

## [0.202.0] — 2026-10-20

### Added

- `NavCommandMenu` `search` prop: typing two or more characters also lists matching creators, collections and assets, plus a row that opens the full search page.
- `useSearch(query, { limit, keepPrevious })` — search reads through SWR.
- `SearchPage` — the full search page; `ResultThumbnail` shared with the menu.
- `createImageResolver`, `useImageUrl` and `MedialaneApp.resolveImage` — components resolve images the way the app configures them (gateway, image proxy).
- `NAV_ITEMS` and `navGroups` — the command menu entries both apps list.
- `matchCommands` — the menu's command ranking, exported.

### Changed

- Profile links use `profileHref` from `@medialane/sdk` (`/creator/<username>`, else `/account/<address>`).
- `ActivityRow`, `ActivityCard` and `ActivityTimelineRow` link assets on the activity's own chain; `getAssetHref` / `getActorHref` props removed (also from `DiscoverFeedSection`).
- `formatActivity` and the notification formatters take an optional image resolver.
- Tests register the DOM once (`bunfig.toml` preload).
- Requires `@medialane/sdk` 0.187.0 (`profileHref`).
## [0.201.10] — 2026-10-20

### Fixed

- `AssetMediaColumn`, `AssetLightbox` and `AnimatedTokenMedia` load images without `crossOrigin`, so images from hosts that send no CORS headers display.

### Changed

- The asset page placeholder is a plain panel, without an icon.

## [0.201.9] — 2026-10-20

### Changed

- `AssetMarketplacePanel` actions sit in a two-column grid; with an odd number the first (Buy, or List for owners) takes the full row.

## [0.201.8] — 2026-10-20

### Changed

- `MediaHeader` image keeps its own shape at full width on phones, like the asset page; square from `sm` up.

## [0.201.7] — 2026-10-20

### Changed

- `MediaHeader` image is full width on phones, small from `sm` up.
- `CollectionHeader` and `CreatorHeader` show the external link, share and report icons after the details instead of in the top row.

## [0.201.6] — 2026-10-20

### Changed

- Ticket and membership panels show dates as a plain range (`From …`, `Until …`); ticket status reads `Upcoming`, `Happening now` or `Ended`, with no status when there are no dates; membership holder line reads `Starts soon` or `Ended`.

## [0.201.5] — 2026-10-20

### Removed

- Quantity and royalty from the ticket and membership panels on `AssetPage`.

## [0.201.4] — 2026-10-20

### Changed

- `AssetOwnersPanel` shows the editions count only when it differs from the owner count.

### Removed

- `AssetMarketplacePanel` no-derivatives note.

## [0.201.3] — 2026-10-20

### Removed

- The owners dialog behind `+N more owners`, and `useTokenOwners`. `AssetOwnersPanel` no longer takes `contract` and `tokenId`.

## [0.201.2] — 2026-10-20

### Changed

- `MediaHeader` (`CollectionHeader`, `CreatorHeader`) is centered on large screens (`max-w-5xl`).

## [0.201.1] — 2026-10-20

### Changed

- `MediaHeader` (`CollectionHeader`, `CreatorHeader`): a small square image beside the details instead of a half-width column.
- `AssetMarketplacePanel`: Buy is a standard-size button in the action row, showing the price and USD value; no cart icon.

## [0.201.0] — 2026-10-20

### Added

- `CollectionHeader`: the collection image in one column and its details (type, symbol, name, description, items, holders, floor, volume, creator, contract) in the other. Children render below the details.
- `CreatorHeader`: the creator image in one column and name, username, address, bio, stats and social links in the other. Children render below.
- `MediaHeader`, `HeaderStats`, `HeaderStat`: the shared two-column layout with the page's blurred background, used by both headers.
- `AssetPage`: the asset page for every asset kind (standard, edition, ticket, membership, POP). Loads its data through the ui hooks and `MedialaneApp`; the app passes `slots`: `useMarketActions` (buy, list, offer, transfer, cancel, accept bid and their dialogs), `Comments`, `Report`, `PopBurn`. Also `AssetPageSkeleton`, `detectAssetKind`, `AssetCommentsDialog`, `FloatingCommentsButton`, `PageBackdrop`.
- `useComments`, `useFullTokenData`, `useAssetMarketState`, `assetAttributes`.
- `CollectionPage`: the collection page (header, owner tools, service action, gated content, assets with filters, market listings and offers, provenance, exclusive tab). The app passes `slots`: `useMarketActions` (buy, offer and their dialogs), `useGatedContent`, `ServiceAction`, `TransferOwnership`. Also `canTransferCollectionOwnership`, `CollectionFiltersDialog`, `GatedContentHero`, `GatedContentPanel`, `MakeOfferPicker`, `ListingCardMenu`.
- `MedialaneApp.ReportDialog` (`ReportDialogSlot`, `ReportTarget`): the app's report dialog, used by `AssetPage`, `CollectionPage` and `ListingCardMenu`.
- `useTokenOwners`; `AssetOwnersPanel` opens every owner from `+N more owners`, a page at a time.

### Changed

- `ListingCard` links to the asset with its chain.
- `AssetOwnersPanel` takes `contract` and `tokenId`.
- Peer `@medialane/sdk` `>=0.185.0` (`getTokenOwners`).
- `AssetMarketplacePanel`: a listed asset's price sits in the Buy button (`GradientButton`, with the USD value); the other actions sit in one wrapping row of standard-size buttons; owners see `Listed for …` and signed-out visitors see `Price …` above the sign-in cards. Floor and last sale show whenever known. Reads the wallet from `MedialaneApp`.
- `AssetHeaderBlock` takes `utilities`, shown at the right of the IP type row, so the title and description use the full width, and `badges`, shown beside the IP type.
- Hooks and components read `getClient` from `MedialaneApp` (`MedialaneAppProvider`); they no longer take it as an argument or prop. `MediaWalletAppProps` no longer has `getClient`.
- `ActionButton` and `AssetMarketplacePanel` render `HelpIcon` themselves.

### Removed

- `CollectionHeroBanner`, `CollectionHeroBannerProps`, `CollectionHeroStat`.
- `ActivitiesFeedProps`.
- `AssetMarketplacePanel` `isSignedIn`, `walletAddress`, `renderHelp`; `ActionButton` `renderHelp`.

## [0.200.1] — 2026-10-20

### Added

- `ExpandableText`: three lines, then `Show more` / `Show less` when the text overflows.

### Changed

- `AssetHeaderBlock` description uses `ExpandableText`.

- `AssetOwnersPanel` takes `editions`; the header reads `100 editions · 2 owners`. Shows five owners, then `+N more owners`.

### Removed

- `AssetOwnersPanel` `ownerLabel`, `showAmount`, `maxVisible`.
- `AssetMediaColumn` `stats`, `buildEditionStats`.
- `AssetHeaderBlock` `showMultiEditionBadge`.

## [0.199.0] — 2026-10-20

### Added

- `MedialaneApp.connectDescription` and `MedialaneApp.companion` (`CompanionApp`: title, description, icon, origin), `AssetRef`.

### Changed

- `AssetMarketplacePanel` takes `asset` (chain, contractAddress, tokenId) and renders the signed-out state from `MedialaneApp`: a sign-in card (`connectLabel`, `connectDescription`, `onRequireWallet`) and a link to the asset in the companion app. Signed in, the companion app link stays below the actions.

### Removed

- `AssetMarketplacePanel` `renderAuthAction`.

## [0.197.0] — 2026-10-19

### Changed

- `TokenCard`: profile link from `tokenProfileLink` (`View owner` / `View creator`).

## [0.196.0] — 2026-10-19

### Added

- `MedialaneAppProvider`, `useMedialaneApp`, `MedialaneApp`, `runIntentCalls`.
- `useToken`, `useTokenBalance`, `useTokenHistory`, `useTokensByOwner`, `checkIsOwner`, `queryKeys.tokenBalance`.
- `AssetOwnersPanel`, `AssetUnavailable`, `AssetProvenanceTab`, `ASSET_ACCENTS`.

### Changed

- `DropPage`, `DropCreate`, `MyDrops` read `MedialaneApp` from `MedialaneAppProvider`.
- Peer `@medialane/sdk` `>=0.184.0`.

### Removed

- `DropAppProps`.

## [0.195.0] — 2026-10-19

### Changed

- `CollectionHeroBanner` height `67svh`.

## [0.194.0] — 2026-10-19

### Added

- `setUploadDiagnosticsReporter` and `UploadDiagnostics`. When the upload to the signed URL fails before a response, `uploadFileToIpfs` checks whether the file can still be read and whether the upload host is reachable, retries once with a fresh signed URL and an in-memory copy of the file, and passes the results to the registered reporter. If the retry fails, the thrown error carries the same results as `diagnostics`.

## [0.193.0] — 2026-10-19

### Changed

- `CollectionCard`, `CollectionCardSkeleton`, `MedialaneCollectionCard` and `DiscoverCreatorsStrip` media is square.
- `DropGridSkeleton` matches `DropCard`.

## [0.192.0] — 2026-10-19

### Changed

- `MarketplaceDialogHero` shows the asset as a centered square; `badge` is positioned within the hero.

## [0.191.0] — 2026-10-19

### Changed

- `AssetCard` media is square.

## [0.190.0] — 2026-10-19

### Changed

- `describeError`, `NETWORK_BUSY`.
- `uploadFileToIpfs` throws `UserFacingError`.

### Added

- `CONNECTION_FAILED` and `FILE_UPLOAD_FAILED`.

## [0.189.0] — 2026-10-16

### Changed

- Requires `@medialane/sdk` 0.182.0.
- `MediaWalletAppProps`, `FastMintProps` and `DropAppProps` no longer take `provider`; chain reads go through `getClient().provider`.
- `createAppWallet` takes `getClient` instead of `provider`.
- `useErc20Balance`, `useTokenBalance` and `usePopClaimStatus` take `getClient` as their first argument.
- `readDropState(client, contract, wallet)` and `useDropChain(getClient, contract, wallet)` no longer take a provider.

### Added

- `hasSufficientBalance(rawBalance, requiredHuman, decimals)` in `utils/media-wallet/use-erc20-balance`.

### Removed

- `DropProvider` and the drop module's own `erc20Balance`; use `erc20Balance` from `@medialane/sdk/starknet`.

## [0.188.0] — 2026-10-12

### Changed

- `useDropChain(getClient, provider, contract, wallet)`: the drop's terms and supply come from the backend (`getDropState`); only the wallet's own claims and balance are read from chain. Requires `@medialane/sdk` 0.174.0.

## [0.187.0] — 2026-10-12

### Changed

- `createAppWallet` defaults (`APP_WALLET_DEFAULTS`) use the app gateway paths: `/api/proxy/v1/paymaster/invoke` and `/api/proxy/v1/paymaster/deploy`. Requires `@medialane/sdk` 0.173.0.

## [0.186.0] — 2026-10-12

### Added

- Media Wallet screens (`components/media-wallet`): `MediaWalletOverlay(props: MediaWalletAppProps)` and `useMediaWallet()` (open/close). The app passes its client, provider, wallet, image resolver, explorer URL, email banner and external wallet link, plus hooks the screens call while shown: `useWalletSession`, `useWriteAction`, `useEmailStatus`, `useAccountEmail` and optional `useHeaderIdentity`.
- Media Wallet helpers under `utils/media-wallet`: formatting, wallet activity, activity feed merge, wallet tokens, NFT items, confetti, `runIntentCalls`, `useErc20Balance(provider, …)`, `useTokenBalance(provider, …)`, `useTokensByOwner(getClient, …)`.
- Peer dependencies: `canvas-confetti`, `qrcode-generator`.

## [0.185.0] — 2026-10-12

### Added

- `useDropFee(getClient)`: the platform fee for a mint, read from the backend.
- `DropFeatures`: the drop features strip.

### Changed

- `DropCreate` and `DropPage` read the fee with `useDropFee`; the `feeConfig` prop is removed. `collectorPriceLine` and `actionBoxView` take the fee in basis points.
- `DropPage` loads collection items only for collection drops; `LaunchDialog` builds the allowlist once per list change.
- `DropStatusBadge` and `DropSupplyProgress` moved to `components/drop/drop-status` (same exports).
- Requires `@medialane/sdk` 0.171.0.

## [0.184.0] — 2026-10-11

### Added

- Drop screens: `DropCreate` with `DraftSummary` (edition or collection, sale, list, launch dialog with parallel uploads and retry), `DropPage` (mint box with quantity, mint dialog, About / Items / Activity / License / Manage tabs), `DropListing`, `MyDrops`, `DropCard`, `DropGrid`, `DropTokenLink`, `ExclusiveFields`, `DropActionBox`, `DropActivityList`.
- Hooks `useDrops`, `useMyDrops`, `useDrop`, `useDropMints`, `useDropFile`, `useDropChain`; `claimProofFor`; types `DropAppProps`, `DropSigner`, `DropProvider`, `DropPhase`.

### Changed

- `DropStatusBadge` takes `phase` (`upcoming | live | sold-out | ended`).
- Requires `@medialane/sdk` 0.170.0.

### Removed

- `DropCreateForm`, `dropCreateSchema`, `DropPreviewCard`, `ExclusiveContentSection`, `DropPriceDisplay`, `getDropStatus`, `getDefaultDropSchedule`, `useDropCollections`, `useDropMintStatus`, `useDropInfo`, `useOnChainDropState`.

## [0.183.0] — 2026-10-11

### Changed

- `FastMintSigner.execute(calls, opts?)` accepts intent ids.
- Requires `@medialane/sdk` 0.168.0 for development.

## [0.181.0] — 2026-10-10

### Changed

- `createAppWallet`: `passkeyUser` id is random per registration; `knownCredentials` is empty.

### Removed

- `stableUserId`, `decodeCredentialId`.

## [0.180.0] — 2026-10-09

### Changed

- `describeWalletFailure`: copy for `unsupported-passkey` and `no-passkeys` (PasskeyUnsupportedError).

## [0.179.0] — 2026-10-09

### Changed

- `describeError`: PasskeyUnsupportedError -> describeWalletFailure message.

## [0.178.0] — 2026-10-09

### Added

- `passkeyUnsupportedReason(err)`, `PasskeyUnsupportedReason`.

### Changed

- `describeWalletFailure` maps by error name; `WalletFailureKind` `unsupported-browser` renamed to `unsupported-passkey`.
- Peer `@medialane/sdk` >=0.161.0.

## [0.177.0] — 2026-10-09

### Changed

- `usePopClaimStatus(provider, collection, wallet)` reads `has_claimed` from the collection on chain and returns
  `{ hasClaimed }`. It takes a Starknet provider instead of the API client.
- Requires `@medialane/sdk` 0.159.0 or later.

### Added

- `popClaimedKey`.

## [0.176.0] — 2026-10-04

### Added

- Account components shared by the apps: `DevicesSection`, `DeviceApprovalDialog`, `GuardianRecoverySection`,
  `AddGuardianDialog`, `AccountSection`, `EmailCodeEntry` and `InputOTP`. Each takes the app's media wallet and its
  sealed-owner loader as props, so an app keeps its own passkey identity.
- `useEmailCode`, taking the app's API client, for the six-digit email code step.
- `input-otp` is a peer dependency.

## [0.175.0] — 2026-10-04

### Added

- `createAppWallet`: one factory for an app's wallet client (owner store, passkey owner, self-fund consent and media wallet),
  configured with the app's relying party, PRF salt, HKDF info, store key and proxy paths.
- `describeWalletFailure`, `isPasskeyCancelled` and `detectPasskeySupport`: the passkey and wallet-setup failure messages
  shared by every app.
- `emailCodeReducer` and its helpers for the six-digit email code step.

## [0.174.0] — 2026-10-03

### Changed

- The memecoin claim card is in the Claims group, with the other claims, and the Coins and Claims taglines say so.

## [0.173.0] — 2026-10-03

### Fixed

- The launchpad claim cards show the real addresses: `medialane.io/creator/your-name` for a username and
  `medialane.io/collection/your-collection` for a collection name.

## [0.172.0] — 2026-10-01

### Changed

- `SelfFundConsentDialog`: "Network fee needed" with the fee, the wallet's balance, "Try again later" and "Pay <fee>";
  paying is disabled when the balance does not cover the fee. Needs `@medialane/sdk` 0.144.0.

### Fixed

- `ActionDialog` stays clickable while another modal dialog is open, so its buttons work over a transaction dialog.

## [0.171.0] — 2026-10-01

### Changed

- `ExportKeySection` exports any owner key on the device as a recovery key that carries the wallet address
  (`encodeRecoveryKey`). The `isRecoveryKey` prop is removed. Needs `@medialane/sdk` 0.142.0.

## [0.170.0] — 2026-10-01

### Added

Hooks io and the dapp each kept a copy of, all taking `getClient`:

- Drops: `useDropCollections`, `useMyDrops`, `useDropMintStatus`, `useDropInfo`, `useOnChainDropState`.
- POP: `usePopCollections`, `useMyPopEvents`, `usePopClaimStatus`.
- Sponsorship: offers, offer, bids, proposals, proposal, licenses, pending proposals, deal counts.
- Tickets and clubs: `useMyClubCollections`, `useMyTicketCollections`, `useMembershipList`, `useTicketList`,
  `useMembershipOnchain`, `useTicketOnchain`, `useIsMemberOf`, `predictNextMembershipId(api, contract)`,
  `predictNextTicketId(api, contract)`. Tier lists read the count once instead of probing ids.
- `usePlatformStats`, `useTokensByIpType`, `usePriceMap`, `useCoinPrice`.
- `collectSitemapData(api)`: pages through the backend's per-page caps.

### Changed

- Collection hooks use the SDK's `listCollections`. Requires `@medialane/sdk` 0.138.0.

## [0.169.0] — 2026-10-01

### Changed

The package reaches the backend only through the SDK client.

- `uploadFileToIpfs`, `uploadJsonToIpfs`, `uploadDirectoryToIpfs` and `pinAssetMetadata` take the SDK
  `ApiClient` as their first argument (e.g. `getMedialaneClient().api`).
- `useReceivedOffers` and `useTokenRemixes` take `getClient` instead of an `apiConfig`.
- `RemixesTab` takes `getClient` instead of `apiConfig`.
- `useNotifications(getClient, address)` no longer takes an `apiConfig`.
- Requires `@medialane/sdk` 0.135.0.

### Removed

- `apiFetch`, `ApiError`, `ApiFetchConfig` and `ApiFetchOptions`. Use the SDK client's methods; its errors
  are `MedialaneApiError`.

## [0.168.0] — 2026-09-30

### Removed

- `EmailVerificationGate`, and the `listingRequiresEmailVerification` and `settingsHref` props of
  `AssetMarketplacePanel`. An io account that never verifies its email becomes inactive and is
  refused by the backend, so the panel no longer gates listing on the email itself.

## [0.159.0] — 2026-09-11

### Removed

- `NEXT_PUBLIC_IPFS_GATEWAY`. Pointing images at a dedicated Pinata gateway
  broke every image in both apps: that gateway refuses unauthenticated reads
  even from hosts on its own allowlist, and a browser cannot hold the token it
  wants. The public gateway is the only one a browser can read, so it is the
  only one, and no setting can redirect images away from it.

## [0.158.0] — 2026-09-11

### Removed

- The gateway token option added in 0.157.0. It read a token from a
  `NEXT_PUBLIC_` variable, which places a credential in the browser bundle
  where anyone can read and spend it. A gateway is reached by restricting it to
  the hosts allowed to call it, never by shipping a key to every visitor.
  A test now asserts no gateway URL can carry a token.

## [0.157.0] — 2026-09-11

### Changed

- The IPFS gateway is configuration rather than a constant. Set
  `NEXT_PUBLIC_IPFS_GATEWAY` to a dedicated gateway host and every image
  resolves through it; leave it unset and the public gateway is used as before.
  A dedicated gateway serves a freshly pinned file immediately, which the
  public one does not, and honours the resize parameters, which the public one
  ignores.

## [0.156.0] — 2026-09-11

### Added

- `syncTransaction(txHash)` asks the backend to apply a transaction the moment
  it confirms, rather than waiting for the indexer's next sweep. It answers
  `null` on any failure and gives up after its timeout, so a flow never blocks
  on it.

## [0.155.0] — 2026-09-11

### Fixed

- Uploads reach the backend through each app's `/api/proxy/v1/metadata/*`
  rather than the per-app pinata routes, which no longer exist. FastMint
  uploaded through those routes and had stopped working wherever they were
  removed.
- No upload asks for a wallet signature. The token argument is gone from
  `uploadFileToIpfs` and `uploadJsonToIpfs`, and the proxy holds the API key.

### Added

- `uploadDirectoryToIpfs` and `pinAssetMetadata`, so an app assembles asset
  metadata with the SDK's builder and pins it without keeping its own copy of
  the upload dance.
