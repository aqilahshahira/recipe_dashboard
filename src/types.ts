/** Tuple shapes exactly as stored in public/data/akkadia.json (compact on purpose: ~3,700 recipes). */
export type RawItem = [ko: string, en: string, icon: string, type: number];
export type RawRecipe = [
  facility: number,
  level: number,
  recipeClass: number,
  inputs: [item: number, qty: number][],
  outputs: number[],
  facilityXp: number,
  totalInputQty: number,
  recipeId: string,
];
export interface RawDataset {
  /** [facility key, English name] */
  f: [string, string][];
  /** item type names, indexed by RawItem[3] */
  ty: string[];
  cls: string[];
  it: RawItem[];
  r: RawRecipe[];
  /** items that appear in no recipe: [ko, en, type] */
  un: [string, string, number][];
  /** craftable item index -> [crafting steps on the easiest route, raw material types] */
  dp: Record<string, [number, number]>;
  /** cumulative XP needed per facility level (index 0 = level 1) */
  th: number[][];
}

export interface Item {
  ko: string;
  en: string;
  icon: string;
  type: number;
}
export interface Recipe {
  idx: number;
  id: string;
  facility: number;
  level: number;
  inputs: [item: number, qty: number][];
  outputs: number[];
  xp: number;
  qty: number;
}
export interface Facility {
  key: string;
  name: string;
}
export interface Dataset {
  facilities: Facility[];
  items: Item[];
  recipes: Recipe[];
  unused: { ko: string; en: string; type: number }[];
  depth: Map<number, [steps: number, raw: number]>;
  thresholds: number[][];
}

export interface FacilityProgress {
  /** recipes per level L1..L5 */
  counts: number[];
  /** cumulative % of the facility's recipes unlocked at each level */
  unlockedPct: number[];
  /** estimated crafts to reach the next level (L1→L2 … L4→L5) */
  craftsToNext: (number | null)[];
}
export interface Indexes {
  /** recipes using the item as an ingredient */
  uses: number[];
  /** recipes at level 5 using the item as an ingredient */
  level5Uses: number[];
  /** distinct other items each item feeds into */
  products: Set<number>[];
  /** recipes that make the item (excluding recipes that also consume it) */
  producedBy: number[][];
  /** distinct ingredient → product links */
  edges: number;
  progression: FacilityProgress[];
}

export type Measure = 'recipes' | 'products';
export type ConnectionView = 'item' | 'flow';

export interface UiState {
  /** -1 = all facilities */
  facility: number;
  /** 0 = all levels */
  level: number;
  item: number | null;
  networkLimit: number;
  /** recipe index -> times crafted, when a craft log has been loaded */
  craftLog: Record<number, number> | null;
  measure: Measure;
  view: ConnectionView;
  showUnused: boolean;
}
