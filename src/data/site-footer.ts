import {
  Code,
  Coins,
  DoorOpen,
  EyeOff,
  FileCog,
  Fingerprint,
  Gem,
  Globe,
  HandCoins,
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
import { GitHubIcon, InstagramIcon, TelegramIcon, XIcon, YouTubeIcon, type SocialIcon } from "../components/social-icons.js";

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
      { icon: HandCoins, title: msg("Creators Fund"), description: msg("The 1% platform fee goes to the Creators Fund.") },
    ],
  },
  {
    title: msg("Protection"),
    hue: "var(--brand-rose)",
    features: [
      { icon: Scale, title: msg("Berne Convention"), description: msg("Copyright protection applies in 181 countries.") },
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
      { icon: ShieldCheck, title: msg("Zero-knowledge proofs"), description: msg("Information can be proven valid without revealing the data behind it.") },
    ],
  },
  {
    title: msg("Open protocol"),
    hue: "var(--brand-blue)",
    features: [
      { icon: DoorOpen, title: msg("Permissionless"), description: msg("The contracts accept any wallet, with no approval or sign-up.") },
      { icon: Percent, title: msg("Zero-fee protocols"), description: msg("The smart contracts charge no fees.") },
      { icon: Lock, title: msg("Immutable contracts"), description: msg("Contract code cannot be changed after deployment.") },
      { icon: Code, title: msg("Open source and auditable"), description: msg("The code is public under the MIT license and open to audit.") },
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
      { label: msg("Monetization"), href: portal("/monetization") },
      { label: msg("Launchpad"), href: portal("/launchpad") },
      { label: msg("Global markets"), href: portal("/global-markets") },
      { label: msg("Data for AI training"), href: portal("/ai-data") },
    ],
  },
  {
    title: msg("Build"),
    links: [
      { label: msg("Developers"), href: portal("/developers") },
      { label: msg("AI agents"), href: portal("/agents") },
      { label: msg("API reference"), href: `${MEDIALANE_DOCS_URL}/dev/api` },
      { label: "SDK", href: `${MEDIALANE_DOCS_URL}/dev/sdk` },
      { label: msg("Documentation"), href: MEDIALANE_DOCS_URL },
      { label: msg("Pricing"), href: portal("/pricing") },
    ],
  },
  {
    title: "Medialane",
    links: [
      { label: msg("Open infrastructure"), href: portal("/infrastructure") },
      { label: "Medialane DAO", href: `${MEDIALANE_DOCS_URL}/dao` },
      { label: msg("Look up an asset"), href: portal("/lookup") },
      { label: msg("Contact"), href: portal("/contact") },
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
