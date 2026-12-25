// The five fields of a cron expression (minute, hour, day of the month, month, day of the week) and the name of a time
// zone, read the same way for an automation of the runtime (automation.ts) and for a flow's `schedule`
// (core/flows/flow.ts). Pure.

export interface Cron { minute: Set<number>; hour: Set<number>; day: Set<number>; month: Set<number>; week: Set<number>; anyDay: boolean; anyWeek: boolean }
const FIELDS: [number, number][] = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];

function fieldOf(src: string, [lo, hi]: [number, number]): Set<number> | null {
  const out = new Set<number>();
  for (const part of src.split(",")) {
    const m = /^(\*|\d{1,2}(?:-\d{1,2})?)(?:\/(\d{1,2}))?$/.exec(part);
    if (!m) return null;
    const step = m[2] === undefined ? 1 : Number(m[2]);
    if (step < 1) return null;
    let a = lo, b = hi;
    if (m[1] !== "*") {
      const [x, y] = m[1]!.split("-").map(Number) as [number, number | undefined];
      a = x; b = y ?? (m[2] === undefined ? x : hi);
    }
    if (a < lo || b > hi || a > b) return null;
    for (let v = a; v <= b; v += step) out.add(v);
  }
  return out;
}
/** A cron expression of five fields (numbers, `*`, lists, ranges, steps), or null. Sunday is 0 or 7. */
export function parseCron(expr: unknown): Cron | null {
  if (typeof expr !== "string" || expr.length > 100) return null;
  const f = expr.trim().split(/\s+/);
  if (f.length !== 5) return null;
  const sets = f.map((x, i) => fieldOf(x, FIELDS[i]!));
  if (sets.some(s => !s)) return null;
  const [minute, hour, day, month, week] = sets as Set<number>[];
  if (week!.has(7)) { week!.delete(7); week!.add(0); }
  return { minute: minute!, hour: hour!, day: day!, month: month!, week: week!, anyDay: f[2] === "*", anyWeek: f[4] === "*" };
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
/** The same expression with the names of months and days (`MON-FRI`) written as numbers; a name that is none stays. */
export function cronNumbers(expr: string): string {
  const named = (x: string, names: string[], first: number) => x.replace(/[A-Za-z]+/g, w => { const i = names.indexOf(w.toLowerCase()); return i < 0 ? w : String(i + first); });
  return expr.split(" ").map((x, i) => (i === 3 ? named(x, MONTHS, 1) : i === 4 ? named(x, DAYS, 0) : x)).join(" ");
}

/** Is this the name of a time zone there is? */
export function zoneOk(tz: string): boolean {
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; }
}
