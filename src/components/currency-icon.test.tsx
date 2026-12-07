import { expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("next/image", () => ({ default: ({ alt, style }: { alt?: string; style?: React.CSSProperties }) => <img alt={alt} style={style} /> }));

const { CurrencyIcon } = await import("./currency-icon.js");

test("every currency icon takes the same square space, whatever the shape of its artwork", () => {
  for (const symbol of ["ETH", "USDC", "USDT", "STRK", "BTC"]) {
    expect(renderToStaticMarkup(<CurrencyIcon symbol={symbol} size={14} />)).toContain("width:14px;height:14px");
  }
});
