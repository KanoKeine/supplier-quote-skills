# Case Breaks

**When do extra cases save money?** Try the [interactive wholesale quote calculator](https://kanokeine.github.io/supplier-quote-skills/) or open **Case-Breaks.html** in a current browser. The self-contained file works offline. You can switch between English and Simplified Chinese.

![For 44 mugs, ordering 10 cases instead of 8 cuts the total from USD 518 to USD 504. The extra two cases take space for 12 more mugs.](examples/shelf.svg)

## Three quick checks

1. In **MUG-02**, choose four spare units. The best order is eight cases from Pier at USD 518. Increase storage to 16 spare units. Two more cases lower every case price and remove delivery, saving USD 14.
2. Choose **0018** from the selector. A lower unit price at Harbor still costs USD 48 more because you need to pay for an extra 20 units.
3. Click **Try a change of supplier**. For 52 units with room for eight spare, Brook wins at USD 98.10. With 28 spare, River reaches free delivery at USD 96.00.

## Use your own quotes

Select **New quote** for a single SKU. Add one offer for each supplier and a price break for each all-units volume tier. The first tier starts at one case, even if the minimum is higher. Enter a multiple of two to allow only even case counts. Quantities are whole units. If your supplier quotes a minimum in pieces, round it up to whole cases first.

To compare a list, edit [the sample CSV](examples/supplier-quotes.csv) and select **Open CSV**. Preserve the full header. Keep a consistent requested quantity, unit, currency, tax treatment and product quality for each SKU. Use a decimal point, at most two decimal places and no currency symbols. Numeric counts have at most ten digits. Amounts have at most twelve whole digits.

* `units_per_case`, `min_cases` and `case_step` describe the pack, minimum and required multiple. Orders are multiples of the step starting from zero.
* `from_cases` and `case_price` give the starting case count and per-case price of each tier. Only these two fields may change across tiers within one offer.
* `delivery_fee` is the flat fee for the SKU ordered alone. Set it to 0 for unconditional free shipping. Use `free_at_subtotal` for a positive waiver threshold. Equality qualifies.
* Leave a missing threshold or unknown stock cap (`max_cases`) blank. The optional spare-unit limit is set separately in the tool.

Use a UTF-8 comma-separated file of up to 1 MiB, 3,000 records, 500 SKUs, 12 offers per SKU and 24 tiers per offer. Give each label a unique name within a SKU. Names may have up to 120 visible characters. Avoid formula prefixes. Import SKU as text in spreadsheet software to keep leading zeros.

## Keep a record

- **Save quotes CSV** saves the current terms. Loading a file clears the spare-unit limit.
- **Comparison CSV** includes the limit, totals, full case counts, reasons for blocked orders and which suppliers tie. Use **Print this SKU** for a single comparison.
- **Unit costs CSV** requires an explicit supplier label on every SKU with an eligible order. It stops if a delivered unit cost requires rounding. To reproduce the example, open **Examples**, choose **Unlimited space** and select **Pier**. [Read the downstream example](https://github.com/KanoKeine/supplier-quote-skills#move-selected-costs-into-a-price-review).

Every SKU is a separate order. The comparison excludes combined freight, graduated tiers, partial cases, split shipments, storage costs, exchange rates and tax adjustments. No orders are placed. Data is held in this tab until you leave. Save any edits you need. The app has no trackers, upload destination or network calls. Opening the hosted page or following a link contacts its host.

## Why it works

Within one fixed-price tier, increasing the quantity can only increase the subtotal. The only other place a cheaper total can occur inside that tier is the first allowed quantity with free delivery. Check both quantities in every tier because a price change can make a previous waiver stop applying. Rank by total, then surplus, then offer label. To show what extra space buys, sort candidates by surplus and keep a step whenever the total falls. Exact ties remain visible in the order comparison.

Totals use integer cents with BigInt. Displayed unit rates round half up to six places and never determine the winner. To rebuild the HTML and compare the optimizer with 3,000 independently enumerated cases, run these from the folder containing this file with Node.js 22. No package install is needed.

```sh
node build.cjs
node tests/verify.cjs
```

## 中文速用

打开 [中文版](https://kanokeine.github.io/supplier-quote-skills/#zh) 或本地的 Case-Breaks.html，点右上角切换语言。示例 MUG-02 需要 44 个杯子。只能多放 4 个时应买 8 箱，支付 518 美元。能多放 16 个时可买 10 箱，整单降价又包邮，只需 504 美元。

新建报价可手填单个商品。多种商品用示例 CSV 导入，保留英文表头，每种商品的单位、币种、质量和税费口径应一致。每档只改生效箱数和箱价。即使有起订量也要保留从 1 箱起的基础价。箱数倍数从零起算，库存填箱数，多买上限填单件数量。货款达到门槛即包邮。

每个商品独立计算，不适合合并运费或分段累进报价。报价表保留条款，比较表记录本次库存限制，单件成本表只导出整表均有货且成本能精确到分的指定供应商。按文本导入 SKU，保留开头的零。数据只在本地处理，离开页面前记得保存。

[MIT license](LICENSE) · Kanokeine Tools · Developed with AI assistance. All examples are fictional.
