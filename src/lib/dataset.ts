import type { Dataset, Indexes, RawDataset, Recipe } from '../types';

export function parseDataset(raw: RawDataset): Dataset {
  return {
    facilities: raw.f.map(([key, name]) => ({ key, name })),
    items: raw.it.map(([ko, en, icon, type]) => ({ ko, en, icon, type })),
    recipes: raw.r.map(
      (r, idx): Recipe => ({
        idx,
        facility: r[0],
        level: r[1],
        inputs: r[3],
        outputs: r[4],
        xp: r[5],
        qty: r[6],
        id: r[7],
      }),
    ),
    unused: raw.un.map(([ko, en, type]) => ({ ko, en, type })),
    depth: new Map(Object.entries(raw.dp).map(([k, v]) => [Number(k), v])),
    thresholds: raw.th,
  };
}

export async function loadDataset(): Promise<Dataset> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/akkadia.json`);
  if (!res.ok) throw new Error(`Could not load data (HTTP ${res.status})`);
  return parseDataset((await res.json()) as RawDataset);
}

/** Built once from the full dataset; independent of the current filters. */
export function buildIndexes(ds: Dataset): Indexes {
  const n = ds.items.length;
  const uses = new Array<number>(n).fill(0);
  const level5Uses = new Array<number>(n).fill(0);
  const products = Array.from({ length: n }, () => new Set<number>());
  const producedBy: number[][] = Array.from({ length: n }, () => []);
  for (const r of ds.recipes) {
    for (const [k] of r.inputs) {
      uses[k]++;
      if (r.level === 5) level5Uses[k]++;
      for (const o of r.outputs) if (o !== k) products[k].add(o);
    }
    for (const o of r.outputs) {
      if (!r.inputs.some(([k]) => k === o)) producedBy[o].push(r.idx);
    }
  }
  const edges = products.reduce((a, s) => a + s.size, 0);
  const progression = ds.facilities.map((_, fi) => {
    const rr = ds.recipes.filter((r) => r.facility === fi);
    const counts = [0, 0, 0, 0, 0];
    rr.forEach((r) => counts[r.level - 1]++);
    let running = 0;
    const unlockedPct = counts.map((v) => {
      running += v;
      return rr.length ? Math.round((running / rr.length) * 100) : 0;
    });
    const craftsToNext = [1, 2, 3, 4].map((lv) => {
      const xs = rr.filter((r) => r.level <= lv && r.xp > 0).map((r) => r.xp);
      if (!xs.length) return null;
      const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
      return Math.round((ds.thresholds[fi][lv] - ds.thresholds[fi][lv - 1]) / mean);
    });
    return { counts, unlockedPct, craftsToNext };
  });
  return { uses, level5Uses, products, producedBy, edges, progression };
}
