"use client";

import { useState } from "react";
import { BookMarked, Check, Download, Layers, Loader2, QrCode, Users } from "lucide-react";
import { passportHref, type ApiPassport } from "@medialane/sdk";
import { PASSPORT_MAX_COLLECTIONS } from "@medialane/sdk/starknet";
import { AccountName } from "../asset-origin-line.js";
import { BackButton } from "../back-button.js";
import { Button } from "../button.js";
import { Section } from "../create-form-primitives.js";
import Link from "../link.js";
import { useMedialaneApp } from "../medialane-app.js";
import { PageContainer } from "../page-container.js";
import { PageHeader } from "../page-header.js";
import { PageState, PageStateSkeleton } from "../page-state.js";
import { TransactionDialog } from "../transaction-dialog.js";
import { TransactionSuccess } from "../transaction-success.js";
import { WalletRequired } from "../wallet-required.js";
import { CollectionPicker } from "./collection-picker.js";
import { collectionName, goalText, type ListedCollection } from "./passport-collections.js";
import { describeError } from "../../utils/describe-error.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { isSameAddress } from "../../utils/same-address.js";
import { successMessages } from "../../utils/success-messages.js";
import { completePassportHolders, useNamedCollections, usePassport, usePassportHolders, usePassportProgress } from "../../utils/use-passports.js";
import { useMyPopEvents } from "../../utils/use-pop.js";
import { useTransaction } from "../../utils/use-transaction.js";
import { useT } from "../../i18n/provider.js";

function saveList(addresses: string[]) {
  const href = URL.createObjectURL(new Blob([addresses.join("\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href, download: "complete-passports.csv" }).click();
  URL.revokeObjectURL(href);
}

function PersonProgress({ passport, address }: { passport: ApiPassport; address: string }) {
  const t = useT();
  const held = usePassportProgress(passport.contractAddress, address);
  if (held === null) return null;
  const complete = held >= passport.goal;
  return (
    <span className="flex items-center gap-1.5 text-muted-foreground">
      {complete && <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />}
      {complete ? t("Complete") : t("{held} of {goal} collected", { held, goal: passport.goal })}
    </span>
  );
}

function People({ passport }: { passport: ApiPassport }) {
  const t = useT();
  const app = useMedialaneApp();
  const [page, setPage] = useState(1);
  const { holders, total, pages, isLoading } = usePassportHolders(passport.contractAddress, page);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const exportComplete = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const complete = await completePassportHolders(app.getClient(), passport.contractAddress);
      if (complete.length === 0) setExportError(t("No one has completed it yet."));
      else saveList(complete);
    } catch (err) {
      setExportError(describeError(err).message);
    } finally {
      setExporting(false);
    }
  };

  return (
      <Section title={t("People")} icon={<Users className="h-4 w-4" />} action={total === null ? undefined : t.plural("{count} person", "{count} people", total)}>
        {isLoading ? (
          <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
        ) : holders.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No one has this passport yet. Share its page.")}</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {holders.map((holder) => (
              <li key={`${holder.address}-${holder.tokenId}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <AccountName address={holder.address} link />
                <PersonProgress passport={passport} address={holder.address} />
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between">
            <Button variant="soft" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>{t("Previous")}</Button>
            <span className="text-xs text-muted-foreground tabular-nums">{t("{page} of {pages}", { page, pages })}</span>
            <Button variant="soft" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t("Next")}</Button>
          </div>
        )}
        <div className="space-y-2 border-t border-border/60 pt-4">
          <p className="text-xs text-muted-foreground">{t("Save the addresses that completed it, for a drop or a gift. Each one is checked again first.")}</p>
          <Button variant="soft" size="sm" disabled={exporting || !total} onClick={() => void exportComplete()}>
            {exporting ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Download className="mr-1.5 h-3.5 w-3.5" />}
            {exporting ? t("Checking…") : t("Save the list")}
          </Button>
          {exportError && <p role="alert" className="text-sm text-muted-foreground">{exportError}</p>}
        </div>
      </Section>
  );
}

function Collections({ passport, onAdd, busy }: { passport: ApiPassport; onAdd: (collection: string) => void; busy: boolean }) {
  const t = useT();
  const { walletAddress } = useMedialaneApp();
  const { events } = useMyPopEvents(walletAddress);
  const collections = useNamedCollections(passport.collections);
  const [adding, setAdding] = useState<ListedCollection | null>(null);
  const mine = (address: string) => events.some((event) => isSameAddress(event.contractAddress, address));

  return (
    <Section title={t("Collections")} icon={<Layers className="h-4 w-4" />}>
      <p className="text-sm text-muted-foreground">{goalText(t, passport.goal, collections.length)}</p>
      <ul className="divide-y divide-border/60">
        {collections.map((collection) => (
          <li key={collection.contractAddress} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 truncate text-sm font-semibold">{collectionName(collection)}</span>
            {mine(collection.contractAddress) && (
              <Button asChild variant="soft" size="sm"><Link href={`/launchpad/pop/${collection.contractAddress}/manage`}><QrCode className="mr-1.5 h-3.5 w-3.5" />{t("Give certificates")}</Link></Button>
            )}
          </li>
        ))}
      </ul>
      {collections.length < PASSPORT_MAX_COLLECTIONS && (
        <div className="space-y-2 border-t border-border/60 pt-4">
          <p className="text-sm font-semibold">{t("Add a collection")}</p>
          {adding ? (
            <div className="space-y-3 rounded-xl bg-muted/50 p-3">
              <p className="text-sm">{t("{name} can't be removed from the passport later.", { name: collectionName(adding) })}</p>
              <div className="flex gap-2">
                <Button variant="soft" size="sm" onClick={() => setAdding(null)}>{t("Cancel")}</Button>
                <Button size="sm" disabled={busy} onClick={() => { setAdding(null); onAdd(adding.contractAddress); }}>{t("Add collection")}</Button>
              </div>
            </div>
          ) : (
            <CollectionPicker owner={walletAddress} chosen={passport.collections.map((collection) => collection.contractAddress)} onChoose={setAdding} />
          )}
        </div>
      )}
    </Section>
  );
}

/** The creator's page for one passport. */
export function PassportManagePage({ contract }: { contract: string }) {
  const t = useT();
  const app = useMedialaneApp();
  const { passport, isLoading, mutate } = usePassport(contract);
  const tx = useTransaction();

  const addCollection = async (collection: string) => {
    const added = await tx.run(async (signer) => {
      await runIntentCalls(signer, () => app.getClient().createIntent("passport-manage", { owner: signer.address, passport: contract, action: "add_collection", collection }));
    });
    if (added) void mutate();
  };

  const back = <Button asChild variant="soft" size="sm"><Link href="/launchpad/passport">{t("← Back")}</Link></Button>;

  return (
    <WalletRequired icon={BookMarked} title={t("Manage passport")} description={t("Sign in to manage your passport.")}>
      {isLoading ? (
        <PageStateSkeleton />
      ) : !passport ? (
        <PageState icon={BookMarked} description={t("Passport not found")}>{back}</PageState>
      ) : !isSameAddress(passport.creator, app.walletAddress) ? (
        <PageState icon={BookMarked} description={t("Only its creator can manage this passport.")}>{back}</PageState>
      ) : (
        <PageContainer variant="form" className="space-y-10">
          <TransactionDialog tx={tx} title={t("Add collection")} workingLabel={t("Adding the collection…")}>
            <TransactionSuccess name={passport.name || t("Passport")} {...successMessages.collectionAdded(t)} txHash={tx.txHash} actions={[{ label: t("Close"), onClick: tx.reset }]} />
          </TransactionDialog>
          <PageHeader
            back={<BackButton href="/launchpad/passport" label={t("My passports")} />}
            icon={<BookMarked />}
            title={passport.name || t("Passport")}
            subtitle={t("Manage passport")}
            action={<Button asChild variant="soft" size="sm"><Link href={passportHref(contract)}>{t("See the passport")}</Link></Button>}
          />
          <People passport={passport} />
          <Collections passport={passport} onAdd={(collection) => void addCollection(collection)} busy={tx.phase !== "idle"} />
        </PageContainer>
      )}
    </WalletRequired>
  );
}
