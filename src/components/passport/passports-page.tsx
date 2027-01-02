"use client";

import { useState } from "react";
import { BookMarked, Plus, Settings } from "lucide-react";
import { passportHref, type ApiPassport } from "@medialane/sdk";
import { Button } from "../button.js";
import { EmptyOrError } from "../empty-or-error.js";
import { Input } from "../input.js";
import Link from "../link.js";
import { useMedialaneApp } from "../medialane-app.js";
import { PageContainer } from "../page-container.js";
import { PageHeader } from "../page-header.js";
import { SignInPrompt } from "../sign-in-prompt.js";
import { Skeleton } from "../skeleton.js";
import { PassportCover } from "./passport-cover.js";
import { PassportProgress } from "./passport-collections.js";
import { useDebouncedValue } from "../../utils/use-debounced-value.js";
import { passportAvailable } from "../../utils/passport-available.js";
import { useCreatedPassports, useFindPassports, useHeldPassports, usePassportProgress } from "../../utils/use-passports.js";
import { useT } from "../../i18n/provider.js";

const GRID = "grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4";

function GridSkeleton() {
  return <div className={GRID}>{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[5/7] rounded-2xl" />)}</div>;
}

function PassportLink({ passport }: { passport: ApiPassport }) {
  const t = useT();
  const name = passport.name || t("Passport");
  return (
    <Link href={passportHref(passport.contractAddress)} aria-label={name} className="block rounded-2xl transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[.98]">
      <PassportCover image={passport.image} name={name} />
    </Link>
  );
}

function HeldProgress({ passport, address }: { passport: ApiPassport; address: string }) {
  const held = usePassportProgress(passport.contractAddress, address);
  return held === null ? null : <PassportProgress held={held} goal={passport.goal} complete={held >= passport.goal} />;
}

/** The passports a person has, each with their progress. */
export function HeldPassports({ address }: { address: string }) {
  const t = useT();
  const { passports, isLoading, error, mutate } = useHeldPassports(address);
  return (
    <EmptyOrError
      isLoading={isLoading}
      isEmpty={passports.length === 0}
      error={error}
      onRetry={() => void mutate()}
      skeletonNode={<GridSkeleton />}
      emptyTitle={t("No passports yet")}
      emptyDescription={t("Open a passport's link to get it.")}
      emptyIcon={<BookMarked />}
    >
    <ul className={GRID}>
      {passports.map((passport) => (
        <li key={passport.contractAddress} className="space-y-3">
          <PassportLink passport={passport} />
          <HeldProgress passport={passport} address={address} />
        </li>
      ))}
    </ul>
    </EmptyOrError>
  );
}

/** Finds a passport by its name, its address or its link. */
export function FindPassports() {
  const t = useT();
  const [text, setText] = useState("");
  const { passports, isLoading, error, mutate } = useFindPassports(useDebouncedValue(text, 300));
  return (
    <div className="space-y-7">
      <Input
        type="search"
        aria-label={t("Find a passport")}
        placeholder={t("Name or link")}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-12"
      />
      <EmptyOrError
        isLoading={isLoading}
        isEmpty={passports.length === 0}
        error={error}
        onRetry={() => void mutate()}
        skeletonNode={<GridSkeleton />}
        emptyTitle={t("No passport found")}
        emptyDescription={t("Check the name, or open the passport's link.")}
        emptyIcon={<BookMarked />}
      >
        <ul className={GRID}>
          {passports.map((passport) => (
            <li key={passport.contractAddress} className="space-y-3">
              <PassportLink passport={passport} />
              <p className="text-sm text-muted-foreground">{t.plural("{count} collection", "{count} collections", passport.collections.length)}</p>
            </li>
          ))}
        </ul>
      </EmptyOrError>
    </div>
  );
}

/** The passports a person created, on the Launchpad. */
export function PassportsPage() {
  const t = useT();
  const { walletAddress, walletLoading } = useMedialaneApp();
  const { passports, isLoading } = useCreatedPassports(walletAddress);
  const create = passportAvailable() && (
    <Button asChild size="sm"><Link href="/launchpad/passport/create"><Plus className="mr-1.5 h-3.5 w-3.5" />{t("Create a passport")}</Link></Button>
  );

  return (
    <PageContainer variant="narrow" className="space-y-8">
      <PageHeader icon={<BookMarked />} title={t("NFT Passport")} subtitle={t("Bring any NFT collections together and set a goal to reach.")} action={create || undefined} />
      {!walletAddress ? (
        walletLoading ? <GridSkeleton /> : <SignInPrompt icon={<BookMarked className="h-10 w-10 text-muted-foreground/20" />} title={t("Sign in to see the passports you created")} />
      ) : isLoading ? (
        <GridSkeleton />
      ) : passports.length === 0 ? (
        <div className="panel space-y-3 p-12 text-center">
          <p className="text-sm text-muted-foreground">{passportAvailable() ? t("You have not created a passport yet.") : t("Passports are not open yet.")}</p>
        </div>
      ) : (
        <ul className={GRID}>
          {passports.map((passport) => (
            <li key={passport.contractAddress} className="space-y-3">
              <PassportLink passport={passport} />
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">{t.plural("{count} person", "{count} people", passport.holders)}</p>
                <Button asChild variant="soft" size="sm"><Link href={`/launchpad/passport/${passport.contractAddress}/manage`}><Settings className="mr-1 h-3.5 w-3.5" />{t("Manage")}</Link></Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
