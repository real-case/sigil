import type { CSSProperties } from "react";
import type { CategoryAxisLayout, RowAxisLayout } from "./label-layout.js";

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

interface TickPosition {
  x: number | string;
  y: number | string;
  index: number;
}

const bare = { axisLine: false, tickLine: false, interval: 0 } as const;

/** Props of a Recharts `<XAxis>` that names the columns as laid out. */
export function columnAxisProps(layout: CategoryAxisLayout, names: readonly string[], style: CSSProperties) {
  return {
    ...bare,
    height: layout.height,
    tick: ({ x, y, index }: TickPosition) => (
      <CategoryTick x={Number(x)} y={Number(y)} text={layout.texts[index] ?? ""} name={names[index] ?? ""} tilt={layout.tilt} style={style} />
    ),
  };
}

/** Props of a Recharts `<YAxis>` that names the rows as laid out. */
export function rowAxisProps(layout: RowAxisLayout, names: readonly string[], style: CSSProperties) {
  return {
    ...bare,
    width: layout.width,
    tick: ({ x, y, index }: TickPosition) => (
      <CategoryTick x={Number(x)} y={Number(y)} text={layout.texts[index] ?? ""} name={names[index] ?? ""} side="left" style={style} />
    ),
  };
}
