import type { ReactNode } from "react";
import Image from "../image.js";
import { useT } from "../../i18n/provider.js";

/** A short note that matters, on a soft brand color. */
export function FundingNote({ icon, tone = "blue", children }: { icon: ReactNode; tone?: "blue" | "orange"; children: ReactNode }) {
  return (
    <div className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium ${tone === "blue" ? "bg-brand-blue/[0.06] dark:bg-brand-blue/20" : "bg-brand-orange/15"}`}>
      <span className="shrink-0">{icon}</span>
      <p className="min-w-0 flex-1 leading-snug">{children}</p>
    </div>
  );
}

export function StarknetOnlyNote() {
  const t = useT();
  return <FundingNote icon={<Image src="/Starknet-icon.svg" alt="" width={22} height={22} />}>{t("Use Starknet only.")}</FundingNote>;
}
