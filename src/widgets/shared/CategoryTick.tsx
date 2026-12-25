import type { CSSProperties } from "react";

interface CategoryTickProps {
  x: number;
  y: number;
  /** What is drawn, already fitted; an empty string draws nothing. */
  text: string;
  /** The whole name, offered on hover when `text` is a shortened form. */
  name: string;
  /** Degrees; 0 centres the name under its band. */
  tilt?: number;
  /** Under a column, or to the left of a row. */
  side?: "below" | "left";
  style: CSSProperties;
}

/** A category name along an axis. */
export function CategoryTick({ x, y, text, name, tilt = 0, side = "below", style }: CategoryTickProps) {
  if (!text) return null;
  return (
    <g>
      {text !== name && <title>{name}</title>}
      <text
        x={x}
        y={y}
        dy={side === "left" ? "0.355em" : "0.71em"}
        textAnchor={side === "left" || tilt ? "end" : "middle"}
        transform={tilt ? `rotate(${-tilt}, ${x}, ${y})` : undefined}
        style={style}
      >
        {text}
      </text>
    </g>
  );
}
