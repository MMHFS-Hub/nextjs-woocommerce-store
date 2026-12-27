import { useId } from "react";
import { handlePath } from "@/lib/pot/handle";
import { FLOOR_THICK, innerRadius, radiusAt, type Pot } from "@/lib/pot/pot";
import { clayFor, glazing, measures, thrown } from "@/lib/pot/worksheet";

const cm = (mm: number) => (mm / 10).toFixed(1);

/** The order as the potter sees it: a cut through the piece, with its measures. */
export function Worksheet({ pot, quantity }: { pot: Pot; quantity: number }) {
  const list = measures(pot);
  const rows = [
    { name: "Height", mm: pot.height },
    ...list.map(({ name, across }) => ({ name, mm: across })),
  ];

  return (
    <article className="grid items-center gap-x-10 gap-y-6 border border-line p-5 sm:p-8 md:grid-cols-[1fr_1fr]">
      <Section pot={pot} />
      <div>
        <table className="w-full text-right">
          <thead>
            <tr className="border-b border-line text-muted [&_th]:pb-2 [&_th]:font-normal">
              <th scope="col" className="text-left">
                In centimetres
              </th>
              <th scope="col">On the wheel</th>
              <th scope="col">After the fire</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ name, mm }) => (
              <tr
                key={name}
                className="border-b border-line [&>*]:py-2.5 [&>*]:font-normal"
              >
                <th scope="row" className="text-left">
                  {name}
                </th>
                <td>{cm(thrown(mm))}</td>
                <td>{cm(mm)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-2">
          <dt className="text-muted">Clay</dt>
          <dd>{clayFor(pot).toLocaleString("en-US")} g</dd>
          <dt className="text-muted">Glaze</dt>
          <dd>{glazing(pot)}</dd>
          {pot.handle && (
            <>
              <dt className="text-muted">Handle</dt>
              <dd>One, pulled</dd>
            </>
          )}
          <dt className="text-muted">Pieces</dt>
          <dd>{quantity}</dd>
        </dl>
      </div>
    </article>
  );
}

/** Left: the cut wall. Right: the outside. */
function Section({ pot }: { pot: Pot }) {
  const id = useId();
  const { height, radii, dip } = pot;
  const steps = 48;
  const line = (radius: (t: number) => number, from: number, side: 1 | -1) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = from + (1 - from) * (i / steps);
      return `${(side * radius(t)).toFixed(1)} ${(-t * height).toFixed(1)}`;
    });
  const outside = (t: number) => radiusAt(radii, t);
  const floor = FLOOR_THICK / height;
  const left = line(outside, 0, -1);
  const inner = line((t) => innerRadius(pot, t), floor, -1).reverse();
  const wall = `M0 0L${left.join("L")}L${inner.join("L")}L0 ${-FLOOR_THICK}Z`;
  const right = `M0 0L${line(outside, 0, 1).join("L")}L0 ${-height}`;

  const wide = Math.max(...radii);
  const size = Math.max(height * 1.16, wide * 2 * (pot.handle ? 1.85 : 1.62));
  const text = size * 0.044;
  const column =
    wide + (pot.handle ? Math.min(34, height * 0.36) : 0) + size * 0.05;

  // Labels keep their distance, even where two measures lie close together.
  const gap = text * 1.7;
  const labels = measures(pot).map((one) => ({ ...one, y: -one.at }));
  for (let i = 1; i < labels.length; i++) {
    labels[i].y = Math.max(labels[i].y, labels[i - 1].y + gap);
  }
  const over = Math.max(0, (labels.at(-1)?.y ?? 0) - text * 0.4);
  for (const label of labels) label.y -= over;

  const line0 = size * 0.0022;
  return (
    <svg
      viewBox={`${-wide - size * 0.19} ${-height - size * 0.06} ${wide + column + size * 0.4} ${height + size * 0.11}`}
      role="img"
      aria-label={`Cut through the piece, ${cm(height)} centimetres high`}
      className="max-h-[26rem] w-full"
      fontSize={text}
    >
      <defs>
        <pattern
          id={`${id}h`}
          width={size * 0.016}
          height={size * 0.016}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path
            d={`M0 0V${size * 0.016}`}
            stroke="currentColor"
            strokeWidth={line0 * 2}
          />
        </pattern>
      </defs>
      <path d={wall} fill={`url(#${id}h)`} />
      <g fill="none" stroke="currentColor" strokeWidth={line0 * 2}>
        <path d={wall} />
        <path d={right} />
        {dip && (
          <path
            d={`M0 ${-height * (1 - dip.depth)}H${outside(1 - dip.depth)}`}
            strokeDasharray={`${size * 0.012} ${size * 0.008}`}
          />
        )}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth={line0}>
        <path
          d={`M0 ${size * 0.03}V${-height - size * 0.04}`}
          strokeDasharray={`${size * 0.04} ${size * 0.01} ${size * 0.008} ${size * 0.01}`}
        />
        <path
          d={`M${-wide - size * 0.03} 0H${-wide - size * 0.09}m${size * 0.02} 0V${-height}m${-size * 0.02} 0h${size * 0.06}`}
        />
        {labels.map(({ name, at, across, y }) => (
          <path
            key={name}
            d={`M${across / 2 + size * 0.012} ${-at}L${column} ${y}h${size * 0.02}`}
          />
        ))}
      </g>
      {pot.handle && (
        <g fill="none">
          <path
            d={handlePath(pot)}
            stroke="currentColor"
            strokeWidth={8.2 + line0 * 2}
          />
          <path
            d={handlePath(pot)}
            stroke="#fff"
            strokeWidth={8.2 - line0 * 2}
          />
          <path d={right} stroke="currentColor" strokeWidth={line0 * 2} />
        </g>
      )}
      <g fill="currentColor">
        <text
          textAnchor="middle"
          transform={`translate(${-wide - size * 0.09} ${-height / 2}) rotate(-90)`}
        >
          {cm(height)}
        </text>
        {labels.map(({ name, across, y }) => (
          <text key={name} x={column + size * 0.03} y={y + text * 0.34}>
            ⌀ {cm(across)}
          </text>
        ))}
      </g>
    </svg>
  );
}
