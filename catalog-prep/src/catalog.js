'use strict';
// Store Catalog Prep 1.0. Pure functions, no file, DOM, account or network access.
const CatalogPrep = (() => {
  const LIMIT = {bytes:8*1024*1024, rows:50000, columns:250, cells:1000000, field:512*1024};
  const delims = { comma:',', tab:'\t', semicolon:';' };
  function fail(code, row=0, detail='') {
    throw Object.assign(new Error(code+(row?' (record '+row+')':'')+(detail?' / '+detail:'')), {code,row,detail});
  }
  function decode(data) {
    if (data.byteLength>LIMIT.bytes) fail('size');
    try {return new TextDecoder('utf-8',{fatal:true}).decode(data);}
    catch {fail('encoding');}
  }
  function parse(text, delimiter='auto') {
    if (typeof text!=='string' || text.length>LIMIT.bytes || new TextEncoder().encode(text).length>LIMIT.bytes) fail('size');
    text=text.replace(/^\uFEFF/,'');
    if (text.includes('\0')) fail('encoding');
    if (delimiter==='auto') {
      const seen=new Set();
      let quotes=false;
      for (const c of text) {
        if (c==='\r'||c==='\n') break;
        if (c==='"') quotes=!quotes;
        if (!quotes && ',;\t'.includes(c)) seen.add(c);
      }
      if (quotes || seen.size!==1) fail('separator');
      delimiter=Object.keys(delims).find(k=>seen.has(delims[k]));
    }
    if (!Object.hasOwn(delims,delimiter)) fail('separator');
    const sep=delims[delimiter], rows=[];
    let buffer='', fields=[], quoted=false, closed=false, headers=null;
    const record=()=>headers?rows.length+2:1;
    function finishField() {
      if (buffer.length>LIMIT.field) fail('field_limit',record());
      fields.push(buffer); buffer=''; closed=false;
      if (fields.length>LIMIT.columns) fail('columns',record());
    }
    function finishRow() {
      if (!closed && !fields.length && !buffer) return; // Blank physical lines only.
      finishField();
      if (!headers) {
        headers=fields.map(s=>s.trim().toLowerCase());
        if (headers.some(s=>!s || /[\p{C}]/u.test(s)) || new Set(headers).size!==headers.length) fail('headers',1);
      } else {
        if (fields.length!==headers.length) fail('width',record());
        if ((rows.length+1)*headers.length>LIMIT.cells||rows.length===LIMIT.rows) fail('capacity',record());
        rows.push(fields);
      }
      fields=[];
    }
    for (let i=0;i<text.length;i++) {
      const c=text[i];
      if (quoted) {
        if (c!=='"') buffer+=c;
        else if (text[i+1]==='"') {buffer+='"';i++;}
        else {quoted=false;closed=true;}
      } else if (c===sep) finishField();
      else if (c==='\r' || c==='\n') {
        finishRow();
        if (c==='\r' && text[i+1]==='\n') i++;
      } else if (closed) fail('quotes',record());
      else if (c==='"') {
        if (buffer) fail('quotes',record());
        quoted=true;
      } else buffer+=c;
      if (buffer.length>LIMIT.field) fail('field_limit',record());
    }
    if (quoted) fail('quotes',record());
    finishRow();
    if (!headers || !rows.length) fail('empty');
    return {headers,rows,delimiter};
  }
  function columns(headers) {
    const get=(...aliases)=>{
      const found=aliases.map(a=>headers.indexOf(a)).filter(i=>i>=0);
      if (found.length>1) fail('ambiguous',1,aliases.join(' / '));
      return found[0]??-1;
    };
    const shop=get('cost per item')!==-1, woo=get('cost of goods')!==-1;
    if (!shop && !woo) fail('missing_cost',1);
    if (shop && woo) fail('mixed',1);
    const profile=shop?'shopify':'woo';
    const required=(...names)=>{const i=get(...names); if (i===-1) fail('missing_column',1,names.join(' / ')); return i;};
    const f=shop?{
      sku:required('sku','variant sku'), price:required('price','variant price'), cost:required('cost per item'),
      code:required('url handle','handle'), status:get('status'), compare:get('compare-at price','variant compare at price','compare at price'),
      image:get('product image url','image src'), imagePos:get('image position'), imageAlt:get('image alt text')
    }:{
      sku:required('sku'),price:required('regular price'),cost:required('cost of goods'),type:required('type'),
      status:get('published'),sale:get('sale price'),start:get('date sale price starts'),end:get('date sale price ends')
    };
    f.unit=get('unit','selling unit'); f.currency=get('currency','currency code');
    return {profile,f};
  }
  function money(raw,mark) {
    const s=raw.trim();
    const parts=(mark==='dot'?/^(\d{1,12})(?:\.(\d{1,2}))?$/:/^(\d{1,12})(?:,(\d{1,2}))?$/).exec(s);
    if (!parts) return '';
    const digits=parts[1].replace(/^0+(?=\d)/,''), f=(parts[2]||'').padEnd(2,'0');
    return digits==='0'&&f==='00'?'':digits+'.'+f;
  }
  const hidden=/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;
  const unsafe=s=>hidden.test(s)||/^[=+\-@'"]/u.test(s.normalize('NFKC').trimStart());
  function options(o) {
    if (!o || typeof o.currency!=='string'|| !/^[A-Za-z]{3}$/.test(o.currency)) fail('currency');
    if (typeof o.unit!=='string'||!o.unit.trim()||o.unit!==o.unit.trim()||o.unit.length>48||unsafe(o.unit)) fail('unit');
    if (!['dot','comma'].includes(o.decimal??'dot')) fail('decimal');
    if (!['hold','base'].includes(o.promotions??'hold')) fail('promotions');
    return {unit:o.unit,currency:o.currency.toUpperCase(),decimal:o.decimal??'dot',promotions:o.promotions??'hold',delimiter:o.delimiter??'auto'};
  }
  function inspect(text,input) {
    const cfg=options(input);
    const {headers,rows,delimiter}=parse(text,cfg.delimiter);
    const {profile,f}=columns(headers);
    const shop=profile==='shopify', flags=new Map(), duplicates=new Map(), near=new Map();
    const cell=(r,i)=>i>=0?r[i].trim():'';
    const images=new Set([f.code,f.image,f.imagePos,f.imageAlt]);
    const imageRow=r=>shop && cell(r,f.code) && cell(r,f.image) && r.every((v,i)=>images.has(i)||!v.trim());
    const type=r=>cell(r,f.type).toLowerCase().split(',').map(x=>x.trim());
    if (shop && f.status>=0) {
      for (const r of rows) {
        const handle=cell(r,f.code), s=cell(r,f.status).toLowerCase();
        if (s && handle) {
          if (!flags.has(handle)) flags.set(handle,new Set());
          flags.get(handle).add(s);
        }
      }
    }
    const count=(m,k)=>m.set(k,(m.get(k)||0)+1);
    const key=sku=>sku.normalize('NFKC').toUpperCase().replace(/^0+(?=\d+$)/,'');
    const records=rows.map((r,i)=>{
      const e={record:i+2,sku:'',cost:'',price:'',issues:[],notes:[]};
      if (imageRow(r)) return {...e,state:'skip',notes:['image']};
      const kinds=shop?[]:type(r);
      if (kinds[0]==='variable'&&kinds.slice(1).every(k=>['virtual','downloadable'].includes(k))) return {...e,state:'skip',notes:['parent']};
      const issue=s=>e.issues.push(s);
      const raw=r[f.sku], sku=raw.trim();
      if (!sku) issue('blank_sku');
      else if (sku.length>160 || unsafe(raw)) issue('unsafe_sku');
      else {
        e.sku=sku;
        if (sku!==raw) issue('outer_space');
        if (/^\d+(?:\.\d+)?[Ee][+\-]?\d+$/.test(sku)) issue('scientific');
        count(duplicates,sku);
        const k=key(sku);
        if (!near.has(k)) near.set(k,sku);
        else if (near.get(k)!==sku) near.set(k,null);
      }
      e.cost=money(r[f.cost],cfg.decimal); e.price=money(r[f.price],cfg.decimal);
      if (!e.cost) issue(cell(r,f.cost)?'invalid_cost':'blank_cost');
      if (!e.price) issue(cell(r,f.price)?'invalid_price':'blank_price');
      if (f.currency>=0 && cell(r,f.currency).toUpperCase()!==cfg.currency) issue('currency_conflict');
      if (f.unit>=0 && cell(r,f.unit)!==cfg.unit) issue('unit_conflict');
      let promo=false;
      if (shop) {
        const handle=cell(r,f.code);
        if (!handle) issue('handle');
        const group=flags.get(handle);
        if (f.status>=0 && (!(group?.has('active')) || group.size!==1)) issue('status');
        promo=!!cell(r,f.compare);
      } else {
        if (!['simple','variation'].includes(kinds[0])||kinds.slice(1).some(k=>!['virtual','downloadable'].includes(k))) issue('type');
        if (f.status>=0 && cell(r,f.status)!=='1') issue('status');
        promo=!!(cell(r,f.sale)||cell(r,f.start)||cell(r,f.end));
      }
      if (promo) {
        if (cfg.promotions==='hold') issue('promo');
        else e.notes.push('base_price');
      }
      return e;
    });
    const stats={input:records.length,ready:0,hold:0,skip:0}, counts=Object.create(null);
    for (const r of records) {
      if (!r.state) {
        if (r.sku && duplicates.get(r.sku)>1) r.issues.push('duplicate');
        if (r.sku && near.get(key(r.sku))===null) r.issues.push('similar');
        r.state=r.issues.length?'hold':'ready';
      }
      stats[r.state]++;
      for (const code of [...r.issues,...r.notes]) counts[code]=(counts[code]||0)+1;
    }
    return {profile,config:{...cfg,delimiter},statusChecked:f.status>=0,stats,counts,records};
  }
  const safeCell=s=>{
    const t=String(s);
    if (unsafe(t)) fail('output_guard');
    return /[",;\t\r\n]/.test(t)?'"'+t.replaceAll('"','""')+'"':t;
  };
  function exportCSV(report,mode='catalog') {
    if (!['catalog','report','held'].includes(mode)) fail('output_mode');
    const ready=mode==='catalog';
    const data=[ready?'sku,cost,price,unit,currency':'record,state,sku,cost,price,reasons,notes'];
    for (const r of report.records) {
      if ((ready && r.state!=='ready')||(mode==='held'&&r.state!=='hold')) continue;
      const fields=ready?[r.sku,r.cost,r.price,report.config.unit,report.config.currency]:
        [r.record,r.state,r.sku,r.cost,r.price,r.issues.join('|'),r.notes.join('|')];
      data.push(fields.map(safeCell).join(','));
    }
    const out=data.join('\r\n')+'\r\n';
    if (ready && new TextEncoder().encode(out).length+3>LIMIT.bytes) fail('export_size');
    return out;
  }
  return {LIMIT,decode,parse,money,inspect,exportCSV};
})();
if (typeof module!=='undefined'&&module.exports) module.exports=CatalogPrep;
