#!/usr/bin/env python3
"""Compare one-SKU orders for the same demand. UTF-8 CSV in, results on stdout."""
from __future__ import annotations

import argparse
import csv
from dataclasses import dataclass
from decimal import Decimal, localcontext, ROUND_HALF_UP
import io
import json
import re
import sys
from pathlib import Path


COLUMNS = ("sku", "offer", "unit", "currency", "requested", "units_per_case",
           "min_cases", "case_step", "from_cases", "case_price", "delivery_fee",
           "free_at_subtotal", "max_cases")
MAX_BYTES = 4 * 1024 * 1024
MAX_ROWS = 10000


class QuoteError(ValueError):
    """An input or comparison would be ambiguous."""


def money(cents: int) -> str:
    return f"{cents // 100}.{cents % 100:02d}"


def rate(cents: int, units: int) -> str:
    with localcontext() as ctx:
        ctx.prec = 56
        return str((Decimal(cents) / Decimal(units * 100)).quantize(
            Decimal("0.000001"), rounding=ROUND_HALF_UP))


def parse_money(value: str, label: str) -> int:
    if not re.fullmatch(r"[0-9]{1,12}(?:\.[0-9]{1,2})?", value):
        raise QuoteError(f"{label} needs a nonnegative decimal amount with up to two places")
    whole, _, fraction = value.partition(".")
    return int(whole) * 100 + int(fraction.ljust(2, "0"))


def count(value: str, label: str) -> int:
    if not re.fullmatch(r"[0-9]{1,10}", value) or int(value) == 0:
        raise QuoteError(f"{label} must be a positive whole number of up to ten digits")
    return int(value)


def name(value: str, label: str) -> str:
    if not value or len(value) > 120 or re.search(
            r"[\x00-\x1f\x7f-\x9f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]", value):
        raise QuoteError(f"invalid {label}")
    if value[0] in "=+-@＝＋－＠":
        raise QuoteError(f"unsafe leading character in {label}")
    return value


@dataclass(frozen=True)
class Terms:
    sku: str
    offer: str
    unit: str
    currency: str
    requested: int
    pack: int
    minimum: int
    step: int
    fee: int
    waive: int | None
    maximum: int | None


def read_quotes(text: str):
    if len(text.encode("utf-8")) > MAX_BYTES:
        raise QuoteError("input exceeds 4 MiB")
    reader = csv.reader(io.StringIO(text.removeprefix("\ufeff"), newline=""), strict=True)
    head = [x.strip() for x in next(reader, [])]
    if sorted(head) != sorted(COLUMNS):
        raise QuoteError("use each header exactly once: " + ",".join(COLUMNS))
    terms = {}
    prices = {}
    comparable = {}
    for line, cells in enumerate(reader, start=2):
        if line > MAX_ROWS + 1:
            raise QuoteError("more than 10,000 records")
        if not cells:
            continue
        if len(cells) != len(head):
            raise QuoteError(f"record {line} has {len(cells)} fields, expected {len(head)}")
        d = dict(zip(head, (v.strip() for v in cells)))
        try:
            for col in ("sku", "offer", "unit"):
                name(d[col], col)
            if not re.fullmatch("[A-Z]{3}", d["currency"]):
                raise QuoteError("currency must be three uppercase letters")
            numeric = {k: count(d[k], k) for k in
                       ("requested", "units_per_case", "min_cases", "case_step", "from_cases")}
            price = parse_money(d["case_price"], "case_price")
            if price == 0:
                raise QuoteError("case_price must be positive")
            fee = parse_money(d["delivery_fee"], "delivery_fee")
            waive = parse_money(d["free_at_subtotal"], "free_at_subtotal") if d["free_at_subtotal"] else None
            maximum = count(d["max_cases"], "max_cases") if d["max_cases"] else None
            if waive == 0:
                raise QuoteError("use zero delivery_fee for unconditional free delivery")
            sku, supplier = d["sku"], d["offer"]
            row = Terms(sku, supplier, d["unit"], d["currency"], numeric["requested"],
                        numeric["units_per_case"], numeric["min_cases"], numeric["case_step"],
                        fee, waive, maximum)
            basis = row.requested, row.unit, row.currency
            if comparable.setdefault(sku, basis) != basis:
                raise QuoteError("conflicting demand, unit or currency for this SKU")
            key = sku, supplier
            if terms.setdefault(key, row) != row:
                raise QuoteError("offer terms differ between tiers")
            tier = numeric["from_cases"]
            bands = prices.setdefault(key, {})
            if tier in bands:
                raise QuoteError("duplicate price break for the same SKU and offer")
            bands[tier] = (price, line)
        except QuoteError as e:
            raise QuoteError(f"record {line}: {e}") from e
    if not terms:
        raise QuoteError("no quote rows")
    for pair, bands in prices.items():
        if 1 not in bands:
            raise QuoteError(f"missing base tier at from_cases=1 for {pair!r}")
    return [(t, prices[k]) for k, t in terms.items()]


def up(value: int, step: int) -> int:
    return ((value + step - 1) // step) * step


def solve(t: Terms, bands: dict[int, tuple[int, int]], max_extra: int | None):
    """Inside a price band only the first feasible quantity and fee waiver matter."""
    if max_extra is not None and max_extra < 0:
        raise QuoteError("surplus must be nonnegative")
    floor = max(t.minimum, (t.requested + t.pack - 1) // t.pack)
    cap = t.maximum
    if max_extra is not None:
        bound = (t.requested + max_extra) // t.pack
        cap = min(cap, bound) if cap is not None else bound
    tiers = sorted(bands)
    choices = []
    for i, start in enumerate(tiers):
        stop = tiers[i + 1] if i + 1 < len(tiers) else None
        price, source = bands[start]
        first = up(max(start, floor), t.step)
        options = {first}
        if t.waive is not None and t.fee > 0:
            waiver_cases = (t.waive + price - 1) // price
            options.add(up(max(first, waiver_cases), t.step))
        for quantity in sorted(options):
            if (stop is not None and quantity >= stop) or (cap is not None and quantity > cap):
                continue
            goods = quantity * price
            waived = t.waive is not None and goods >= t.waive
            delivery = 0 if waived else t.fee
            choices.append((goods + delivery, quantity, delivery, price, start, source))
    item = {"offer": t.offer, "units_per_case": t.pack, "min_cases": t.minimum,
            "case_step": t.step, "max_cases": t.maximum}
    if not choices:
        item.update(feasible=False, first_required_cases=up(floor, t.step),
                    allowed_cases=cap, reason="stock limit or surplus cap")
        return item
    best = min(choices)
    base = min(choices, key=lambda c: c[1])
    total, cases, delivery, price, start, line = best
    delivered = cases * t.pack
    item.update(
        feasible=True, cases=cases, delivered=delivered, surplus=delivered - t.requested,
        case_price=money(price), tier_from_cases=start, source_record=line,
        goods=money(total - delivery), delivery=money(delivery), total=money(total),
        cost_per_delivered=rate(total, delivered), spend_per_requested=rate(total, t.requested),
        exact_unit_cost=money(total // delivered) if total % delivered == 0 else None,
        smallest_order_cases=base[1], smallest_order_total=money(base[0]),
        saving_vs_smallest_order=money(base[0]-total))
    return item


def compare(rows, max_extra=None):
    products = {}
    for quote, breaks in rows:
        group = products.setdefault(quote.sku, {
            "sku": quote.sku, "requested": quote.requested, "unit": quote.unit,
            "currency": quote.currency, "offers": []})
        group["offers"].append(solve(quote, breaks, max_extra))
    for group in products.values():
        items = group["offers"]
        items.sort(key=lambda item: (
            not item["feasible"], Decimal(item.get("total", "0")),
            item.get("surplus", 0), item["offer"]))
        cheapest = items[0].get("total")
        group["lowest_spend_offers"] = [
            x["offer"] for x in items if x["feasible"] and x["total"] == cheapest]
    return list(products.values())


def quote_csv(products, supplier):
    """Require one explicit offer and exact two-place unit costs for every SKU."""
    table = io.StringIO(newline="")
    out = csv.writer(table, lineterminator="\r\n")
    out.writerow(["sku", "cost", "unit", "currency"])
    for row in products:
        options = [x for x in row["offers"] if x["offer"] == supplier]
        if not options or not options[0]["feasible"]:
            raise QuoteError(f"no feasible quote from the selected offer for {row['sku']!r}")
        value = options[0]["exact_unit_cost"]
        if value is None or Decimal(value) < Decimal("0.01"):
            raise QuoteError(f"unit cost needs rounding for {row['sku']!r}, review the JSON first")
        out.writerow([row["sku"], value, row["unit"], row["currency"]])
    return table.getvalue()


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", help="UTF-8 CSV file, or - for standard input")
    parser.add_argument("--max-extra", type=int, help="maximum surplus units per SKU")
    parser.add_argument("--unit-cost", metavar="OFFER", help="output exact per-unit costs for one named offer as CSV")
    args = parser.parse_args()
    try:
        if args.max_extra is not None and not 0 <= args.max_extra <= 9999999999:
            raise QuoteError("--max-extra must be between 0 and 9999999999")
        if args.file == "-":
            data = sys.stdin.buffer.read(MAX_BYTES + 1)
        else:
            path = Path(args.file)
            if not path.is_file():
                raise QuoteError("expected an existing regular CSV file")
            with path.open("rb") as source:
                data = source.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise QuoteError("input exceeds 4 MiB")
        products = compare(read_quotes(data.decode("utf-8-sig")), args.max_extra)
        if args.unit_cost is not None:
            result = quote_csv(products, args.unit_cost)
        else:
            result = json.dumps({"basis": "independent orders, fee per SKU, all-units tiers",
                                 "max_extra": args.max_extra, "products": products},
                                ensure_ascii=False, indent=2) + "\n"
        sys.stdout.buffer.write(result.encode("utf-8"))
    except (QuoteError, OSError, csv.Error, UnicodeError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    run()
