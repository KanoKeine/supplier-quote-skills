'use strict';
(()=>{
  const C=CaseBreaks, by=id=>document.getElementById(id);
  let language=(location.hash==='#zh'||location.hash!=='#en' && /^zh/i.test(navigator.language))?'zh':'en';
  let groups=[], current=0, extra=null, modified=false, valid=false, sample=true, busy=0;
  const t=(key,...values)=>(Copy[language][key]??key).replace(/\{(\d+)\}/g,(_,i)=>String(values[+i]??''));
  const display=v=>String(v).replace(/^(\d+)(.*)$/,(_,left,right)=>left.replace(/\B(?=(\d{3})+(?!\d))/g,',')+right);
  const currency=v=>groups[current].currency+' '+display(C.money(v));
  const label=k=>k==='sku'?'SKU':t(k);
  const idKeys=['sku','requested','unit','currency','cap'];
  const termKeys=['units_per_case','min_cases','case_step','delivery_fee','free_at_subtotal','max_cases'];
  function el(tag,cls='',txt=''){
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(txt!=='')n.textContent=txt;
    return n;
  }
  const para=(parent,cls,txt)=>parent.appendChild(el('p',cls,txt));
  const option=(sel,val,txt)=>{const opt=el('option','',txt);opt.value=val;sel.append(opt);};
  const field=(root,k)=>root.querySelector('[data-field="'+k+'"]');
  function button(cls,key,action){
    const b=el('button',cls,t(key));b.type='button';b.dataset.i=key;
    b.addEventListener('click',action);return b;
  }
  function input(parent,key,val,mode='',hint=''){
    const a=el('label'),b=el('span','',label(key)),i=el('input');
    b.dataset.i=key;i.dataset.field=key;
    if(mode)i.inputMode=mode;
    if(hint){i.dataset.hint=hint;i.placeholder=t(hint);}
    i.value=String(val);
    i.autocomplete='off';i.spellcheck=false;i.dir='auto';
    a.append(b,i);parent.append(a);return i;
  }
  function textError(err,source=false){
    const key=err.code==='currency'?'currencyError':err.code==='extra'?'extraError':err.code;
    const words=Copy[language][key]?t(key,err.field):t('unknown');
    const parts=[];
    if(err.row&&source)parts.push(t('row',err.row));
    if(err.field&&key!=='missing'&&key!=='fraction')parts.push(label(err.field));
    parts.push(words);return parts.join(' · ');
  }
  function notice(msg=''){
    by('notice').hidden=!msg;by('notice').textContent=msg;
  }
  function translate(){
    document.documentElement.lang=language==='zh'?'zh-Hans':'en';
    document.title=language==='zh'?'Case Breaks · 箱规、起订量与运费比价':'Case Breaks · Case pack, MOQ & supplier quote calculator';
    by('lang').textContent=language==='zh'?'English':'简体中文';
    for(const n of document.querySelectorAll('[data-i]'))n.textContent=t(n.dataset.i);
    for(const n of document.querySelectorAll('[data-hint]'))n.placeholder=t(n.dataset.hint);
    for(const n of document.querySelectorAll('[data-a]'))n.setAttribute('aria-label',t(n.dataset.a));
    by('cap').placeholder=t('unlimited');
    by('dataKind').textContent=t(sample&&!modified?'sample':'yours');
  }
  function tier(parent,at='',price='',base=false){
    const r=el('div','grid tier');
    const k=input(r,'from_cases',at,'numeric');
    k.readOnly=base;
    input(r,'case_price',price,'decimal','basePrice');
    if(!base){
      const x=el('button','small remove','×'); x.type='button';x.dataset.a='delTier';
      x.setAttribute('aria-label',t('delTier'));
      x.onclick=()=>{r.remove();sync();edited();parent.querySelector('button:last-child:not(.remove)')?.focus();};
      r.append(x);
    }
    parent.insertBefore(r,parent.lastElementChild);
    return r;
  }
  function card(o=null){
    const a=el('div','offer'),line=el('div','pair'),grid=el('div','grid terms-grid'),levels=el('div','tiers');
    input(line,'offer',o?.name??'').parentElement.className='name';
    const drop=button('small remove','remove',()=>{
      if(by('terms').childElementCount>1 && confirm(t('change'))){a.remove();sync();edited();by('add').focus();}
    });
    line.append(drop);
    const values=o?[o.pack,o.minimum,o.step,C.money(o.fee),o.free===null?'':C.money(o.free),o.stock??'']:['1','1','1','0','',''];
    termKeys.forEach((key,i)=>input(grid,key,values[i],i===3||i===4?'decimal':'numeric',i>=4?'optional':''));
    levels.append(button('small','addTier',()=>{
      if(levels.querySelectorAll('.tier').length>=C.limit.tiers)return;
      const r=tier(levels);sync();edited();field(r,'from_cases').focus();
    }));
    if(o)o.tiers.forEach((v,i)=>tier(levels,v.at,C.money(v.price),i===0));
    else tier(levels,'1','',true);
    a.append(line,grid,levels);by('terms').append(a);
    return a;
  }
  function sync(){
    const list=by('terms').children;
    by('add').disabled=list.length>=C.limit.offers;
    for(const a of list){
      a.querySelector('.pair .remove').disabled=list.length===1;
      a.querySelector('.tiers>button').disabled=a.querySelectorAll('.tier').length>=C.limit.tiers;
    }
  }
  function view(){
    by('product').replaceChildren();
    groups.forEach((g,i)=>option(by('product'),i,g.sku));
    by('product').value=String(current); by('product').disabled=groups.length===1;
    const g=groups[current];
    for(const k of idKeys.slice(0,4))by(k).value=String(k==='requested'?g.demand:g[k]);
    by('terms').replaceChildren();g.offers.forEach(card);sync();
    translate();calculate();
  }
  function capacity(){
    const s=by('cap').value.trim();
    if(!s)return null;
    try{return C.count(s,'cap',true);}catch{throw {code:'extra',field:'cap'};}
  }
  function edited(){
    modified=true;
    by('dataKind').textContent=t('yours');
    notice();calculate();
  }
  function readAll(){
    const basic={};for(const k of idKeys.slice(0,4))basic[k]=by(k).value.trim();
    if(groups.some((g,i)=>i!==current&&g.sku===basic.sku))throw {code:'collision',field:'sku'};
    const data=[],names=new Set(),sources=[];
    for (const a of by('terms').children){
      const rec={...basic};
      for(const k of ['offer',...termKeys])rec[k]=field(a,k).value.trim();
      if(names.has(rec.offer))throw {code:'collision',field:'offer',input:field(a,'offer')};
      names.add(rec.offer);
      for(const r of a.querySelectorAll('.tier')){
        data.push({...rec,from_cases:field(r,'from_cases').value.trim(),case_price:field(r,'case_price').value.trim()});
        sources.push({r,a});
      }
    }
    let g;
    try {g=C.load(data)[0];} catch(e){
      const where=sources[e.row-2];
      if(where){e.input=field(where.r,e.field)||field(where.a,e.field)||by(e.field);e.offer=[...by('terms').children].indexOf(where.a)+1;}
      throw e;
    }
    const sheet=groups.slice();sheet[current]=g;
    if(sheet.reduce((s,p)=>s+p.offers.reduce((n,o)=>n+o.tiers.length,0),0)>C.limit.rows)throw {code:'size'};
    if(new TextEncoder().encode(C.rowsOf(sheet)).length>C.limit.bytes)throw {code:'size'};
    return g;
  }
  function calculate(){
    valid=false;
    for(const n of document.querySelectorAll('[aria-invalid]'))n.removeAttribute('aria-invalid');
    try{
      extra=capacity();
      const g=readAll();groups[current]=g;
      by('product').options[current].textContent=g.sku;
      by('message').hidden=true;by('message').textContent='';
      by('quick').hidden=false;by('results').hidden=false;by('download').hidden=false;
      draw(g);refreshExports();valid=true;
    }catch(e){
      if(!e.code)throw e;
      (e.input||by(e.field))?.setAttribute('aria-invalid','true');
      by('quick').hidden=true;by('results').hidden=true;by('download').hidden=true;
      by('message').hidden=false;
      const head=e.offer&& !idKeys.includes(e.field)?t('offerShort',e.offer)+' · ':'';
      by('message').textContent=head+textError(e)+' '+t('invalid');
    }
  }
  function plan(p){return t('chosenPlan',display(p.cases),display(p.delivered),groups[current].unit,display(p.extra));}
  function draw(g){
    const {winner,tied,frontier,offers}=C.solve(g,extra);
    by('quick').textContent=(winner?currency(winner.total):t('none'))+' · '+t('jump')+' ↓';
    const hero=by('winner'); hero.replaceChildren();
    by('basis-name').textContent=g.sku+' · '+g.currency;
    if(winner){
      hero.append(el('h3','',t(tied.length>1?'same':'best')+' · '+tied.join(' / ')),el('strong','',currency(winner.total)));
      para(hero,'',winner.name+' · '+plan(winner));
      if(tied.length>1)para(hero,'meta',t('tie'));
      const o=offers[0];
      if(o.saving>0n)para(hero,'meta',t('saving',display(winner.cases),display(o.base.cases),currency(o.saving),currency(o.base.total)));
    } else {hero.append(el('h3','',t('none')));para(hero,'meta',t('noneHint'));}
    const steps=by('steps');steps.replaceChildren();
    if(!frontier.length)para(steps,'meta',t('noSteps'));
    for(const [i,p] of frontier.entries()){
      const b=el('button','step');b.type='button';
      b.append(el('span','',t('step',display(p.extra))),el('span','',p.name),el('b','',currency(p.total)));
      b.setAttribute('aria-pressed',String(winner!==null && winner.total===p.total));
      if(p.extra>9999999999n){b.disabled=true;b.title=t('over');}
      b.onclick=()=>{cap(p.extra);by('steps').children[i]?.focus();};
      steps.append(b);
    }
    by('zero').setAttribute('aria-pressed',String(extra===0n));by('any').setAttribute('aria-pressed',String(extra===null));
    const quotes=by('quotes');quotes.replaceChildren();
    for(const o of offers){
      const p=o.best,cheap=tied.includes(o.name),q=el('article','quote'+(cheap?' first':''));
      const line=el('div','pair');
      if(cheap)q.append(el('span','flag',t(tied.length>1?'same':'best')));
      line.append(el('h3','',o.name),el('strong','',p?currency(p.total):t(o.blocked==='stock'?'sold':'held')));q.append(line);
      if(!p){
        para(q,'reason',t(o.blocked==='stock'?'offerStock':'offerSpace',display(o.first),display(o.needed)));
      }else{
        const bar=el('div','values');
        for(const [k,v] of [['cases',p.cases],['units',p.delivered],['extra',p.extra]]){
          const box=el('span','',t(k));box.append(el('b','',display(v)));bar.append(box);
        }
        q.append(bar);
        para(q,'',t('equation',display(p.cases),display(C.money(p.price)),display(C.money(p.fee))));
        para(q,'meta',t('from',display(p.tier))+' · '+t('paid')+' '+display(C.money(p.goods)));
        para(q,'meta',t('eachCost',display(p.per),display(p.spend)));
        if(o.saving)para(q,'reason',t('saving',display(p.cases),display(o.base.cases),currency(o.saving),currency(o.base.total)));
      }
      quotes.append(q);
    }
  }
  function refreshExports(){
    const sel=by('supplier'),was=sel.value;
    sel.replaceChildren();option(sel,'',t('select'));
    for(const o of groups[current].offers)option(sel,o.name,o.name);
    sel.value=[...sel.options].some(o=>o.value===was)?was:'';
    by('count').textContent=t('skuCount',groups.length,groups.reduce((s,g)=>s+g.offers.length,0));
    updateExport();
  }
  function updateExport(){
    const name=by('supplier').value,info=by('exportInfo');
    by('cost').disabled=true;info.className='hint';
    if(!name){info.textContent=t('choose');return;}
    try{
      C.unitCosts(groups,extra,name);
      info.textContent=t('exact',name,groups.length);by('cost').disabled=false;
    }catch(e){info.textContent=textError(e);info.className='reason';}
  }
  function cap(v){
    by('cap').value=v===null?'':String(v);
    notice();calculate();
  }
  function save(file,text){
    try{
      const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
      const a=el('a');a.download=file;a.href=url;document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
    } catch{notice(t('saveErr'));}
  }
  function starter(){
    return C.load(C.parse(Samples.main));
  }
  function okReplace(){return !modified||confirm(t('replace'));}
  function setSheet(gs,i,isDemo,cap=''){
    groups=gs;current=i;sample=isDemo;modified=false;busy++;
    by('supplier').replaceChildren();by('cap').value=cap;notice();view();
  }
  function blank(){
    if(!okReplace())return;
    const demo={sku:'ITEM-01',unit:t('each'),currency:'USD',demand:100n,offers:[]};
    groups=[demo];current=0;sample=false;modified=false;busy++;
    by('supplier').replaceChildren();by('cap').value='';
    notice();
    by('sku').value=demo.sku;by('requested').value='100';by('unit').value=demo.unit;by('currency').value=demo.currency;
    by('product').replaceChildren();option(by('product'),'0',demo.sku);by('product').disabled=true;
    by('terms').replaceChildren();
    const f=card();field(f,'offer').value='A';
    sync();translate();calculate();
    by('sku').focus();by('sku').select();
  }
  async function loadFile(){
    const f=by('file').files?.[0];by('file').value='';if(!f)return;
    const token=++busy;
    try {
      if(f.size>C.limit.bytes)throw {code:'size'};
      const buf=await f.arrayBuffer();
      if(token!==busy)return;
      let raw;
      try{raw=new TextDecoder('utf-8',{fatal:true}).decode(buf);}
      catch{throw {code:'encoding'};}
      const parsed=C.load(C.parse(raw));
      if(new TextEncoder().encode(C.rowsOf(parsed)).length>C.limit.bytes)throw {code:'size'};
      if(okReplace())setSheet(parsed,0,false);
    }catch(e){if(token===busy)notice(e.code?t('fileFail')+' '+textError(e,true):t('readError'));}
  }
  by('lang').onclick=()=>{language=language==='zh'?'en':'zh';notice();translate();calculate();};
  by('example').onclick=()=>{if(okReplace())setSheet(starter(),1,true);};
  by('trial').onclick=()=>{if(okReplace()){setSheet(starter(),1,true,'4');by('compare').scrollIntoView();by('cap').focus();}};
  by('switch').onclick=()=>{if(okReplace()){setSheet(C.load(C.parse(Samples.alt)),0,true,'8');by('compare').scrollIntoView();by('cap').focus();}};
  by('blank').onclick=blank;
  by('terms').oninput=edited;
  for(const id of idKeys)by(id).oninput=id==='cap'?()=>{notice();calculate();}:edited;
  by('upload').onclick=()=>by('file').click();
  by('file').onchange=loadFile;
  by('product').onchange=()=>{
    const next=Number(by('product').value);
    if(!valid && !confirm(t('discard'))){by('product').value=String(current);return;}
    if(!valid){try{capacity();}catch{by('cap').value='';}}
    current=next;notice();view();
  };
  by('zero').onclick=()=>cap(0n);by('any').onclick=()=>cap(null);
  by('add').onclick=()=>{
    if(by('terms').childElementCount>=C.limit.offers)return;
    const n=card();sync();edited();field(n,'offer').focus();
  };
  by('supplier').onchange=updateExport;
  by('cost').onclick=()=>{if(valid&&!by('cost').disabled)save('unit-costs.csv',C.unitCosts(groups,extra,by('supplier').value));};
  by('save').onclick=()=>{if(valid)save('supplier-quotes.csv',C.rowsOf(groups));};
  by('template').onclick=()=>save('example-supplier-quotes.csv',C.rowsOf(starter()));
  by('report').onclick=()=>{if(valid)save('order-comparison.csv',C.report(groups,extra));};
  by('print').onclick=()=>{if(valid)window.print();};
  setSheet(starter(),1,true);
})();
