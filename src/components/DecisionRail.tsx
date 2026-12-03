import type { ReactNode } from 'react';
import type { Decisions } from '../lib/decisions';
import type { Dataset } from '../types';
import { Panel } from './Panel';

interface Props {
  ds: Dataset;
  decisions: Decisions;
  onFacility: (facility: number) => void;
  onItem: (item: number, panelId: string) => void;
  onUnused: () => void;
}

function Card({ n, title, action, children }: { n: number; title: string; action: ReactNode; children: ReactNode }) {
  return (
    <div className="cand" style={{ flex: 'none' }}>
      <h3>
        <span className="qb" style={{ marginRight: 6 }}>
          {n}
        </span>
        {title}
      </h3>
      <ul>{children}</ul>
      {action}
    </div>
  );
}

/** Q5: which crafting conditions to review first, each with its evidence. */
export function DecisionRail({ ds, decisions: d, onFacility, onItem, onUnused }: Props) {
  const name = (i: number) => ds.items[i].en;
  return (
    <Panel
      id="pE"
      tag="Q5"
      title="Which conditions to review first"
      why="A side rail keeps decisions visible while you explore. Each card names a condition to review, shows the evidence, and jumps to the panel behind the numbers. These are starting points, not automatic fixes."
    >
      <div className="col">
        <Card
          n={1}
          title="Facilities with a big level gate"
          action={
            <button type="button" className="chip" onClick={() => onFacility(d.levelGate[0]?.facility ?? -1)}>
              Show in grid
            </button>
          }
        >
          {d.levelGate.length ? (
            d.levelGate.map((g) => (
              <li key={g.facility}>
                <b>{ds.facilities[g.facility].name}</b>: {g.lockedPct}% of recipes are behind L5 · about {g.crafts} crafts for L4→L5
              </li>
            ))
          ) : (
            <li>None</li>
          )}
        </Card>
        <Card
          n={2}
          title="Ingredients barely used before L5"
          action={
            d.lateIngredients[0] && (
              <button type="button" className="chip" onClick={() => onItem(d.lateIngredients[0].item, 'pC')}>
                Show connections
              </button>
            )
          }
        >
          {d.lateIngredients.map((x) => (
            <li key={x.item}>
              <b>{name(x.item)}</b>: {x.l5Pct}% of its {x.uses} recipes are at L5
            </li>
          ))}
        </Card>
        <Card
          n={3}
          title="Equipment with deep crafting paths"
          action={
            d.deepEquipment[0] && (
              <button type="button" className="chip" onClick={() => onItem(d.deepEquipment[0].item, 'pD')}>
                Show path
              </button>
            )
          }
        >
          {d.deepEquipment.map((x) => (
            <li key={x.item}>
              <b>{name(x.item)}</b>: {x.steps} steps · {x.raw} raw materials
            </li>
          ))}
        </Card>
        <Card
          n={4}
          title="Unused items"
          action={
            <button type="button" className="chip" onClick={onUnused}>
              Show list
            </button>
          }
        >
          <li>
            <b>{d.noRecipe}</b> items appear in no recipe
          </li>
          <li>
            <b>{d.unusedMaterials}</b> material-type items are never used as ingredients
          </li>
        </Card>
      </div>
    </Panel>
  );
}
