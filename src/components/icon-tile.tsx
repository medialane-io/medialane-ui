import * as React from "react";
import { cn } from "../utils/cn.js";

const SIZES = {
  sm: "h-8 w-8 text-sm [&_svg]:h-[22px] [&_svg]:w-[22px]",
  md: "h-11 w-11 text-base [&_svg]:h-[30px] [&_svg]:w-[30px]",
  lg: "h-16 w-16 text-xl [&_svg]:h-[42px] [&_svg]:w-[42px]",
} as const;

const LOGO_CORNER = "rounded-[30%]";

export interface IconTileProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: keyof typeof SIZES;
  destructive?: boolean;
}

export function IconTile({ size = "md", destructive, className, ...props }: IconTileProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-bold text-white [&_svg]:stroke-[2.25]",
        destructive ? "bg-destructive" : "bg-primary",
        LOGO_CORNER,
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
