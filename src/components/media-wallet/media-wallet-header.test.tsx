import { afterEach, expect, test, mock } from "bun:test";

mock.module("next/image", () => ({
  default: ({ src }: { src?: string }) => <div data-testid="avatar-image" data-src={src} />,
}));

const { cleanup, render } = await import("@testing-library/react");
const { MediaWalletHeader } = await import("./media-wallet-header.js");
const { MediaWalletAppContext } = await import("./types.js");
import type { ApiSession } from "@medialane/sdk";
import type { MediaWalletAppProps } from "./types.js";
import { SignedIn, testSession } from "../../test-wallet.js";

afterEach(() => cleanup());

const ADDRESS = "0x36a8000000000000000000000000000000000020d2";
const renderHeader = (app: Partial<MediaWalletAppProps>, session: ApiSession | null = null) =>
  render(
    <SignedIn session={session}>
      <MediaWalletAppContext.Provider value={app as MediaWalletAppProps}>
        <MediaWalletHeader address={ADDRESS} onNavigate={() => {}} />
      </MediaWalletAppContext.Provider>
    </SignedIn>,
  );

test("without an identity it shows the wallet icon and the short address", () => {
  const { getByText, getByTestId, queryByTestId } = renderHeader({});
  expect(getByText(/0x36a8…20d2/i)).toBeTruthy();
  expect(getByTestId("media-wallet-icon")).toBeTruthy();
  expect(queryByTestId("avatar-image")).toBeNull();
});

test("with an identity it shows the app's avatar, headline and badge", () => {
  const { getByText, queryByText, getByTestId, queryByTestId } = renderHeader({
    useHeaderIdentity: () => ({ avatarUrl: "https://img/avatar.png", headline: "@mochi", badge: <span>Level 3</span> }),
  });
  expect(getByText("@mochi")).toBeTruthy();
  expect(queryByText(/0x36a8…20d2/i)).toBeNull();
  expect(getByTestId("avatar-image").getAttribute("data-src")).toBe("https://img/avatar.png");
  expect(queryByTestId("media-wallet-icon")).toBeNull();
  expect(getByText("Level 3")).toBeTruthy();
});

test("shows the account email when there is one", () => {
  const { getByText } = renderHeader({}, testSession({ email: "me@example.com" }));
  expect(getByText("me@example.com")).toBeTruthy();
});

test("asks the app for the identity of the wallet it shows", () => {
  const asked: string[] = [];
  renderHeader({ useHeaderIdentity: (address) => { asked.push(address); return {}; } });
  expect(asked[0]).toBe(ADDRESS);
});
