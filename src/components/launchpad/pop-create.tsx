"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Award } from "lucide-react";
import { buildCollectionMetadata, profileHref } from "@medialane/sdk";
import { Form } from "../form.js";
import { ClaimRouteShell } from "../claim-route-shell.js";
import { TransactionSuccess } from "../transaction-success.js";
import { MedialaneCollectionCard } from "../medialane-collection-card.js";
import { TransactionDialog } from "../transaction-dialog.js";
import { WalletRequired } from "../wallet-required.js";
import { useMedialaneApp } from "../medialane-app.js";
import { RewardEarned } from "../rewards/reward-earned.js";
import { PopCreateFields, type PopEventType } from "./pop-create-fields.js";
import { popCreateSchema, type PopCreateValues } from "./pop-create-schema.js";
import { getDefaultClaimWindow, suggestLaunchpadSymbol } from "../../utils/launchpad-defaults.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { claimEndTimestamp, popEventAttributes, popEventIntent } from "../../utils/launchpad-actions.js";
import { uploadJsonToIpfs } from "../../utils/ipfs-upload.js";
import { useTransaction } from "../../utils/use-transaction.js";
import { useImageUpload } from "../../utils/use-image-upload.js";
import { useT } from "../../i18n/provider.js";

export function PopCreate({ aside }: { aside?: ReactNode }) {
  const t = useT();
  const app = useMedialaneApp();
  const walletAddress = app.walletAddress;
  const tx = useTransaction();
  const upload = useImageUpload();
  const [eventType, setEventType] = useState<PopEventType>("Conference");
  const [isPublic, setIsPublic] = useState(false);
  const [autoSymbol, setAutoSymbol] = useState("");

  const form = useForm<z.input<typeof popCreateSchema>, unknown, PopCreateValues>({
    resolver: zodResolver(popCreateSchema),
    defaultValues: { name: "", symbol: "", description: "", external_link: "", claimEndDate: "", claimEndTime: "23:59" },
  });
  const eventName = form.watch("name");

  useEffect(() => {
    const defaults = getDefaultClaimWindow();
    if (!form.getValues("claimEndDate")) {
      form.setValue("claimEndDate", defaults.claimEndDate, { shouldDirty: false });
      form.setValue("claimEndTime", defaults.claimEndTime, { shouldDirty: false });
    }
  }, [form]);

  useEffect(() => {
    const suggested = suggestLaunchpadSymbol(eventName);
    if (!suggested) return;
    const current = form.getValues("symbol");
    if (!current || current === autoSymbol) {
      form.setValue("symbol", suggested, { shouldDirty: false });
      setAutoSymbol(suggested);
    }
  }, [autoSymbol, eventName, form]);

  const handleAgain = () => {
    const defaults = getDefaultClaimWindow();
    tx.reset();
    form.reset({ name: "", symbol: "", claimEndDate: defaults.claimEndDate, claimEndTime: defaults.claimEndTime });
    upload.clear();
    setEventType("Conference");
    setIsPublic(false);
    setAutoSymbol("");
  };

  const onSubmit = (values: PopCreateValues) => {
    if (!upload.confirm()) return;
    if (!walletAddress) return;
    void tx.run(async (signer) => {
      await app.ensureSignedIn?.();
      const api = app.getClient().api;
      const baseUri = await uploadJsonToIpfs(api, {
        ...buildCollectionMetadata({
          name: values.name,
          description: values.description,
          image: upload.uri,
          externalLink: values.external_link,
          owner: walletAddress,
        }),
        attributes: popEventAttributes(eventType, isPublic),
      });
      await runIntentCalls(signer, () =>
        popEventIntent(api, {
          owner: walletAddress,
          name: values.name,
          symbol: values.symbol,
          baseUri,
          claimEndTimestamp: claimEndTimestamp(values.claimEndDate, values.claimEndTime),
        }),
      );
    });
  };

  return (
    <WalletRequired
      icon={Award}
      iconClassName="text-brand-blue"
      title={t("Secure an account to create a POP event")}
      description={t("Secure your account to create certificates.")}
    >
      <TransactionDialog tx={tx} title={t("Create POP event")} workingLabel={t("Creating the POP event…")} firstStepLabel={t("Saving details")}>
        <TransactionSuccess
          name={eventName || t("New event")}
          image={upload.preview}
          title={t("Event created")}
          description={t("Certificates are saved permanently.")}
          actions={[{ href: "/launchpad/pop", label: t("Back to POP launchpad") }, { label: t("Create another"), onClick: handleAgain }]}
        >
          <RewardEarned actionType="launch_launchpad" />
        </TransactionSuccess>
      </TransactionDialog>

      <ClaimRouteShell
        icon={<Award className="h-4 w-4 text-white" />}
        title={t("Create a POP event")}
        aside={
          <>
            <MedialaneCollectionCard
              image={upload.preview}
              name={eventName}
              collection={form.watch("symbol") || t("POP Event")}
              creator={walletAddress ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}` : undefined}
              creatorHref={walletAddress ? profileHref({ address: walletAddress }) : undefined}
            />
            {aside}
          </>
        }
      >
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <PopCreateFields
              walletAddress={walletAddress}
              form={form}
              eventType={eventType}
              isPublic={isPublic}
              upload={upload}
              isSubmitting={tx.phase !== "idle"}
              onSetEventType={setEventType}
              onSetPublic={setIsPublic}
            />
          </form>
        </Form>
      </ClaimRouteShell>
    </WalletRequired>
  );
}
