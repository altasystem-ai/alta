// The part of d3-force-3d the graph uses (the package ships no types).
declare module "d3-force-3d" {
  export interface Body { x?: number; y?: number; z?: number; index?: number }
  interface Force { (alpha: number): void }
  interface LinkForce extends Force { distance(f: number | ((l: never) => number)): LinkForce; strength(f: number | ((l: never) => number)): LinkForce }
  interface ManyBody extends Force { strength(f: number | ((n: never) => number)): ManyBody; distanceMax(d: number): ManyBody }
  interface Axis extends Force { strength(s: number): Axis }
  export interface Simulation<N extends Body> {
    force(name: string, f: Force | null): Simulation<N>;
    alpha(): number; alphaDecay(d: number): Simulation<N>; velocityDecay(d: number): Simulation<N>;
    tick(n?: number): Simulation<N>; stop(): Simulation<N>; nodes(): N[];
  }
  export function forceSimulation<N extends Body>(nodes: N[], dimensions?: 1 | 2 | 3): Simulation<N>;
  export function forceLink(links: { source: number; target: number }[]): LinkForce;
  export function forceCollide(radius: number): Force;
  export function forceManyBody(): ManyBody;
  export function forceX(x?: number): Axis;
  export function forceY(y?: number): Axis;
  export function forceZ(z?: number): Axis;
}
