// The skills window: a constellation around the Daemon, lit when the skill is owned; a click opens its quest.

import { ROLES, ROLE_HEX, S } from "../app/state";
import { el, hideTip, showTip } from "../app/dom";
import { L, agentName, daemonName } from "../app/i18n";
import { openWindow } from "../ui/window";

export function skillsWindow(body: HTMLElement) {
  const wrap = el("div", "skillWrap");
  const c = el("canvas"); c.id = "skills";
  wrap.append(c);
  const legend = el("div", "legend");
  for (const r of ROLES) { const s = el("span"); const d = el("span", "dot"); d.style.background = ROLE_HEX[r]; s.append(d, document.createTextNode(agentName(r))); legend.append(s); }
  wrap.append(legend);
  body.append(wrap);
  requestAnimationFrame(() => drawSkills(c));
}

function drawSkills(c: HTMLCanvasElement) {
  const ev = S.ev, U = S.U;
  const dpr = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
  c.width = w * dpr; c.height = h * dpr;
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  const ink = getComputedStyle(document.documentElement).getPropertyValue("--panelInk").trim() || "#fff";
  const skills = S.game.branches.flatMap(b => b.skills);
  const maxR = Math.max(100, ...skills.map(s => s.place?.radius ?? 100));
  const scale = (Math.min(w, h - 40) / 2 - 36) / maxR;
  const cx = w / 2, cy = h / 2 - 16;
  const pos = new Map<string, { x: number; y: number }>([["core", { x: cx, y: cy }]]);
  for (const s of skills) {
    const a = ((s.place?.angle ?? 0) * Math.PI) / 180, r = (s.place?.radius ?? 100) * scale;
    pos.set(s.id, { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  for (const s of skills) {
    const a = pos.get(s.id)!, b = pos.get(s.after ?? "core") ?? pos.get("core")!;
    g.strokeStyle = ev.skills.has(s.id) ? ROLE_HEX[s.agent ?? "daemon"] : "rgba(255,255,255,0.15)";
    g.lineWidth = ev.skills.has(s.id) ? 2 : 1;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  const grd = g.createRadialGradient(cx, cy, 2, cx, cy, 28);
  grd.addColorStop(0, "#fff8e0"); grd.addColorStop(1, "rgba(240,207,138,0)");
  g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, 28, 0, Math.PI * 2); g.fill();
  g.textAlign = "center";
  g.font = `700 13px ${U.manifest.fonts.body}`; g.fillStyle = ink; g.fillText(daemonName(), cx, cy + 44);
  const hits: { x: number; y: number; s: typeof skills[number] }[] = [];
  for (const s of skills) {
    const p = pos.get(s.id)!, own = ev.skills.has(s.id), col = ROLE_HEX[s.agent ?? "daemon"];
    if (own) { const gg = g.createRadialGradient(p.x, p.y, 1, p.x, p.y, 24); gg.addColorStop(0, col); gg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gg; g.beginPath(); g.arc(p.x, p.y, 24, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = own ? col : "rgba(255,255,255,0.1)";
    g.strokeStyle = col; g.lineWidth = 1.5;
    g.beginPath(); g.arc(p.x, p.y, own ? 9 : 7, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = own ? ink : "rgba(200,200,200,0.6)";
    g.font = `${own ? 700 : 500} 12px ${U.manifest.fonts.body}`;
    g.fillText(L(s.title), p.x, p.y + 24);
    hits.push({ ...p, s });
  }
  const at = (e: MouseEvent) => { const r = c.getBoundingClientRect(); return hits.find(hh => Math.hypot(hh.x - (e.clientX - r.left), hh.y - (e.clientY - r.top)) < 16); };
  c.onmousemove = e => { const hit = at(e); if (hit) showTip(e.clientX, e.clientY, L(hit.s.title) + (S.ev.skills.has(hit.s.id) ? " ✓" : ""), L(hit.s.desc), agentName(hit.s.agent ?? "daemon")); else hideTip(); };
  c.onmouseleave = hideTip;
  c.onclick = e => { const hit = at(e); const v = hit && S.ev.views.find(vv => vv.quest.reward.skills?.includes(hit.s.id)); if (v) openWindow({ tab: "quests", uid: v.quest.uid }); };
}
