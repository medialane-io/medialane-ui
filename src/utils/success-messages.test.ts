import { expect, test } from "bun:test";
import { successMessages } from "./success-messages.js";
import { makeT } from "../i18n/make-t.js";

test("marketplace messages say only what the title and the asset name do not", () => {
  expect(successMessages.listed({ price: "5 STRK" })).toEqual({ title: "Listing created", description: "5 STRK" });
  expect(successMessages.offered({ price: "5 STRK" }).description).toBe("5 STRK");
  expect(successMessages.accepted({ price: "5 STRK" }).description).toBe("5 STRK");
  expect(successMessages.countered({ price: "5 STRK" }).description).toBe("5 STRK");
  expect(successMessages.transferred({ to: "0x12…ab" }).description).toBe("To 0x12…ab");
  expect(successMessages.archived()).toEqual({ title: "Asset archived" });
  expect(successMessages.cancelled({ kind: "listing" }).title).toBe("Listing cancelled");
  expect(successMessages.cancelled({ kind: "offer" }).title).toBe("Offer cancelled");
});

test("a purchase mentions copies only when more than one was bought", () => {
  expect(successMessages.purchased({ quantity: 1 }).description).toBeUndefined();
  expect(successMessages.purchased({ quantity: 3 }).description).toBe("3 copies");
});

test("publishing participants says the list is recorded", () => {
  expect(successMessages.participantsPublished({ count: 1 }).description).toBe("The list of 1 participant is recorded onchain.");
  expect(successMessages.participantsPublished({ count: 3 }).description).toContain("3 participants");
});

test("wallet, transfer and license messages name what happened", () => {
  expect(successMessages.walletActivated().title).toBe("Wallet activated");
  expect(successMessages.sent({ amount: "5", symbol: "STRK", to: "0x12…ab" }).description).toBe("5 STRK sent to 0x12…ab.");
  expect(successMessages.licenseGranted({ price: "10 STRK" }).description).toContain("listed for 10 STRK");
});

test("a message uses the t it is given, including plural forms", () => {
  const messages = {
    "Listing created": "Anúncio criado",
    "The list of {count} participant is recorded onchain.": { one: "A lista de {count} participante está registada.", other: "A lista de {count} participantes está registada." },
  };
  const t = makeT("pt", messages);
  expect(successMessages.listed({ price: "5 STRK" }, t)).toEqual({ title: "Anúncio criado", description: "5 STRK" });
  expect(successMessages.participantsPublished({ count: 2 }, t).description).toBe("A lista de 2 participantes está registada.");
});
