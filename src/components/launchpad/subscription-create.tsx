"use client";

import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeOff } from "lucide-react";
import { normalizeAddress, type ApiOwnSubscription } from "@medialane/sdk";
import { ActionButton } from "../action-button.js";
import { Checkbox } from "../checkbox.js";
import { ClaimRouteShell } from "../claim-route-shell.js";
import { CopyButton } from "../copy-button.js";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "../form.js";
import { ImageUploadField } from "../image-upload-field.js";
import { Input } from "../input.js";
import Link from "../link.js";
import { useMedialaneApp } from "../medialane-app.js";
import { Textarea } from "../textarea.js";
import { WalletRequired } from "../wallet-required.js";
import { useT } from "../../i18n/provider.js";
import { cn } from "../../utils/cn.js";
import { useImageUpload } from "../../utils/use-image-upload.js";
import { useRequest } from "../../utils/use-request.js";
import { subscriptionHref } from "../../utils/use-subscriptions.js";
import { SUBSCRIPTION_PERIODS, subscriptionCreateSchema, usdcUnits, type SubscriptionCreateValues } from "./subscription-create-schema.js";

const EMPTY: SubscriptionCreateValues = { title: "", description: "", price: "", contentUrl: "", receivingAddress: "" };

const isSameAddress = (a: string, b: string | null) =>
  !!b && /^0x[0-9a-fA-F]{1,64}$/.test(a) && normalizeAddress("STARKNET", a) === normalizeAddress("STARKNET", b);

export function SubscriptionCreate({ aside }: { aside?: ReactNode }) {
  const t = useT();
  const app = useMedialaneApp();
  const upload = useImageUpload();
  const request = useRequest();
  const [periodDays, setPeriodDays] = useState(30);
  const [acceptsLink, setAcceptsLink] = useState(false);
  const [created, setCreated] = useState<ApiOwnSubscription | null>(null);
  const form = useForm<SubscriptionCreateValues>({ resolver: zodResolver(subscriptionCreateSchema), defaultValues: EMPTY });

  const linksWallet = isSameAddress(form.watch("receivingAddress").trim(), app.walletAddress);

  const onSubmit = ({ title, description, price, contentUrl, receivingAddress }: SubscriptionCreateValues) => {
    if (linksWallet && !acceptsLink) return;
    if (!upload.confirm()) return;
    void request.run(async () => {
      await app.ensureSignedIn?.();
      setCreated(
        await app.getClient().api.subscriptions.create({
          title,
          description: description || null,
          image: upload.uri || null,
          contentUrl,
          price: usdcUnits(price),
          periodDays,
          receivingAddress,
        }),
      );
    });
  };

  return (
    <WalletRequired icon={EyeOff} iconClassName="text-brand-purple" title={t("Connect to create a subscription")} description={t("The public can't see what it earns.")}>
      <ClaimRouteShell
        icon={<EyeOff className="h-4 w-4 text-white" />}
        title={t("Create a private subscription")}
        subtitle={t("The public can't see what you earn from your subscription.")}
        aside={aside}
      >
        {created ? (
          <div className="panel p-6 space-y-4" role="status">
            <p className="text-lg font-semibold">{t("{title} is ready", { title: created.title })}</p>
            <p className="text-sm text-muted-foreground">{t("Share its page with the people you want as subscribers.")}</p>
            <div className="flex flex-wrap gap-2">
              <ActionButton solid small asChild>
                <Link href={subscriptionHref(created.id)}>{t("Open its page")}</Link>
              </ActionButton>
              <CopyButton text={`${window.location.origin}${subscriptionHref(created.id)}`} label={t("Copy link")} />
            </div>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <ImageUploadField upload={upload} label={t("Cover image")} alt={t("Subscription")} optional />

              <FormField control={form.control} name="title" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("Name")}</FormLabel>
                  <FormControl><Input placeholder={t("Weekly lessons")} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("Description")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></FormLabel>
                  <FormControl><Textarea rows={3} placeholder={t("What subscribers get")} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField control={form.control} name="price" render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Price in USDC")}</FormLabel>
                    <FormControl><Input inputMode="decimal" placeholder="10" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="space-y-2">
                  <p className="text-sm font-medium">{t("Each payment lasts")}</p>
                  <div className="flex gap-2">
                    {SUBSCRIPTION_PERIODS.map(({ days, label }) => (
                      <button
                        key={days}
                        type="button"
                        aria-pressed={periodDays === days}
                        onClick={() => setPeriodDays(days)}
                        className={cn(
                          "h-10 flex-1 rounded-xl text-sm font-semibold transition-colors",
                          periodDays === days ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                        )}
                      >
                        {t(label)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <FormField control={form.control} name="contentUrl" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("Link to the content")}</FormLabel>
                  <FormControl><Input type="url" placeholder="https://" {...field} /></FormControl>
                  <FormDescription>{t("Only subscribers see it, but they could pass it on.")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="receivingAddress" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("Address that receives the payments")}</FormLabel>
                  <FormControl><Input autoComplete="off" spellCheck={false} placeholder="0x…" className="font-mono" {...field} /></FormControl>
                  <FormDescription>
                    {t("Use a new account with its private balance turned on. Don't fund it from a wallet people know: that transfer is public.")}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )} />

              {linksWallet && (
                <label className="panel flex items-start gap-3 p-4 text-sm">
                  <Checkbox checked={acceptsLink} onCheckedChange={(value) => setAcceptsLink(value === true)} className="mt-0.5" />
                  <span>{t("This is your connected wallet. Anyone could count how many people paid it privately. Use it anyway.")}</span>
                </label>
              )}

              <p className="text-xs text-muted-foreground">{t("The price, the length and the address can't be changed later.")}</p>
              {request.error && <p role="alert" className="text-sm text-destructive">{t(request.error)}</p>}
              <ActionButton solid big type="submit" disabled={request.busy || upload.uploading || (linksWallet && !acceptsLink)} className="w-full">
                {request.busy ? t("Creating…") : t("Create subscription")}
              </ActionButton>
            </form>
          </Form>
        )}
      </ClaimRouteShell>
    </WalletRequired>
  );
}
