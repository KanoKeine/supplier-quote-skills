# 网店商品表整理工具

[下载离线版和完整包](https://github.com/KanoKeine/supplier-quote-skills/releases/tag/catalog-v1.0.0) · [英文说明](../README.md)

下载 Store-Catalog-Prep.html，保存到本地，再用支持 JavaScript 的近期桌面浏览器打开。可切换中文。工具不登录网店，不自动联网，不会改价或提交订单。请保管好自己的源文件与导出文件。

## 用虚构样例练习

1. Shopify 样例共有 12 条数据，3 条可用，8 条待复核，1 条是商品附图。记录 7 和 8 的编号相同，成本不同，两条都会留下复核。原文中的 0018 保留前导零。
2. WooCommerce 样例采用分号分隔和小数逗号。8 条数据中，3 条可用，4 条待复核，1 条父商品跳过。变体没有成本时，不会套用父商品的值。
3. 搜索与筛选仅影响显示。导出完整检查表时包含所有记录。记录号从表头 1 开始，空行不计，引号包裹的多行描述算作同一条。
4. 有未解决问题时，需确认只导出可用行，或修复源表重新检查。输出列为 sku、cost、price、unit、currency。用表格软件打开时，把 SKU 作为文本导入。

## 使用自己的商品数据

- 请使用原表副本。选择英文列名的商品导出 CSV。一次只处理一种币种、一种销售单位、一种税费口径。请勿导入订单、顾客或支付信息。
- Shopify 需要 URL handle、SKU、Price、Cost per item。也兼容 Handle、Variant SKU 和 Variant Price。忽略国际市场价格。若存在 Status 列，同一商品标识只能出现 active 状态。只有商品标识、附图及图片元数据的行会跳过。
- WooCommerce 核心成本导出需要 Type、SKU、Regular price、Cost of goods。仅接收简单商品与变体。存在 Published 列时只接受 1。其他成本插件和本地化表头未必适用。
- 无发布状态列时需自行核实商品范围。若有 Currency 或 Currency code、Unit 或 Selling unit 列，需与设置相符。单位、币种和税费不自动换算。
- Shopify 划线价、WooCommerce 促销价或促销日期有值时，默认留待复核。选择采用基础价列，也只会读取 Shopify 的 Price 或 WooCommerce 的 Regular price。请另查实际促销状态。
- 编号缺失、重复、大小写或纯数字前导零等易混淆情况要复核。可能被识别为公式、含隐藏控制符或长度超过 160 字符的编号会留空，按记录号回查。金额必须为正数，整数部分至多 12 位，小数最多两位，不含千分位、币种符号。
- UTF-8 文本最大 8 MiB，最多 50,000 行、250 列和 100 万个数据单元格。逗号、制表符、分号均可作为分隔符。表头单行且不得为空或重复。

**请勿把导出结果上传回网店。** 五列表只供分析，不含保留商品和规格所需的完整信息。可配合[虚构报价单](../examples/quote.csv)在自己的表格中核对成本。若需要批量复核毛利和导出决策，可另购 [SKU Price Review](https://kanokeine-tools-shop.fourthwall.com/products/sku-price-review-offline-supplier-price-list-margin-checker?utm_source=github&utm_medium=readme_zh&utm_campaign=store_catalog_prep)。我们从销售中获得收入，整理工具自身免费。

完整包也包含 Node.js 20 以上可用的命令行程序。运行 `node cli.cjs --help` 查看参数，或参阅英文说明。此独立项目与 Shopify 和 WooCommerce 无隶属关系。采用 MIT 许可，使用了 AI 辅助制作。
