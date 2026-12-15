const dualBoundary='按理想无损传动计算。轴按固定轴颈纯扭转，齿根按当量齿数作 Lewis 近似筛查。齿面力为名义值，方向随旋向与转向变化。未校核轴承寿命、键强度、疲劳、公差、任意实体干涉和装拆路径。仅供教学。';
function seatAction(j){
 return btn('seat:'+j,solo==='seat'+j?'返回装配':'查看键槽','axis','on full','隔离轴和键，检查键槽');
}
function dualFields(stage){
 if(stage===1&&c.right)return kv('齿数','26 / 65','齿')+kv('大端模数',3,'mm')+kv('小轮分锥角',f(c.delta*180/Math.PI),'°')+kv('锥距',f(c.R),'mm')+'<div class="hint">保留原装锥齿轮和轴位，传动方向转过 90°。可在低速级选配斜齿轮。</div>';
 if(stage===1)return field('m1','模数')+field('z1','主动轮齿数')+field('z2','从动轮齿数')+kv('高速级中心距',f(c.a1),'mm');
 return field('m2',c.right?'法向模数':'模数')+field('z3','主动轮齿数')+field('z4','从动轮齿数')+
 (c.right?field('beta','螺旋角')+field('hand','小轮旋向')+kv('原座孔轴距','150','mm')+kv('所需中心距',f(c.nominal,3),'mm',Math.abs(c.a-c.nominal)>.01)+
 '<div class="wide">'+btn('solveBeta','反算螺旋角','','line')+btn('original','恢复原齿轮','','line')+'</div>':kv('低速级中心距',f(c.a),'mm'));
}
function dualCard(){
 const state=c.right?(c.original?'原总装齿轮':'教学替换件'):'双级直齿';
 return '<div class="pair"><h2>传动方案</h2>'+badge(state,'note')+'</div>'+
 '<div class="flowSpeed">'+[1,2,3].map(j=>'<div><small>'+parts['s'+j]+'</small><b>'+f(c.axes[j].rpm,1)+'</b></div>').join('<i>→</i>')+'</div>'+
 '<div class="caption"><span>轴转速 / r/min</span>'+btn('diagram','传动简图','diagram','link')+'</div>';
}
function dualParams(){
 const id=active,j=+id[1],kind=id[0];
 const phase1=c.right?'高速级锥齿轮':'高速级直齿轮',phase2=c.right?'低速级斜齿轮':'低速级直齿轮';
 if(!id)return dualCard()+block('设计工况',fields('power','rpm','goal','tol'),btn('mission','任务书','book','link'))+
 block(phase2,dualFields(2),btn('choose','选配','edit','link'))+block(phase1,dualFields(1))+
 block('校核条件',fields('factor','tau','bend'))+btn('removeAll','从空台装配','layers','line full');
 let body='';
 if(kind==='g'){
   const u=c.gears[j];
   body=dualFields(j<=2?1:2)+block('当前齿轮',kv(u.cone?'大端分度圆':'分度圆',f(u.r*2),'mm')+
     kv('圆周力',f(u.ft),'N')+kv('径向力',f(u.fr),'N')+kv('轴向力幅值',f(u.fa),'N')+kv('齿根弯曲估算',f(u.lewis),'MPa',u.lewis>s.bend))+
     btn('choose','选配齿轮副','edit','line full')+seatAction(u.shaft);
 }else if(Number.isFinite(j)){
   const u=c.axes[j];
   body=kv('安装部位',parts['s'+j])+kv('转速',f(u.rpm),'r/min')+kv('转矩',f(u.t),'N·m')+kv('轴颈直径',u.d,'mm')+
    kv('轴承组',u.b.id+' × 2')+kv('平键截面',spec(s,c,'k'+j))+seatAction(j)+
    '<p class="hint">'+(c.right?'轴、平键和圆锥滚子轴承采用总装图原件。':'轴、平键及成对深沟球轴承按工位配套。')+'可拆装整组，安装尺寸固定。</p>';
 }else body=(id==='motor'?fields('power','rpm'):'')+'<div class="hint">'+dualLesson(id)[1]+'</div>';
 return btn('overview','全部参数','edit','link')+'<div class="pair" style="margin-top:14px"><h2>'+parts[id]+'</h2>'+badge(has(id)?'已安装':'待装入',has(id)?'':'note')+'</div>'+
 '<div class="wide">'+btn('solo',solo?'退出局部':'单件观察','box','line')+(has(id)?btn('remove:'+id,'拆下','remove','line danger'):btn('install:'+id,'装入','add','primary'))+'</div>'+body+
 c.issues.map((q,i)=>q.id===id?issue(q,i):'').join('')+block('设计知识','<p class="muted">'+dualLesson(id)[1]+'</p>',btn('tab:learn','展开','book','link'));
}
function dualLesson(id){
 const u=c.gears[+id[1]];
 if(c.right&&['g1','g2'].includes(id))return ['相交轴传动','两节锥共用锥顶。小轮和大轮轴线垂直，啮合点越靠近锥顶，齿越小。','高速级改变了哪两个量？','输入经 26 / 65 齿轮副，轴线转过 90°，中间轴转速为输入的 40%。','直齿圆锥齿轮传动'];
 if(c.right&&['g3','g4'].includes(id))return ['旋向与轴向力','平行轴外啮合斜齿轮旋向相反。保持法向模数与齿数不变，增大螺旋角会增加分度圆直径与所需中心距。','改变旋向后轴向力如何变化？','转向不变时轴向力反向，幅值为 '+f(u.fa)+' N。两轮传动比不变。','斜齿圆柱齿轮传动'];
 if(id==='s2')return ['一根轴连接两级','高速级大轮和低速级小轮装在同一根轴上，角速度相同。','两轮的圆周力相等吗？','忽略损耗时传递的转矩相同，力臂不同，圆周力大小也不同。','轴系与传动比分配'];
 if(/^b\d/.test(id)&&c.right)return ['圆锥滚子轴承','滚子与滚道的几何形状使支承能够传递径向与轴向载荷。轴承应结合轴向力方向和定位要求成对配置。','能否直接套用一级案例的球轴承寿命？','不能。这里需要考虑轴向载荷、配对方式、内部派生力和滚子轴承的寿命指数。','滚动轴承支承配置'];
 if(id==='b3'&&!c.right)return Lessons.bearing;
 if(id==='k3'||id==='k1'||id==='k2')return ['平键的配合','轴上有封闭圆头键槽，轮毂孔内有贯通键槽。平键两侧传递转矩。','先拆下平键，再看轴面，槽是否仍在？','两处键槽属于轴和轮毂。平键拆下以后，键槽依旧存在。','键连接'];
 if(id==='aux')return ['油位与润滑','油标用于检查油位，放油螺塞便于换油。','油面越高越好吗？','过高会增大搅油损失，过低则可能润滑不足。','减速器润滑'];
 if(id==='base'&&c.right)return ['固定轴距选配','原总装中间轴与输出轴间距为 150 mm。轴距不合时保留座孔，系统提示重新选配。','为什么不能自动移动轴？','移动轴会导致原箱体座孔和端盖错位。','箱体结构'];
 if(id==='s1'||id==='s3')return ['支承与轴向定位','轴肩、套筒和轴承决定轴上零件相对位置。平键主要用于周向固定。','为什么轴肩处需要圆角？','圆角有助于减小应力集中，还需与相邻件的倒角协调。','轴的结构设计'];
 return lessonOf(({g3:'g1',g4:'g2',k3:'k2',b3:'b2'})[id]||id);
}
function dualLearn(){
 const id=active||'g1',d=dualLesson(id);
 return '<div class="knowledge"><div class="pair"><h2>'+parts[id]+'</h2>'+btn('part:'+id,'回到参数','edit','link')+'</div><h3>'+d[0]+'</h3><p>'+d[1]+'</p>'+
 btn('study:'+id,solo?'返回装配':'单件观察','box','line full')+block('课堂思考','<p>'+d[2]+'</p><details><summary>查看解析</summary><p>'+d[3]+'</p></details>')+
 block('教材索引',d[4])+block('继续学习',ids.map(k=>btn('learn:'+k,parts[k])).join(''))+'</div>';
}
function dualCheck(){
 return '<div class="pair"><h2>方案检查</h2>'+btn('formula','计算过程','doc','link')+'</div>'+
 (c.complete?'<div class="good">装配齐全，当前教学检查项通过。</div>':c.issues.map(issue).join(''))+
 block('传动比与工况',kv('高速级',f(c.i1,3))+kv('低速级',f(c.i2,3))+kv('输出转速',f(c.n),'r/min')+kv('目标偏差',f(c.err),'%',Math.abs(c.err)>s.tol)+btn('choose','重新选配','edit','line full'))+
 block('轴颈扭转应力',[1,2,3].map(j=>kv(parts['s'+j],f(c.axes[j].tau)+' / '+s.tau,'MPa',c.axes[j].tau>s.tau)).join(''))+
 block('齿根弯曲估算',c.gears.slice(1).map(g=>kv(parts['g'+g.j],f(g.lewis)+' / '+s.bend,'MPa',g.lewis>s.bend)).join(''))+
 '<p class="hint">'+dualBoundary+'</p>';
}
function dualDiagram(){
 const a=c.right;
 const shaft=(x1,y1,x2,y2)=>'<path stroke="#647d9b" stroke-width="7" d="M'+x1+' '+y1+'L'+x2+' '+y2+'"/>';
 const wheel=(x,y,r,col)=>'<rect x="'+(x-r)+'" y="'+(y-12)+'" width="'+r*2+'" height="24" rx="2" fill="'+col+'" stroke="#355574"/>';
 const label=(x,y,t)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" font-size="15" fill="#25405f">'+t+'</text>';
 const x=a?236:285;
 const r=175*s.z1/(s.z1+s.z2),u=195*s.z3/(s.z3+s.z4);
 return '<svg class="diagram" viewBox="0 0 600 275" role="img" aria-label="二级传动俯视简图，示意轴线与啮合关系">'+
 (a?shaft(28,64,178,64)+'<path d="M140 30L173 42V86L140 98Z" fill="#91afcb" stroke="#355574"/><path d="M143 104L173 90H299L329 104V120H143Z" fill="#e6b367" stroke="#966b39"/>'+label(72,47,'输入轴')+label(232,77,'90°'):
 shaft(110,36,110,171)+wheel(110,99,r,'#afc6db')+wheel(x,99,175-r,'#ebbc7b')+label(110,24,'输入轴'))+
 shaft(x,a?104:36,x,229)+shaft(x+195,132,x+195,244)+wheel(x,182,u,'#abc6df')+wheel(x+195,182,195-u,'#e8b263')+
 label(x,24,'中间轴')+label(x+195,265,'输出轴')+label(440,68,'高速级 '+s.z1+' / '+s.z2+' 齿')+
 label(x+138,158,'低速级 '+s.z3+' / '+s.z4+' 齿')+label(74,250,'俯视示意')+'</svg>';
}
function dualFormula(){
 return dualDiagram()+'<h3>传动分配</h3><div class="eq">i₁ = '+s.z2+' / '+s.z1+' = '+f(c.i1,4)+'　i₂ = '+s.z4+' / '+s.z3+' = '+f(c.i2,4)+'<br>i = i₁ × i₂ = '+f(c.ratio,4)+'　n₃ = n₁ / i = '+f(c.n)+' r/min<br>T = 9550 P / n　　τ = 16000 K T / (π d³)</div>'+
 table(['位置','转速 r/min','转矩 N·m','轴颈 mm','切应力 MPa'],[1,2,3].map(j=>{const a=c.axes[j];return [parts['s'+j],f(a.rpm),f(a.t),a.d,f(a.tau)]}))+
 '<h3>啮合力与弯曲试算</h3><p>'+(c.right?'大端模数按 3 mm，锥齿宽按 30 mm。小轮分锥角 δ = arctan(z₁/z₂)。圆周力取齿宽中点，Fr = Ft tan α cos δ，Fa = Ft tan α sin δ。低速级 a = mₙ(z₃ + z₄) / (2 cos β)，Fr = Ft tan αₙ / cos β，Fa = Ft tan β。':'两级均为直齿。a = m(z小 + z大) / 2，Fr = Ft tan α，Fa = 0。')+'</p>'+
 '<p>压力角 20°。Ft = 2000 T / d，d 为对应级主动轮工作位置的参考直径。σF ≈ K Ft / [π b m (0.154 − 0.912 / zᵥ)]。锥齿取中点模数与 z / cos δ，斜齿取法向模数与 z / cos³ β。K = '+s.factor+'，许用弯曲应力 '+s.bend+' MPa，许用切应力 '+s.tau+' MPa。</p>'+
 table(['齿轮','齿数','Ft / N','Fr / N','|Fa| / N','齿根 MPa'],c.gears.slice(1).map(g=>[parts['g'+g.j],g.z,f(g.ft),f(g.fr),f(g.fa),f(g.lewis)]))+
 '<p class="micro">'+dualBoundary+'</p>';
}
function dualChoose(){
 proposals=Dual.candidates(s);
 dialog('choose','两级齿轮选配','<p>目标 '+s.goal+' r/min，允许误差 ±'+s.tol+'%。'+(c.right?'高速级采用原装锥齿轮，自动匹配 150 mm 末级轴距。':'保留高速级模数，比较当前及常用齿数组合。')+'</p>'+
 (proposals.length?table(['高速齿数','低速齿数','低速模数',c.right?'螺旋角':'轴距 mm','转速 r/min',''],proposals.map(({patch:p,n,a},i)=>[p.z1+' / '+p.z2,p.z3+' / '+p.z4,p.m2,c.right?p.beta+'°':f(a),f(n),btn('pair:'+i,'采用','','on')])):'<p class="hint">没有可用组合，请调整工况或允许误差。</p>')+
 '<p class="micro">列出最多 10 组候选，按接近目标程度、尺寸和校核警告排序。采用后装入四个齿轮。</p>',btn('overview','调整工况','','line'));
}
function dualReport(){
 return '<h2>'+Dual.names[s.mode]+'减速器设计报告</h2><p>'+new Date().toLocaleDateString('zh-CN')+'　已装 '+s.installed.length+' / '+ids.length+' 组　'+(c.right?c.original?'总装图原装齿轮':'总装图配教学替换齿轮':'展开式教学模型')+'</p>'+
 '<img class="reportpic" alt="当前视角" src="'+bench.picture()+'">'+
 '<p>输入 '+s.power+' kW，'+s.rpm+' r/min。目标 '+s.goal+' r/min，容差 ±'+s.tol+'%，实际试算偏差 '+f(c.err)+'%。末级安装轴距 '+f(c.a)+' mm，需要 '+f(c.nominal)+' mm。</p>'+
 '<h3>检查记录</h3>'+(c.complete?'课堂检查项通过。':c.issues.map(q=>'<p>'+q.title+'。'+q.msg+'</p>').join(''))+
 '<h3>选型理由与实验结论</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(note||'尚未填写')+'</p><h3>已装零件</h3>'+table(bomHead,bomRows())+dualFormula();
}
function dualCompare(){
 const ref=baseline?.mode===s.mode?baseline:Dual.initial(s.mode),a=Dual.compute(ref);
 const row=(name,u,v)=>[name,f(u),f(v),f(v-u)];
 dialog('compare','方案对比','<p>'+(ref===baseline?'以当前标记为基准。':'以同机型初始方案为基准。')+'</p>'+table(['设计量','基准','当前','差值'],[
  row('高速级传动比',a.i1,c.i1),row('低速级传动比',a.i2,c.i2),row('中间转速 r/min',a.axes[2].rpm,c.axes[2].rpm),row('输出转速 r/min',a.n,c.n),row('输出转矩 N·m',a.axes[3].t,c.axes[3].t),row('末级所需轴距 mm',a.nominal,c.nominal),row('末级轴向力 N',a.gears[3].fa,c.gears[3].fa),row('输出轴切应力 MPa',a.axes[3].tau,c.axes[3].tau),row('警告项',a.warn,c.warn)
 ]),btn('clearRef','恢复示例基准','','line')+btn('markRef','标记当前方案','record','primary'));
}
