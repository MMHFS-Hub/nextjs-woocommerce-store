import { useId } from "react";
import { glazeOf } from "@/lib/pot/glazes";
import { handlePath } from "@/lib/pot/handle";
import { radiusAt, type Pot } from "@/lib/pot/pot";

const CLAY = { hex: "#8a7361", thin: "#94806f", thick: "#5d4b3d" };

/** A small drawing of a pot, made from the same numbers as the 3D view. */
export function PotDrawing({
  pot,
  label,
  clay = false,
}: {
  pot: Pot;
  /** Leave it empty where the words beside it say the same. */
  label: string;
  /** Draws it as wet clay, before it has a glaze. */
  clay?: boolean;
}) {
  const id = useId();
  const { height, radii, dip, handle } = pot;
  const steps = 40;
  const right: string[] = [];
  const left: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = radiusAt(radii, t).toFixed(1);
    const y = (height * (1 - t)).toFixed(1);
    right.push(`${r} ${y}`);
    left.unshift(`-${r} ${y}`);
  }
  const rim = radiusAt(radii, 1);
  const flat = Math.min(rim * 0.2, height * 0.3);
  const line = `M${right.join("L")}A${rim} ${flat} 0 0 1 -${rim} 0L${left.slice(1).join("L")}Q0 ${height + radiusAt(radii, 0) * 0.14} ${right[0]}Z`;
  const wide = Math.max(...radii) + (handle ? 20 : 0);
  const size = Math.max(wide * 2, height + flat) * 1.42;
  const glaze = clay ? CLAY : glazeOf(pot.glaze);
  const over = dip && !clay ? glazeOf(dip.glaze) : glaze;
  const middle = height * 0.52;

  return (
    <svg
      viewBox={`${-size / 2} ${middle - size / 2} ${size} ${size}`}
      role="img"
      aria-label={label}
      aria-hidden={label === ""}
      className="aspect-square w-full bg-wall"
    >
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".62" stopColor="#000" stopOpacity=".05" />
          <stop offset="1" stopColor="#000" stopOpacity=".36" />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#2b261d" stopOpacity=".5" />
          <stop offset="1" stopColor="#2b261d" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <path d={line} />
        </clipPath>
      </defs>
      <ellipse
        cx={radiusAt(radii, 0) * 0.35}
        cy={height}
        rx={wide * 1.15}
        ry={wide * 0.2}
        fill={`url(#${id}g)`}
      />
      {handle && (
        <path
          d={handlePath(pot)}
          transform={`translate(0 ${height})`}
          fill="none"
          stroke={over.hex}
          strokeWidth="9"
        />
      )}
      <g clipPath={`url(#${id}c)`}>
        <rect
          x={-wide}
          y={-flat}
          width={wide * 2}
          height={height * 1.3}
          fill={glaze.hex}
        />
        {dip && !clay && (
          <rect
            x={-wide}
            y={-flat}
            width={wide * 2}
            height={flat + height * dip.depth}
            fill={over.hex}
          />
        )}
        {!clay && (
          <rect
            x={-wide}
            y={height - 6}
            width={wide * 2}
            height={wide}
            fill="#a57c55"
          />
        )}
        <rect
          x={-wide}
          y={-flat}
          width={wide * 2}
          height={height * 1.3}
          fill={`url(#${id}s)`}
        />
      </g>
      <ellipse cy="0" rx={rim} ry={flat} fill={over.thin} />
      <ellipse
        cy={flat * 0.08}
        rx={rim - 4}
        ry={Math.max(1, flat - 1.6)}
        fill={over.thick}
      />
      <ellipse
        cy={flat * 0.08}
        rx={rim - 4}
        ry={Math.max(1, flat - 1.6)}
        fill="#000"
        opacity=".34"
      />
    </svg>
  );
}
