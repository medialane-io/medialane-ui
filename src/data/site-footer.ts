import {
  Code,
  Coins,
  Database,
  DoorOpen,
  EyeOff,
  FileCog,
  Fingerprint,
  Gem,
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

export const SITE_FOOTER_TAGLINE = msg("Tokenization, IP protection, content licensing and monetization.");

export const SITE_FOOTER_FEATURE_GROUPS: SiteFooterFeatureGroup[] = [
  {
    title: msg("Digital assets"),
    hue: "var(--brand-orange)",
    features: [
      { icon: FileCog, title: msg("Programmable terms"), description: msg("Each work carries its license, AI policy and royalty.") },
      { icon: Coins, title: msg("Creator royalties"), description: msg("Creators can set a royalty for resales on the Medialane marketplace.") },
      { icon: Zap, title: msg("Direct payment"), description: msg("The asset and the payment change hands together.") },
      { icon: Percent, title: msg("Clear fees"), description: msg("A 1% fee on monetization services in the Medialane apps.") },
    ],
  },
  {
    title: msg("IP protection"),
    hue: "var(--brand-rose)",
    features: [
      { icon: Scale, title: msg("Berne Convention"), description: msg("Copyright protection applies in 181 countries.") },
      { icon: Landmark, title: msg("International treaties"), description: msg("Medialane follows the Berne Convention and the WIPO Copyright Treaty.") },
      { icon: Gem, title: msg("Permanent records"), description: msg("The record of each work is fixed when it is registered.") },
      { icon: Fingerprint, title: msg("Timestamped authorship"), description: msg("Each asset records its creator and when it was created.") },
    ],
  },
  {
    title: msg("Privacy and security"),
    hue: "var(--brand-purple)",
    features: [
      { icon: EyeOff, title: msg("Privacy by design"), description: msg("Profile details are optional and set by the owner.") },
      { icon: Wallet, title: msg("Owner control"), description: msg("Assets and payments stay with the owner.") },
      { icon: ScanEye, title: msg("Data minimization"), description: msg("Each service collects only the data it needs to work.") },
      { icon: KeyRound, title: msg("Owner approval"), description: msg("The owner approves every action on their assets.") },
      { icon: ShieldCheck, title: msg("Public verification"), description: msg("Anyone can check the record of a work.") },
    ],
  },
  {
    title: msg("Open platform"),
    hue: "var(--brand-blue)",
    features: [
      { icon: DoorOpen, title: msg("Open access"), description: msg("People, companies and AI agents use the same services.") },
      { icon: Database, title: msg("One API"), description: msg("Medialane services are available through one API.") },
      { icon: Lock, title: msg("Published prices"), description: msg("Prices for the Launchpad and the API are public.") },
      { icon: Code, title: msg("Open source"), description: msg("The code of the main apps, the API and the SDK is public.") },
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
      { label: "Medialane DAO", href: `${MEDIALANE_DOCS_URL}/dao` },
      { label: msg("Look up an asset"), href: "/lookup" },
      { label: msg("Contact"), href: "/contact" },
      { label: msg("Terms"), href: MEDIALANE_TERMS_URL },
      { label: msg("Privacy"), href: MEDIALANE_PRIVACY_URL },
    ],
  },
];

type NavPageId = { [Id in NavItemId]: (typeof NAV_ITEMS)[Id] extends { href: string } ? Id : never }[NavItemId];

const navLinks = (ids: NavPageId[]): SiteFooterLink[] => ids.map((id) => ({ label: NAV_ITEMS[id].label, href: NAV_ITEMS[id].href }));

/** The menus of the creator launchpad and NFT marketplace (medialane.io and starknet), taken from their command menu, with the documentation under Explore and the legal pages under Account. */
export const LAUNCHPAD_MARKETPLACE_FOOTER_LINK_GROUPS: SiteFooterLinkGroup[] = [
  { title: msg("Platform"), links: navLinks(["discover", "marketplace", "collections", "coins", "rewards", "airdrop"]) },
  {
    title: msg("Launchpad"),
    links: navLinks([
      "mint-ip-asset", "mint-editions", "remix", "create-collection", "create-1155", "nft-drop",
      "launch-coin", "pop-create", "tickets-create", "club-create", "sponsorship-create",
    ]),
  },
  {
    title: msg("Explore"),
    links: [...navLinks(["audio", "art", "video", "photography", "publications", "nft"]), { label: msg("Documentation"), href: MEDIALANE_DOCS_URL }],
  },
  {
    title: msg("Account"),
    links: [
      ...navLinks(["portfolio", "portfolio-assets", "portfolio-listings", "portfolio-offers", "portfolio-collections", "settings"]),
      { label: msg("Terms"), href: MEDIALANE_TERMS_URL },
      { label: msg("Privacy"), href: MEDIALANE_PRIVACY_URL },
    ],
  },
];

export const SITE_FOOTER_SOCIAL_LINKS: SiteFooterSocialLink[] = [
  { label: "X", href: "https://x.com/medialane_io", icon: XIcon },
  { label: "YouTube", href: "https://www.youtube.com/@MedialaneIO", icon: YouTubeIcon },
  { label: "Instagram", href: "https://www.instagram.com/medialane_io/", icon: InstagramIcon },
  { label: "Telegram", href: "https://t.me/IntegrityWeb", icon: TelegramIcon },
  { label: "GitHub", href: "https://github.com/medialane-io", icon: GitHubIcon },
];
