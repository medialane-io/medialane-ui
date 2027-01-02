"use client";

import {
  ArrowLeftRight, Award, CalendarDays, Coins, EyeOff, FileCheck, Handshake, KeyRound, Layers, LayoutGrid, Link2, Lock, Plus, Scale, Share2,
  ShieldCheck, Sparkles, Ticket, TrendingUp, UserCircle, Users, Wallet, AtSign,
} from "lucide-react";
import { ClaimRail, type ClaimRailProps } from "./claim-rail.js";
import { useT } from "../i18n/provider.js";
import { msg } from "../i18n/translate.js";

const NFT_TITLE = msg("What the NFT includes");
const LICENSE = { icon: Scale, title: msg("License"), desc: msg("Sets commercial use, adaptations, credit and use by AI.") };
const AUTHORSHIP = { icon: FileCheck, title: msg("Authorship"), desc: msg("A permanent record of the creator and creation date.") };
const SHARE_PAGE = { icon: LayoutGrid, title: msg("A page to share"), desc: msg("Every NFT in the collection in one place.") };
const COLLECTION_STEPS = [msg("Add a cover, name and short code"), msg("Create the collection")];

const ASIDES = {
  asset: {
    title: NFT_TITLE,
    included: [
      { icon: Sparkles, title: msg("Ownership"), desc: msg("Kept in the creator's account until sold or transferred.") },
      LICENSE,
      AUTHORSHIP,
    ],
    steps: [msg("Choose a collection and describe the work"), msg("Choose the license and royalty"), msg("Create the NFT and see it in the portfolio")],
  },
  mintEdition: {
    title: NFT_TITLE,
    included: [
      { icon: Layers, title: msg("Copies"), desc: msg("Choose how many to create.") },
      LICENSE,
      AUTHORSHIP,
    ],
    steps: [msg("Describe the work and add a cover image"), msg("Choose the copies, license and royalty"), msg("Create the edition and see it in the portfolio")],
  },
  collection: {
    included: [
      { icon: Layers, title: msg("A home for the NFTs"), desc: msg("A cover, name and description bring it together.") },
      SHARE_PAGE,
      { icon: ShieldCheck, title: msg("Managed by the creator"), desc: msg("Only the creator can add NFTs to it.") },
    ],
    steps: [...COLLECTION_STEPS, msg("Add NFTs to it at any time")],
  },
  editions: {
    included: [
      { icon: Layers, title: msg("Copies"), desc: msg("Choose how many for each NFT.") },
      SHARE_PAGE,
      { icon: ShieldCheck, title: msg("Managed by the creator"), desc: msg("Only the creator can add NFTs to it.") },
    ],
    steps: [...COLLECTION_STEPS, msg("Create Limited Edition NFTs in it")],
  },
  club: {
    included: [
      { icon: Users, title: msg("Membership tiers"), desc: msg("Add new tiers at any time.") },
      { icon: ArrowLeftRight, title: msg("Cards members can trade"), desc: msg("Members can sell or send their cards.") },
      { icon: ShieldCheck, title: msg("Managed by the creator"), desc: msg("Only the creator can add membership cards.") },
    ],
    steps: [msg("Create the club"), msg("Add membership tiers"), msg("Sell the cards on the marketplace")],
  },
  tickets: {
    included: [
      { icon: Ticket, title: msg("Ticket types"), desc: msg("Add one for each event or seating level.") },
      { icon: CalendarDays, title: msg("Validity dates"), desc: msg("Choose when each ticket is valid.") },
      { icon: Wallet, title: msg("Held by the audience"), desc: msg("Tickets stay in each holder's account.") },
    ],
    steps: [msg("Create the ticket collection"), msg("Add the ticket types"), msg("Sell or send the tickets")],
  },
  pop: {
    included: [
      { icon: Award, title: msg("Stays with its holder"), desc: msg("Each certificate is permanently tied to one account.") },
      { icon: Users, title: msg("One per participant"), desc: msg("Each participant on the list claims one.") },
      { icon: Share2, title: msg("Links to share"), desc: msg("Participants claim through their link.") },
    ],
    steps: [msg("Add the event details"), msg("Publish the participant list"), msg("Share the claim links")],
  },
  passport: {
    included: [
      { icon: Award, title: msg("Stays with its holder"), desc: msg("Passports can't be sold or sent.") },
      { icon: Users, title: msg("See who completes it"), desc: msg("Use the list for a drop, a club or a gift.") },
    ],
    steps: [msg("Choose the collections"), msg("Set the goal"), msg("Share the passport")],
  },
  coin: {
    included: [
      { icon: ShieldCheck, title: msg("Fixed supply forever"), desc: msg("No more can ever be created.") },
      { icon: Wallet, title: msg("Purchased at market price"), desc: msg("Creator buy capped at 10%.") },
      { icon: KeyRound, title: msg("Ownership renounced"), desc: msg("Renounced automatically at launch.") },
      { icon: ArrowLeftRight, title: msg("Choice of pair"), desc: msg("Pick any supported coin.") },
      { icon: Lock, title: msg("Locked liquidity"), desc: msg("Locked forever, and fees stay collectible.") },
    ],
    steps: [msg("Add a name, symbol and image"), msg("Set the supply, price and creator share"), msg("Launch and trade")],
  },
  sponsorship: {
    included: [
      { icon: Handshake, title: msg("Paid directly"), desc: msg("Funds go from the sponsor to the author.") },
      { icon: FileCheck, title: msg("A license in return"), desc: msg("The sponsor receives it on the agreed terms.") },
      { icon: Plus, title: msg("Start from either side"), desc: msg("Offer an NFT or propose to sponsor another.") },
    ],
    steps: [msg("Choose the NFT and set the terms"), msg("The other side responds"), msg("License and payment settle together")],
  },
  subscription: {
    included: [
      { icon: EyeOff, title: msg("Private income"), desc: msg("Payments go through a private balance.") },
      { icon: Wallet, title: msg("Paid directly"), desc: msg("Medialane never holds the money.") },
      { icon: Users, title: msg("One thing stays public"), desc: msg("How many people paid the address, not who or how much.") },
    ],
    steps: [msg("Set a price and add the content link"), msg("Share the page"), msg("Send each subscriber their link")],
  },
  claimCollectionName: {
    included: [
      { icon: Link2, title: msg("A short web address"), desc: msg("Like medialane.io/collection/name.") },
      { icon: LayoutGrid, title: msg("Opens your collection"), desc: msg("Visitors land on its page.") },
    ],
    steps: [msg("Pick a collection"), msg("Choose a name"), msg("Live after review")],
  },
  claimMemecoin: {
    included: [
      { icon: Coins, title: msg("Listed on the Coins page"), desc: msg("Where people find and trade coins.") },
      { icon: UserCircle, title: msg("On the creator profile"), desc: msg("Shown with the creator's NFTs.") },
      { icon: TrendingUp, title: msg("Linked to the account"), desc: msg("Claiming only links the coin to the account.") },
    ],
    steps: [msg("Paste the coin contract address"), msg("Ownership check on Starknet"), msg("Live once confirmed")],
  },
  claimUsername: {
    included: [
      { icon: AtSign, title: msg("A creator address"), desc: msg("Like medialane.io/creator/name.") },
      { icon: UserCircle, title: msg("One public profile"), desc: msg("Every creation in one place.") },
    ],
    steps: [msg("Pick a username"), msg("Availability check"), msg("Active after DAO review")],
  },
} satisfies Record<string, ClaimRailProps>;

export type PageAsideKind = keyof typeof ASIDES;

export const PAGE_ASIDE_KINDS = Object.keys(ASIDES) as PageAsideKind[];

export function PageAside({ kind }: { kind: PageAsideKind }) {
  const t = useT();
  const { title, included = [], steps }: ClaimRailProps = ASIDES[kind];
  return (
    <ClaimRail
      title={title && t(title)}
      included={included.map((item) => ({ ...item, title: t(item.title), desc: t(item.desc) }))}
      steps={steps.map((step) => t(step))}
    />
  );
}
