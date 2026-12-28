const assert=require('node:assert/strict');
global.Engine=require('../齿研台/engine.js');
const Dual=require('../齿研台/dual.js'),D=require('../齿研台/design.js');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,[a,b].join(' != '));
// 20/30 齿链轮和 27/70 齿末级。24 mm 超限，25 mm 刚好用满轴段。
const chain={...Dual.initial('bevel'),input:'chain',z3:27,z4:70,beta:14.07,midKey:24};
const before=Dual.compute(chain);
close(before.axes[2].minKey,24.1679415);
assert.equal(before.issues.length,1);
assert.deepEqual(before.issues[0].patch,{midKey:25});
const fitted=Dual.compute(Dual.validate({...chain,...before.issues[0].patch}));
close(fitted.axes[2].pressure,84.239595);
assert.ok(fitted.complete);
assert.throws(()=>Dual.validate({...chain,midKey:26}));
for(const power of [0.5,1,1.5,2,2.5,3,3.2,3.5,5,15]){
 const test={...chain,power,midKey:14};
 const c=Dual.compute(test),q=c.issues.find(x=>x.id==='k2');
 const first=Dual.choices.midKey.find(length=>length>=c.axes[2].minKey);
 if(first===14)assert.ok(!q);
 else if(first){
   assert.equal(q.patch.midKey,first);
   assert.ok(!Dual.compute(Dual.validate({...test,...q.patch})).issues.some(x=>x.id==='k2'));
 }else assert.ok(!q.patch&&q.msg.includes('最长可装 25 mm'));
}
for(const mode of ['demo','bevel','parallel']){
 const E=mode==='demo'?Engine:Dual,base=E.initial(mode);
 const old={...base};
 for(const k of Object.keys(D.defaults(mode)))if(!['hours','press','joint'].includes(k))delete old[k];
 if(mode==='bevel'){
  old.installed=old.installed.filter(k=>k!=='motor'&&k!=='coupling');delete old.midKey;
 }
 assert.deepEqual(E.validate(old),base);
 for(const input of ['direct','belt','chain']){
   const s=E.validate({...base,input}),c=E.compute(s);
   const r=input==='direct'?1:input==='belt'?135/90/.985:1.5;
   close(c.total,c.ratio*r);close(c.n,s.rpm/c.total);
   close(c.efficiency,(input==='direct'?.99:input==='chain'?.96:.95)*.99**(c.dual?3:2)*s.etaA/100*(c.dual?.98:1));
   close(c.outputT,9550*c.output/c.n);
   close(c.required*c.efficiency,s.demand);
   for(const a of c.axes.slice(1)){
     close(a.rpm*a.t,9550*a.power);
     assert.ok(a.minKey>0&&a.moment>0&&a.life>0);
   }
   if(input==='chain'){
     const {links,C,length}=c.input,x=C/s.pitch;
     close(links,2*x+25+100/(4*Math.PI**2*x));
     close(links%2,0);close(length,links*s.pitch);
   }
   if(input==='belt'){
     close(c.input.speed,Math.PI*90*1440/60000);
     close(c.input.side,6000/c.input.speed);
     close(E.compute({...s,dLarge:110,dSmall:110}).input.length,2*s.spacing+Math.PI*110);
   }
   const q=E.candidates(s)[0];assert.ok(q);
   const patch=q.patch||{z1:q.z1,z2:q.z2,m1:q.m,m2:q.m};
   const p=E.compute(E.validate({...s,...patch}));
   assert.ok(!p.stop&&Math.abs(p.err)<=s.tol);
   for(const k of ['motor','coupling'])assert.ok(E.compute({...s,installed:s.installed.filter(i=>i!==k)}).stop);
   for(const bad of [{input:'bad'},{teethA:20.2},{spacing:0},{etaA:110},{etaBearing:0},{pitch:10},{beltCount:0}]){
     assert.throws(()=>E.validate({...s,...bad}));
   }
   console.log(mode,input,'PASS');
 }
}
