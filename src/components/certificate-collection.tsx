"use client";

import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { assetHref, type ApiCollection, type ApiToken, type Chain } from "@medialane/sdk";
import Link from "./link.js";
import { AccountName } from "./asset-origin-line.js";
import { AddressDisplay } from "./address-display.js";
import { AssetOverviewContent } from "./asset-overview-content.js";
import { CERTIFICATE_LABEL, CertificateDocument, NonTransferableNote, type CertificateLine } from "./certificate-document.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { PageBackdrop } from "./media-header.js";
import { Skeleton } from "./skeleton.js";
import { shortenAddress } from "../utils/address.js";
import { assetAttributes } from "../utils/asset-attributes.js";
import { cn } from "../utils/cn.js";
import { certificateLabel } from "../utils/token-kind.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { useT } from "../i18n/provider.js";
import { useFormat } from "../i18n/use-format.js";

/**
 * A certificate collection's own page header: the certificate every recipient holds, as a document — its kind, art, name,
 * what it is for, who issues it and how many have received it — closing with the collection's action, such as claiming.
 */
export function CertificateCollectionHero({ collection, template, children }: { collection: ApiCollection; template?: ApiToken | null; children?: ReactNode }) {
  const t = useT();
  const format = useFormat();
  const resolveImage = useImageUrl();
  const image = resolveImage(collection.image) ?? null;
  const name = collection.name ?? t("Certificate");
  // Every certificate in the collection is alike, so one of them says what type of asset they are.
  const kind = certificateLabel(collection.service, template?.metadata?.ipType);
  const signatures: CertificateLine[] = [];
  if (collection.owner) signatures.push({ label: t("Issued by"), value: <AccountName address={collection.owner} link /> });
  if (collection.totalSupply != null) signatures.push({ label: t("Recipients"), value: format.number(collection.totalSupply) });

  return (
    <div>
      <PageBackdrop image={image} />
      <CertificateDocument
        kind={kind ? t(kind) : null}
        art={{ image, alt: name }}
        name={name}
        description={collection.description}
        signatures={signatures}
        footnote={<NonTransferableNote className="max-w-sm text-left" />}
        action={children}
      />
    </div>
  );
}

/**
 * A certificate collection's overview: what the chain says about the collection — its contract, symbol, standard, issuer,
 * when it was created, how many certificates and holders — and the certificate's own metadata and license, read from one of them
 * since every certificate in the collection carries the same.
 */
export function CertificateCollectionOverview({ collection, template }: { collection: ApiCollection; template: ApiToken | null }) {
  const t = useT();
  const format = useFormat();
  const facts: CertificateLine[] = [{ label: t("Contract address"), value: <AddressDisplay address={unpadded(collection.contractAddress)} /> }];
  if (collection.symbol) facts.push({ label: t("Symbol"), value: collection.symbol });
  if (collection.standard) facts.push({ label: t("Standard"), value: collection.standard });
  if (collection.owner) facts.push({ label: t("Issued by"), value: <AddressDisplay address={unpadded(collection.owner)} /> });
  const created = collection.createdAt ? Date.parse(collection.createdAt) : NaN;
  if (Number.isFinite(created)) facts.push({ label: t("Created"), value: format.date(created, { day: "numeric", month: "short", year: "numeric" }) });
  if (collection.totalSupply != null) facts.push({ label: t("Certificates"), value: format.number(collection.totalSupply) });
  if (collection.holderCount != null) facts.push({ label: t("Holders"), value: format.number(collection.holderCount) });
  const metadata = template ? assetAttributes(template.metadata?.attributes) : null;

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground">{t("Details")}</h3>
        <dl className="panel grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className={cn(CERTIFICATE_LABEL, "text-muted-foreground")}>{fact.label}</dt>
              <dd className="mt-1.5 truncate font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {metadata ? <AssetOverviewContent attributes={metadata.attributes} hasTemplateData={metadata.hasTemplateData} isDisplayAttr={metadata.isDisplayAttr} /> : null}
    </div>
  );
}

export interface CertificateRecipientsProps {
  tokens: ApiToken[];
  isLoading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  /** Shown when no one has received the certificate yet. */
  empty: ReactNode;
}

/** Who has received the certificate: each one's name and number with the account holding it, linking to it. */
export function CertificateRecipients({ tokens, isLoading, hasMore, onLoadMore, empty }: CertificateRecipientsProps) {
  if (isLoading && tokens.length === 0) {
    return (
      <ul className={LIST}>
        {Array.from({ length: 6 }).map((_, i) => (
          <li key={i}>
            <Skeleton className="h-[60px] w-full rounded-2xl" />
          </li>
        ))}
      </ul>
    );
  }
  if (tokens.length === 0) return <>{empty}</>;

  return (
    <div className="space-y-3">
      <ul className={LIST}>
        {tokens.map((token) => {
          // The index keeps a certificate's holder in its balances; its `owner` stays empty.
          const holder = token.balances?.[0]?.owner ?? token.owner;
          return (
            <li key={`${token.contractAddress}-${token.tokenId}`}>
              <Link
                href={assetHref(token.chain as Chain, token.contractAddress, token.tokenId)}
                className="panel flex min-w-0 items-center gap-4 px-4 py-3.5 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{token.metadata?.name || `#${token.tokenId}`}</span>
                  {token.metadata?.name ? <span className="block font-mono text-xs tabular-nums text-muted-foreground">#{token.tokenId}</span> : null}
                </span>
                <span className="shrink-0 font-mono text-sm" title={holder ?? undefined}>
                  {holder ? chainAddress(holder) : "—"}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
      <LoadMoreSentinel hasMore={hasMore} isLoading={isLoading} onLoadMore={onLoadMore} />
    </div>
  );
}

const LIST = "grid gap-2 sm:grid-cols-2 lg:grid-cols-3";

/** An address without the zeros the chain pads it with. */
function unpadded(address: string): string {
  try {
    return `0x${BigInt(address).toString(16)}`;
  } catch {
    return address;
  }
}

/** An account as the chain holds it, shortened. */
const chainAddress = (address: string) => shortenAddress(unpadded(address));
