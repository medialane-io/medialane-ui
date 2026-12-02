"use client";

import { PageContainer } from "./page-container.js";
import { useT } from "../i18n/provider.js";

export function AssetUnavailable() {
  const t = useT();
  return (
    <PageContainer className="py-24 text-center">
      <p className="text-2xl font-bold">{t("Asset not found")}</p>
    </PageContainer>
  );
}
