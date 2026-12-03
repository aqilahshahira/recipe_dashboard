import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildIndexes, parseDataset } from '../lib/dataset';
import { computeFlow } from '../lib/flow';
import { craftingPath } from '../lib/path';
import { isUsed, parseCraftLog } from '../lib/select';
import type { RawDataset } from '../types';

const ds = parseDataset(JSON.parse(readFileSync('public/data/akkadia.json', 'utf8')) as RawDataset);
const ix = buildIndexes(ds);

describe('dataset', () => {
  it('has the expected catalog size', () => {
    expect(ds.recipes).toHaveLength(3701);
    expect(ds.items).toHaveLength(1536);
    expect(ds.facilities).toHaveLength(7);
    expect(ix.edges).toBe(7015);
  });
});

describe('computeFlow', () => {
  it('sends every recipe through the flow exactly once', () => {
    const flow = computeFlow(ds.recipes)!;
    for (const col of [0, 1, 2] as const) {
      const total = flow.nodes.filter((n) => n.col === col).reduce((a, n) => a + n.count, 0);
      expect(total).toBe(ds.recipes.length);
    }
  });
  it('returns null when there are no recipes', () => {
    expect(computeFlow([])).toBeNull();
  });
});

describe('craftingPath', () => {
  it('never repeats an item on the same branch (no ingot ↔ block loops)', () => {
    const deepest = [...ds.depth].sort((a, b) => b[1][0] - a[1][0])[0][0];
    const rows = craftingPath(deepest, ds, ix);
    const branch: number[] = [];
    for (const row of rows) {
      branch.length = row.depth;
      expect(branch).not.toContain(row.item);
      branch[row.depth] = row.item;
    }
    expect(rows.length).toBeGreaterThan(1);
  });
});

describe('craft log', () => {
  const sample = ds.recipes[0];
  it('parses recipe_id,count rows and switches "used" to crafted', () => {
    const { log, matched } = parseCraftLog(`recipe_id,count\n${sample.id},3\nnot_a_recipe,9`, ds.recipes);
    expect(matched).toBe(1);
    expect(log).toEqual({ [sample.idx]: 3 });
    expect(isUsed(sample, log, ix)).toBe(true);
    expect(isUsed(ds.recipes[1], log, ix)).toBe(false);
  });
  it('counts rows when there is no count column', () => {
    const { log } = parseCraftLog(`${sample.id}\n${sample.id}`, ds.recipes);
    expect(log).toEqual({ [sample.idx]: 2 });
  });
  it('reports no match for unknown ids', () => {
    expect(parseCraftLog('recipe_id,count\nx,1', ds.recipes).log).toBeNull();
  });
});
