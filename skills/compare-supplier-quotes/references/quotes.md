# Quote format and scope

Use UTF-8 CSV with one header row. Column order is flexible. The limit is 4 MiB and 10,000 records. Pass `-` instead of a file path to read standard input.

```csv
sku,offer,unit,currency,requested,units_per_case,min_cases,case_step,from_cases,case_price,delivery_fee,free_at_subtotal,max_cases
0018,Harbor,each,USD,100,24,1,1,1,144.00,0,,
0018,Pier,each,USD,100,10,1,1,1,67.20,0,,
MUG-02,Pier,each,USD,44,6,3,2,1,56.00,70,500,14
MUG-02,Pier,each,USD,44,6,3,2,10,50.40,70,500,14
```

| Field | How to represent the quote |
| --- | --- |
| `sku` | One comparable product. Preserve leading zeroes. Use text when importing identifiers into a spreadsheet. |
| `offer` | Supplier or variant label. Group tiers under one label. Keep variants under different labels. |
| `unit` | Common base unit, such as each, gram or millilitre. Use an integer quantity in a suitably small unit. |
| `currency` | Three uppercase letters. All suppliers for a SKU must use the same currency. No conversion or tax adjustment is applied. |
| `requested` | Positive whole units needed for that SKU, before rounding to cases. |
| `units_per_case` | Positive number of base units in a complete case. |
| `min_cases` | Lower bound on cases for that SKU. Use 1 when a single case is allowed. |
| `case_step` | Cases must be a multiple of this number starting from zero. With minimum 3 and step 2, the first eligible quantity is 4. |
| `from_cases` | Inclusive starting quantity for an all-units price. Supply a base tier at 1 even if the order minimum is higher. |
| `case_price` | Positive price per case, without the separate delivery fee. |
| `delivery_fee` | Nonnegative flat fee for this order. Enter 0 for included delivery. |
| `free_at_subtotal` | Optional positive threshold for waiving the fee. Equality qualifies. Leave blank for no waiver. |
| `max_cases` | Optional inclusive upper limit in cases for this offer. Blank means no known stock cap. |

Amounts use a decimal point, no currency symbol, at most 12 integer digits and up to two fractional digits. Counts are positive integers of up to ten digits. For non-cent currencies, use only amounts that are valid for the currency. Only `from_cases` and `case_price` can vary across tiers of one SKU and offer. A repeated price break requires reconciliation.

## Reading the comparison

For each tier, the script evaluates the first allowed order meeting demand and the first allowed order reaching a shipping waiver. Goods cost increases between those points at a fixed case price. Every tier is checked independently because a price break may put the subtotal below the waiver again. The script picks fewer cases for a tie within an offer and keeps all suppliers tied for the lowest spend.

For 0018, Harbor ships 120 units for USD 720 and Pier ships 100 for USD 672. Harbor's goods cost per unit is lower, but the unused 20 units still need to be paid for. For MUG-02, eight cases cost USD 448 plus 70 delivery. Ten cases cost USD 504 with delivery included and add 12 units beyond the smaller order. That saves USD 14 and leaves 16 units above the requested 44.

Use `--max-extra 0` for an exact-quantity scenario, or a larger whole number for a per-SKU surplus cap. This is independent for every SKU. The report supplies both `cost_per_delivered` and `spend_per_requested` to six decimal places for display. Totals are compared using exact cents. Never sum line fees as if they were the cost of a combined shipment.

## Optional unit-cost export

```sh
python3 scripts/quote_cost.py quotes.csv --unit-cost Pier
```

CSV columns are `sku,cost,unit,currency`. The selected offer must cover all SKUs. Use a new output filename only when saving is wanted. Check the exit code before using the result. In particular, shell redirection can create or truncate a file before a command runs.

The export is for the quantities in the comparison. A later order at a different quantity may have a different cost. This file does not retain the order quantities, so keep the JSON comparison alongside it. Use a compatible tax and shipping basis when comparing against any previous unit cost.
