<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-__CSS_HASH__'; script-src 'sha256-__JS_HASH__'; object-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#183c36">
<meta name="description" content="Compare supplier quotes by total order cost. Explore case packs, MOQs, quantity discounts, shipping thresholds and spare storage. Free, local and open source.">
<title>Case Breaks · Case pack, MOQ &amp; supplier quote calculator</title>
<style>__CSS__</style></head>
<body>
<header><div class="wrap nav"><a href="#compare" class="brand"><svg xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true" viewBox="0 0 40 42" width="34" height="36"><path d="M20 1 39 10 20 19 1 10Z" fill="#ffc178"/><path d="M1 13 19 22V41L1 31Z" fill="#f28760"/><path d="M22 22 39 13 39 31 22 41Z" fill="#c6e4d1"/><path d="m8 18 4 2v8l-2-2-2 .1z" fill="#fff6e8"/></svg>Case Breaks</a>
<div class="row"><a class="sub" data-i="guide" href="#guide">How it works</a>
<button id="lang" class="ghost" type="button">简体中文</button></div></div></header>
<main class="wrap">
<noscript>JavaScript is required for the calculator. 本工具需要启用 JavaScript。</noscript>
<section class="intro">
<div><span class="tag" data-i="label">SUPPLIER QUOTES / 01</span>
<h1 data-i="title">When is an extra case cheaper?</h1>
<p data-i="lead">Compare whole orders after minimums, price breaks and shipping. See how much space each saving needs.</p></div>
<svg xmlns:xlink="http://www.w3.org/1999/xlink" class="diagram" viewBox="0 0 284 125" aria-hidden="true">
<defs>
<g id="carton" stroke="#1c4138" stroke-width="1.6" stroke-linejoin="round">
<path fill="#f9c487" d="m0 16 34-16 35 16-35 17z"/>
<path fill="#f7a066" d="m0 16 34 17v36L0 51z"/>
<path fill="#ee814e" d="m34 33 35-17v35L34 69z"/>
<path fill="#fff6dd" d="m14 9 7-3.1 35 16.4v14l-4-1-3 4v-14z"/>
<path d="m6 38 10 5m-10-1 7 3.5"/></g>
</defs>
<path d="m14 77 85 43 173-82-86-34" fill="none" stroke="#83a195" stroke-width="2" stroke-dasharray="4 6"/>
<path d="m12 87 60 30 197-7-94-40" fill="#e1e9dc"/>
<use xlink:href="#carton" x="27" y="37"/><use xlink:href="#carton" x="103" y="37"/><use xlink:href="#carton" x="178" y="37"/>
<path d="M211 4v21l-6-6m6 6 6-6" stroke="#bc552d" fill="none" stroke-width="3"/>
</svg>
</section>
<div class="bar" id="compare">
  <label class="sku-select" for="product"><span id="dataKind"></span><select id="product"></select></label>
  <div class="row"><button id="example" data-i="demo">Examples</button><button id="blank" data-i="new">New quote</button>
  <button id="upload" class="main" data-i="open">Open CSV</button>
  <input type="file" id="file" accept="text/csv,.csv" hidden></div>
</div>
<p id="notice" role="status" hidden></p>
<div id="content">
  <div class="panel input-top">
    <div class="topline"><h2 data-i="need">What do you need?</h2><span class="soft" data-i="privacy">Calculated on your device</span></div>
    <div class="grid basis">
       <label><span>SKU</span><input id="sku"  autocomplete="off" spellcheck="false" dir="auto"></label>
       <label><span data-i="requested">Units needed</span><input id="requested" inputmode="numeric" autocomplete="off" ></label>
       <label><span data-i="unit">Unit</span><input id="unit"  autocomplete="off" dir="auto"></label>
       <label><span data-i="currency">Currency</span><input id="currency" autocomplete="off"  autocapitalize="characters" placeholder="USD"></label>
       <label><span data-i="cap">Spare units per SKU</span><input id="cap" inputmode="numeric" autocomplete="off"  placeholder="No limit"></label>
    </div>
    <p class="hint" data-i="space">Use 0 for the exact quantity, or leave spare units blank for unlimited space. This limit applies separately to every SKU.</p>
  </div>
  <section id="message" role="alert" hidden></section>
  <a class="quick" id="quick" href="#results"></a>
  <div class="split">
    <div class="edit">
      <div class="topline"><h2 data-i="edit">Supplier terms</h2><button id="add" class="small" data-i="more">+ Offer</button></div>
      <div id="terms"></div>
      <p class="hint" data-i="multiple">A multiple of 2 means 2, 4, 6… cases. Each price applies to all cases once reached. Leave stock or free shipping blank if unspecified.</p>
    </div>
    <section id="results" tabindex="-1" aria-labelledby="result-title">
      <div class="topline"><h2 data-i="comparison" id="result-title">Order comparison</h2><span id="basis-name" class="tag"></span></div>
      <div id="winner" class="deep" role="status" aria-live="polite" aria-atomic="true"></div>
      <div class="panel options"><h3 data-i="trade">What if you had more space?</h3>
        <p class="hint" data-i="pick">Pick a spare capacity. Each step shows the first quantity that lowers the order total, or makes an order possible.</p>
        <div id="steps"></div>
        <div class="row"><button id="zero" class="small" data-i="zero">Exact units</button><button id="any" class="small" data-i="any">Unlimited space</button></div>
      </div>
      <div id="quotes"></div><a class="quick" href="#compare" data-i="back">Back to inputs</a>
    </section>
  </div>
  <section class="panel download" id="download">
    <h2 data-i="export">Keep a copy</h2>
    <p class="hint" id="count"></p>
    <div class="row"><button id="save" data-i="save">Save quotes CSV</button>
      <button id="report" class="main" data-i="report">Comparison CSV</button>
      <button id="print" data-i="print">Print this SKU</button></div>
    <div class="cost"><label><span data-i="chosen">One supplier for every SKU</span><select id="supplier"></select></label>
      <button id="cost" data-i="cost">Unit costs CSV</button></div>
    <p class="hint" id="exportInfo" role="status"></p>
  </section>
</div>
<section class="guide" id="guide">
  <div><h2 data-i="guide">How it works</h2><p data-i="lesson">Try MUG-02. Pier's eight cases cost 448 plus 70 delivery. At ten cases, the lower price and free delivery bring the total to 504. You spend 14 less and store 12 more mugs.</p>
  <button id="trial" data-i="trial">Try the four-spare limit</button></div>
  <div><h3 data-i="scope">What counts</h3><p data-i="limits">Each SKU ships alone. Compare the same unit, currency, tax basis and quality. No combined freight, split orders, graduated tiers, holding costs or exchange rates. This tool places no orders.</p>
  <a href="https://github.com/KanoKeine/supplier-quote-skills#move-selected-costs-into-a-price-review" data-i="next" rel="noreferrer">Next step · review unit costs against prices</a></div>
  <div><h3 data-i="csv">Bring your own quotes</h3><p data-i="format">UTF-8 CSV, comma separated. Download an example for column names and formats. Import SKU as text to preserve leading zeros.</p>
  <div class="row"><button id="template" data-i="template">Sample CSV</button><button id="switch" data-i="switch">Compare two deliveries</button></div></div>
</section>
<footer><span data-i="note">Kanokeine Tools · MIT · AI-assisted · v1.0.0</span>
  <a data-i="source" href="https://github.com/KanoKeine/supplier-quote-skills/tree/main/case-breaks" rel="noreferrer">Source &amp; tests</a>
  <a data-i="offline" href="https://github.com/KanoKeine/supplier-quote-skills/releases/tag/cases-v1.0.0" rel="noreferrer">Offline edition</a>
</footer>
</main>
<script>__JS__</script>
</body></html>
