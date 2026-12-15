// Executor phone.link { phone, serial } (RFC 0036 §7, docs/standards/runs-routes-checks.md): the owner says which
// device adb sees is which phone of the runtime, so a step may put files in its gallery (`phone.files`) and the
// executor phone.push may reach it. Capability `phone-files` (--allow-phone-files), always a plan card.
//
//   adb devices                       the serial must be listed, in the state `device` (paired and authorised)
//
// The link is kept in ~/.local/state/alta/phones/links.json (mode 600): the serial may be an address of the local
// network (wireless debugging), so it stays there, never in the machine's document, which says `files: true`.
// Undo: the link before, or none.

import { PH, devices, readLinks, writeLinks } from "../phones/adb.mjs";

const say = (en, fr) => ({ en, fr });

/** Whether adb sees the serial, paired and allowed, and whether the link is already this one. */
async function probe(a) {
  const d = await devices();
  if (d.error) return { why: d.error };
  const state = d.devices[a.serial];
  if (!state) return { why: `adb does not see ${a.serial}: the phone's USB or wireless debugging is off, or not paired` };
  if (state !== "device") return { why: `adb sees ${a.serial} as ${state}: the phone asks to allow this computer` };
  return { already: readLinks()[a.phone]?.serial === a.serial };
}

export default {
  id: "phone.link",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "phone" && k !== "serial").map(k => `unknown argument ${k}`);
    if (typeof a?.phone !== "string" || !PH.PHONE_NODE.test(a.phone)) p.push("phone: the runtime's id or name of the phone");
    if (typeof a?.serial !== "string" || !PH.ADB_SERIAL.test(a.serial)) p.push("serial: the serial adb lists for the phone (adb devices)");
    return p;
  },
  probe,
  plan(a, pr) {
    return {
      summary: `Link the phone ${a.phone} to adb (${a.serial}) so steps may put files in its gallery`,
      title: say(`Let Alta put videos on the phone ${a.phone}`, `Permettre à Alta de mettre des vidéos sur le téléphone ${a.phone}`),
      body: say(
        `The machine keeps which device adb sees is the phone ${a.phone}. Then a flow's step that the owner agreed may put its videos and pictures in the phone's gallery (${PH.PHONE_FILES_DIR}), before an agent posts them through the phone's apps. Nothing else is sent to the phone.`,
        `La machine garde quel appareil vu par adb est le téléphone ${a.phone}. Ensuite, une étape de flux acceptée par le propriétaire peut mettre ses vidéos et ses images dans la galerie du téléphone (${PH.PHONE_FILES_DIR}), avant qu'un agent les publie par les applications du téléphone. Rien d'autre n'est envoyé au téléphone.`),
      cta: say("Link it", "Le relier"),
      command: "adb devices",
      writes: [say("the link of the phone, in the machine's state (mode 600)", "le lien du téléphone, dans l'état de la machine (mode 600)")],
      ...(pr?.why ? { blocked: say(`Not possible: ${pr.why}.`, `Pas possible : ${pr.why}.`) } : {}),
      ...(pr?.already ? { already: say(`The phone ${a.phone} is already linked to this device.`, `Le téléphone ${a.phone} est déjà relié à cet appareil.`) } : {}),
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { keep, log } = {}) {
    const pr = await probe(a);
    if (pr.why) return { ok: false, error: pr.why };
    const links = readLinks();
    keep?.({ before: links[a.phone] ?? null });
    writeLinks({ ...links, [a.phone]: { serial: a.serial, at: new Date().toISOString() } });
    log?.(`phone ${a.phone} linked`);
    return { ok: true };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async undo(a, { state } = {}) {
    const links = readLinks();
    if (state?.before) links[a.phone] = state.before; else delete links[a.phone];
    writeLinks(links);
    return { ok: true };
  },
};
