"use client";

import type { ReactNode } from "react";
import { BackButton } from "./back-button.js";
import { useWalletNavigation } from "./navigation.js";

/** A wallet screen with a way back. `onBack` replaces going to the previous screen. */
export function WalletScreen({ title, onBack, children }: { title?: ReactNode; onBack?: () => void; children: ReactNode }) {
  const { back } = useWalletNavigation();
  return (
    <main className="flex flex-col gap-6 px-5 pb-8 pt-2">
      <div className="flex items-center gap-3 pr-16">
        <BackButton onBack={onBack ?? back} />
        {typeof title === "string" ? (
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">{title}</h1>
        ) : (
          title
        )}
      </div>
      {children}
    </main>
  );
}
