import { afterEach, expect, mock, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { loadCatalog } from "./catalogs.js";

mock.module("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push() {}, replace() {}, prefetch() {} }), useSearchParams: () => new URLSearchParams() }));

const { I18nProvider } = await import("./provider.js");
const { SectionHeading } = await import("../components/section-heading.js");
const { ToggleGroup } = await import("../components/create-form-primitives.js");
const { EmptyOrError } = await import("../components/empty-or-error.js");
const { SiteFooter } = await import("../components/site-footer.js");
const { Select, SelectTrigger, SelectValue } = await import("../components/select.js");
const { IpTypeOptions } = await import("../components/ip-type-options.js");
const { DropFeatures } = await import("../components/drop/drop-features.js");

const messages = await loadCatalog("pt");

afterEach(cleanup);

const portuguese = (node: React.ReactNode) => render(<I18nProvider locale="pt" messages={messages}>{node}</I18nProvider>);

test("a section heading translates its link label", () => {
  const { getByText } = portuguese(<SectionHeading icon={null} title="Coleções" href="/collections" />);
  expect(getByText("Ver tudo")).toBeTruthy();
});

test("toggle options show Portuguese while the stored value stays English", () => {
  const { getByText } = portuguese(<ToggleGroup value="Not Allowed" options={["Allowed", "Not Allowed", "Share-Alike"]} onChange={() => {}} />);
  expect(getByText("Não permitido")).toBeTruthy();
  expect(getByText("Permitido")).toBeTruthy();
});

test("an empty state translates the title and description it is given in English", () => {
  const { getByText } = portuguese(
    <EmptyOrError isLoading={false} isEmpty emptyTitle="No offers sent yet" emptyDescription="Browse the marketplace to make offers on assets." />,
  );
  expect(getByText("Nenhuma oferta enviada ainda")).toBeTruthy();
});

test("tables of marked sentences render translated", () => {
  const footer = portuguese(<SiteFooter linkGroups={[]} />);
  expect(footer.getByText("Registros permanentes")).toBeTruthy();
  expect(footer.getByText("Taxa de 1% sobre serviços de monetização nos aplicativos da Medialane.")).toBeTruthy();
  cleanup();
  const drop = portuguese(<DropFeatures />);
  expect(drop.getByText("Cópias por ativo")).toBeTruthy();
  expect(drop.getByText("Uma obra ou várias, cada uma com suas cópias.")).toBeTruthy();
  expect(drop.getByText("Aberto ou por lista")).toBeTruthy();
});

test("content types show Portuguese while the stored value stays English", () => {
  const { getByRole } = portuguese(<Select open value="Photography"><SelectTrigger><SelectValue /></SelectTrigger><IpTypeOptions /></Select>);
  expect(getByRole("option", { name: "Fotografia" }).getAttribute("data-state")).toBe("checked");
  expect(getByRole("option", { name: "Publicações" })).toBeTruthy();
  expect(getByRole("option", { name: "Posts" })).toBeTruthy();
});
