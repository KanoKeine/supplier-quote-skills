"""Independent checks for the case-cost solver. Uses only the Python standard library."""
import csv
from decimal import Decimal
import io
from pathlib import Path
import random
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "skills/compare-supplier-quotes/scripts"
sys.path.insert(0, str(SCRIPTS))
from quote_cost import (COLUMNS, MAX_BYTES, Terms, QuoteError, compare, money, read_quotes,
                        quote_csv, solve)


def table(*rows):
    return ",".join(COLUMNS) + "\n" + "\n".join(rows)


ROW = "0018,A,each,USD,20,12,2,1,1,24.00,1.00,,"
SAMPLE = ROOT / "examples/supplier-quotes.csv"


class Tests(unittest.TestCase):
    def test_examples(self):
        rows = read_quotes(SAMPLE.read_text(encoding="utf-8"))
        x, y, z = compare(rows)
        self.assertEqual(x["lowest_spend_offers"], ["Pier"])
        self.assertEqual([v["total"] for v in x["offers"]], ["672.00", "720.00"])
        self.assertEqual(y["offers"][0]["saving_vs_smallest_order"], "14.00")
        self.assertEqual(y["offers"][0]["surplus"], 16)
        self.assertEqual(y["offers"][0]["source_record"], 5 + 1)
        self.assertEqual(z["offers"][0]["offer"], "Harbor")
        self.assertEqual(z["offers"][1]["cases"], 15)
        self.assertEqual(quote_csv([x, y, z], "Pier"), "sku,cost,unit,currency\r\n"
                         "0018,6.72,each,USD\r\nMUG-02,8.40,each,USD\r\nBAG-19,11.20,each,USD\r\n")

    def test_free_delivery_changes_winner(self):
        rows = read_quotes((ROOT / "examples/price-break.csv").read_text(encoding="utf-8"))
        x = compare(rows)[0]
        self.assertEqual(x["lowest_spend_offers"], ["River"])
        self.assertEqual(x["offers"][0]["cases"], 8)
        self.assertEqual(x["offers"][0]["saving_vs_smallest_order"], "6.00")
        self.assertEqual(compare(rows, max_extra=8)[0]["lowest_spend_offers"], ["Brook"])
        self.assertEqual(compare(rows, max_extra=7)[0]["lowest_spend_offers"], [])

    def test_no_price_rounding_on_export(self):
        products = compare(read_quotes(table(ROW)))
        self.assertEqual(products[0]["offers"][0]["cost_per_delivered"], "2.041667")
        with self.assertRaises(QuoteError):
            quote_csv(products, "A")
        with self.assertRaises(QuoteError):
            quote_csv(products, "missing")

    def test_ties(self):
        products = compare(read_quotes(table(ROW, ROW.replace(",A,", ",B,"))))
        self.assertEqual(products[0]["lowest_spend_offers"], ["A", "B"])
        self.assertEqual(products[0]["offers"][0]["total"], "49.00")

    def test_step_from_zero_and_fewer_cases_for_equal_total(self):
        t = Terms("X", "A", "each", "USD", 3, 1, 3, 2, 200, 600, None)
        r = solve(t, {1:(100, 2)}, None)
        self.assertEqual((r["total"],r["cases"]),("6.00",4))

    def test_shipping_can_return_after_a_price_break(self):
        t = Terms("X", "A", "each", "USD", 7, 1, 1, 1, 300, 700, 10)
        r = solve(t, {1:(111, 2),7:(90, 3)}, None)
        self.assertEqual((r["total"],r["cases"]),("7.20",8))

    def test_source_rows_and_utf8(self):
        x = read_quotes("\ufeff" + table(ROW.replace(",A,", ',"港口, A",')))
        self.assertEqual(x[0][0].offer, "港口, A")
        self.assertEqual(x[0][0].sku, "0018")

    def test_counts_and_money(self):
        for index, value in [(0,"=HYPERLINK()"), (0,"+33"), (0,"@cmd"), (0,"-1"),
                             (0,"\u200btest"),(0,""), (0,"商品\x00"), (1,"－X"), (2,"=cmd"),
                             (3,"US"), (3,"usd"), (4,"-1"), (4,"0"), (5,"1.5"), (6,"0"),
                             (7,"0"), (8,"2"), (9,"1e3"), (9,"0"), (9,"NaN"), (9,"12.411"),
                             (10,""), (10,"-1"), (11,"0"), (12,"-1")]:
            cells = ROW.split(",")
            cells[index] = value
            with self.subTest(index=index, value=value), self.assertRaises(QuoteError):
                read_quotes(table(",".join(cells)))

    def test_bad_tables(self):
        for value in [table(), table(ROW, ROW), ROW, table(ROW+",extra"),
                      table(ROW,ROW.replace(",A,", ",B,").replace("USD","EUR")),
                      table(ROW,ROW.replace(",A,", ",B,").replace("each","box")),
                      table(ROW,ROW.replace(",A,", ",B,").replace(",20,",",21,")),
                      table(ROW,ROW.replace(",1,24.00",",5,24.00").replace(",2,1,",",4,1,")),
                      table(ROW).replace("offer,","sku,"), "X"*(MAX_BYTES+1)]:
            with self.assertRaises(QuoteError):
                read_quotes(value)

    def test_large_counts(self):
        t = Terms("X", "A", "box", "CNY", 9999999999, 1, 1, 1, 0, None, None)
        b = solve(t, {1:(99999999999999, 2)}, None)
        self.assertEqual(b["total"],money(t.requested*99999999999999))
        self.assertEqual(b["cost_per_delivered"],"999999999999.990000")

    def test_cmdline(self):
        cmd = [sys.executable,"-B",str(SCRIPTS / "quote_cost.py"),"-","--unit-cost","Pier"]
        p = subprocess.run(cmd, input=SAMPLE.read_bytes(),capture_output=True,check=True)
        rows = list(csv.DictReader(io.StringIO(p.stdout.decode())))
        self.assertEqual(rows[0], {"sku":"0018","cost":"6.72","unit":"each","currency":"USD"})
        for extra in (["--max-extra","-1"],["--max-extra","2"]):
            bad = subprocess.run(cmd+extra,input=SAMPLE.read_bytes(),capture_output=True)
            self.assertEqual(bad.returncode,2)
            self.assertEqual(bad.stdout,b"")

    def test_against_full_enumeration(self):
        rng = random.Random(628)
        for i in range(12000):
            steps = sorted({1} | set(rng.sample(range(2,56),rng.randint(0,6))))
            bands = {k:(rng.randint(1,1650),j+2) for j,k in enumerate(steps)}
            cap = rng.randint(1,80)
            extra = rng.choice([None,0,rng.randint(0,160)])
            offer = Terms("X","A","unit","USD",rng.randint(1,78),rng.randint(1,10),
                          rng.randint(1,12),rng.randint(1,6),rng.randint(0,7200),
                          rng.choice([None,rng.randint(1,26000)]),cap)
            candidates = []
            for qty in range(1,cap+1):
                if qty < offer.minimum or qty % offer.step:
                    continue
                delivered = qty * offer.pack
                if delivered < offer.requested:
                    continue
                if extra is not None and delivered - offer.requested > extra:
                    continue
                tier = max(k for k in bands if k<=qty)
                subtotal = qty * bands[tier][0]
                fee = offer.fee if offer.waive is None or subtotal < offer.waive else 0
                candidates.append((subtotal+fee, qty, fee, tier))
            result = solve(offer,bands,extra)
            self.assertEqual(bool(candidates),result["feasible"],i)
            if candidates:
                cost,cases,fee,tier = min(candidates)
                self.assertEqual(cases,result["cases"],i)
                self.assertEqual(Decimal(result["total"])*100, cost,i)
                self.assertEqual(Decimal(result["delivery"])*100, fee,i)
                self.assertEqual(result["tier_from_cases"], tier, i)
                self.assertEqual(Decimal(result["saving_vs_smallest_order"])*100,
                                 candidates[0][0]-cost,i)


if __name__ == "__main__":
    unittest.main()
