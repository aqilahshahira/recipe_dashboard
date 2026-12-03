#!/usr/bin/env python3
"""Rebuild public/data/akkadia.json from the Akkadia Recipes CSV export.

Usage:  python3 scripts/build_data.py "path/to/Akkadia Recipes" [output.json]
Needs:  pandas, pillow

The JSON is compact on purpose (tuples, not objects): see src/types.ts for the shape.
"""
import base64
import io
import json
import sys
from collections import defaultdict
from pathlib import Path

import pandas as pd
from PIL import Image

# Processing facilities in display order, with English names (the CSV only has keys).
FACILITIES = [
    ("furnace", "Furnace"),
    ("crafting_table", "Equipment Workbench"),
    ("enhancement_table", "Enhancement Table"),
    ("anvil", "Anvil"),
    ("synthesis_table", "Synthesis Table"),
    ("brewing_stand", "Brewing Stand"),
    ("utility_workbench", "Utility Workbench"),
]
ICON_SIZE = 32


def read(root: Path, name: str) -> pd.DataFrame:
    return pd.read_csv(root / "Tables" / f"{name}.csv", encoding="utf-8-sig")


def icon_data_uri(root: Path, path) -> str:
    if not isinstance(path, str):
        return ""
    im = Image.open(root / path).convert("RGBA")
    im.thumbnail((ICON_SIZE, ICON_SIZE))
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def main(root: Path, out: Path) -> None:
    recipes, inputs, outputs, items = (read(root, n) for n in ("recipes", "recipe_inputs", "recipe_outputs", "items"))
    levels = read(root, "facility_levels")

    inputs = inputs[~inputs.is_empty].copy()
    inputs["item_id"] = inputs.item_id.astype(int)
    used = set(inputs.item_id) | set(outputs.item_id)
    ids = sorted(used)
    index = {item_id: n for n, item_id in enumerate(ids)}
    by_id = items.set_index("item_id")
    types = sorted(items.item_type.dropna().unique())
    facility_index = {key: n for n, (key, _) in enumerate(FACILITIES)}
    classes = sorted(recipes.recipe_class.unique())

    item_rows = [
        [
            str(by_id.loc[i, "name_ko"]),
            str(by_id.loc[i, "name_en"]),
            icon_data_uri(root, by_id.loc[i, "icon_path"]),
            types.index(by_id.loc[i, "item_type"]),
        ]
        for i in ids
    ]
    in_groups = inputs.groupby("recipe_id")
    out_groups = outputs.groupby("recipe_id")
    qty_by_recipe = inputs.groupby("recipe_id").quantity.sum()

    recipe_rows = []
    for r in recipes.itertuples():
        merged: dict[int, int] = {}
        if r.recipe_id in in_groups.groups:
            for x in in_groups.get_group(r.recipe_id).itertuples():
                merged[index[x.item_id]] = merged.get(index[x.item_id], 0) + int(x.quantity)
        outs = (
            [index[x.item_id] for x in out_groups.get_group(r.recipe_id).itertuples()]
            if r.recipe_id in out_groups.groups
            else []
        )
        recipe_rows.append(
            [
                facility_index[r.facility_type],
                int(r.required_facility_level),
                classes.index(r.recipe_class),
                [[k, v] for k, v in merged.items()],
                outs,
                int(r.facility_experience),
                int(qty_by_recipe.get(r.recipe_id, 0)),
                r.recipe_id,
            ]
        )

    thresholds = [
        [int(v) for v in levels[levels.facilityType == key].sort_values("level").requiredCumulativeExperience]
        for key, _ in FACILITIES
    ]
    unused = [
        [str(x.name_ko), str(x.name_en), types.index(x.item_type)]
        for x in items.itertuples()
        if x.item_id not in used
    ]

    # Crafting depth on the easiest route. Recipes that return the item they consume
    # (repair / enhance) are ignored, and the walk skips items already on the current branch.
    ing_by_recipe = inputs.groupby("recipe_id").item_id.apply(set).to_dict()
    out_by_recipe = outputs.groupby("recipe_id").item_id.apply(set).to_dict()
    made_by = defaultdict(list)
    for rid, outs in out_by_recipe.items():
        if rid in ing_by_recipe:
            for o in outs:
                if o not in ing_by_recipe[rid]:
                    made_by[o].append(ing_by_recipe[rid])
    sys.setrecursionlimit(10000)
    memo: dict = {}

    def depth(x, branch=()):
        if x in memo:
            return memo[x]
        if x in branch or x not in made_by:
            return (0, frozenset([x]) if x not in made_by else frozenset())
        best = None
        for ings in made_by[x]:
            d, raw = 0, set()
            for y in ings:
                dy, ry = depth(y, branch + (x,))
                d = max(d, dy)
                raw |= ry
            cand = (d + 1, frozenset(raw))
            if best is None or (cand[0], len(cand[1])) < (best[0], len(best[1])):
                best = cand
        memo[x] = best
        return best

    dp = {str(index[x]): [depth(x)[0], len(depth(x)[1])] for x in made_by if x in index}

    data = {
        "f": [[k, n] for k, n in FACILITIES],
        "ty": types,
        "cls": classes,
        "it": item_rows,
        "r": recipe_rows,
        "un": unused,
        "dp": dp,
        "th": thresholds,
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{out}: {len(recipe_rows)} recipes, {len(item_rows)} items, {len(unused)} items in no recipe, "
          f"{out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    default_out = Path(__file__).resolve().parent.parent / "public" / "data" / "akkadia.json"
    main(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else default_out)
