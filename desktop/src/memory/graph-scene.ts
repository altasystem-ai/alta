// The memory drawn in space: a point of light a page, its colour its kind, its size how often it comes back; a thread
// between two pages the same sources speak of, with sparks running along the strongest, and around each page a grain of
// light a moment. It turns slowly until it is
// taken by the hand, flies to the page picked and leaves only what is linked to it lit, and grows month by month when
// the memory is replayed (a page flares at each of its moments).
//
// three.js draws, d3-force-3d places (a few steps before the first frame, the rest while it is shown: the graph opens
// at once and settles). Every point is one draw call and every thread another, so thousands stay smooth. The names are
// HTML over the canvas, as many as fit without covering one another. React knows nothing of it: GraphStage.tsx makes
// one and tells it what to show.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DynamicDrawUsage, LinearSRGBColorSpace, LineBasicMaterial, LineSegments, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, forceZ, type Body, type Simulation } from "d3-force-3d";

export interface SceneNode {
  id: string; title: string;
  /** The group its colour and its filter follow. */
  kind: string; color: string;
  /** How much it weighs. */
  size: number;
  /** `[month, moments]`, oldest first, the months counted from year 0; empty: always there. */
  months: [number, number][];
}
export interface SceneState {
  /** The names stay hidden, but for the point under the pointer. */
  unnamed?: boolean;
  /** The kinds left out. */
  hidden: ReadonlySet<string>;
  /** The pages a search found: the others fade; undefined without a search. */
  found?: ReadonlySet<string>;
  selected?: string;
  /** The memory as it was at the end of this month. */
  until?: number;
  /** The width a panel covers at the right, in pixels: what is picked is centred in what is left. */
  covered: number;
}
export interface SceneOptions {
  /** Without movement: no turn, no spark, no flight. */
  still: boolean;
  /** The nodes hang where they are, without threads: a memory not read yet. */
  scattered?: boolean;
  /** Where the page draws over the canvas, in the window: no name goes there. */
  over?(): DOMRect[];
  onPick(id: string | undefined): void;
}

const VERTEX = /* glsl */`
  attribute float size; attribute float light; attribute vec3 tint;
  uniform float scale; varying vec3 vTint; varying float vLight;
  void main() {
    vTint = tint; vLight = light;
    vec4 at = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(size * scale / -at.z, 0.0, 420.0);
    gl_Position = projectionMatrix * at;
  }`;
// A white heart, a coloured body, a wide halo that fades to nothing at the edge of the point.
const FRAGMENT = /* glsl */`
  varying vec3 vTint; varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0 || vLight < 0.004) discard;
    float halo = pow(1.0 - d, 2.6), body = smoothstep(0.42, 0.10, d), heart = smoothstep(0.24, 0.0, d);
    vec3 c = vTint * (halo * 0.6 + body * 0.62) + vec3(1.0) * heart * 0.55;
    gl_FragColor = vec4(c * vLight, 1.0);
  }`;

type Box = [left: number, top: number, right: number, bottom: number];
const crosses = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const IDLE_MS = 6000, FLY_MS = 1100, LABELS = 46, SPARKS = 260, GRAINS = 8000;
/** The night behind: drawn into the picture, since lights that add up need something opaque to add to. */
function night(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 320;
  const g = c.getContext("2d")!, sky = g.createRadialGradient(280, 145, 10, 280, 145, 330);
  sky.addColorStop(0, "#131632"); sky.addColorStop(0.5, "#0a0c19"); sky.addColorStop(1, "#05060b");
  g.fillStyle = sky; g.fillRect(0, 0, c.width, c.height);
  return new CanvasTexture(c);
}
const ease = (t: number) => 1 - (1 - t) ** 3;

/** A set of glowing points: the pages, the sparks, the stars. */
class Lights {
  readonly geometry = new BufferGeometry();
  readonly at: Float32Array; readonly size: Float32Array; readonly light: Float32Array;
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  constructor(readonly n: number, tint: Float32Array) {
    this.at = new Float32Array(n * 3); this.size = new Float32Array(n); this.light = new Float32Array(n);
    for (const [name, array, of] of [["position", this.at, 3], ["size", this.size, 1], ["light", this.light, 1], ["tint", tint, 3]] as const)
      this.geometry.setAttribute(name, new BufferAttribute(array, of).setUsage(DynamicDrawUsage));
    this.points = new Points(this.geometry, new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { scale: { value: 1 } }, blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true }));
    this.points.frustumCulled = false;
  }
  changed(...names: string[]) { for (const n of names) this.geometry.getAttribute(n).needsUpdate = true; }
  dispose() { this.geometry.dispose(); this.points.material.dispose(); }
}

type Node = SceneNode & Body & { near: Set<number>; count: number };

export class MemoryScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(50, 1, 1, 20000);
  private readonly controls: OrbitControls;
  private readonly nodes: Node[];
  private readonly index: Map<string, number>;
  private readonly links: { source: number; target: number; weight: number }[];
  private readonly sim?: Simulation<Node>;
  private readonly lights: Lights;
  private readonly sparks: Lights;
  private readonly stars: Lights;
  private readonly grains: Lights;
  private readonly grainOf: { node: number; month: number; far: number; tilt: number; turn: number; speed: number }[];
  private readonly sky = night();
  private readonly sparkOf: { link: number; phase: number; speed: number }[];
  private readonly lines: LineSegments<BufferGeometry, LineBasicMaterial>;
  private readonly tints: Color[];
  /** What each point goes to (its size, its light), and each thread (its light): the drawing follows, softly. */
  private readonly wantSize: Float32Array; private readonly wantLight: Float32Array; private readonly wantLine: Float32Array; private readonly line: Float32Array;
  private readonly flare: Float32Array;
  private readonly labels: HTMLElement[] = [];
  /** What lies over the canvas, read again now and then. */
  private over: Box[] = [];
  private overAt = -1e9;
  private state: SceneState = { hidden: new Set(), covered: 0 };
  private hover = -1;
  private frame = 0; private last = 0; private touched = -Infinity; private moved = false;
  private flight?: { from: Vector3; to: Vector3; eyeFrom: Vector3; eyeTo: Vector3; began: number };
  private covered = 0;
  private readonly watch: ResizeObserver;
  private readonly off: (() => void)[] = [];

  constructor(private readonly host: HTMLElement, nodes: SceneNode[], links: [string, string, number][], private readonly o: SceneOptions) {
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    // The colours are drawn as they are written.
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.scene.background = this.sky;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.domElement.className = "memory-canvas";
    host.append(this.renderer.domElement);
    const n = nodes.length;
    this.nodes = nodes.map(x => ({ ...x, near: new Set<number>(), count: x.size }));
    this.index = new Map(nodes.map((x, i) => [x.id, i]));
    this.links = links.flatMap(([a, b, weight]) => { const source = this.index.get(a), target = this.index.get(b); return source === undefined || target === undefined || source === target ? [] : [{ source, target, weight }]; });
    for (const l of this.links) { this.nodes[l.source].near.add(l.target); this.nodes[l.target].near.add(l.source); }
    this.tints = nodes.map(x => new Color().setStyle(x.color, LinearSRGBColorSpace));
    this.wantSize = new Float32Array(n); this.wantLight = new Float32Array(n); this.flare = new Float32Array(n);
    this.wantLine = new Float32Array(this.links.length); this.line = new Float32Array(this.links.length);

    // Placed on a sphere in an order that spreads them evenly, then by what links them.
    const wide = 30 * Math.cbrt(n + 4);
    this.nodes.forEach((x, i) => {
      const up = 1 - 2 * (i + 0.5) / n, around = i * 2.399963, r = wide * (o.scattered ? Math.cbrt(((i * 0.618034) % 1) * 0.9 + 0.1) * 1.5 : 1), flat = Math.sqrt(1 - up * up);
      x.x = Math.cos(around) * flat * r; x.y = up * r * (o.scattered ? 0.55 : 1); x.z = Math.sin(around) * flat * r;
    });
    if (!o.scattered) {
      this.sim = forceSimulation(this.nodes, 3).stop().alphaDecay(0.018).velocityDecay(0.35)
        .force("link", forceLink(this.links as { source: number; target: number }[]).distance(((l: { weight: number }) => 62 - 5 * Math.min(7, l.weight)) as never))
        .force("apart", forceCollide(26))
        .force("push", forceManyBody().strength(-95).distanceMax(700))
        .force("x", forceX(0).strength(0.06)).force("y", forceY(0).strength(0.1)).force("z", forceZ(0).strength(0.06));
      // forceLink replaces the ends of each link by the nodes: the drawing keeps the numbers.
      this.links = this.links.map(l => ({ weight: l.weight, source: (l.source as unknown as Node).index!, target: (l.target as unknown as Node).index! }));
      const until = performance.now() + 140;
      const steps = o.still ? 260 : 90;
      for (let i = 0; i < steps && (o.still || performance.now() < until); i++) this.sim.tick();
    }

    this.lights = new Lights(n, new Float32Array(this.tints.flatMap(c => [c.r, c.g, c.b])));
    const strong = this.links.map((l, i) => [l.weight, i] as const).sort((a, b) => b[0] - a[0]).slice(0, SPARKS).map(x => x[1]);
    this.sparkOf = o.still || o.scattered ? [] : strong.map((link, i) => ({ link, phase: (i * 0.618) % 1, speed: 0.05 + 0.06 * ((i * 0.37) % 1) }));
    this.sparks = new Lights(this.sparkOf.length, new Float32Array(this.sparkOf.flatMap(s => { const c = this.tints[this.links[s.link].source]; return [c.r, c.g, c.b]; })));
    this.sparks.size.fill(5);
    // A moment, a grain: the pages with the most moments first, when there are too many to draw.
    this.grainOf = nodes.flatMap((x, node) => x.months.flatMap(([month, k]) => Array.from({ length: k }, () => ({ node, month })))).slice(0, GRAINS)
      .map((g, i) => { const a = (i * 0.618034) % 1, b = (i * 0.754878) % 1; return { ...g, far: 9 + 3.2 * Math.sqrt(nodes[g.node].size) * (0.55 + a), tilt: (b - 0.5) * Math.PI, turn: i * 2.399963, speed: 0.05 + 0.12 * a }; });
    this.grains = new Lights(this.grainOf.length, new Float32Array(this.grainOf.flatMap(g => { const c = this.tints[g.node]; return [c.r, c.g, c.b].map(v => 0.35 + 0.65 * v); })));
    this.grainOf.forEach((_, i) => { this.grains.size[i] = 3 + 2.4 * ((i * 0.5698) % 1); });
    const far = 900;
    this.stars = new Lights(far, new Float32Array(far * 3).fill(0.75));
    for (let i = 0; i < far; i++) {
      const up = 1 - 2 * (i + 0.5) / far, around = i * 2.399963, flat = Math.sqrt(1 - up * up), r = wide * (7 + 5 * ((i * 0.7548) % 1));
      this.stars.at.set([Math.cos(around) * flat * r, up * r, Math.sin(around) * flat * r], i * 3);
      this.stars.size[i] = wide * (0.02 + 0.05 * ((i * 0.5698) % 1)); this.stars.light[i] = 0.25 + 0.5 * ((i * 0.3247) % 1);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.links.length * 6), 3).setUsage(DynamicDrawUsage));
    g.setAttribute("color", new BufferAttribute(new Float32Array(this.links.length * 6), 3).setUsage(DynamicDrawUsage));
    this.lines = new LineSegments(g, new LineBasicMaterial({ vertexColors: true, blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true }));
    this.lines.frustumCulled = false;
    this.scene.add(this.stars.points, this.lines, this.grains.points, this.sparks.points, this.lights.points);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.08; this.controls.enablePan = false;
    this.controls.autoRotateSpeed = 0.45; this.controls.minDistance = 40;
    const onStart = () => { this.touched = performance.now(); this.moved = true; this.flight = undefined; };
    this.controls.addEventListener("start", onStart);
    const eye = this.radius() * 2.15;
    this.camera.position.set(eye * 0.25, eye * 0.18, eye * 0.95);
    this.controls.maxDistance = eye * 3;

    for (let i = 0; i < LABELS; i++) { const l = document.createElement("span"); l.className = "memory-label"; l.setAttribute("aria-hidden", "true"); host.append(l); this.labels.push(l); }
    this.listen();
    this.watch = new ResizeObserver(() => this.resize());
    this.watch.observe(host);
    this.resize();
    this.show(this.state);
    this.lights.size.set(this.wantSize.map(s => (o.still ? s : s * 0.2)));
    if (o.still) { this.lights.light.set(this.wantLight); this.line.set(this.wantLine); }
    this.frame = requestAnimationFrame(this.draw);
  }

  /** How far the pages reach, the few furthest left out. */
  private radius(): number {
    const d = this.nodes.map(x => Math.hypot(x.x!, x.y!, x.z!)).sort((a, b) => a - b);
    return Math.max(60, d[Math.floor(d.length * 0.94)] ?? 60);
  }

  /** What is shown from now on. */
  show(state: SceneState): void {
    const before = this.state;
    this.state = state;
    const until = state.until, picked = state.selected === undefined ? -1 : this.index.get(state.selected) ?? -1;
    const near = picked >= 0 ? this.nodes[picked].near : undefined;
    this.nodes.forEach((x, i) => {
      const count = until === undefined || !x.months.length ? x.size : x.months.reduce((n, [m, k]) => (m <= until ? n + k : n), 0);
      // A moment of the month just reached: the page flares.
      if (until !== undefined && before.until !== undefined && until > before.until && count > x.count) this.flare[i] = 1;
      x.count = count;
      const there = count > 0 && !state.hidden.has(x.kind);
      this.wantSize[i] = there ? (this.o.scattered ? 11 : 11 + 11.5 * Math.sqrt(count)) * (i === picked ? 1.25 : 1) : 0;
      this.wantLight[i] = !there ? 0 : near ? (i === picked ? 1 : near.has(i) ? 0.85 : 0.09) : state.found ? (state.found.has(x.id) ? 1 : 0.08) : 0.8;
    });
    this.links.forEach((l, i) => {
      const on = this.wantSize[l.source] > 0 && this.wantSize[l.target] > 0;
      const mine = l.source === picked || l.target === picked;
      this.wantLine[i] = !on ? 0 : near ? (mine ? 0.75 : 0.03) : state.found ? 0.05 : 0.13 + 0.035 * Math.min(8, l.weight);
    });
    if (state.selected !== before.selected) this.fly(picked);
  }

  /** Flies to a page, or back to the whole. */
  private fly(i: number): void {
    const x = this.nodes[i], to = x ? new Vector3(x.x, x.y, x.z) : new Vector3();
    const back = this.camera.position.clone().sub(this.controls.target).normalize();
    const far = x ? Math.min(this.radius() * 1.5, 190 + 4 * Math.sqrt(x.near.size) * 12) : this.radius() * 2.15;
    const eyeTo = to.clone().add(back.multiplyScalar(far));
    if (this.o.still) { this.controls.target.copy(to); this.camera.position.copy(eyeTo); return; }
    this.flight = { from: this.controls.target.clone(), to, eyeFrom: this.camera.position.clone(), eyeTo, began: performance.now() };
    this.touched = performance.now();
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const scale = h * this.renderer.getPixelRatio() / (2 * Math.tan(this.camera.fov * Math.PI / 360));
    for (const l of [this.lights, this.sparks, this.stars, this.grains]) l.points.material.uniforms.scale.value = scale;
  }

  /** The page under a point of the canvas, the nearest within reach of a finger. */
  private under(e: PointerEvent): number {
    const box = this.renderer.domElement.getBoundingClientRect(), v = new Vector3();
    let best = -1, least = 20;
    this.nodes.forEach((x, i) => {
      if (this.wantSize[i] === 0 || this.o.scattered) return;
      v.set(x.x!, x.y!, x.z!).project(this.camera);
      if (v.z > 1) return;
      const d = Math.hypot((v.x + 1) / 2 * box.width - (e.clientX - box.left), (1 - v.y) / 2 * box.height - (e.clientY - box.top)) - (this.wantLight[i] > 0.5 ? 4 : 0);
      if (d < least) { least = d; best = i; }
    });
    return best;
  }

  private listen(): void {
    const el = this.renderer.domElement;
    let down: { x: number; y: number } | undefined;
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void) => { el.addEventListener(k, f); this.off.push(() => el.removeEventListener(k, f)); };
    on("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; });
    on("pointerup", e => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5 && !this.o.scattered) { const i = this.under(e); this.o.onPick(i < 0 ? undefined : this.nodes[i].id); }
      down = undefined;
    });
    on("pointermove", e => { if (e.buttons) return; this.hover = this.under(e); el.style.cursor = this.hover >= 0 ? "pointer" : "grab"; });
    on("pointerleave", () => { this.hover = -1; });
    on("wheel", () => { this.touched = performance.now(); this.moved = true; });
    const lost = (e: Event) => e.preventDefault();
    el.addEventListener("webglcontextlost", lost); this.off.push(() => el.removeEventListener("webglcontextlost", lost));
  }

  private readonly draw = (now: number): void => {
    this.frame = requestAnimationFrame(this.draw);
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016), soft = this.o.still ? 1 : 1 - Math.exp(-dt * 7);
    this.last = now;
    const busy = this.sim && this.sim.alpha() > 0.012;
    if (busy) {
      this.sim!.tick();
      // While it settles and nobody holds it, the whole stays in view.
      if (!this.moved && !this.flight && this.state.selected === undefined) {
        const want = this.radius() * 2.15, eye = this.camera.position, d = eye.length();
        eye.multiplyScalar(1 + (want / d - 1) * 0.06);
        this.controls.maxDistance = want * 3;
      }
    }
    const { at, size, light } = this.lights;
    this.nodes.forEach((x, i) => {
      at[i * 3] = x.x!; at[i * 3 + 1] = x.y!; at[i * 3 + 2] = x.z!;
      this.flare[i] *= Math.exp(-dt * 2.2);
      size[i] += (this.wantSize[i] * (1 + this.flare[i] * 0.9) - size[i]) * soft;
      light[i] += (Math.min(1.5, this.wantLight[i] * (i === this.hover ? 1.35 : 1) + this.flare[i] * (this.wantLight[i] > 0 ? 0.6 : 0)) - light[i]) * soft;
    });
    this.lights.changed("position", "size", "light");
    const pos = this.lines.geometry.getAttribute("position").array as Float32Array, col = this.lines.geometry.getAttribute("color").array as Float32Array;
    this.links.forEach((l, i) => {
      this.line[i] += (this.wantLine[i] - this.line[i]) * soft;
      [l.source, l.target].forEach((n, end) => {
        const j = i * 6 + end * 3, c = this.tints[n], k = this.line[i];
        pos[j] = at[n * 3]; pos[j + 1] = at[n * 3 + 1]; pos[j + 2] = at[n * 3 + 2];
        col[j] = c.r * k; col[j + 1] = c.g * k; col[j + 2] = c.b * k;
      });
    });
    this.lines.geometry.getAttribute("position").needsUpdate = true; this.lines.geometry.getAttribute("color").needsUpdate = true;
    this.sparkOf.forEach((s, i) => {
      s.phase = (s.phase + s.speed * dt * 3) % 1;
      const { source: a, target: b } = this.links[s.link];
      for (let k = 0; k < 3; k++) this.sparks.at[i * 3 + k] = at[a * 3 + k] + (at[b * 3 + k] - at[a * 3 + k]) * s.phase;
      this.sparks.light[i] = Math.min(1, this.line[s.link] * 3.2) * Math.sin(Math.PI * s.phase);
    });
    this.sparks.changed("position", "light");
    const time = this.o.still ? 0 : now / 1000, until = this.state.until;
    this.grainOf.forEach((g, i) => {
      const a = g.turn + time * g.speed, flat = Math.cos(a) * g.far, n = g.node * 3;
      this.grains.at[i * 3] = at[n] + flat * Math.cos(g.tilt); this.grains.at[i * 3 + 1] = at[n + 1] + flat * Math.sin(g.tilt); this.grains.at[i * 3 + 2] = at[n + 2] + Math.sin(a) * g.far;
      this.grains.light[i] = until !== undefined && g.month > until ? 0 : light[g.node] * 0.75;
    });
    this.grains.changed("position", "light");

    if (this.flight) {
      const t = Math.min(1, (now - this.flight.began) / FLY_MS), k = ease(t);
      this.controls.target.lerpVectors(this.flight.from, this.flight.to, k);
      this.camera.position.lerpVectors(this.flight.eyeFrom, this.flight.eyeTo, k);
      if (t === 1) this.flight = undefined;
    }
    this.controls.autoRotate = !this.o.still && !this.flight && now - this.touched > IDLE_MS;
    this.covered += (this.state.covered - this.covered) * soft;
    const { clientWidth: w, clientHeight: h } = this.host;
    if (Math.abs(this.covered) > 0.5) this.camera.setViewOffset(w, h, this.covered / 2, 0, w, h); else this.camera.clearViewOffset();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    if (!this.o.scattered) this.name(w - this.covered, w, h);
  };

  /** The names over the points: the page picked and what is linked to it, else the ones that come back most, none over another. */
  private name(right: number, w: number, h: number): void {
    const picked = this.state.selected === undefined ? -1 : this.index.get(this.state.selected) ?? -1;
    const rank = (i: number) => (i === picked ? 1e6 : i === this.hover ? 1e5 : 0) + this.wantLight[i] * 100 + this.nodes[i].count;
    const order = this.nodes.map((_, i) => i).filter(i => this.wantSize[i] > 0 && (i === this.hover || (!this.state.unnamed && this.wantLight[i] > 0.3))).sort((a, b) => rank(b) - rank(a)).slice(0, LABELS * 2);
    if (performance.now() - this.overAt > 400) {
      const at = this.host.getBoundingClientRect();
      this.overAt = performance.now();
      this.over = (this.o.over?.() ?? []).map((r): Box => [r.left - at.left, r.top - at.top, r.right - at.left, r.bottom - at.top]);
    }
    const v = new Vector3(), taken: Box[] = [...this.over];
    const points = order.map((i): [number, Box] => { const x = this.nodes[i]; v.set(x.x!, x.y!, x.z!).project(this.camera); const px = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h; return [i, [px - 4, py - 4, px + 4, py + 4]]; });
    let used = 0;
    for (const i of order) {
      if (used === this.labels.length) break;
      const x = this.nodes[i];
      v.set(x.x!, x.y!, x.z!);
      const depth = v.distanceTo(this.camera.position);
      v.project(this.camera);
      if (v.z > 1) continue;
      const cx = (v.x + 1) / 2 * w, cy = (1 - v.y) / 2 * h;
      if (cx < 8 || cx > right - 8 || cy < 8 || cy > h - 8) continue;
      const reach = this.lights.size[i] * h / (2 * Math.tan(this.camera.fov * Math.PI / 360)) / depth / 2;
      const px = i === picked ? 17 : Math.max(11, Math.min(15, 9.5 + Math.sqrt(x.count) * 1.1)), whole = x.title.length * px * 0.55, wide = Math.min(220, whole), away = Math.min(34, reach * 0.3) + 4, tall = px * 1.3 * (whole > 220 ? 2 : 1);
      // Under its point, else over it: never on another name, on the legend, nor on another point.
      const boxAt = (top: number): Box => [cx - wide / 2 - 5, top - 1, cx + wide / 2 + 5, top + tall + 1];
      const free = (top: number) => { const b = boxAt(top); return !taken.some(o => crosses(b, o)) && !points.some(([n, o]) => n !== i && crosses(b, o)); };
      const under = cy + away, above = cy - away - tall, top = free(under) ? under : free(above) ? above : i === picked || i === this.hover ? under : undefined;
      if (top === undefined) continue;
      taken.push(boxAt(top));
      const l = this.labels[used++];
      if (l.textContent !== x.title) l.textContent = x.title;
      l.style.transform = `translate(${cx.toFixed(1)}px, ${top.toFixed(1)}px) translateX(-50%)`;
      l.style.fontSize = `${px.toFixed(1)}px`;
      l.style.opacity = String(i === picked || i === this.hover ? 1 : Math.min(0.95, 0.4 + this.lights.light[i] * 0.65));
      l.hidden = false;
    }
    for (let i = used; i < this.labels.length; i++) this.labels[i].hidden = true;
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.watch.disconnect();
    for (const f of this.off) f();
    this.controls.dispose();
    for (const l of [this.lights, this.sparks, this.stars, this.grains]) l.dispose();
    this.lines.geometry.dispose(); this.lines.material.dispose();
    this.sky.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    for (const l of this.labels) l.remove();
  }
}
