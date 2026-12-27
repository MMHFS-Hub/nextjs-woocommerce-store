import { describe, expect, it } from "vitest";
import { handleSolid } from "@/kiln/handle";
import { sampleProducts } from "@/lib/catalog/sample";
import { decodePot, encodePot } from "@/lib/pot/code";
import { ownProduct } from "@/lib/pot/own";
import { PATH, pathOf } from "@/lib/pot/path";
import {
  grams,
  innerRadius,
  LIMITS,
  millilitres,
  priceOf,
  radiusAt,
  wallArea,
  widthOf,
  type Pot,
} from "@/lib/pot/pot";
import { SHAPES } from "@/lib/pot/shapes";
import { potToStl } from "@/lib/pot/stl";
import { LUMPS, press, pull } from "@/lib/pot/wheel";
import { clayFor, measures, thrown } from "@/lib/pot/worksheet";

const pot = (some: Partial<Pot>): Pot => ({
  height: 100,
  radii: Array(17).fill(40),
  glaze: "sea",
  dip: null,
  handle: false,
  ...some,
});
const lump = pot({
  height: LUMPS[1].clay.height,
  radii: [...LUMPS[1].clay.radii],
});

describe("a pot", () => {
  it("holds what a straight cup with thin walls holds", () => {
    const inside = innerRadius(pot({}), 0.5);
    const litres = (Math.PI * inside ** 2 * (90 - 6.5)) / 1000;

    expect(millilitres(pot({}))).toBeCloseTo(litres, -1);
  });

  it("is as large as the shop says, for every product", () => {
    for (const { name, details, colours } of sampleProducts) {
      const text = details.join(". ");
      const pots = colours[0].pieces!.map((piece) => piece.pot);
      const tallest = Math.max(...pots.map((one) => one.height));
      const widest = Math.max(...pots.map(widthOf));
      const fullest = Math.max(...pots.map(millilitres));

      const high = text.match(/(\d+)\scm high/)?.[1];
      const wide = text.match(/(\d+)\scm wide/)?.[1];
      const holds = text.match(/holds (\d+)\sml/i)?.[1];
      if (high) expect(Math.round(tallest / 10), name).toBe(Number(high));
      if (wide) expect(Math.round(widest / 10), name).toBe(Number(wide));
      if (holds) {
        expect(Math.abs(fullest / Number(holds) - 1), name).toBeLessThan(0.05);
      }
      // The page works out the size of a single piece by itself. Sets write theirs.
      if (pots.length > 1) {
        expect(high ?? wide, `${name} has a size`).toBeDefined();
      }
    }
  });

  it("costs more when it takes more clay, a handle or a second glaze", () => {
    const plain = priceOf(lump);

    expect(priceOf({ ...lump, height: 200 })).toBeGreaterThan(plain);
    expect(priceOf({ ...lump, handle: true })).toBeGreaterThan(plain);
    expect(
      priceOf({ ...lump, dip: { glaze: "chalk", depth: 0.4 } }),
    ).toBeGreaterThan(plain);
  });
});

describe("the wheel", () => {
  it("lets a pot grow when it is squeezed, and sink when it opens", () => {
    let narrow: Pick<Pot, "height" | "radii"> = lump;
    let open: Pick<Pot, "height" | "radii"> = lump;
    for (let i = 0; i < 10; i++) {
      narrow = press(narrow, 0.7, -2);
      open = press(open, 0.7, 2);
    }

    expect(narrow.height).toBeGreaterThan(lump.height);
    expect(open.height).toBeLessThan(lump.height);
    expect(radiusAt(narrow.radii, 0.7)).toBeLessThan(
      radiusAt(lump.radii, 0.7) - 10,
    );
  });

  it("does not lose or add clay when the rim is pulled up", () => {
    const tall = pull(lump, 60);
    const clayIn = ({ height, radii }: Pick<Pot, "height" | "radii">) =>
      height * radii.reduce((sum, r) => sum + r, 0);

    expect(tall.height).toBeCloseTo(lump.height + 60);
    expect(clayIn(tall) / clayIn(lump)).toBeCloseTo(1, 6);
    expect(Math.abs(wallArea(tall) / wallArea(lump) - 1)).toBeLessThan(0.02);
  });

  it("gives the clay back when hands press in and out again", () => {
    const there = press(lump, 0.5, 6);
    const back = press(there, 0.5, -6);

    expect(back.height).toBeCloseTo(lump.height, 1);
  });

  it("stays within its limits, however hard somebody pushes", () => {
    let clay: Pick<Pot, "height" | "radii"> = lump;
    for (let i = 0; i < 400; i++) {
      const at = ((i * 7) % 11) / 10;
      clay = i % 9 ? press(clay, at, i % 2 ? 14 : -14) : pull(clay, 40);
    }

    expect(clay.height).toBeGreaterThanOrEqual(LIMITS.height.low);
    expect(clay.height).toBeLessThanOrEqual(LIMITS.height.high);
    for (const r of clay.radii) {
      expect(r).toBeGreaterThanOrEqual(LIMITS.radius.low - 0.01);
      expect(r).toBeLessThanOrEqual(LIMITS.radius.high + 0.01);
    }
  });
});

describe("the link to a pot", () => {
  const design = pot({
    ...SHAPES.vase,
    glaze: "ink",
    dip: { glaze: "straw", depth: 0.3 },
    handle: true,
  });

  it("brings back the same pot", () => {
    const back = decodePot(encodePot(design))!;

    expect(back).toMatchObject({ glaze: "ink", handle: true });
    expect(back.dip?.glaze).toBe("straw");
    expect(back.dip?.depth).toBeCloseTo(0.3, 2);
    expect(back.height).toBeCloseTo(design.height, 1);
    back.radii.forEach((r, i) => expect(r).toBeCloseTo(design.radii[i], 1));
  });

  it("stays the same when it is opened and saved again", () => {
    const code = encodePot(design);

    expect(encodePot(decodePot(code)!)).toBe(code);
  });

  it.each(["", "abc", "%%%", "A".repeat(40), "_".repeat(40)])(
    "does not make a pot out of %j",
    (text) => expect(decodePot(text)).toBeNull(),
  );

  it("does not accept a link that was cut off", () => {
    expect(decodePot(encodePot(design).slice(0, -4))).toBeNull();
  });

  it("decides the price, so nobody can change it in the browser", () => {
    const code = encodePot(design);

    expect(ownProduct(code)?.price).toBe(priceOf(decodePot(code)!));
    expect(ownProduct("not-a-pot")).toBeNull();
  });
});

describe("the potter's work sheet", () => {
  it("measures a vase at rim, neck, belly and foot", () => {
    const list = measures(pot(SHAPES.vase));

    expect(list.map((one) => one.name)).toEqual([
      "Rim",
      "Neck",
      "Belly",
      "Foot",
    ]);
    expect(list[2].across).toBeCloseTo(widthOf(pot(SHAPES.vase)), 0);
  });

  it("leaves out places that a bowl does not have", () => {
    expect(measures(pot(SHAPES.bowl)).map((one) => one.name)).toEqual([
      "Rim",
      "Foot",
    ]);
  });

  it("asks for a larger piece and more clay than the finished one", () => {
    expect(thrown(88)).toBeCloseTo(100);
    expect(clayFor(lump)).toBeGreaterThan(grams(lump) * 1.3);
  });
});

describe("the 3D model", () => {
  it.each(Object.entries(SHAPES))(
    "of the %s is one closed line from axis to axis",
    (_, shape) => {
      const { shape: line, skin } = pathOf(pot(shape));

      expect(line[0]).toBe(0);
      expect(line[(PATH - 1) * 4]).toBe(0);
      for (let i = 0; i < PATH; i++) {
        expect(Math.hypot(line[i * 4 + 2], line[i * 4 + 3])).toBeCloseTo(1, 3);
        expect(skin[i * 4]).toBeGreaterThanOrEqual(0);
        expect(skin[i * 4]).toBeLessThanOrEqual(1);
      }
    },
  );

  it("is darker inside a bottle than inside a bowl", () => {
    const floor = (shape: Pot) => pathOf(shape).skin[(PATH - 1) * 4];

    expect(floor(pot(SHAPES.bottle))).toBeLessThan(floor(pot(SHAPES.bowl)) / 4);
  });

  it.each([
    ["vase", pot(SHAPES.vase), 0.05],
    ["mug", pot({ ...SHAPES.mug, handle: true }), 0.03],
  ])("prints: the %s is closed and weighs what it should", (_, one, off) => {
    const more = one.handle ? handleSolid(one) : [];
    const view = new DataView(potToStl(one, more));
    const count = view.getUint32(80, true);
    const edges = new Map<string, number>();
    let volume = 0;

    expect(view.byteLength).toBe(84 + count * 50);
    for (let i = 0; i < count; i++) {
      const [a, b, c] = [1, 2, 3].map((k) =>
        [0, 1, 2].map((m) =>
          view.getFloat32(84 + i * 50 + k * 12 + m * 4, true),
        ),
      );
      volume +=
        (a[0] * (b[1] * c[2] - b[2] * c[1]) -
          a[1] * (b[0] * c[2] - b[2] * c[0]) +
          a[2] * (b[0] * c[1] - b[1] * c[0])) /
        6;
      const names = [a, b, c].map((p) =>
        p.map((x) => (Math.round(x * 100) / 100 + 0).toFixed(2)).join(),
      );
      for (let k = 0; k < 3; k++) {
        const [from, to] = [names[k], names[(k + 1) % 3]];
        const key = from < to ? `${from}|${to}` : `${to}|${from}`;
        edges.set(key, (edges.get(key) ?? 0) + (from < to ? 1 : -1));
      }
    }

    // Every edge is used once in each direction, so there is no hole anywhere.
    expect([...edges.values()].every((sum) => sum === 0)).toBe(true);
    const weight = (volume / 1000) * 2.2;
    expect(Math.abs(weight / grams(one) - 1)).toBeLessThan(off);
  });
});
