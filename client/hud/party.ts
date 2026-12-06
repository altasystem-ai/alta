// Left of the screen: one frame per agent; a click opens its quests and walks to it.

import { ROLES, ROLE_COLOR, S } from "../app/state";
import { $, bar, el } from "../app/dom";
import { T, agentName, levelWord, roleGloss, roleLabel } from "../app/i18n";
import { giverQuests, markFor } from "../app/engine";
import { openPanel } from "../ui/panel";
import { walkTo } from "../world/input";
import { registry } from "../app/registry";

export function renderParty() {
  const { world, ev } = S;
  const party = $("party");
  party.replaceChildren();
  for (const r of ROLES) {
    const e = world.entities.find(x => x.role === r && (x.kind === "agent" || x.kind === "core"));
    const f = el("button", "frame" + (r === "daemon" ? " lead" : ""));
    f.dataset.role = r;
    const p = el("span", "portrait"); p.style.color = ROLE_COLOR(r);
    const who = el("div", "who");
    who.append(el("b", "", agentName(r)));
    const qs = giverQuests(r), qd = qs.filter(v => v.status === "done").length;
    who.append(el("small", "", r === "daemon" ? `${levelWord()} ${ev.level} · ${roleLabel(r)}` : `${qd}/${qs.length} ${T("ui.quests").toLowerCase()} · ${e?.state ?? "?"}`));
    who.append(bar(qs.length ? qd / qs.length : 0, "bar hp ok"));
    f.append(p, who);
    const m = markFor(r);
    if (m) f.append(el("span", "mark" + (m === "?" ? " q" : ""), m));
    for (const fn of registry.badges) { const b = fn(r); if (b) f.append(el("span", `badge ${b.cls}`, b.text)); }
    f.title = `${agentName(r)} · ${roleGloss(r)}`;
    f.onclick = () => { openPanel({ type: "giver", role: r }); walkTo(`agent:${r}`); };
    party.append(f);
  }
}
