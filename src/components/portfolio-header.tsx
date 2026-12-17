"use client";

import type { ReactNode } from "react";
import { PageHeader } from "./page-header.js";
import { AddressDisplay } from "./address-display.js";

export interface PortfolioHeaderProps {
  address: string;
  label?: string;
  trailing?: ReactNode;
  className?: string;
}

export function PortfolioHeader({ address, label = "Portfolio", trailing, className }: PortfolioHeaderProps) {
  return (
    <PageHeader
      title={label}
      className={className}
      action={
        <div className="flex items-center gap-3">
          <AddressDisplay address={address} chars={4} className="text-xs text-muted-foreground" />
          {trailing}
        </div>
      }
    />
  );
}
