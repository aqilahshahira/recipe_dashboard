import type { KeyboardEvent } from 'react';
import { PALETTE } from '../../constants';
import type { FlowLayout } from '../../lib/flow';
import type { Dataset } from '../../types';

interface Props {
  ds: Dataset;
  flow: FlowLayout;
  onSelect: (item: number) => void;
}

/** Recipes flowing from main ingredient → facility → level (an alluvial diagram). */
export function FlowSvg({ ds, flow, onSelect }: Props) {
  const color = (rank: number | null) => (rank === null ? 'var(--bar)' : PALETTE[rank % PALETTE.length]);
  const label = (n: FlowLayout['nodes'][number]) =>
    n.col === 0 ? (n.key < 0 ? 'Other ingredients' : ds.items[n.key].en) : n.col === 1 ? ds.facilities[n.key].name : `L${n.key}`;
  return (
    <svg
      viewBox={`0 0 800 ${flow.height}`}
      style={{ minWidth: 660, width: '100%', height: flow.height }}
      role="img"
      aria-label="Recipe flow from ingredient to facility to level"
    >
      {flow.links.map((l, i) => (
        <path key={i} d={l.d} fill="none" stroke={color(l.ingredientRank)} strokeOpacity={0.4} strokeWidth={l.width}>
          <title>{`${l.count} recipes`}</title>
        </path>
      ))}
      {flow.nodes.map((n) => {
        const x = flow.columnX[n.col];
        const h = Math.max(2, n.h);
        const clickable = n.col === 0 && n.key >= 0;
        const rank = n.col === 0 ? flow.topIngredients.indexOf(n.key) : -1;
        const press = () => onSelect(n.key);
        const key = (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            press();
          }
        };
        return (
          <g
            key={`${n.col}-${n.key}`}
            {...(clickable ? { style: { cursor: 'pointer' }, tabIndex: 0, role: 'button', onClick: press, onKeyDown: key } : {})}
          >
            <rect x={x} y={n.y} width={flow.nodeWidth} height={h} fill={n.col === 0 ? color(rank < 0 ? null : rank) : 'var(--sel)'} />
            <text
              x={n.col === 0 ? x - 6 : x + flow.nodeWidth + 6}
              y={n.y + h / 2 + 4}
              textAnchor={n.col === 0 ? 'end' : 'start'}
            >
              {`${label(n)} (${n.count})`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
