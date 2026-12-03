import { TYPE_EQUIPMENT, TYPE_MATERIAL } from '../constants';
import type { Dataset, Indexes } from '../types';

export interface Decisions {
  levelGate: { facility: number; lockedPct: number; crafts: number | null }[];
  lateIngredients: { item: number; uses: number; l5Pct: number }[];
  deepEquipment: { item: number; steps: number; raw: number }[];
  unusedMaterials: number;
  noRecipe: number;
}

export function computeDecisions(ds: Dataset, ix: Indexes): Decisions {
  const levelGate = ix.progression
    .map((p, facility) => ({ facility, lockedPct: 100 - p.unlockedPct[3], crafts: p.craftsToNext[3] }))
    .filter((p) => p.lockedPct >= 50)
    .sort((a, b) => b.lockedPct - a.lockedPct);
  const lateIngredients = ds.items
    .map((_, item) => ({ item, uses: ix.uses[item], l5Pct: ix.uses[item] ? ix.level5Uses[item] / ix.uses[item] : 0 }))
    .filter((x) => x.uses >= 50 && x.l5Pct >= 0.9)
    .sort((a, b) => b.uses - a.uses)
    .slice(0, 5)
    .map((x) => ({ ...x, l5Pct: Math.round(x.l5Pct * 100) }));
  const deepEquipment = [...ds.depth]
    .filter(([item]) => ds.items[item].type === TYPE_EQUIPMENT)
    .sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1])
    .slice(0, 5)
    .map(([item, [steps, raw]]) => ({ item, steps, raw }));
  const unusedMaterials = ds.items.filter((it, i) => it.type === TYPE_MATERIAL && ix.uses[i] === 0).length;
  return { levelGate, lateIngredients, deepEquipment, unusedMaterials, noRecipe: ds.unused.length };
}
