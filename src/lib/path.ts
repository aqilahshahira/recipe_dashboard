import type { Dataset, Indexes } from '../types';

export interface PathRow {
  item: number;
  qty: number;
  depth: number;
  /** "facility Lx" of the recipe chosen for this item */
  info?: string;
  /** the path stops here */
  stop: boolean;
  /** stopped because only reverse recipes (e.g. block → ingots) exist */
  reverseOnly: boolean;
}

const MAX_ROWS = 90;
const MAX_DEPTH = 8;

/**
 * Walks the easiest route (fewest further steps) from an item down to raw materials.
 * Recipes that need something already on the current branch are skipped, which
 * keeps reversible pairs such as ingot ↔ block from looping.
 */
export function craftingPath(root: number, ds: Dataset, ix: Indexes): PathRow[] {
  const rows: PathRow[] = [];
  const dep = (k: number) => ds.depth.get(k)?.[0] ?? 0;
  const walk = (item: number, qty: number, depth: number, ancestors: number[]) => {
    const all = ix.producedBy[item];
    const usable = all.filter((ri) => !ds.recipes[ri].inputs.some(([k]) => k === item || ancestors.includes(k)));
    const row: PathRow = { item, qty, depth, stop: !usable.length, reverseOnly: all.length > 0 && !usable.length };
    rows.push(row);
    if (!usable.length || depth > MAX_DEPTH || rows.length > MAX_ROWS) return;
    let best = usable[0];
    let bestDepth = Infinity;
    for (const ri of usable) {
      const d = Math.max(0, ...ds.recipes[ri].inputs.map(([k]) => dep(k)));
      if (d < bestDepth) {
        bestDepth = d;
        best = ri;
      }
    }
    const r = ds.recipes[best];
    row.info = `${ds.facilities[r.facility].name} L${r.level}`;
    for (const [k, q] of r.inputs) walk(k, q, depth + 1, [...ancestors, item]);
  };
  walk(root, 1, 0, []);
  return rows;
}
