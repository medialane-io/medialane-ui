"use client";

import { useEffect, useRef, useState } from "react";
import { BookMarked, Flag, Info, Loader2, QrCode, Settings } from "lucide-react";
import type { ApiPassportCollection } from "@medialane/sdk";
import { ActionButton } from "../action-button.js";
import { AccountName } from "../asset-origin-line.js";
import { Button } from "../button.js";
import { Dialog, DialogContent, DialogTitle } from "../dialog.js";
import Link from "../link.js";
import { useMedialaneApp } from "../medialane-app.js";
import { PageContainer } from "../page-container.js";
import { PageState } from "../page-state.js";
import { ReportDialog } from "../report-dialog.js";
import { ShareButton } from "../share-button.js";
import { Skeleton } from "../skeleton.js";
import { ThemeAmbientBackground } from "../theme-ambient-background.js";
import { TransactionDialog } from "../transaction-dialog.js";
import { TransactionSuccess } from "../transaction-success.js";
import { PassportCodeDialog } from "./passport-code.js";
import { PassportCover } from "./passport-cover.js";
import { CollectionImage, PassportCollections, PassportProgress, collectionName, goalText } from "./passport-collections.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { isSameAddress } from "../../utils/same-address.js";
import { successMessages } from "../../utils/success-messages.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useNamedCollections, usePassport, usePassportLive, type PassportLive } from "../../utils/use-passports.js";
import { isBusyPhase, useTransaction } from "../../utils/use-transaction.js";
import { useT } from "../../i18n/provider.js";

const NONE: ApiPassportCollection[] = [];
const total = (held: readonly number[]) => held.reduce((sum, count) => sum + count, 0);

/** The collection that gave something since the last reading, for one person's passport. */
function useArrival(key: string, live: PassportLive | null) {
  const seen = useRef<{ key: string; held: Map<string, number> } | null>(null);
  const [arrived, setArrived] = useState<string | null>(null);
  useEffect(() => {
    if (!live?.hasPassport) return;
    const before = seen.current?.key === key ? seen.current.held : null;
    const held = new Map(live.collections.map((collection, i) => [collection, live.held[i]!]));
    seen.current = { key, held };
    // A collection just added to the passport may bring NFTs the person already had.
    const more = before && live.collections.find((collection) => before.has(collection) && held.get(collection)! > before.get(collection)!);
    if (more) setArrived(more);
  }, [key, live]);
  return { arrived, dismiss: () => setArrived(null) };
}

function Arrived({ collection, missing, name, onClose }: { collection: ApiPassportCollection; missing: number; name: string; onClose: () => void }) {
  const t = useT();
  const from = collectionName(collection);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <div className="space-y-6 py-4 text-center">
          <CollectionImage collection={collection} className="mx-auto w-44 animate-in fade-in zoom-in-75 duration-500 motion-reduce:animate-none" />
          <div className="space-y-2">
            <DialogTitle className="text-balance text-2xl font-bold">{t("{name} is in your passport", { name: from })}</DialogTitle>
            <p className="text-balance text-muted-foreground">
              {missing <= 0 ? t("{passport} is complete.", { passport: name }) : t.plural("{count} more to complete {passport}.", "{count} more to complete {passport}.", missing, { passport: name })}
            </p>
          </div>
          <Button className="w-full" onClick={onClose}>{t("See my passport")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RemovePassport({ contract, tokenId, onRemoved }: { contract: string; tokenId: string; onRemoved: () => void }) {
  const t = useT();
  const app = useMedialaneApp();
  const tx = useTransaction();
  const [confirming, setConfirming] = useState(false);
  const busy = isBusyPhase(tx.phase);

  if (!confirming) {
    return <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setConfirming(true)}>{t("Remove from my account")}</Button>;
  }
  const remove = async () => {
    const removed = await tx.run(async (signer) => {
      await runIntentCalls(signer, () => app.getClient().createIntent("passport-manage", { owner: signer.address, passport: contract, action: "burn", tokenId }));
    });
    if (removed) onRemoved();
  };
  return (
    <div className="panel space-y-3 p-4">
      <p className="text-sm text-muted-foreground">{t("Your NFTs stay in your account. You can get this passport again later.")}</p>
      {tx.phase === "error" && <p role="alert" className="text-sm text-destructive">{tx.error}</p>}
      <div className="flex gap-2">
        <Button variant="soft" size="sm" className="flex-1" disabled={busy} onClick={() => setConfirming(false)}>{t("Keep it")}</Button>
        <Button variant="destructive" size="sm" className="flex-1" disabled={busy} onClick={() => void remove()}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : t("Remove")}
        </Button>
      </div>
    </div>
  );
}

export interface PassportPageProps {
  contract: string;
  /** Whether the app has the creator's page. */
  manage?: boolean;
}

/** One passport: what it is, who made it, and what the viewer has collected. */
export function PassportPage({ contract, manage = true }: PassportPageProps) {
  const t = useT();
  const app = useMedialaneApp();
  const { walletAddress } = app;
  const resolveImage = useImageUrl();
  const { passport, isLoading, error, mutate: refresh } = usePassport(contract, walletAddress);
  const { live, mutate: refreshLive } = usePassportLive(contract, walletAddress);
  const tx = useTransaction();
  const [codeOpen, setCodeOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const { arrived, dismiss } = useArrival(`${contract}:${walletAddress}`, live);
  // The contract knows the collections now; the index knows their names and images.
  const indexed = passport?.collections ?? NONE;
  const listed = live
    ? live.collections.map((contractAddress) => indexed.find((c) => c.contractAddress === contractAddress) ?? { contractAddress, service: null, name: null, image: null })
    : indexed;
  const collections = useNamedCollections(listed);

  if (isLoading) {
    return (
      <PageContainer variant="form" className="space-y-6">
        <Skeleton className="mx-auto aspect-[5/7] w-52 rounded-2xl" />
        <Skeleton className="mx-auto h-8 w-64" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </PageContainer>
    );
  }
  if (!passport) {
    return error
      ? <PageState icon={BookMarked} title={t("This passport could not be loaded")} description={t("Check your connection and try again.")}><Button variant="soft" onClick={() => void refresh()}>{t("Try again")}</Button></PageState>
      : <PageState icon={BookMarked} title={t("Passport not found")} description={t("A new passport can take a minute to appear.")} />;
  }

  const goal = live?.goal ?? passport.goal;
  const held = live && total(live.held);
  const hasPassport = live?.hasPassport ?? !!passport.tokenId;
  // Events give their NFT to whoever shows this code.
  const hasEvents = collections.some((collection) => collection.service === "pop-protocol");
  const name = passport.name || t("Passport");
  const arrivedFrom = collections.find((collection) => collection.contractAddress === arrived);
  const refreshAll = () => { void refresh(); void refreshLive(); };

  const get = async () => {
    const received = await tx.run(async (signer) => {
      await runIntentCalls(signer, () => app.getClient().createIntent("passport-manage", { owner: signer.address, passport: contract, action: "mint" }));
    });
    if (received) refreshAll();
  };

  return (
    <PageContainer variant="form" className="space-y-6">
      <ThemeAmbientBackground imageUrl={resolveImage(passport.image, { width: 640 }) ?? null} />
      <TransactionDialog tx={tx} title={t("Get this passport")} workingLabel={t("Getting your passport…")}>
        <TransactionSuccess name={name} image={resolveImage(passport.image, { width: 640 })} {...successMessages.passportReceived(t)} txHash={tx.txHash} actions={[{ label: t("See my passport"), onClick: tx.reset }]} />
      </TransactionDialog>
      {walletAddress && <PassportCodeDialog address={walletAddress} open={codeOpen && !arrivedFrom} onClose={() => setCodeOpen(false)} />}
      {arrivedFrom && <Arrived collection={arrivedFrom} missing={goal - (held ?? 0)} name={name} onClose={() => { setCodeOpen(false); dismiss(); }} />}

      <div className="flex justify-end gap-2">
        {manage && isSameAddress(passport.creator, walletAddress) && (
          <Button asChild variant="soft" size="sm"><Link href={`/launchpad/passport/${contract}/manage`}><Settings className="mr-1.5 h-3.5 w-3.5" />{t("Manage")}</Link></Button>
        )}
        <ShareButton title={name} />
      </div>

      <PassportCover image={passport.image} name={name} className="mx-auto w-52" />
      <div className="space-y-2 text-center">
        <h1 className="text-balance break-words text-3xl font-bold">{name}</h1>
        <p className="text-sm text-muted-foreground">{t.rich("Created by {name}", { name: <AccountName address={passport.creator} link /> })}</p>
        {passport.description && <p className="whitespace-pre-line text-balance break-words">{passport.description}</p>}
      </div>

      <section className="space-y-4">
        <p className="text-balance text-center font-medium">{goalText(t, goal, collections.length)}</p>
        <PassportCollections collections={collections} held={live?.held ?? null} />
        {live && held !== null && (hasPassport || held > 0) && <PassportProgress held={held} goal={goal} complete={live.complete} className="justify-center" />}
      </section>

      {!hasPassport ? (
        <ActionButton solid big className="w-full" disabled={isBusyPhase(tx.phase)} onClick={() => (walletAddress ? void get() : app.onRequireWallet())}>{t("Get this passport")}</ActionButton>
      ) : hasEvents ? (
        <ActionButton solid big className="w-full" icon={<QrCode className="h-5 w-5" />} onClick={() => setCodeOpen(true)}>{t("Show my code")}</ActionButton>
      ) : null}

      <p className="flex gap-2 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t("Progress is public. Anyone can see what an account holds.")}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setReporting(true)}><Flag className="mr-1.5 h-3.5 w-3.5" />{t("Report")}</Button>
      </div>
      <ReportDialog open={reporting} onOpenChange={setReporting} target={{ type: "COLLECTION", contract: passport.contractAddress, name }} />
      {hasPassport && passport.tokenId && <div className="flex justify-center"><RemovePassport contract={contract} tokenId={passport.tokenId} onRemoved={refreshAll} /></div>}
    </PageContainer>
  );
}
