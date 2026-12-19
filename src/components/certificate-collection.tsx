"use client";

import type { ReactNode } from "react";
import { ArrowRight, Award } from "lucide-react";
import { assetHref, type ApiCollection, type ApiToken, type Chain } from "@medialane/sdk";
import Link from "./link.js";
import { AccountName } from "./asset-origin-line.js";
import { CertificateDocument, NonTransferableNote, type CertificateLine } from "./certificate-document.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { PageBackdrop } from "./media-header.js";
import { Skeleton } from "./skeleton.js";
import { certificateLabel } from "../utils/token-kind.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { useT } from "../i18n/provider.js";
import { useFormat } from "../i18n/use-format.js";

/**
 * A certificate collection's own page header: the certificate every recipient holds, as a document — its kind, art, name,
 * what it is for, who issues it and how many have received it — with the collection's actions, such as claiming, beneath.
 */
export function CertificateCollectionHero({ collection, children }: { collection: ApiCollection; children?: ReactNode }) {
  const t = useT();
  const format = useFormat();
  const resolveImage = useImageUrl();
  const image = resolveImage(collection.image) ?? null;
  const name = collection.name ?? t("Certificate");
  const signatures: CertificateLine[] = [];
  if (collection.owner) signatures.push({ label: t("Issued by"), value: <AccountName address={collection.owner} link /> });
  if (collection.totalSupply != null) signatures.push({ label: t("Recipients"), value: format.number(collection.totalSupply) });

  return (
    <div className="space-y-5">
      <PageBackdrop image={image} />
      <CertificateDocument
        kind={t(certificateLabel(collection.service))}
        art={{ image, alt: name }}
        name={name}
        description={collection.description}
        signatures={signatures}
        footnote={<NonTransferableNote className="max-w-sm text-left" />}
      />
      {children ? <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-2">{children}</div> : null}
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

/** Who has received the certificate, each linking to their own; the certificates themselves are all alike. */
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
        {tokens.map((token) => (
          <li key={`${token.contractAddress}-${token.tokenId}`}>
            <Link
              href={assetHref(token.chain as Chain, token.contractAddress, token.tokenId)}
              className="panel flex min-w-0 items-center gap-3 p-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span aria-hidden className="ml-certificate-seal flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white">
                <Award className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1 truncate">{token.owner ? <AccountName address={token.owner} link={false} /> : "—"}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <LoadMoreSentinel hasMore={hasMore} isLoading={isLoading} onLoadMore={onLoadMore} />
    </div>
  );
}

const LIST = "grid gap-2 sm:grid-cols-2 lg:grid-cols-3";
