"use client";

import { useEffect, useRef, useState } from "react";
import { BookMarked, Info, Loader2, QrCode, Settings } from "lucide-react";
import type { ApiPassportStamp } from "@medialane/sdk";
import { ActionButton } from "../action-button.js";
import { AccountName } from "../asset-origin-line.js";
import { Button } from "../button.js";
import { Dialog, DialogContent, DialogTitle } from "../dialog.js";
import Link from "../link.js";
import { useMedialaneApp } from "../medialane-app.js";
import { PageContainer } from "../page-container.js";
import { PageState } from "../page-state.js";
import { ShareButton } from "../share-button.js";
import { Skeleton } from "../skeleton.js";
import { ThemeAmbientBackground } from "../theme-ambient-background.js";
import { TransactionDialog } from "../transaction-dialog.js";
import { TransactionSuccess } from "../transaction-success.js";
import { PassportCodeDialog } from "./passport-code.js";
import { PassportCover } from "./passport-cover.js";
import { PassportProgress, StampList, StampPage, stampName } from "./passport-stamps.js";
import { StampMark } from "./stamp-mark.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { isSameAddress } from "../../utils/same-address.js";
import { successMessages } from "../../utils/success-messages.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { usePassport, usePassportLive } from "../../utils/use-passports.js";
import { isBusyPhase, useTransaction } from "../../utils/use-transaction.js";
import { useT } from "../../i18n/provider.js";

const NO_STAMPS: string[] = [];

/** The stamp that arrived since the last reading, for one person's passport. */
function useArrival(key: string, held: readonly string[] | null) {
  const seen = useRef<{ key: string; held: readonly string[] } | null>(null);
  const [arrived, setArrived] = useState<string | null>(null);
  useEffect(() => {
    if (!held) return;
    const before = seen.current?.key === key ? seen.current.held : null;
    seen.current = { key, held };
    const added = before && held.find((stamp) => !before.includes(stamp));
    if (added) setArrived(added);
  }, [key, held]);
  return { arrived, dismiss: () => setArrived(null) };
}

function StampArrived({ stamp, missing, name, onClose }: { stamp: ApiPassportStamp; missing: number; name: string; onClose: () => void }) {
  const t = useT();
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <div className="space-y-6 py-4 text-center">
          <div className="ml-stamp-press mx-auto w-56"><StampMark address={stamp.contractAddress} name={stampName(stamp)} held gradient className="w-full" /></div>
          <div className="space-y-2">
            <DialogTitle className="text-balance text-2xl font-bold">{t("{stamp} is in your passport", { stamp: stampName(stamp) })}</DialogTitle>
            <p className="text-balance text-muted-foreground">
              {missing <= 0 ? t("{passport} is complete.", { passport: name }) : t.plural("{count} more stamp to complete {passport}.", "{count} more stamps to complete {passport}.", missing, { passport: name })}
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
      await runIntentCalls(signer, () => app.getClient().createIntent("passport-manage", { owner: signer.address, collection: contract, action: "burn", tokenId }));
    });
    if (removed) onRemoved();
  };
  return (
    <div className="panel space-y-3 p-4">
      <p className="text-sm text-muted-foreground">{t("Your stamps stay in your account. You can get this passport again later.")}</p>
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
  /** Whether the app has the organizer's page. */
  manage?: boolean;
}

/** One passport: what it is, who made it, and the viewer's own stamps in it. */
export function PassportPage({ contract, manage = true }: PassportPageProps) {
  const t = useT();
  const app = useMedialaneApp();
  const { walletAddress } = app;
  const resolveImage = useImageUrl();
  const { passport, isLoading, error, mutate: refresh } = usePassport(contract, walletAddress);
  const { live, mutate: refreshLive } = usePassportLive(contract, walletAddress);
  const tx = useTransaction();
  const [codeOpen, setCodeOpen] = useState(false);
  const { arrived, dismiss } = useArrival(`${contract}:${walletAddress}`, live?.hasPassport ? live.held : null);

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

  // The contract knows the stamps now; the index knows their names.
  const known = new Map(passport.stamps.map((stamp) => [stamp.contractAddress, stamp]));
  const stamps: ApiPassportStamp[] = live ? live.stamps.map((contractAddress) => known.get(contractAddress) ?? { contractAddress, name: null, image: null }) : passport.stamps;
  const required = live?.required ?? passport.required;
  const held = live?.held ?? passport.held ?? NO_STAMPS;
  const hasPassport = live?.hasPassport ?? !!passport.tokenId;
  const name = passport.name || t("Passport");
  const arrivedStamp = arrived ? stamps.find((stamp) => stamp.contractAddress === arrived) : null;
  const refreshAll = () => { void refresh(); void refreshLive(); };

  const get = async () => {
    const received = await tx.run(async (signer) => {
      await runIntentCalls(signer, () => app.getClient().createIntent("passport-manage", { owner: signer.address, collection: contract, action: "mint" }));
    });
    if (received) refreshAll();
  };

  return (
    <PageContainer variant="form" className="space-y-6">
      <ThemeAmbientBackground imageUrl={resolveImage(passport.image, { width: 640 }) ?? null} />
      <TransactionDialog tx={tx} title={t("Get this passport")} workingLabel={t("Getting your passport…")}>
        <TransactionSuccess name={name} image={resolveImage(passport.image, { width: 640 })} {...successMessages.passportReceived(t)} txHash={tx.txHash} actions={[{ label: t("See my passport"), onClick: tx.reset }]} />
      </TransactionDialog>
      {walletAddress && <PassportCodeDialog address={walletAddress} open={codeOpen && !arrivedStamp} onClose={() => setCodeOpen(false)} />}
      {arrivedStamp && <StampArrived stamp={arrivedStamp} missing={required - held.length} name={name} onClose={() => { setCodeOpen(false); dismiss(); }} />}

      <div className="flex justify-end gap-2">
        {manage && isSameAddress(passport.organizer, walletAddress) && (
          <Button asChild variant="soft" size="sm"><Link href={`/launchpad/passport/${contract}/manage`}><Settings className="mr-1.5 h-3.5 w-3.5" />{t("Manage")}</Link></Button>
        )}
        <ShareButton title={name} />
      </div>

      <PassportCover image={passport.image} name={name} className="mx-auto w-52" />
      <div className="space-y-2 text-center">
        <h1 className="text-balance break-words text-3xl font-bold">{name}</h1>
        <p className="text-sm text-muted-foreground">{t.rich("Created by {name}", { name: <AccountName address={passport.organizer} link /> })}</p>
        {passport.description && <p className="whitespace-pre-line text-balance break-words">{passport.description}</p>}
      </div>

      {hasPassport && <StampPage stamps={stamps} held={held} />}
      {(hasPassport || held.length > 0) && <PassportProgress stamps={stamps} held={held} required={required} className="justify-center" />}

      {hasPassport ? (
        <ActionButton solid big className="w-full" icon={<QrCode className="h-5 w-5" />} onClick={() => setCodeOpen(true)}>{t("Show my code")}</ActionButton>
      ) : (
        <ActionButton solid big className="w-full" disabled={isBusyPhase(tx.phase)} onClick={() => (walletAddress ? void get() : app.onRequireWallet())}>{t("Get this passport")}</ActionButton>
      )}

      <section>
        <h2 className="text-lg font-semibold">{t("Stamps")}</h2>
        <p className="text-sm text-muted-foreground">
          {required === stamps.length ? t("All of them complete the passport.") : t("Any {required} of {count} complete the passport.", { required, count: stamps.length })}
        </p>
        <StampList stamps={stamps} held={held} />
      </section>

      <p className="flex gap-2 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t("Stamps are public. Anyone can see which events you went to.")}</p>
      {hasPassport && passport.tokenId && <div className="flex justify-center"><RemovePassport contract={contract} tokenId={passport.tokenId} onRemoved={refreshAll} /></div>}
    </PageContainer>
  );
}
