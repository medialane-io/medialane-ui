import { afterEach, expect, test, mock } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));
const { MotionGlobalConfig } = await import("framer-motion");
MotionGlobalConfig.skipAnimations = true;
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

const { cleanup, render, waitFor } = await import("@testing-library/react");
const { SWRConfig } = await import("swr");
const { AssetPage, detectAssetKind } = await import("./asset-page.js");
const { MedialaneAppProvider } = await import("./medialane-app.js");
import type { ApiCollection, ApiToken } from "@medialane/sdk";
import type { MedialaneApp } from "./medialane-app.js";

afterEach(() => cleanup());

const OWNER = "0x00000000000000000000000000000000000000000000000000000000000000aa";

const token = (over: Partial<ApiToken> = {}) =>
  ({
    chain: "STARKNET",
    contractAddress: "0xc0",
    tokenId: "1",
    standard: "ERC721",
    owner: OWNER,
    metadata: { name: "Stones", description: "We could be heroes", image: null, attributes: [] },
    ...over,
  }) as unknown as ApiToken;

const collection = (over: Partial<ApiCollection> = {}) =>
  ({ chain: "STARKNET", contractAddress: "0xc0", name: "Heroes", standard: "ERC721", service: null, ...over }) as unknown as ApiCollection;

const clientFor = (t: ApiToken, c: ApiCollection) => ({
  api: new Proxy(
    { tokens: { get: async () => t, balance: async () => ({ owner: "0xme", amount: "0" }) }, collections: { get: async () => c }, chainReads: { ticket: async () => ({ maxSupply: "500", minted: "407", startTime: null, endTime: null, royaltyBps: 0 }) } } as Record<string, unknown>,
    { get: (target, key: string) => target[key] ?? (async () => ({ data: [], meta: { total: 0 } })) },
  ),
});

const opened: string[] = [];
const useMarketActions = () => ({
    isProcessing: false,
    buy: () => opened.push("buy"),
    list: () => opened.push("list"),
    offer: () => opened.push("offer"),
    transfer: () => opened.push("transfer"),
    cancel: () => {},
    acceptBid: () => {},
    dialogs: <div>app dialogs</div>,
});

const renderPage = (t: ApiToken, c: ApiCollection, walletAddress: string | null = null) => {
  const app = { getClient: () => clientFor(t, c), getSigner: () => { throw new Error("unused"); }, walletAddress, onRequireWallet: () => {} } as unknown as MedialaneApp;
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MedialaneAppProvider value={app}>
        <AssetPage contract="0xc0" tokenId="1" useMarketActions={useMarketActions} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
};

test("an archived asset says so and gives its owner no market actions", async () => {
  const { getByText, queryByText } = renderPage(token({ isArchived: true } as never), collection(), OWNER);
  await waitFor(() => expect(getByText("Permanently archived")).toBeTruthy());
  await new Promise((resolve) => setTimeout(resolve, 150));
  expect(queryByText("Transfer")).toBeNull();
  expect(queryByText("Sell")).toBeNull();
});

test("an asset that is not archived keeps its owner's market actions and shows no archive notice", async () => {
  const { getByText, queryByText } = renderPage(token(), collection(), OWNER);
  await waitFor(() => expect(getByText("Transfer")).toBeTruthy());
  expect(getByText("Sell")).toBeTruthy();
  expect(queryByText("Permanently archived")).toBeNull();
});

test("asset kind comes from the collection's service, then the token standard", () => {
  expect(detectAssetKind("ip-tickets", "ERC1155")).toBe("ticket");
  expect(detectAssetKind("ip-club", "ERC1155")).toBe("membership");
  expect(detectAssetKind(null, "ERC1155")).toBe("edition");
  expect(detectAssetKind(null, "ERC721")).toBe("standard");
});

test("a standard asset shows the header, marketplace and the app's market dialogs", async () => {
  const { getByText, queryByText } = renderPage(token(), collection());
  await waitFor(() => expect(getByText("Stones")).toBeTruthy());
  expect(getByText("We could be heroes")).toBeTruthy();
  expect(getByText("Markets")).toBeTruthy();
  expect(getByText("app dialogs")).toBeTruthy();
  expect(queryByText("Ticket")).toBeNull();
});

test("a ticket shows its ticket panel", async () => {
  const { getByText, queryByText } = renderPage(token({ standard: "ERC1155" }), collection({ standard: "ERC1155", service: "ip-tickets" }));
  await waitFor(() => expect(getByText("Ticket")).toBeTruthy());
  expect(queryByText(/valid/i)).toBeNull();
});

const look = (view: { container: HTMLElement }) => view.container.querySelector("[data-look=certificate]");

test("a POP item's page reads as a certificate labelled with the asset's own type, with no market or collection strip, and its metadata and license in Overview", async () => {
  const view = renderPage(token({ metadata: { name: "Stones", description: "We could be heroes", image: null, ipType: "Art", attributes: [{ trait_type: "License", value: "CC BY-SA" }, { trait_type: "Commercial Use", value: "Yes" }] } } as never), collection({ service: "pop-protocol" }));
  await waitFor(() => expect(look(view)).not.toBeNull());
  expect(view.getByText("Art")).toBeTruthy();
  expect(view.container.textContent).toContain("Soulbound • Permanent •");
  expect(view.container.textContent).toMatch(/No\. \d+/);
  expect(view.queryByText("Credential")).toBeNull();
  expect(view.getByRole("heading", { level: 1 }).textContent).toBe("Stones");
  expect(view.getByText("We could be heroes")).toBeTruthy();
  expect(view.getByText("Presented to")).toBeTruthy();
  expect(view.getByText("Immutable asset")).toBeTruthy();
  expect(view.queryByText("Markets")).toBeNull();
  expect(view.queryByText("POP")).toBeNull();
  expect(view.queryByText("Soulbound")).toBeNull();
  expect(view.getByText("Overview")).toBeTruthy();
  await waitFor(() => expect(view.getByText("Rights")).toBeTruthy());
  expect(view.container.querySelector('a[href*="/collections/"]')?.textContent).toContain("Heroes");
});

test("certificates and credentials read as a certificate; other assets do not", async () => {
  const certificate = renderPage(token(), collection({ service: "certificate-emission" }));
  await waitFor(() => expect(look(certificate)).not.toBeNull());
  expect(certificate.getByText("Certificate")).toBeTruthy();
  cleanup();
  const standard = renderPage(token(), collection());
  await waitFor(() => expect(standard.getByText("Stones")).toBeTruthy());
  expect(look(standard)).toBeNull();
});

test("the explorer, share and report icons sit below the collection card", async () => {
  const { container, getByText } = renderPage(token(), collection());
  await waitFor(() => expect(getByText("Stones")).toBeTruthy());
  const html = container.innerHTML;
  const icons = html.indexOf('title="View contract"');
  const card = html.lastIndexOf('href="/collections/');
  expect(icons).toBeGreaterThan(-1);
  expect(icons).toBeGreaterThan(card);
});

const publication = (metadata: Record<string, unknown>) =>
  token({ metadata: { name: "Essay", image: null, attributes: [], ipType: "Publications", ...metadata } as unknown as ApiToken["metadata"] });

test("a publication reads as an article, with the text in paragraphs and no cut-off", async () => {
  const { getByText, getAllByText, queryByText } = renderPage(
    publication({ description: "First paragraph.\n\nSecond paragraph." }),
    collection({ name: "Ambrosia" }),
  );
  await waitFor(() => expect(getByText("Essay")).toBeTruthy());
  expect(getByText("First paragraph.")).toBeTruthy();
  expect(getByText("Second paragraph.")).toBeTruthy();
  expect(getAllByText("Ambrosia").length).toBe(1);
  expect(queryByText("Show more")).toBeNull();
  expect(getByText("Markets")).toBeTruthy();
  expect(getByText("app dialogs")).toBeTruthy();
});

test("a publication with no text keeps the standard layout", async () => {
  const { getByText, container } = renderPage(publication({ description: null }), collection());
  await waitFor(() => expect(getByText("Essay")).toBeTruthy());
  expect(container.querySelector("article")).toBeNull();
});

test("other types keep the standard layout", async () => {
  const { getByText, container } = renderPage(publication({ ipType: "Art", description: "Plain" }), collection());
  await waitFor(() => expect(getByText("Essay")).toBeTruthy());
  expect(getByText("Plain")).toBeTruthy();
  expect(container.querySelector("article")).toBeNull();
});

test("a publication offers its external URL as a Read more button after the text", async () => {
  const { getByText, container } = renderPage(
    publication({ description: "Text", externalUrl: "https://www.ambrosia.com.br/post" }),
    collection(),
  );
  await waitFor(() => expect(getByText("Read more")).toBeTruthy());
  const link = container.querySelector('article a[href="https://www.ambrosia.com.br/post"]')!;
  expect(link.textContent).toBe("Read more");
  expect(link.getAttribute("rel")).toContain("noopener");
});

test("a publication shows no Read more for the platform default or an unsafe link", async () => {
  const first = renderPage(publication({ description: "Text", externalUrl: "https://medialane.io" }), collection());
  await waitFor(() => expect(first.container.querySelector("article")).toBeTruthy());
  expect(first.queryByText("Read more")).toBeNull();
  cleanup();
  const second = renderPage(publication({ description: "Text", externalUrl: "javascript:alert(1)" }), collection());
  await waitFor(() => expect(second.container.querySelector("article")).toBeTruthy());
  expect(second.queryByText("Read more")).toBeNull();
});

test("other assets show their external URL in the overview, not under the description", async () => {
  const { getByText, container } = renderPage(publication({ ipType: "Art", description: "Plain", externalUrl: "https://artist.test/work" }), collection());
  await waitFor(() => expect(getByText("Open link")).toBeTruthy());
  const link = container.querySelector('a[href="https://artist.test/work"]')!;
  expect(link.textContent).toBe("Open link");
  expect(container.querySelector('[role="tabpanel"]')!.contains(link)).toBe(true);
});

test("a publication with Content shows it in the article instead of the description, once", async () => {
  const { container } = renderPage(
    publication({ description: "Short summary.", attributes: [{ trait_type: "Content", value: "Full **post**.\n\nSecond paragraph." }] }),
    collection(),
  );
  await waitFor(() => expect(container.querySelector("article strong")).toBeTruthy());
  const article = container.querySelector("article")!;
  expect(article.textContent).toContain("Second paragraph.");
  expect(article.textContent).not.toContain("Short summary.");
  expect(article.querySelector("strong")!.textContent).toBe("post");
  expect(article.textContent).not.toContain("**");
  expect(container.textContent!.split("Second paragraph.").length).toBe(2);
});

test("a publication shows Content links as links and leaves out inline images", async () => {
  const content = "Read [the source](https://source.test/post).\n\n![cover](http://source.test/a.jpg)";
  const { container } = renderPage(publication({ description: "Summary.", attributes: [{ trait_type: "Content", value: content }] }), collection());
  await waitFor(() => expect(container.querySelector('article a[href="https://source.test/post"]')).toBeTruthy());
  const article = container.querySelector("article")!;
  const link = article.querySelector('a[href="https://source.test/post"]')!;
  expect(link.getAttribute("rel")).toContain("noopener");
  expect(article.querySelector('img[src="http://source.test/a.jpg"]')).toBeNull();
});

test("a publication with a Content trait and no description keeps the standard layout and shows Content in the overview", async () => {
  const { container } = renderPage(publication({ description: null, attributes: [{ trait_type: "Content", value: "Only content." }] }), collection());
  await waitFor(() => expect(container.textContent).toContain("Only content."));
  expect(container.querySelector("article")).toBeNull();
});

test("a publication shows its author after the text: the Author trait, else the Creator", async () => {
  const named = renderPage(publication({ description: "Text", attributes: [{ trait_type: "Creator", value: "J.R. Dib" }] }), collection());
  await waitFor(() => expect(named.container.querySelector("article")).toBeTruthy());
  expect(named.container.querySelector("article")!.textContent).toContain("J.R. Dib");
  cleanup();
  const authored = renderPage(
    publication({ description: "Text", attributes: [{ trait_type: "Author", value: "Ana" }, { trait_type: "Creator", value: "J.R. Dib" }] }),
    collection(),
  );
  await waitFor(() => expect(authored.container.querySelector("article")).toBeTruthy());
  expect(authored.container.querySelector("article")!.textContent).toContain("Ana");
  expect(authored.container.querySelector("article")!.textContent).not.toContain("J.R. Dib");
});

test("a publication keeps its rights in the overview like other assets", async () => {
  const attributes = [
    { trait_type: "License", value: "CC BY-SA" },
    { trait_type: "Commercial Use", value: "Yes" },
    { trait_type: "Derivatives", value: "Share-Alike" },
  ];
  const { getByText } = renderPage(publication({ description: "Lead.\n\nBody.", attributes }), collection());
  await waitFor(() => expect(getByText("Lead.")).toBeTruthy());
  expect(getByText("Rights")).toBeTruthy();
  expect(getByText("Creative Commons Attribution-ShareAlike (CC BY-SA)")).toBeTruthy();
  expect(getByText(/Berne Convention/)).toBeTruthy();
});

test("a publication has no publisher row above the title", async () => {
  const { getByText, getAllByText } = renderPage(publication({ description: "Lead.\n\nBody." }), collection({ name: "Ambrosia" }));
  await waitFor(() => expect(getByText("Lead.")).toBeTruthy());
  expect(getAllByText("Ambrosia").length).toBe(1);
});

test("the type icon carries its label on publications and on other assets", async () => {
  const first = renderPage(publication({ description: "Lead.\n\nBody." }), collection());
  await waitFor(() => expect(first.getByText("Lead.")).toBeTruthy());
  expect(first.getByText("Publications")).toBeTruthy();
  cleanup();
  const second = renderPage(publication({ ipType: "Art", description: "Plain" }), collection());
  await waitFor(() => expect(second.getByText("Plain")).toBeTruthy());
  expect(second.getByText("Art")).toBeTruthy();
});

const video = (metadata: Record<string, unknown>) =>
  token({ metadata: { name: "Alice Video", description: "Alice, an original song", image: null, ipType: "Video", attributes: [], ...metadata } as unknown as ApiToken["metadata"] });

const youtube = [{ trait_type: "YouTube URL", value: "https://www.youtube.com/watch?v=abc123" }];

test("a video with a playable link opens as a watch page with the player first", async () => {
  const { getByText, container } = renderPage(video({ attributes: youtube }), collection({ name: "Kalamaha" }));
  await waitFor(() => expect(getByText("Alice Video")).toBeTruthy());
  const frames = container.querySelectorAll("iframe");
  expect(frames.length).toBe(1);
  expect(frames[0].getAttribute("src")).toBe("https://www.youtube.com/embed/abc123");
  expect(getByText("Alice, an original song")).toBeTruthy();
  expect(getByText("Video")).toBeTruthy();
  expect(getByText("Markets")).toBeTruthy();
  expect(getByText("app dialogs")).toBeTruthy();
});

test("a video does not repeat its player in the overview", async () => {
  const { getByText, queryByText, container } = renderPage(video({ attributes: youtube }), collection());
  await waitFor(() => expect(getByText("Alice Video")).toBeTruthy());
  expect(container.querySelectorAll("iframe").length).toBe(1);
  expect(queryByText("YouTube")).toBeNull();
});

test("a video without a playable link keeps the standard layout", async () => {
  const { getByText, container } = renderPage(video({ attributes: [] }), collection());
  await waitFor(() => expect(getByText("Alice Video")).toBeTruthy());
  expect(container.querySelectorAll("iframe").length).toBe(0);
});

test("other types ignore a video link", async () => {
  const { getByText, container } = renderPage(video({ ipType: "Art", attributes: youtube }), collection());
  await waitFor(() => expect(getByText("Alice Video")).toBeTruthy());
  expect(container.querySelectorAll("iframe").length).toBe(0);
});

const audio = (metadata: Record<string, unknown>) =>
  token({ metadata: { name: "Chinese Alarm Clock", description: "A song by Kalamaha", image: null, ipType: "Audio", attributes: [], ...metadata } as unknown as ApiToken["metadata"] });

const spotify = [{ trait_type: "Spotify URL", value: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC" }];

test("an audio asset with a playable link opens with the player right under the title", async () => {
  const { getByText, container } = renderPage(audio({ attributes: spotify }), collection({ name: "Kalamaha Nó Samsara" }));
  await waitFor(() => expect(getByText("Chinese Alarm Clock")).toBeTruthy());
  const frames = container.querySelectorAll("iframe");
  expect(frames.length).toBe(1);
  expect(frames[0].getAttribute("src")).toContain("open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC");
  expect(getByText("A song by Kalamaha")).toBeTruthy();
  expect(getByText("Audio")).toBeTruthy();
  expect(getByText("Markets")).toBeTruthy();
});

test("an audio asset does not repeat its player in the overview", async () => {
  const { getByText, queryByText, container } = renderPage(audio({ attributes: spotify }), collection());
  await waitFor(() => expect(getByText("Chinese Alarm Clock")).toBeTruthy());
  expect(container.querySelectorAll("iframe").length).toBe(1);
  expect(queryByText("Spotify")).toBeNull();
});

test("an audio asset without a playable link keeps the standard layout", async () => {
  const { getByText, container } = renderPage(audio({ attributes: [] }), collection());
  await waitFor(() => expect(getByText("Chinese Alarm Clock")).toBeTruthy());
  expect(container.querySelectorAll("iframe").length).toBe(0);
});

for (const [layout, ipType] of [["standard", undefined], ["publication", "Publications"]] as const) {
  test(`the ${layout} asset image is not a zoom button`, async () => {
    const { container, getByText } = renderPage(
      token({ metadata: { name: "Stones", description: "We could be heroes", image: "https://example.test/stones.jpg", attributes: [], ipType } as never }),
      collection(),
    );
    await waitFor(() => expect(getByText("Stones")).toBeTruthy());
    const img = container.querySelector('img[alt="Stones"]');
    expect(img !== null).toBe(true);
    expect(img!.closest("button") === null).toBe(true);
    expect(container.querySelector('[aria-label="View full image"]') === null).toBe(true);
  });
}

test("with the server's token and collection the page shows its content at once and the main image is high priority", async () => {
  const t = token({ metadata: { name: "Stones", description: "We could be heroes", image: "https://img.test/stones.png", attributes: [] } as never });
  const pending = new Promise<never>(() => {});
  const app = { getClient: () => ({ api: new Proxy({ tokens: { get: () => pending }, collections: { get: () => pending } } as Record<string, unknown>, { get: (target, key: string) => target[key] ?? (() => pending) }) }), getSigner: () => { throw new Error("unused"); }, walletAddress: null, onRequireWallet: () => {} } as unknown as MedialaneApp;
  const view = render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MedialaneAppProvider value={app}>
        <AssetPage contract="0xc0" tokenId="1" initialToken={t} initialCollection={collection()} useMarketActions={useMarketActions} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
  expect(view.getByText("Stones")).toBeTruthy();
  expect(view.getByText("We could be heroes")).toBeTruthy();
  const main = view.container.querySelector('img[alt="Stones"]');
  expect(main?.getAttribute("fetchpriority")).toBe("high");
  expect(view.container.querySelectorAll('img[loading="lazy"][aria-hidden]').length).toBe(0);
});

test("the server render already contains the asset's name and main image with a preload hint", async () => {
  const { renderToString } = await import("react-dom/server");
  const t = token({ metadata: { name: "Stones", description: "We could be heroes", image: "https://img.test/stones.png", attributes: [] } as never });
  const app = { getClient: () => ({ api: new Proxy({} as Record<string, unknown>, { get: () => async () => ({ data: [], meta: { total: 0 } }) }) }), getSigner: () => { throw new Error("unused"); }, walletAddress: null, onRequireWallet: () => {} } as unknown as MedialaneApp;
  const html = renderToString(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>
        <AssetPage contract="0xc0" tokenId="1" initialToken={t} initialCollection={collection()} useMarketActions={useMarketActions} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
  expect(html).toContain("<h1");
  expect(html).toContain("Stones");
  expect(html).toContain("stones.png");
  expect(html).toContain('rel="preload" as="image"');
  expect(html).toContain('fetchPriority="high"');
});

const originAsked: string[] = [];
const renderWithOrigin = (walletAddress: string | null) => {
  const popOrigin = {
    family: "pop", standard: "ERC721", creator: "0x" + "c".repeat(64), createdAt: Date.UTC(2026, 11, 1) / 1000,
    collection: { address: "0xc0", name: "Heroes", symbol: "HRO" }, soulbound: true, window: null, license: null,
  };
  const base = clientFor(token(), collection({ service: "certificate-emission" }));
  const chainReads = {
    assetOrigin: async (_c: string, _id: string, opts?: { holder?: string }) => {
      originAsked.push(opts?.holder ?? "none");
      return { origin: popOrigin, arrival: opts?.holder ? { from: "0x" + "0".repeat(64), operator: null, at: Date.UTC(2026, 11, 2) / 1000, minted: true } : null };
    },
  };
  const client = { api: new Proxy(base.api as Record<string, unknown>, { get: (target, key: string) => (key === "chainReads" ? chainReads : target[key]) }) };
  const app = { getClient: () => client, getSigner: () => { throw new Error("unused"); }, walletAddress, onRequireWallet: () => {} } as unknown as MedialaneApp;
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MedialaneAppProvider value={app}>
        <AssetPage contract="0xc0" tokenId="1" useMarketActions={useMarketActions} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
};

test("a certificate's page says who issued it", async () => {
  const view = renderWithOrigin(null);
  await waitFor(() => expect(view.container.textContent).toContain("Issued by"));
});

test("the holder sees when it was received", async () => {
  originAsked.length = 0;
  const view = renderWithOrigin(OWNER);
  await waitFor(() => expect(view.container.textContent).toContain("Received on"));
  expect(originAsked).toContain(OWNER);
});

test("a visitor sees no arrival and sends no holder", async () => {
  originAsked.length = 0;
  const view = renderWithOrigin("0x" + "d".repeat(64));
  await waitFor(() => expect(view.container.textContent).toContain("Issued by"));
  await new Promise((r) => setTimeout(r, 50));
  expect(view.container.textContent).not.toContain("Received on");
  expect(originAsked.every((h) => h === "none")).toBe(true);
});
