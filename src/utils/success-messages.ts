import { plainT, type T } from "../i18n/make-t.js";

export interface SuccessMessage {
  title: string;
  description?: string;
}

type Described = Required<SuccessMessage>;


export const successMessages = {
  listed: ({ price }: { price: string }, t: T = plainT): SuccessMessage => ({
    title: t("Listing created"),
    description: price,
  }),
  offered: ({ price }: { price: string }, t: T = plainT): SuccessMessage => ({
    title: t("Offer created"),
    description: price,
  }),
  accepted: ({ price }: { price: string }, t: T = plainT): SuccessMessage => ({
    title: t("Sale completed"),
    description: price,
  }),
  countered: ({ price }: { price: string }, t: T = plainT): SuccessMessage => ({
    title: t("Counter-offer created"),
    description: price,
  }),
  archived: (t: T = plainT): SuccessMessage => ({
    title: t("Asset archived"),
  }),
  transferred: ({ to }: { to: string }, t: T = plainT): SuccessMessage => ({
    title: t("Transfer completed"),
    description: t("To {to}", { to }),
  }),
  purchased: ({ quantity }: { quantity: number }, t: T = plainT): SuccessMessage => ({
    title: t("Purchase completed"),
    description: quantity > 1 ? t("{quantity} copies", { quantity }) : undefined,
  }),
  commented: (t: T = plainT): SuccessMessage => ({
    title: t("Comment published"),
    description: t("The comment appears within 30 seconds."),
  }),
  claimed: (t: T = plainT): SuccessMessage => ({
    title: t("Certificate claimed"),
    description: t("The certificate is recorded onchain in the wallet that claimed it."),
  }),
  bidPlaced: (t: T = plainT): SuccessMessage => ({
    title: t("Bid placed"),
    description: t("Your bid is recorded onchain."),
  }),
  bidAccepted: (t: T = plainT): SuccessMessage => ({
    title: t("Bid accepted"),
    description: t("The license is minted to the sponsor's wallet."),
  }),
  responseSent: (t: T = plainT): SuccessMessage => ({
    title: t("Response sent"),
    description: t("Your response is recorded onchain."),
  }),
  proposalWithdrawn: (t: T = plainT): SuccessMessage => ({
    title: t("Proposal withdrawn"),
    description: t("The proposal is closed onchain."),
  }),
  ownershipTransferred: ({ to }: { to: string }, t: T = plainT): SuccessMessage => ({
    title: t("Ownership transferred"),
    description: t("To {to}", { to }),
  }),
  certificateIssued: (t: T = plainT): Described => ({
    title: t("Certificate issued"),
    description: t("The certificate is recorded onchain in the participant's wallet."),
  }),
  passportReceived: (t: T = plainT): Described => ({
    title: t("The passport is yours"),
    description: t("Collect its NFTs and watch it fill up."),
  }),
  collectionAdded: (t: T = plainT): Described => ({
    title: t("Collection added"),
    description: t("It is in everyone's passport now."),
  }),
  participantsPublished: ({ count }: { count: number }, t: T = plainT): Described => ({
    title: t("Participants published"),
    description: t.plural(
      "The list of {count} participant is recorded onchain.",
      "The list of {count} participants is recorded onchain.",
      count,
    ),
  }),
  walletActivated: (t: T = plainT): Described => ({
    title: t("Wallet activated"),
    description: t("Your wallet is recorded onchain and can receive and send assets."),
  }),
  sent: ({ amount, symbol, to }: { amount: string; symbol: string; to: string }, t: T = plainT): Described => ({
    title: t("Transfer completed"),
    description: t("{amount} {symbol} sent to {to}.", { amount, symbol, to }),
  }),
  licenseGranted: ({ price }: { price: string }, t: T = plainT): SuccessMessage => ({
    title: t("License granted"),
    description: t("The remix is listed for {price}.", { price }),
  }),
  cancelled: ({ kind }: { kind: "listing" | "offer" }, t: T = plainT): SuccessMessage => ({
    title: kind === "offer" ? t("Offer cancelled") : t("Listing cancelled"),
    description: t("The order is cancelled onchain."),
  }),
};
