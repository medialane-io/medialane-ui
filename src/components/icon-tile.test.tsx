import { expect, test, afterEach } from "bun:test";
import { cleanup, render } from "@testing-library/react";

const { IconTile } = await import("./icon-tile.js");

afterEach(() => cleanup());

test("an icon tile is white on brand blue, red when destructive", () => {
  const { getByText } = render(
    <>
      <IconTile>A</IconTile>
      <IconTile destructive>B</IconTile>
    </>,
  );
  expect(getByText("A").className).toContain("bg-primary");
  expect(getByText("A").className).toContain("text-white");
  expect(getByText("B").className).toContain("bg-destructive");
});

test("an icon tile keeps the logo's rounded-square shape at every size", () => {
  const { getByText } = render(
    <>
      <IconTile size="sm">S</IconTile>
      <IconTile size="lg">L</IconTile>
    </>,
  );
  expect(getByText("S").className).toContain("rounded-[30%]");
  expect(getByText("L").className).toContain("rounded-[30%]");
  expect(getByText("S").className).not.toContain("rounded-full");
});

test("an icon tile's glyph fills most of the tile, like the logo", () => {
  const { getByText } = render(<IconTile size="md">M</IconTile>);
  expect(getByText("M").className).toContain("[&_svg]:h-[30px]");
  expect(getByText("M").className).toContain("[&_svg]:stroke-[2.25]");
});
