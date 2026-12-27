// The progress of a program that prints no percentage (docs/standards/runs-routes-checks.md, "Progress"): its own
// lines, matched against milestones the executor declares, each with the percent it reaches. A line between two
// milestones may creep the bar a little (`creep`), never past `to`. The bar never goes back.
//
//   const at = milestones([[/==> \[02\]/, 30], [/ok node/, 86]], { match: /Pouring/, from: 45, to: 88, step: 0.5 });
//   run.percent = at(line, run.percent);

/**
 * The share of a download the program says ("downloading …: 42%"), else what `at` reads in the line; never back.
 * @param {(line: string, percent?: number) => number | undefined} at
 */
export const orDownload = at => (line, percent = 0) => {
  const m = /^\s*downloading\b.*?(\d{1,3})\s?%/i.exec(line);
  return m ? Math.max(percent, Math.min(99, Number(m[1]))) : at(line, percent);
};

/**
 * @param {Array<[RegExp, number]>} table
 * @param {{ match: RegExp, from: number, to: number, step: number }} [creep]
 * @returns {(line: string, percent?: number) => number | undefined} the new percent, or undefined when the line moves nothing
 */
export function milestones(table, creep) {
  return (line, percent = 0) => {
    let at;
    for (const [rx, pct] of table) if (rx.test(line)) at = Math.max(at ?? 0, pct);
    if (at === undefined && creep && creep.match.test(line) && percent >= creep.from && percent < creep.to) at = Math.min(creep.to, percent + creep.step);
    return at === undefined ? undefined : Math.max(percent, at);
  };
}
