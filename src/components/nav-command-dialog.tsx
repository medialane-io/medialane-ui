"use client";

import * as React from "react";
import { Command } from "cmdk";
import { assetHref, collectionHref, profileHref } from "@medialane/sdk";
import { useRouter } from "./router.js";
import { Search, X, Loader2 } from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { cn } from "../utils/cn.js";
import { profileIdentity } from "../utils/profile-identity.js";
import { useSearch, SEARCH_MIN_LENGTH } from "../utils/use-search.js";
import { ResultThumbnail } from "./result-thumbnail.js";
import { useT } from "../i18n/provider.js";
import { IconTile } from "./icon-tile.js";
import { commandValue, matchCommands } from "./nav-command-match.js";
import type { NavCommand, NavCommandMenuProps, NavGroupTone } from "./nav-command-menu.js";

export interface NavCommandDialogProps extends Omit<NavCommandMenuProps, "trigger"> {
  open: boolean;
  close: () => void;
}

function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex min-w-[18px] items-center justify-center rounded-xl bg-muted/60 px-1.5 py-0.5",
        "font-sans text-2xs leading-none text-muted-foreground",
        className
      )}
    >
      {children}
    </kbd>
  );
}

const SEARCH_DEBOUNCE_MS = 250;
const SEARCH_LIMIT = 4;

function useDebouncedQuery(query: string) {
  const [debounced, setDebounced] = React.useState(query);
  React.useEffect(() => {
    if (!query.trim()) {
      setDebounced(query);
      return;
    }
    const t = setTimeout(() => setDebounced(query), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query]);
  return debounced;
}

function useMenuSearch(query: string) {
  return useSearch(query, { limit: SEARCH_LIMIT, keepPrevious: true });
}

function SearchIcon({ query, active }: { query: string; active: boolean }) {
  const { isLoading } = useMenuSearch(query);
  return isLoading ? (
    <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin text-muted-foreground" />
  ) : (
    <Search className={cn("h-[18px] w-[18px] shrink-0 transition-colors", active ? "text-foreground" : "text-muted-foreground")} />
  );
}

const ROW_CLASSES = "group/item flex cursor-pointer items-center gap-3.5 rounded-xl px-2 py-3 transition-colors duration-150 aria-selected:bg-muted/70";

const ROW_TILE = "h-9 w-9 [&_svg]:h-6 [&_svg]:w-6";

const TONE_TILE: Record<NavGroupTone, string> = {
  blue: "",
  muted: "bg-muted text-primary",
  orange: "bg-brand-orange",
  maeve: "bg-brand-maeve",
};

function ResultRow({ value, label, description, leading, onSelect }: {
  value: string;
  label: string;
  description?: string | null;
  leading: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <Command.Item value={value} onSelect={onSelect} className={ROW_CLASSES}>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] leading-tight">{label}</span>
        {description && (
          <span className="mt-0.5 block truncate text-xs leading-tight text-muted-foreground">{description}</span>
        )}
      </span>
    </Command.Item>
  );
}

function SearchResults({ query, debouncedQuery, onNavigate }: {
  query: string;
  debouncedQuery: string;
  onNavigate: (href: string) => void;
}) {
  const t = useT();
  const { results } = useMenuSearch(debouncedQuery);
  const creators = results?.creators ?? [];
  const collections = results?.collections ?? [];
  const tokens = results?.tokens ?? [];
  const q = query.trim();

  return (
    <>
      {creators.length > 0 && (
        <Command.Group heading={t("Creators")} className={GROUP_HEADING_CLASSES}>
          {creators.map((creator) => {
            const { identity, name } = profileIdentity(creator);
            return (
              <ResultRow
                key={creator.walletAddress}
                value={`creator:${creator.walletAddress}`}
                label={identity}
                description={name}
                leading={<ResultThumbnail src={creator.avatarImage} label={identity} round />}
                onSelect={() => onNavigate(profileHref({ username: creator.username, address: creator.walletAddress }))}
              />
            );
          })}
        </Command.Group>
      )}
      {collections.length > 0 && (
        <Command.Group heading={t("Collections")} className={GROUP_HEADING_CLASSES}>
          {collections.map((col) => {
            const label = col.name ?? "Untitled";
            return (
              <ResultRow
                key={col.contractAddress}
                value={`collection:${col.contractAddress}`}
                label={label}
                leading={<ResultThumbnail src={col.image} label={label} />}
                onSelect={() => onNavigate(collectionHref("STARKNET", col.contractAddress))}
              />
            );
          })}
        </Command.Group>
      )}
      {tokens.length > 0 && (
        <Command.Group heading={t("Assets")} className={GROUP_HEADING_CLASSES}>
          {tokens.map((token) => {
            const label = token.name ?? `#${token.tokenId}`;
            return (
              <ResultRow
                key={`${token.contractAddress}-${token.tokenId}`}
                value={`asset:${token.contractAddress}:${token.tokenId}`}
                label={label}
                leading={<ResultThumbnail src={token.image} label={label} />}
                onSelect={() => onNavigate(assetHref("STARKNET", token.contractAddress, token.tokenId))}
              />
            );
          })}
        </Command.Group>
      )}
      <Command.Group className={GROUP_HEADING_CLASSES}>
        <ResultRow
          value="search:all"
          label={`All results for "${q}"`}
          leading={
            <IconTile size="sm" className={ROW_TILE}>
              <Search />
            </IconTile>
          }
          onSelect={() => onNavigate(`/search?q=${encodeURIComponent(q)}`)}
        />
      </Command.Group>
    </>
  );
}

function CommandRow({ item, primary, tone = "blue", onSelect }: { item: NavCommand; primary: boolean; tone?: NavGroupTone; onSelect: () => void }) {
  const t = useT();
  return (
    <Command.Item value={commandValue(item, t)} onSelect={onSelect} className={ROW_CLASSES}>
      {item.iconSrc ? (
        <img src={item.iconSrc} alt="" className="h-9 w-9 shrink-0 object-contain" />
      ) : (
        <IconTile size="sm" className={cn(ROW_TILE, TONE_TILE[tone])}>
          <item.icon />
        </IconTile>
      )}
      <span className={cn("min-w-0 flex-1 truncate text-[15px] leading-tight", primary && "font-medium")}>{t(item.label)}</span>
    </Command.Item>
  );
}

const GROUP_HEADING_CLASSES = cn(
  "[&_[cmdk-group-heading]]:px-2",
  "[&_[cmdk-group-heading]]:pt-5",
  "[&_[cmdk-group-heading]]:pb-1.5",
  "[&_[cmdk-group-heading]]:text-xs",
  "[&_[cmdk-group-heading]]:font-medium",
  "[&_[cmdk-group-heading]]:text-muted-foreground"
);

export default function NavCommandDialog({
  open,
  close,
  commands,
  accountSlot,
  footerSlot,
  showKeyboardHints = true,
  brandSlot,
  search = false,
}: NavCommandDialogProps) {
  const t = useT();
  const [query, setQuery] = React.useState("");
  const debouncedQuery = useDebouncedQuery(query);
  const searching = query.trim().length > 0;
  const searchingContent = search && query.trim().length >= SEARCH_MIN_LENGTH;
  const matches = React.useMemo(() => matchCommands(commands, query, t), [commands, query, t]);
  const toneById = React.useMemo(
    () => new Map(commands.flatMap((group) => group.items.map((item) => [item.id, group.tone] as const))),
    [commands],
  );
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    setQuery("");
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);

  const navigate = React.useCallback(
    (href: string) => {
      close();
      router.push(href);
    },
    [router, close]
  );

  const runCommand = React.useCallback(
    (cmd: NavCommand) => {
      if (cmd.href) return navigate(cmd.href);
      close();
      cmd.action?.();
    },
    [navigate, close]
  );

  return (
    <AnimatePresence>
      {open && (
        <>

          <m.div
            className="nav-canvas-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={close}
          />

          <m.div
            className="fixed inset-0 z-[101] flex items-end justify-center p-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:items-center sm:p-4"
            initial={{ opacity: 0, y: 24, scale: 1 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={close}
          >
            <div
              className={cn(
                "flex w-full max-w-[390px] aspect-[9/19.5] max-h-[85dvh] flex-col overflow-hidden rounded-2xl",
                "bg-background"
              )}
              onClick={(e) => e.stopPropagation()}
            >
              <Command shouldFilter={false} label={t("Medialane navigation")} className="flex min-h-0 flex-1 flex-col">

                <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
                  <span className="h-1 w-9 rounded-full bg-muted-foreground/30" />
                </div>

                <div className="flex items-center gap-3 border-b border-border/40 px-5 py-4">
                  {search ? (
                    <SearchIcon query={debouncedQuery} active={Boolean(query)} />
                  ) : (
                    <Search
                      className={cn(
                        "h-[18px] w-[18px] shrink-0 transition-colors",
                        query ? "text-foreground" : "text-muted-foreground"
                      )}
                    />
                  )}
                  <Command.Input
                    ref={inputRef}
                    value={query}
                    onValueChange={setQuery}
                    placeholder={t("Navigate and search Medialane")}
                    className="flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                  />
                  <Kbd className="hidden sm:inline-flex">{t("esc")}</Kbd>
                  <button
                    onClick={close}
                    className="rounded-xl p-1 transition-colors hover:bg-muted/50 sm:hidden"
                    aria-label={t("Close")}
                  >
                    <X className="h-4 w-4 text-muted-foreground" />
                  </button>
                </div>

                <Command.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2">
                  <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
                    {t("No results found.")}
                  </Command.Empty>

                  {searching ? (
                    <>
                      {matches.length > 0 && (
                        <Command.Group className={GROUP_HEADING_CLASSES}>
                          {matches.map((item) => (
                            <CommandRow
                              key={item.id}
                              item={item}
                              primary={false}
                              tone={toneById.get(item.id)}
                              onSelect={() => runCommand(item)}
                            />
                          ))}
                        </Command.Group>
                      )}
                      {searchingContent && (
                        <SearchResults query={query} debouncedQuery={debouncedQuery} onNavigate={navigate} />
                      )}
                    </>
                  ) : (
                    commands.map((group, i) => {
                      const primary = !group.heading;
                      return (
                      <React.Fragment key={group.heading ?? `__primary-${i}`}>
                        <Command.Group heading={group.heading && t(group.heading)} className={GROUP_HEADING_CLASSES}>
                          {group.items.map((item) => (
                            <CommandRow
                              key={item.id}
                              item={item}
                              primary={primary}
                              tone={group.tone}
                              onSelect={() => runCommand(item)}
                            />
                          ))}
                        </Command.Group>
                      </React.Fragment>
                      );
                    })
                  )}
                </Command.List>

                {accountSlot && (
                  <div className="border-t border-border/40 bg-muted/20 px-5 py-4">
                    {accountSlot}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 border-t border-border/40 bg-muted/20 px-5 py-4">
                  <div className="flex items-center gap-3">
                    {footerSlot && <div className="flex items-center gap-1">{footerSlot}</div>}
                    {showKeyboardHints && (
                      <span className="hidden items-center gap-3 text-[10.5px] text-muted-foreground/70 sm:flex">
                        <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> {t("Navigate")}</span>
                        <span className="flex items-center gap-1"><Kbd>↵</Kbd> {t("Open")}</span>
                      </span>
                    )}
                  </div>
                  {brandSlot ?? (
                    <span className="flex shrink-0 items-center gap-2 text-2xs text-muted-foreground/50">
                      {t("medialane")}
                      <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
                    </span>
                  )}
                </div>
              </Command>
            </div>
          </m.div>
        </>
      )}
    </AnimatePresence>
  );
}
