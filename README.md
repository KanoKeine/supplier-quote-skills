# Compare supplier quotes by order cost

Which supplier is cheaper when one ships in cases of 24 and the other in cases of 10? This free Agent Skill and standalone Python calculator compare case packs, minimum order quantities (MOQ), order multiples, volume pricing and delivery fees. It calculates whole orders for one SKU at a time.

[Download the kit](https://github.com/KanoKeine/supplier-quote-skills/releases/tag/v1.0.0) · [CSV input guide](skills/compare-supplier-quotes/references/quotes.md) · [Sample quotes](examples/supplier-quotes.csv) · [简体中文](docs/zh-CN.md)

![Two fictional offers for 100 units. Harbor charges six dollars per unit and ships 120 for 720 dollars. Pier charges 6.72 each and ships exactly 100 for 672 dollars.](docs/order-comparison.svg)

## Try it without installing Python

[Open Case Breaks](https://kanokeine.github.io/supplier-quote-skills/) · [Download the offline version](https://github.com/KanoKeine/supplier-quote-skills/releases/tag/cases-v1.0.0) · [Example and source](case-breaks/README.md)

Enter two quotes or open a CSV. The chart shows the smallest surplus that makes the next saving possible. Select **MUG-02** and switch between four and sixteen spare units. To reproduce the three-row cost export below, select **Examples**, **Unlimited space** and the **Pier** offer. Everything runs locally in English or Simplified Chinese.

## Start from a store export

Use **[Store Catalog Prep](catalog-prep/README.md)** to check a Shopify or WooCommerce product CSV before comparing quotes. It holds ambiguous SKUs and costs and skips image-only or variable-parent rows. The offline HTML and Node.js CLI work independently of the skill. [Download the converter](https://github.com/KanoKeine/supplier-quote-skills/releases/tag/catalog-v1.0.0) · [Try the example](catalog-prep/examples/shopify-products.csv)

## Try a real decision with fictional data

A mug supplier quotes USD 56 per six-unit case, a USD 70 delivery fee and free delivery from USD 500. They only ship even numbers of cases. At ten cases the price drops to USD 50.40 for every case.

| You need 44 mugs | Units received | Extra | Goods | Delivery | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| 8 cases | 48 | 4 | $448 | $70 | $518 |
| 10 cases | 60 | 16 | $504 | $0 | **$504** |

Buying two extra cases saves USD 14 at checkout. If you only have space for four extra mugs, rerun the comparison with that limit. The report also shows the source record and the difference between cost per unit delivered and spend per unit requested.

## Use the calculator without an agent

Extract the kit. From its top folder, use Python 3.10 or newer. All calculations run locally with the standard library. You can use `python` instead of `python3` if that is how Python is installed on your system.

```sh
python3 skills/compare-supplier-quotes/scripts/quote_cost.py examples/supplier-quotes.csv
python3 skills/compare-supplier-quotes/scripts/quote_cost.py examples/supplier-quotes.csv --max-extra 4
```

For a smaller scenario, try [price-break.csv](examples/price-break.csv). The River quote reaches free shipping at eight cases. With at most eight spare units, the Brook offer wins instead.

## Use the skill with your agent

Inspect [the instructions](skills/compare-supplier-quotes/SKILL.md) and [the Python script](skills/compare-supplier-quotes/scripts/quote_cost.py). A compatible agent can use the `compare-supplier-quotes` folder directly. With the [Skills CLI](https://github.com/vercel-labs/skills), inspect the available skill first, then choose whether to install it for your project.

```sh
npx skills add KanoKeine/supplier-quote-skills --list
npx skills add KanoKeine/supplier-quote-skills --skill compare-supplier-quotes
```

Try asking your agent with the example file attached.

> Use $compare-supplier-quotes to compare the two mug quotes for 44 units. Why would I order 60? What changes if we can only store 48? Identify any quantities for which delivery is waived.

The script has no network calls, installation steps, API keys, telemetry or file writes. It reads a specified CSV or standard input and returns JSON or CSV. Your agent and its installer have their own data policies. For confidential prices, use anonymized labels and run the standalone script on your own machine.

## Move selected costs into a price review

To keep costs from one supplier, name the offer explicitly. This prints a CSV to standard output. It preserves SKU 0018 and stops if a delivered unit cost needs rounding or a SKU has no feasible offer.

```sh
python3 skills/compare-supplier-quotes/scripts/quote_cost.py examples/supplier-quotes.csv --unit-cost Pier
```

| sku | cost | unit | currency |
| --- | ---: | --- | --- |
| 0018 | 6.72 | each | USD |
| MUG-02 | 8.40 | each | USD |
| BAG-19 | 11.20 | each | USD |

The CSV works in spreadsheets. Import SKU as text to retain leading zeroes. If you also want to match quotes against selling prices, review margin changes and export decisions, we sell [SKU Price Review](https://kanokeine-tools-shop.fourthwall.com/products/sku-price-review-offline-supplier-price-list-margin-checker?utm_source=github&utm_medium=readme&utm_campaign=supplier_quote_skills). It is an optional offline tool. The three rows above have been tested against its batch importer with the [fictional catalog](examples/catalog.csv). We receive revenue from purchases.

## Boundaries and checks

Assume comparable goods, units, currencies and tax treatment. Each SKU is an independent order with a flat delivery charge. Every case gets the applicable price tier. The model excludes pooled freight, graduated tiers, stock carrying costs and mixed-supplier orders. It places no orders.

The Python test suite compares the optimizer with exhaustive enumeration for 12,000 reproducible scenarios.

```sh
python3 -B -m unittest discover -s tests
```

[MIT license](LICENSE) · Kanokeine Tools · Developed with AI assistance.
