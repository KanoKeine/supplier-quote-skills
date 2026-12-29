<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-__SCRIPT_DIGEST__'; style-src 'sha256-__CSS_DIGEST__'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Store Catalog Prep · Kanokeine Tools</title><style>__STYLES__</style></head>
<body><noscript>Please enable JavaScript to use this local file. 本地工具需要启用 JavaScript。</noscript>
<header><div class="wrap nav"><span class="brand"><span class="icon" aria-hidden="true">▥</span> Kanokeine Tools</span><div><span class="minor" data-t="offline"></span> <button id="lang" type="button">简体中文</button></div></div></header>
<main class="wrap">
<section class="intro"><span class="eyebrow" data-t="product"></span><h1 data-t="title"></h1><p data-t="desc"></p></section>
<section class="card">
<div class="top"><h2 data-t="source"></h2><div class="cluster"><button id="shop" data-t="shopSample"></button><button id="woo" data-t="wooSample"></button><label for="file" class="btn primary" data-t="choose"></label><input class="upload" id="file" type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"></div></div>
<div class="source"><span id="fileName"></span> <span class="accent" id="demo"></span></div>
<div class="fields">
<label><span data-t="currency"></span><input id="currency" placeholder="USD" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
<label><span data-t="unit"></span><input id="unit" placeholder="each" maxlength="48" autocomplete="off" spellcheck="false"></label>
<label><span data-t="decimal"></span><select id="decimal"><option value="dot">12.50</option><option value="comma">12,50</option></select></label>
<label><span data-t="delimiter"></span><select id="delimiter"><option value="auto" data-t="auto"></option><option value="comma" data-t="comma"></option><option value="semicolon" data-t="semicolon"></option><option value="tab" data-t="tab"></option></select></label>
<label><span data-t="promoLabel"></span><select id="promotions"><option value="hold" data-t="promoHold"></option><option value="base" data-t="promoUse"></option></select></label>
<button class="primary" id="go" data-t="go"></button></div>
<p class="micro" data-t="terms"></p><details><summary data-t="formats"></summary><p data-t="formatInfo"></p><p data-t="limits"></p><p data-t="promoInfo"></p></details>
</section>
<p id="feedback" role="status" aria-live="polite"></p>
<section id="result" hidden>
<div class="top results"><h2 data-t="result"></h2><span id="profile"></span></div>
<div class="metrics" id="metrics" role="group" aria-label="Filter"></div>
<div class="card rows">
<div class="top"><div><h2 id="tableTitle"></h2><span class="minor" data-t="recordInfo"></span></div><input id="search" type="search" aria-label="SKU" placeholder="SKU" maxlength="160" autocomplete="off" spellcheck="false"></div>
<p class="micro" id="notes"></p>
<div class="scroller" tabindex="0"><table><thead><tr><th data-t="record"></th><th data-t="status"></th><th>SKU</th><th class="num" data-t="cost"></th><th class="num" data-t="price"></th><th data-t="issues"></th></tr></thead><tbody id="data"></tbody></table></div>
<div class="top pages"><span id="range" role="status"></span><div class="cluster"><button id="prev" data-t="prev"></button><button id="next" data-t="next"></button></div></div></div>
<div class="card save">
<h2 data-t="save"></h2>
<p data-t="scope"></p><div class="cluster"><button id="report" data-t="report"></button><button id="held" data-t="held"></button></div>
<hr><p id="limitDescription"></p><label class="check" id="partial"><input type="checkbox" id="approve"><span data-t="approve"></span></label>
<button id="catalog" class="primary" data-t="catalog"></button><p class="micro" data-t="guard"></p>
</div></section>
<aside class="next"><h2 data-t="followup"></h2><p data-t="pitch"></p><a id="store" href="https://kanokeine-tools-shop.fourthwall.com/products/sku-price-review-offline-supplier-price-list-margin-checker?utm_source=github&amp;utm_medium=local_tool&amp;utm_campaign=store_catalog_prep" rel="noopener noreferrer" target="_blank" data-t="link"></a><p class="micro" data-t="disclose"></p></aside>
<footer><strong>Store Catalog Prep 1.0</strong><p data-t="foot"></p></footer></main><script>__SCRIPT__</script></body></html>
