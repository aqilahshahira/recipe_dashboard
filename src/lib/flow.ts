import type { Recipe } from '../types';
import { ingredientCounts, topN } from './select';

export interface FlowNode {
  col: 0 | 1 | 2;
  /** col 0: item index (-1 = other ingredients); col 1: facility index; col 2: level */
  key: number;
  y: number;
  h: number;
  count: number;
}
export interface FlowLink {
  d: string;
  width: number;
  count: number;
  /** index into the top-ingredient list, or null for a neutral link */
  ingredientRank: number | null;
}
export interface FlowLayout {
  height: number;
  columnX: [number, number, number];
  nodeWidth: number;
  nodes: FlowNode[];
  links: FlowLink[];
  topIngredients: number[];
}

const HEIGHT = 380;
const GAP = 8;
const COLUMN_X: [number, number, number] = [190, 430, 660];
const NODE_W = 12;

const bump = (m: Map<number, number>, k: number) => m.set(k, (m.get(k) ?? 0) + 1);
const bumpS = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);

/**
 * Every recipe flows main ingredient → facility → level exactly once.
 * The main ingredient is the most-used of the top 8 found in the recipe, else "other".
 */
export function computeFlow(recipes: Recipe[], topCount = 8): FlowLayout | null {
  if (!recipes.length) return null;
  const top = topN(ingredientCounts(recipes), topCount).map(([k]) => k);
  const ingFac = new Map<string, number>();
  const facLvl = new Map<string, number>();
  const c0 = new Map<number, number>();
  const c1 = new Map<number, number>();
  const c2 = new Map<number, number>();
  for (const r of recipes) {
    const main = top.find((t) => r.inputs.some(([k]) => k === t)) ?? -1;
    bumpS(ingFac, `${main}|${r.facility}`);
    bumpS(facLvl, `${r.facility}|${r.level}`);
    bump(c0, main);
    bump(c1, r.facility);
    bump(c2, r.level);
  }
  const n0 = [...top, -1].filter((k) => c0.has(k));
  const n1 = [...c1.keys()].sort((a, b) => a - b);
  const n2 = [1, 2, 3, 4, 5].filter((l) => c2.has(l));
  const scale = (HEIGHT - GAP * 9) / recipes.length;

  interface Slot {
    y: number;
    out: number;
    inn: number;
  }
  const slots = new Map<string, Slot>();
  const nodes: FlowNode[] = [];
  const lay = (keys: number[], counts: Map<number, number>, col: 0 | 1 | 2) => {
    let y = 0;
    for (const key of keys) {
      const count = counts.get(key) ?? 0;
      const h = count * scale;
      slots.set(`${col}_${key}`, { y, out: 0, inn: 0 });
      nodes.push({ col, key, y, h, count });
      y += h + GAP;
    }
  };
  lay(n0, c0, 0);
  lay(n1, c1, 1);
  lay(n2, c2, 2);

  const links: FlowLink[] = [];
  const link = (a: number, ca: 0 | 1, b: number, cb: 1 | 2, count: number, rank: number | null) => {
    const p = slots.get(`${ca}_${a}`)!;
    const q = slots.get(`${cb}_${b}`)!;
    const h = count * scale;
    const y0 = p.y + p.out + h / 2;
    const y1 = q.y + q.inn + h / 2;
    p.out += h;
    q.inn += h;
    const x0 = COLUMN_X[ca] + NODE_W;
    const x1 = COLUMN_X[cb];
    const xm = (x0 + x1) / 2;
    links.push({
      d: `M${x0},${y0} C${xm},${y0} ${xm},${y1} ${x1},${y1}`,
      width: Math.max(0.6, h),
      count,
      ingredientRank: rank,
    });
  };
  const parse = (m: Map<string, number>) =>
    [...m].map(([k, v]) => {
      const [a, b] = k.split('|').map(Number);
      return [a, b, v] as [number, number, number];
    });
  parse(ingFac)
    .sort((a, b) => n0.indexOf(a[0]) - n0.indexOf(b[0]) || n1.indexOf(a[1]) - n1.indexOf(b[1]))
    .forEach(([a, b, v]) => link(a, 0, b, 1, v, a < 0 ? null : top.indexOf(a)));
  parse(facLvl)
    .sort((a, b) => n1.indexOf(a[0]) - n1.indexOf(b[0]) || n2.indexOf(a[1]) - n2.indexOf(b[1]))
    .forEach(([a, b, v]) => link(a, 1, b, 2, v, null));

  return { height: HEIGHT, columnX: COLUMN_X, nodeWidth: NODE_W, nodes, links, topIngredients: top };
}
