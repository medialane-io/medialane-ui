import { afterEach, beforeEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MedialaneApiError } from "@medialane/sdk";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { createFakeMarketplaceApp } from "../../testing/fake-marketplace-app.js";
import type { MedialaneApp } from "../medialane-app.js";
import { UsernameClaimSection } from "./username-claim-section.js";
import { ProfilePreview, type ProfileForm } from "./profile-preview.js";

let mine: { username: string | null; claim: { username: string; status: string; adminNotes?: string | null } | null };
let availability: () => Promise<{ available: boolean; reason?: string }>;
let submit: (username: string) => Promise<unknown>;
const steps: string[] = [];

function open(ui: React.ReactElement, app: Partial<MedialaneApp> = {}) {
  const client = {
    api: {
      creators: {
        myUsernameClaim: async () => mine,
        usernameAvailability: async () => availability(),
        submitUsernameClaim: async (username: string) => { steps.push(`submit ${username}`); return submit(username); },
      },
      rewards: { user: async () => null, config: async () => null },
    },
  } as unknown as MedialaneClient;
  const { Wrapper } = createFakeMarketplaceApp({ getClient: () => client, ensureSignedIn: async () => { steps.push("sign in"); }, ...app });
  return render(ui, { wrapper: Wrapper });
}

beforeEach(() => {
  steps.length = 0;
  mine = { username: null, claim: null };
  availability = async () => ({ available: true });
  submit = async (username) => { mine = { username: null, claim: { username, status: "PENDING" } }; return mine.claim; };
});
afterEach(() => cleanup());

async function typeName(view: ReturnType<typeof open>, name: string) {
  const input = await waitFor(() => view.getByLabelText("Username"));
  fireEvent.change(input, { target: { value: name } });
  return input;
}

test("claiming checks the name, signs in, submits and then shows the claim under review", async () => {
  const view = open(<UsernameClaimSection />);
  const input = await typeName(view, "An a!");
  expect((input as HTMLInputElement).value).toBe("ana");
  fireEvent.click(view.getByRole("button", { name: "Check" }));
  fireEvent.click(await waitFor(() => view.getByRole("button", { name: "Claim @ana" })));
  await waitFor(() => expect(view.getByText("Claim under review")).toBeTruthy());
  expect(steps).toEqual(["sign in", "submit ana"]);
});

test("a taken name shows the reason", async () => {
  availability = async () => ({ available: false, reason: "Username is reserved" });
  const view = open(<UsernameClaimSection />);
  await typeName(view, "admin");
  fireEvent.click(view.getByRole("button", { name: "Check" }));
  await waitFor(() => expect(view.getByRole("alert").textContent).toBe("Username is reserved"));
});

test("a failed availability check is shown and can be tried again", async () => {
  availability = async () => { throw new Error("Failed to fetch"); };
  const view = open(<UsernameClaimSection />);
  await typeName(view, "ana");
  fireEvent.click(view.getByRole("button", { name: "Check" }));
  await waitFor(() => expect(view.getByRole("alert").textContent).toBe("The connection to Medialane dropped before an answer arrived. Check the internet connection, then repeat this."));
  expect((view.getByRole("button", { name: "Check" }) as HTMLButtonElement).disabled).toBe(false);
});

test("a refused claim shows the backend's reason", async () => {
  submit = async () => { throw new MedialaneApiError(409, "Conflict", undefined, { error: "Username was just taken" } as never); };
  const view = open(<UsernameClaimSection />);
  await typeName(view, "ana");
  fireEvent.click(view.getByRole("button", { name: "Check" }));
  fireEvent.click(await waitFor(() => view.getByRole("button", { name: "Claim @ana" })));
  await waitFor(() => expect(view.getByRole("alert").textContent).toContain("Username was just taken"));
});

test("a rejected claim shows the reviewer's note and allows a new one", async () => {
  mine = { username: null, claim: { username: "ana", status: "REJECTED", adminNotes: "Belongs to a known artist" } };
  const view = open(<UsernameClaimSection />);
  await waitFor(() => expect(view.getByText("“Belongs to a known artist”")).toBeTruthy());
  expect(view.getByLabelText("Username")).toBeTruthy();
});

test("an active username links to the profile", async () => {
  mine = { username: "ana", claim: null };
  const view = open(<UsernameClaimSection />);
  const link = await waitFor(() => view.getByText("medialane.io/creator/ana"));
  expect(link.closest("a")?.getAttribute("href")).toBe("/creator/ana");
});

test("signed out, an app's own sign-in step replaces the form", async () => {
  const view = open(<UsernameClaimSection signIn={<button>Verify with wallet</button>} />, { signedIn: false });
  await waitFor(() => expect(view.getByRole("button", { name: "Verify with wallet" })).toBeTruthy());
  expect(view.queryByLabelText("Username")).toBeNull();
});

const form: ProfileForm = { name: "Ana Souza", bio: "Painter", avatarImage: "", websiteUrl: "", twitterUrl: "", discordUrl: "", telegramUrl: "https://t.me/ana" };

test("the profile preview shows the identity, name, bio and only the links that are set", () => {
  const view = open(<ProfilePreview form={form} username="ana" walletAddress="0xabc" />);
  expect(view.getByText("@ana")).toBeTruthy();
  expect(view.getByText("Ana Souza")).toBeTruthy();
  expect(view.getByText("Painter")).toBeTruthy();
  expect(view.getByTitle("Telegram")).toBeTruthy();
  expect(view.queryByTitle("Discord")).toBeNull();
  expect(view.getByText("View profile").closest("a")?.getAttribute("href")).toBe("/creator/ana");
});
