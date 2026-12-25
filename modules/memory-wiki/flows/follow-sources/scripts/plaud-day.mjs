// The day a recording of a Plaud account was made, from its name and the day it reached the account.

/**
 * The day a recording was made. Plaud keeps the day it reached the account (a device emptied in one go gives one day to
 * months of recordings) and names a recording by the moment it was made: a whole date in the name, or a month and a
 * day (then of the year it reached the account, or the year before when that would be later). A name with neither
 * leaves the day it reached the account, not sure.
 */
export function madeOn(name, reached) {
  const ok = d => !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d && d <= reached;
  const whole = name.match(/(?<!\d)(20\d{2})[-_.\/]?(0[1-9]|1[0-2])[-_.\/]?(0[1-9]|[12]\d|3[01])(?!\d)/);
  // A whole date that cannot be the day it was made (later than the day it reached the account) says nothing sure.
  if (whole) return ok(`${whole[1]}-${whole[2]}-${whole[3]}`) ? { day: `${whole[1]}-${whole[2]}-${whole[3]}`, sure: true } : { day: reached, sure: false };
  const part = name.match(/(?<!\d)(0[1-9]|1[0-2])[-_.\/](0[1-9]|[12]\d|3[01])(?!\d)/);
  if (part) for (const year of [Number(reached.slice(0, 4)), Number(reached.slice(0, 4)) - 1]) { const d = `${year}-${part[1]}-${part[2]}`; if (ok(d)) return { day: d, sure: true }; }
  return { day: reached, sure: false };
}
