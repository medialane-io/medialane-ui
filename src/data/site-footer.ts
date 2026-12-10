import {
  Bot,
  Code,
  Database,
  DoorOpen,
  EyeOff,
  FileCog,
  Gem,
  Globe,
  HandCoins,
  Lock,
  Percent,
  Scale,
  ScanEye,
  ShieldCheck,
  UserCheck,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { msg } from "../i18n/translate.js";

export const MEDIALANE_APP_URL = "https://medialane.io";
export const MEDIALANE_PORTAL_URL = "https://portal.medialane.io";
export const MEDIALANE_STARKNET_URL = "https://starknet.medialane.io";
export const MEDIALANE_DOCS_URL = "https://docs.medialane.io";
export const MEDIALANE_TERMS_URL = `${MEDIALANE_DOCS_URL}/guidelines/terms`;
export const MEDIALANE_PRIVACY_URL = `${MEDIALANE_DOCS_URL}/guidelines/privacy`;

export interface SiteFooterFeature {
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface SiteFooterFeatureGroup {
  title: string;
  hue: string;
  features: SiteFooterFeature[];
}

export interface SiteFooterLinkGroup {
  title: string;
  links: { label: string; href: string }[];
}

export const SITE_FOOTER_TAGLINE = msg("Tokenization, IP protection, content licensing and monetization for creative work and data.");

export const SITE_FOOTER_FEATURE_GROUPS: SiteFooterFeatureGroup[] = [
  {
    title: msg("Programmable IP"),
    hue: "var(--brand-orange)",
    features: [
      { icon: FileCog, title: msg("Terms on every asset"), description: msg("License, AI policy and royalty are recorded with each asset.") },
      { icon: Bot, title: msg("AI policy"), description: msg("Every asset states what AI systems may do with it.") },
      { icon: Zap, title: msg("Paid at the sale"), description: msg("Sales pay the owner in the same transaction.") },
      { icon: HandCoins, title: msg("Creators Fund"), description: msg("The 1% platform fee goes to the Creators Fund.") },
    ],
  },
  {
    title: msg("Protection"),
    hue: "var(--brand-rose)",
    features: [
      { icon: Scale, title: msg("Berne Convention"), description: msg("Copyright applies in 181 countries, and each asset records its authorship.") },
      { icon: Gem, title: msg("Permanent records"), description: msg("Assets are recorded on Starknet, with metadata on IPFS.") },
      { icon: Globe, title: msg("Public network"), description: msg("Assets and ownership live on a public, decentralized network.") },
      { icon: Database, title: msg("The chain as the record"), description: msg("The platform's data is built from the public chain.") },
    ],
  },
  {
    title: msg("Privacy and security"),
    hue: "var(--brand-purple)",
    features: [
      { icon: EyeOff, title: msg("Privacy by design"), description: msg("You choose what you share.") },
      { icon: UserCheck, title: msg("Your own wallet"), description: msg("Assets and payments stay in the owner's wallet.") },
      { icon: ScanEye, title: msg("Minimal personal data"), description: msg("The platform keeps as little personal data as it can.") },
      { icon: ShieldCheck, title: msg("STARK proofs"), description: msg("Every transaction is proven and verified on Ethereum.") },
    ],
  },
  {
    title: msg("Open protocol"),
    hue: "var(--brand-blue)",
    features: [
      { icon: DoorOpen, title: msg("Permissionless"), description: msg("Open to people and AI agents alike.") },
      { icon: Percent, title: msg("Fee-free contracts"), description: msg("The smart contracts charge no fees.") },
      { icon: Lock, title: msg("Fixed contracts"), description: msg("Once deployed, the rules stay as written.") },
      { icon: Code, title: msg("Open source"), description: msg("The code is public under the MIT license.") },
    ],
  },
];

const portal = (path: string) => `${MEDIALANE_PORTAL_URL}${path}`;

export const SITE_FOOTER_LINK_GROUPS: SiteFooterLinkGroup[] = [
  {
    title: msg("Services"),
    links: [
      { label: msg("Tokenization"), href: portal("/tokenization") },
      { label: msg("IP protection"), href: portal("/ip-protection") },
      { label: msg("Content licensing"), href: portal("/licensing") },
      { label: msg("Data for AI training"), href: portal("/ai-data") },
      { label: msg("Monetization"), href: portal("/monetization") },
      { label: msg("Global markets"), href: portal("/global-markets") },
      { label: msg("All services"), href: portal("/services") },
    ],
  },
  {
    title: msg("Launchpad"),
    links: [
      { label: msg("Data Tokenization"), href: portal("/launchpad/data-tokenization") },
      { label: msg("IP Ticketing"), href: portal("/launchpad/ip-ticketing") },
      { label: msg("Certificate Emission"), href: portal("/launchpad/certificate-emission") },
      { label: msg("All launchpads"), href: portal("/launchpad") },
    ],
  },
  {
    title: msg("Build"),
    links: [
      { label: msg("Developers"), href: portal("/developers") },
      { label: msg("AI agents"), href: portal("/agents") },
      { label: msg("Pricing"), href: portal("/pricing") },
      { label: msg("API reference"), href: `${MEDIALANE_DOCS_URL}/dev/api` },
      { label: "SDK", href: `${MEDIALANE_DOCS_URL}/dev/sdk` },
      { label: msg("Account"), href: portal("/account") },
    ],
  },
  {
    title: "Medialane",
    links: [
      { label: msg("Open infrastructure"), href: portal("/infrastructure") },
      { label: msg("Look up an asset"), href: portal("/lookup") },
      { label: msg("Contact"), href: portal("/contact") },
      { label: msg("Documentation"), href: MEDIALANE_DOCS_URL },
      { label: "Medialane DAO", href: `${MEDIALANE_DOCS_URL}/dao` },
      { label: "medialane.io", href: MEDIALANE_APP_URL },
    ],
  },
  {
    title: msg("Follow"),
    links: [
      { label: "X", href: "https://x.com/medialane_io" },
      { label: "YouTube", href: "https://www.youtube.com/@MedialaneIO" },
      { label: "Instagram", href: "https://www.instagram.com/medialane_io/" },
      { label: "Telegram", href: "https://t.me/IntegrityWeb" },
      { label: "GitHub", href: "https://github.com/medialane-io" },
    ],
  },
];
