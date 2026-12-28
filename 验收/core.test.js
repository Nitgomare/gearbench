const assert=require('node:assert/strict');
const E=require('../齿研台/engine.js');
let count=0;
function eq(a,b,epsilon=1e-7){assert.ok(Math.abs(a-b)<epsilon,a+' != '+b);count++}
function ok(value){assert.ok(value);count++}
const base=E.initial(),c=E.compute(base);
ok(c.complete);eq(c.a,150);eq(c.ratio,4);eq(c.n,360);eq(c.T,9550*3*.99**2/1440);
eq(c.ft,2000*c.T/60);eq(c.left,c.right);
eq(c.fr,c.ft*Math.tan(20*Math.PI/180));
const d=E.compute({...base,power:6});
eq(d.n,c.n);eq(d.T,2*c.T);eq(d.axes[1].life,c.axes[1].life/8);
for(const id of E.ids){
 const off=E.compute({...base,installed:E.ids.filter(x=>x!==id)});
 ok(off.issues.some(x=>x.id===id));eq(off.stop,['lid','base','cap','bolts'].includes(id)?0:1);
}
for(const b of E.bearings){
 const c=E.compute({...base,b2:b.id,d2:b.d,k2:E.keyIndex(b.d+5)});
 eq(c.axes[2].b.d,b.d);
 ok(!c.issues.some(x=>x.id==='b2'&&x.level==='stop'));
}
for(const offset of [-25,-12,0,12,25]){
 const a=E.compute({...base,offset});
 eq(a.left+a.right,Math.hypot(c.ft,c.fr)*1.3);
 eq(a.left*(63+offset),a.right*(63-offset));
}
for(const mode of Object.keys(E.names)){
 const s=E.initial(mode);E.validate(s);
 for(const p of E.candidates(s)){
   ok(p.err<=s.tol+1e-8);ok(!s.fixed||Math.abs(p.a-s.a)<1e-7);
 }
}
let task=E.initial('task');eq(E.compute(task).stop,1);eq(E.compute(task).nominal,120);
const p=E.candidates(task)[0];eq(p.z1,25);eq(p.z2,75);eq(p.a,150);eq(p.n,480);
let fix=E.initial('fix');eq(E.compute(fix).stop,4);
for(const i of E.compute(fix).issues){
 let patch=i.patch;fix={...fix,...(patch.install?{installed:[...fix.installed,patch.install]}:patch)};
}
ok(E.compute(fix).complete);
for(const patch of [{installed:['s1','s1']},{z1:18.5},{rpm:Infinity},{power:0},{m1:1},{mode:'bad'},{b1:9045},{k1:-1},{offset:26}]){
 assert.throws(()=>E.validate({...base,...patch}));count++
}
for(const m of E.mods)for(const z1 of [18,20,25,35,50])for(const z2 of [18,24,75,80,120]){
 const a=E.compute({...base,m1:m,m2:m,z1,z2});
 eq(a.a,m*(z1+z2)/2);eq(a.n,1440*z1/z2);ok(a.axes[1].life>0&&a.axes[2].life>0);
}
console.log('Core checks passed:',count);
