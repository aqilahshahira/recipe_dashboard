import type { ReactNode } from 'react';

interface PanelProps {
  id: string;
  /** which key question(s) the panel answers, e.g. "Q2 · Q3" */
  tag: string;
  title: string;
  /** one-line reason this view was chosen */
  why: string;
  children: ReactNode;
}

export function Panel({ id, tag, title, why, children }: PanelProps) {
  return (
    <section id={id} className="card">
      <div className="ph">
        <span className="qb">{tag}</span>
        <h2>{title}</h2>
      </div>
      <div className="why">{why}</div>
      {children}
    </section>
  );
}

export function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="card kpi" style={{ padding: 10 }}>
      <span className="sub">{label}</span>
      <b style={{ fontSize: 18 }}>{value}</b>
    </div>
  );
}
