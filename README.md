# AKKADIA Crafting Growth Explorer

A one-page dashboard for game system and progression designers. It answers five questions
about a crafting catalog and shows where progression may get stuck.

| Tag | Question | Panel |
|---|---|---|
| Q1 | Where is the gap between designed and used recipes largest? | `DesignedUsedPanel` |
| Q2 · Q3 | Which ingredients are used often and connect to many items? | `IngredientPanel`, `ConnectionsPanel` |
| Q4 | Which equipment has the more complex crafting path? | `EquipmentPanel` |
| Q5 | Which crafting conditions should we review first, and what evidence supports that? | `DecisionRail` |

A filter bar (facility, level, item) controls every panel. Pressing a grid cell, a ranking row or a network node
selects it everywhere.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm test           # 12 tests: data logic and the main interactions
```

Needs Node 18+.

## Data

The app loads `public/data/akkadia.json` at runtime (3,701 recipes, 1,536 recipe items, 7 facilities, about 4 MB
including 32 px icons). To rebuild it from the CSV export:

```bash
pip install pandas pillow
npm run data -- "path/to/Akkadia Recipes"
```

The script reproduces the shipped file exactly. The JSON uses compact tuples; their shape is documented in
`src/types.ts`.

### Limits to keep in mind

- The catalog is a list of **designed** recipes. It has no record of what players crafted, so Q1 shows a structural
  stand-in: a recipe counts as "used" when its output feeds another recipe. The panel says so on screen.
- To switch Q1 to real usage, load a craft log with the **Load craft log CSV** button. Columns: `recipe_id,count`
  (or one row per craft, with only `recipe_id`).
- Crafting paths take the easiest route and treat items with no recipe as raw materials. The data does not say how
  raw items are obtained.
- Repair and enhance recipes are included in recipe counts, which raises the count of some ingredients.
- Facility names in English are set in `scripts/build_data.py`; the CSV only has keys.

## Structure

```
src/
  App.tsx                  state, layout, panel wiring
  types.ts                 raw JSON shape, domain types, UI state
  constants.ts             palette, type names, usage spectrum buckets
  lib/
    dataset.ts             load + parse JSON, build indexes (uses, products, progression)
    select.ts              filtering, counts, "used" definition, craft-log parsing
    network.ts             one item's inflow / outflow
    flow.ts                ingredient → facility → level flow layout
    path.ts                crafting path (loop-safe)
    decisions.ts           the four review cards
  components/              one file per panel; charts/ holds the two SVG charts
  styles.css               design tokens (light and dark) and component styles
  test/                    vitest + Testing Library
scripts/build_data.py      CSV → JSON
```

## Design rules the code follows

- Every panel has one job and is tagged with the question it answers.
- If two views show the same information, only one exists. The `why` line on each panel says why.
- Colors keep one meaning: green = selected or used, gray = baseline, orange = unused or dead end, blue = counts.
- Wording says "candidate" and "review", never "problem" or "fix": the data shows design structure and does not
  prove that players struggle.
