'use strict';
(() => {
 const $=id=>document.getElementById(id), create=(tag,value,css)=>{
   const n=document.createElement(tag); if(value!==undefined)n.textContent=value;
   if(css)n.className=css; return n;
 };
 let lang=0,source='',filename='',example='',cache=null,page=0,view='input',query='',pending=0,notice='',detail=null;
 const tr=k=>Words[k][lang];
 const settings=['currency','unit','decimal','delimiter','promotions'];
 const windows=40;
 function feedback(){
   let s=notice?tr(notice):'';
   if(detail){
     s=(Errors[detail.code]||Errors.fallback)[lang];
     if(detail.row)s+='  '+tr('rowNumber')+' '+detail.row;
     if(detail.detail)s+='  /  '+detail.detail;
   }
   $('feedback').className=detail?'error':'';
   $('feedback').textContent=s;
 }
 function showFile(){
   $('fileName').textContent=filename;
   $('demo').textContent=example?tr('sample'):'';
 }
 function language(){
   document.documentElement.lang=lang?'zh-Hans':'en';
   for (const n of document.querySelectorAll('[data-t]')) n.textContent=tr(n.dataset.t);
   $('lang').textContent=lang?'English':'简体中文';
   $('metrics').setAttribute('aria-label',tr('result'));
   $('search').placeholder=tr('skuSearch');$('search').setAttribute('aria-label',tr('skuSearch'));
   showFile();feedback();if(cache)draw();
 }
 function buttons() {
   const r=cache?.stats;
   $('catalog').disabled=!r || !r.ready || (r.hold>0&&!$('approve').checked);
   $('held').disabled=!r?.hold;$('report').disabled=!r;
   $('go').disabled=!source;
 }
 function clear(s='stale',err=null) {
   cache=null;
   view='input';query='';page=0;
   $('result').hidden=true;$('approve').checked=false;$('search').value='';
   $('data').replaceChildren();$('metrics').replaceChildren();
   detail=err;notice=s;buttons();feedback();
 }
 function compute(){
   if(!source)return;
   clear('');
   try{
     const cfg=Object.fromEntries(settings.map(k=>[k,$(k).value]));
     cache=CatalogPrep.inspect(source,cfg);
     view=cache.stats.hold?'hold':'input';
     draw();
   }catch(e){clear('',e);}
 }
 function draw(){
   const r=cache;if(!r)return;
   $('profile').textContent=[r.profile==='shopify'?'Shopify':'WooCommerce',r.config.currency,r.config.unit,tr(r.config.delimiter)].join('  /  ');
   const ack=[];
   if(!r.statusChecked)ack.push(tr('noStatus'));
   if(r.profile==='woo')ack.push(tr('blanks'));
   ack.push(tr('basis')+' — '+tr(r.profile==='woo'?'priceWoo':'priceShop'));
   $('notes').textContent=ack.join('   ');
   const cards=[];
   for(const f of ['input','ready','hold','skip']){
     const x=create('button',tr(f));
     x.append(create('strong',String(r.stats[f])));
     x.setAttribute('aria-pressed',String(view===f));x.type='button';
     x.addEventListener('click',()=>{
       view=f;page=0;query='';$('search').value='';
       for(const b of cards)b.setAttribute('aria-pressed',String(x===b));
       rows();
     });
     cards.push(x);
   }
   $('metrics').replaceChildren(...cards);
   $('partial').hidden=!(r.stats.hold&&r.stats.ready);
   $('limitDescription').textContent=r.stats.ready?tr('maximum')+'  '+r.stats.ready+' / '+r.stats.input:tr('none');
   $('result').hidden=false;rows();buttons();
 }
 function rows(){
   if(!cache)return;
   const records=cache.records.filter(r=>(view==='input'||r.state===view)&&(!query||r.sku.toLowerCase().includes(query)));
   const start=page*windows, end=Math.min(records.length,start+windows);
   $('prev').disabled=start===0; $('next').disabled=end>=records.length;
   $('range').textContent=!records.length?tr('emptyView'):tr('show')+' '+(start+1)+'–'+end+'  /  '+records.length;
   $('tableTitle').textContent=tr(view);
   const nodes=[];
   for(const r of records.slice(start,end)){
     const n=create('tr'),pill=create('td');
     pill.append(create('span',tr(r.state),'badge '+r.state));
     const reasons=[...r.issues,...r.notes].map(k=>Reason[k][lang]).join(' · ');
     n.append(create('td',r.record),pill,create('td',r.sku||'—'),create('td',r.cost||'—','num'),
       create('td',r.price||'—','num'),create('td',reasons||'—'));
     nodes.push(n);
   }
   $('data').replaceChildren(...nodes);
 }
 function sample(key){
   pending++;$('file').value='';example=key;filename=key+'.csv';source=Samples[key];
   $('currency').value='USD';$('unit').value='each';$('decimal').value=key==='woo-products'?'comma':'dot';
   $('delimiter').value='auto';$('promotions').value='hold';
   showFile();compute();
 }
 async function fileChange(){
   const f=$('file').files[0];if(!f)return;
   const ticket=++pending;
   example='';filename=f.name;source='';showFile();clear('loading');
   $('file').value='';
   for(const k of settings)$(k).value=({currency:'',unit:'',delimiter:'auto',promotions:'hold',decimal:'dot'})[k];
   try{
     if(f.size>CatalogPrep.LIMIT.bytes)throw {code:'size'};
     const content=await f.arrayBuffer();
     if(ticket!==pending)return;
     source=CatalogPrep.decode(content);
     if(!source.trim())throw {code:'empty'};
     clear('stale');
   }catch(e){
     if(ticket!==pending)return;
     source='';clear(e.code?'':'readError',e.code?e:null);
   }
 }
 function exportFile(kind){
   if(!cache || $(kind).disabled)return;
   try{
     const csv=CatalogPrep.exportCSV(cache,kind);
     const a=create('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
     const link=a.href;
     a.download=(example?'sample-':'')+'catalog-prep-'+kind+'.csv';
     document.body.append(a);
     try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(link),12000);}
   } catch(e){detail=e;feedback();}
 }
 $('lang').addEventListener('click',()=>{lang=1-lang;language();});
 $('shop').addEventListener('click',()=>sample('shopify-products'));
 $('woo').addEventListener('click',()=>sample('woo-products'));
 $('file').addEventListener('change',fileChange);
 $('go').addEventListener('click',compute);
 for (const k of settings) for (const ev of ['input','change']) $(k).addEventListener(ev,()=>{if(source)clear();});
 $('search').addEventListener('input',()=>{query=$('search').value.trim().toLowerCase();page=0;rows();});
 $('prev').addEventListener('click',()=>{if(!$('prev').disabled){page--;rows();}});
 $('next').addEventListener('click',()=>{if(!$('next').disabled){page++;rows();}});
 $('approve').addEventListener('change',buttons);
 for(const k of ['catalog','held','report']) $(k).addEventListener('click',()=>exportFile(k));
 language();sample('shopify-products');
})();
