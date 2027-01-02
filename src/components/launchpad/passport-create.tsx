"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookMarked, Layers, Minus, Plus, X } from "lucide-react";
import { accountPageUrl, buildCollectionMetadata, passportHref } from "@medialane/sdk";
import { PASSPORT_MAX_COLLECTIONS, deployedCollectionFromReceipt } from "@medialane/sdk/starknet";
import { ActionButton } from "../action-button.js";
import { Button } from "../button.js";
import { Section } from "../create-form-primitives.js";
import { DetailsFields } from "../details-fields.js";
import { Form } from "../form.js";
import { ImageUploadField } from "../image-upload-field.js";
import { Input } from "../input.js";
import { PageState } from "../page-state.js";
import { CollectionPicker } from "../passport/collection-picker.js";
import { CollectionImage, collectionName, goalText, type ListedCollection } from "../passport/passport-collections.js";
import { PassportCover } from "../passport/passport-cover.js";
import { CreatePage } from "./create-page.js";
import { uploadJsonToIpfs } from "../../utils/ipfs-upload.js";
import { passportIntent } from "../../utils/launchpad-actions.js";
import { suggestLaunchpadSymbol } from "../../utils/launchpad-defaults.js";
import { assetDetailsSchema } from "../../utils/launchpad-rules.js";
import { passportAvailable } from "../../utils/passport-available.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { useCreate } from "../../utils/use-create.js";
import { useSuggestion } from "../../utils/use-suggestion.js";
import { msg } from "../../i18n/translate.js";
import { useT } from "../../i18n/provider.js";

const passportCreateSchema = assetDetailsSchema.extend({
  collections: z.array(z.string()).min(1, msg("Choose at least one collection")),
  goal: z.number().int().min(1, msg("Collect at least one NFT")).max(1_000_000, msg("Enter a smaller number")),
});

type PassportCreateValues = z.infer<typeof passportCreateSchema>;
const EMPTY: PassportCreateValues = { name: "", description: "", link: "", collections: [], goal: 1 };

export function PassportCreate({ aside }: { aside?: ReactNode }) {
  const t = useT();
  const flow = useCreate();
  const { owner, create, reset, upload, tx } = flow;
  const [chosen, setChosen] = useState<ListedCollection[]>([]);
  const form = useForm<PassportCreateValues>({ resolver: zodResolver(passportCreateSchema), defaultValues: EMPTY });
  const { name, goal, link } = form.watch();

  const accountLink = owner ? accountPageUrl(owner) : "";
  useSuggestion(link, accountLink, (value) => form.setValue("link", value));

  // What one account was making is not another account's.
  useEffect(() => {
    form.reset(EMPTY);
    setChosen([]);
  }, [form, owner]);

  const choose = (collections: ListedCollection[]) => {
    setChosen(collections);
    form.setValue("collections", collections.map((collection) => collection.contractAddress), { shouldValidate: form.formState.isSubmitted });
  };
  const setGoal = (value: number) => form.setValue("goal", value, { shouldValidate: true });

  const onSubmit = (values: PassportCreateValues) => {
    create(async ({ signer, client, api, owner }) => {
      const baseUri = await uploadJsonToIpfs(api, buildCollectionMetadata({ name: values.name, description: values.description, image: upload.uri, externalLink: values.link, owner }));
      await runIntentCalls(signer, () =>
        passportIntent(client, {
          owner,
          name: values.name,
          symbol: suggestLaunchpadSymbol(values.name) || "PASSPORT",
          baseUri,
          collections: values.collections,
          goal: values.goal,
        }),
      );
    });
  };

  if (!passportAvailable()) return <PageState icon={BookMarked} title={t("NFT Passport")} description={t("Passports are not open yet.")} />;

  const created = tx.receipt ? deployedCollectionFromReceipt(tx.receipt, "nft-passport") : null;
  const { collections: collectionsError, goal: goalError } = form.formState.errors;

  return (
    <CreatePage
      flow={flow}
      icon={BookMarked}
      iconClass="text-brand-purple"
      signedOut={{ title: t("Sign in to create a passport"), description: t("Bring any NFT collections together and set a goal to reach.") }}
      title={t("Create a passport")}
      subtitle={t("Bring any NFT collections together and set a goal to reach.")}
      dialog={{ title: t("Create a passport"), workingLabel: t("Creating the passport…"), firstStepLabel: t("Saving details") }}
      success={{
        name: name || t("Passport"),
        title: t("Passport created"),
        description: t("Share its page so people can get it."),
        reward: "launch_launchpad",
        actions: [
          created ? { href: passportHref(created), label: t("See the passport") } : undefined,
          { href: "/launchpad/passport", label: t("My passports") },
          { label: t("Create another"), onClick: () => { reset(); form.reset({ ...EMPTY, link: accountLink }); setChosen([]); } },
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
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <DetailsFields namePlaceholder={t("Night Tour 2027")} descriptionPlaceholder={t("What it is for, and what people get when they complete it.")}>
            <ImageUploadField upload={upload} label={t("Cover image")} alt={t("Passport")} optional buttonLabel={t("Upload image")} />
          </DetailsFields>

          <Section title={t("Collections")} icon={<Layers className="h-4 w-4" />}>
            <p className="text-sm text-muted-foreground">{t("Any NFT collection works. More can be added later, but none can be removed.")}</p>
            {chosen.length > 0 && (
              <ul className="space-y-1">
                {chosen.map((collection) => (
                  <li key={collection.contractAddress} className="flex items-center gap-3 rounded-xl bg-brand-purple/10 p-2">
                    <CollectionImage collection={collection} className="h-10 w-10" />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{collectionName(collection)}</span>
                    <Button type="button" variant="ghost" size="icon" aria-label={t("Remove {name}", { name: collectionName(collection) })} onClick={() => choose(chosen.filter((other) => other !== collection))}><X className="h-4 w-4" /></Button>
                  </li>
                ))}
              </ul>
            )}
            {chosen.length < PASSPORT_MAX_COLLECTIONS && <CollectionPicker owner={owner} chosen={chosen.map((collection) => collection.contractAddress)} onChoose={(collection) => choose([...chosen, collection])} />}
            {collectionsError?.message && <p role="alert" className="text-sm text-destructive">{t(collectionsError.message)}</p>}
          </Section>

          {chosen.length > 0 && (
            <div className="space-y-3 rounded-2xl border-[1.5px] border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="text-base font-semibold">{t("NFTs to collect")}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{t("This number can't change once the passport is created.")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="soft" size="icon" aria-label={t("Fewer")} disabled={goal <= 1} onClick={() => setGoal(goal - 1)}><Minus className="h-4 w-4" /></Button>
                  <Input type="number" inputMode="numeric" min={1} aria-label={t("NFTs to collect")} value={goal || ""} onChange={(event) => setGoal(Math.trunc(Number(event.target.value)))} className="w-20 text-center font-bold tabular-nums" />
                  <Button type="button" variant="soft" size="icon" aria-label={t("More")} onClick={() => setGoal(goal + 1)}><Plus className="h-4 w-4" /></Button>
                </div>
              </div>
              {goalError?.message ? (
                <p role="alert" className="text-sm text-destructive">{t(goalError.message)}</p>
              ) : (
                <p role="status" className="text-sm">{goalText(t, goal, chosen.length)}</p>
              )}
            </div>
          )}

          <ActionButton ring big type="submit" disabled={flow.busy} icon={<BookMarked className="h-4 w-4" />} className="w-full">{t("Create passport")}</ActionButton>
        </form>
      </Form>
    </CreatePage>
  );
}
