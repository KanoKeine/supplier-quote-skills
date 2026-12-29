# 供应商整箱报价比价助手

同样买 100 件，A 每件 6 美元，24 件一箱，至少要花 720 美元。B 每件 6.72 美元，10 件一箱，正好花 672 美元。工具同时列出本次要付的总额、到货数量、多余库存、每件到货成本和按需求量分摊的支出。

[下载离线包](https://github.com/KanoKeine/supplier-quote-skills/releases/tag/v1.0.0) · [报价示例](../examples/supplier-quotes.csv) · [字段与计算说明](../skills/compare-supplier-quotes/references/quotes.md)

## 在浏览器里直接试算

[打开 Case Breaks 中文版](https://kanokeine.github.io/supplier-quote-skills/#zh) · [下载离线版](https://github.com/KanoKeine/supplier-quote-skills/releases/tag/cases-v1.0.0) · [操作示例和源码](https://github.com/KanoKeine/supplier-quote-skills/tree/main/case-breaks)

可手填两家供应商的报价，也可用示例 CSV 批量比较。切换 MUG-02 的多买上限，观察从 4 件提高至 16 件时运费和总价如何变化。选择「示例」「库位不限」和 Pier，可导出与下文一致的三个单件成本。所有报价均在本地处理。

## 先整理网店商品表

可用 [Store Catalog Prep 免费整理工具](../catalog-prep/docs/zh-CN.md) 检查 Shopify 或 WooCommerce 导出表。先识别缺失成本、重复编号和促销价，再导出能与供应商报价对照的五列表。[下载离线工具](https://github.com/KanoKeine/supplier-quote-skills/releases/tag/catalog-v1.0.0)

## 直接试算

解压后在最外层文件夹中执行。只需要 Python 3.10 或更新版本，不需要安装第三方库。第一条比较每个商品的独立采购支出，第二条要求每个商品最多多买 4 件。

```sh
python3 skills/compare-supplier-quotes/scripts/quote_cost.py examples/supplier-quotes.csv
python3 skills/compare-supplier-quotes/scripts/quote_cost.py examples/supplier-quotes.csv --max-extra 4
```

示例里的 MUG-02 需要 44 件。Pier 每箱 6 件，每次按偶数箱出货。8 箱的货款为 448 美元，另付运费 70 美元。10 箱触发全量折扣和包邮，合计 504 美元。前者多 4 件，后者多 16 件。若仓库只能放下 48 件，应排除 10 箱方案。

## 报价表怎么填

| 列 | 含义 |
| --- | --- |
| sku / offer | 商品编码、供应商或方案名称。保留编码前导零，同一方案的阶梯价分行填写。 |
| unit / currency / requested | 共同单位、三位大写币种代码、实际需要的件数。 |
| units_per_case | 每箱包含多少个共同单位。 |
| min_cases / case_step | 最少箱数、订购箱数的倍数。最少 3 箱且必须是 2 的倍数时，从 4 箱起。 |
| from_cases / case_price | 该档从几箱起生效、这一档全部箱子的每箱价格。基础档填 1。 |
| delivery_fee / free_at_subtotal | 每个商品独立下单的运费、免运费货款门槛。无门槛优惠时后者留空。 |
| max_cases | 最多可供的整箱数，未知上限可留空。 |

同一商品的需求、单位、币种、产品规格和税费口径应一致。金额使用小数点，最多两位小数。未提供运费时要先核实，不能直接填 0。只比较单品独立下单的总支出，每档价格适用于全部箱数。整单合计包邮、阶梯累进计费和多家拆单需要另算。

## 在支持技能的助手中使用

先查看[技能说明](../skills/compare-supplier-quotes/SKILL.md)和[脚本源码](../skills/compare-supplier-quotes/scripts/quote_cost.py)。如果使用 [Skills CLI](https://github.com/vercel-labs/skills)，可先用第一条命令查看，再决定是否安装到当前项目。

```sh
npx skills add KanoKeine/supplier-quote-skills --list
npx skills add KanoKeine/supplier-quote-skills --skill compare-supplier-quotes
```

可以附上报价示例，要求助手“用 $compare-supplier-quotes 核对 44 只杯子的采购成本。仓库最多只能放 48 只时，哪个方案支出最低？请列出每家的箱数、运费和多余数量。”

脚本本身不联网，不下单，不改价，不写文件。第三方助手和安装工具有各自的数据处理规则。涉及未公开报价时，可先以代号替换供应商名称，直接在本机运行脚本。

## 用选定成本做复核

```sh
python3 skills/compare-supplier-quotes/scripts/quote_cost.py examples/supplier-quotes.csv --unit-cost Pier
```

这条命令输出所选供应商的每件到货成本表，含本次报价列明的运费。缺少可行报价、成本无法精确到分时停止导出。请将 SKU 按文本导入，保留 0018 等编码的前导零。

可以直接使用表格处理。如果需要核对现有零售价、毛利率和处理决定，我们另售 [SKU Price Review](https://kanokeine-tools-shop.fourthwall.com/products/sku-price-review-offline-supplier-price-list-margin-checker?utm_source=github&utm_medium=readme&utm_campaign=supplier_quote_skills)。批量版已实测读取示例中的 3 项成本，购买会给我们带来收入。以上试算和导出均可独立免费使用。
