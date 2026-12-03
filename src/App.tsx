import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConnectionsPanel } from './components/ConnectionsPanel';
import { DecisionRail } from './components/DecisionRail';
import { DesignedUsedPanel } from './components/DesignedUsedPanel';
import { EquipmentPanel } from './components/EquipmentPanel';
import { FilterBar } from './components/FilterBar';
import { IngredientPanel } from './components/IngredientPanel';
import { computeDecisions } from './lib/decisions';
import { buildIndexes, loadDataset } from './lib/dataset';
import type { Dataset, Indexes, UiState } from './types';

const initialUi: UiState = {
  facility: -1,
  level: 0,
  item: null,
  networkLimit: 8,
  craftLog: null,
  measure: 'recipes',
  view: 'item',
  showUnused: false,
};

/** Briefly outlines a panel and scrolls to it, so a card in the rail points at its evidence. */
function focusPanel(id: string) {
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('flash');
    window.setTimeout(() => el.classList.remove('flash'), 1300);
    el.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  });
}

export function App() {
  const [data, setData] = useState<{ ds: Dataset; ix: Indexes } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ui, setUi] = useState<UiState>(initialUi);
  const patch = useCallback((p: Partial<UiState>) => setUi((s) => ({ ...s, ...p })), []);

  useEffect(() => {
    loadDataset()
      .then((ds) => setData({ ds, ix: buildIndexes(ds) }))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);
  const decisions = useMemo(() => (data ? computeDecisions(data.ds, data.ix) : null), [data]);

  if (error) {
    return (
      <div className="w">
        <div className="card">
          <h2>Data could not be loaded</h2>
          <p className="sub">{error}. Check that public/data/akkadia.json exists (run “npm run data” to rebuild it).</p>
        </div>
      </div>
    );
  }
  if (!data || !decisions) {
    return (
      <div className="w">
        <div className="sub">Loading recipes…</div>
      </div>
    );
  }
  const { ds, ix } = data;

  return (
    <div className="w">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
        <div>
          <h1>AKKADIA</h1>
          <div className="sub">
            One page, five questions. Each panel is tagged with the question it answers (Q1–Q5); all panels respond to the same filters.
          </div>
        </div>
        <div className="sub">
          {ds.recipes.length.toLocaleString()} recipes · {ds.items.length.toLocaleString()} items · {ix.edges.toLocaleString()} links
        </div>
      </div>

      <FilterBar
        ds={ds}
        ui={ui}
        onFacility={(facility) => patch({ facility })}
        onLevel={(level) => patch({ level })}
        onPickItem={(item) => patch({ item })}
        onReset={() => patch({ facility: -1, level: 0, item: null, showUnused: false })}
      />

      <main className="dash">
        <DesignedUsedPanel
          ds={ds}
          ix={ix}
          ui={ui}
          onCell={(facility, level) =>
            setUi((s) => (s.facility === facility && s.level === level ? { ...s, facility: -1, level: 0 } : { ...s, facility, level }))
          }
          onCraftLog={(craftLog) => patch({ craftLog })}
        />
        <IngredientPanel
          ds={ds}
          ui={ui}
          onMeasure={(measure) => patch({ measure })}
          onItem={(item) => patch({ item })}
          onShowUnused={(showUnused) => patch({ showUnused })}
        />
        <ConnectionsPanel
          ds={ds}
          ui={ui}
          onView={(view) => patch({ view })}
          onLimit={(networkLimit) => patch({ networkLimit })}
          onItem={(item) => patch({ item })}
        />
        <EquipmentPanel ds={ds} ix={ix} ui={ui} onItem={(item) => patch({ item })} />
        <DecisionRail
          ds={ds}
          decisions={decisions}
          onFacility={(facility) => {
            patch({ facility, level: 0 });
            focusPanel('pA');
          }}
          onItem={(item, panelId) => {
            patch({ item, view: 'item' });
            focusPanel(panelId);
          }}
          onUnused={() => {
            patch({ showUnused: true });
            focusPanel('pB');
          }}
        />
      </main>
    </div>
  );
}
