"""Build data/variables.json: plain-language descriptions, notes and units for IAMPARIS variables.

Source: the common-definitions of the IAMconsortium (CC0-1.0,
https://github.com/IAMconsortium/common-definitions), in the copy kept in
iam-data-chatbot/definitions/variable. Templated names such as
"Secondary Energy|Electricity|{Electricity Source}" are expanded with the tag files (tag_*.yaml);
the tag value's description fills the placeholder in the variable's description, and its unit the
one in the unit. Only variables that exist in at least one published IAMPARIS study
(data/studies.json) are kept, so the file stays small and every entry is reachable.

    python scripts/build_variable_dictionary.py ../iam-data-chatbot/definitions/variable

Afterwards: node scripts/build_variable_embeddings.mjs
"""

import concurrent.futures
import itertools
import json
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
API = "https://api.iamparis.eu/results/distinct"


def text_of(value) -> str:
    return " ".join(str(value or "").split())


def load_tags(folder: pathlib.Path) -> dict[str, list[tuple[str, dict]]]:
    import yaml

    tags: dict[str, list[tuple[str, dict]]] = {}
    for path in sorted(folder.rglob("tag_*.yaml")):
        for block in yaml.safe_load(path.read_text(encoding="utf-8")) or []:
            for tag, values in block.items():
                for item in values or []:
                    for value, attrs in item.items():
                        attrs = attrs or {}
                        tags.setdefault(tag, []).append((value, {
                            "description": text_of(attrs.get("description")) or value,
                            "unit": attrs.get("unit"),
                        }))
    return tags


def load_variables(folder: pathlib.Path, tags) -> dict[str, dict]:
    import yaml

    variables: dict[str, dict] = {}
    for path in sorted(folder.rglob("*.yaml")):
        if path.name.startswith("tag_"):
            continue
        for block in yaml.safe_load(path.read_text(encoding="utf-8")) or []:
            for name, attrs in block.items():
                attrs = attrs or {}
                entry = {
                    "description": text_of(attrs.get("description")),
                    "notes": text_of(attrs.get("notes") or attrs.get("note")),
                    "unit": attrs.get("unit"),
                }
                placeholders = re.findall(r"\{([^}]+)\}", name)
                if not placeholders:
                    variables[name] = entry
                    continue
                if any(p not in tags for p in placeholders):
                    continue
                for combo in itertools.product(*(tags[p] for p in placeholders)):
                    expanded, own = name, dict(entry)
                    for placeholder, (value, tag) in zip(placeholders, combo):
                        slot = "{" + placeholder + "}"
                        expanded = expanded.replace(slot, value)
                        for key in ("description", "notes"):
                            own[key] = own[key].replace(slot, tag["description"])
                        # The unit of a gas or a product stands with the gas or the product.
                        if own["unit"] == slot:
                            own["unit"] = tag["unit"]
                    variables.setdefault(expanded, own)
    return variables


def clean(name: str) -> str:
    """The name as the assistant reads it: cleanVariable in apps/server/src/tools/clean.ts."""
    parts = [" ".join(part.split()) for part in name.split("|")]
    return "|".join("Residential and Commercial" if part == "Residential & Commercial" else part for part in parts)


def published(code: str) -> list[str]:
    body = json.dumps({"workspace_code": [code], "column": "variable"}).encode()
    request = urllib.request.Request(API, body, {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return [v for v in json.load(response)["data"] if v]


def iamparis_variables() -> set[str]:
    catalogue = json.loads((ROOT / "data" / "studies.json").read_text(encoding="utf-8"))
    studies = catalogue if isinstance(catalogue, list) else catalogue["studies"]
    codes = [study["code"] for study in studies if not study["code"].startswith("demo")]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        lists = list(pool.map(published, codes))
    empty = [code for code, names in zip(codes, lists) if not names]
    if empty:
        raise SystemExit(f"No variables read for {empty}. Run it again later.")
    print(f"{len(codes)} studies")
    return {clean(name) for names in lists for name in names}


def main() -> None:
    folder = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT.parent / "iam-data-chatbot" / "definitions" / "variable")
    tags = load_tags(folder)
    definitions = load_variables(folder, tags)
    # Studies write "Expenditure|government" and "Built-up Area": the same variable in other case.
    by_case = {}
    for name in definitions:
        by_case.setdefault(name.lower(), name)
    find = lambda name: definitions.get(name) or definitions.get(by_case.get(name.lower(), ""))
    used = iamparis_variables()

    def entry_of(found: dict) -> dict:
        unit = found["unit"]
        unit = ", ".join(map(str, unit)) if isinstance(unit, list) else unit
        return {
            "description": found["description"],
            **({"notes": found["notes"]} if found["notes"] else {}),
            "unit": None if unit and "{" in str(unit) else unit,
        }

    dictionary = {}
    # Project-specific variables get the nearest defined ancestor's description plus the rest of
    # the name, marked as derived so they can be curated later.
    for name in sorted(used):
        own = find(name)
        if own:
            dictionary[name] = entry_of(own)
        if own and own["description"]:
            continue
        parts = name.split("|")
        for cut in range(len(parts) - 1, 0, -1):
            parent = find("|".join(parts[:cut]))
            if parent and parent["description"]:
                dictionary[name] = {
                    "description": f"{parent['description']} — {' / '.join(parts[cut:])}",
                    "unit": dictionary.get(name, {}).get("unit"),
                    "derived": True,
                }
                break
    out = ROOT / "data" / "variables.json"
    out.write_text(
        json.dumps(
            {
                "_comment": "Generated by scripts/build_variable_dictionary.py. Definitions, notes and units: IAMconsortium common-definitions (CC0-1.0), https://github.com/IAMconsortium/common-definitions, in the copy of iam-data-chatbot/definitions/variable. Entries marked derived carry the text of their parent. Only variables published in IAMPARIS are kept.",
                "variables": dictionary,
            },
            indent=1,
            ensure_ascii=False,
        ),
        encoding="utf-8",
        newline="\n",
    )
    derived = sum(1 for entry in dictionary.values() if entry.get("derived"))
    missing = sorted(used - dictionary.keys())
    noted = sum(1 for entry in dictionary.values() if entry.get("notes"))
    print(f"{len(definitions)} definitions expanded; {len(used)} IAMPARIS variables; {len(dictionary) - derived} defined ({noted} with notes), {derived} derived from a parent, {len(missing)} without any description")
    print("examples without any description:", missing[:12])


if __name__ == "__main__":
    main()
