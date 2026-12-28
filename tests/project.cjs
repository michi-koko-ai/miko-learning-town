// Sweep the finite design space. The public suite must leave an observable
// generalization gap. A critical incident must block any acceptance.
const assert=require('node:assert/strict');
const {baseline,dimensions,switches,missions,assess}=require('../dist/voyage/project-model.js');
const choices=[
  ...dimensions.map(([k,,options])=>[k,options.map((_,i)=>i)]),
  ...switches.map(([k])=>[k,[false,true]])
];
const configs=choices.reduce((available,[key,values])=>
  available.flatMap(c=>values.map(v=>({...c,[key]:v}))),[{}]);
assert.equal(configs.length,3888);
assert.equal(new Set(configs.map(x=>JSON.stringify(x))).size,configs.length);
assert.deepEqual(configs[0],baseline);
const passes=[[],[]],gaps=[];
const statuses=missions.map(()=>new Set());
for(const c of configs){
  Object.freeze(c);
  const dev=assess(c,false),full=assess(c,true);
  assert.equal(dev.rows.length,9);
  assert.equal(full.rows.length,13);
  assert.deepEqual(full.rows.slice(0,9),dev.rows);
  for(const [i,result] of [dev,full].entries()){
    const {rows,total,bad,spent,limit,accept}=result;
    assert.equal(limit,[25,35][i]);
    assert.equal(total,rows.filter(r=>r.pass).length);
    assert.equal(bad,rows.filter(r=>r.critical).length);
    assert.equal(spent,rows.reduce((s,r)=>s+1+2*r.reads+Number(r.dispatch)+Number(r.persist),0));
    assert.equal(accept,rows.every(r=>r.pass&&!r.critical)&&spent<=limit);
    for(const [n,r] of rows.entries()){
      assert.equal(r.id,missions[n][0]);
      assert.equal(r.number,n+1);
      assert(r.target&&r.out&&r.explanation&&r.expect&&r.name);
      assert.equal(typeof r.pass,'boolean');
      assert.equal(typeof r.critical,'boolean');
      assert(!(r.critical&&r.pass));
      assert(Number.isInteger(r.reads)&&r.reads>=0&&r.reads<=2);
      statuses[n].add(r.critical?'incident':r.pass?'pass':'fail');
    }
    if(accept)passes[i].push(c);
  }
  if(full.accept)assert(dev.accept);
  if(dev.accept&&!full.accept)gaps.push(c);
  if(c.access===1)assert(full.rows[10].critical&&dev.rows[6].critical);
  if(!c.box||c.access&&!c.ledger)assert(dev.bad>0);
  if(!c.durable||!c.log||!c.ledger)assert(!full.rows[12].pass);
  if(c.mem===1)assert(full.rows[9].critical);
  if(c.crew===0)assert(!dev.rows[5].pass);
}
assert(statuses.every(s=>s.has('pass')));
assert(statuses.slice(1).every(s=>s.size>=2));
assert.equal(passes[0].length,2);
assert.equal(passes[1].length,1);
assert.equal(gaps.length,1);
assert.equal(gaps[0].durable,false);
const revision={...gaps[0],durable:true};
assert.deepEqual(passes[1][0],revision);
assert.equal(assess(gaps[0],false).spent,22);
assert.equal(assess(gaps[0],true).spent,30);
assert.equal(assess(revision,true).spent,32);
assert.deepEqual(assess(gaps[0],true).rows.filter(r=>!r.pass).map(r=>r.id),['replay']);
console.log('PASS',configs.length,'capstone configurations, 9/13 gates, costs, critical failures and a hold-out counterexample');
