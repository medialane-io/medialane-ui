"use client";

import { useMemo } from "react";
import { getService } from "@medialane/sdk";
import { PageContainer } from "./page-container.js";
import { PageHeader } from "./page-header.js";
import { LaunchpadGroupedSections, LAUNCHPAD_ROUTE_OVERRIDES, selectLaunchpadServices, useLaunchpadFilter, type ServiceOverrides } from "./launchpad-services.js";
import { LAUNCHPAD_SERVICE_GROUPS, type ServiceDefinition } from "../data/launchpad-services.js";
import { LaunchpadFilterBar } from "./launchpad-filter-bar.js";
import { useMedialaneApp } from "./medialane-app.js";
import { useCollectionsByOwner } from "../utils/use-collections.js";
import { useT } from "../i18n/provider.js";

export interface LaunchpadPageProps {
  hideGroups?: string[];
  excludeKeys?: string[];
  /** Services only this app offers, such as `PRIVATE_SUBSCRIPTIONS`. */
  extraServices?: ServiceDefinition[];
}

export function LaunchpadPage({ hideGroups = [], excludeKeys, extraServices }: LaunchpadPageProps) {
  const t = useT();
  const { walletAddress } = useMedialaneApp();
  const filter = useLaunchpadFilter();
  const { collections } = useCollectionsByOwner(walletAddress);

  const overrides = useMemo<ServiceOverrides>(() => {
    const nftCount = collections.filter((c) => getService(c.service)?.id === "mip-erc721").length;
    const editionsCount = collections.filter((c) => c.standard === "ERC1155").length;
    const withMeta = (key: string, count: number): ServiceOverrides =>
      count > 0 ? { [key]: { ...LAUNCHPAD_ROUTE_OVERRIDES[key], meta: t.plural("{count} collection", "{count} collections", count) } } : {};
    return { ...LAUNCHPAD_ROUTE_OVERRIDES, ...withMeta("nfts", nftCount), ...withMeta("limited-editions", editionsCount) };
  }, [collections, t]);

  const defs = useMemo(
    () => selectLaunchpadServices({ query: filter.query, hideGroups, excludeKeys, extraServices, translate: t }),
    [filter.query, hideGroups, excludeKeys, extraServices, t],
  );

  const sections = LAUNCHPAD_SERVICE_GROUPS
    .filter((g) => g.key !== "coming-soon")
    .map((group) => ({ group, count: defs.filter((d) => d.group === group.key).length }))
    .filter((s) => s.count > 0);

  return (
    <PageContainer className="space-y-12 sm:space-y-16">
      <PageHeader title={t("Creator Launchpad")} />

      <section className="space-y-8">
        <LaunchpadFilterBar query={filter.query} onQueryChange={filter.setQuery} sections={sections} />
        <LaunchpadGroupedSections overrides={overrides} defs={defs} onClearFilters={filter.clear} />
      </section>
    </PageContainer>
  );
}
