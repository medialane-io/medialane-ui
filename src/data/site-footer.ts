import {
  Code,
  Coins,
  Database,
  DoorOpen,
  EyeOff,
  FileCog,
  Fingerprint,
  Gem,
  Globe,
  HandCoins,
  HeartHandshake,
  KeyRound,
  Landmark,
  Lock,
  Percent,
  Scale,
  ScanEye,
  ShieldCheck,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { msg } from "../i18n/translate.js";
import { NAV_ITEMS, type NavItemId } from "./nav-commands.js";
import { GitHubIcon, InstagramIcon, TelegramIcon, XIcon, YouTubeIcon, type SocialIcon } from "../components/social-icons.js";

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

export interface SiteFooterLink {
  label: string;
  href: string;
}

export interface SiteFooterLinkGroup {
  title: string;
  links: SiteFooterLink[];
}

export interface SiteFooterSocialLink {
  label: string;
  href: string;
  icon: SocialIcon;
}

export const SITE_FOOTER_TAGLINE = msg("Tokenization, IP protection, content licensing and monetization for creative work and data.");

export const SITE_FOOTER_FEATURE_GROUPS: SiteFooterFeatureGroup[] = [
  {
    title: msg("Programmable IP"),
    hue: "var(--brand-orange)",
    features: [
      { icon: FileCog, title: msg("Terms on every asset"), description: msg("License, AI policy and royalty are recorded onchain.") },
      { icon: Coins, title: msg("Creator royalties"), description: msg("The marketplace pays the creator's royalty from each sale.") },
      { icon: Zap, title: msg("Atomic settlement"), description: msg("Payment and ownership transfer settle in a single transaction.") },
      { icon: HeartHandshake, title: msg("Creator-first economy"), description: msg("Creators and owners receive 99% of each sale.") },
      { icon: HandCoins, title: msg("Creators Fund"), description: msg("The 1% platform fee goes to the Creators Fund.") },
    ],
  },
  {
    title: msg("Protection"),
    hue: "var(--brand-rose)",
    features: [
      { icon: Scale, title: msg("Berne Convention"), description: msg("Copyright protection applies in 181 countries.") },
      { icon: Landmark, title: msg("Protection compliance"), description: msg("Authorship and license are protected under international laws.") },
      { icon: Gem, title: msg("Permanent records"), description: msg("Assets are recorded onchain, with decentralized metadata.") },
      { icon: Globe, title: msg("Censorship resistance"), description: msg("Assets and ownership live on a public, decentralized network.") },
      { icon: Fingerprint, title: msg("Timestamped authorship"), description: msg("Each asset records its creator and when it was created.") },
    ],
  },
  {
    title: msg("Privacy and security"),
    hue: "var(--brand-purple)",
    features: [
      { icon: EyeOff, title: msg("Privacy by design"), description: msg("Profile details are optional and set by the owner.") },
      { icon: Wallet, title: msg("Self-custody wallet"), description: msg("Assets and payments stay in the owner's wallet.") },
      { icon: ScanEye, title: msg("Data minimization"), description: msg("Each service collects only the data it needs to work.") },
      { icon: KeyRound, title: msg("Stark cryptography"), description: msg("All transactions are secured onchain by mathematical proofs.") },
      { icon: ShieldCheck, title: msg("Zero-knowledge proofs"), description: msg("Information can be proven valid without revealing the data behind it.") },
    ],
  },
  {
    title: msg("Open protocol"),
    hue: "var(--brand-blue)",
    features: [
      { icon: DoorOpen, title: msg("Permissionless"), description: msg("The contracts accept any wallet, with no approval or sign-up.") },
      { icon: Percent, title: msg("Zero-fee protocols"), description: msg("The smart contracts charge no fees.") },
      { icon: Database, title: msg("Onchain as the source of truth"), description: msg("Everything reads directly onchain.") },
      { icon: Lock, title: msg("Immutable contracts"), description: msg("Contract code cannot be changed after deployment.") },
      { icon: Code, title: msg("Open source and auditable"), description: msg("The code is public under the MIT license and open to audit.") },
    ],
  },
];

/** The portal's menus, for business and developers. Its own pages are paths. */
export const PORTAL_FOOTER_LINK_GROUPS: SiteFooterLinkGroup[] = [
  {
    title: msg("Services"),
    links: [
      { label: msg("Tokenization"), href: "/tokenization" },
      { label: msg("IP protection"), href: "/ip-protection" },
      { label: msg("Content licensing"), href: "/licensing" },
      { label: msg("Monetization"), href: "/monetization" },
      { label: msg("Launchpad"), href: "/launchpad" },
      { label: msg("Global markets"), href: "/global-markets" },
      { label: msg("Data for AI training"), href: "/ai-data" },
    ],
  },
  {
    title: msg("Build"),
    links: [
      { label: msg("Developers"), href: "/developers" },
      { label: msg("AI agents"), href: "/agents" },
      { label: msg("API reference"), href: `${MEDIALANE_DOCS_URL}/dev/api` },
      { label: "SDK", href: `${MEDIALANE_DOCS_URL}/dev/sdk` },
      { label: msg("Documentation"), href: MEDIALANE_DOCS_URL },
      { label: msg("Pricing"), href: "/pricing" },
    ],
  },
  {
    title: "Medialane",
    links: [
      { label: msg("Open infrastructure"), href: "/infrastructure" },
      { label: "Medialane DAO", href: `${MEDIALANE_DOCS_URL}/dao` },
      { label: msg("Look up an asset"), href: "/lookup" },
      { label: msg("Contact"), href: "/contact" },
    ],
  },
];

type NavPageId = { [Id in NavItemId]: (typeof NAV_ITEMS)[Id] extends { href: string } ? Id : never }[NavItemId];

const navLinks = (ids: NavPageId[]): SiteFooterLink[] => ids.map((id) => ({ label: NAV_ITEMS[id].label, href: NAV_ITEMS[id].href }));

/** The menus of the creator launchpad and NFT marketplace (medialane.io and starknet), taken from their command menu. */
export const LAUNCHPAD_MARKETPLACE_FOOTER_LINK_GROUPS: SiteFooterLinkGroup[] = [
  { title: msg("Marketplace"), links: navLinks(["discover", "marketplace", "collections", "coins", "rewards", "airdrop"]) },
  { title: msg("Launchpad"), links: navLinks(["mint-ip-asset", "mint-editions", "create-collection", "nft-drop", "remix", "launch-coin"]) },
  { title: msg("Explore"), links: navLinks(["audio", "art", "video", "photography", "publications", "nft"]) },
  { title: msg("Account"), links: navLinks(["portfolio", "portfolio-assets", "portfolio-listings", "portfolio-offers", "portfolio-collections", "settings"]) },
];

/** The links beside the copyright on every site. */
export const SITE_FOOTER_LEGAL_LINKS: SiteFooterLink[] = [
  { label: msg("Terms"), href: MEDIALANE_TERMS_URL },
  { label: msg("Privacy"), href: MEDIALANE_PRIVACY_URL },
];

/** The creator launchpad and NFT marketplace add the documentation beside the legal links. */
export const LAUNCHPAD_MARKETPLACE_FOOTER_BOTTOM_LINKS: SiteFooterLink[] = [
  { label: msg("Documentation"), href: MEDIALANE_DOCS_URL },
  ...SITE_FOOTER_LEGAL_LINKS,
];

export const SITE_FOOTER_SOCIAL_LINKS: SiteFooterSocialLink[] = [
  { label: "X", href: "https://x.com/medialane_io", icon: XIcon },
  { label: "YouTube", href: "https://www.youtube.com/@MedialaneIO", icon: YouTubeIcon },
  { label: "Instagram", href: "https://www.instagram.com/medialane_io/", icon: InstagramIcon },
  { label: "Telegram", href: "https://t.me/IntegrityWeb", icon: TelegramIcon },
  { label: "GitHub", href: "https://github.com/medialane-io", icon: GitHubIcon },
];
