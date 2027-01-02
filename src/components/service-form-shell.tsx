import type { ReactNode } from "react";
import { PageContainer } from "./page-container.js";
import { PageHeader } from "./page-header.js";

export interface ServiceFormShellProps {

  icon: ReactNode;
  title: string;
  subtitle?: string;

  headerAccessory?: ReactNode;

  backSlot?: ReactNode;

  aside?: ReactNode;

  aboveForm?: ReactNode;

  children: ReactNode;
}

export function ServiceFormShell({ icon, title, subtitle, headerAccessory, backSlot, aside, aboveForm, children }: ServiceFormShellProps) {
  const header = <PageHeader large back={backSlot} icon={icon} title={title} subtitle={subtitle}>{headerAccessory}</PageHeader>;

  return (
    <PageContainer variant="narrow" className={aside ? "pb-20 [--field-h:3.5rem]" : "max-w-3xl pb-20 [--field-h:3.5rem]"}>
      {aside ? (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-start lg:gap-12">
          <div className="min-w-0 space-y-10">
            {header}
            {aboveForm}
            {children}
          </div>
          <div className="min-w-0 space-y-4">{aside}</div>
        </div>
      ) : (
        <div className="space-y-10">
          {header}
          {children}
        </div>
      )}
    </PageContainer>
  );
}
