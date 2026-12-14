// The rail's size machine (packages/ui-core/src/flows/rail.ts): sizes, the width and its bounds, the keys' moves,
// folding and full screen remembering where they came from, the sheet's heights, what `persist` keeps.
import { describe, expect, it } from "vitest";
import { RAIL, RAIL_SIZES, clampWidth, railMachine, railRead, railSaved, railWidth, type RailE, type RailS } from "../packages/ui-core/src/index";
import { trace } from "../packages/ui-core/src/machine";

const S0 = railMachine.initial({});
const play = (events: RailE[], from: RailS = S0) => trace(railMachine, from, events).at(-1)!.s;

describe("rail: sizes and width", () => {
  it("starts normal at 380 px; a size or a width given at start is taken (the width kept in bounds)", () => {
    expect([S0.state, S0.width, S0.layout, S0.sheet]).toEqual(["normal", 380, "side", "half"]);
    expect(railMachine.initial({ size: "wide", width: 900 })).toMatchObject({ state: "wide", width: RAIL.max });
    expect(railMachine.initial({ size: "nope" as never }).state).toBe("normal");
    expect(RAIL_SIZES).toEqual(["collapsed", "normal", "wide", "full"]);
  });
  it("the width: dragged, nudged by 16 or 64, Home/End, Enter resets; always between 320 and 840; it makes the rail normal", () => {
    expect(play([{ type: "width", px: 451.6 }]).width).toBe(452);
    expect(play([{ type: "width", px: 10 }]).width).toBe(320);
    expect(play([{ type: "nudge", by: 16 }]).width).toBe(396);
    expect(play([{ type: "nudge", by: -64 }]).width).toBe(320);
    expect(play([{ type: "edge", to: "max" }]).width).toBe(840);
    expect(play([{ type: "edge", to: "min" }, { type: "reset" }]).width).toBe(380);
    expect(play([{ type: "size", size: "wide" }, { type: "nudge", by: 16 }]).state).toBe("normal");
    expect(clampWidth(Number.NaN)).toBe(380);
  });
  it("the panel on demand starts at 560 px and resets there", () => {
    const p = railMachine.initial({ home: RAIL.panel });
    expect(p.width).toBe(560);
    expect(play([{ type: "width", px: 700 }, { type: "reset" }], p).width).toBe(560);
  });
  it("the width each size takes in a viewport", () => {
    expect(railWidth({ state: "normal", width: 440 }, 1440)).toBe(440);
    expect(railWidth({ state: "normal", width: 800 }, 1000)).toBe(640); // the page keeps 360 px
    expect(railWidth({ state: "wide", width: 440 }, 1440)).toBe(720);
    expect(railWidth({ state: "wide", width: 440 }, 1000)).toBe(500);
    expect(railWidth({ state: "full", width: 440 }, 1440)).toBe(1440);
    expect(railWidth({ state: "collapsed", width: 440 }, 1440)).toBe(RAIL.tab);
  });
  it("full screen and folding remember the size before; Escape leaves full screen only", () => {
    const wide = play([{ type: "size", size: "wide" }]);
    expect(play([{ type: "size", size: "full" }, { type: "exit" }], wide).state).toBe("wide");
    expect(play([{ type: "toggle" }], wide).state).toBe("collapsed");
    expect(play([{ type: "toggle" }, { type: "toggle" }], wide).state).toBe("wide");
    expect(play([{ type: "size", size: "full" }, { type: "toggle" }, { type: "toggle" }], wide).state).toBe("wide");
    expect(play([{ type: "exit" }], wide)).toBe(wide);
  });
});

describe("rail: the sheet", () => {
  it("under 720 px the layout is a sheet; the grip cycles peek → half → full → peek", () => {
    const s = play([{ type: "layout", sheet: true }]);
    expect(s.layout).toBe("sheet");
    expect(trace(railMachine, s, [{ type: "cycle" }, { type: "cycle" }, { type: "cycle" }]).map(x => x.s.sheet)).toEqual(["full", "peek", "half"]);
    expect(play([{ type: "layout", sheet: true }], s)).toBe(s);
  });
});

describe("rail: persist", () => {
  it("keeps the size and the width only; full screen is not kept; a broken value is ignored", () => {
    const s = play([{ type: "width", px: 470 }, { type: "size", size: "full" }]);
    expect(JSON.parse(railSaved(s))).toEqual({ size: "normal", width: 470 });
    expect(railRead(railSaved(play([{ type: "toggle" }])))).toEqual({ size: "collapsed", width: 380 });
    expect(railRead('{"size":"full","width":9000}')).toEqual({ width: 840 });
    expect(railRead("not json")).toEqual({});
    expect(railRead(null)).toEqual({});
  });
});
