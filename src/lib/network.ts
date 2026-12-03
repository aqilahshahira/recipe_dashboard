import type { Recipe } from '../types';

export interface NetworkData {
  target: number;
  /** ingredients that make the target, with recipe counts, sorted */
  inflow: [number, number][];
  /** products the target feeds, with recipe counts, sorted */
  outflow: [number, number][];
  /** recipes that use the target as an ingredient */
  asIngredient: number;
  /** recipes that produce the target */
  asProduct: number;
}

const sortDesc = (m: Map<number, number>) => [...m].sort((a, b) => b[1] - a[1]);

export function buildNetwork(target: number, recipes: Recipe[]): NetworkData {
  const inflow = new Map<number, number>();
  const outflow = new Map<number, number>();
  let asIngredient = 0;
  let asProduct = 0;
  for (const r of recipes) {
    const isIn = r.inputs.some(([k]) => k === target);
    const isOut = r.outputs.includes(target);
    if (isOut) {
      asProduct++;
      for (const [k] of r.inputs) if (k !== target) inflow.set(k, (inflow.get(k) ?? 0) + 1);
    }
    if (isIn) {
      asIngredient++;
      for (const k of r.outputs) if (k !== target) outflow.set(k, (outflow.get(k) ?? 0) + 1);
    }
  }
  return { target, inflow: sortDesc(inflow), outflow: sortDesc(outflow), asIngredient, asProduct };
}
