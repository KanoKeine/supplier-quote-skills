'use strict';
const CB=require('../src/core.js'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const sample=k=>fs.readFileSync(path.join(__dirname,'../examples/',k+'.csv'),'utf8');
const roster=CB.load(CB.parse('\uFEFF'+sample('supplier-quotes')));
assert.equal(CB.unitCosts(roster,null,'Pier'),'sku,cost,unit,currency\r\n0018,6.72,each,USD\r\nMUG-02,8.40,each,USD\r\nBAG-19,11.20,each,USD\r\n');
assert.deepEqual(CB.solve(roster[1]).frontier.map(x=>[x.extra,x.total]),[[4n,51800n],[16n,50400n]]);
assert.equal(CB.solve(roster[1],3n).winner,null);
assert.equal(CB.solve(roster[1],4n).winner.cases,8n);
assert.equal(CB.solve(roster[1],15n).winner.total,51800n);
assert.equal(CB.solve(roster[1],16n).winner.total,50400n);
assert.equal(CB.solve(roster[1]).winner.spend,'11.454545');
assert.equal(CB.solve(roster[1]).winner.per,'8.400000');
assert.equal(CB.rate(1n,32n),'0.000313');
assert.equal(CB.rate(1n,3n),'0.003333');
const river=CB.load(CB.parse(sample('price-break')))[0];
assert.equal(CB.solve(river,8n).winner.name,'Brook');
assert.equal(CB.solve(river,28n).winner.name,'River');
assert.throws(()=>CB.unitCosts(roster,null,'Harbor'),{code:'fraction'});
assert.throws(()=>CB.unitCosts(roster,null,'Unknown'),{code:'missing'});
assert.throws(()=>CB.unitCosts(roster,15n,'Pier'),{code:'fraction'});
const basic=CB.parse(sample('supplier-quotes'))[0];
function test(changes,code){assert.throws(()=>CB.load([{...basic,...changes}]),{code});}
for(const s of ['+1','-2','＝SUM(4)','＠3',' @1','\u200bfoo','A\rB','\u2068B','', 'x'.repeat(121)])test({sku:s},'name');
for(const s of ['0','2.5','-1','1e3','١','+2','10000000000',''])test({min_cases:s},'integer');
for(const s of ['0.001','-1','.02','1000000000000','70.','1e2','2,345',''])test({case_price:s},'amount');
test({free_at_subtotal:'0'},'positive');
test({case_price:'0.00'},'positive');
test({from_cases:'2'},'base');
test({currency:'cad'},'currency');
for(const [mods,code] of [[{},'duplicate'],[{unit:'box'},'basis'],[{currency:'CAD'},'basis'],[{units_per_case:'12'},'terms']])
  assert.throws(()=>CB.load([basic,{...basic,...mods}]),{code});
for(const [txt,code] of [['','empty'],['a,b,c','header'],['a"b','quote'],['"a"x','quote'],['"a','quote'],[CB.fields.join(',')+'\n1,2','shape'],[' '.repeat(CB.limit.bytes+1),'size']])
  assert.throws(()=>CB.parse(txt),{code});
const odd=['Foo, "B" 仓','__proto__','Zip/100','<img src=x>','夏 🏠','constructor'].map((offer,i)=>({...basic,offer,record:2+i}));
const dup=CB.load(odd);
assert.equal(CB.solve(dup[0]).tied.length,odd.length);
assert.deepEqual(CB.load(CB.parse(CB.rowsOf(dup))),dup);
assert.deepEqual(CB.load(CB.parse(CB.rowsOf(roster))),roster);
for (let n of [0n,3n,15n,null])for(const r of CB.report(roster,n).trimEnd().split(/\r?\n/))assert.equal(r.split(',').length,21);
const huge=CB.load([{...basic,units_per_case:'9999999999',min_cases:'9999999999',case_price:'999999999999.99'}])[0];
assert.equal(CB.solve(huge).winner.total,9999999999n*99999999999999n);
assert.equal(CB.solve(huge).winner.delivered,9999999999n**2n);
let state=48311372;
const rand=n=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state/4294967296*n);};
let checks=0,visits=0;
const key=p=>p?[String(p.total),String(p.extra),p.name,String(p.cases)]:null;
const sort=(a,b)=>a.total-b.total||a.extra-b.extra||a.name.localeCompare(b.name);
// Numeric bounds below keep this independent Number-based reference exact.
for(let run=0;run<3000;run++){
  const n=1+rand(4),want=1+rand(92), records=[], pool=[];
  const ref=[];
  for(let i=0;i<n;i++){
    const pack=1+rand(16),minimum=1+rand(10),step=1+rand(5),stock=1+rand(45),fee=rand(3000),waive=rand(4)?1+rand(12000):0;
    const tiers=[...new Set([1,2+rand(8),4+rand(20),5+rand(35)])].sort((a,b)=>a-b).map(t=>[t,1+rand(2600)]);
    const name='A'+i;
    for(const [at,p] of tiers)records.push({sku:'TEST',unit:'each',currency:'USD',offer:name,requested:String(want),units_per_case:String(pack),
      min_cases:String(minimum),case_step:String(step),max_cases:String(stock),delivery_fee:(fee/100).toFixed(2),
      free_at_subtotal:waive?(waive/100).toFixed(2):'',from_cases:String(at),case_price:(p/100).toFixed(2)});
    for(let c=1;c<=stock;c++){
      visits++;
      if(c%step||c<minimum||pack*c<want)continue;
      const price=tiers.filter(([at])=>at<=c).at(-1)[1],goods=c*price;
      pool.push({name,cases:c,extra:pack*c-want,total:goods+(waive&&goods>=waive?0:fee)});
    }
  }
  const group=CB.load(records)[0];
  for(const p of [...pool].sort((a,b)=>a.extra-b.extra||sort(a,b)))
    if(!ref.length||ref.at(-1).total>p.total)ref.push(p);
  assert.deepEqual(CB.solve(group).frontier.map(key),ref.map(key));
  for(const cap of new Set([null,0,1,rand(40),rand(120),...ref.flatMap(p=>[Math.max(0,p.extra-1),p.extra])])){
    const set=pool.filter(p=>cap===null||p.extra<=cap).sort(sort);
    const out=CB.solve(group,cap===null?null:BigInt(cap));
    assert.deepEqual(key(out.winner),key(set[0]));
    for(const o of out.offers)assert.deepEqual(key(o.best),key(set.find(x=>x.name===o.name)));
    checks++;
  }
}
console.log('OK • scenarios 3000 • case quantities',visits,'• capacity checks',checks,'• full frontiers 3000');
