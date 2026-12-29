'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const lib=require('../src/catalog.js');
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,'examples',name+'.csv'),'utf8');
const dot={unit:'each',currency:'USD'}, comma={...dot,decimal:'comma'};
const table=(s,cfg=dot)=>lib.inspect(s,cfg);
const shop=read('shopify-products'), woo=read('woo-products'), early=read('shopify-earlier');
const one='URL handle,SKU,Cost per item,Price\n';
const wc='Type,SKU,Cost of goods,Regular price\n';
const cmp=(a,b)=>assert.deepStrictEqual(a,b);
const err=(fn,code)=>assert.throws(fn,e=>e.code===code);
const held=s=>table(s).records[0].issues;
const catalog='sku,cost,price,unit,currency\r\n0018,6.00,10.00,each,USD\r\nMUG-02,8.40,14.00,each,USD\r\nBAG-19,12.00,21.00,each,USD\r\n';
const samples=[table(shop),table(woo,comma),table(early)];
for(const r of samples) cmp(lib.exportCSV(r),catalog);
const [a,b,d]=samples;
cmp(a.stats,{input:12,ready:3,hold:8,skip:1});
cmp(b.stats,{input:8,ready:3,hold:4,skip:1});
cmp(d.stats,{input:4,ready:3,hold:0,skip:1});
cmp(a.statusChecked,true);cmp(d.statusChecked,false);
cmp(a.counts.image,1);cmp(a.counts.duplicate,2);cmp(a.counts.similar,2);
cmp(b.counts.parent,1);cmp(b.counts.blank_cost,1);
cmp(table(woo,{...comma,promotions:'base'}).stats.ready,4);
cmp(table(woo,{...comma,promotions:'base'}).records[5].price,'10.00');
cmp(table(shop,{...dot,promotions:'base'}).records[7].price,'19.00');
cmp(table(shop.replace('10.00','0')).stats.ready,2);
cmp(lib.exportCSV(a,'held').trim().split('\r\n').length,9);
cmp(lib.exportCSV(a,'report').trim().split('\r\n').length,13);
cmp(lib.parse('\uFEFFH1,H2\r\n"x\ny","q""uote"\r\n \t,s\r').rows,[['x\ny','q"uote'],[' \t','s']]);

cmp(lib.parse('A;B;D\n1;2;3\n', 'semicolon').rows,[['1','2','3']]);
cmp(lib.parse('"A;B",C\n"x;y",z').rows,[['x;y','z']]);
cmp(lib.parse('A\tB\rx\ty\n').rows,[['x','y']]);
for (const [s,expect] of [
  ['a,b\n"test,b','quotes'],['a,b\na,"b"oops','quotes'],['a,b\nab",t','quotes'],
  ['a,b,c\n1,2','width'],['a,b\n1,2,3','width'],['a,B, b \n1,2,3','headers'],
  ['a,,b\nx,y,z','headers'],['a,b\n\n','empty'],['colA\nx','separator'],
  ['s,k;z\nx,y;z','separator'],['a,b\nx,\0','encoding'],
  ['A,B\n'+'x'.repeat(524289)+',s','field_limit'],
  [Array.from({length:251},(_,i)=>'c'+i).join(',')+'\n','columns'],
  ['a,b\n'+'x,y\n'.repeat(50001),'capacity'],
  ['x'.repeat(lib.LIMIT.bytes+1),'size']]) err(()=>lib.parse(s),expect);
err(()=>lib.decode(Buffer.from([0xc0,0x80])),'encoding');
err(()=>lib.decode(Buffer.alloc(lib.LIMIT.bytes+1)),'size');
err(()=>lib.inspect(shop,{}),'currency');
err(()=>table(shop,{...dot,currency:'EU'}),'currency');
err(()=>table(shop,{...dot,unit:' @store'}),'unit');
err(()=>table(shop,{...dot,unit:'S\tU'}),'unit');
err(()=>table(shop,{...dot,unit:'kg'.repeat(30)}),'unit');
err(()=>table(shop,{...dot,promotions:'sale'}),'promotions');
err(()=>table(shop,{...dot,decimal:'space'}),'decimal');
err(()=>table(shop,{...dot,delimiter:'colon'}),'separator');
err(()=>table('SKU,Cost per item,Price\nx,3,7'),'missing_column');
err(()=>table('URL handle,SKU,Cost per item,Price,Variant Price\nh,x,3,7,8'),'ambiguous');
err(()=>table('SKU,price\nx,7'),'missing_cost');
err(()=>table('SKU,Cost of goods,Cost per item\nx,7,2'),'mixed');
err(()=>lib.exportCSV(a,'raw'),'output_mode');
for (const val of ['0','0.00','-1','1,000','20.000','$.05','2.','3x','+1','1234567890123','NaN','3e3','(1)']) cmp(lib.money(val,'dot'),'');
cmp(lib.money('999999999999.99','dot'),'999999999999.99');
cmp(lib.money('001,02','comma'),'1.02');cmp(lib.money('10.8','dot'),'10.80');
cmp(lib.money('000.01','dot'),'0.01');cmp(lib.money('1,25','dot'),'');
cmp(lib.money('1.25','comma'),'');cmp(lib.money('0,001','comma'),'');
cmp(held(one+'h,,4,9'),['blank_sku']);
cmp(held(one+',x,4,9'),['handle']);
cmp(held(one+'h,55 ,4,9'),['outer_space']);
cmp(held(one+'h,1E+18,4,9'),['scientific']);
cmp(held(one+'h,sku,,0'),['blank_cost','invalid_price']);
cmp(held(one+'h,sku,0,'),['invalid_cost','blank_price']);
cmp(held(wc+'variation,ABC,,9'),['blank_cost']);
cmp(held(wc+'grouped,ABC,4,9'),['type']);
cmp(held(wc+'"simple, virtual, downloadable",ABC,4,9'),[]);
cmp(held(wc+'variable,ABC,4,9'),[]);
cmp(table(wc+'variable,ABC,4,9').stats.skip,1);
cmp(table(one+'h,S,4,9\nh,S,,9').stats.ready,0);
cmp(table(one+'h,0018,4,9\nq,18,6,9').counts.similar,2);
cmp(table(one+'h,Ab,4,9\nq,ＡＢ,6,9').counts.similar,2);
cmp(table(one+'h,018A,4,9\nq,18A,6,9').stats.ready,2);
cmp(table(one+'h,__proto__,4,9\nh,prototype,4,9\nh,constructor,4,9').stats.ready,3);
cmp(held(one.trim()+',Unit,Currency\nh,X,3,6,box,CAD'),['currency_conflict','unit_conflict']);
cmp(held(one.trim()+',Unit,Currency\nh,X,3,6,each,usd'),[]);
const status=one.trim()+',Status\n';
cmp(table(status+'h,A,3,6,\nh,B,5,8,active').stats.ready,2);
cmp(table(status+'h,A,3,6,draft\nh,B,5,8,active').stats.hold,2);
cmp(table(status+'h,A,3,6,\nh,B,5,8,').stats.hold,2);
cmp(table(one.trim()+',Product image URL,Title\nh,,,,example,').stats.skip,1);
cmp(table(one.trim()+',Product image URL,Title\nh,,,,example,Item').stats.hold,1);
cmp(table(one.trim()+',Product image URL\nh,A,,,example').stats.hold,1);
cmp(table(one.trim()+',Price / EU\nh,A,4,,9').stats.hold,1);
for(const v of ['=1+1','+2','-1','@ref','  @value','＋120','\u200b=1','\u202eabc','\tX','\uFEFF42','＝1','＠cmd',"'hello"]){
  const r=table(one+'h,'+v+',4,9');
  cmp(r.records[0].issues,['unsafe_sku']);cmp(r.records[0].sku,'');
  assert.ok(!lib.exportCSV(r,'report').includes(v));
}
cmp(lib.parse(lib.exportCSV(table(one+'h,"B,""S",4,9'))).rows[0][0],'B,"S');
const command=(args,input=shop)=>spawnSync(process.execPath,['cli.cjs','-','--unit','each','--currency','USD',...args],{input,cwd:root,encoding:'utf8'});
let r=command([]);cmp(r.status,2);cmp(r.stdout,'');
r=command(['--allow-held']);cmp(r.status,0);cmp(r.stdout,catalog);
r=command(['--output','summary']);cmp(JSON.parse(r.stdout).stats,a.stats);assert.ok(!r.stdout.includes('0018'));
r=command(['--output','report']);cmp(r.stdout,lib.exportCSV(a,'report'));
r=command(['--allow-held'],one+'h,X,,');cmp(r.status,2);cmp(r.stdout,'');
r=command(['--currency','USD']);cmp(r.status,1);cmp(r.stdout,'');
r=command(['--output','held','--allow-held']);cmp(r.status,1);
r=command(['--post']);cmp(r.status,1);cmp(r.stdout,'');
r=command([],early);cmp(r.status,0);cmp(r.stdout,catalog);
console.log('PASS Shopify, earlier headings, WooCommerce, variant scope, eligibility, held exports, exact amounts, safety gates, input bounds and CLI exit codes.');
