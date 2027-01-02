export type StampInk = "purple" | "rose" | "orange" | "maeve";
export type StampShape = "round" | "oval" | "plate" | "octagon";

const INKS: StampInk[] = ["rose", "orange", "purple", "maeve"];
const SHAPES: StampShape[] = ["round", "plate", "octagon", "oval"];

/** How a stamp looks, from its address alone, so it is the same everywhere and for everyone. */
export function stampLook(address: string): { ink: StampInk; shape: StampShape; turn: number } {
  const seed = BigInt(address);
  return { ink: INKS[Number(seed % 4n)]!, shape: SHAPES[Number((seed / 4n) % 4n)]!, turn: Number((seed / 16n) % 19n) - 9 };
}

const LINE = 11;
const LINES = 3;

/** An event's name as at most three short lines, cut with an ellipsis when it doesn't fit. */
export function stampLines(name: string): string[] {
  const lines: string[] = [];
  for (const word of name.trim().split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && [...last, " ", ...word].length <= LINE) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const shown = lines.slice(0, LINES).map((line) => ([...line].length > LINE ? `${[...line].slice(0, LINE - 1).join("")}…` : line));
  if (lines.length > LINES && !shown[LINES - 1]!.endsWith("…")) shown[LINES - 1] = `${[...shown[LINES - 1]!].slice(0, LINE - 1).join("")}…`;
  return shown;
}
