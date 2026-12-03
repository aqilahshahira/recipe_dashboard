import { useMemo } from 'react';
import { TYPE_EQUIPMENT } from '../constants';
import { craftingPath } from '../lib/path';
import { filterRecipes } from '../lib/select';
import type { Dataset, Indexes, UiState } from '../types';
import { BarRow } from './BarRow';
import { ItemIcon } from './ItemIcon';
import { Panel } from './Panel';

interface Props {
  ds: Dataset;
  ix: Indexes;
  ui: UiState;
  onItem: (item: number) => void;
}

/** Q4: which equipment is complex to craft — a ranking plus the path of the selected item. */
export function EquipmentPanel({ ds, ix, ui, onItem }: Props) {
  const equipment = useMemo(() => {
    const made = new Set<number>();
    for (const r of filterRecipes(ds.recipes, ui)) r.outputs.forEach((o) => made.add(o));
    return [...made]
      .filter((k) => ds.items[k].type === TYPE_EQUIPMENT && ds.depth.has(k))
      .sort((a, b) => {
        const da = ds.depth.get(a)!;
        const db = ds.depth.get(b)!;
        return db[0] - da[0] || db[1] - da[1];
      });
  }, [ds, ui.facility, ui.level]);
  const target = ui.item !== null && equipment.includes(ui.item) ? ui.item : (equipment[0] ?? null);
  const rows = useMemo(() => (target === null ? [] : craftingPath(target, ds, ix)), [target, ds, ix]);

  return (
    <Panel
      id="pD"
      tag="Q4"
      title="Which equipment is complex to craft"
      why="The ranking says which equipment to open; the path shows why it is complex. A step histogram was dropped because the ranking already shows the spread."
    >
      <div className="row">
        <div style={{ flex: '1 1 280px' }}>
          <div className="sub" style={{ marginBottom: 4 }}>
            Steps on the easiest route · raw material types · {equipment.length} equipment items
          </div>
          {equipment.length ? (
            equipment.slice(0, 8).map((k) => {
              const [steps, raw] = ds.depth.get(k)!;
              return (
                <BarRow
                  key={k}
                  label={ds.items[k].en}
                  icon={<ItemIcon item={ds.items[k]} />}
                  selected={target === k}
                  segments={[{ value: steps, color: 'var(--blue)' }]}
                  max={7}
                  count={`${steps} steps · ${raw} raw`}
                  onPress={() => onItem(k)}
                />
              );
            })
          ) : (
            <div className="sub">No equipment matches.</div>
          )}
        </div>
        <div style={{ flex: '1 1 340px' }}>
          <h3>Crafting path: {target !== null ? ds.items[target].en : '-'}</h3>
          <div className="sub">Indentation shows the step. Gray tag: “raw” = no recipe, “base” = only reverse recipes.</div>
          <div style={{ marginTop: 6 }}>
            {rows.map((row, i) => (
              <div key={i} className="tr" style={{ paddingLeft: row.depth * 16 }}>
                <ItemIcon item={ds.items[row.item]} size={20} />
                <span>{ds.items[row.item].en}</span>
                <span className="sub">
                  ×{row.qty}
                  {row.info ? ` · ${row.info}` : ''}
                </span>
                {row.stop && (
                  <span className="tag" style={{ background: 'var(--bg)', color: 'var(--sub)' }}>
                    {row.reverseOnly ? 'base' : 'raw'}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
}
