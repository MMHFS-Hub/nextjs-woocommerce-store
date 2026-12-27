import {
  BufferAttribute,
  Color,
  DataArrayTexture,
  DataTexture,
  DoubleSide,
  FloatType,
  GLSL3,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  RGBAFormat,
  RGFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { glazeOf } from "@/lib/pot/glazes";
import { pathOf } from "@/lib/pot/path";
import { radiusAt, type Pot } from "@/lib/pot/pot";
import type { Piece } from "@/lib/types";
import {
  AREA,
  MANY,
  OUTER,
  PATH,
  POT,
  POT_VERTEX,
  SCREEN_VERTEX,
  SHADOW,
  TABLE,
  TABLE_VERTEX,
  WALL_SHADE,
} from "./glsl";
import { handleGeometry } from "./handle";

export type { Piece };

const TURNS = 144;

export type StageOptions = {
  /** The colour of the wall behind, as on the page. */
  back: string;
  table: string;
  wheel?: boolean;
  /** More shadow rays for a still picture. */
  size?: number;
};

const vectors = <T>(make: () => T, count = MANY) =>
  Array.from({ length: count }, make);

/** Draws pots on a table with one big window. Everything is calculated, no picture is loaded. */
export class Stage {
  readonly renderer: WebGLRenderer;
  readonly camera = new PerspectiveCamera(22, 1, 20, 6000);
  private readonly scene = new Scene();
  private readonly shape = arrayTexture();
  private readonly skin = arrayTexture();
  private readonly outer: DataTexture;
  private readonly body: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly handles: ShaderMaterial;
  private handleMeshes: Mesh[] = [];
  private readonly table: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly shadowScene = new Scene();
  private readonly shadowCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly shadow: ShaderMaterial;
  private targets: [WebGLRenderTarget, WebGLRenderTarget];
  private frame = 0;
  private settled = 0;
  private known: Pot[] = [];

  readonly uniforms = {
    uCount: { value: 0 },
    uSpot: { value: vectors(() => new Vector4()) },
    uTall: { value: vectors(() => 1) },
    uOuter: { value: null as DataTexture | null },
    uShape: { value: this.shape },
    uSkin: { value: this.skin },
    uSpin: { value: vectors(() => 0) },
    uWobble: { value: new Vector2() },
    uLightAt: { value: new Vector3(-560, 620, 420) },
    uLightU: { value: new Vector3(170, 0, 230) },
    uLightV: { value: new Vector3(-80, 250, 40) },
    uLightColour: { value: new Color(6.9, 6.65, 6.3) },
    uRoom: { value: new Color(0.74, 0.735, 0.735) },
    uTable: { value: new Color() },
    uBack: { value: new Color() },
    uBase: { value: vectors(() => new Color(), MANY * 2) },
    uThin: { value: vectors(() => new Color(), MANY * 2) },
    uThick: { value: vectors(() => new Color(), MANY * 2) },
    uSpeckColour: { value: vectors(() => new Color(), MANY * 2) },
    uRough: { value: vectors(() => 0.2, MANY * 2) },
    uSpeck: { value: vectors(() => 0, MANY * 2) },
    uDip: { value: vectors(() => -1) },
    uFired: { value: 1 },
    uGlazed: { value: 1 },
    uRaw: { value: 0 },
    uHeat: { value: 0 },
    uDark: { value: 0 },
    /** Changes the grain of the shadows, so that several pictures can be mixed into one. */
    uSeed: { value: 0 },
    uWheel: { value: 0 },
    uTurn: { value: 0 },
    uShadow: { value: null as WebGLRenderTarget["texture"] | null },
    uOld: { value: null as WebGLRenderTarget["texture"] | null },
    uFrame: { value: 0 },
    uWeight: { value: 1 },
  };

  constructor(
    canvas: HTMLCanvasElement | OffscreenCanvas,
    options: StageOptions,
  ) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: options.size !== undefined,
    });
    this.renderer.autoClear = false;
    const size = options.size ?? 320;
    const target = () =>
      new WebGLRenderTarget(size, size, {
        format: RGFormat,
        type: HalfFloatType,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      });
    this.targets = [target(), target()];

    this.outer = new DataTexture(
      new Float32Array(OUTER * MANY),
      OUTER,
      MANY,
      RedFormat,
      FloatType,
    );
    this.outer.minFilter = this.outer.magFilter = NearestFilter;
    this.uniforms.uOuter.value = this.outer;

    const { uniforms } = this;
    const material = (
      fragmentShader: string,
      vertexShader: string,
      more = {},
    ) =>
      new ShaderMaterial({
        glslVersion: GLSL3,
        uniforms,
        vertexShader,
        fragmentShader,
        ...more,
      });
    this.body = new Mesh(
      lathe(),
      material(POT, POT_VERTEX, { side: DoubleSide }),
    );
    this.body.frustumCulled = false;
    this.handles = material(POT, POT_VERTEX, {
      defines: { HANDLE: 1 },
      side: DoubleSide,
    });
    const plane = new PlaneGeometry(8000, 8000);
    plane.rotateX(-Math.PI / 2);
    this.table = new Mesh(plane, material(TABLE, TABLE_VERTEX));
    this.table.renderOrder = 1;
    const wall = new Mesh(
      new PlaneGeometry(2, 2),
      material(WALL_SHADE, SCREEN_VERTEX, {
        depthTest: false,
        depthWrite: false,
      }),
    );
    wall.frustumCulled = false;
    wall.renderOrder = -1;
    this.scene.add(wall, this.body, this.table);

    this.shadow = material(SHADOW, SCREEN_VERTEX, {
      depthTest: false,
      depthWrite: false,
    });
    const screen = new Mesh(new PlaneGeometry(2, 2), this.shadow);
    screen.frustumCulled = false;
    this.shadowScene.add(screen);

    this.setColours(options.back, options.table);
    uniforms.uWheel.value = options.wheel ? 1 : 0;
  }

  setColours(back: string, table: string) {
    const screen = new Color(back);
    // The wall is written as it is shown, not as light.
    this.uniforms.uBack.value.setRGB(
      ...(screen.convertLinearToSRGB().toArray() as [number, number, number]),
    );
    this.uniforms.uTable.value.set(table);
  }

  /** Puts pots on the table. Outlines are only worked out again when they changed. */
  setPieces(pieces: Piece[]) {
    const { uniforms } = this;
    const list = pieces.slice(0, MANY);
    let moved = list.length !== uniforms.uCount.value;
    uniforms.uCount.value = list.length;
    this.body.geometry.instanceCount = list.length;
    list.forEach(({ pot, at = [0, 0], lift = 0, turn }, i) => {
      const before = this.known[i];
      if (
        !before ||
        before.radii !== pot.radii ||
        before.height !== pot.height
      ) {
        this.setOutline(pot, i);
        moved = true;
      }
      const spot = uniforms.uSpot.value[i];
      if (spot.x !== at[0] || spot.y !== at[1] || spot.z !== lift) moved = true;
      spot.set(at[0], at[1], lift, spot.w);
      if (turn !== undefined) uniforms.uSpin.value[i] = turn;
      this.setGlaze(pot, i);
    });
    if (this.handleMeshes.length || list.some(({ pot }) => pot.handle))
      this.setHandles(list);
    this.known = list.map(({ pot }) => pot);
    if (moved) this.settled = 0;
  }

  private setOutline(pot: Pot, i: number) {
    const path = pathOf(pot);
    (this.shape.image.data as Float32Array).set(path.shape, i * PATH * 4);
    (this.skin.image.data as Float32Array).set(path.skin, i * PATH * 4);
    this.shape.needsUpdate = this.skin.needsUpdate = true;
    const outer = this.outer.image.data as unknown as Float32Array;
    for (let k = 0; k < OUTER; k++)
      outer[i * OUTER + k] = radiusAt(pot.radii, k / (OUTER - 1));
    this.outer.needsUpdate = true;
    this.uniforms.uTall.value[i] = pot.height;
    this.uniforms.uSpot.value[i].w = path.reach;
  }

  private setGlaze(pot: Pot, i: number) {
    const { uniforms } = this;
    [pot.glaze, pot.dip?.glaze ?? pot.glaze].forEach((id, k) => {
      const glaze = glazeOf(id);
      const at = i * 2 + k;
      uniforms.uBase.value[at].set(glaze.hex);
      uniforms.uThin.value[at].set(glaze.thin);
      uniforms.uThick.value[at].set(glaze.thick);
      uniforms.uSpeckColour.value[at].set(glaze.specks.colour);
      uniforms.uSpeck.value[at] = glaze.specks.amount;
      uniforms.uRough.value[at] = glaze.rough;
    });
    uniforms.uDip.value[i] = pot.dip ? pot.height * (1 - pot.dip.depth) : -1;
  }

  private setHandles(list: Piece[]) {
    for (const mesh of this.handleMeshes) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
    }
    this.handleMeshes = list.flatMap(({ pot }, i) => {
      if (!pot.handle) return [];
      const mesh = new Mesh(handleGeometry(pot, i), this.handles);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      return [mesh];
    });
  }

  resize(width: number, height: number, density: number) {
    this.renderer.setPixelRatio(density);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** True while the shadow still gets better, so more frames are worth it. */
  get busy() {
    return this.settled < 48;
  }

  /** @param shaping the clay moves: follow quickly instead of collecting */
  render(shaping = false) {
    const { renderer, uniforms } = this;
    if (this.busy) {
      const [from, to] = this.targets;
      uniforms.uFrame.value = ++this.frame;
      uniforms.uWeight.value = shaping
        ? this.frame < 3
          ? 1
          : 0.2
        : Math.max(1 / (this.settled + 1), this.settled ? 0.022 : 0.35);
      if (this.frame === 1) uniforms.uWeight.value = 1;
      uniforms.uOld.value = from.texture;
      uniforms.uShadow.value = null;
      renderer.setRenderTarget(to);
      renderer.render(this.shadowScene, this.shadowCamera);
      this.targets = [to, from];
      this.settled++;
    }
    uniforms.uOld.value = null;
    uniforms.uShadow.value = this.targets[0].texture;
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.body.geometry.dispose();
    this.table.geometry.dispose();
    for (const mesh of this.handleMeshes) mesh.geometry.dispose();
    for (const target of this.targets) target.dispose();
    this.shape.dispose();
    this.skin.dispose();
    this.outer.dispose();
    this.renderer.dispose();
  }
}

function arrayTexture() {
  const texture = new DataArrayTexture(
    new Float32Array(PATH * MANY * 4),
    PATH,
    1,
    MANY,
  );
  texture.format = RGBAFormat;
  texture.type = FloatType;
  texture.needsUpdate = true;
  return texture;
}

/** Only numbers: which point of the outline, and which angle. The shader makes the pot. */
function lathe() {
  const geometry = new InstancedBufferGeometry();
  const place = new Float32Array(PATH * (TURNS + 1) * 2);
  const triangles: number[] = [];
  for (let k = 0; k <= TURNS; k++) {
    for (let i = 0; i < PATH; i++) {
      place.set([i, (k / TURNS) * Math.PI * 2], (k * PATH + i) * 2);
      if (k === TURNS || i === PATH - 1) continue;
      const a = k * PATH + i;
      const b = a + PATH;
      triangles.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  geometry.setAttribute("place", new BufferAttribute(place, 2));
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array((place.length / 2) * 3), 3),
  );
  geometry.setAttribute(
    "pot",
    new InstancedBufferAttribute(
      Float32Array.from({ length: MANY }, (_, i) => i),
      1,
    ),
  );
  geometry.setIndex(triangles);
  return geometry;
}

export { AREA };
