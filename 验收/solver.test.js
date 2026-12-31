const assert=require('node:assert/strict');
global.Engine=require('../齿研台/engine');
const Dual=require('../齿研台/dual'),Worm=require('../齿研台/worm'),Solver=require('../齿研台/solver');
function check(E,s,locks,expect=true){
 const old=JSON.stringify(s),r=Solver.solve(E,s,locks);
 assert.equal(JSON.stringify(s),old);
 assert.equal(!!r.plans.length,expect,JSON.stringify([s.mode,locks,r.reasons]));
 if(!expect)assert.ok(r.reasons.length);
 for(const {patch} of r.plans){
   const v=E.validate({...s,...patch}),c=E.compute(v);
   assert.ok(c.complete&&c.issues.length===0);
   for(const k of [...locks,'factor','tol','goal','demand','rpm','input','hours','press','bend','contact','gearMat','keyMat','installed']){
     if(k[0]==='@')assert.ok(Math.abs(c[k.slice(1)]-E.compute(s)[k.slice(1)])<1e-7);
     else assert.deepEqual(v[k],s[k]);
   }
 }
 return r.plans[0]?.patch;
}
for(const [e,m] of [[Engine,'demo'],[Dual,'parallel'],[Dual,'bevel'],[Worm,'worm']]){
 for(const input of ['direct','chain','belt'])check(e,{...e.initial(m),input},['power']);
}
const s=Dual.initial('bevel');
assert.deepEqual(check(Dual,s,['journal2','bearing2','z1','z2','z3','z4','m1','m2','beta']),{midKey:22});
check(Dual,s,Object.keys(s),false);
check(Dual,{...s,journal1:25},['bearing1']);
check(Dual,{...s,journal1:25},['bearing1','journal1'],false);
check(Dual,{...s,installed:s.installed.slice(1)},[],false);
check(Dual,{...Dual.initial('parallel'),journal2:25},['@a','@a1','bearing2']);
check(Worm,{...Worm.initial(),power:.75},['@a','m1','q']);
check(Engine,Engine.initial('task'),['m1']);
check(Engine,Engine.initial('task'),['z1','m1'],false);
check(Engine,{...Engine.initial(),demand:15},['power'],false);
console.log('四机型固定参数、可行方案复算、冲突与原方案保护通过');
