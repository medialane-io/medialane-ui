"use client";

import { useState } from "react";
import { BookMarked, Check, Download, Loader2, Plus, QrCode, Stamp, Users } from "lucide-react";
import { passportHref, type ApiPassport } from "@medialane/sdk";
import { PASSPORT_MAX_STAMPS } from "@medialane/sdk/starknet";
import { AccountName } from "../asset-origin-line.js";
import { BackButton } from "../back-button.js";
import { Button } from "../button.js";
import { Section } from "../create-form-primitives.js";
import Link from "../link.js";
import { useMedialaneApp } from "../medialane-app.js";
import { PageContainer } from "../page-container.js";
import { PageHeader } from "../page-header.js";
import { PageState, PageStateSkeleton } from "../page-state.js";
import { StatTile } from "../stat-tile.js";
import { TransactionDialog } from "../transaction-dialog.js";
import { TransactionSuccess } from "../transaction-success.js";
import { WalletRequired } from "../wallet-required.js";
import { stampName } from "./passport-stamps.js";
import { describeError } from "../../utils/describe-error.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { isSameAddress } from "../../utils/same-address.js";
import { successMessages } from "../../utils/success-messages.js";
import { completePassportHolders, usePassport, usePassportHolders } from "../../utils/use-passports.js";
import { useMyPopEvents } from "../../utils/use-pop.js";
import { useTransaction } from "../../utils/use-transaction.js";
import { useT } from "../../i18n/provider.js";
import { useFormat } from "../../i18n/use-format.js";

function saveList(addresses: string[]) {
  const href = URL.createObjectURL(new Blob([addresses.join("\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href, download: "complete-passports.csv" }).click();
  URL.revokeObjectURL(href);
}

function People({ passport }: { passport: ApiPassport }) {
  const t = useT();
  const format = useFormat();
  const app = useMedialaneApp();
  const [page, setPage] = useState(1);
  const { holders, meta, isLoading } = usePassportHolders(passport.contractAddress, page);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const pages = meta ? Math.ceil(meta.total / meta.limit) : 1;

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
    <>
      <div className="grid grid-cols-2 gap-3">
        <StatTile big label={t("People")} value={meta ? format.number(meta.total) : "…"} />
        <StatTile big label={t("Completed")} value={meta ? format.number(meta.complete) : "…"} />
      </div>
      <Section title={t("People")} icon={<Users className="h-4 w-4" />}>
        {isLoading ? (
          <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
        ) : holders.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No one has this passport yet. Share its page.")}</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {holders.map((holder) => (
              <li key={`${holder.address}-${holder.tokenId}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <AccountName address={holder.address} link />
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  {holder.complete && <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />}
                  {holder.complete ? t("Complete") : t("{held} of {required} stamps", { held: holder.held, required: passport.required })}
                </span>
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
          <Button variant="soft" size="sm" disabled={exporting || !meta?.total} onClick={() => void exportComplete()}>
            {exporting ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Download className="mr-1.5 h-3.5 w-3.5" />}
            {exporting ? t("Checking…") : t("Save the list")}
          </Button>
          {exportError && <p role="alert" className="text-sm text-muted-foreground">{exportError}</p>}
        </div>
      </Section>
    </>
  );
}

function Stamps({ passport, onAdd, busy }: { passport: ApiPassport; onAdd: (stamp: string) => void; busy: boolean }) {
  const t = useT();
  const { walletAddress } = useMedialaneApp();
  const { events } = useMyPopEvents(walletAddress);
  const [adding, setAdding] = useState<string | null>(null);
  const more = passport.stamps.length < PASSPORT_MAX_STAMPS
    ? events.filter((event) => !passport.stamps.some((stamp) => isSameAddress(stamp.contractAddress, event.contractAddress)))
    : [];
  const mine = (address: string) => events.some((event) => isSameAddress(event.contractAddress, address));

  return (
    <Section title={t("Stamps")} icon={<Stamp className="h-4 w-4" />} action={t("{required} complete it", { required: passport.required })}>
      <ul className="divide-y divide-border/60">
        {passport.stamps.map((stamp) => (
          <li key={stamp.contractAddress} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 truncate text-sm font-semibold">{stampName(stamp)}</span>
            {mine(stamp.contractAddress) && (
              <Button asChild variant="soft" size="sm"><Link href={`/launchpad/pop/${stamp.contractAddress}/manage`}><QrCode className="mr-1.5 h-3.5 w-3.5" />{t("Give stamps")}</Link></Button>
            )}
          </li>
        ))}
      </ul>
      {more.length > 0 && (
        <div className="space-y-2 border-t border-border/60 pt-4">
          <p className="text-sm font-semibold">{t("Add an event")}</p>
          <ul className="space-y-1">
            {more.map((event) => (
              <li key={event.contractAddress} className="rounded-xl p-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-sm">{event.name ?? t("Unnamed event")}</span>
                  {adding !== event.contractAddress && (
                    <Button variant="ghost" size="sm" aria-label={t("Add {name}", { name: event.name ?? t("Unnamed event") })} onClick={() => setAdding(event.contractAddress)}><Plus className="h-4 w-4" /></Button>
                  )}
                </div>
                {adding === event.contractAddress && (
                  <div className="mt-2 space-y-2">
                    <p className="text-xs text-muted-foreground">{t("An added event can't be removed from the passport.")}</p>
                    <div className="flex gap-2">
                      <Button variant="soft" size="sm" onClick={() => setAdding(null)}>{t("Cancel")}</Button>
                      <Button size="sm" disabled={busy} onClick={() => { setAdding(null); onAdd(event.contractAddress); }}>{t("Add stamp")}</Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

/** The organizer's page for one passport. */
export function PassportManagePage({ contract }: { contract: string }) {
  const t = useT();
  const app = useMedialaneApp();
  const { passport, isLoading, mutate } = usePassport(contract);
  const tx = useTransaction();

  const addStamp = async (stamp: string) => {
    const added = await tx.run(async (signer) => {
      await runIntentCalls(signer, () => app.getClient().createIntent("passport-manage", { owner: signer.address, collection: contract, action: "add_stamp", stamp }));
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
      ) : !isSameAddress(passport.organizer, app.walletAddress) ? (
        <PageState icon={BookMarked} description={t("Only its organizer can manage this passport.")}>{back}</PageState>
      ) : (
        <PageContainer variant="form" className="space-y-6">
          <TransactionDialog tx={tx} title={t("Add stamp")} workingLabel={t("Adding the stamp…")}>
            <TransactionSuccess name={passport.name || t("Passport")} {...successMessages.stampAdded(t)} txHash={tx.txHash} actions={[{ label: t("Close"), onClick: tx.reset }]} />
          </TransactionDialog>
          <PageHeader
            back={<BackButton href="/launchpad/passport" label={t("My passports")} />}
            icon={<BookMarked />}
            title={passport.name || t("Passport")}
            subtitle={t("Manage passport")}
            action={<Button asChild variant="soft" size="sm"><Link href={passportHref(contract)}>{t("See the passport")}</Link></Button>}
          />
          <People passport={passport} />
          <Stamps passport={passport} onAdd={(stamp) => void addStamp(stamp)} busy={tx.phase !== "idle"} />
        </PageContainer>
      )}
    </WalletRequired>
  );
}
