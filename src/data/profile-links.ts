import { Globe, MessageCircle, Send, Twitter } from "lucide-react";
import { msg } from "../i18n/translate.js";

export const PROFILE_LINKS = [
  { key: "websiteUrl", label: msg("Website"), icon: Globe },
  { key: "twitterUrl", label: "X", icon: Twitter },
  { key: "discordUrl", label: "Discord", icon: MessageCircle },
  { key: "telegramUrl", label: "Telegram", icon: Send },
] as const;
