"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useT } from "../../i18n/provider.js";
import { Card, CardContent, CardDescription, CardTitle } from "../card.js";
import { IconTile } from "../icon-tile.js";
import { useRouter } from "../router.js";
import { SignInFlow, type SignInFlowProps } from "./sign-in-flow.js";

const CELEBRATION_MS = 1600;

/** Goes to `target` once done, after the celebration when there is one. */
function useRedirectWhenDone(target: string) {
  const router = useRouter();
  const [celebrated, setCelebrated] = useState<boolean | null>(null);

  useEffect(() => {
    if (celebrated === null) return;
    const timer = setTimeout(() => router.replace(target), celebrated ? CELEBRATION_MS : 0);
    return () => clearTimeout(timer);
  }, [celebrated, router, target]);

  return useCallback((result: { celebrated: boolean }) => setCelebrated(result.celebrated), []);
}

export interface AccountCardProps extends Omit<SignInFlowProps, "onDone" | "onStepChange"> {
  title: string;
  description?: string;
  redirectTo: string;
  onRestoring?: (restoring: boolean) => void;
}

/** The card for signing in or finishing an account. Goes to `redirectTo` when done. */
export function AccountCard({ title, description, redirectTo, onRestoring, ...flow }: AccountCardProps) {
  const t = useT();
  const onDone = useRedirectWhenDone(redirectTo);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    onRestoring?.(restoring);
  }, [restoring, onRestoring]);

  return (
    <Card className="w-full max-w-sm">
      <CardContent className="space-y-6 pt-6">
        <div className="flex flex-col items-center space-y-1.5 text-center">
          <IconTile className="mb-2">
            <ShieldCheck />
          </IconTile>
          <CardTitle>{restoring ? t("Welcome back") : title}</CardTitle>
          {description && !restoring ? <CardDescription>{description}</CardDescription> : null}
        </div>
        <SignInFlow {...flow} onStepChange={(step) => setRestoring(step === "restore")} onDone={onDone} />
      </CardContent>
    </Card>
  );
}
