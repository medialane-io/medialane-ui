"use client";

import { useEffect, useState } from "react";
import { ExternalLink, EyeOff, Lock } from "lucide-react";
import { formatAmount, normalizeAddress, type ApiSubscription, type ApiSubscriptionContent, type ApiSubscriptionPass, type ApiSubscriptionPayment } from "@medialane/sdk";
import { subscriptionAccessTypedData } from "@medialane/sdk/starknet";
import { ActionButton } from "./action-button.js";
import { AddressDisplay } from "./address-display.js";
import { BackButton } from "./back-button.js";
import { CopyButton } from "./copy-button.js";
import Image from "./image.js";
import { Input } from "./input.js";
import { contentUrlField, USDC_DECIMALS } from "./launchpad/subscription-create-schema.js";
import { useMedialaneApp } from "./medialane-app.js";
import { PageContainer } from "./page-container.js";
import { PageHeader } from "./page-header.js";
import { PageState, PageStateSkeleton } from "./page-state.js";
import { useFormat } from "../i18n/use-format.js";
import { useT } from "../i18n/provider.js";
import { describeError } from "../utils/describe-error.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { useRequest } from "../utils/use-request.js";
import { useSubscription } from "../utils/use-subscriptions.js";

/** Well inside the five minutes the server allows, so a clock that is a little off still works. */
const SIGNATURE_SECONDS = 150;

/** The pass sits after the `#`, which browsers never send to a server. */
const passFromLink = () => new URLSearchParams(window.location.hash.slice(1)).get("pass");
const linkWithPass = (pass: string) => `${window.location.origin}${window.location.pathname}#${new URLSearchParams({ pass })}`;

const isAddress = (value: string) => /^0x[0-9a-fA-F]{50,64}$/.test(value.trim());

function RequestError({ error }: { error: string | null }) {
  const t = useT();
  return error ? <p role="alert" className="text-sm text-destructive">{t(error)}</p> : null;
}

function OpenWithPass({ subscription, pass }: { subscription: ApiSubscription; pass: string }) {
  const t = useT();
  const format = useFormat();
  const app = useMedialaneApp();
  const request = useRequest();
  const [content, setContent] = useState<ApiSubscriptionContent | null>(null);

  const open = () => {
    if (!app.walletAddress) return app.onRequireWallet();
    void request.run(async () => {
      const expiresAt = Math.floor(Date.now() / 1000) + SIGNATURE_SECONDS;
      try {
        const signer = await app.getSigner();
        const signature = await signer.signTypedData(subscriptionAccessTypedData({ subscriptionId: subscription.id, expiresAt }));
        setContent(await app.getClient().api.subscriptions.open(subscription.id, { subscriber: signer.address, expiresAt, signature, pass }));
      } finally {
        app.releaseSigner?.();
      }
    });
  };

  if (content) {
    return (
      <div className="panel p-5 space-y-3" role="status">
        <p className="text-sm font-semibold">{t("Open until {date}", { date: format.date(content.endsAt) })}</p>
        <ActionButton solid asChild className="w-full">
          <a href={content.url} target="_blank" rel="noopener noreferrer">
            {content.title ?? t("View the content")} <ExternalLink className="h-4 w-4" />
          </a>
        </ActionButton>
      </div>
    );
  }

  return (
    <div className="panel p-5 space-y-3">
      <p className="text-sm font-semibold">{t("You have a pass")}</p>
      <p className="text-sm text-muted-foreground">{t("Sign with the wallet it was made for. Signing is free. Keep this link to come back.")}</p>
      <RequestError error={request.error} />
      <ActionButton solid big disabled={request.busy} onClick={open} icon={<Lock className="h-4 w-4" />} className="w-full">
        {app.walletAddress ? t("Open the content") : app.connectLabel ?? t("Connect")}
      </ActionButton>
    </div>
  );
}

function Subscribe({ subscription, price }: { subscription: ApiSubscription; price: string }) {
  const t = useT();
  const app = useMedialaneApp();
  const request = useRequest();
  const [payment, setPayment] = useState<ApiSubscriptionPayment | null>(null);

  if (!subscription.active) return <p className="text-sm text-muted-foreground text-center py-6">{t("This subscription is closed to new payments.")}</p>;

  const show = () => {
    if (!app.walletAddress) return app.onRequireWallet();
    void request.run(async () => {
      await app.ensureSignedIn?.();
      setPayment(await app.getClient().api.subscriptions.payment(subscription.id));
    });
  };

  if (!payment || !app.walletAddress) {
    return (
      <div className="space-y-3">
        <RequestError error={request.error} />
        <ActionButton solid big disabled={request.busy} onClick={show} className="w-full">{t("Subscribe")}</ActionButton>
      </div>
    );
  }

  return (
    <div className="panel p-5 space-y-5">
      <div className="space-y-3">
        <p className="text-sm font-semibold">{t("1. Send {price} USDC privately", { price })}</p>
        <p className="text-sm text-muted-foreground">{t("Use your wallet's private send. A normal transfer is public and won't open the content.")}</p>
        <AddressDisplay address={payment.receivingAddress} full showCopy={false} className="break-all" />
        <CopyButton text={payment.receivingAddress} label={t("Copy address")} />
      </div>
      <div className="space-y-3">
        <p className="text-sm font-semibold">{t("2. Send the creator your wallet address")}</p>
        <p className="text-sm text-muted-foreground">{t("They find your payment and reply with your link. Medialane doesn't pass this on, so message them yourself.")}</p>
        <CopyButton text={app.walletAddress} label={t("Copy my address")} />
      </div>
    </div>
  );
}

function CreatorPanel({ subscription, onChange }: { subscription: ApiSubscription; onChange: () => Promise<unknown> }) {
  const t = useT();
  const format = useFormat();
  const app = useMedialaneApp();
  const passRequest = useRequest();
  const editRequest = useRequest();
  const [subscriber, setSubscriber] = useState("");
  const [pass, setPass] = useState<ApiSubscriptionPass | null>(null);
  const [contentUrl, setContentUrl] = useState("");
  const [saved, setSaved] = useState(false);

  const createPass = () =>
    void passRequest.run(async () => {
      setPass(null);
      await app.ensureSignedIn?.();
      setPass(await app.getClient().api.subscriptions.createPass(subscription.id, { subscriber: subscriber.trim() }));
    });

  const update = async (change: { active?: boolean; contentUrl?: string }) => {
    setSaved(false);
    const done = await editRequest.run(async () => {
      await app.ensureSignedIn?.();
      await app.getClient().api.subscriptions.update(subscription.id, change);
      await onChange();
    });
    if (done && change.contentUrl) {
      setSaved(true);
      setContentUrl("");
    }
  };

  return (
    <div className="space-y-4">
      <div className="panel p-5 space-y-3">
        <p className="text-sm font-semibold">{t("Give a subscriber access")}</p>
        <p className="text-sm text-muted-foreground">{t("When you see their payment in your wallet, paste the address it came from.")}</p>
        <Input
          aria-label={t("Subscriber's address")} placeholder="0x…" autoComplete="off" spellCheck={false} className="font-mono"
          value={subscriber}
          onChange={(e) => { setSubscriber(e.target.value); setPass(null); }}
        />
        <RequestError error={passRequest.error} />
        <ActionButton solid disabled={passRequest.busy || !isAddress(subscriber)} onClick={createPass} className="w-full">{t("Create their link")}</ActionButton>
        {pass && (
          <div className="space-y-2" role="status">
            <p className="text-sm">{t("This link works only for that wallet, until {date}. It can't be cancelled.", { date: format.date(pass.endsAt) })}</p>
            <CopyButton text={linkWithPass(pass.pass)} label={t("Copy their link")} />
          </div>
        )}
      </div>

      <div className="panel p-5 space-y-3">
        <p className="text-sm font-semibold">{t("Change the content link")}</p>
        <div className="flex gap-2">
          <Input aria-label={t("New content link")} type="url" placeholder="https://" value={contentUrl} onChange={(e) => { setContentUrl(e.target.value); setSaved(false); }} />
          <ActionButton className="shrink-0" disabled={editRequest.busy || !contentUrlField().safeParse(contentUrl).success} onClick={() => void update({ contentUrl: contentUrl.trim() })}>
            {t("Save")}
          </ActionButton>
        </div>
        {saved && <p role="status" className="text-xs text-muted-foreground">{t("Saved")}</p>}
        <RequestError error={editRequest.error} />
        <div className="flex items-center justify-between gap-3 border-t border-border/40 pt-3">
          <p className="text-sm text-muted-foreground">
            {subscription.active ? t("Open to new subscribers") : t("Closed. People who paid keep their access.")}
          </p>
          <ActionButton small className="shrink-0" disabled={editRequest.busy} onClick={() => void update({ active: !subscription.active })}>
            {subscription.active ? t("Close") : t("Reopen")}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}

export function SubscriptionPage({ id }: { id: string }) {
  const t = useT();
  const app = useMedialaneApp();
  const resolveImage = useImageUrl();
  const { subscription, isLoading, error, mutate } = useSubscription(id);
  const [pass, setPass] = useState<string | null>(null);

  useEffect(() => {
    const read = () => setPass(passFromLink());
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  if (isLoading) return <PageStateSkeleton />;
  if (error) return <PageState description={t(describeError(error).message)} />;
  if (!subscription) return <PageState description={t("Subscription not found.")} />;

  const isCreator = !!app.walletAddress && normalizeAddress("STARKNET", app.walletAddress) === normalizeAddress("STARKNET", subscription.creator);
  const price = formatAmount(subscription.price, USDC_DECIMALS);
  const image = resolveImage(subscription.image);

  return (
    <PageContainer variant="form" className="space-y-6">
      <PageHeader
        back={<BackButton fallbackHref="/launchpad/subscriptions" />}
        icon={<EyeOff />}
        title={subscription.title}
        subtitle={t("{price} USDC for {days} days", { price, days: subscription.periodDays })}
      />
      {(image || subscription.description) && (
        <div className="panel overflow-hidden">
          {image && (
            <div className="relative aspect-video bg-muted/40">
              <Image src={image} alt={subscription.title} fill sizes="(min-width: 768px) 768px, 100vw" className="object-cover" unoptimized />
            </div>
          )}
          {subscription.description && <p className="whitespace-pre-line p-5 text-sm">{subscription.description}</p>}
        </div>
      )}
      {isCreator ? (
        <CreatorPanel subscription={subscription} onChange={() => mutate()} />
      ) : pass ? (
        <OpenWithPass subscription={subscription} pass={pass} />
      ) : (
        <Subscribe subscription={subscription} price={price} />
      )}
      <p className="text-xs text-muted-foreground">
        {t("The public can't see who subscribed or how much they paid. How many people paid can be counted by anyone who has the payment address.")}
      </p>
    </PageContainer>
  );
}
