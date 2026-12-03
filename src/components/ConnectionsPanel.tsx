import { useMemo } from 'react';
import { NETWORK_LIMITS } from '../constants';
import { computeFlow } from '../lib/flow';
import { buildNetwork } from '../lib/network';
import { filterRecipes, ingredientCounts, topN } from '../lib/select';
import type { ConnectionView, Dataset, UiState } from '../types';
import { FlowSvg } from './charts/FlowSvg';
import { NetworkSvg } from './charts/NetworkSvg';
import { Panel } from './Panel';

interface Props {
  ds: Dataset;
  ui: UiState;
  onView: (v: ConnectionView) => void;
  onLimit: (n: number) => void;
  onItem: (item: number) => void;
}

/** Q2 · Q3: how ingredients connect — one item in detail, or everything at once. */
export function ConnectionsPanel({ ds, ui, onView, onLimit, onItem }: Props) {
  const recipes = useMemo(() => filterRecipes(ds.recipes, ui), [ds, ui.facility, ui.level]);
  const fallback = useMemo(() => topN(ingredientCounts(recipes), 1)[0]?.[0] ?? null, [recipes]);
  const target = ui.item ?? fallback;
  const net = useMemo(() => (target === null ? null : buildNetwork(target, recipes)), [target, recipes]);
  const flow = useMemo(() => (ui.view === 'flow' ? computeFlow(recipes) : null), [ui.view, recipes]);
  const hidden = net ? [Math.max(0, net.inflow.length - ui.networkLimit), Math.max(0, net.outflow.length - ui.networkLimit)] : [0, 0];

  return (
    <Panel
      id="pC"
      tag="Q2 · Q3"
      title="How ingredients connect"
      why="The network shows one item in detail; the flow shows everything at once. One view at a time avoids drawing the same links twice."
    >
      <span className="seg" role="group" aria-label="Connection view">
        <button type="button" aria-pressed={ui.view === 'item'} onClick={() => onView('item')}>
          Selected item: {target !== null ? ds.items[target].en.slice(0, 18) : '-'}
        </button>
        <button type="button" aria-pressed={ui.view === 'flow'} onClick={() => onView('flow')}>
          Overall flow
        </button>
      </span>
      {ui.view === 'item' && net ? (
        <>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '6px 0' }}>
            <label className="sub" htmlFor="network-limit">
              Items shown
            </label>
            <select id="network-limit" style={{ width: 'auto' }} value={ui.networkLimit} onChange={(e) => onLimit(Number(e.target.value))}>
              {NETWORK_LIMITS.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <NetworkSvg ds={ds} net={net} limit={ui.networkLimit} onSelect={onItem} />
          </div>
          <div className="sub">
            Used as ingredient in {net.asIngredient} recipes · produced by {net.asProduct} recipes · hidden links: {hidden[0]} left,{' '}
            {hidden[1]} right (raise “Items shown” to see more)
          </div>
        </>
      ) : ui.view === 'flow' ? (
        <>
          <div className="sub" style={{ margin: '6px 0' }}>
            Follows {recipes.length.toLocaleString()} recipes from main ingredient → facility → level. Press an ingredient node to select it.
          </div>
          <div style={{ overflowX: 'auto' }}>
            {flow ? <FlowSvg ds={ds} flow={flow} onSelect={onItem} /> : <div className="sub">No recipes match.</div>}
          </div>
        </>
      ) : (
        <div className="sub">No recipes match.</div>
      )}
    </Panel>
  );
}
