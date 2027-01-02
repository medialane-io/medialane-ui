"use client";

import { useEffect, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookMarked, Check, Minus, Plus, Stamp } from "lucide-react";
import { accountPageUrl, buildCollectionMetadata, passportHref } from "@medialane/sdk";
import { PASSPORT_MAX_STAMPS, deployedCollectionFromReceipt } from "@medialane/sdk/starknet";
import { ActionButton } from "../action-button.js";
import { Button } from "../button.js";
import { Section } from "../create-form-primitives.js";
import { DetailsFields } from "../details-fields.js";
import { Form } from "../form.js";
import { ImageUploadField } from "../image-upload-field.js";
import Link from "../link.js";
import { PageState } from "../page-state.js";
import { Skeleton } from "../skeleton.js";
import { PassportCover } from "../passport/passport-cover.js";
import { CreatePage } from "./create-page.js";
import { cn } from "../../utils/cn.js";
import { uploadJsonToIpfs } from "../../utils/ipfs-upload.js";
import { passportIntent } from "../../utils/launchpad-actions.js";
import { suggestLaunchpadSymbol } from "../../utils/launchpad-defaults.js";
import { assetDetailsSchema } from "../../utils/launchpad-rules.js";
import { passportAvailable } from "../../utils/passport-available.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { useCreate } from "../../utils/use-create.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useMyPopEvents } from "../../utils/use-pop.js";
import { useSuggestion } from "../../utils/use-suggestion.js";
import { msg } from "../../i18n/translate.js";
import { useT } from "../../i18n/provider.js";

const passportCreateSchema = assetDetailsSchema.extend({
  stamps: z.array(z.string()).min(1, msg("Choose at least one event")).max(PASSPORT_MAX_STAMPS, msg("A passport can have up to 50 stamps")),
  required: z.number().int().min(1),
});

type PassportCreateValues = z.infer<typeof passportCreateSchema>;
const EMPTY: PassportCreateValues = { name: "", description: "", link: "", stamps: [], required: 1 };

export function PassportCreate({ aside }: { aside?: ReactNode }) {
  const t = useT();
  const flow = useCreate();
  const { owner, create, reset, upload, tx } = flow;
  const resolveImage = useImageUrl();
  const { events, isLoading } = useMyPopEvents(owner);
  const form = useForm<PassportCreateValues>({ resolver: zodResolver(passportCreateSchema), defaultValues: EMPTY });
  const { name, stamps, required, link } = form.watch();

  const accountLink = owner ? accountPageUrl(owner) : "";
  useSuggestion(link, accountLink, (value) => form.setValue("link", value));

  // The passport belongs to one account's events: another account starts again.
  useEffect(() => form.reset(EMPTY), [form, owner]);

  const choose = (address: string) => {
    const next = stamps.includes(address) ? stamps.filter((stamp) => stamp !== address) : [...stamps, address];
    // Whoever asked for every stamp keeps asking for every stamp.
    const all = required >= stamps.length;
    form.setValue("stamps", next, { shouldValidate: form.formState.isSubmitted });
    form.setValue("required", Math.max(1, all ? next.length : Math.min(required, next.length)));
  };

  const onSubmit = (values: PassportCreateValues) => {
    create(async ({ signer, client, api, owner }) => {
      const baseUri = await uploadJsonToIpfs(api, buildCollectionMetadata({ name: values.name, description: values.description, image: upload.uri, externalLink: values.link, owner }));
      await runIntentCalls(signer, () =>
        passportIntent(client, {
          owner,
          name: values.name,
          symbol: suggestLaunchpadSymbol(values.name) || "PASSPORT",
          baseUri,
          stamps: values.stamps,
          required: values.required,
        }),
      );
    });
  };

  if (!passportAvailable()) return <PageState icon={BookMarked} title={t("NFT Passport")} description={t("Passports are not open yet.")} />;

  const created = tx.receipt ? deployedCollectionFromReceipt(tx.receipt, "nft-passport") : null;
  const stampsError = form.formState.errors.stamps?.message;

  return (
    <CreatePage
      flow={flow}
      icon={BookMarked}
      iconClass="text-brand-purple"
      signedOut={{ title: t("Sign in to create a passport"), description: t("Connect your events and give people a reason to come to the next one.") }}
      title={t("Create a passport")}
      subtitle={t("Connect your events and give people a reason to come to the next one.")}
      dialog={{ title: t("Create a passport"), workingLabel: t("Creating the passport…"), firstStepLabel: t("Saving details") }}
      success={{
        name: name || t("Passport"),
        title: t("Passport created"),
        description: t("Share its page so people can get it."),
        reward: "launch_launchpad",
        actions: [
          created ? { href: passportHref(created), label: t("See the passport") } : undefined,
          { href: "/launchpad/passport", label: t("My passports") },
          { label: t("Create another"), onClick: () => { reset(); form.reset({ ...EMPTY, link: accountLink }); } },
        ],
      }}
      aside={
        <>
          <PassportCover image={upload.preview} name={name || t("Passport name")} className="mx-auto w-56" />
          {aside}
        </>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <ImageUploadField upload={upload} label={t("Cover image")} alt={t("Passport")} optional buttonLabel={t("Upload image")} />
          <DetailsFields namePlaceholder={t("Night Tour 2027")} descriptionPlaceholder={t("Come to all five shows and fill your passport.")} />

          <Section title={t("Stamps")} icon={<Stamp className="h-4 w-4" />} action={stamps.length > 0 ? t.plural("{count} event", "{count} events", stamps.length) : undefined}>
            <p className="text-xs text-muted-foreground">{t("Each of your POP events can be a stamp.")}</p>
            {isLoading ? (
              <Skeleton className="h-28 w-full rounded-xl" />
            ) : events.length === 0 ? (
              <p className="text-sm">{t("You have no POP events yet. Create one first, and it can be a stamp.")}</p>
            ) : (
              <ul className="max-h-80 space-y-1 overflow-y-auto">
                {events.map((event) => {
                  const chosen = stamps.includes(event.contractAddress);
                  const image = resolveImage(event.image, { width: 128 });
                  return (
                    <li key={event.contractAddress}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={chosen}
                        onClick={() => choose(event.contractAddress)}
                        className={cn("flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", chosen ? "bg-brand-purple/10" : "hover:bg-muted/50")}
                      >
                        {image ? <img src={image} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <span className="h-10 w-10 rounded-lg bg-muted" />}
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{event.name ?? t("Unnamed event")}</span>
                        <span className={cn("flex h-5 w-5 items-center justify-center rounded-full border", chosen ? "border-brand-purple bg-brand-purple text-white" : "border-border")} aria-hidden>
                          {chosen && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {stampsError && <p role="alert" className="text-sm text-destructive">{t(stampsError)}</p>}
            <Button asChild variant="ghost" size="sm"><Link href="/launchpad/pop/create"><Plus className="mr-1.5 h-3.5 w-3.5" />{t("Create a new event")}</Link></Button>
          </Section>

          {stamps.length > 0 && (
            <div className="panel flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0 flex-1 basis-60">
                <p className="text-sm font-semibold">{t("Stamps to complete it")}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("You can add events later. Removing one, or changing this number, isn't possible once the passport is created.")}</p>
              </div>
              <div className="flex items-center gap-3">
                <Button type="button" variant="soft" size="icon" aria-label={t("Fewer")} disabled={required <= 1} onClick={() => form.setValue("required", required - 1)}><Minus className="h-4 w-4" /></Button>
                <span role="status" className="min-w-16 text-center text-lg font-bold tabular-nums">{t("{required} of {count}", { required, count: stamps.length })}</span>
                <Button type="button" variant="soft" size="icon" aria-label={t("More")} disabled={required >= stamps.length} onClick={() => form.setValue("required", required + 1)}><Plus className="h-4 w-4" /></Button>
              </div>
            </div>
          )}

          <ActionButton solid big type="submit" disabled={flow.busy} icon={<BookMarked className="h-4 w-4" />} className="w-full">{t("Create passport")}</ActionButton>
        </form>
      </Form>
    </CreatePage>
  );
}
