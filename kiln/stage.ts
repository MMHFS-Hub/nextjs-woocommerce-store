import {
  BufferAttribute,
  BufferGeometry,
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
  LinearMipmapLinearFilter,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  RepeatWrapping,
  RGBAFormat,
  RGFormat,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  Vector4,
  WebGLArrayRenderTarget,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { glazeOf } from "@/lib/pot/glazes";
import { pathOf } from "@/lib/pot/path";
import { innerRadius, radiusAt, type Pot } from "@/lib/pot/pot";
import type { Piece } from "@/lib/types";
import { SKIN, SKIN_VERTEX } from "./glaze";
import {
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
import { handleGeometry, handleTable } from "./handle";

export type { Piece };

const TURNS = 160;

const vectors = <T>(make: () => T, count = MANY) =>
  Array.from({ length: count }, make);

/** The same light as in the photos: sun from the right, a blue sky, warm paper. */
const SUN = ((right: number, high: number) =>
  new Vector3(
    Math.sin(right) * Math.cos(high),
    Math.sin(high),
    Math.cos(right) * Math.cos(high),
  ))((38 * Math.PI) / 180, (36 * Math.PI) / 180);
const SUN_COLOUR = new Color(1, 0.87, 0.71).multiplyScalar(4.9 / Math.PI);
const SKY = new Color(0.6, 0.72, 0.92).multiplyScalar(0.54);
const POWDER = new Color(0.62, 0.6, 0.57);

/** The other way through the darkroom: how much light a colour on the screen stands for. */
function lightOf(value: number, peak: number) {
  if (peak <= 0.72) return value;
  return (value * (0.0784 / (1.002 - Math.min(peak, 0.998)) + 0.44)) / peak;
}

/** Draws pots in the light of the photos. Only the empty table behind them is a picture. */
export class Stage {
  readonly renderer: WebGLRenderer;
  readonly camera = new PerspectiveCamera(20, 1, 20, 9000);
  private readonly scene = new Scene();
  private readonly shape = arrayTexture();
  private readonly skin = arrayTexture();
  private readonly outer: DataTexture;
  private readonly line = handleTable();
  private readonly body: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly handles: ShaderMaterial;
  private handleMeshes: Mesh[] = [];
  private readonly table: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly shadowScene = new Scene();
  private readonly flatCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private targets: [WebGLRenderTarget, WebGLRenderTarget];
  private frame = 0;
  private settled = 0;
  private known: Piece[] = [];
  private maps: WebGLArrayRenderTarget | null = null;
  private readonly painter: ShaderMaterial;
  private readonly paintScene = new Scene();
  /** What every skin was painted from, so that nothing is painted twice. */
  private painted: string[] = [];
  private powder = 0;
  /** Rows of a painted skin, as many as the screen can show. */
  private rows = 1024;

  readonly uniforms = {
    uCount: { value: 0 },
    uSpot: { value: vectors(() => new Vector4()) },
    uTall: { value: vectors(() => 1) },
    uWays: { value: vectors(() => 1) },
    uOuter: { value: null as DataTexture | null },
    uShape: { value: this.shape },
    uSkin: { value: this.skin },
    uSpin: { value: vectors(() => 0) },
    uWobble: { value: new Vector2() },
    uSun: { value: SUN },
    uSunColour: { value: SUN_COLOUR },
    uSky: { value: SKY },
    uPaper: { value: new Color(0.5, 0.5, 0.5) },
    uCardAt: { value: new Vector3(-750, 600, 700) },
    uCardU: { value: new Vector3() },
    uCardV: { value: new Vector3() },
    uCardColour: { value: new Color(0.92, 0.96, 1).multiplyScalar(5.6) },
    uHandle: { value: -1 },
    uLine: { value: this.line },
    uMap: { value: null as Texture | null },
    uLayers: { value: 1 },
    uRough: { value: vectors(() => 0.2, MANY * 2) },
    uPour: { value: 1 },
    uFired: { value: 1 },
    uRaw: { value: 0 },
    uHeat: { value: 0 },
    uDark: { value: 0 },
    uWheel: { value: 0 },
    uTurn: { value: 0 },
    uPlate: { value: null as Texture | null },
    uPlateBefore: { value: null as Texture | null },
    uPlateNow: { value: 1 },
    uView: { value: new Vector2(1, 1) },
    uShadow: { value: null as Texture | null },
    uOld: { value: null as Texture | null },
    uFrame: { value: 0 },
    uWeight: { value: 1 },
  };

  private readonly paint = {
    uShape: { value: this.shape },
    uSkin: { value: this.skin },
    uLine: { value: this.line },
    uPot: { value: 0 },
    uIsHandle: { value: 0 },
    uTallest: { value: 1 },
    uWay: { value: 1 },
    uDipAt: { value: -1 },
    uFootAt: { value: 6.5 },
    uRuns: { value: 1 },
    uPowder: { value: 0 },
    uSeed: { value: 1 },
    uBase: { value: vectors(() => new Color(), 2) },
    uThin: { value: vectors(() => new Color(), 2) },
    uThick: { value: vectors(() => new Color(), 2) },
    uSpot: { value: vectors(() => new Color(), 2) },
    uKind: { value: vectors(() => new Vector3(), 2) },
  };

  constructor(canvas: HTMLCanvasElement, options: { wheel?: boolean } = {}) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.autoClear = false;
    const target = () =>
      new WebGLRenderTarget(256, 256, {
        format: RedFormat,
        type: HalfFloatType,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      });
    this.targets = [target(), target()];

    this.outer = new DataTexture(
      new Float32Array(OUTER * MANY * 2),
      OUTER,
      MANY,
      RGFormat,
      FloatType,
    );
    this.outer.minFilter = this.outer.magFilter = NearestFilter;
    this.uniforms.uOuter.value = this.outer;

    // The card is a window that only glossy glaze can see.
    const at = this.uniforms.uCardAt.value;
    const look = new Vector3(0, 100, 0).sub(at).normalize();
    const side = look
      .clone()
      .cross(new Vector3(0, 1, 0))
      .normalize();
    this.uniforms.uCardU.value.copy(side).multiplyScalar(170);
    this.uniforms.uCardV.value.copy(side.cross(look)).multiplyScalar(230);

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
    this.table = new Mesh(paper(), material(TABLE, TABLE_VERTEX));
    this.table.frustumCulled = false;
    this.table.renderOrder = 1;
    const flat = { depthTest: false, depthWrite: false };
    const screen = (what: ShaderMaterial) => {
      const mesh = new Mesh(new PlaneGeometry(2, 2), what);
      mesh.frustumCulled = false;
      return mesh;
    };
    const wall = screen(material(WALL_SHADE, SCREEN_VERTEX, flat));
    wall.renderOrder = -1;
    this.scene.add(wall, this.body, this.table);
    this.shadowScene.add(screen(material(SHADOW, SCREEN_VERTEX, flat)));
    this.painter = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: this.paint,
      vertexShader: SKIN_VERTEX,
      fragmentShader: SKIN(MANY, PATH),
      ...flat,
    });
    this.paintScene.add(screen(this.painter));
    uniforms.uWheel.value = options.wheel ? 1 : 0;
  }

  /** The photo of the empty table. It also tells how much light the paper sends back. */
  setPlate(image: HTMLImageElement) {
    const { uniforms } = this;
    const texture = new Texture(image);
    texture.needsUpdate = true;
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    uniforms.uPlateBefore.value?.dispose();
    uniforms.uPlateBefore.value = uniforms.uPlate.value ?? texture;
    uniforms.uPlate.value = texture;
    uniforms.uPlateNow.value = 1;

    const small = document.createElement("canvas");
    small.width = small.height = 1;
    const pen = small.getContext("2d");
    if (!pen) return;
    const { naturalWidth: w, naturalHeight: h } = image;
    pen.drawImage(image, 0, h * 0.35, w, h * 0.5, 0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    const paper = new Color().setRGB(r / 255, g / 255, b / 255, "srgb");
    const peak = Math.max(paper.r, paper.g, paper.b);
    uniforms.uPaper.value.setRGB(
      lightOf(paper.r, peak),
      lightOf(paper.g, peak),
      lightOf(paper.b, peak),
    );
  }

  /** @param powder glaze before the fire: matt and pale */
  setPowder(powder: boolean) {
    this.powder = powder ? 1 : 0;
    this.uniforms.uRaw.value = this.powder;
    this.paintSkins();
  }

  /** Puts pots on the table. Outlines and skins are only worked out again when they changed. */
  setPieces(pieces: Piece[]) {
    const { uniforms } = this;
    const list = pieces.slice(0, MANY);
    let moved = list.length !== uniforms.uCount.value;
    uniforms.uCount.value = list.length;
    this.body.geometry.instanceCount = list.length;
    list.forEach(({ pot, at = [0, 0], lift = 0, turn }, i) => {
      const before = this.known[i]?.pot;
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
    });
    const held = list.findIndex(({ pot }) => pot.handle);
    if (held !== uniforms.uHandle.value || (held >= 0 && moved))
      this.setHandles(list, held);
    this.known = list;
    if (moved) this.settled = 0;
    this.paintSkins();
  }

  private setOutline(pot: Pot, i: number) {
    const path = pathOf(pot);
    (this.shape.image.data as Float32Array).set(path.shape, i * PATH * 4);
    (this.skin.image.data as Float32Array).set(path.skin, i * PATH * 4);
    this.shape.needsUpdate = this.skin.needsUpdate = true;
    const outer = this.outer.image.data as unknown as Float32Array;
    for (let k = 0; k < OUTER; k++) {
      const t = k / (OUTER - 1);
      const at = (i * OUTER + k) * 2;
      // The edge of the foot is round, so light gets a little way under it.
      outer[at] = radiusAt(pot.radii, t) - (k ? 0 : 2.4);
      // Below its floor a pot is solid.
      outer[at + 1] = t * pot.height < 6.5 ? 0 : innerRadius(pot, t);
    }
    this.outer.needsUpdate = true;
    this.uniforms.uTall.value[i] = pot.height;
    this.uniforms.uWays.value[i] = path.way;
    this.uniforms.uSpot.value[i].w = path.reach;
  }

  /** Paints the skins that are not up to date. Wet clay has none. */
  paintSkins() {
    const { uniforms, renderer, known } = this;
    if (uniforms.uFired.value === 0 || known.length === 0) return;
    const held = uniforms.uHandle.value;
    const layers = known.length + (held >= 0 ? 1 : 0);
    const high = Math.round(this.rows / (known.length > 1 ? 1.5 : 1));
    if (
      !this.maps ||
      this.maps.depth !== layers * 2 ||
      this.maps.height !== high
    ) {
      this.maps?.dispose();
      const maps = new WebGLArrayRenderTarget(high * 0.75, high, layers * 2, {
        format: RGBAFormat,
        type: HalfFloatType,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
        generateMipmaps: true,
        depthBuffer: false,
        wrapS: RepeatWrapping,
        anisotropy: 4,
      });
      this.maps = maps;
      uniforms.uMap.value = maps.texture;
      uniforms.uLayers.value = layers;
      this.painted = [];
    }
    for (let layer = 0; layer < layers; layer++) {
      const handle = layer === known.length;
      const piece = known[handle ? held : layer];
      const key = JSON.stringify([piece.pot, piece.seed, this.powder, handle]);
      if (this.painted[layer] === key) continue;
      this.painted[layer] = key;
      this.paintSkin(piece, handle ? held : layer, handle, layer);
      if (!handle) uniforms.uRough.value[layer] = this.roughOf(piece.pot);
    }
    renderer.setRenderTarget(null);
  }

  private roughOf({ glaze, dip }: Pot) {
    const { rough } = glazeOf(glaze);
    return dip ? rough + (glazeOf(dip.glaze).rough - rough) * dip.depth : rough;
  }

  private paintSkin(
    { pot, seed = 1 }: Piece,
    i: number,
    handle: boolean,
    layer: number,
  ) {
    const { paint, renderer } = this;
    [pot.glaze, pot.dip?.glaze ?? pot.glaze].forEach((id, k) => {
      const glaze = glazeOf(id);
      const base = paint.uBase.value[k].set(glaze.hex);
      paint.uThin.value[k].set(glaze.thin);
      paint.uThick.value[k].set(glaze.thick);
      paint.uSpot.value[k].set(glaze.specks.colour);
      paint.uKind.value[k].set(glaze.specks.amount, glaze.runs, glaze.clouds);
      if (!this.powder) return;
      // Before the fire a glaze is a pale powder that only hints at its colour.
      base.lerp(POWDER, 0.42);
      for (const part of [paint.uThin, paint.uThick, paint.uSpot])
        part.value[k].copy(base);
      paint.uKind.value[k].set(0, 0, 0.35);
    });
    paint.uPot.value = i;
    paint.uIsHandle.value = handle ? 1 : 0;
    paint.uTallest.value = pot.height;
    paint.uWay.value = handle
      ? (this.line.userData.way as number)
      : this.uniforms.uWays.value[i];
    paint.uDipAt.value = pot.dip ? pot.height * (1 - pot.dip.depth) : -1;
    paint.uFootAt.value = handle ? -99 : pot.height > 40 ? 6.5 : 3.2;
    paint.uRuns.value = this.powder ? 0.4 : 1;
    paint.uPowder.value = this.powder;
    paint.uSeed.value = seed + (handle ? 31 : 0);
    renderer.setRenderTarget(this.maps, layer);
    renderer.render(this.paintScene, this.flatCamera);
  }

  /** Paints the glazes from before into the second half, so that new ones can run over them. */
  keepSkins(before: Piece[]) {
    const { uniforms } = this;
    if (!this.maps) return;
    const layers = uniforms.uLayers.value;
    const held = uniforms.uHandle.value;
    before.slice(0, this.known.length).forEach((piece, i) => {
      this.paintSkin(piece, i, false, layers + i);
      if (i === held) this.paintSkin(piece, i, true, layers * 2 - 1);
      uniforms.uRough.value[i + MANY] = this.roughOf(piece.pot);
    });
    this.renderer.setRenderTarget(null);
  }

  private setHandles(list: Piece[], held: number) {
    for (const mesh of this.handleMeshes) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
    }
    this.handleMeshes = [];
    this.uniforms.uHandle.value = held;
    if (held < 0) return;
    handleTable(list[held].pot, this.line);
    const mesh = new Mesh(handleGeometry(list[held].pot, held), this.handles);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.handleMeshes = [mesh];
  }

  resize(width: number, height: number, density: number) {
    this.renderer.setPixelRatio(density);
    this.renderer.setSize(width, height, false);
    const view = this.renderer.getDrawingBufferSize(this.uniforms.uView.value);
    const rows = Math.min(2048, Math.max(768, Math.ceil(view.y / 200) * 288));
    if (rows > this.rows) {
      this.rows = rows;
      this.paintSkins();
    }
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** True while the shadow still gets better, so more frames are worth it. */
  get busy() {
    return this.settled < 40;
  }

  /** @param shaping the clay moves: follow quickly instead of collecting */
  render(shaping = false) {
    const { renderer, uniforms } = this;
    if (this.busy) {
      const [from, to] = this.targets;
      uniforms.uFrame.value = ++this.frame;
      uniforms.uWeight.value =
        this.frame === 1
          ? 1
          : shaping
            ? 0.25
            : Math.max(1 / (this.settled + 1), this.settled ? 0.025 : 0.35);
      uniforms.uOld.value = from.texture;
      uniforms.uShadow.value = null;
      renderer.setRenderTarget(to);
      renderer.render(this.shadowScene, this.flatCamera);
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
    this.maps?.dispose();
    this.uniforms.uPlate.value?.dispose();
    this.uniforms.uPlateBefore.value?.dispose();
    this.shape.dispose();
    this.skin.dispose();
    this.outer.dispose();
    this.line.dispose();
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

/** A roll of paper: flat on the table, then up the wall in a wide curve, as in the photos. */
function paper() {
  const geometry = new BufferGeometry();
  const position: number[] = [];
  const normal: number[] = [];
  const triangles: number[] = [];
  const add = (y: number, z: number, a: number) => {
    const i = position.length / 3;
    for (const x of [-3000, 3000]) {
      position.push(x, y, z);
      normal.push(0, Math.cos(a), Math.sin(a));
    }
    if (i) triangles.push(i - 2, i - 1, i, i, i - 1, i + 1);
  };
  add(0, 3000, 0);
  const ROUND = 450;
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * (Math.PI / 2);
    add(ROUND * (1 - Math.cos(a)), -150 - ROUND * Math.sin(a), a);
  }
  add(3000, -600, Math.PI / 2);
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(position), 3),
  );
  geometry.setAttribute(
    "normal",
    new BufferAttribute(new Float32Array(normal), 3),
  );
  geometry.setIndex(triangles);
  return geometry;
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
