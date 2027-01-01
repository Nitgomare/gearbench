const designTitles={
 midKey:['锥齿侧键长','mm'],input:['输入方式',''],dSmall:['主动轮直径','mm'],dLarge:['从动轮直径','mm'],slip:['滑动率','%'],spacing:['初选中心距','mm'],
 teethA:['主动轮齿数','齿'],teethB:['从动轮齿数','齿'],pitch:['链节距','mm'],rating:['额定转矩','N·m'],beltKW:['单根修正功率','kW'],beltCount:['带根数','根'],chainN:['许用拉力','N'],
 demand:['负载所需功率','kW'],etaDirect:['联轴器效率','%'],etaBelt:['带传动效率','%'],etaChain:['链传动效率','%'],etaA:['高速级效率','%'],etaB:['低速级效率','%'],etaBearing:['每对轴承效率','%'],
 contact:['齿面许用值','MPa'],combined:['轴许用等效应力','MPa'],shear:['键许用切应力','MPa']
};
for(const [k,v] of Object.entries({
 taskType:'任务条件',pull:'工作拉力/N',velocity:'输送带速度/m/s',drum:'滚筒直径/mm',years:'使用年限/年',daily:'每天工作/h',days:'年工作日/天',duty:'运转占比/%',dutyMode:'寿命依据',loadKind:'负载性质',direction:'转向',starts:'起动方式',service:'工作环境',ambient:'环境温度/°C',wall:'箱壁厚度/mm',flange:'凸缘厚度/mm',fastener:'连接螺栓',oil:'润滑方式',seal:'轴伸密封',viscosity:'油品黏度',gearMat:'默认齿轮材料',keyMat:'默认平键材料',shaftMat:'轴材料',grade:'精度等级',splitRatio:'拟取高速级比',width1:'高速齿宽/mm',width2:'齿宽/mm',beta1:'高速螺旋角/°',second:'低速轮位置/mm',secondKey:'低速键长/mm',wormMat:'蜗杆材料',wheelMat:'蜗轮材料',q:'直径系数 q',friction:'摩擦系数 fᵥ',etaOil:'搅油效率/%',heatArea:'有效散热面积/m²',heatK:'散热系数/W/m²K',oilLimit:'油温上限/°C',hubWidth:'轮毂宽/mm',wormLength:'螺纹段长/mm'
})){const [label,...unit]=v.split('/');designTitles[k]=[label,unit.join('/')]}
const workSteps=['任务','动力','分配','传动','轴系','复核'];
const tip=t=>'<p class="micro rule">'+t+'</p>';
const pct=v=>f(v*100,2)+'%';
const reveal=(title,content,key)=>'<details data-keep="'+key+'"><summary>'+title+'</summary>'+content+'</details>';
const compareLimit=(name,x,limit,unit)=>kv(name,f(x)+' / '+limit,unit,x>limit);
function linkTheory(){
 const u=c.input;
 if(u.direct)return tip('T计算 = K × 9550 P / n。按计算转矩初选，轴孔与许用转速需对照型号表。');
 return tip(u.belt?'v = πdn / 60000，α = asin[(D − d) / (2a)]，小轮包角 π − 2α。开口带长 L = 2a cosα + π(D + d)/2 + (D − d)α。':'v = p z₁ n / 60000，x = a / p。链节数约为 2x + (z₁ + z₂)/2 + (z₂ − z₁)² / (4π²x)。按偶数节反求 x。')+
 tip('有效拉力 F = 1000 P / v。压轴力按 '+(u.belt?'2F':'1.2F')+' 估算，支承计算另乘载荷系数 K。');
}
function chainInspect(){
 const {stock,d,D}=c.input;
 return '<div class="chainInfo"><div class="caption"><strong>'+stock.code+' 单排滚子链</strong>'+btn('chainView','看滚子啮合','axis','link')+'</div>'+
   kv('分度圆直径',f(d,1)+' / '+f(D,1),'mm')+
   kv('滚子外径 / 内节内宽',stock.roller+' / '+stock.inside,'mm')+
   kv('链轮齿宽',f(stock.face),'mm')+'</div>';
}
function inputFields(detail=false){
 const u=c.input;
 return (detail?'':field('input'))+(u.direct?fields('joint','rating'):
  (u.belt?fields('dSmall','dLarge','slip','spacing','beltCount','beltKW'):fields('pitch','teethA','teethB','spacing','chainN')+chainInspect())+
  (u.belt?kv('理论带长',f(u.length),'mm')+kv('小轮包角',f(u.wrap),'°'):kv('链长',u.links+' 节 / '+f(u.length),'mm')+kv('修正中心距',f(u.C),'mm'))+
  kv(u.belt?'带速':'平均链速',f(u.speed),'m/s')+kv('有效拉力',f(u.pull),'N')+kv('估算压轴力',f(u.side),'N'))+
  compareLimit(u.direct?'计算 / 额定转矩':u.belt?'设计 / 可用功率':'设计 / 许用拉力',u.load,u.limit,u.unit)+
  tip(u.direct?'直联传动比为 1，计算转矩取电机转矩乘载荷系数。':u.belt?'i₀ = D / [d (1 − 滑动率)]。单根功率已含包角和长度修正。':'i₀ = 从动齿数 / 主动齿数。链长向上取偶数节，再反算中心距。');
}
function motorFields(){
 return fields('rpm','power')+motorList()+
 kv('目标负载转矩',f(9550*s.demand/s.goal),'N·m')+
 kv('所需电机功率',f(c.required,3),'kW',s.power<c.required-1e-8)+
 (c.motor?'<div class="caption"><span>按负载功率 ÷ 总效率初选</span>'+(s.power===c.motor?badge(c.motor+' kW 已选'):btn('motorFit','采用 '+c.motor+' kW','','on'))+'</div>':tip('所需功率超出教学电机表。'));
}
function gearTheory(i){
 const a=c.stages[i],x=c.axes[i+1],idx=i*2+1;
 const rule=c.dual?(i||!c.right?'斜齿按 zᵥ = z / cos³β。Fr = Ft tan20° / cosβ，Fa = Ft tanβ。':'锥齿按齿宽中点和 zᵥ = z / cosδ。Fr = Ft tan20° cosδ，Fa = Ft tan20° sinδ。'):'直齿按 zᵥ = z。Fr = Ft tan20°，Fa = 0。';
 return tip('i = '+s['z'+(idx+1)]+' / '+s['z'+idx]+'。Ft = 2000 × '+f(x.t)+' / '+f(a.d)+' ≈ '+f(2000*x.t/a.d)+' N。'+rule)+
 tip('σF ≈ K Ft / [π b m (0.154 − 0.912 / zᵥ)]。有效齿宽 b = '+a.w+' mm。')+
 table(['齿轮','分度圆 mm','齿根 MPa'],[idx,idx+1].map(j=>{const g=(c.dual?c.gears:c.axes)[j];return [parts['g'+j],f(g.r*2),f(g.lewis)]}));
}
function meshReadout(i,report=false){
 const m=c.stages[i]?.mesh;
 if(!m)return '';
 const text=m.error?tip(m.error):
 kv('端面 / 轴向重合度',f(m.transverse,3)+' / '+f(m.overlap,3))+
 kv('总重合度',f(m.total,3),'',m.total<1)+kv('最小端面齿顶厚',f(m.tip,3),'mm',m.tip<=0)+
 kv('当量齿数 / 根切界限',f(m.virtual)+' / '+f(m.limit),'',m.virtual<m.limit)+
 tip('按标准零变位齿形估算。总重合度小于 1 时，理论上不能连续传动。根切用小轮当量齿数初筛。');
 return report?'<h3>第 '+(i+1)+' 级圆柱齿轮啮合</h3>'+text:reveal('啮合诊断',text,'mesh'+i);
}
function stressReport(){
 return '<h3>轴段危险截面试算</h3>'+tip('疲劳计算'+s.fatigueMode+'，目标 S ≥ '+s.fatigueTarget+'，φτ = '+s.meanShear+'。按轴段两端及载荷突变点取不利侧。弯矩按幅值叠加，计入轴向力偶，未计直接轴向正应力。')+
 c.axes.slice(1).map((a,i)=>{
   const r=Review.assess(s,c,i+1);
   return '<h4>'+parts['s'+(i+1)]+'</h4>'+(r.error?tip(r.error):table(['段','截面距跨中 mm','M / T (N·m)','最大 σeq (MPa)','Kσ / Kτ','屈服系数','疲劳 S'],
     r.list.map((q,k)=>[(k+1)+(k===r.critical?' ★':''),f(q.x),f(q.M)+' / '+f(q.T),f(q.staticMax),r.mat?q.kb+' / '+q.kt:'—',safety(q.staticSF),safety(q.sf)]))+
   tip(r.mat?'★ 为疲劳安全系数最低段。综合系数须按实际截面核定。':'★ 为等效应力最大段。蜗杆材料缺少对应疲劳数据，未纳入疲劳筛选。'));
 }).join('');
}
function gearSection(i){
 const a=c.stages[i],fixed=false;
 const fieldsHTML=c.dual?dualFields(i+1):fields('m1','m2','z1','z2','w','style')+fitFields();
 return '<div class="axisCard" data-focus="g'+(2*i+1)+' g'+(2*i+2)+'"><div class="caption"><h3>'+(c.dual?(i?'低速级':'高速级')+(c.right?(i?'斜齿轮':'锥齿轮'):'斜齿轮'):'直齿轮副')+'</h3>'+zoomButton('g'+(2*i+1)+',g'+(2*i+2))+'</div>'+fieldsHTML+
  kv('本级传动比',f(a.ratio,4))+kv('最小模数估算',!c.dual&&s.m1!==s.m2?'请先统一模数':f(a.min,3)+' mm')+
  ((!c.dual&&s.m1!==s.m2)?btn('modFit:sync','统一为 '+s.m1+' mm','','on full'):fixed?tip('原装锥齿轮保留大端模数，仅作校核。'):a.suggest?
   (a.suggest===a.m?tip('已取满足应力估算的最小备选模数。'):btn('modFit:'+i,'试用备选模数 '+a.suggest+' mm','','on full')):tip('当前模数表无法满足强度。调整功率、齿宽或齿数。'))+
  kv('小轮计算直径',f(a.d),'mm')+
  kv('圆周力',f(c.dual?c.gears[2*i+1].ft:c.ft),'N')+kv('径向力',f(c.dual?c.gears[2*i+1].fr:c.fr),'N')+(c.dual?kv('小轮轴向力',f(c.gears[2*i+1].fa),'N'):'')+
  compareLimit('最大齿根弯曲',a.sigma,s.bend,'MPa')+compareLimit('齿面接触估算',a.contact,s.contact,'MPa')+
  kv('节圆线速度',f(a.speed),'m/s')+meshReadout(i)+reveal('本级受力与弯曲计算',gearTheory(i),'gear'+i)+'</div>';
}
function midKeyControl(){
 const i=c.issues.findIndex(q=>q.id==='k2'&&q.level==='warn'),q=c.issues[i];
 const note=s.midKey===Design.midSeat.width?'已用满轴段，未留轴向余量。':'更换键长时，轴上键槽同步调整。';
 return field('midKey')+(q?.patch?.midKey?btn('fix:'+i,'采用 '+q.patch.midKey+' mm 平键','','on full'):tip(q?.msg||note));
}
function materialFields(id){
 const j=id[1],mat=Plan.material(s,id);
 if(/^g[1-4]$/.test(id)&&!c.worm){
   return field('gearMat'+j,'齿轮材料')+tip(mat+'，齿面硬度 '+Plan.hardness[mat]+'（表 10-1）。')+
     reveal('复核共用许用值',fields('bend','contact')+tip('两轮分别查疲劳强度及修正系数。当前试算共用一组许用值，按较弱者取值，切换材料不会自动改写。'),'gearLimits');
 }
 if(!/^k[1-3]$/.test(id))return '';
 const mid=c.dual&&j==='2';
 return field('keyMat'+j,mid?'高速侧平键材料':'平键材料')+(mid?field('keyMatLow','低速侧平键材料'):'')+
   tip(mat+'。平键常用 45 钢，核对抗拉强度是否达到 600 MPa。')+
   reveal('平键许用值与查表依据',fields('press','shear')+
     tip('静连接按键、轴和轮毂三者中较弱材料取值。下表仅适用于钢件。共用许用值需手动复核。')+
     table(['表 6-2','许用挤压应力 MPa'],[['静载荷','120–150'],['轻微冲击','100–120'],['冲击','60–90']]),'keyLimits');
}
function materialsList(kind){
 const keys=ids.filter(id=>id[0]===kind&&id.length===2);
 const gear=kind==='g',base=gear?'gearMat':'keyMat';
 const labels=keys.map(id=>field(base+id[1],!gear&&c.dual&&id==='k2'?'中间轴高速侧':parts[id])).join('');
 return field(base)+reveal(gear?'分别选择各轮材料':'分别选择各键材料',labels+(!gear&&c.dual?field('keyMatLow','中间轴低速侧'):'')+tip('选用单独材料后，修改默认值不会覆盖该项。'),base);
}
function axisSection(a,j,part=false){
 const inputs=part?axisControls(j,part):'<div class="caption"><h3>'+parts['s'+j]+'</h3>'+zoomButton('s'+j+',b'+j+',k'+j)+'</div>'+
 (c.dual||c.worm?axisControls(j):
 field('d'+j)+field('b'+j,'轴承')+field('k'+j,'键宽 × 键高')+field('l'+j,'键长'));
 const results=lifeTable(a)+kv('键长下限估算',f(a.keyLower),'mm',a.keyShort)+kv('轴径下限估算',f(a.minDia),'mm',a.minDia>a.d)+kv('最大弯矩估算',f(a.moment),'N·m')+
 compareLimit('扭转切应力',a.tau,s.tau,'MPa')+compareLimit('弯扭等效应力',a.stress,s.combined,'MPa')+
 compareLimit('键挤压',a.pressure,s.press,'MPa')+compareLimit('键剪切',a.shear,s.shear,'MPa')+
 kv('支反力上界',f(a.Ra,0)+' / '+f(a.Rb,0),'N')+kv('额定动载荷 C',a.C,'kN')+kv('等效动载荷',f(a.equiv,0),'N')+
 kv('基本额定寿命',f(a.life,0),'h',a.life<s.hours);
 if(part)return inputs+block('强度与寿命',results);
 return '<div class="axisCard" data-focus="s'+j+' b'+j+' k'+j+'">'+inputs+results+'</div>';
}
function coursePage(){
 const u=c.input,gears=c.dual?'g1 g2 g3 g4':'g1 g2',shafts=c.dual?'s1 s2 s3':'s1 s2';
 const step=(i,title,focus,html,extra='')=>'<section class="calcStep" id="calc'+i+'" data-focus="'+focus+'"><div class="pair"><h2><span>0'+(i+1)+'</span>'+title+'</h2>'+extra+'</div>'+html+'</section>';
 return '<div class="steps">'+workSteps.map((label,i)=>btn('jump:'+i,'<span>0'+(i+1)+'</span>'+label)).join('')+'</div>'+
 step(0,'任务书与工作条件','motor',btn('solve','固定参数求解','search','line full')+taskFields(),btn('mission','看要求','book','link'))+
 step(1,'传动方案与电动机','motor coupling s1',field('input')+(u.chain?btn('chainView','查看链轮与滚子啮合','axis','on full'):'')+tip('电动机 → '+u.name+' → 减速器。先估各段效率，再确定额定功率与满载转速。')+
 field(Design.etaKey(s))+(c.worm?kv('啮合与搅油效率',f(c.etaA)+'%'):field('etaA',c.dual?'高速级效率':'齿轮副效率'))+(c.dual?field('etaB'):'')+field('etaBearing')+
 kv('总效率',pct(c.efficiency))+tip('η = 输入效率 × 各级效率之积 × 支承效率的 '+(c.axes.length-1)+' 次方。')+motorFields()+
 tip('本页用所选电机功率作满载试算。传动参数改变后，返回核对功率和转速。')+
 block('初选输入比',kv('输入级传动比',f(u.ratio,4))+kv('减速器输入转速',f(u.rpm),'r/min')+
 (u.direct?tip('直联输入比为 1。'):tip('先估输入比。第 4 步校核尺寸与容量后，回到这里复查。')+btn('jump:3','调整输入传动尺寸','','line full'))),zoomButton('motor,coupling'))+
 step(2,'传动比分配与各轴参数',gears,ratioFields()+
 block('各轴运动与动力',powerTable()+tip('转速 r/min，功率 kW，转矩 N·m。T = 9550P/n。每轴扣除本轴支承损失。')+kv('输出功率',f(c.output,3),'kW',c.output<s.demand)+kv('损失功率',f(s.power-c.output,3),'kW')))+
 step(3,'传动件选型与强度',gears,'<div data-focus="coupling">'+block(u.name+'详选',inputFields(true)+reveal('查看计算式',linkTheory(),'links'))+'</div><div data-focus="'+gears+'">'+field('grade')+
 (c.worm?wormFields():materialsList('g')+fields('bend','contact')+tip('材料与精度记入报告。按热处理、循环次数和可靠度查表填许用值。')+
 c.stages.map((a,i)=>gearSection(i)).join('')+reveal('模数计算与许用应力',tip(moduleRule)+tip(contactRule),'mod'))+'</div>')+
 step(4,'轴径初估、选型与回算',shafts,field('shaftMat')+fields('tau','combined')+materialsList('k')+fields('press','shear')+
 tip('材料为选型记录。先查许用值，初选轴颈和轴承，再以跨距和力点复算。支点 A、B 位于跨中负、正两侧。')+
 (c.dual||c.worm?tip(modelNote):fields('span','offset')+btn('align','匹配轴承与平键','axis','line full'))+
 reveal('计算依据',tip(shaftRule)+tip('τ = 16000 KT / (πd³)，σ弯 = 32000 M / (πd³)。键剪切 = 2000 KT / [D B (l − B)]，键挤压 = 4000 KT / [D h (l − B)]。')+tip('L₁₀h = 10⁶ / (60 n) × (1000 C / P)ᵖ。球轴承 p = 3，滚子轴承 p = 10/3。'),'limits')+
 c.axes.slice(1).map((a,i)=>axisSection(a,i+1)).join(''))+
 step(5,'箱体、润滑与整机复核','base lid cap',housingFields()+kv('已安装',s.installed.length+' / '+ids.length,'组')+
 (c.complete?'<div class="good">通过当前课堂检查。</div>':c.issues.map((q,i)=>'<div class="issue '+q.level+'"><b>'+q.title+'</b><p>'+q.msg+'</p><div class="caption">'+btn('jump:'+issueStep(q), '调整参数','','link')+(q.patch?btn('fix:'+i,q.patch.install?'装入':'应用建议','','link'):'')+'</div></div>').join(''))+
 tip('复查润滑与密封、定位、装拆空间。试转后在报告中填写选型理由。')+btn('report','整理设计报告','doc','primary full')+(c.dual||c.worm?btn('removeAll','从空台装配','layers','line full'):''));
}
function issueStep(q){
 if(q.id==='motor')return q.title.includes('转速')?2:1;
 return q.id==='coupling'?3:q.id.startsWith('g')?(q.title.includes('转速')?2:3):['base','lid','cap','bolts','aux'].includes(q.id)?5:4;
}
function powerTable(){
 return table(['位置','转速','功率','转矩'],[['电机',s.rpm,s.power,f(c.input.torque)],...c.axes.slice(1).map((a,i)=>[parts['s'+(i+1)],f(a.rpm,1),f(a.power,3),f(a.t)])]);
}
function inlineChoose(){
 proposals=E.candidates(s);
 $('inlinePicks').innerHTML=proposals.length?proposals.slice(0,5).map((p,i)=>{
   const a=p.patch||p;
   return '<div class="pickRow"><span>'+a.z1+' / '+a.z2+(c.dual?' → '+a.z3+' / '+a.z4:'')+'<small>m '+(a.m||a.m2)+(c.dual&&c.right?'，β '+a.beta+'°':'')+'　'+f(p.n)+' r/min</small></span>'+btn((c.dual?'pair:':'apply:')+i,'采用','','on')+'</div>';
 }).join('')+tip(c.dual?'表中 m 为低速级模数。采用后复核强度和寿命。':'采用后复核强度和寿命。'):tip('没有满足轴距与转速的组合，请调整输入级、目标或容差。');
}
const moduleRule='固定齿数和齿宽，按齿根与接触两项控制。m需求 ≈ m × max(√(σF / [σF]), σH / [σH])。取不小于估算值的备选模数，再复核中心距、键槽及轮缘。锥齿按中点折算，仅作近似。';
const shaftRule='支反力与弯矩按各集中力绝对值叠加，外传动按悬臂载荷计。σeq = √(σ弯² + 3τ²)。键工作长度取全长减键宽。轴向力产生的附加力矩按幅值上界计入。深沟球按 Fr + 1.5Fa 初筛，圆锥滚子按派生力分端计算。';
const contactRule='钢对钢简化线接触 σH ≈ 189.8 √[2 K Ft (1 + 1/i) / (b d sin20° cos20°)]，d 为小轮计算直径。';
function designReport(){
 const u=c.input;
 return taskSummary()+'<h3>输入传动与功率分配</h3><p>电动机 → '+u.name+' → '+(c.worm?'蜗杆 → 蜗轮':c.dual?'高速级 → 低速级':'直齿轮副')+' → 输出轴。'+u.spec+'。设计值 / 容量为 '+f(u.load)+' / '+u.limit+' '+u.unit+'。</p>'+linkTheory()+
 (u.direct?'':'<p>'+(u.belt?'滑动率 '+s.slip+'%，带根数 '+s.beltCount+'，小轮包角 '+f(u.wrap)+'°。':'节距 '+s.pitch+' mm，链长 '+u.links+' 节。')+'中心距 '+f(u.C)+' mm，长度 '+f(u.length)+' mm，线速 '+f(u.speed)+' m/s，有效拉力 '+f(u.pull)+' N，压轴力 '+f(u.side)+' N。</p>')+
 '<div class="eq">i总 = '+[u.ratio,...c.stages.map(a=>a.ratio)].map(x=>f(x,4)).join(' × ')+' = '+f(c.total,4)+'，目标 '+f(s.rpm/s.goal,4)+'<br>η总 = '+[s[Design.etaKey(s)],c.worm?f(c.etaA,4):s.etaA,...(c.dual?[s.etaB]:[]),...c.axes.slice(1).map(()=>s.etaBearing)].map(x=>x+'%').join(' × ')+' = '+pct(c.efficiency)+'<br>所需电机功率 = '+s.demand+' / '+f(c.efficiency,5)+' ≈ '+f(c.required,3)+' kW，输出 '+f(c.output,3)+' kW，损失 '+f(s.power-c.output,3)+' kW。</div>'+powerTable()+tip('转速 r/min，功率 kW，转矩 N·m。各轴功率已扣除该轴支承损失。')+
 (c.worm?'':'<h3>模数初选与齿面复核</h3>'+table(['级次','齿宽 mm','采用 m','估算下限','齿根 MPa','接触 MPa'],c.stages.map((a,i)=>[i+1,a.w,a.m,f(a.min,3),f(a.sigma),f(a.contact)]))+tip(moduleRule)+tip(contactRule+'齿面许用 '+s.contact+' MPa，齿根许用 '+s.bend+' MPa。'))+
 c.stages.map((_,i)=>meshReadout(i,true)).join('')+stressReport()+'<h3>轴系与连接校核</h3>'+table(['位置','弯矩 N·m','轴径下限 mm','等效 MPa','键剪切 MPa','键挤压 MPa'],c.axes.slice(1).map((a,i)=>[parts['s'+(i+1)],f(a.moment),f(a.minDia),f(a.stress),f(a.shear),f(a.pressure)]))+
 tip(shaftRule)+tip('σ弯 = 32000 M / (πd³)，键剪切 = 2000 KT / [D B (l − B)]，键挤压 = 4000 KT / [D h (l − B)]。等效、键剪切、键挤压许用值分别为 '+[s.combined,s.shear,s.press].join('、')+' MPa。')+
 table(['位置','控制键 B×h×l mm','C kN','支反力 N','P N','L₁₀h'],c.axes.slice(1).map((a,i)=>[parts['s'+(i+1)],[a.kw,a.kh,a.len].join('×'),a.C,f(a.Ra,0)+' / '+f(a.Rb,0),f(a.equiv,0),f(a.life,0)]))+
 tip('L₁₀h = 10⁶ / (60 n) × (1000 C / P)ᵖ，球轴承 p = 3，滚子轴承 p = 10/3。目标 '+s.hours+' h。载荷与许用值为课堂假设。');
}

const zoomButton=ids=>btn('detail:'+ids,'局部观察','fit','link');
let lastStep=0;
function syncStep(target){
 const panel=$('editor'),steps=[...panel.querySelectorAll('.calcStep')];
 if(!steps.length||solo){bench.focusParts([]);return}
 const guide=panel.getBoundingClientRect().top+Math.min(150,panel.clientHeight*.32);
 const near=items=>items.filter(el=>el.getBoundingClientRect().top<=guide).at(-1);
 const end=panel.scrollHeight-panel.scrollTop-panel.clientHeight<3&&panel.scrollHeight>panel.clientHeight;
 const step=target?.closest('.calcStep')||(end?steps.at(-1):near(steps)||steps[0]);
 lastStep=steps.indexOf(step);
 panel.querySelectorAll('.steps button').forEach((b,i)=>b.classList.toggle('on',i===lastStep));
 const targetPart=target?.closest('[data-focus]')||near([...step.querySelectorAll('[data-focus]')])||step;
 const ids=targetPart.dataset.focus.split(' ');
 if(bench.detailActive===true&&target?.dataset.field&&!bench.matchesDetail(ids)){
   bench.exitDetail();tools();
 }
 bench.focusParts(ids);
}
function jumpStep(i){
 const step=$('calc'+i);if(!step)return;
 step.scrollIntoView({block:'start'});syncStep(step);
}
document.getElementById('editor').addEventListener('scroll',()=>syncStep(),{passive:true});
document.getElementById('editor').addEventListener('focusin',e=>syncStep(e.target));
