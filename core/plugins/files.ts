// The plugins of a chart, read from the chart's own files (docs/standards/alta-chart-extensions-0.2.md §10b). Pure.

import { readPlugin, type PluginEntry, type PluginRead } from "./plugin";

/** A file of the chart folder, as chart validation knows it (`ChartFile`). */
export interface FileOf { size: number; text?: string; escapes?: boolean; runs?: boolean }

/** The reader `withPlugins` takes, over the files of a chart folder by relative path. */
export const pluginsIn = (files: Record<string, FileOf>) => (folder: string): PluginRead | undefined => {
  const entries = new Map<string, PluginEntry>();
  for (const [at, f] of Object.entries(files)) {
    if (!at.startsWith(`${folder}/`)) continue;
    const path = at.slice(folder.length + 1), parts = path.split("/");
    for (let i = 1; i < parts.length; i++) { const d = parts.slice(0, i).join("/"); entries.set(d, { path: d, kind: "dir", bytes: 0 }); }
    entries.set(path, f.escapes ? { path, kind: "outside", bytes: 0 } : { path, kind: "file", bytes: f.size, ...(f.text !== undefined ? { text: f.text } : {}), ...(f.runs ? { runs: true } : {}) });
  }
  return entries.size ? readPlugin([...entries.values()].sort((a, b) => (a.path < b.path ? -1 : 1))) : undefined;
};
