import { BookOpen, Building, Camera, File, FileText, Film, Gem, Music, Palette, type LucideIcon } from "lucide-react";
import type { IPType } from "./ip.js";

export const IP_TYPE_ICONS: Record<IPType, LucideIcon> = {
  Audio: Music,
  Video: Film,
  Art: Palette,
  Photography: Camera,
  NFT: Gem,
  RWA: Building,
  Posts: FileText,
  Publications: BookOpen,
  Documents: File,
};
