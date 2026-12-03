import type { KeyboardEvent } from 'react';
import type { NetworkData } from '../../lib/network';
import type { Dataset } from '../../types';

interface Props {
  ds: Dataset;
  net: NetworkData;
  limit: number;
  onSelect: (item: number) => void;
}

const CENTER_X = 330;
const stroke = (count: number) => 1 + Math.min(5, count / 8);

/** One item in the middle, the ingredients that make it on the left, what it feeds on the right. */
export function NetworkSvg({ ds, net, limit, onSelect }: Props) {
  const left = net.inflow.slice(0, limit);
  const right = net.outflow.slice(0, limit);
  const height = Math.max(left.length, right.length, 3) * 36 + 20;
  const cy = height / 2;
  const place = (arr: [number, number][], x: number) =>
    arr.map(([item, count], n) => ({
      item,
      count,
      x,
      y: arr.length === 1 ? cy : 20 + n * ((height - 40) / (arr.length - 1)),
    }));
  const L = place(left, 70);
  const R = place(right, 600);
  const target = ds.items[net.target].en;

  const node = (p: (typeof L)[number], side: -1 | 1) => {
    const item = ds.items[p.item];
    const press = () => onSelect(p.item);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        press();
      }
    };
    return (
      <g
        key={`${side}-${p.item}`}
        style={{ cursor: 'pointer' }}
        tabIndex={0}
        role="button"
        aria-label={`${item.en}, ${p.count} recipes`}
        onClick={press}
        onKeyDown={key}
      >
        <title>{`${item.en} · ${p.count} recipes`}</title>
        {item.icon ? (
          <image href={item.icon} x={p.x - 13} y={p.y - 13} width={26} height={26} />
        ) : (
          <circle cx={p.x} cy={p.y} r={11} fill="var(--bar)" />
        )}
        <text x={side < 0 ? p.x - 19 : p.x + 19} y={p.y + 4} textAnchor={side < 0 ? 'end' : 'start'}>
          {`${item.en.slice(0, 14)} (${p.count})`}
        </text>
      </g>
    );
  };

  return (
    <svg
      viewBox={`-70 0 810 ${height}`}
      style={{ minWidth: 660, width: '100%', height }}
      role="img"
      aria-label={`${target} dependency network`}
    >
      {L.map((p) => (
        <line key={`l${p.item}`} x1={p.x} y1={p.y} x2={CENTER_X} y2={cy} stroke="var(--bar)" strokeOpacity={0.6} strokeWidth={stroke(p.count)} />
      ))}
      {R.map((p) => (
        <line key={`r${p.item}`} x1={CENTER_X} y1={cy} x2={p.x} y2={p.y} stroke="var(--bar)" strokeOpacity={0.6} strokeWidth={stroke(p.count)} />
      ))}
      <circle cx={CENTER_X} cy={cy} r={30} fill="var(--sel)" />
      <text x={CENTER_X} y={cy + 4} textAnchor="middle" style={{ fill: 'var(--selink)', stroke: 'none', fontWeight: 700 }}>
        {target.slice(0, 8)}
      </text>
      {L.map((p) => node(p, -1))}
      {R.map((p) => node(p, 1))}
    </svg>
  );
}
