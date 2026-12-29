'use strict';
// Case Breaks. All comparisons use BigInt cents and whole counts. No I/O.
const CaseBreaks = (() => {
  const fields = 'sku,offer,unit,currency,requested,units_per_case,min_cases,case_step,from_cases,case_price,delivery_fee,free_at_subtotal,max_cases'.split(',');
  const limit = {bytes:1048576, rows:3000, products:500, offers:12, tiers:24};
  const cmp = (a,b) => a>b?1:a<b?-1:0;
  const ceilDiv = (a,b)=>(a+b-1n)/b;
  const up = (n,m)=>ceilDiv(n,m)*m;
  const min = (a,b)=>a<b?a:b, max=(a,b)=>a>b?a:b;
  const money = x=>String(x/100n)+'.'+String(x%100n).padStart(2,'0');
  const rate = (c,n)=>{
    const v = (c*20000n+n)/(2n*n);
    return String(v/1000000n)+'.'+String(v%1000000n).padStart(6,'0');
  };
  function fail(code, field='', row=0) {
    throw Object.assign(new Error([code,field,row].join(' ')), {code,field,row});
  }
  function count(s, field, allowZero=false) {
    if (typeof s!=='string' || !/^[0-9]{1,10}$/.test(s) || !allowZero && !BigInt(s)) fail('integer',field);
    return BigInt(s);
  }
  function cents(s, field, zero=false) {
    if (typeof s!=='string' || !/^[0-9]{1,12}(?:\.[0-9]{1,2})?$/.test(s)) fail('amount',field);
    const [a,b=''] = s.split('.');
    const v=BigInt(a)*100n+BigInt(b.padEnd(2,'0'));
    if (!zero && !v) fail('positive',field);
    return v;
  }
  function safe(s, field) {
    if (!s || [...s].length>120 || /^[+=@＝＋－＠\-]/u.test(s) || /\p{C}|\u2028|\u2029/u.test(s)) fail('name',field);
    return s;
  }
  const csvCell = v=>/[,"\r\n]/.test(String(v))?'"'+String(v).replaceAll('"','""')+'"':String(v);
  const csv = rows=>rows.map(row=>row.map(csvCell).join(',')+'\r\n').join('');
  function parse(text) {
    if(typeof text!=='string'||text.length>limit.bytes||new TextEncoder().encode(text).length>limit.bytes) fail('size');
    text=text.replace(/^\uFEFF/,'');
    const rows=[];
    let buffer='',row=[],quoted=false,closed=false, ordinal=1, header;
    function end() {
      if (row.length>=fields.length || buffer.length>500) fail('shape','',ordinal);
      row.push(buffer.trim());buffer=''; closed=false;
    }
    function line() {
      if (ordinal>limit.rows+1) fail('size');
      if(!closed && !buffer && row.length===0 && header){ordinal++;return;}
      end();
      if(!header) {
        if(row.length!==fields.length||!fields.every(k=>row.includes(k))) fail('header','',1);
        header=row;
      } else {
        if(row.length!==header.length) fail('shape','',ordinal);
        const obj={record:ordinal};
        header.forEach((k,i)=>obj[k]=row[i]);rows.push(obj);
      }
      row=[];ordinal++;
    }
    for(let i=0;i<text.length;i++){
      let c=text[i];
      if(quoted){
        if(c!=='"')buffer+=c;
        else if(text[i+1]==='"'){buffer+='"';i++;}
        else{quoted=false;closed=true;}
      } else if(c===',')end();
      else if(c==='\n'||c==='\r'){
        if(c==='\r'&&text[i+1]==='\n')i++;
        line();
      } else if(closed)fail('quote','',ordinal);
      else if(c==='"'){
        if(buffer)fail('quote','',ordinal);
        quoted=true;
      } else buffer+=c;
    }
    if(quoted)fail('quote','',ordinal);
    if(closed||buffer||row.length)line();
    if(!rows.length)fail('empty');
    return rows;
  }
  function load(records) {
    const groups=new Map();
    if(!records.length)fail('empty');
    if(records.length>limit.rows)fail('size');
    for (const [index,r] of records.entries()) {
      const row=r.record||index+2;
      try {
        const s=k=>String(r[k]??'').trim(), num=k=>count(s(k),k);
        const sku=safe(s('sku'),'sku'), unit=safe(s('unit'),'unit'), name=safe(s('offer'),'offer');
        const currency=s('currency');
        if(!/^[A-Z]{3}$/.test(currency))fail('currency','currency');
        const demand=num('requested');
        if(!groups.has(sku))groups.set(sku,{sku,unit,currency,demand,offers:[]});
        if(groups.size>limit.products)fail('size');
        const g=groups.get(sku);
        if(g.currency!==currency||g.demand!==demand||g.unit!==unit)fail('basis','sku');
        const terms={name, pack:num('units_per_case'), minimum:num('min_cases'), step:num('case_step'),
          fee:cents(s('delivery_fee'),'delivery_fee',true),
          free:s('free_at_subtotal')?cents(s('free_at_subtotal'),'free_at_subtotal'):null,
          stock:s('max_cases')?num('max_cases'):null};
        const at=num('from_cases'), price=cents(s('case_price'),'case_price');
        let offer=g.offers.find(x=>x.name===name);
        if(!offer){offer={...terms,tiers:[]};g.offers.push(offer);}
        if(g.offers.length>limit.offers || offer.tiers.length>=limit.tiers) fail('size');
        if(Object.keys(terms).some(k=>terms[k]!==offer[k]))fail('terms','offer');
        if(offer.tiers.some(t=>t.at===at))fail('duplicate','from_cases');
        offer.tiers.push({at,price,row});
      } catch(e){if(!e.row)e.row=row; throw e;}
    }
    for(const g of groups.values())for(const o of g.offers){
      o.tiers.sort((a,b)=>cmp(a.at,b.at));
      if(o.tiers[0].at!==1n)fail('base','from_cases',o.tiers[0].row);
    }
    return [...groups.values()];
  }
  function rowsOf(groups) {
    const rows=[];
    for(const g of groups)for(const o of g.offers)for(const t of o.tiers)
      rows.push([g.sku,o.name,g.unit,g.currency,g.demand,o.pack,o.minimum,o.step,t.at,money(t.price),money(o.fee),o.free===null?'':money(o.free),o.stock??'']);
    return csv([fields,...rows]);
  }
  // Within an all-units price tier, cost can decrease only at a fee waiver.
  // Re-evaluate that waiver at every new tier, including a price drop.
  function choices(o,demand) {
    const first=up(max(o.minimum,ceilDiv(demand,o.pack)),o.step);
    const set=[];
    for(const [i,t] of o.tiers.entries()){
      const low=up(max(first,t.at),o.step);
      const high=o.tiers[i+1]?.at;
      const values=new Set([low]);
      if(o.free!==null && o.fee)values.add(up(max(low,ceilDiv(o.free,t.price)),o.step));
      for(const cases of values) {
        if((high!==undefined && cases>=high) || (o.stock!==null && cases>o.stock))continue;
        const goods=cases*t.price, delivered=cases*o.pack;
        const fee=o.free!==null && goods>=o.free?0n:o.fee;
        const total=goods+fee;
        set.push({name:o.name,cases,delivered,extra:delivered-demand,price:t.price,tier:t.at,
          line:t.row,goods,fee,total,per:rate(total,delivered),spend:rate(total,demand),
          exact:total%delivered===0n?money(total/delivered):null});
      }
    }
    return {first,needed:first*o.pack-demand,set};
  }
  function bestSort(a,b){return cmp(a.total,b.total)||cmp(a.extra,b.extra)||cmp(a.name,b.name);}
  function solve(g,extra=null) {
    if(extra!==null && (typeof extra!=='bigint'||extra<0n||extra>9999999999n))fail('extra','cap');
    const pool=[];
    const offers=g.offers.map(o=>{
      const {first,needed,set}=choices(o,g.demand);
      pool.push(...set);
      const fits=set.filter(v=>extra===null||v.extra<=extra);
      const base=fits[0]||null, best=fits.sort(bestSort)[0]||null;
      return {name:o.name,first,needed,base,best,blocked:best?'':set.length?'space':'stock',
        saving:best?base.total-best.total:null};
    });
    offers.sort((a,b)=>a.best&&b.best?bestSort(a.best,b.best):a.best?-1:b.best?1:cmp(a.name,b.name));
    const winner=offers[0].best;
    const tied=winner?offers.filter(o=>o.best?.total===winner.total).map(o=>o.name):[];
    // Rank the alternatives by extra space, then record just the cheaper steps.
    pool.sort((a,b)=>cmp(a.extra,b.extra)||bestSort(a,b));
    const frontier=[];
    for(const p of pool)if(!frontier.length||p.total<frontier.at(-1).total)frontier.push(p);
    return {offers,winner,tied,frontier};
  }
  function unitCosts(groups,extra,name) {
    const rows=[['sku','cost','unit','currency']];
    for(const g of groups){
      const o=solve(g,extra).offers.find(o=>o.name===name);
      if(!o?.best)fail('missing',g.sku);
      if(!o.best.exact)fail('fraction',g.sku);
      rows.push([g.sku,o.best.exact,g.unit,g.currency]);
    }
    return csv(rows);
  }
  function report(groups,extra){
    const rows=[['sku','offer','unit','currency','requested','max_extra_per_sku','status','cases','delivered','extra','tier_from_cases','case_price','goods','delivery','total','per_delivered','per_requested','smallest_cases','smallest_total','saving_vs_smallest','lowest_total']];
    for(const g of groups){
      const {offers,tied}=solve(g,extra);
      for(const o of offers) {
        const p=o.best;
        rows.push([g.sku,o.name,g.unit,g.currency,g.demand,extra??'',o.blocked||'feasible',
          ...(p?[p.cases,p.delivered,p.extra,p.tier,money(p.price),money(p.goods),money(p.fee),
            money(p.total),p.per,p.spend,o.base.cases,money(o.base.total),money(o.saving),tied.includes(o.name)?'yes':'no']:
            ['','','','','','','','','','',o.first,'','','no'])]);
      }
    }
    return csv(rows);
  }
  return {fields,limit,count,cents,safe,money,rate,parse,load,rowsOf,choices,solve,unitCosts,report};
})();
if(typeof module!=='undefined' && module.exports)module.exports=CaseBreaks;
