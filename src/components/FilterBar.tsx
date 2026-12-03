import { useState } from 'react';
import type { Dataset, UiState } from '../types';
import { ItemIcon } from './ItemIcon';

interface FilterBarProps {
  ds: Dataset;
  ui: UiState;
  onFacility: (facility: number) => void;
  onLevel: (level: number) => void;
  onPickItem: (item: number | null) => void;
  onReset: () => void;
}

export function FilterBar({ ds, ui, onFacility, onLevel, onPickItem, onReset }: FilterBarProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const matches = q
    ? ds.items
        .map((item, i) => ({ item, i }))
        .filter(({ item }) => item.ko.toLowerCase().includes(q) || item.en.toLowerCase().includes(q))
        .slice(0, 6)
    : [];
  return (
    <div className="card" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 180px' }}>
        <b style={{ fontSize: 13 }}>Crafting facility</b>
        <select value={ui.facility} onChange={(e) => onFacility(Number(e.target.value))}>
          <option value={-1}>All facilities</option>
          {ds.facilities.map((f, i) => (
            <option key={f.key} value={i}>
              {f.name}
            </option>
          ))}
        </select>
      </label>
      <div style={{ flex: '1 1 260px' }}>
        <b style={{ fontSize: 13 }}>Facility level</b>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 6, marginTop: 4 }}>
          {[0, 1, 2, 3, 4, 5].map((l) => (
            <button key={l} type="button" className="chip" aria-pressed={ui.level === l} onClick={() => onLevel(l)}>
              {l ? `L${l}` : 'All'}
            </button>
          ))}
        </div>
      </div>
      <div style={{ flex: '1 1 240px' }}>
        <label htmlFor="item-search">
          <b style={{ fontSize: 13 }}>Select item</b>
        </label>
        <input
          id="item-search"
          type="search"
          placeholder="e.g. Iron Ingot, 철 주괴"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="res">
          {matches.map(({ item, i }) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                onPickItem(i);
                setQuery('');
              }}
            >
              <ItemIcon item={item} size={20} />
              {item.en} <span className="sub">{item.ko}</span>
            </button>
          ))}
        </div>
        <div className="sub" style={{ marginTop: 4 }}>
          {ui.item !== null ? (
            <>
              Selected: <b>{ds.items[ui.item].en}</b>{' '}
              <button type="button" className="chip" style={{ minHeight: 32 }} onClick={() => onPickItem(null)}>
                Clear
              </button>
            </>
          ) : (
            'No item selected.'
          )}
        </div>
      </div>
      <div style={{ alignSelf: 'flex-end' }}>
        <button type="button" className="chip" onClick={onReset}>
          Reset filters
        </button>
      </div>
    </div>
  );
}
