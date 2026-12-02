"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "./button.js";
import { PageContainer } from "./page-container.js";
import { useMedialaneApp } from "./medialane-app.js";
import { useT } from "../i18n/provider.js";

type RequestState = "idle" | "sending" | "requested" | "failed";

export interface AddToMedialaneProps {
  contract: string;
  onIndexed?: () => void;
}

export function AddToMedialane({ contract, onIndexed }: AddToMedialaneProps) {
  const t = useT();
  const { getClient, ensureSignedIn } = useMedialaneApp();
  const [state, setState] = useState<RequestState>("idle");

  const request = async () => {
    setState("sending");
    try {
      await ensureSignedIn?.();
      const { status } = await getClient().api.collections.requestAdd(contract);
      if (status === "INDEXED") onIndexed?.();
      setState("requested");
    } catch {
      setState("failed");
    }
  };

  const label = state === "requested" ? t("Requested") : state === "failed" ? t("Try again") : t("Request");

  return (
    <PageContainer className="py-24">
      <div className="panel mx-auto flex max-w-sm flex-col items-center gap-5 p-10 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Plus className="h-6 w-6" />
        </span>
        <p className="text-xl font-bold">{t("Add to Medialane")}</p>
        <Button className="w-full" onClick={request} disabled={state === "sending" || state === "requested"}>
          {label}
        </Button>
      </div>
    </PageContainer>
  );
}
