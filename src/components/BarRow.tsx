import type { ReactNode } from 'react';

export interface BarSegment {
  value: number;
  color: string;
}

interface BarRowProps {
  label: string;
  icon?: ReactNode;
  selected?: boolean;
  segments: BarSegment[];
  max: number;
  count: string | number;
  onPress: () => void;
}

export function BarRow({ label, icon, selected, segments, max, count, onPress }: BarRowProps) {
  return (
    <button type="button" className="bar" aria-pressed={!!selected} onClick={onPress}>
      {icon}
      <span className="lbl" title={label}>
        {label}
      </span>
      <span className="trk">
        {segments.map((s, i) => (
          <span key={i} style={{ width: `${(s.value / max) * 100}%`, background: s.color }} />
        ))}
      </span>
      <span className="n">{count}</span>
    </button>
  );
}
