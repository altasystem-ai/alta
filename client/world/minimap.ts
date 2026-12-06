// The minimap: every thing as a dot coloured by its state, agents by their element, the view and the avatar.

import { ROLE_HEX, S } from "../app/state";
import { $ } from "../app/dom";
import { markFor } from "../app/engine";
import { avatar, cam, positions } from "./scene";

export function drawMinimap() {
  if (S.minimapHidden) return;
  const { U, lay } = S;
  const c = $<HTMLCanvasElement>("minimap"), g = c.getContext("2d")!;
  const W = c.width, H = c.height, b = lay.bounds, top = lay.edgeY - 200;
  const sx = (x: number) => ((x - b.minX) / (b.maxX - b.minX)) * W, sy = (y: number) => ((y - top) / (b.maxY - top)) * H;
  g.fillStyle = U.palette.bg; g.fillRect(0, 0, W, H);
  g.fillStyle = U.palette.bg2 + "88"; g.fillRect(0, sy(lay.edgeY - 60), W, H);
  for (const p of positions()) {
    const e = p.e;
    const col = e.kind === "agent" || e.kind === "core" ? ROLE_HEX[e.role ?? "daemon"]
      : e.state === "running" || e.state === "ok" ? U.palette.ok : e.state === "error" || e.state === "degraded" ? U.palette.bad : e.state === "available" || e.state === "disabled" ? U.palette.muted : U.palette.warn;
    const r = e.kind === "core" ? 5 : e.kind === "agent" ? 4 : e.kind.startsWith("automation") ? 1.5 : 3;
    g.fillStyle = col; g.beginPath(); g.arc(sx(p.x), sy(p.y), r, 0, Math.PI * 2); g.fill();
    if ((e.kind === "agent" || e.kind === "core") && e.role && markFor(e.role) === "!") { g.fillStyle = U.palette.warn; g.font = "bold 11px sans-serif"; g.fillText("!", sx(p.x) + 5, sy(p.y) - 3); }
  }
  g.strokeStyle = U.palette.ink + "88"; g.lineWidth = 1;
  g.strokeRect(sx(cam.x - cam.w / 2), sy(cam.y - cam.h / 2), (cam.w / (b.maxX - b.minX)) * W, (cam.h / (b.maxY - top)) * H);
  g.fillStyle = U.palette.accent; g.beginPath(); g.arc(sx(avatar.x), sy(avatar.y), 3.5, 0, Math.PI * 2); g.fill();
}
