"""Run: python -m unittest scripts/catalog/test_catalog_audit.py"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import catalog_audit as ca  # noqa: E402


def p(title, price="149.90", images=2, tags=(), sizes=("S", "M")):
    return {"id": title, "title": title, "tags": list(tags), "images": ["x"] * images,
            "variants": [{"title": f"{s} / לא / לא", "price": price} for s in sizes]}


class Parse(unittest.TestCase):
    def test_season(self):
        self.assertEqual(ca.parse_season("ברזיל חוץ 2025/26 - מונדיאל"), "2025/26")
        self.assertEqual(ca.parse_season("מילאן בית 98/99 רטרו"), "1998/99")
        self.assertEqual(ca.parse_season("ארגנטינה חוץ 2026"), "2026")
        self.assertEqual(ca.parse_season("ברצלונה"), "")

    def test_kit_and_flags(self):
        r = ca.parse_row(p("ברזיל מדי חוץ 2025/26- סט ילדים", tags=["ילדים"]))
        self.assertEqual((r.kit, r.audience, r.season), ("away", "kids", "2025/26"))
        self.assertEqual(r.sizes, ["S", "M"])

    def test_duplicates_ignore_filler(self):
        rows = [ca.parse_row(p("ספרד מדי חוץ 2025/26 - מונדיאל")), ca.parse_row(p("ספרד חוץ 2025/26"))]
        self.assertEqual(len(ca.find_duplicates(rows)), 1)
        rows.append(ca.parse_row(p("ספרד בית 2025/26")))
        self.assertEqual(len(ca.find_duplicates(rows)), 1)  # home is not a duplicate of away

    def test_price_outlier(self):
        rows = [ca.parse_row(p(f"קבוצה {i} בית 2025/26", price=str(149.9 + i))) for i in range(8)]
        rows.append(ca.parse_row(p("קבוצה יקרה בית 2025/26", price="899")))
        flagged = [r.title for r, _, _ in ca.price_outliers(rows)]
        self.assertEqual(flagged, ["קבוצה יקרה בית 2025/26"])


if __name__ == "__main__":
    unittest.main()
