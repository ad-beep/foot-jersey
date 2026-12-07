#!/usr/bin/env python3
"""
catalog_audit.py: audit a supplier catalog export before it goes into the shop.

Reads a Shopify-style products.json export (default: scripts/data/sporthub_full.json,
a list of {id, title, handle, tags, images, variants}) and reports:

  * near-duplicate listings: same team + season + kit after normalising the
    Hebrew/English title (punctuation, "מדי", "- מונדיאל", spacing),
  * listings with no images, or only one (no back view),
  * parsed attributes: season (2025/26, 2026, 98/99 …), kit (home/away/third/
    goalkeeper/special), audience (adult/kids), retro, long sleeve, World Cup,
  * price outliers per category, using the median absolute deviation (robust
    to the long tail of retro and special editions),
  * size coverage per listing, from the variant titles ("M / כן / לא").

Pure standard library. Read-only: it never touches the Google Sheet. Output is
a text summary, plus an optional CSV of parsed rows for review in Sheets.

Usage:
  python scripts/catalog/catalog_audit.py
  python scripts/catalog/catalog_audit.py path/to/products.json --csv audit.csv
  python scripts/catalog/catalog_audit.py --top 20
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import statistics
import sys
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path

DEFAULT_INPUT = Path(__file__).resolve().parent.parent / "data" / "sporthub_full.json"

KIT_WORDS = {
    "home": ["בית", "home"],
    "away": ["חוץ", "away"],
    "third": ["שלישית", "שלישי", "third"],
    "goalkeeper": ["שוער", "goalkeeper", "gk"],
    "special": ["מיוחד", "מיוחדת", "special", "edition", "יום הולדת", "anniversary"],
}
NOISE = ["מדי", "מונדיאל", "סט ילדים", "סט", "ילדים", "רטרו", "שרוול ארוך", "ארוך", "world cup", "retro", "kids"]
SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "4XL"]
SEASON_RE = re.compile(r"(?<!\d)((?:19|20)?\d{2})\s*/\s*(\d{2})(?!\d)|(?<!\d)((?:19|20)\d{2})(?!\d)")


@dataclass
class Row:
    id: str
    title: str
    season: str = ""
    kit: str = ""
    audience: str = "adult"
    retro: bool = False
    long_sleeve: bool = False
    world_cup: bool = False
    team_key: str = ""
    images: int = 0
    min_price: float | None = None
    max_price: float | None = None
    sizes: list[str] = field(default_factory=list)

    @property
    def category(self) -> str:
        parts = ["kids" if self.audience == "kids" else "adult"]
        if self.retro:
            parts.append("retro")
        if self.long_sleeve:
            parts.append("long")
        return "/".join(parts)


def parse_season(title: str) -> str:
    m = SEASON_RE.search(title)
    if not m:
        return ""
    if m.group(1):
        a, b = m.group(1), m.group(2)
        if len(a) == 2:  # 98/99 -> 1998/99, 25/26 -> 2025/26
            a = ("19" if int(a) > 50 else "20") + a
        return f"{a}/{b}"
    return m.group(3)


def parse_kit(text: str) -> str:
    low = text.lower()
    for kit, words in KIT_WORDS.items():
        if any(w in low for w in words):
            return kit
    return ""


def team_key(title: str, season: str, kit: str) -> str:
    """The title with season, kit and filler words removed: the 'which team' part."""
    t = title.lower()
    t = SEASON_RE.sub(" ", t)
    for words in KIT_WORDS.values():
        for w in words:
            t = t.replace(w, " ")
    for w in NOISE:
        t = t.replace(w, " ")
    t = re.sub(r"[^\w֐-׿]+", " ", t)
    return " ".join(t.split())


def parse_price(v: dict) -> float | None:
    try:
        return float(v.get("price") or "")
    except ValueError:
        return None


def parse_row(p: dict) -> Row:
    title = str(p.get("title", "")).strip()
    tags = [str(t) for t in p.get("tags", [])]
    blob = " ".join([title, *tags])
    r = Row(id=str(p.get("id", "")), title=title)
    r.season = parse_season(title)
    r.kit = parse_kit(blob)
    r.audience = "kids" if ("ילדים" in blob or "kids" in blob.lower()) else "adult"
    r.retro = "רטרו" in blob or "retro" in blob.lower()
    r.long_sleeve = "ארוך" in blob or "long sleeve" in blob.lower()
    r.world_cup = "מונדיאל" in blob or "world cup" in blob.lower()
    r.team_key = team_key(title, r.season, r.kit)
    r.images = len(p.get("images") or [])
    prices = [x for x in (parse_price(v) for v in p.get("variants") or []) if x is not None]
    if prices:
        r.min_price, r.max_price = min(prices), max(prices)
    sizes = set()
    for v in p.get("variants") or []:
        first = str(v.get("title", "")).split("/")[0].strip().upper()
        if first in SIZE_ORDER:
            sizes.add(first)
    r.sizes = sorted(sizes, key=SIZE_ORDER.index)
    return r


def find_duplicates(rows: list[Row]) -> list[list[Row]]:
    groups: dict[tuple, list[Row]] = defaultdict(list)
    for r in rows:
        if r.team_key:
            groups[(r.team_key, r.season, r.kit, r.audience, r.long_sleeve)].append(r)
    return [g for g in groups.values() if len(g) > 1]


def price_outliers(rows: list[Row], k: float = 3.5) -> list[tuple[Row, float, float]]:
    """Modified z-score on each category's base (minimum) price: |0.6745 (x - median) / MAD| > k."""
    by_cat: dict[str, list[Row]] = defaultdict(list)
    for r in rows:
        if r.min_price is not None:
            by_cat[r.category].append(r)
    out = []
    for cat_rows in by_cat.values():
        if len(cat_rows) < 5:
            continue
        xs = [r.min_price for r in cat_rows]
        med = statistics.median(xs)
        mad = statistics.median(abs(x - med) for x in xs)
        if mad == 0:  # most listings share one price: flag anything 25%+ away from it
            out += [(r, med, float("inf")) for r in cat_rows if abs(r.min_price - med) > 0.25 * med]
            continue
        for r in cat_rows:
            z = 0.6745 * (r.min_price - med) / mad
            if abs(z) > k:
                out.append((r, med, z))
    return sorted(out, key=lambda t: -abs(t[2]) if t[2] != float("inf") else -1e9)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input", nargs="?", default=str(DEFAULT_INPUT))
    ap.add_argument("--csv", help="write the parsed rows to this CSV file")
    ap.add_argument("--top", type=int, default=10, help="how many examples to print per section")
    a = ap.parse_args(argv)

    data = json.loads(Path(a.input).read_text(encoding="utf-8"))
    rows = [parse_row(p) for p in data]
    n = len(rows)
    dups = find_duplicates(rows)
    no_img = [r for r in rows if r.images == 0]
    one_img = [r for r in rows if r.images == 1]
    no_season = [r for r in rows if not r.season and not r.retro]
    no_kit = [r for r in rows if not r.kit]
    outliers = price_outliers(rows)

    say = lambda s="": print(s)
    say(f"Catalog audit: {n} listings from {Path(a.input).name}")
    say(f"  parsed season: {n - len(no_season)}/{n} · kit: {n - len(no_kit)}/{n} · kids: {sum(r.audience == 'kids' for r in rows)} · "
        f"retro: {sum(r.retro for r in rows)} · World Cup: {sum(r.world_cup for r in rows)}")
    say()
    say(f"Near-duplicates: {len(dups)} groups ({sum(len(g) for g in dups)} listings)")
    for g in dups[: a.top]:
        say("  · " + "  |  ".join(f"{r.title} [{r.id}]" for r in g))
    say()
    say(f"Images: {len(no_img)} with none, {len(one_img)} with only one (no back view)")
    for r in no_img[: a.top]:
        say(f"  · no image: {r.title} [{r.id}]")
    say()
    say(f"Price outliers (base price vs. category median): {len(outliers)}")
    for r, med, z in outliers[: a.top]:
        say(f"  · {r.title}: ₪{r.min_price:.2f} vs median ₪{med:.2f} in {r.category}" + ("" if z == float('inf') else f" (z={z:+.1f})"))
    say()
    cover = defaultdict(int)
    for r in rows:
        cover[len(r.sizes)] += 1
    say("Size coverage (sizes per listing): " + ", ".join(f"{k}: {v}" for k, v in sorted(cover.items())))
    say(f"Unparsed kit type (check the titles): {len(no_kit)}")
    for r in no_kit[: a.top]:
        say(f"  · {r.title}")

    if a.csv:
        with open(a.csv, "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f)
            w.writerow(["id", "title", "team_key", "season", "kit", "audience", "retro", "long_sleeve", "world_cup",
                        "images", "min_price", "max_price", "sizes"])
            for r in rows:
                w.writerow([r.id, r.title, r.team_key, r.season, r.kit, r.audience, r.retro, r.long_sleeve, r.world_cup,
                            r.images, r.min_price, r.max_price, " ".join(r.sizes)])
        say(f"\nWrote {a.csv}")
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
