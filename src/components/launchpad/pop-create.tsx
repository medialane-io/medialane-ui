"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Award } from "lucide-react";
import { accountPageUrl, buildCollectionMetadata } from "@medialane/sdk";
import { Form } from "../form.js";
import { PopCreateFields, type PopEventType } from "./pop-create-fields.js";
import { popCreateSchema, type PopCreateValues } from "./pop-create-schema.js";
import { getDefaultClaimWindow, suggestLaunchpadSymbol } from "../../utils/launchpad-defaults.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { claimEndTimestamp, popEventAttributes, popEventIntent } from "../../utils/launchpad-actions.js";
import { uploadJsonToIpfs } from "../../utils/ipfs-upload.js";
import { useSuggestion } from "../../utils/use-suggestion.js";
import { useT } from "../../i18n/provider.js";
import { useCreate } from "../../utils/use-create.js";
import { CreatePage } from "./create-page.js";

export function PopCreate({ aside }: { aside?: ReactNode }) {
  const t = useT();
  const flow = useCreate();
  const { owner: walletAddress, create, reset, upload } = flow;
  const [eventType, setEventType] = useState<PopEventType>("Conference");
  const [isPublic, setIsPublic] = useState(false);

  const form = useForm<z.input<typeof popCreateSchema>, unknown, PopCreateValues>({
    resolver: zodResolver(popCreateSchema),
    defaultValues: { name: "", symbol: "", description: "", link: "", claimEndDate: "", claimEndTime: "23:59" },
  });
  const eventName = form.watch("name");

  useEffect(() => {
    const defaults = getDefaultClaimWindow();
    if (!form.getValues("claimEndDate")) {
      form.setValue("claimEndDate", defaults.claimEndDate, { shouldDirty: false });
      form.setValue("claimEndTime", defaults.claimEndTime, { shouldDirty: false });
    }
  }, [form]);

  const accountLink = walletAddress ? accountPageUrl(walletAddress) : "";
  useSuggestion(form.watch("link"), accountLink, (link) => form.setValue("link", link));
  useSuggestion(form.watch("symbol"), suggestLaunchpadSymbol(eventName), (symbol) => form.setValue("symbol", symbol));

  const handleAgain = () => {
    const defaults = getDefaultClaimWindow();
    reset();
    form.reset({ name: "", symbol: "", description: "", link: accountLink, claimEndDate: defaults.claimEndDate, claimEndTime: defaults.claimEndTime });
    setEventType("Conference");
    setIsPublic(false);
  };

  const onSubmit = (values: PopCreateValues) => {
    create(async ({ signer, client, api, owner }) => {
      const baseUri = await uploadJsonToIpfs(api, {
        ...buildCollectionMetadata({
          name: values.name,
          description: values.description,
          image: upload.uri,
          externalLink: values.link,
          owner,
        }),
        attributes: popEventAttributes(eventType, isPublic),
      });
      await runIntentCalls(signer, () =>
        popEventIntent(client, {
          owner,
          name: values.name,
          symbol: values.symbol,
          baseUri,
          claimEndTimestamp: claimEndTimestamp(values.claimEndDate, values.claimEndTime),
        }),
      );
    });
  };

  return (
    <CreatePage
      flow={flow}
      icon={Award}
      iconClass="text-brand-blue"
      signedOut={{ title: t("Secure an account to create a POP event"), description: t("Secure your account to create certificates.") }}
      title={t("Create a POP event")}
      dialog={{ title: t("Create POP event"), workingLabel: t("Creating the POP event…"), firstStepLabel: t("Saving details") }}
      success={{
        name: eventName || t("New event"),
        title: t("Event created"),
        description: t("Certificates are saved permanently."),
        reward: "launch_launchpad",
        actions: [{ href: "/launchpad/pop", label: t("Back to POP launchpad") }, { label: t("Create another"), onClick: handleAgain }],
      }}
      card={{ name: eventName, collection: form.watch("symbol") || t("POP Event") }}
      aside={aside}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <PopCreateFields
            form={form}
            eventType={eventType}
            isPublic={isPublic}
            upload={upload}
            busy={flow.busy}
            onSetEventType={setEventType}
            onSetPublic={setIsPublic}
          />
        </form>
      </Form>
    </CreatePage>
  );
}
