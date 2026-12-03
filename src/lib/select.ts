import type { Indexes, Recipe, UiState } from '../types';

export interface FilterOptions {
  ignoreFacility?: boolean;
  ignoreLevel?: boolean;
}

export function filterRecipes(
  recipes: Recipe[],
  f: Pick<UiState, 'facility' | 'level'>,
  o: FilterOptions = {},
): Recipe[] {
  return recipes.filter(
    (r) =>
      (o.ignoreFacility || f.facility < 0 || r.facility === f.facility) &&
      (o.ignoreLevel || f.level === 0 || r.level === f.level),
  );
}

/** Number of recipes that use each item as an ingredient. */
export function ingredientCounts(recipes: Recipe[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const r of recipes) for (const [k] of r.inputs) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
}

/** Distinct products each ingredient feeds, leaving out recipes that return the same item. */
export function productCounts(recipes: Recipe[]): Map<number, number> {
  const sets = new Map<number, Set<number>>();
  for (const r of recipes) {
    for (const [k] of r.inputs) {
      let s = sets.get(k);
      if (!s) sets.set(k, (s = new Set()));
      for (const o of r.outputs) if (o !== k) s.add(o);
    }
  }
  return new Map([...sets].map(([k, s]) => [k, s.size]));
}

export function topN(m: Map<number, number>, n: number): [number, number][] {
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, n);
}

/**
 * With a craft log, "used" means crafted at least once.
 * Without one it is a structural stand-in: the recipe's output feeds another recipe.
 */
export function isUsed(r: Recipe, craftLog: UiState['craftLog'], ix: Indexes): boolean {
  if (craftLog) return (craftLog[r.idx] ?? 0) > 0;
  return r.outputs.some((o) => ix.products[o].size > 0);
}

export function parseCraftLog(
  text: string,
  recipes: Recipe[],
): { log: Record<number, number> | null; matched: number } {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (!lines.length) return { log: null, matched: 0 };
  const header = lines[0].split(',').map((s) => s.trim().toLowerCase());
  const idCol = header.indexOf('recipe_id');
  const countCol = header.indexOf('count');
  const byId = new Map(recipes.map((r) => [r.id, r.idx]));
  const log: Record<number, number> = {};
  let matched = 0;
  for (const line of idCol >= 0 ? lines.slice(1) : lines) {
    const cells = line.split(',').map((s) => s.trim());
    const idx = byId.get(cells[idCol >= 0 ? idCol : 0]);
    if (idx === undefined) continue;
    log[idx] = (log[idx] ?? 0) + (countCol >= 0 ? Number(cells[countCol]) || 0 : 1);
    matched++;
  }
  return { log: matched ? log : null, matched };
}
