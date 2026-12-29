'use strict';
const Copy = {
en:{
 label:'WHOLESALE  /  SUPPLIER QUOTES',title:'When is an extra case cheaper?',lead:'Compare whole orders after minimums, price breaks and shipping. See how much space each saving needs.',
 demo:'Examples',new:'New quote',open:'Open CSV',need:'What do you need?',privacy:'Calculated on your device',requested:'Units needed',unit:'Unit',currency:'Currency',cap:'Spare units per SKU',unlimited:'No limit',
 space:'Use 0 for the exact quantity, or leave spare units blank for unlimited space. This limit applies separately to every SKU.',
 edit:'Supplier terms',more:'+ Offer',multiple:'A multiple of 2 means 2, 4, 6… cases. Each price applies to all cases once reached. Leave stock or free shipping blank if unspecified.',
 comparison:'Order comparison',trade:'What if you had more space?',pick:'Pick a spare capacity. Each step shows the first quantity that lowers the order total, or makes an order possible.',zero:'Exact units',any:'Unlimited space',
 export:'Keep a copy',save:'Save quotes CSV',report:'Comparison CSV',print:'Print this SKU',chosen:'One supplier for every SKU',cost:'Unit costs CSV',
 guide:'How it works',lesson:'Try MUG-02. Pier’s eight cases cost 448 plus 70 delivery. At ten cases, the lower price and free delivery bring the total to 504. You spend 14 less and store 12 more mugs.',trial:'Try the four-spare limit',
 scope:'What counts',limits:'Each SKU ships alone. Compare the same unit, currency, tax basis and quality. No combined freight, split orders, graduated tiers, holding costs or exchange rates. This tool places no orders.',
 next:'Next step · review unit costs against prices',csv:'Bring your own quotes',format:'Use a UTF-8 CSV with commas. Up to 1 MiB, 3,000 rows, 500 SKUs, 12 offers per SKU and 24 tiers per offer. Import SKU as text to keep leading zeros. Quotes stay in this tab until you leave. Save edits before closing.',
 template:'Sample CSV',note:'Kanokeine Tools · MIT · AI-assisted · v1.0.0',source:'Source & tests',offline:'Offline edition',
 switch:'Try a change of supplier',sample:'Example',yours:'Your data',replace:'Replace this sheet? Unsaved changes will be lost. Cancel to save a copy first.',change:'Discard this offer and all its prices?',remove:'Remove',delTier:'Delete tier',addTier:'+ Price break',
 offer:'Offer',units_per_case:'Units per case',min_cases:'Minimum cases',case_step:'Case multiple',from_cases:'From cases',case_price:'Price per case',delivery_fee:'Delivery fee',free_at_subtotal:'Free from subtotal',max_cases:'Stock in cases',
 optional:'Optional',each:'each',basePrice:'Required',na:'—',
 back:'Back to inputs',jump:'See results',best:'Lowest order total',same:'Tied on total',cases:'Cases',units:'Delivered',extra:'Spare units',paid:'Goods',freight:'Delivery',held:'Needs more space',sold:'Insufficient stock',none:'No offer fits',noneHint:'Check the inventory cap, case minimum and available stock below.',offerStock:'{0} cases needed. Supplier stock is too low.',offerSpace:'The first eligible order is {0} cases and needs {1} spare units.',
 chosenPlan:'{0} cases · {1} {2} delivered · {3} extra',equation:'{0} × {1} per case + {2} delivery',saving:'Ordering {0} cases instead of {1} saves {2}. The smaller order costs {3}.',eachCost:'Per delivered unit {0} · per requested unit {1}',from:'All cases priced at the {0} case tier',tie:'Equal totals. The first option leaves the least surplus. Equal quantities are sorted by label.',step:'{0} extra',noSteps:'No supplier can fill this demand with current stock.',
 record:'Sheet row {0}',skuCount:'{0} SKU(s) · {1} offer(s). A quote file contains your terms. The comparison includes the current space limit. Opening a quote file resets this limit.',
 select:'Select a supplier',exact:'Exporting {0} for all {1} SKU(s). Every cost divides exactly into cents. Keep the comparison for the quantities behind these costs.',choose:'Choose an offer by name to export its delivered unit costs. No rounding or automatic substitutions.',
 invalid:'Finish the fields before comparing or exporting.',size:'Check limits. Up to 1 MiB, 3,000 rows, 500 SKUs, 12 offers per SKU and 24 price tiers per offer.',encoding:'Use UTF-8 text.',quote:'Unexpected quote in CSV.',shape:'Wrong number of columns or a field is too long.',header:'Keep every header from the sample exactly once.',empty:'No quotes found.',integer:'Use a positive whole number up to 10 digits.',amount:'Use up to 12 whole digits and two decimal places. Example 12.50.',positive:'Enter a positive amount.',name:'Use 1 to 120 visible characters. Do not begin with =, +, - or @.',currencyError:'Use three uppercase letters such as USD.',basis:'Demand, unit or currency differ within this SKU.',terms:'Terms differ within one offer. Give variants separate names.',duplicate:'This price break appears twice within the same offer.',base:'Set a base price starting at 1 case.',extraError:'Use a whole number from 0 to 9999999999 or leave blank.',missing:'This offer cannot cover the entire sheet. Check SKU {0}.',fraction:'Unit cost for SKU {0} is a fraction of a cent. Review the comparison instead.',readError:'Could not load this file. The previous sheet is still shown.',collision:'Give each offer and SKU its own name.',over:'Needs more than the field limit. Try unlimited space.',row:'Row {0}',offerShort:'Offer {0}',unknown:'Recheck this entry.',current:'Current choice',discard:'Switch SKU? Invalid edits to this item would be lost.',fileFail:'File rejected. The previous sheet is unchanged.',saveErr:'Could not save the file on this device.'
},
zh:{
 label:'批发采购  /  供应商比价',title:'多订一箱，什么时候更划算？',lead:'把箱规、起订量、阶梯价格和运费一起算，看看多留多少库位能省下多少钱。',
 demo:'示例',new:'新报价',open:'导入 CSV',need:'采购需求',privacy:'所有计算均在本机完成',requested:'需求数量',unit:'计量单位',currency:'币种',cap:'每种商品最多多买',unlimited:'不限',
 space:'填 0 代表只能买刚好的数量，留空表示库位不限。每种商品分别按这个上限计算。',
 edit:'供应商报价',more:'+ 添加报价',multiple:'箱数倍数为 2 时，只能买 2、4、6… 箱。达到某一档后，整单按该档箱价计算。不限库存或没有包邮条件时，对应字段留空。',
 comparison:'整单比较',trade:'多预留一些库位会怎样？',pick:'点选最多能多放的数量。只列出首次可以买到、或能让总价再降低的档位。',zero:'刚好够用',any:'库位不限',
 export:'保留结果',save:'保存报价 CSV',report:'导出比较 CSV',print:'打印当前商品',chosen:'整表使用同一家供应商',cost:'导出单件成本 CSV',
 guide:'怎么理解结果',lesson:'以 MUG-02 为例。Pier 报价中，8 箱货款 448 加运费 70，共 518。订 10 箱后降价又包邮，共 504。省了 14 美元，需要再放下 12 个杯子。',trial:'试试只能多放 4 件',
 scope:'适用条件',limits:'每个商品独立发货，按同质量、同计量单位、同币种、同税费口径比较。没有合单运费、拆单采购、分段累进价、库存持有成本或换汇计算。本工具不会下单。',
 next:'下一步 · 按单件成本复核售价',csv:'导入自己的报价',format:'使用 UTF-8 逗号分隔 CSV。文件最多 1 MiB、3,000 行、500 种商品，每种商品最多 12 份报价，每份最多 24 档。用表格软件时按文本导入 SKU，以保留开头的零。关页前请保存更改。',
 template:'下载示例 CSV',note:'Kanokeine Tools · MIT 开源 · AI 辅助制作 · v1.0.0',source:'源码与测试',offline:'下载离线版',
 switch:'试试切换供应商',sample:'示例商品',yours:'当前商品',replace:'要替换本页报价吗？未保存的修改会丢失。可先取消，保存报价副本。',change:'移除这家供应商的报价和全部价格档位？',remove:'移除',delTier:'删除价格档位',addTier:'+ 新增价格档',
 offer:'报价名称',units_per_case:'每箱件数',min_cases:'最少订几箱',case_step:'箱数倍数',from_cases:'生效箱数',case_price:'每箱价格',delivery_fee:'运费',free_at_subtotal:'满多少货款包邮',max_cases:'库存箱数',
 optional:'可留空',each:'件',basePrice:'必填',na:'—',
 back:'返回报价',jump:'查看整单比较',best:'整单最低价',same:'并列最低',cases:'订购箱数',units:'到货数量',extra:'多买数量',paid:'货款',freight:'运费',held:'库位不够',sold:'供应商库存不足',none:'没有符合条件的报价',noneHint:'请检查可多买的数量、起订箱数和供应商库存。',offerStock:'至少需要 {0} 箱，超过供应商库存。',offerSpace:'最少要订 {0} 箱，需要能多存 {1} 件。',
 chosenPlan:'订 {0} 箱 · 到货 {1} {2} · 多买 {3}',equation:'{0} 箱 × 每箱 {1} + 运费 {2}',saving:'订 {0} 箱比订 {1} 箱省 {2}，较小的一单需付 {3}。',eachCost:'按到货数量每件 {0} · 按需求数量每件 {1}',from:'整单采用 {0} 箱起的价格',tie:'多家总价相同，先显示剩余库存较少的方案。数量相同按名称排序。',step:'多放 {0}',noSteps:'在可供应的库存内，没有能满足需求的方案。',
 record:'表内第 {0} 行',skuCount:'共 {0} 种商品、{1} 份报价。报价文件保存供应条款，比较表同时保存本轮的库位上限。重新导入报价文件时，库位上限会重置。',
 select:'选择一家报价',exact:'整表的 {1} 种商品将使用 {0} 的单件成本，均能精确到分。请同时保留比较表以便复核数量。',choose:'明确选择同一份报价再导出各商品的含运费单件成本。不会自动替换供应商或四舍五入。',
 invalid:'请先补全并检查字段，之后才能比较和导出。',size:'请核对上限。文件最多 1 MiB、3,000 行、500 款商品，每种最多 12 份报价，每份最多 24 档。',encoding:'请使用 UTF-8 文本。',quote:'CSV 引号不完整或位置错误。',shape:'字段数量错误或字段过长。',header:'请保留示例的完整表头，各列只写一次。',empty:'没有找到报价。',integer:'请填不超过 10 位的正整数。',amount:'金额最多 12 位整数和 2 位小数，例如 12.50。',positive:'请输入大于 0 的金额。',name:'名称限 1 到 120 个可见字符，开头不能是 =、+、- 或 @。',currencyError:'币种用三个大写英文字母，例如 CNY。',basis:'同一商品的需求量、单位或币种不一致。',terms:'同一报价的条件不一致，不同方案需用不同报价名称。',duplicate:'同一报价里有重复的生效箱数。',base:'需包含从第 1 箱开始的基础价。',extraError:'请填 0 到 9999999999 的整数，或留空。',missing:'该供应商无法覆盖整表，请核对商品 {0}。',fraction:'商品 {0} 的单件成本无法精确到分，请改用比较表复核。',readError:'无法读取文件，保留了原有报价。',collision:'请为不同的报价和商品使用不同名称。',over:'数量超出输入范围，仍可选择库位不限。',row:'第 {0} 行',offerShort:'报价 {0}',unknown:'请检查这项输入。',current:'当前选择',discard:'切换商品会放弃当前无效的修改，确认切换吗？',fileFail:'未导入，保留了原有报价。',saveErr:'在本机保存文件失败。'
}
};
