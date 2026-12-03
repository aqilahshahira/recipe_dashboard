import { useMemo } from 'react';
import { SPECTRUM, TYPE_NAMES } from '../constants';
import { filterRecipes, ingredientCounts, productCounts, topN } from '../lib/select';
import type { Dataset, Measure, UiState } from '../types';
import { BarRow } from './BarRow';
import { ItemIcon } from './ItemIcon';
import { Panel } from './Panel';

interface Props {
  ds: Dataset;
  ui: UiState;
  onMeasure: (m: Measure) => void;
  onItem: (item: number) => void;
  onShowUnused: (open: boolean) => void;
}

/** Q2 · Q3: which ingredients matter most — one ranking with a switchable measure. */
export function IngredientPanel({ ds, ui, onMeasure, onItem, onShowUnused }: Props) {
  const { top, spectrum, seen } = useMemo(() => {
    const cur = filterRecipes(ds.recipes, ui);
    const counts = ingredientCounts(cur);
    const seen = new Set<number>();
    for (const r of cur) {
      r.inputs.forEach(([k]) => seen.add(k));
      r.outputs.forEach((o) => seen.add(o));
    }
    const spectrum = SPECTRUM.map(() => 0);
    seen.forEach((k) => {
      const c = counts.get(k) ?? 0;
      const i = SPECTRUM.findIndex((b) => c >= b.min && c <= b.max);
      if (i >= 0) spectrum[i]++;
    });
    const top = topN(ui.measure === 'recipes' ? counts : productCounts(cur), 10);
    return { top, spectrum, seen: Math.max(1, seen.size) };
  }, [ds, ui.facility, ui.level, ui.measure]);

  const unusedByType = useMemo(
    () => TYPE_NAMES.map((name, i) => ({ name, items: ds.unused.filter((x) => x.type === i) })).filter((g) => g.items.length),
    [ds],
  );
  const max = top.length ? top[0][1] : 1;

  return (
    <Panel
      id="pB"
      tag="Q2 · Q3"
      title="Which ingredients matter most"
      why="“Used by many recipes” and “linked to many items” answer the same question, so there is one list and a switch for the measure."
    >
      <div style={{ display: 'flex', height: 22, borderRadius: 4, overflow: 'hidden' }}>
        {spectrum.map((c, i) => (
          <span
            key={i}
            title={`${SPECTRUM[i].label}: ${c} items`}
            style={{ width: `${(c / seen) * 100}%`, background: SPECTRUM[i].color }}
          />
        ))}
      </div>
      <div className="leg" style={{ margin: '6px 0' }}>
        {spectrum.map((c, i) => (
          <span key={i}>
            <i style={{ background: SPECTRUM[i].color }} />
            {SPECTRUM[i].label} · {c.toLocaleString()}
          </span>
        ))}
      </div>
      <details open={ui.showUnused} onToggle={(e) => onShowUnused(e.currentTarget.open)}>
        <summary>
          <b>{ds.unused.length} items appear in no recipe at all</b>
        </summary>
        <div className="sub">{unusedByType.map((g) => `${g.name} ${g.items.length}`).join(' · ')}</div>
        {unusedByType.map((g) => (
          <div key={g.name} style={{ marginTop: 4 }}>
            <b style={{ fontSize: 12 }}>{g.name}</b>
            <div className="sub">
              {g.items.slice(0, 30).map((x) => x.en).join(', ')}
              {g.items.length > 30 ? ` and ${g.items.length - 30} more` : ''}
            </div>
          </div>
        ))}
      </details>
      <div style={{ margin: '10px 0 6px' }}>
        <span className="seg" role="group" aria-label="Measure">
          <button type="button" aria-pressed={ui.measure === 'recipes'} onClick={() => onMeasure('recipes')}>
            Recipes using it
          </button>
          <button type="button" aria-pressed={ui.measure === 'products'} onClick={() => onMeasure('products')}>
            Distinct products
          </button>
        </span>
      </div>
      {top.length ? (
        top.map(([k, v]) => (
          <BarRow
            key={k}
            label={ds.items[k].en}
            icon={<ItemIcon item={ds.items[k]} />}
            selected={ui.item === k}
            segments={[{ value: v, color: 'var(--blue)' }]}
            max={max}
            count={v}
            onPress={() => onItem(k)}
          />
        ))
      ) : (
        <div className="sub">No recipes match.</div>
      )}
    </Panel>
  );
}
