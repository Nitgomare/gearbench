// 教材知识页。书页指向本地合并 PDF 序号，离线交付不包含书籍全文。
const modelNote='结构示意保留典型轴位和装配尺寸。尺寸试选、受力与寿命以右侧计算为准。';
const wormBoundary='普通圆柱蜗杆，右旋，零变位。按当量摩擦系数估算效率，按稳态自然散热估算温度。图中螺纹与轴一体加工。';
function shaftIndex(id){
 if(id.startsWith('sp'))return +id[2];
 if(/^g\d/.test(id)&&c.dual)return c.gears[+id[1]].shaft;
 return +id[1];
}
function locationText(j){
 if(c.worm)return j===1?'螺旋段与轴制成一体。两侧台阶经隔套抵住内圈，外圈由两端盖止口限位。轴伸键连接输入件。':'蜗轮毂一面靠轴肩，另一面经套筒抵住轴承内圈。调整两侧垫片时，同时核对蜗轮中间平面与蜗杆轴线。';
 if(c.right&&c.dual)return [
 '小锥齿轮悬臂布置。轮毂靠轴肩和轴端挡板双向限位，挡板螺钉拧入轴端盲孔。沿输入方向找轴伸键、两只轴承、挡油套和小锥齿轮。调整套杯位置改变安装距，端盖垫片调整轴承游隙。',
 '两轮的内侧端面分别靠住中部轴环。小斜齿轮外侧由套筒压住轮毂端面，经挡油件接到轴承内圈。大锥齿轮外侧由挡油套直接压住轮毂端面。两把键各自传扭。',
 '大斜齿轮一侧贴轴肩，另一侧靠套筒与轴承内圈。检查输出轴伸的连接位置及透盖密封。'][j-1];
 if(c.dual)return ['高速小轮靠右侧轴肩，左侧由套筒压向轴肩。轴伸端的键将动力引入。','高速大轮和低速小轮从两端分别装入，靠中部轴环相向定位。两端套筒各自抵住相邻内圈。','大轮靠左侧轴肩，右侧套筒接至内圈。右端轴伸传出转矩。'][j-1];
 return '轮毂一端靠轴肩，另一端用套筒抵住内圈。平键两侧传扭，检查轴肩过渡圆角与轮毂倒角。';
}
function topic(id){
 const j=shaftIndex(id),a=c.axes[j];
 if(c.worm&&id==='sp1')return ['蜗杆两侧的隔套','蜗杆与轴制成一体。隔套从螺旋段两侧的台阶接到轴承内圈。','核对台阶、隔套和内圈端面是否依次贴合，避开保持架。','隔套能压在滚子上吗？','不能。隔套应抵住随轴转动的内圈端面。','11、13.6、15.2'];
 if(id.startsWith('sp'))return ['套筒压在哪里','剖面中青绿色为套筒，黄色为齿轮。沿轴向看两者的接触面。套筒靠齿轮一端的外径要大于轮孔直径，越过孔口倒角，压在轮毂端面上。','轮座略短于轮毂，避免套筒先顶住轴肩。轴承一端只抵住内圈，留出保持架和外圈的间隙。','套筒外径等于轮孔直径能定位吗？','两者没有可传递轴向力的环形接触面。剖切后检查套筒端面与轮毂端面是否贴合，套筒不能伸进轮孔。','15.2、13.6'];
 if(/^s\d/.test(id))return ['先定最小直径，再画阶梯轴','取材料和许用切应力，按转矩初估。由轴端向内安排密封、轴承、套筒和轮毂，确定装入方向。','当前纯扭转初估 '+f(a.pre)+' mm。跨距和力点确定后按弯扭合成复核。检查键槽削弱、圆角应力集中和挠度。','为什么不能全轴都取初估直径？','轴承孔径、装拆次序和轴肩高度限制各段直径。弯矩大的危险截面还要验算疲劳。','15.2–15.3，王军 PDF 49–55'];
 if(/^b\d/.test(id))return [a.b.roller?'成对圆锥滚子轴承':'深沟球轴承','按径向载荷、轴向载荷、转速及刚度初选类型。按轴颈选内径，查宽度、外径、安装尺寸及额定动载荷。',a.b.roller?'单列只能承受一个方向的轴向力。检查两只轴承的方向与派生力。用端盖垫片调整游隙，避免受热后卡紧。':'短轴可用两端分别限制一个方向的布置，预留热伸长余量。长轴宜比较一端固定、一端游动方案。','寿命不足先换更大内径吗？','先查两端载荷、跨距和转速。可以比较同孔径的不同系列，换型后复查轴肩、座孔、端盖和装拆空间。','13.3–13.6，徐起贺 PDF 63–67'];
 if(/^k\d/.test(id))return ['键和键槽','按安装段直径查 b、h 和槽深，按轮毂长度选标准键长。普通平键两侧为工作面，顶部有间隙。','A 型键有效长度为 L − b。按挤压和剪切两项检查，短键不足时先检查是否有延长空间。','拆去键，轮毂为何仍可能不能轴向移动？','轴肩和套筒仍在。平键负责周向固定，轴向定位要看轮毂两个端面。','6.1、15.2，王军 PDF 179–180'];
 if(c.worm&&/^g/.test(id))return [j===1?'蜗杆头数与导程':'蜗轮材料与齿面','普通圆柱蜗杆轴向模数与蜗轮端面模数相等。导程为 πmz₁，传动比为 z₂/z₁。','钢蜗杆与青铜蜗轮配对，按滑动速度选润滑和当量摩擦系数。复核接触、弯曲、温升和蜗杆刚度。','蜗杆为什么承受较大的轴向力？','蜗轮圆周力对应蜗杆轴向力。本例约 '+f(c.gears[1].fa)+' N，应沿轴承和端盖追踪到箱体。','11.2、11.3、11.5–11.6，图 10-4'];
 if(/^g/.test(id)){
   const g=c.dual?c.gears[+id[1]]:a;
   return [g.cone?'分锥和安装距':g.helix?'法向模数与轴向力':'圆柱齿轮设计',
   g.cone?'两节锥共用锥顶。先定齿数比和分锥角，再由大端模数求锥距。用齿宽中点计算受力。':'按材料、热处理和载荷选模数。齿面接触与齿根弯曲都要检查，再验算轮缘、轮毂和键槽。',
   g.cone?'检查齿侧间隙和接触斑点。调整锥齿轮位置时要区分套杯垫片和轴承端盖垫片。':g.helix?'外啮合两轮旋向相反。中间轴上的两斜齿轮取同旋向，输入与输出转矩相反，轴向力可部分抵消。':'小轮齿根与键槽间材料不足时考虑齿轮轴。大轮可用腹板减重。',
   '齿宽能一直增加吗？','还要控制偏载、支承变形和轴向空间。接触与弯曲的载荷分配系数可能不同。',g.cone?'10.8、10.10，徐起贺 PDF 85–90':'10.2–10.7、10.10–10.11'];
 }
 if(id==='aux')return ['润滑与密封','油标指示油面，最低处设放油口，通气器减小温升引起的压差。','按速度、温度和载荷查黏度，确认轴承供油或隔油方案。','加油越多越好吗？','浸得过深会增大搅油损失，过浅可能供油不足。','4、18.1'];
 const v=lessonOf(id);
 return [v[0],v[1],({motor:'按工作功率除以总效率初选额定功率，再用满载转速分配传动比。频繁起动还要查过载能力。',coupling:'带、链均在输入端。带轮或链轮的悬臂载荷会改变轴承寿命。直联应复核两侧孔径、额定转矩和转速。',lid:'标出窥视孔、通气器、吊装点和定位销。装配前检查分箱面清洁和密封。',base:'先画轴承座和轮缘包络，再定内壁、油池、肋板与地脚位置。检查箱体刚度和扳手空间。',cap:'盖的止口只压外圈。透盖处检查密封工作面，闷盖处预留轴端间隙。',bolts:'按预紧、载荷、材料和防松要求选规格。装拆路径应给扳手留出空间。'})[id],v[2],v[3],({motor:'徐起贺 PDF 18–23',coupling:'8、9、14',lid:'17、18',base:'17、18',cap:'13.6、18',bolts:'5'})[id]];
}
function handbook(){
 const id=active||'g1',j=shaftIndex(id),v=topic(id);
 return '<article class="knowledge"><div class="pair"><h2>'+parts[id]+'</h2>'+btn('part:'+id,'尺寸与选型','edit','link')+'</div><h3>'+v[0]+'</h3><p>'+v[1]+'</p>'+
 block('设计经验','<p>'+v[2]+'</p>')+(j?block('沿轴看定位','<p>'+locationText(j)+'</p>'+btn('locate:'+j,'剖开这根轴','axis','on full')+btn('keyCut:'+j,'沿键槽剖切','','line full')):'')+
 block('容易出错的地方','<p>'+v[3]+'</p><details><summary>查看解析</summary><p>'+v[4]+'</p></details>')+
 block('查阅依据','<p>《机械设计》第十版及课程设计指导书</p>'+tip(v[5]))+
 block('其他零件',ids.map(k=>btn('learn:'+k,parts[k],'',k===id?'on':'')).join(''))+'</article>';
}
function sectionBar(){
 return '<div id="planeBox" hidden><div class="row">'+['x','y','z'].map(x=>btn('slice:'+x,x.toUpperCase())).join('')+btn('slice:flip','反向')+btn('slice:zero','过轴')+btn('slice:off','','close','','关闭剖切')+'</div><label>剖面位置<input id="planeSlider" type="range" min="0" max="100" step=".1" value="50"></label></div>';
}
let planeAxis='',planeFlip=false,planeZero=false;
function updateSlice(){
 const box=$('planeBox');if(!box)return;
 box.hidden=!planeAxis;
 const slider=$('planeSlider');
 const at=bench.clip(planeAxis,+slider.value,planeFlip,planeZero);
 if(Number.isFinite(at))slider.value=at;
 for(const b of box.querySelectorAll('button'))b.classList.toggle('on',b.dataset.do==='slice:'+planeAxis||planeFlip&&b.dataset.do==='slice:flip');
}
function slice(a){
 if(a==='off')planeAxis='';
 else if(a==='flip')planeFlip=!planeFlip;
 else if(a==='zero')planeZero=true;
 else{planeAxis=a;planeZero=false;planeFlip=false;$('planeSlider').value=50}
 updateSlice();tools();
}
function locate(j,key=false){
 const items=['s'+j,'sp'+j,'k'+j,'b'+j,'cap',...(c.dual?c.gears.slice(1).filter(g=>g.shaft===j).map(g=>'g'+g.j):['g'+j])].filter(has);
 if(!items.length)return toast('请先装入轴系');
 solo='';cut='train';explode=0;dim=run=false;bench.play(false,rate);bench.reset();display();bench.detail(items,j);bench.focusParts([]);
 const across=c.worm&&j===2||c.dual&&c.right&&j===1;
 const axis=key||c.worm&&j===2?(across?'z':'x'):'y';
 bench.view(axis==='x'?'side':axis==='z'?'front':'top');bench.scale(.9);transport();slice(axis);planeZero=true;updateSlice();
}
function taskSummary(){
 return '<h3>任务书与选型依据</h3><p>'+motorName()+'，'+s.taskType+(s.taskType==='带式输送机'?'，拉力 '+s.pull+' N，带速 '+s.velocity+' m/s，滚筒 Ø'+s.drum+' mm':'')+'。工作功率 '+f(s.demand,3)+' kW，目标转速 '+f(s.goal,3)+' r/min。'+s.loadKind+'，'+s.starts+'，'+s.direction+'，'+s.service+'，环境 '+s.ambient+' °C，K = '+s.factor+'。'+(s.dutyMode==='按班制折算'?s.years+' 年 × '+s.days+' 天 × '+s.daily+' h × '+s.duty+'%。':'')+'要求寿命 '+f(s.hours)+' h。</p>'+
 '<p>轴材料 '+s.shaftMat+'，'+(c.worm?s.wormMat+' / '+s.wheelMat:s.gearMat)+'，精度 '+s.grade+'。箱壁 '+s.wall+' mm，凸缘 '+s.flange+' mm，连接螺栓 '+s.fastener+'，'+s.oil+'，'+s.viscosity+'，'+s.seal+'。</p>'+
 table(['轴系','初估 mm','轴颈 / 轮座','跨距 mm','轴承','A / B 寿命 h'],c.axes.slice(1).map((a,i)=>[parts['s'+(i+1)],f(a.pre),a.d+' / '+a.seat,a.span||s.span,a.b.id,a.ends.map(t=>f(t.h,0)).join(' / ')]))+
 (c.dual||c.worm?c.axes.slice(1).map((a,i)=>'<h3>'+parts['s'+(i+1)]+'分段草图</h3>'+segments(i+1)+beamStudy(i+1)+tip(locationText(i+1))).join(''):'')+tip(modelNote+'《机械设计》第十版第 6、8–11、13–15、17–18 章。王军等《机械设计课程设计》第三至七章。徐起贺等第 2 版图 10-4 至 10-6。');
}
function taskFields(){
 const calc=s.taskType==='带式输送机',hours=s.dutyMode==='按班制折算',K=+(({均匀:1,一般波动:1.3,较大冲击:1.65})[s.loadKind]+(s.starts==='频繁起动'?.15:0)+(s.direction==='正反转'?.1:0)).toFixed(2);
 return field('taskType')+(calc?fields('pull','velocity','drum')+tip('P = Fv / 1000 = '+f(s.demand,3)+' kW。n = 60000v / (πD) = '+f(s.goal,3)+' r/min。拉力按滚筒有效圆周力计。'):fields('demand','goal'))+
 fields('tol','dutyMode')+(hours?fields('years','days','daily','duty')+kv('折算工作寿命',f(s.hours),'h'):field('hours'))+
 fields('loadKind','starts','direction','factor')+btn('factor:'+K,'试用工况系数 '+K,'','line full')+
 tip('课堂起点取 1、1.3 或 1.65。频繁起动加 0.15，正反转加 0.1。仅供敏感性试算，实际各传动件应分别查表。')+fields('service','ambient');
}
function housingFields(){
 return fields('wall','flange','fastener','oil','viscosity','seal')+tip('由轴承座和轮缘确定箱体内壁。结合刚度、铸造和扳手空间确定壁厚、凸缘与连接件。核对窥视孔、通气、油位、排油、吊装和定位销。尺寸记入报告。')+
 (s.flange<s.wall*1.3?tip('凸缘较薄，复核连接刚度。'):'')+(s.service!=='室内清洁'?tip('检查轴伸处的防尘、防水及通气措施。'):'');
}
function ratioFields(){
 const target=c.input.rpm/s.goal,t=s.splitRatio;
 return kv('目标总传动比',f(s.rpm/s.goal,4))+kv('扣除输入级后',f(target,4))+
 (c.dual?field('splitRatio')+kv('拟分配 i₁ / i₂',f(t,3)+' / '+f(target/t,3))+
 tip(c.right?'锥齿级放在高速侧。先控制大锥齿轮尺寸，再用斜齿级补足传动比。':'先比较两只大轮的浸油深度，再检查高速大轮与输出轴间隙。改变分配后复查中间轴转矩。')+
 kv('大轮分度圆 Ø',f(c.gears[2].r*2)+' / '+f(c.gears[4].r*2),'mm')+
 btn('splitFit','按分配值试取整数齿数','','line full')+reveal('为什么这样分配',splitStudy(target),'splitStudy'):'')+
 tip('实际 i = '+[c.input.ratio,...c.stages.map(a=>a.ratio)].map(x=>f(x,3)).join(' × ')+' = '+f(c.total,4))+
 kv('输出转速',f(c.n),'r/min')+kv('转速偏差',f(c.err)+' / ±'+s.tol,'%',Math.abs(c.err)>s.tol)+
 btn('choose',c.worm?'按转速选头数与齿数':'按目标转速选配齿轮','list','on full')+'<div id="inlinePicks"></div>';
}
function trialSplit(){
 const z2=Math.round(s.z1*s.splitRatio),z4=Math.round(s.z3*c.input.rpm*s.z1/(s.goal*z2));
 if(z2<40||z2>84||z4<45||z4>100)return toast('超出齿数表，请调整主动轮齿数或输入级');
 change({z2,z4});
}
function bearingFields(j){
 const a=c.axes[j],b=a.b;
 return field('journal'+j,'轴承段直径')+field('bearing'+j,'轴承型号')+
 (b.d!==a.d?btn('match:'+j,'改用同孔径 '+Plan.match(s,j),'','on full'):'')+
 kv(b.roller?'圆锥滚子':'深沟球',[b.d,b.D,b.B].join(' × '),'mm')+
 kv('额定动载荷 C',b.C,'kN')+
 (b.approx?tip('302/32 为原总装示意，C、e、Y 用课堂假设值。换型前请查制造商样本。'):'')+
 (a.referenceOnly&&!b.approx?tip('新版试选与图示轴承类型不同。需另画支承方案并复查轴肩和游隙。'):'')+
 reveal('同内径规格与承载能力',table(['代号','外径 × 宽','C / kN',''],Plan.bearings.filter(t=>t.d===a.d).map(t=>[t.id,t.D+' × '+t.B,t.C,btn('stockFit:'+j+','+t.id,'选用','','link')])),'bopts'+j);
}
function axisControls(j){
 const a=c.axes[j],end=j===1&&(c.worm||c.right),rec=Plan.diam.find(d=>d>=Math.max(a.pre,a.minDia)&&d!==32);
 return kv('纯扭转初估',f(a.pre),'mm')+
 tip('d₀ = ∛[16000 K T / (π [τ])]。先取标准直径，轮座开键槽后另计削弱。')+
 bearingFields(j)+field('seat'+j,end?'输入轴伸直径':'轮座直径')+
 (c.worm&&j===1?'':field('shoulder'+j,c.right&&j===1?'轴承挡肩高度':'定位肩高度')+field('relief'+j,'轮座缩短量'))+
 field('span'+j,'支点跨距')+field('where'+j,c.right&&j===1?'锥齿轮力点':'轮心距跨中')+
 (c.dual&&j===2?field('second','低速小轮距跨中'):'')+
 kv('按直径选键截面',a.kw+' × '+a.kh,'mm')+
 kv('轴槽深 / 毂槽深',KeySeats.dimensions(a.seat).t1+' / '+KeySeats.dimensions(a.seat).t2,'mm')+
 (c.right&&j===2?midKeyControl():'')+field('keyLen'+j,c.dual&&j===2?(c.right?'斜齿侧键长':'高速侧键长'):'键长')+(c.dual&&!c.right&&j===2?field('secondKey','低速侧键长'):'')+
 (rec&&rec>a.d?btn('resize:'+j+','+rec,'试用 Ø'+rec+' 轴颈并配轴承','','on full'):'')+
 reveal('分段尺寸草图表',segments(j),'seg'+j)+reveal('力点与弯矩图',beamStudy(j),'beam'+j)+btn('locate:'+j,'查看轴向定位','axis','line full')+btn('keyCut:'+j,'沿键槽剖切','','line full')+tip(locationText(j));
}
function lifeTable(a){
 return table(['支点','径向 N','轴向 N','P / N','寿命 h'],a.ends.map((t,i)=>[i?'B':'A',f(t.R,0),f(t.F,0),f(t.load,0),f(t.h,0)]))+
 tip((a.b.roller?'正装圆锥滚子，派生力 S = Fr/(2Y)。e = '+a.b.e+'，Y = '+a.b.Y+'。Fa/Fr ≤ e 时 P = Fr，否则 P = 0.4Fr + YFa。':'球轴承用 Fr + 1.5Fa 作初筛，正式计算应查 X、Y。')+'各端分别取两种轴向载荷方向中的较短寿命。');
}
function wormFields(){
 return fields('z1','z2','m1','q','wormLength','width2','hubWidth','wormMat','wheelMat')+
 kv('分度圆 Ø₁ / Ø₂',f(c.d1)+' / '+f(c.d2),'mm')+kv('中心距',f(c.a),'mm')+kv('导程角 γ',f(c.gamma*180/Math.PI),'°')+kv('导程',f(Math.PI*s.m1*s.z1),'mm')+
 kv('滑动速度',f(c.vs),'m/s')+fields('friction','etaOil')+kv('啮合效率',pct(c.eta))+tip('η啮 = tanγ / tan(γ + arctan fᵥ)。先估摩擦系数，再按滑动速度与材料查表 11-18。油损与两对支承另计。')+
 fields('bend','contact','heatArea','heatK','oilLimit')+wormResults();
}
function wormResults(){
 const st=c.stages[0];
 return '<h3>蜗杆副受力与热平衡</h3>'+table(['位置','Ft / N','Fr / N','Fa / N'],c.gears.slice(1).map((g,i)=>[i?'蜗轮':'蜗杆',f(g.ft),f(g.fr),f(g.fa)]))+
 tip('d₁ = mq，d₂ = mz₂，a = (d₁ + d₂)/2。蜗轮转矩取输出轴承损失前的 '+f(c.T2,0)+' N·mm。')+
 compareLimit('蜗轮齿面接触',st.contact,s.contact,'MPa')+compareLimit('蜗轮齿根弯曲',st.sigma,s.bend,'MPa')+
 tip('式 11-9，σH = 480√[KT₂/(d₁m²z₂²)]。式 11-11，σF = 1.53KT₂YFa(1 − γ/140°)/(d₁d₂m)。表 11-8 插值 YFa = '+f(c.Y,3)+'。')+
 kv('箱内损失',f(c.loss),'W')+compareLimit('稳态估算油温',c.temp,s.oilLimit,'°C')+
 tip('油温 ≈ 环境温度 + 箱内损失 / (散热系数 × 有效面积)。按连续运转，间歇工况需另核升温过程。');
}
function wormPick(){
 proposals=Worm.candidates(s);
 const rows=proposals.length?proposals.map((p,i)=>'<div class="pickRow">'+p.patch.z1+' 头 / '+p.patch.z2+' 齿　'+f(p.n)+' r/min'+btn('wormFit:'+i,'采用','','on')+'</div>').join(''):tip('没有合适组合，请调整输入传动比或目标转速。');
 if($('inlinePicks'))$('inlinePicks').innerHTML=rows;else dialog('choose','蜗杆副选配',rows);
}
function wormDiagram(){
 return '<svg class="diagram" viewBox="0 0 480 224" role="img" aria-label="蜗杆下置，蜗轮轴垂直于图面"><circle cx="240" cy="92" r="78" fill="#f8dbab" stroke="#a06720" stroke-width="4"/><circle cx="240" cy="92" r="18" fill="white" stroke="#475569" stroke-width="6"/><path d="M40 188H440" stroke="#506883" stroke-width="14"/><path d="M160 188H320" stroke="#9caec0" stroke-width="34"/>'+Array.from({length:10},(_,i)=>'<path stroke="#445870" stroke-width="6" d="M'+(164+16*i)+' 206l8 -36"/>').join('')+'<g font-size="16" fill="#25405f"><text x="326" y="96">蜗轮 '+s.z2+' 齿</text><text x="40" y="158">蜗杆 '+s.z1+' 头</text></g></svg>';
}
function wormCheck(){
 return '<h2>方案检查</h2>'+(c.complete?'<div class="good">当前课堂检查项通过</div>':c.issues.map(issue).join(''))+wormResults()+c.axes.slice(1).map((a,i)=>block(parts['s'+(i+1)],lifeTable(a))).join('')+tip(wormBoundary);
}
function wormReport(){
 return '<h2>下置蜗杆减速器设计报告</h2><img class="reportpic" alt="当前视角" src="'+bench.picture()+'"><p>齿数 '+s.z2+'，头数 '+s.z1+'，m = '+s.m1+' mm，q = '+s.q+'，齿宽 '+s.width2+' mm，导程角 '+f(c.gamma*180/Math.PI)+'°，滑动速度 '+f(c.vs)+' m/s，fᵥ = '+s.friction+'，搅油效率 '+s.etaOil+'%，散热面积 '+s.heatArea+' m²，散热系数 '+s.heatK+' W/(m²·K)。</p>'+
 '<h3>选型理由与实验结论</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(note||'尚未填写')+'</p>'+table(bomHead,bomRows())+designReport()+wormCheck();
}
function wormCompare(){
 const ref=baseline?.mode==='worm'?baseline:Worm.initial(),v=Worm.compute(ref);
 dialog('compare','蜗杆方案对比',table(['项目','基准','当前'],[['总传动比','total'],['输出转速','n'],['中心距 mm','a'],['滑动速度 m/s','vs'],['油温 °C','temp'],['输出转矩 N·m','outputT']].map(([label,key])=>[label,f(v[key]),f(c[key])])),btn('clearRef','恢复示例基准','','line')+btn('markRef','标记当前方案','record','primary'));
}

// 王军等 PDF 223–224。型号仅用于教学选配。
const motorTable=[
 ['Y80M1-4',.55,1390],['Y80M2-4',.75,1390],['Y90S-4',1.1,1400],['Y90L-4',1.5,1400],
 ['Y100L1-4',2.2,1430],['Y100L2-4',3,1430],['Y112M-4',4,1440],['Y132S-4',5.5,1440],['Y132M-4',7.5,1440],['Y160M-4',11,1460],['Y160L-4',15,1460],
 ['Y90S-6',.75,910],['Y90L-6',1.1,910],['Y100L-6',1.5,940],['Y112M-6',2.2,940],['Y132S-6',3,960],['Y132M1-6',4,960],['Y132M2-6',5.5,960],['Y160M-6',7.5,970],['Y160L-6',11,970],['Y180L-6',15,970]
];
const motorName=()=>motorTable.find(t=>s.power===t[1]&&s.rpm===t[2])?.[0]||'自定工况';
function motorList(){
 return kv('电机型号',motorName())+reveal('按型号选满载转速',tip('王军版第十七章 Y 系列节选。按任务功率筛选，采用后重算传动比。')+table(['型号','kW','r/min',''],motorTable.flatMap(([id,p,n],i)=>p>=c.required?[[id,p,n,btn('motorType:'+i,'采用','','link')]]:[])),'motorList');
}
function segments(j){
 const a=c.axes[j],x=a.where,L=a.span,B=a.b.B,half=(L-B)/2,h=s['shoulder'+j],gap=s['relief'+j];
 const row=(k,d,l)=>[k,'Ø'+f(d,1),f(l,1)];
 const data=[row('A 端轴承段',a.d,B)];
 if(c.worm&&j===1){
   data.push(row('A 侧隔套内孔',a.d,half+x-s.wormLength/2),row('螺纹段齿根',c.d1-2.4*s.m1,s.wormLength),row('B 侧隔套内孔',a.d,half-x-s.wormLength/2));
 }else if(c.dual&&c.right&&j===1){
   data.push(row('两支承间轴身',a.d+2*h,L-B));
 }else{
   const first=c.worm?s.hubWidth:j===3?s.width2:s.width1;
   const left=x-first/2,right=x+first/2;
   data.push(row(j===3||c.worm?'轴身及轴肩':'A 侧隔套内孔',j===3||c.worm?a.seat+2*h:a.d,half+left));
   data.push(row('轮座',a.seat,first-gap));
   if(c.dual&&j===2){
     data.push(row('中部轴环',a.seat+2*h,Math.abs(s.second-x)-(first+s.width2)/2),row('低速轮座',a.seat,s.width2-gap));
     data.push(row('B 侧隔套内孔',a.d,half-Math.max(right,s.second+s.width2/2)));
     if(s.second<x){
       data[1]=row('A 侧隔套内孔',a.d,half+s.second-s.width2/2);
       [data[2],data[4]]=[data[4],data[2]];
     }
   }else data.push(row(j===1?'轴身及轴肩':'B 侧隔套内孔',j===1?a.seat+2*h:a.d,half-right));
 }
 data.push(row('B 端轴承段',a.d,B));
 if(c.right&&c.dual&&j===1)data.push(row('悬伸轮座',a.seat,s.width1-gap));
 return table(['轴段或配合面','直径','长度'],data)+tip('由 A 向 B 读，单位 mm。'+(c.worm&&j===1?'螺纹段与轴为一体。':'肩高 '+h+' mm，轮座比轮毂短 '+gap+' mm。')+'负值表示空间不足。套筒按端面空距列出，外径还需核对轴承挡边。');
}
function beamStudy(j){
 const a=c.axes[j],A=-a.span/2,B=-A;
 const xs=[...new Set([A,B,...a.loads.map(t=>t[0])])].sort((a,b)=>a-b);
 const px=x=>30+420*(x-xs[0])/(xs.at(-1)-xs[0]);
 const moment=x=>a.loads.reduce((m,[at,F])=>m+Math.abs(F*((B-at)/a.span*Math.max(0,x-A)+(at-A)/a.span*Math.max(0,x-B)-Math.max(0,x-at)))/1000,0);
 const max=Math.max(...xs.map(moment)),py=x=>171-70*moment(x)/(max||1);
 const pts=xs.map(x=>px(x)+','+py(x)).join(' ');
 const arrow=(x,i)=>'<path d="M'+px(x)+' 23v32m-5 -7l5 7 5 -7" fill="none" stroke="#bb541a" stroke-width="3"/><text x="'+px(x)+'" y="17">F'+(i+1)+'</text>';
 const support=(x,k)=>'<path d="M'+px(x)+' 61l-8 13h16z" fill="#375571"/><text x="'+px(x)+'" y="91">'+k+'</text>';
 return '<svg viewBox="0 0 480 205" class="diagram" role="img" aria-label="载荷作用点和弯矩上界"><g fill="#294969" text-anchor="middle" font-size="16"><path d="M22 58H458" stroke="#6c8498" stroke-width="6"/>'+
 support(A,'A')+support(B,'B')+a.loads.map(([x],i)=>arrow(x,i)).join('')+
 '<polygon points="30,171 '+pts+' 450,171" fill="#dfebff" stroke="#1761de" stroke-width="2"/><text x="240" y="194">横向载荷弯矩上界 '+f(max)+' N·m</text></g></svg>'+
 table(['载荷','距跨中 mm','横向 N','轴向 N'],a.loads.map(([x,F,fa],i)=>['F'+(i+1),f(x),f(F),f(fa)]))+
 tip('图中箭头表示横向力幅值，已乘 K。分别叠加各力弯矩的绝对值。另计轴向力的力偶上界 '+f(a.moment-max)+' N·m。实际设计应按转向分平面列平衡方程。');
}

function splitStudy(target){
 const trial=[.85,1,1.15].map(scale=>{
   const i1=s.splitRatio*scale,i2=target/i1;
   return [f(i1,3),f(i2,3),f(c.input.rpm/i1,1),f(c.axes[1].t*i1*s.etaA*s.etaBearing/10000,1)];
 });
 return table(['高速比','低速比','中间转速','中间转矩'],trial)+
 tip('固定目标箱内比，比较拟取高速比及其上下 15% 的连续解。中间轴单位为 r/min 和 N·m。实际要按齿数取整。')+
 tip(c.right?'高速锥齿轮直径受到轴交角和箱体空间的约束。低速级还要满足原座孔中心距。':'高速比增大时，中间轴转矩升高。两只大轮的齿顶半径差约 '+f(Math.abs(c.gears[2].r+s.m1-c.gears[4].r-s.m2))+' mm，比较同一油面下的浸油深度。')+
 tip('王军等第三章第三节，《机械设计手册》减速器 1.3。');
}
