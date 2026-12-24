// A time of the day picked, never typed (inputs and values of the kind `time`, RFC 0053): the hour and the minutes, each
// a list the system draws. The same field in every form of the library: <alta-setup>, <alta-values-form>, a chart's page.

export interface TimePicker { el: HTMLElement; /** Shows this time ("07:00"). */ set(value: string | undefined): void }
export interface TimeWords { hour: string; minutes: string }

/** The minutes offered: every five, and the one already there when it is another. */
const STEP = 5;
const two = (n: number) => String(n).padStart(2, "0");

export function timePicker(doc: Document, words: TimeWords, onPick: (value: string) => void): TimePicker {
  const el = doc.createElement("div"), hour = doc.createElement("select"), minutes = doc.createElement("select"), colon = doc.createElement("span");
  el.dataset.part = "time-picker"; el.setAttribute("role", "group");
  hour.dataset.part = "time-hour"; minutes.dataset.part = "time-minutes";
  hour.setAttribute("aria-label", words.hour); minutes.setAttribute("aria-label", words.minutes);
  colon.dataset.part = "time-colon"; colon.setAttribute("aria-hidden", "true"); colon.textContent = ":";
  const option = (s: HTMLSelectElement, v: string) => { const o = doc.createElement("option"); o.value = v; o.textContent = v; s.append(o); return o; };
  for (let h = 0; h < 24; h++) option(hour, two(h));
  for (let m = 0; m < 60; m += STEP) option(minutes, two(m));
  const say = () => onPick(`${hour.value || "00"}:${minutes.value || "00"}`);
  hour.addEventListener("change", say); minutes.addEventListener("change", say);
  el.append(hour, colon, minutes);
  let own: HTMLOptionElement | undefined;
  return {
    el,
    set(value) {
      const [h, m] = /^\d{2}:\d{2}$/.test(value ?? "") ? value!.split(":") : ["", ""];
      if (m && ![...minutes.options].some(o => o.value === m)) { own?.remove(); own = option(minutes, m); minutes.insertBefore(own, [...minutes.options].find(o => o.value > m) ?? null); }
      if (hour.value !== h) hour.value = h;
      if (minutes.value !== m) minutes.value = m;
    },
  };
}
