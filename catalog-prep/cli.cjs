#!/usr/bin/env node
'use strict';
// Local files or stdin only. Writes to stdout and stderr, never to the product file.
const fs=require('node:fs');
const C=require('./src/catalog.js');
const help=`Usage
  node cli.cjs products.csv --unit each --currency USD [options]
  node cli.cjs - --unit pack-6 --currency EUR --decimal comma --output report

Exactly one store export. Use - for standard input. Options are separate tokens.
  --unit        Confirm one unit label for the whole export
  --currency    Confirm one three-letter currency for the whole export
  --decimal     dot (default) | comma
  --delimiter   auto (default) | comma | semicolon | tab
  --promotions  hold (default) | base
  --output      catalog (default) | held | report | summary
  --allow-held  Explicitly export a partial catalog when records need review

An incomplete catalog is withheld by default. Inspect --output report first.
Base uses Shopify Price or WooCommerce Regular price. It ignores sale schedules.
No price updates, uploads, downloads or supplier requests. Do not import the result
back into your store. The CSV is for analysis only.`;
function check(ok){if(!ok)throw Error('Check arguments with --help');}
function read(fd) {
  const parts=[],buf=Buffer.alloc(65536);
  let total=0;
  while (true) {
    const n=fs.readSync(fd,buf,0,buf.length,null);
    if (!n) break;
    total+=n;
    if (total>C.LIMIT.bytes) throw Error('size');
    parts.push(Buffer.from(buf.subarray(0,n)));
  }
  return C.decode(Buffer.concat(parts));
}
function run(args) {
  if (args.length===1 && args[0]==='--help') return console.log(help);
  const name=args.shift(), opt=Object.create(null);
  check(name&&!name.startsWith('--'));
  let partial=false;
  while (args.length) {
    const a=args.shift();check(a.startsWith('--'));
    if(a==='--allow-held'){check(!partial);partial=true;continue;}
    const k=a.slice(2);
    check(['unit','currency','output','decimal','delimiter','promotions'].includes(k)&&!Object.hasOwn(opt,k));
    const v=args.shift(); check(v&&!v.startsWith('--'));
    opt[k]=v;
  }
  const target=opt.output||'catalog';
  check(['catalog','report','held','summary'].includes(target));
  check(target==='catalog'||!partial);
  const stdin=name==='-';
  const fd=stdin?0:fs.openSync(name,'r');
  let text;
  try {
    if(!stdin&&!fs.fstatSync(fd).isFile())throw Error('A regular local file is required');
    text=read(fd);
  } finally {if (!stdin) fs.closeSync(fd);}
  const r=C.inspect(text,opt), {records,...info}=r;
  const {input,ready,hold,skip}=r.stats;
  if(target==='summary')return console.log(JSON.stringify(info,null,2));
  console.error(r.profile+' / '+input+' records / '+ready+' ready / '+hold+' held / '+skip+' skipped');
  if(!r.statusChecked)console.error('No publication status column. Verify source scope.');
  if(r.counts.base_price)console.error('Promotions present. Using exported base fields for '+r.counts.base_price+' records.');
  if(target==='catalog'&&(!ready||(!partial&&hold))) {
    console.error(!ready?'No ready rows.':'Catalog withheld. Inspect --output report, then fix the source or add --allow-held.');
    process.exitCode=2;return;
  }
  process.stdout.write(C.exportCSV(r,target));
}
try {run(process.argv.slice(2));}
catch(e) {
  console.error('Store Catalog Prep / '+(e.syscall?'Cannot read local file':e.message));
  process.exitCode=1;
}
