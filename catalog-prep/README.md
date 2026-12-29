# Store Catalog Prep

Turn a Shopify or WooCommerce product export into a five-column CSV for a cost review. Catch duplicate SKUs, missing costs and ambiguous promotional prices first. Run the tool locally in English or Simplified Chinese. No store login, API token, app installation or server is needed.

**[Get the offline file or the complete kit](https://github.com/KanoKeine/supplier-quote-skills/releases/tag/catalog-v1.0.0)** · [中文说明](docs/zh-CN.md) · [Shopify example](examples/shopify-products.csv) · [WooCommerce example](examples/woo-products.csv)

![The sample has 12 records, 3 ready rows, 8 held rows and 1 image row. Two rows share CARD-7 with conflicting costs.](docs/sample.svg)

## First run

Download `Store-Catalog-Prep.html` from the release and open the saved file in a recent desktop browser with JavaScript enabled. If your browser or organization blocks local HTML, use the Node.js command below. The file contains the complete app and two fictional examples.

1. Open the Shopify sample. Check records 7 and 8. Both use `CARD-7` with different costs. Neither should be selected for a review without checking the original export.
2. Pick the WooCommerce sample. A variable parent is skipped. A variation with no exported cost needs review, even if the parent has a cost.
3. Choose **a copy of your product export**, with English column names. Confirm the currency and unit sold. Check the decimal mark and run the check. Work on one currency, tax basis and sales unit at a time. Keep order and customer data out of the file.
4. Download the full audit. Use the record numbers to resolve issues in your source. Record 1 is the header. Empty lines are ignored and a quoted multiline description is one record.
5. Export the catalog. If any records are held, you must explicitly accept a partial catalog or fix the source and run it again. The search box and filters affect the display only.

The catalog is for analysis. **Never reimport it into a store.** It lacks product and variant fields required to preserve your listings. No call is made to a live shop, and no prices change. Keep your source and exports private. The optional seller link opens a separate external store if clicked.

## Column rules

| Product file | Required English names | Price used |
| --- | --- | --- |
| Shopify | URL handle, SKU, Cost per item, Price | Price in the base columns |
| Earlier Shopify headings | Handle, Variant SKU, Cost per item, Variant Price | Variant Price |
| WooCommerce core with costs enabled | Type, SKU, Cost of goods, Regular price | Regular price |

See the [Shopify product CSV reference](https://help.shopify.com/en/manual/products/import-export/using-csv), [WooCommerce product exports](https://woocommerce.com/document/product-csv-importer-exporter/) and [WooCommerce core cost fields](https://woocommerce.com/document/woocommerce-cost-of-goods-sold-cogs/). This independent project is unaffiliated with both platforms. Localized headings, inventory-only exports and third-party cost plugins can have other schemas.

- **IDs.** Leading zeros are preserved as text in the CSV bytes. Import the column as text in your spreadsheet. Original letter case is retained. Repeated IDs and near matches after Unicode compatibility normalization, uppercase conversion or removing leading zeros in digit-only IDs go to review. IDs with outer spaces, a scientific-notation pattern, a dangerous spreadsheet prefix, hidden controls or more than 160 characters are held. Risky and overlong IDs are omitted from reports.
- **Shopify.** Rows with only a handle, image URL and optional image metadata are skipped. Other rows with no SKU need attention. When present, Status must resolve to just active for the entire handle. Market prices are ignored. A populated compare-at field triggers a review.
- **WooCommerce.** Simple products and variations are eligible, including virtual and downloadable types. Variable parents are skipped. No cost or SKU is inherited. Other product types and unpublished rows are held. A populated sale price or sale date triggers a review.
- **Promotions.** The default holds the affected records. Choosing base fields allows them if they pass other checks. This never substitutes a sale price, compare-at value or market price. Your actual live selling price can differ. Check active promotions separately.
- **Scope.** When status is absent, verify publication scope yourself. If Unit or Selling unit and Currency or Currency code columns are present, their values must match the confirmed settings. No unit or currency conversion takes place. Check any other custom columns separately.
- **Limits.** UTF-8, up to 8 MiB, 50,000 records, 250 columns, 1 million data cells and 524,288 characters per field. Use a comma, tab or semicolon separator. Column names must be unique and on one line. Use positive costs and prices through 999999999999.99 with at most two decimals, a consistent decimal mark, no grouping and no currency symbols. The review holds blanks, zeros, negative amounts and ambiguous numbers.

## Local command line

Use the full ZIP or the repository folder, with Node.js 20 or newer. No packages to install. Commands print to standard output. Redirect only to a **new** filename, as shell redirection can overwrite an existing file even when the check fails.

```sh
node cli.cjs examples/shopify-products.csv --currency USD --unit each --output report
node cli.cjs examples/woo-products.csv --currency USD --unit each --decimal comma --output summary
node cli.cjs examples/shopify-products.csv --currency USD --unit each --allow-held
node cli.cjs --help
```

Use `-` for standard input. Output choices are `catalog`, `report`, `held` and `summary`. Exit 0 means the selected report was produced. Exit 1 indicates an invalid file or option. Exit 2 withholds a catalog with no ready rows or with held rows and no explicit permission to export a partial file. The summary contains counts and settings, without source names, prices or identifiers.

All three product examples give the same three eligible rows using the documented settings.

```csv
sku,cost,price,unit,currency
0018,6.00,10.00,each,USD
MUG-02,8.40,14.00,each,USD
BAG-19,12.00,21.00,each,USD
```

## Compare with a real supplier quote

Pair the output with [a sample incoming quote](examples/quote.csv) using your own spreadsheet. For `0018`, the new cost is 6.72 against a selling price of 10.00. The gross margin becomes 32.8% before costs absent from the file.

For batch matching, margin checks and a decision log, we also sell [SKU Price Review](https://kanokeine-tools-shop.fourthwall.com/products/sku-price-review-offline-supplier-price-list-margin-checker?utm_source=github&utm_medium=readme&utm_campaign=store_catalog_prep). The example catalogs and quote were tested with its command-line importer. We earn revenue from sales. This free converter works independently.

## Inspect or rebuild

The entry point `build.cjs` joins the source and examples into a single HTML file with script and style hashes. The tests exercise the parser, CLI and application commands in memory.

```sh
node build.cjs
node tests/test.cjs
node tests/controls.cjs
```

[MIT license](LICENSE) · Kanokeine Tools · Developed with AI assistance.
