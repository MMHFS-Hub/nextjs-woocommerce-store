import { Raycaster, Vector2, Vector3 } from "three";
import { radiusAt, type Pot } from "@/lib/pot/pot";
import { press, pull } from "@/lib/pot/wheel";
import type { View } from "@/lib/types";
import { Stage, type Piece } from "./stage";

export type Clay = Pick<Pot, "height" | "radii">;
export type Phase = "clay" | "raw" | "fired";

export type SceneOptions = {
  wheel: boolean;
  /** The photo of the empty table, without its ending. */
  plate: string;
  /** For people who asked for less movement. */
  still: boolean;
  /** How far away the camera stays from the clay at least, in millimetres. */
  distance?: number;
  /** Hands have changed the clay. */
  onClay?: (clay: Clay) => void;
  onTouch?: () => void;
  /** Where the hand touches the wall, for the ring under the pointer. */
  onHand?: (
    at: { x: number; y: number; on: boolean; hint?: boolean } | null,
  ) => void;
};

const near = (from: number, to: number, dt: number, speed: number) =>
  to + (from - to) * Math.exp(-dt * speed);
const clamp = (x: number, low: number, high: number) =>
  Math.min(high, Math.max(low, x));
const ease = (t: number) => t * t * (3 - 2 * t);

/** How large a group of pieces is: height and half of the width. */
export function sizeOf(pieces: Piece[]) {
  let high = 0;
  let wide = 0;
  for (const { pot, at = [0, 0], lift = 0 } of pieces) {
    high = Math.max(high, pot.height + lift);
    const own = Math.max(...pot.radii) + (pot.handle ? 14 : 0);
    wide = Math.max(wide, Math.hypot(...at) + own);
  }
  return { high, wide };
}

/** The camera for pieces that were never photographed. */
export function viewOf(pieces: Piece[]): View {
  const { high, wide } = sizeOf(pieces);
  const size = Math.max(high * 1.05, wide * 2);
  // Flat things are looked at from higher up.
  const rise = clamp(30 - (high / (wide * 2)) * 15, 10, 36);
  return { high: high * 0.47 + 6, far: size * 4.6 + 130, rise };
}

const RAD = Math.PI / 180;
/** Half of what a photo shows from top to bottom, at a distance of one. */
const PHOTO = 0.18;

async function open(plate: string) {
  const image = document.createElement("img");
  for (const type of ["avif", "webp"]) {
    image.src = `${plate}.${type}`;
    try {
      await image.decode();
      return image;
    } catch {
      // Older browsers read the second one.
    }
  }
  throw new Error(`No picture of ${plate}`);
}

type Tween = {
  passed: number;
  long: number;
  step: (t: number) => void;
  done?: () => void;
};

/** A stage that moves: the wheel turns, hands shape the clay, the kiln burns. */
export class PotScene {
  readonly stage: Stage;
  private pieces: Piece[] = [];
  private clay: Clay | null = null;
  private frame = 0;
  private last = 0;
  private awake = true;
  private visible = true;
  private onScreen = true;
  private spin = 0;
  private speed: number;
  private speedGoal: number;
  private turn = 0;
  private turnGoal = 0;
  private rise = 0.27;
  private riseGoal = 0.27;
  private far = 1000;
  private farGoal = 1000;
  private high = 80;
  private highGoal = 80;
  private readonly free = { x: 0, y: 0 };
  private readonly freeGoal = { x: 0, y: 0 };
  private wobble = 0;
  private shaping = 0;
  private tweens: Tween[] = [];
  private readonly rays = new Raycaster();
  private readonly cleanups: (() => void)[] = [];
  private width = 1;
  private height = 1;
  private density = Math.min(window.devicePixelRatio || 1, 2);
  private lastFrame = 0;
  private average = 16;
  private counted = 0;
  private pacing = true;
  private sharper: { density: number; average: number } | null = null;
  private grip: {
    at: number;
    x: number;
    y: number;
    id: number;
    rim: boolean;
  } | null = null;
  private drag: { x: number; y: number; id: number } | null = null;
  /** Clay can be shaped with the hands at the moment. */
  open = true;
  /** Done when the first picture can be shown. */
  readonly ready: Promise<void>;
  private plate = "";
  private gone = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly options: SceneOptions,
  ) {
    this.stage = new Stage(canvas, { wheel: options.wheel });
    this.ready = this.setPlate(options.plate);
    this.speed = this.speedGoal = options.wheel && !options.still ? 6.4 : 0;
    this.listen();
    this.resize();
  }

  // What is shown

  /** Changes the paper under the pots. The new colour fades in. */
  async setPlate(plate: string) {
    if (plate === this.plate) return;
    const first = !this.plate;
    this.plate = plate;
    const image = await open(plate);
    if (this.plate !== plate || this.gone) return;
    this.stage.setPlate(image);
    this.wake();
    if (first || this.options.still) return;
    const { uPlateNow } = this.stage.uniforms;
    uPlateNow.value = 0;
    this.run(0.8, (t) => {
      uPlateNow.value = ease(t);
    });
  }

  setPieces(pieces: Piece[], { jump = false, view = viewOf(pieces) } = {}) {
    this.pieces = pieces;
    this.clay = null;
    this.farGoal = view.far;
    this.highGoal = view.high;
    this.riseGoal = view.rise * RAD;
    if (jump) {
      this.far = this.farGoal;
      this.high = this.highGoal;
      this.rise = this.riseGoal;
    }
    this.place();
    this.wake();
  }

  /** New glazes run down from the rim, over the old ones. */
  pour(pieces: Piece[], view?: View) {
    const before = this.pieces;
    const same =
      before.length === pieces.length &&
      pieces.every(({ pot }, i) => pot.radii === before[i].pot.radii);
    if (!same || this.options.still) return this.setPieces(pieces, { view });
    const { uPour } = this.stage.uniforms;
    this.pieces = pieces;
    this.stage.keepSkins(before);
    uPour.value = 0;
    this.place();
    this.run(1.1, (t) => {
      uPour.value = t;
    });
  }

  setClay(pot: Pot, { jump = false } = {}) {
    this.pieces = [{ pot }];
    this.clay = { height: pot.height, radii: pot.radii };
    this.frameClay(jump);
    this.place();
    this.shaping = 0.25;
    this.wake();
  }

  private frameClay(jump: boolean) {
    const { high } = sizeOf(this.pieces);
    // The wheel stays about the same size. Tall pots make the camera step back.
    const far = 860 + Math.max(0, high - 90) * 2.7;
    this.farGoal = Math.max(far, this.options.distance ?? 0);
    this.highGoal = 12 + high * 0.42;
    this.riseGoal = 0.29;
    if (!jump) return;
    this.far = this.farGoal;
    this.high = this.highGoal;
    this.rise = this.riseGoal;
  }

  /** Lets invisible hands turn one shape into another. */
  shape(to: Clay, seconds: number, tell = true) {
    const from = this.clay;
    const [piece] = this.pieces;
    if (!from || !piece) return Promise.resolve();
    if (this.options.still) seconds = 0.001;
    return new Promise<void>((done) => {
      this.run(
        seconds,
        (t) => {
          // Lower parts move first, as under real hands.
          const radii = from.radii.map((r, i) => {
            const share = ease(
              clamp(t * 1.45 - (i / (from.radii.length - 1)) * 0.45, 0, 1),
            );
            return r + (to.radii[i] - r) * share;
          });
          const height =
            from.height +
            (to.height - from.height) * ease(clamp(t * 1.15 - 0.1, 0, 1));
          this.clay = t >= 1 ? to : { radii, height };
          this.pieces = [{ pot: { ...piece.pot, ...this.clay } }];
          this.shaping = 0.2;
          this.wobble = Math.max(this.wobble, 0.25 * Math.sin(Math.PI * t));
          this.frameClay(false);
          this.place();
          if (tell) this.options.onClay?.(this.clay);
        },
        done,
      );
    });
  }

  phase(next: Phase, { jump = false } = {}) {
    const { uniforms } = this.stage;
    const from = {
      fired: uniforms.uFired.value,
      wheel: uniforms.uWheel.value,
    };
    const to = {
      clay: { fired: 0, wheel: 1 },
      raw: { fired: 1, wheel: 1 },
      fired: { fired: 1, wheel: 0 },
    }[next];
    this.open = next === "clay";
    this.speedGoal = this.options.still
      ? 0
      : next === "clay"
        ? 6.4
        : next === "raw"
          ? 0.5
          : 0.22;
    const set = (t: number) => {
      uniforms.uFired.value =
        from.fired + (to.fired - from.fired) * ease(clamp(t * 2.2, 0, 1));
      uniforms.uWheel.value = from.wheel + (to.wheel - from.wheel) * ease(t);
    };
    if (next !== "clay") {
      // The skin has to be painted before the clay turns into it.
      uniforms.uFired.value = Math.max(from.fired, 0.001);
      this.stage.setPowder(next === "raw");
    }
    if (jump || this.options.still) set(1);
    else this.run(1.3, set);
    this.wake();
  }

  /**
   * Into the kiln: dark, glowing, and out again with the finished glaze.
   * @param tell gets the temperature in degrees while it burns, and null when the kiln opens
   */
  fire(tell?: (degrees: number | null) => void) {
    const { uniforms } = this.stage;
    this.speedGoal = 0;
    this.open = false;
    if (this.options.still) {
      this.phase("fired");
      return Promise.resolve();
    }
    return new Promise<void>((done) => {
      this.run(
        4.4,
        (t) => {
          uniforms.uDark.value =
            ease(clamp(t / 0.2, 0, 1)) *
            (1 - ease(clamp((t - 0.66) / 0.3, 0, 1)));
          uniforms.uHeat.value =
            ease(clamp((t - 0.1) / 0.34, 0, 1)) *
            (1 - ease(clamp((t - 0.52) / 0.36, 0, 1)));
          if (t > 0.42 && uniforms.uWheel.value) {
            uniforms.uFired.value = 1;
            uniforms.uWheel.value = 0;
            this.stage.setPowder(false);
          }
          if (t > 0.6) this.speedGoal = 0.22;
          const heat =
            ease(clamp(t / 0.5, 0, 1)) *
            (1 - ease(clamp((t - 0.55) / 0.45, 0, 1)));
          tell?.(t < 0.8 ? 20 + 1220 * heat : null);
        },
        done,
      );
    });
  }

  /** Looks from above or from the side, and turns, for buttons and keys. */
  look(turn: number, rise: number) {
    this.turnGoal += turn;
    this.riseGoal = clamp(this.riseGoal + rise, 0.04, 1.15);
    this.wake();
  }

  /** Moves the picture out of the way of text, in parts of the canvas. */
  keepFree(left: number, below: number, jump = false) {
    this.freeGoal.x = left;
    this.freeGoal.y = below;
    if (jump) Object.assign(this.free, this.freeGoal);
    this.wake();
  }

  /** Where a point in millimetres is on the canvas, in pixels. */
  project(x: number, y: number, z: number): [number, number] {
    const at = new Vector3(x, y, z).project(this.stage.camera);
    return [((at.x + 1) / 2) * this.width, ((1 - at.y) / 2) * this.height];
  }

  /** Points left and right of the outline, as the camera sees it. */
  get sideways() {
    const { position } = this.stage.camera;
    const long = Math.hypot(position.x, position.z) || 1;
    return [position.z / long, -position.x / long] as const;
  }

  // The clock

  start() {
    const loop = (now: number) => {
      this.frame = requestAnimationFrame(loop);
      this.pace();
      const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      if (!this.visible || !this.onScreen) return;
      if (this.awake || this.moving) this.step(dt);
    };
    this.last = performance.now();
    this.frame = requestAnimationFrame(loop);
  }

  /** Slow devices get fewer pixels, so that the wheel keeps turning smoothly. */
  private pace() {
    const now = Date.now();
    const took = now - this.lastFrame;
    this.lastFrame = now;
    if (took > 250 || !this.moving || !this.pacing) return;
    this.average += (took - this.average) * 0.1;
    if (++this.counted < 45) return;
    this.counted = 0;
    const { sharper } = this;
    if (sharper && this.average > sharper.average * 0.88) {
      // Fewer pixels did not help, so something else sets the pace, such as a phone that saves power.
      this.density = sharper.density;
      this.pacing = false;
    } else if (this.average > 27 && this.density > 0.8) {
      this.sharper = { density: this.density, average: this.average };
      this.density *= 0.8;
    } else return;
    this.resize();
  }

  private get moving() {
    return (
      this.tweens.length > 0 ||
      this.stage.busy ||
      Math.abs(this.speed) > 1e-3 ||
      this.wobble > 0.01 ||
      Math.abs(this.turn - this.turnGoal) > 1e-3 ||
      Math.abs(this.rise - this.riseGoal) > 1e-3 ||
      Math.abs(this.far - this.farGoal) > 0.2
    );
  }

  private wake() {
    this.awake = true;
  }

  private run(long: number, step: (t: number) => void, done?: () => void) {
    this.tweens.push({ passed: 0, long, step, done });
    this.wake();
  }

  /** Draws the next picture. */
  step(dt: number) {
    this.awake = false;
    for (const tween of [...this.tweens]) {
      tween.passed = Math.min(1, tween.passed + dt / tween.long);
      tween.step(tween.passed);
      if (tween.passed < 1) continue;
      this.tweens = this.tweens.filter((one) => one !== tween);
      tween.done?.();
    }
    const { uniforms, camera } = this.stage;
    const quick = this.options.still ? 1e3 : 1;
    this.speed = near(this.speed, this.speedGoal, dt, 1.8 * quick);
    this.spin = (this.spin + this.speed * dt) % (Math.PI * 2);
    this.turn = near(this.turn, this.turnGoal, dt, 9 * quick);
    this.rise = near(this.rise, this.riseGoal, dt, 7 * quick);
    this.far = near(this.far, this.farGoal, dt, 3 * quick);
    this.high = near(this.high, this.highGoal, dt, 3 * quick);
    this.free.x = near(this.free.x, this.freeGoal.x, dt, 4 * quick);
    this.free.y = near(this.free.y, this.freeGoal.y, dt, 4 * quick);
    this.wobble = near(this.wobble, 0, dt, 3.4);
    this.shaping = Math.max(0, this.shaping - dt);

    if (this.clay || this.options.wheel) {
      uniforms.uSpin.value[0] = this.spin + this.turn;
      uniforms.uTurn.value = -this.spin - this.turn;
    } else {
      this.place();
      // Shadows of a group move along with it.
      const turning =
        Math.abs(this.turn - this.turnGoal) > 0.004 ||
        Math.abs(this.speed) > 0.01;
      if (turning && this.pieces.length > 1) this.shaping = 0.12;
    }
    uniforms.uWobble.value.set(
      Math.cos(this.spin * 1.02) * this.wobble,
      Math.sin(this.spin * 1.02) * this.wobble,
    );

    // The photo fills its frame, and the camera sees just as much of the table.
    const shape = this.height / this.width;
    const seen = this.options.wheel
      ? PHOTO * Math.max(1, shape * 0.8)
      : PHOTO * Math.min(1, shape / 1.25);
    camera.fov = (Math.atan(seen) * 2) / RAD;
    const { far } = this;
    camera.position.set(
      0,
      this.high + far * Math.sin(this.rise),
      far * Math.cos(this.rise),
    );
    camera.lookAt(0, this.high, 0);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] -= this.free.x;
    camera.projectionMatrix.elements[9] -= this.free.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    this.stage.render(this.shaping > 0);
  }

  /** The table turns with the pieces on it, so the light always falls well. */
  private turned(pieces: Piece[]) {
    const angle = this.turn + (this.options.wheel ? 0 : this.spin);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return pieces.map((piece) => {
      const [x, z] = piece.at ?? [0, 0];
      return {
        ...piece,
        at: [x * c - z * s, x * s + z * c] as [number, number],
        turn: (piece.turn ?? 0) + angle,
      };
    });
  }

  private place() {
    if (this.tweens.length && !this.clay) return;
    this.stage.setPieces(this.clay ? this.pieces : this.turned(this.pieces));
  }

  // Hands

  /** The height and the distance from the middle that the pointer shows. */
  private reach(clientX: number, clientY: number) {
    const box = this.canvas.getBoundingClientRect();
    const { camera } = this.stage;
    this.rays.setFromCamera(
      new Vector2(
        ((clientX - box.left) / box.width) * 2 - 1,
        1 - ((clientY - box.top) / box.height) * 2,
      ),
      camera,
    );
    // An upright sheet through the middle of the pot, facing the camera.
    const { origin, direction } = this.rays.ray;
    const t = -origin.z / direction.z;
    return { x: origin.x + direction.x * t, y: origin.y + direction.y * t };
  }

  private onClayAt(x: number, y: number) {
    const { clay } = this;
    if (!clay || !this.open) return false;
    const t = y / clay.height;
    return (
      t > -0.12 &&
      t < 1.16 &&
      Math.abs(x) < radiusAt(clay.radii, clamp(t, 0, 1)) + 22
    );
  }

  private change(clay: Clay) {
    const [piece] = this.pieces;
    this.clay = clay;
    this.pieces = [{ pot: { ...piece.pot, ...clay } }];
    this.shaping = 0.3;
    this.frameClay(false);
    this.place();
    this.options.onClay?.(clay);
    this.wake();
  }

  /** Shows a visitor who has not found out yet where to take hold. */
  beckon(at = 0.46) {
    if (this.clay && !this.grip)
      this.hand(1, at * this.clay.height, false, true);
  }

  private hand(x: number, y: number, on: boolean, hint = false) {
    const { clay } = this;
    if (!clay || !this.options.onHand) return;
    const t = clamp(y / clay.height, 0, 1);
    const side = x < 0 ? -1 : 1;
    const [px, py] = this.project(
      side * radiusAt(clay.radii, t),
      t * clay.height,
      0,
    );
    this.options.onHand({ x: px, y: py, on, hint });
  }

  private listen() {
    const { canvas } = this;
    const on = <K extends keyof HTMLElementEventMap>(
      name: K,
      act: (event: HTMLElementEventMap[K]) => void,
      options?: AddEventListenerOptions,
    ) => {
      canvas.addEventListener(name, act, options);
      this.cleanups.push(() => canvas.removeEventListener(name, act, options));
    };

    on("pointerdown", (event) => {
      if (this.grip || this.drag) return;
      const { x, y } = this.reach(event.clientX, event.clientY);
      if (this.onClayAt(x, y)) {
        const { height } = this.clay!;
        this.tweens = [];
        this.grip = {
          at: clamp(y / height, 0, 1),
          x,
          y,
          id: event.pointerId,
          rim: y > height - Math.max(9, height * 0.09),
        };
        canvas.setPointerCapture(event.pointerId);
        this.hand(x, y, true);
      } else if (event.pointerType === "mouse" || !this.options.wheel) {
        this.drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
        if (event.pointerType === "mouse")
          canvas.setPointerCapture(event.pointerId);
      }
      if (this.grip || this.drag) this.options.onTouch?.();
    });

    on("pointermove", (event) => {
      if (this.grip?.id === event.pointerId && this.clay) {
        const { x, y } = this.reach(event.clientX, event.clientY);
        const { grip, clay } = this;
        const outward =
          (Math.abs(x) - Math.abs(grip.x)) *
          (Math.sign(x) === Math.sign(grip.x) ? 1 : -1);
        const up = y - grip.y;
        let next = clay;
        if (grip.rim && Math.abs(up) > Math.abs(outward) * 0.6)
          next = pull(next, up);
        const at = grip.rim ? 1 : clamp(y / next.height, 0, 1);
        // Hands are wide on a big pot and narrow on a small one.
        const wide = clamp(24 / next.height, 0.1, 0.3);
        if (Math.abs(outward) > 0.05)
          next = press(next, at, clamp(outward, -14, 14), wide);
        this.grip = { ...grip, x: x || 0.01, y, at };
        if (next !== clay) {
          this.wobble = clamp(this.wobble + Math.abs(outward) * 0.05, 0, 0.7);
          this.change(next);
        }
        this.hand(x, grip.rim ? next.height : y, true);
        return;
      }
      if (this.drag?.id === event.pointerId) {
        const dx = event.clientX - this.drag.x;
        const dy = event.clientY - this.drag.y;
        this.drag = { ...this.drag, x: event.clientX, y: event.clientY };
        this.look(dx * 0.009, dy * 0.004);
        return;
      }
      if (event.pointerType !== "mouse") return;
      const { x, y } = this.reach(event.clientX, event.clientY);
      const over = this.onClayAt(x, y);
      canvas.style.cursor = over ? "none" : "grab";
      if (over) this.hand(x, y, false);
      else this.options.onHand?.(null);
    });

    const release = (event: PointerEvent) => {
      if (this.grip?.id === event.pointerId) {
        this.grip = null;
        this.options.onHand?.(null);
      }
      if (this.drag?.id === event.pointerId) this.drag = null;
    };
    on("pointerup", release);
    on("pointercancel", release);
    on("pointerleave", () => {
      if (!this.grip) this.options.onHand?.(null);
    });
    // A finger on the clay shapes it, a finger next to it scrolls the page.
    on(
      "touchstart",
      (event) => {
        const [touch] = event.touches;
        const { x, y } = this.reach(touch.clientX, touch.clientY);
        if (this.onClayAt(x, y) && event.cancelable) event.preventDefault();
      },
      { passive: false },
    );
    on(
      "touchmove",
      (event) => {
        if (this.grip && event.cancelable) event.preventDefault();
      },
      { passive: false },
    );

    const seen = () => {
      this.visible = !document.hidden;
      this.last = performance.now();
      this.wake();
    };
    document.addEventListener("visibilitychange", seen);
    const size = new ResizeObserver(() => this.resize());
    size.observe(canvas);
    const view = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      this.wake();
    });
    view.observe(canvas);
    this.cleanups.push(
      () => document.removeEventListener("visibilitychange", seen),
      () => size.disconnect(),
      () => view.disconnect(),
    );
  }

  private resize() {
    const { clientWidth, clientHeight } = this.canvas;
    if (!clientWidth || !clientHeight) return;
    this.width = clientWidth;
    this.height = clientHeight;
    this.stage.resize(clientWidth, clientHeight, this.density);
    this.wake();
  }

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    for (const clean of this.cleanups) clean();
    this.stage.dispose();
  }
}
