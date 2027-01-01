// 只在列出的变量内搜索。任务、材料、工况、许用值和已装零件始终沿用原方案。
const Solver=(()=>{
 const D=typeof module==='undefined'?Design:require('./design'),P=typeof module==='undefined'?Plan:require('./plan');
 const integers=([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i);
 function groups(s,c){
   const input={power:'电机功率 kW'};
   if(c.input.chain)Object.assign(input,{teethA:'小链轮齿数',teethB:'大链轮齿数',pitch:'节距'});
   if(c.input.belt)Object.assign(input,{dSmall:'小轮直径',dLarge:'大轮直径',beltCount:'带根数'});
   const g={'输入传动':input};
   if(c.dual){
     g['高速级']={z1:'主动齿数',z2:'从动齿数',m1:'模数',width1:'齿宽'};
     if(!c.right)Object.assign(g['高速级'],{beta1:'螺旋角 °','@a1':'中心距'});
     g['低速级']={z3:'主动齿数',z4:'从动齿数',m2:'模数',width2:'齿宽',beta:'螺旋角 °'};
     if(!c.right)g['低速级']['@a']='中心距';
   }else if(c.worm)g['蜗杆副']={z1:'蜗杆头数',z2:'蜗轮齿数',m1:'模数',q:'直径系数',width2:'齿宽','@a':'中心距'};
   else g['齿轮副']={z1:'主动齿数',z2:'从动齿数',m1:'主动模数',m2:'从动模数',w:'齿宽',span:'跨距',offset:'偏移',...s.fixed?{}:{'@a':'中心距'}};
   for(let j=1;j<c.axes.length;j++){
     const row=g[j===1?'输入轴':j===2&&c.dual?'中间轴':'输出轴']={};
     if(c.dual||c.worm){
       row['journal'+j]='轴颈';row['bearing'+j]='轴承';row['seat'+j]=j===1&&(c.right||c.worm)?'外伸段直径':'轮座直径';
       row['span'+j]='跨距';row['keyLen'+j]=j===2&&c.dual?(c.right?'低速键长':'高速键长'):'键长';
       if(j===2&&c.dual)row[c.right?'midKey':'secondKey']=c.right?'高速键长':'低速键长';
     }else Object.assign(row,{['d'+j]:'轴颈',['b'+j]:'轴承',['k'+j]:'键截面',['l'+j]:'键长'});
   }
   return g;
 }
 const priorities={least:'改动最少',compact:'结构紧凑',life:'轴承寿命长',volume:'轮体用料少',stock:'规格种类少',balanced:'综合权衡'};
 function metrics(s,c){
   const gears=c.dual?c.gears.slice(1):c.worm?[{r:c.d1/2,w:s.wormLength},{r:c.d2/2,w:s.width2}]:c.axes.slice(1);
   const volume=gears.reduce((sum,g)=>sum+Math.PI*g.r**2*(g.w||s.w),0)/1000;
   const compact=c.a+(c.dual?(c.right?c.R:c.a1):0);
   const stock=new Set(c.axes.slice(1).map(a=>a.b.id)).size+new Set(c.stages.map(a=>a.m)).size;
   return {life:Math.min(...c.axes.slice(1).map(a=>a.life)),volume,compact,stock};
 }
 function solve(E,s,locked=[],priority='least'){
   const base=E.compute(s),{dual,worm,right,input}=base,extended=dual||worm;
   const keys=Object.keys(Object.assign({},...Object.values(groups(s,base)))),locks=new Set(locked);
   const free=k=>keys.includes(k)&&!locks.has(k)&&!k.startsWith('@');
   const opts=(k,arr)=>free(k)?[...new Set([s[k],...(arr||E.choices[k]||integers(E.ranges[k]))])]:[s[k]];
   const hits=new Map(),failures=new Map(),ref=metrics(s,base);
   function cost(p){
     const size=p.compact/ref.compact,vol=p.volume/ref.volume,life=Math.min(1,s.hours/p.life);
     if(priority==='balanced')return .3*size+.25*vol+.25*life+.1*p.stock/ref.stock+.1*p.score/(1+p.score);
     return priority==='life'?-p.life:priority==='least'?p.score:p[priority];
   }
   let count=0;
   const fail=t=>failures.set(t,(failures.get(t)||0)+1);
   function result(){
     return {count,found:hits.size,plans:[...hits.values()].sort((a,b)=>cost(a)-cost(b)||a.score-b.score).slice(0,3),
       reasons:[...failures].sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0])};
   }
   const fixedCenter=(c,k)=>!locks.has('@'+k)||Math.abs(c[k]-base[k])<1e-7;
   function trial(seed,improve=true){
     let v={...s,...seed};
     for(let pass=0;pass<7;pass++){
       const x=E.compute(v);count++;
       if(!fixedCenter(x,'a')||!fixedCenter(x,'a1')){fail('固定中心距与候选尺寸不合');return}
       if(x.complete){
         const next=E.validate(v),c=E.compute(next);
         if(!c.complete||!fixedCenter(c,'a')||!fixedCenter(c,'a1'))return;
         const diff=Object.keys(next).filter(k=>k!=='installed'&&next[k]!==s[k]);
         if(diff.some(k=>!free(k)))return;
         const patch=Object.fromEntries(diff.map(k=>[k,next[k]]));
         const score=diff.length+Math.abs(c.err)/Math.max(1,s.tol)+diff.reduce((a,k)=>a+(typeof s[k]==='number'?Math.min(1,Math.abs(next[k]-s[k])/Math.max(1,s[k])):.2),0);
         const id=JSON.stringify(patch);
         if(hits.has(id))return;
         hits.set(id,{patch,score,n:c.n,err:c.err,...metrics(next,c),output:c.output});
         // 同孔径、同类型内查找更高额定动载荷或通用型号。再用原校核复算。
         if(improve&&['life','balanced','stock'].includes(priority)){
           const swap={...patch},bearings=extended?P.bearings:E.bearings;
           for(let j=1;j<c.axes.length;j++){
             const field=(extended?'bearing':'b')+j,a=c.axes[j];
             if(!free(field))continue;
             const options=bearings.filter(x=>x.d===a.d&&!!x.roller===!!a.b.roller);
             const best=priority==='stock'?options.find(x=>c.axes.slice(1,j).some((_,i)=>swap[(extended?'bearing':'b')+(i+1)]===x.id||next[(extended?'bearing':'b')+(i+1)]===x.id)):
               options.sort((x,y)=>y.C-x.C)[0];
             if(best&&best.id!==a.b.id)swap[field]=best.id;
           }
           if(JSON.stringify(swap)!==id)trial(swap,false);
         }
         return;
       }
       let changed=false;
       function set(k,t){
         if(!free(k)||t==null||t===v[k])return;
         if(E.choices[k]?!E.choices[k].includes(t):!(t>=E.ranges[k][0]&&t<=E.ranges[k][1]))return;
         v[k]=t;changed=true;
       }
       for(const q of x.issues)for(const [k,t] of Object.entries(q.patch||{}))set(k,t);
       if(input.belt&&x.input.load>x.input.limit)set('beltCount',Math.ceil(x.input.load/s.beltKW));
       for(let j=1;j<x.axes.length;j++){
         const a=x.axes[j],d=(extended?'journal':'d')+j,b=(extended?'bearing':'b')+j;
         // Ø32 只有插值圆锥滚子型号。增径时保留原支承类型，避免途经 Ø32 改变选型。
         const fitsBearing=n=>!extended||P.bearings.some(opt=>opt.d===n&&opt.roller===a.b.roller);
         if(s.fatigueMode==='参与校核'&&x.issues.some(q=>q.id==='s'+j&&q.title.includes('疲劳'))&&!locks.has(b)){
           set(d,E.choices[d].find(n=>fitsBearing(n)&&n>a.d&&n>=a.minDia));
         }
         if(locks.has(b))set(d,a.b.d);
         else if(a.minDia>a.d+1e-7||a.life<s.hours&&v[b]===a.b.id)set(d,E.choices[d].find(n=>fitsBearing(n)&&n>a.d&&n>=a.minDia-1e-7));
         if(extended){
           const k='seat'+j,end=j===1&&(right||worm);
           if(locks.has(k)&&(end?v[k]>=v[d]:v[k]<=v[d])){
             const fits=E.choices[d].filter(n=>fitsBearing(n)&&n>=a.minDia&&(end?n>v[k]:n<v[k]));
             set(d,end?fits[0]:fits.at(-1));
           }
           if(a.b.d!==v[d])set(b,P.match(v,j,v[d]));
           const mid=dual&&j===2;
           function key(k,limit){
             if(v[k]>limit||v[k]<=a.kw||v[k]<a.minKey-1e-9)set(k,E.choices[k].find(n=>n>a.kw&&n>=a.minKey-1e-9&&n<=limit));
           }
           key(mid&&right?'midKey':'keyLen'+j,P.keySpace(v,x,j));
           if(mid)key(right?'keyLen2':'secondKey',v.width2-v.relief2);
           if(!end){
             const w=worm?v.hubWidth:j===3?v.width2:v.width1;
             const need=Math.ceil(Math.max(2*Math.abs(a.where)+w,mid?2*Math.abs(v.second)+v.width2:0)+a.b.B+6);
             if(need>a.span)set('span'+j,need);
           }
         }
       }
       for(const [i,st] of x.stages.entries()){
         const k=extended?'width'+(worm?2:i+1):'w',mult=Math.max(st.sigma/s.bend,(st.contact/s.contact)**2);
         if(mult>1)set(k,Math.min(E.ranges[k][1],Math.ceil(v[k]*mult)));
       }
       if(!changed||pass===6){x.issues.forEach(q=>fail(q.title));return}
     }
   }
   trial({});
   if(base.issues.some(q=>q.patch?.install)||!keys.some(free))return result();
   // 先按目标转速筛出整数齿数组合，再按改动量和偏差排序。保留原齿数和输入级的备选。
   const variants=[{}],mods=dual?opts('m2'):[];
   if(!input.direct){
     const [a,b]=input.belt?['dSmall','dLarge']:['teethA','teethB'];
     for(const x of opts(a,input.belt?[80,90,100,110]:null))for(const y of opts(b,input.belt?[112,125,132,140,150,160,170,180]:null)){
       if(x!==s[a]||y!==s[b])variants.push({[a]:x,[b]:y});
     }
   }
   const pool=[],z1s=opts('z1'),z2s=opts('z2'),z3s=dual?opts('z3'):[1];
   for(const [idx,ext] of variants.entries()){
     const r=D.drive({...s,...ext}).rpm/s.goal,list=[];
     function add(p,e){
       if(Math.abs(e)*100>s.tol+1e-7)return;
       let score=Math.abs(e)*25;
       for(const k in p)if(p[k]!==s[k])score+=1+Math.abs(p[k]-s[k])/s[k];
       list.push({p,score});
       if(list.length>=(idx?96:2048)){list.sort((a,b)=>a.score-b.score);list.length=idx?3:180}
     }
     for(const z1 of z1s)for(const z2 of z2s){
       if(!dual&&!worm&&(s.fixed||locks.has('@a'))&&!opts('m1').some(m=>Math.abs((z1+z2)*m/2-base.a)<1e-7))continue;
       const target=r*z1/z2;
       if(!dual){add({...ext,z1,z2},target-1);continue}
       if(idx&&z1!==s.z1&&z2!==s.z2)continue;
       for(const z3 of z3s){
         if(idx&&z3!==s.z3&&(z1!==s.z1||z2!==s.z2))continue;
         const ideal=target*z3,lo=Math.max(45,Math.ceil(ideal/(1+s.tol/100)-1e-8)),hi=Math.min(100,Math.floor(ideal/(1-s.tol/100)+1e-8));
         if(lo>hi)continue;
         for(let z4=locks.has('z4')?s.z4:lo;z4<=hi;z4+=locks.has('z4')?101:1){
           if(z4<lo)continue;
           if(right&&!mods.some(m=>m*(z3+z4)<300&&m*(z3+z4)>=259.8&&
             (!locks.has('beta')||Math.abs(m*(z3+z4)/(2*Math.cos(base.beta))-150)<=.01)))continue;
           add({...ext,z1,z2,z3,z4},ideal/z4-1);
         }
       }
     }
     list.sort((a,b)=>a.score-b.score);
     pool.push(...list.slice(0,idx?3:180));
   }
   if(!pool.length)fail('所选齿数、中心距与转速约束未能同时满足');
   const modules=opts('m1'),other=dual?opts('m2'):worm?opts('q'):[null];
   const angle=(m,z,center)=>{
     const u=m*z/(2*center);
     return u>=Math.cos(Math.PI/6)&&u<1?+(Math.acos(u)*180/Math.PI).toFixed(3):null;
   };
   outer:for(const {p} of pool.sort((a,b)=>a.score-b.score)){
     for(const m1 of modules)for(const m of other){
       const v={...p,m1};
       if(dual){
         v.m2=m;
         if(right&&free('beta')){
           const z=v.z3+v.z4;
           v.beta=m*z===294?11.48:angle(m,z,150);
           if(v.beta==null)continue;
         }else if(free('beta')&&!s.beta)v.beta=14;
         if(!right&&free('beta1')&&!s.beta1)v.beta1=14;
       }else if(worm)v.q=m;
       else{
         if(!free('m2')&&s.m2!==m1)continue;
         v.m2=m1;
         if(s.fixed&&Math.abs((v.z1+v.z2)*m1/2-s.a)>1e-6)continue;
       }
       for(const pitch of input.chain?opts('pitch'):[s.pitch]){
         trial({...v,pitch});
         if(count>2200||hits.size>=(priority==='least'?18:120))break outer;
       }
     }
   }
   return result();
 }
 return {groups,solve,priorities,metrics};
})();
if(typeof module!=='undefined')module.exports=Solver;

const savedLocks=new Map(),savedPriorities=new Map();
let solutions=[];
function lockLabel(k,v){
 return /^k[12]$/.test(k)?Engine.keys[v].join(' × '):typeof v==='number'?f(v,3):esc(v);
}
function lockDialog(){
 const locks=savedLocks.get(s.mode)||[],groups=Solver.groups(s,c);
 const rows=Object.entries(groups).map(([title,items])=>'<fieldset class="locks"><legend>'+title+'</legend>'+
   Object.entries(items).map(([k,label])=>'<label><input type="checkbox" data-lock="'+k+'" '+(locks.includes(k)?'checked':'')+'>'+label+' <b>'+lockLabel(k,k.startsWith('@')?c[k.slice(1)]:s[k])+'</b></label>').join('')+'</fieldset>').join('');
 dialog('solver','固定参数求解','<p>勾选要保持的当前值。只调整下方未勾选的参数，尺寸单位为 mm。</p>'+
   '<div class="hint">目标 '+f(s.goal)+' r/min ±'+s.tol+'%，负载 '+f(s.demand,3)+' kW。保留工况、材料、许用值和电机转速。'+(s.fixed||c.dual&&c.right?'已固定'+(c.dual&&c.right?'末级':'')+'中心距 '+f(c.a)+' mm。':'')+'</div>'+
   '<label class="field"><span>优先考虑</span><select id="priority">'+Object.entries(Solver.priorities).map(([k,label])=>'<option value="'+k+'" '+(savedPriorities.get(s.mode)===k?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
   tip('先通过课堂校核，再对候选排序。疲劳计算'+s.fatigueMode+'。')+rows,
   btn('close','取消')+btn('solveRun','查找可行方案','search','primary'));
}
function runSolver(){
 const locks=[...$('contents').querySelectorAll('[data-lock]:checked')].map(el=>el.dataset.lock);
 savedLocks.set(s.mode,locks);
 const labels={};
 for(const [title,row] of Object.entries(Solver.groups(s,c)))for(const [k,name] of Object.entries(row))labels[k]=title+' '+name;
 const priority=$('priority').value;
 savedPriorities.set(s.mode,priority);
 const {plans,count,reasons,found}=Solver.solve(E,s,locks,priority);
 solutions=plans;
 const cards=plans.map(({patch,n,err,life,output,volume,compact,stock},i)=>{
   const diff=Object.entries(patch);
   return block(diff.length?'方案 '+(i+1)+'，调整 '+diff.length+' 项':'当前方案已通过',
     '<p>'+f(n)+' r/min，偏差 '+f(err,3)+'%，输出 '+f(output,3)+' kW，最短轴承寿命 '+f(life,0)+' h</p>'+
     (priority==='least'?'':tip('布局尺寸 '+f(compact,1)+' mm，轮体估算 '+f(volume,0)+' cm³，轴承及模数共 '+stock+' 种规格。'))+
     diff.map(([k,v])=>kv(labels[k],lockLabel(k,s[k])+' → '+lockLabel(k,v))).join(''),
     diff.length?btn('usePlan:'+i,'采用','','primary'):'');
 }).join('');
 dialog('solutions','求解结果','<p>锁定 '+locks.length+' 项，完成 '+count+' 次课堂校核，找到 '+found+' 组。按「'+Solver.priorities[priority]+'」排序。</p>'+
  (priority==='least'?'':reveal('排序依据',tip('布局按中心距计，二级相加，锥齿级取锥距。轮体取分度圆柱体积之和，未扣孔槽。寿命取各轴最小值，规格统计轴承型号和模数。均为比较指标。')+
  tip('综合得分越低越好。布局、体积、规格相对原方案的权重分别为 30%、25%、10%，目标与实际寿命之比占 25%，改动及转速偏差占 10%。'),'solveMethod'))+
  (cards||'<div class="hint">本轮未找到通过全部校核的组合。当前方案保持不变。<p>'+reasons.map(esc).join('、')+'</p>请核对装配、目标转速和锁定条件。</div>')+
  '<p>搜索范围有限。结果需结合实际材料、结构和标准复核。</p>',btn('solve','调整锁定项','edit','line')+btn('close','关闭'));
}
