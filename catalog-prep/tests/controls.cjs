// Unit tests exercise the generated script with non-networked in-memory controls.
// They do not establish visual browser compatibility or operating system file handling.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('base64');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','Store-Catalog-Prep.html'),'utf8');
const script=html.split('<script>')[1].split('</script>')[0],css=html.split('<style>')[1].split('</style>')[0];
assert.ok(html.includes("'sha256-"+hash(script)+"'") && html.includes("'sha256-"+hash(css)+"'"));
assert.ok(!/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML|eval|Function|WebSocket|indexedDB)\b/.test(script));
assert.ok(!/url\s*\(|@import/i.test(css));
const ids=new Map(), texts=[],out=[],objects=new Map();
let seq=0;
class Node {
 constructor(tag) {
   this.tag=tag; this.children=[]; this.dataset={}; this.listeners={}; this.textContent=''; this.value='';
   this.files=[]; this.hidden=false;this.disabled=false; this.checked=false; this.attrs={};
 }
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(t,f){(this.listeners[t]??=[]).push(f);}
 append(...n){this.children.push(...n);}
 replaceChildren(...n){this.children=n;}
 remove(){}
 click(){
   if(this.tag==='a')out.push({name:this.download,blob:objects.get(this.href)});
   else return this.fire('click');
 }
 async fire(e){if(!this.disabled)for(const f of this.listeners[e]||[])await f();}
}
for (const m of html.split('<script>')[0].matchAll(/<([a-z][a-z0-9]*)\b([^>]*?)>/gi)){
 const n=new Node(m[1]); const id=m[2].match(/\bid="([^"]+)"/)?.[1],key=m[2].match(/data-t="([^"]+)"/)?.[1];
 if(id){assert.ok(!ids.has(id));ids.set(id,n);}
 if(key){n.dataset.t=key;texts.push(n);}
}
const $=id=>{assert(ids.has(id),id);return ids.get(id);};
const document={documentElement:{},body:new Node('body'),createElement:tag=>new Node(tag),
 getElementById:$,querySelectorAll:q=>{assert.equal(q,'[data-t]');return texts;}};
const URL={createObjectURL:b=>{const u='blob:fake/'+seq++;objects.set(u,b);return u;},revokeObjectURL:u=>objects.delete(u)};
const ctx={URL,document,TextEncoder,TextDecoder,Blob,setTimeout:f=>f()};
vm.runInNewContext(script,ctx);
const stats=()=>Array.from($('metrics').children,n=>Number(n.children[0].textContent));
const ok=assert.ok,eq=assert.deepStrictEqual;
const input=(body,name='products.csv')=>({name,size:Buffer.byteLength(body),arrayBuffer:async()=>new TextEncoder().encode(body).buffer});
const f=name=>fs.readFileSync(path.join(__dirname,'../examples',name+'.csv'),'utf8');
const readFile=async file=>{$('file').files=[file];await $('file').fire('change');};
const configure=async()=>{
 for(const [k,v] of Object.entries({unit:'each',currency:'USD'})){
   $(k).value=v;await $(k).fire('input');
 }
 await $('go').click();
};
(async()=>{
 eq(stats(),[12,3,8,1]);ok(texts.every(x=>x.textContent));ok($('catalog').disabled);
 eq($('data').children.length,8);
 await $('catalog').click();eq(out.length,0);
 await $('lang').click();eq(document.documentElement.lang,'zh-Hans');ok(texts.every(x=>x.textContent));
 eq($('catalog').textContent,'下载五列商品表 CSV');
 await $('held').click();eq((await out.at(-1).blob.text()).trim().split('\n').length,9);
 await $('metrics').children[1].click();eq($('data').children.length,3);
 $('search').value='0018';await $('search').fire('input');eq($('data').children.length,1);
 await $('report').click();eq((await out.at(-1).blob.text()).trim().split('\n').length,13);
 $('approve').checked=true;await $('approve').fire('change');ok(!$('catalog').disabled);
 await $('catalog').click();eq((await out.at(-1).blob.text()).trim().split('\n').length,4);
 await $('woo').click();eq(stats(),[8,3,4,1]);ok(!$('approve').checked);ok($('catalog').disabled);
 $('promotions').value='base';await $('promotions').fire('change');
 ok($('result').hidden && $('held').disabled && $('report').disabled&&$('catalog').disabled);
 await $('go').click();eq(stats(),[8,4,3,1]);
 const before=out.length;
 await readFile(input(f('shopify-earlier'),'<em>file</em>'));eq($('fileName').textContent,'<em>file</em>');
 eq($('fileName').children.length,0);ok($('result').hidden);
 eq($('unit').value,'');eq($('currency').value,'');eq($('promotions').value,'hold');
 await $('go').click();ok($('feedback').textContent.includes('币种'));
 await configure();eq(stats(),[4,3,0,1]);ok(!$('catalog').disabled);ok($('partial').hidden);
 await $('catalog').click();eq(out.length,before+1);eq(out.at(-1).name,'catalog-prep-catalog.csv');
 const many='URL handle,SKU,Cost per item,Price\n'+Array.from({length:95},(_,i)=>'w,SKU'+i+',10,11').join('\n');
 await readFile(input(many));await configure();eq(stats(),[95,95,0,0]);eq($('data').children.length,40);ok($('prev').disabled);
 await $('next').click();await $('next').click();eq($('data').children.length,15);ok($('next').disabled);
 await $('prev').click();eq($('data').children.length,40);
 await readFile(input('x,y\n1,1'));await configure();ok($('result').hidden && $('catalog').disabled);
 ok($('feedback').textContent.includes('Cost per item'));
 await readFile({name:'large',size:9000000});ok($('go').disabled);ok($('feedback').textContent.includes('8 MiB'));
 await readFile({name:'empty',size:0,arrayBuffer:async()=>new ArrayBuffer(0)});ok($('go').disabled);
 await readFile({name:'bad',size:1,arrayBuffer:async()=>new Uint8Array([0xff]).buffer});ok($('go').disabled);
 let finish;
 const slow=readFile({name:'slow',size:200,arrayBuffer:()=>new Promise(r=>{finish=r;})});
 await readFile(input(many,'new.csv'));await configure();
 finish(new TextEncoder().encode(f('shopify-products')).buffer);await slow;
 eq($('fileName').textContent,'new.csv');eq(stats(),[95,95,0,0]);
 const later=readFile({name:'late',size:500,arrayBuffer:()=>new Promise(r=>{finish=r;})});
 await $('woo').click();finish(new TextEncoder().encode(many).buffer);await later;eq(stats(),[8,3,4,1]);
 eq(objects.size,0);
 console.log('PASS',ids.size,'IDs,',texts.length,'bilingual labels. Recheck guards, page scope, full exports, local file errors and stale reads.');
})().catch(e=>{console.error(e);process.exitCode=1;});
