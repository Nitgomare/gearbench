const assert=require('node:assert/strict');
const E=global.Engine=require('../齿研台/engine');
const D=require('../齿研台/dual'),W=require('../齿研台/worm'),R=require('../齿研台/review'),Solver=require('../齿研台/solver');
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,[x,y].join(' / '));
for(const [M,mode] of [[E,'demo'],[D,'parallel'],[D,'bevel'],[W,'worm']]){
 const s=M.initial(mode),c=M.compute(s);
 const old={...s};delete old.kfB25;delete old.fatigueMode;
 assert.equal(M.validate(old).kfB25,2.8);
 assert.equal(M.validate(old).fatigueMode,'仅试算');
 assert.throws(()=>M.validate({...s,fatigueMode:'忽略'}));
 for(let j=1;j<c.axes.length;j++){
   const a=c.axes[j],r=R.assess(s,c,j);
   assert.ok(!r.error);
   assert.ok(r.list.every(v=>Number.isFinite(v.eq)&&v.staticMax>=v.eq));
   if(c.worm&&j===1)assert.equal(r.lowest,null);
   else assert.ok(r.lowest>0);
   if(!(c.dual&&c.right&&j===1))near(r.list.at(-1).right,(a.span||s.span)/2+a.b.B/2+(j===c.axes.length-1?s.reachOut:0));
 }
 for(const [i,{mesh}] of c.stages.entries()){
   if(c.worm||c.dual&&c.right&&!i){assert.equal(mesh,null);continue}
   assert.ok(mesh.transverse>1&&mesh.tip>0);
   near(mesh.overlap,c.dual?s['width'+(i+1)]*Math.sin(i?c.beta:s.beta1*Math.PI/180)/(Math.PI*s['m'+(i+1)]):0);
 }
}
const single=E.initial(),one=E.compute(single),a=one.axes[1];
near(one.stages[0].mesh.transverse,1.6912923264235975);
const seat=R.assess(single,one,1).list.find(v=>v.name==='齿轮轮座');
near(seat.M,a.loads[0][1]*single.span/4000);
near(seat.T,a.t*single.factor);
near(seat.b,32000*seat.M/(Math.PI*seat.d**3));
near(seat.sf,1/Math.hypot(2.8*seat.b/275,(1.62+.05)*seat.t/310));
const s=D.initial('parallel'),c=D.compute(s),mid=R.assess(s,c,2);
assert.equal(mid.critical,4);
assert.deepEqual(mid.list.map(v=>v.T>0),[false,false,true,true,true,false,false]);
assert.ok(R.assess({...s,direction:'正反转'},c,2).lowest<mid.lowest);
const trial={...s,kfB25:8},strict={...trial,fatigueMode:'参与校核'};
assert.ok(D.compute(trial).complete);
assert.ok(D.compute(strict).issues.some(t=>t.id==='s2'&&t.title.includes('疲劳')));
assert.equal(Solver.solve(D,strict,Object.keys(s)).found,0);
const improved=Solver.solve(D,strict).plans;
assert.ok(improved.length);
for(const {patch} of improved){
 const rebuilt=D.compute(D.validate({...strict,...patch}));
 assert.ok(rebuilt.complete&&!rebuilt.axes[2].b.roller&&R.assess({...strict,...patch},rebuilt,2).lowest>=strict.fatigueTarget);
}
assert.ok(D.compute({...s,m2:2.5}).complete);
assert.ok(D.compute({...s,m2:2.5,seat3:65}).issues.some(t=>t.id==='g2'&&t.msg.includes('输出轴')));
assert.ok(D.compute({...s,m2:3,seat3:65}).complete);
const ref=Solver.metrics(s,c);
for(const p of Object.keys(Solver.priorities)){
 const {plans}=Solver.solve(D,s,['power'],p);
 assert.ok(plans.length);
 if(p==='compact')assert.ok(plans[0].compact<ref.compact);
 if(p==='life')assert.ok(plans[0].life>ref.life);
 for(const {patch} of plans){
   assert.equal(patch.power,undefined);
   assert.ok(D.compute(D.validate({...s,...patch})).complete);
 }
}
const example=require('../齿研台-交付版/课堂案例/08 二级斜齿轮缘复核.json').state;
const gear=D.compute(example);
assert.deepEqual(gear.axes.slice(2).map(a=>[a.b.d,a.b.D,a.b.B,a.b.C]),[[55,90,18,30.2],[60,95,18,31.5]]);
const locks=['z1','z2','z3','z4','bearing1','bearing2','bearing3'];
const answer=Solver.solve(D,example,locks).plans[0].patch;
assert.deepEqual(answer,{m1:3,m2:3});
assert.ok(D.compute({...example,m1:3}).issues.some(t=>t.id==='g2'&&t.msg.includes('输出轴')));
assert.ok(!locks.some(k=>k in answer)&&D.compute({...example,...answer}).complete);
console.log('轴段载荷、疲劳、啮合、六种排序与案例 08 通过');
