import { handlePath } from "@/lib/pot/handle";
import { cm } from "@/lib/pot/own";
import { radiusAt } from "@/lib/pot/pot";
import type { Piece } from "@/lib/types";

/** The outline of the pieces with their height and width. */
export function SizeDrawing({ pieces }: { pieces: Piece[] }) {
  const shapes = pieces.map(({ pot, at = [0, 0], lift = 0 }) => {
    const steps = Array.from({ length: 49 }, (_, i) => i / 48);
    const right = steps.map((t) => [
      at[0] + radiusAt(pot.radii, t),
      -(lift + t * pot.height),
    ]);
    const left = steps
      .map((t) => [at[0] - radiusAt(pot.radii, t), -(lift + t * pot.height)])
      .reverse();
    return { pot, at, lift, points: [...right, ...left] };
  });
  const all = shapes.flatMap(({ points }) => points);
  const low = Math.min(...all.map(([x]) => x));
  const high = Math.max(...all.map(([x]) => x));
  const top = Math.min(...all.map(([, y]) => y));
  const hand = Math.max(
    0,
    ...pieces.map(({ pot }) => (pot.handle ? pot.height * 0.36 : 0)),
  );
  const wide = high - low;
  const size = Math.max(wide, -top);
  const text = size * 0.075;
  const gap = size * 0.09;
  const mark = size * 0.022;
  const box = [
    low - gap - text * 4.4,
    top - gap * 0.4,
    wide + hand + gap + text * 4.4 + gap * 0.3,
    -top + gap * 2 + text * 1.3,
  ];

  return (
    <svg
      viewBox={box.map((n) => n.toFixed(1)).join(" ")}
      className="h-36 w-auto max-w-full"
      role="img"
      aria-label={`${cm(-top)} high and ${cm(wide)} wide`}
      fill="none"
      stroke="currentColor"
      strokeWidth={size * 0.007}
      strokeLinejoin="round"
    >
      {shapes.map(({ pot, at, lift, points }, i) => (
        <g key={i}>
          {pot.handle && (
            <path
              d={handlePath(pot)}
              transform={`translate(${at[0]} ${-lift})`}
              strokeWidth={size * 0.05}
              opacity={0.28}
            />
          )}
          <path
            d={`M${points.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}Z`}
            className="fill-tint"
          />
        </g>
      ))}
      <path
        d={`M${low} ${gap - mark}v${mark * 2}m0 ${-mark}H${high}m0 ${-mark}v${mark * 2}`}
      />
      <path
        d={`M${low - gap - mark} 0h${mark * 2}m${-mark} 0V${top}m${-mark} 0h${mark * 2}`}
      />
      <g stroke="none" className="fill-current" fontSize={text}>
        <text x={(low + high) / 2} y={gap + text * 1.25} textAnchor="middle">
          {cm(wide)}
        </text>
        <text
          x={low - gap - mark * 1.8}
          y={top / 2 + text * 0.35}
          textAnchor="end"
        >
          {cm(-top)}
        </text>
      </g>
    </svg>
  );
}
