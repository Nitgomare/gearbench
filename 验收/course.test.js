const assert=require('node:assert/strict');
global.Engine=require('../齿研台/engine');
const Dual=require('../齿研台/dual'),W=require('../齿研台/worm'),P=require('../齿研台/plan');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
for(const mode of ['parallel','bevel','worm']){
 const E=mode==='worm'?W:Dual,s=E.initial(mode);
 const a=E.compute(E.validate({...s,taskType:'带式输送机',dutyMode:'按班制折算',velocity:1.6,drum:250,pull:1500,years:8,days:250,daily:16,duty:80}));
 near(a.required*a.efficiency,2.4);near(a.err,100*(a.n/(60000*1.6/(Math.PI*250))-1));
 const old=E.validate({...s,dutyMode:'按班制折算',years:8,days:250,daily:16,duty:80});
 near(old.hours,25600);
 const revised=E.validate({...s,shoulder2:4.5,relief2:1.5});
 near(revised.shoulder2,4.5);near(revised.relief2,1.5);
 assert.throws(()=>E.validate({...s,relief2:0}));
 if(mode==='parallel'){
   const gears={...s,beta1:12,beta:18};
   assert.match(E.spec(gears,E.compute(gears),'g1'),/12°/);
   assert.match(E.spec(gears,E.compute(gears),'g4'),/18°/);
   const v={...s,secondKey:40,relief2:1.5,width2:41};
   assert.ok(E.compute(v).issues.some(t=>t.id==='k2'&&t.level==='stop'));
   assert.ok(!E.compute({...v,relief2:.5}).issues.some(t=>t.id==='k2'&&t.level==='stop'));
 }
 const mismatched={...s,journal1:35};
 assert.ok(E.compute(mismatched).issues.some(t=>t.id==='b1'&&t.level==='stop'));
 const patched={...mismatched,bearing1:P.match(mismatched,1)};
 assert.equal(E.compute(patched).axes[1].b.d,35);
 assert.ok(!E.compute(patched).issues.some(t=>t.id==='b1'&&t.level==='stop'));
 assert.throws(()=>E.validate({...s,bearing1:'<script>'}));
 for(const input of ['direct','chain','belt']){
   const v=E.validate({...s,input}),c=E.compute(v);
   assert.ok(c.n>0&&!c.stop);
   for(const a of c.axes.slice(1)){
     near(a.life,Math.min(...a.ends.map(t=>t.h)));
     assert.ok(a.pre>0&&a.moment>0&&a.pressure>0);
   }
   if(c.worm){
     near(c.d1,50);near(c.d2,200);near(c.a,125);near(c.ratio,20);
     near(c.n,1440/20/c.input.ratio);
     near(c.gears[1].ft,c.gears[2].fa);near(c.gears[1].fa,c.gears[2].ft);
     near(c.eta,.2*(1-.2*.03)/(.2+.03));
     near(c.efficiency,c.input.eta*c.eta*.98*.99**2);
     near(c.temp,v.ambient+1000*(v.power*c.input.eta-c.output)/(.65*16));
     near(c.stages[0].contact,480*Math.sqrt(1.2*c.T2/(50*25*1600)));
     assert.ok(E.candidates(v).length);
     assert.ok(E.compute({...v,heatArea:.1}).issues.some(i=>i.title.includes('散热')));
   }
 }
}
for(const mode of ['bevel','parallel']){
 const old=Dual.initial(mode);
 delete old.journal1;
 old.installed=old.installed.filter(id=>!id.startsWith('sp'));
 assert.deepEqual(Dual.validate(old),Dual.initial(mode));
}
console.log('课程任务、选型、旧版兼容与蜗杆计算通过');

for(const mode of ['demo','parallel','bevel','worm']){
 const E=mode==='worm'?W:mode==='demo'?global.Engine:Dual;
 const v=E.initial(mode);
 for(const k of Object.keys(v))if(/^keyMat|^gearMat[1-4]/.test(k))delete v[k];
 const legacy=E.validate(v);
 assert.equal(P.material(legacy,'k1'),'45 钢');
 assert.equal(P.material(legacy,'g1'),mode==='worm'?v.wormMat:v.gearMat);
 assert.throws(()=>E.validate({...v,keyMat2:'<script>'}));
 assert.throws(()=>E.validate({...v,gearMat1:'x'}));
 const updated=E.validate({...v,keyMat:'40Cr 调质',keyMat2:'45 钢调质',gearMat2:'45 钢正火'});
 assert.equal(P.material(updated,'k1'),'40Cr 调质');
 assert.equal(P.material(updated,'g2'),mode==='worm'?v.wheelMat:'45 钢正火');
 assert.equal(P.material(updated,'k2'),Dual.is(mode)?'高速侧 45 钢调质 / 低速侧 40Cr 调质':'45 钢调质');
 assert.deepEqual(E.validate(JSON.parse(JSON.stringify(updated))),updated);
}
console.log('选材继承、独立选材、旧方案及材料校验通过');
