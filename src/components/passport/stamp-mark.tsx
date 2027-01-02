"use client";

import { useId, type SVGProps } from "react";
import { cn } from "../../utils/cn.js";
import { stampLines, stampLook, type StampShape } from "../../utils/passport-stamp.js";

const ink = (name: string) => `hsl(var(--brand-${name}))`;

function Outline({ shape, inset = 0, ...line }: { shape: StampShape; inset?: number } & Pick<SVGProps<SVGElement>, "fill" | "stroke" | "strokeWidth" | "strokeDasharray" | "opacity">) {
  const i = inset;
  if (shape === "round") return <circle cx="80" cy="80" r={72 - i} {...line} />;
  if (shape === "oval") return <ellipse cx="80" cy="80" rx={76 - i} ry={54 - i} {...line} />;
  if (shape === "plate") return <rect x={5 + i} y={30 + i} width={150 - 2 * i} height={100 - 2 * i} rx={14 - i / 2} {...line} />;
  const [a, b, c] = [8 + i, 152 - i, 30 + i * 0.6];
  return <path d={`M${a + c},${a + 12} H${b - c} L${b},${a + 12 + c} V${b - 12 - c} L${b - c},${b - 12} H${a + c} L${a},${b - 12 - c} V${a + 12 + c} Z`} {...line} />;
}

function Name({ lines, fill, weight }: { lines: string[]; fill: string; weight: number }) {
  const longest = Math.max(...lines.map((line) => [...line].length));
  const size = Math.min(34, Math.floor(118 / Math.max(longest * 0.6, 1)), lines.length === 3 ? 22 : 34);
  const top = 80 - ((lines.length - 1) * size * 1.1) / 2 + size * 0.35;
  return (
    <text textAnchor="middle" fill={fill} fontSize={size} fontWeight={weight} className="font-display">
      {lines.map((line, i) => <tspan key={i} x="80" y={top + i * size * 1.1}>{line}</tspan>)}
    </text>
  );
}

export interface StampMarkProps {
  /** The stamp's collection, which decides how it looks. */
  address: string;
  name: string;
  held: boolean;
  /** In all the brand's colors, for the moment it arrives. */
  gradient?: boolean;
  className?: string;
}

/** One event's stamp: inked once it is held, and until then an outline waiting for it. */
export function StampMark({ address, name, held, gradient, className }: StampMarkProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const look = stampLook(address);
  const lines = stampLines(name);
  const turn = { transform: `rotate(${look.turn}deg)` };

  if (!held) {
    return (
      <svg viewBox="0 0 160 160" aria-hidden data-stamp="waiting" className={cn("text-muted-foreground", className)} style={turn}>
        <Outline shape={look.shape} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 6" opacity=".55" />
        <Name lines={lines} fill="currentColor" weight={600} />
      </svg>
    );
  }
  const color = gradient ? `url(#${id}g)` : ink(look.ink);
  return (
    <svg viewBox="0 0 160 160" aria-hidden data-stamp="held" className={className} style={turn}>
      <defs>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="160" y2="160">
          <stop offset="0" stopColor={ink("purple")} />
          <stop offset=".55" stopColor={ink("rose")} />
          <stop offset="1" stopColor={ink("orange")} />
        </linearGradient>
        <filter id={`${id}w`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed={look.turn + 10} result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4 3.35" result="m" />
          <feComposite in="SourceGraphic" in2="m" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id}w)`}>
        <Outline shape={look.shape} fill="none" stroke={color} strokeWidth="4" />
        <Outline shape={look.shape} inset={7} fill="none" stroke={color} strokeWidth="1.5" />
        <Name lines={lines} fill={color} weight={800} />
      </g>
    </svg>
  );
}
