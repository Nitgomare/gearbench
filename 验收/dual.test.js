const assert=require('node:assert/strict');
global.Engine=require('../齿研台/engine.js');
const D=require('../齿研台/dual.js');
let n=0;
const ok=v=>{assert.ok(v);n++};
const eq=(v,t)=>ok(Math.abs(v-t)<1e-6);
for(const m of ['bevel','parallel']){
 const s=D.initial(m),a=D.compute(s);
 D.validate(s);
 if(m==='bevel'){
  ok(!a.stop&&a.warn===1&&a.issues[0].id==='k2');
  ok(a.issues[0].patch.midKey===22&&D.compute({...s,midKey:22}).complete);
 }else ok(a.complete);
 eq(a.ratio,m==='bevel'?9.75:12);
 eq(a.axes[2].rpm,m==='bevel'?576:480);
 eq(a.n,1440/a.ratio);
 eq(a.a,m==='bevel'?150:150/Math.cos(14*Math.PI/180));
 eq(a.axes[3].t,a.T*a.ratio*(s.etaA/100)*.98*.99**2);
 for(const x of a.axes.slice(1))eq(x.t*x.rpm,x.power*9550);
 for(const id of s.installed){
   const c=D.compute({...s,installed:s.installed.filter(k=>k!==id)});
   ok(c.issues.some(i=>i.id===id));
   ok(!c.complete);
 }
 const first=D.candidates(s);
 ok(first.length>1);
 for(const goal of [80,100,120,140,148,160,200]){
  const state={...s,goal};
  for(const {patch} of D.candidates(state)){
   const p=D.validate({...state,...patch}),c=D.compute(p);
   ok(c.stop===0);ok(Math.abs(c.err)<=s.tol+1e-7);
   ok(Math.abs(c.a-c.nominal)<=.01);
   eq(c.gears[3].helix,-c.gears[4].helix);
   eq(c.n*c.ratio,1440);
  }
 }
 if(m==='bevel'){
   ok(a.original);eq(a.gears[1].fa,a.gears[2].fr);
   eq(a.gears[2].fa,a.gears[1].fr);
   ok(D.compute({...s,beta:19}).stop>0);
   ok(D.compute({...s,hand:-1}).gears[3].helix<0);
   eq(D.compute({...s,hand:-1}).gears[3].fa,a.gears[3].fa);
 }else{
   const b=D.compute({...s,z2:80,z4:60});
   eq(b.n,120);eq(b.axes[2].rpm,360);ok(b.issues.some(i=>i.id==='g2'&&i.level==='stop'));
   const adjusted=D.compute({...s,z2:80,z4:60,m2:4});ok(adjusted.complete);eq(adjusted.n,120);
   for(const g of b.gears.slice(1))eq(g.fa,g.ft*Math.tan(14*Math.PI/180));
   eq(b.gears[2].helix,b.gears[3].helix);
 }
 for(const patch of [{z3:0},{rpm:0},{hand:0},{z2:60.5},{installed:['x']},{beta:40}]){
   assert.throws(()=>D.validate({...s,...patch}));n++;
 }
}
console.log('Two-stage checks passed:',n);
