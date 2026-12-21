"use client";

import Link from "../link.js";
import { Button } from "../button.js";
import { PageHeader } from "../page-header.js";
import { SectionHeading } from "../section-heading.js";
import { Skeleton } from "../skeleton.js";
import { useMedialaneApp } from "../medialane-app.js";
import { useRewards, useRewardsConfig } from "../../utils/use-rewards.js";
import { LevelBadge } from "./level-badge.js";
import { LevelUpCelebration } from "./level-up-celebration.js";
import { useRewardsCelebrations } from "./use-rewards-celebrations.js";
import { LeaderboardPanel } from "./leaderboard-panel.js";
import {
  Gift,
  ExternalLink,
  Palette,
  Layers,
  Tag,
  Handshake,
  ShoppingBag,
  Rocket,
  UserRoundCheck,
  Ticket,
  MessageSquare,
  type LucideIcon,
  Coins,
} from "lucide-react";
import { useT } from "../../i18n/provider.js";
import { msg } from "../../i18n/translate.js";
import { useFormat } from "../../i18n/use-format.js";
import { IconTile } from "../icon-tile.js";

export const REWARD_ACTION_LABELS: Record<string, string> = {
  mint_asset: msg("Create NFTs"),
  create_collection: msg("Create collections"),
  launch_launchpad: msg("Launch NFT Drops and POPs"),
  list_asset: msg("Sell assets"),
  buy_asset: msg("Buy assets"),
  make_offer: msg("Make offers"),
  offer_accepted_seller: msg("Offers accepted (sold)"),
  offer_accepted_buyer: msg("Offers accepted (bought)"),
  claim_pop: msg("POP claims"),
  claim_drop: msg("NFT Drop claims"),
  comment: msg("On-chain comments"),
  create_ticket_collection: msg("Ticketed events created"),
  buy_ticket: msg("Tickets received"),
  create_club: msg("Clubs started"),
  join_club: msg("Clubs joined"),
  create_sponsorship_offer: msg("Sponsorships opened"),
  place_sponsorship_bid: msg("Sponsorship bids"),
  sponsorship_licensed_sponsor: msg("Sponsorships secured (sponsor)"),
  sponsorship_licensed_author: msg("Sponsorships secured (creator)"),
  launch_coin: msg("Coins launched"),
};

const EARN_GROUPS: {
  title: string;
  textClass: string;
  items: { label: string; href: string; Icon: LucideIcon }[];
}[] = [
  {
    title: msg("Create"),
    textClass: "text-brand-purple",
    items: [
      { label: msg("Create NFT Collection"), href: "/launchpad/single-editions/collection", Icon: Layers },
      { label: msg("Create an NFT"), href: "/launchpad/single-editions", Icon: Palette },
      { label: msg("Launch an NFT Drop or POP"), href: "/launchpad", Icon: Rocket },
      { label: msg("Launch a coin"), href: "/launchpad/coin/create", Icon: Coins },
    ],
  },
  {
    title: msg("Collect"),
    textClass: "text-brand-blue",
    items: [
      { label: msg("Collect an asset"), href: "/marketplace", Icon: ShoppingBag },
      { label: msg("Make an offer"), href: "/marketplace", Icon: Handshake },
      { label: msg("Sell an asset"), href: "/portfolio/assets", Icon: Tag },
      { label: msg("Get an event ticket"), href: "/launchpad", Icon: Ticket },
    ],
  },
  {
    title: msg("Connect"),
    textClass: "text-brand-rose",
    items: [
      { label: msg("Start or join a club"), href: "/launchpad", Icon: UserRoundCheck },
      { label: msg("Open a sponsorship"), href: "/launchpad", Icon: Handshake },
      { label: msg("Join the conversation"), href: "/marketplace", Icon: MessageSquare },
    ],
  },
];

function SignInButton() {
  const t = useT();
  const { onRequireWallet, connectLabel } = useMedialaneApp();
  return (
    <Button size="lg" className="w-full rounded-full px-7" onClick={onRequireWallet}>
      {connectLabel ?? t("Sign in")}
    </Button>
  );
}

function StatusPanel({ address }: { address: string | null | undefined }) {
  const intl = useFormat();
  const t = useT();
  const { data: rewards, isLoading } = useRewards(address);
  const { data: config } = useRewardsConfig();

  if (!address) {
    return (
      <div className="shrink-0 rounded-2xl bg-brand-orange/10 p-6 space-y-3 sm:max-w-xs">
        <p className="text-sm text-foreground/70 font-medium">{t("Sign in to see your score.")}</p>
        <SignInButton />
      </div>
    );
  }

  if (isLoading || !rewards || !config) {
    return <Skeleton className="h-40 w-full sm:w-80 rounded-2xl shrink-0" />;
  }

  const levelXp = config.levels.find((l) => l.level === rewards.currentLevel)?.xpRequired ?? 0;
  const nextLevelXp = rewards.nextLevel?.xpRequired ?? null;
  const hasXp = rewards.totalXp > 0;
  const pct = nextLevelXp ? Math.min(100, Math.round(((rewards.totalXp - levelXp) / (nextLevelXp - levelXp)) * 100)) : 100;

  return (
    <div className="shrink-0 rounded-2xl bg-brand-orange/10 p-6 sm:min-w-[300px]">
      <p className="text-6xl font-black tabular-nums leading-none tracking-tight">
        {intl.number(rewards.totalXp)}
      </p>
      <p className="text-xs font-bold uppercase tracking-widest text-foreground/40 mt-1.5">{t("XP earned")}</p>

      <div className="mt-4 flex items-center gap-2">
        <LevelBadge level={rewards.currentLevel} name={rewards.currentLevelName} badgeColor={rewards.badgeColor} size="md" />
      </div>
      {!hasXp && (
        <p className="text-sm text-foreground/60 font-medium mt-2">{t("Create or collect to start.")}</p>
      )}
      {rewards.nextLevel && (
        <div className="mt-3 space-y-1.5">
          <div className="h-2 w-full rounded-full bg-foreground/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full bg-brand-orange transition-[width]"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-sm font-semibold text-foreground/60">
            {t.rich("{value} XP to {name}", { value: intl.number((nextLevelXp! - rewards.totalXp)), name: rewards.nextLevel.name })}
          </p>
        </div>
      )}
    </div>
  );
}

function PersonalPanel({ address }: { address: string | null | undefined }) {
  const intl = useFormat();
  const t = useT();
  const { data: rewards } = useRewards(address);
  const { data: config } = useRewardsConfig();

  const actionLabel = (type: string) =>
    config?.actions.find((a) => a.type === type)?.label ?? REWARD_ACTION_LABELS[type] ?? type;

  if (!address || !rewards || Object.keys(rewards.breakdown).length === 0) return null;

  return (
    <section className="space-y-5">
      <SectionHeading title={t("Your breakdown")} />
      <div className="divide-y divide-foreground/[0.06]">
        {Object.entries(rewards.breakdown)
          .sort(([, a], [, b]) => b - a)
          .map(([action, xp]) => (
            <div key={action} className="flex items-center justify-between py-3.5">
              <span className="text-base font-medium text-foreground/70">{actionLabel(action)}</span>
              <span className="text-lg font-black tabular-nums">+{intl.number(xp)}</span>
            </div>
          ))}
      </div>
    </section>
  );
}

function CommunityPanel({ address }: { address: string | null | undefined }) {
  const t = useT();
  return (
    <section className="space-y-5">
      <SectionHeading title={t("Community")} subtitle={t("Real members already earning XP.")} />
      <LeaderboardPanel myAddress={address} showHeading={false} limit={12} />
    </section>
  );
}

function EarnMorePanel() {
  const t = useT();
  return (
    <section className="space-y-6">
      <SectionHeading title={t("Ways to earn")} />
      {EARN_GROUPS.map((group) => (
        <div key={group.title} className="space-y-3">
          <p className={`text-sm font-black uppercase tracking-wide ${group.textClass}`}>{t(group.title)}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {group.items.map(({ label, href, Icon }) => (
              <Link
                key={href + label}
                href={href}
                className="group flex flex-col gap-3 rounded-2xl bg-foreground/[0.04] hover:bg-foreground/[0.07] p-4 transition-colors"
              >
                <IconTile>
                  <Icon />
                </IconTile>
                <span className="text-sm font-bold leading-snug text-foreground">{t(label)}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function CreatorsFundCard() {
  const t = useT();
  return (
    <section className="relative overflow-hidden rounded-2xl bg-brand-orange p-8 text-white">

      <div className="relative space-y-6">
        <h2 className="text-3xl font-black tracking-tight leading-none">
          {t("Creator's Fund")}
        </h2>

        <p className="text-base font-medium text-white/90 leading-relaxed max-w-sm">
          {t("Part of Medialane revenue is airdropped by XP.")}
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link
            href="/airdrop"
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-black text-brand-orange hover:bg-white/90 transition-colors"
          >
            <Gift className="h-4 w-4" />
            {t("How the fund works")}
          </Link>
          <a
            href="https://medialane.org/creators-fund"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-white/90 hover:text-white transition-colors"
          >
            {t("Watch the wallet")}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

export function RewardsDashboard() {
  const t = useT();
  const { walletAddress: address } = useMedialaneApp();
  const { data: rewards } = useRewards(address);
  const { leveledUpTo, dismiss } = useRewardsCelebrations(address, rewards ?? null);

  return (
    <div className="space-y-14">
      {leveledUpTo !== null && rewards && (
        <LevelUpCelebration
          level={leveledUpTo}
          name={rewards.currentLevelName}
          badgeColor={rewards.badgeColor}
          onDismiss={dismiss}
        />
      )}

      <PageHeader
        title={`${t("Community")} ${t("Rewards")}`}
        subtitle={
          <>
            {t("Every action earns XP toward the Creator's Fund.")}{" "}
            <Link href="/journey" className="text-foreground underline underline-offset-2 hover:text-primary transition-colors">
              {t("See the full system")}
            </Link>
            .
          </>
        }
        action={<StatusPanel address={address} />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-start">

        <div className="lg:col-span-7 space-y-14">
          <CommunityPanel address={address} />
          <PersonalPanel address={address} />
        </div>

        <div className="lg:col-span-5 space-y-10">
          <EarnMorePanel />
          <CreatorsFundCard />
        </div>
      </div>
    </div>
  );
}
