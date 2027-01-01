'use strict';
let E=Engine,{parts,ids,groups,spec}=Engine;
const modelFor=mode=>mode==='worm'?Worm:Dual.is(mode)?Dual:Engine;
const f=Engine.fmt,$=id=>document.getElementById(id);
const paths={
 down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',redo:'m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
 save:'M4 3h13l4 4v14H3V3h1M7 3v6h9V3M7 21v-8h10v8',folder:'M2 18V5h7l3 3h9v3M2 20l3-9h18l-3 9Z',
 doc:'M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6M9 17h4',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3c-1.5 1-2 1-2 2.7M12 17h.01',
 layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',box:'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',add:'M12 5v14M5 12h14',remove:'M5 12h14',close:'M5 5l14 14M19 5 5 19',
 ok:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',alert:'M12 3 2 21h20ZM12 10v4m0 3h.01',
 play:'M6 4v16l14-8Z',pause:'M7 5v14M17 5v14',step:'M4 5v14l11-7ZM19 5v14',reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
 fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M8 12h8M12 8v8',
 camera:'M3 7h5l2-3h4l2 3h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4',swap:'m16 3 5 5-5 5M4 8h17M8 11l-5 5 5 5m-5-5h17',
 axis:'M12 1v22M1 12h22M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',record:'M12 2v4M2 12h4M18 12h4M12 18v4M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 book:'M12 6C8 3 4 4 2 5v14c3-1 6-2 10 1 4-3 7-2 10-1V5c-3-1-6-2-10 1v14',panel:'M3 5h18v14H3ZM9 5v14',
 edit:'M4 6h8M16 6h4M4 12h2m4 0h10M4 18h10m4 0h2M12 4h4v4h-4ZM6 10h4v4H6ZM14 16h4v4h-4Z',
 diagram:'M3 3h18v18H3ZM3 9h18M9 3v18M15 3v18M3 15h18',list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
 expand:'M3 8V3h5M16 3h5v5M3 16v5h5M16 21h5v-5'
};
const ico=n=>n?'<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[n]+'"/></svg>':'';
const btn=(action,label='',icon='',cls='',title='',off=false)=>'<button type="button" data-do="'+action+'" class="'+cls+(label?'':' icon')+'" '+(title?'title="'+title+'" aria-label="'+title+'"':'')+(off?' disabled':'')+'>'+ico(icon)+label+'</button>';
const esc=v=>String(v).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const kv=(name,value,unit='',bad=false)=>'<div class="kv"><span>'+name+'</span><b class="'+(bad?'stop':'')+'">'+value+' <small>'+unit+'</small></b></div>';
const block=(name,body,more='')=>'<div class="block"><div class="pair"><h3>'+name+'</h3>'+more+'</div>'+body+'</div>';
const badge=(text,type='',ic='')=>'<span class="badge '+type+'">'+ico(ic)+text+'</span>';
let s=E.initial(),c=E.compute(s),active='',tab='params',left='tree',cut='open',solo='',dim=false,explode=0,run=false,rate=6,reverse=false;
let bench,toastTimer,dialogType='',proposals=[],note='',historyBack=[],future=[],closed=new Set(),draftAvailable=false;
let lastDraft=null;
const workingCases=new Map(),bucket=mode=>mode==='worm'?Worm:Dual.is(mode)?mode:'demo';
const KEY='gear-lab-v1',modal=$('modal'),has=id=>s.installed.includes(id);
function toast(text){$('toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3200)}
function snap(){return {version:1,state:s,note}}
function parse(data){
 if(data?.version!==1||typeof data.note!=='string'||data.note.length>1200)throw Error('请选择齿研台导出的方案 JSON');
 return {state:modelFor(data.state.mode).validate(data.state),note:data.note};
}
function autoSave(){
 try{localStorage.setItem(KEY,JSON.stringify(snap()));draftAvailable=false;if(lastDraft){lastDraft=null;$('files').querySelector('[data-do="draft"]')?.remove()}}catch{toast('浏览器未允许自动暂存，请下载方案文件')}
}
function change(delta,reset=false,newNote=note){
 try{
  const next=modelFor(delta.mode||s.mode).validate(reset?delta:{...s,...delta});
  workingCases.set(bucket(s.mode),snap());historyBack.push(snap());if(historyBack.length>60)historyBack.shift();future=[];
  s=next;note=newNote;
 }catch(e){toast(e.message);editor();return}
 if(reset){toast('');reverse=false;rate=6;active=solo='';explode=0;dim=false;cut='open';tab='params';left=s.mode==='empty'?'library':'tree';closed.clear();$('search').value='';bench.reset()}
 refresh(reset);autoSave();
}
function back(redo){
 const from=redo?future:historyBack;if(!from.length)return;
 const old=s.mode;
 workingCases.set(bucket(old),snap());(redo?historyBack:future).push(snap());const v=from.pop();s=v.state;note=v.note;
 const swapped=old!==s.mode;if(swapped){planeAxis='';explode=0;cut='open';dim=false;left='tree';active='';tab='params';$('search').value='';closed.clear()}solo='';refresh(swapped);autoSave()
}
function refresh(reset=false){
 const shaft=!reset&&planeAxis&&bench.sectionShaft;
 const keep=shaft&&active==='s'+shaft&&tab==='params'&&has(active)&&!solo;
 const key=planeAxis==='x'||planeAxis==='z',show=bench.withShaftParts;
 if(shaft&&!keep)planeAxis='';
 if(reset){planeAxis='';lastStep=0;$('editor').scrollTop=0;$('tree').scrollTop=0}
 E=modelFor(s.mode);({parts,ids,groups}=E===Dual?Dual.catalog(s.mode):E);spec=E.spec;parts={...parts,coupling:Design.names[s.input]};
 if(active&&!ids.includes(active))active='';
 run=false;c=E.compute(s);bench.play(false,rate);bench.rebuild(s,c,reset);
 if(keep)locate(shaft,key,show);else display();
 render();updateSlice();if($('fallback'))$('fallback').innerHTML=diagram();
}
function display(){bench.select(active);bench.show(cut,solo,explode,dim)}
function render(){
 $('models').innerHTML=[['demo','一级直齿'],['bevel','二级锥齿—斜齿'],['parallel','二级斜齿'],['worm','蜗轮蜗杆']].map(([m,t])=>btn('model:'+m,t,'',bucket(s.mode)===m?'on':'')).join('');
 $('project').innerHTML=E.names[s.mode]+ico('down');$('project').title='切换课堂任务';
 $('history').innerHTML=btn('new','新建','add','line')+btn('undo','','undo','','撤销 Ctrl+Z',!historyBack.length)+btn('redo','','redo','','重做 Ctrl+Y',!future.length);
 $('files').innerHTML=(draftAvailable?btn('draft','恢复上次','reset','on'):'')+btn('help','','help','','使用帮助与计算依据')+btn('compare','对比','swap')+btn('import','打开','folder')+btn('save','保存','save','', '下载可继续编辑的方案')+btn('report','设计报告','doc','primary');
 tree();tools();transport();editor();meters()
}
function tree(){
 $('leftnav').innerHTML=btn('left:tree','装配树','layers',left==='tree'?'selected':'')+btn('left:library','零件库','box',left==='library'?'selected':'');
 const q=$('search').value.trim().toLowerCase(),lib=left==='library';
 let out=lib?'<div class="hint">拖到装配区自动定位，或点选后更换规格。</div>'+(c.dual||c.worm?btn('choose',c.worm?'蜗杆副选配':'两级齿轮选配','list','line full'):btn('catalog','轴承与平键选型表','list','line full')):'';
 let matches=0;
 for(const [name,items] of groups){
   const list=items.filter(id=>(lib||has(id))&&(name+parts[id]+spec(s,c,id)+Plan.material(s,id)+(id[0]==='b'&&id.length===2?(c.axes[+id[1]].b.roller?'圆锥滚子轴承':'深沟球轴承'):'')).toLowerCase().includes(q));
   if(!list.length)continue;
   matches+=list.length;const hide=closed.has(name)&&!q;
   out+=btn('fold:'+name,name+'<span class="grow"></span>'+list.length,hide?'right':'down','group');
   if(hide)continue;
   for(const id of list){
    const problem=c.issues.find(i=>i.id===id&&i.level!=='note'),status=lib&&!has(id)?'add':problem?'alert':lib?'ok':'';
    out+='<button draggable="true" data-part="'+id+'" data-do="part:'+id+'" class="node '+(active===id?'on':'')+'"><img draggable="false" alt="" src="'+bench.thumbnail(id)+'"><span class="txt"><b>'+parts[id]+'</b><small>'+spec(s,c,id)+'</small></span><i class="'+(problem&&has(id)?problem.level:'')+'">'+ico(status)+'</i></button>';
   }
 }
 $('tree').innerHTML=out+(matches?'':'<p class="hint">'+(q?'未找到当前清单中的零件':'请到零件库添加零件')+'</p>');
 $('inventory').innerHTML='<span>已装 '+s.installed.length+' / '+ids.length+' 组</span>'+btn('bom','零件清单','list','link');
}
function tools(){
 if($('shaftSection'))$('shaftSection').open=!!(bench.sectionShaft&&planeAxis||solo.startsWith('seat'));
 const cluster=inner=>'<div class="cluster">'+inner+'</div>';
 $('tools').innerHTML=cluster([['all','整机'],['open','开盖'],['train','传动链']].map(([k,l])=>btn('cut:'+k,l,'',cut===k&&!solo&&bench.detailActive!==true?'on':'')).join('')+(solo?btn('solo','返回整机','','on'):bench.detailActive===true?btn('cut:train','退出局部','','on'):''))
 +cluster(btn(planeAxis?'slice:off':'slice:y','剖切','',planeAxis?'on':'')+btn('dim','辅助线','axis',dim?'on':'','显示分度圆和轴线')+btn('diagram','二维图','diagram')+btn('shot','','camera','','保存当前视角 PNG')+btn('fullscreen','','expand','','切换全屏'));
 $('cam').innerHTML=btn('view:iso','','box','','轴测视图')+btn('view:front','正','','','正视')+btn('view:side','侧','','','侧视')+btn('view:top','俯','','','俯视')+btn('in','','add','','放大')+btn('out','','remove','','缩小')+btn('fit','','fit','','适应窗口');
 $('cam').className='cluster';
 const status=c.stop?badge(c.stop+' 项装配问题','stop','alert'):c.warn?badge(c.warn+' 项待校核','warn','alert'):badge(c.complete?'检查通过':'可开式演示','','ok');
 $('taskline').innerHTML=solo?badge(solo.startsWith('seat')?'键槽朝上  '+parts['s'+solo[4]]:'单件观察  '+parts[solo],'note'):!s.installed.length?'':btn('tab:check',status,'','link')+(s.mode!=='demo'?btn('mission','任务书','book','link'):'')+(dim?badge('分度圆与轴线','note'):'');
 $('empty').innerHTML=(!s.installed.length&&!solo)?'<h2>从一个零件开始</h2><p class="muted">从零件库拖入组件，系统会按轴系自动定位。可随时修改各零件规格。</p>'+btn('install:base','安装下箱体','add','primary')+' '+btn('mission','查看任务书','','line'):'';
 if(bench.chainDetail===true)$('taskline').innerHTML=badge(c.input.stock.code+' 单排滚子链','note')+btn('plates',bench.showRollers?'装回链板':'移开前侧链板','layers','line');
 if(planeAxis)updateSlice();
 $('footnote').innerHTML=planeAxis?'橙线为剖面轮廓，拖动滑块移动剖面':bench.chainDetail===true?'主动轮 '+s.teethA+' 齿　从动轮 '+s.teethB+' 齿　'+c.input.links+' 节':c.dual||c.worm?'结构示意，选型尺寸见右侧':ico('mouse')+' 拖动旋转　滚轮缩放　右键平移<span class="secondary">　双击复位</span>';
}
function transport(){
 $('transport').innerHTML='<div class="row">'+btn('play',run?'暂停':'试转',run?'pause':'play','primary')+btn('step','','step','','单步转动 15°')+btn('reverse','','swap',reverse?'on':'','切换正反转')+btn('reset','','reset','','回到初始相位')+
 '<select id="rate" aria-label="演示速度">'+[1,3,6,12,24].map(n=>'<option value="'+n+'" '+(n===rate?'selected':'')+'>演示 '+n+' rpm</option>').join('')+'</select></div>'+
 '<label class="row micro">爆炸<input type="range" aria-label="爆炸程度" id="explode" min="0" max="100" value="'+Math.round(explode*100)+'"><span id="pct">'+Math.round(explode*100)+'%</span></label>';
}
function meters(){
 const stat=(l,v,u)=>'<div class="metric"><div class="caption">'+l+'</div><strong>'+v+'</strong><small>'+u+'</small></div>';
 $('meters').innerHTML=stat('总传动比',f(c.total,3),'∶ 1')+stat(c.stop?'试算转速':'输出转速',f(c.n,1),'r/min')+stat('输出转矩',f(c.outputT,1),'N·m')+stat('总效率',f(c.efficiency*100,2),'%');
}
const titles={...designTitles,beta:['螺旋角','°'],z3:['小轮齿数','齿'],z4:['大轮齿数','齿'],power:['电机功率','kW'],rpm:['电机转速','r/min'],goal:['目标转速','r/min'],tol:['允许误差','%'],a:['固定轴距','mm'],m1:['主动轮模数','mm'],m2:['从动轮模数','mm'],z1:['主动轮齿数','齿'],z2:['从动轮齿数','齿'],w:['齿宽','mm'],d1:['输入轴颈','mm'],d2:['输出轴颈','mm'],span:['支点跨距','mm'],offset:['齿轮偏移','mm'],hours:['寿命目标','h'],factor:['载荷系数',''],tau:['轴许用切应力','MPa'],press:['键许用挤压','MPa'],bend:['齿根许用值','MPa'],fixed:['安装方式',''],joint:['联轴器',''],style:['从动轮体','']};
function field(k,label){
 const [name,unit]=c.worm&&k==='z1'?['蜗杆头数','头']:c.worm&&k==='z2'?['蜗轮齿数','齿']:c.worm&&k==='m1'?['轴向模数','mm']:titles[k]||[label,/^(seat|where|span|journal|keyLen|relief|shoulder)/.test(k)?'mm':''],range=E.ranges[k],list=E.choices[k];
 const opts={direct:'联轴器直联',belt:'带传动',chain:'链传动',web:'腹板式',solid:'实心式',pin:'弹性柱销式',flange:'凸缘式',true:'锁定轴距',false:'随齿轮调整'};
 let input;
 if(list)input='<select data-field="'+k+'">'+list.map(v=>{
   let text=k==='hand'?(v===1?'右旋':'左旋'):opts[v]||v+(unit?' '+unit:'');
   if(v==='沿用默认')text='默认 '+(k.startsWith('keyMat')?s.keyMat:s.gearMat);
   if(k==='pitch')text=Design.chainSpec(v).code+' / '+v+' mm';
   if(k.startsWith('bearing')){const b=Plan.bearings.find(t=>t.id===v);text=v+' / Ø'+b.d+' '+(b.roller?'滚子':'球')}
   if(/^b[12]$/.test(k)){const b=E.bearings.find(b=>b.id===v);text=b.id+' / Ø'+b.d+' mm'}
   if(/^k[12]$/.test(k))text=E.keys[v].join(' × ')+' mm';
   if(/^l[12]$/.test(k))text=v+' mm';
   return '<option value="'+v+'" '+(v===s[k]?'selected':'')+'>'+text+'</option>';
 }).join('')+'</select>';
 else input='<span class="val"><input data-field="'+k+'" type="number" min="'+range[0]+'" max="'+range[1]+'" step="'+(k[0]==='z'||k.startsWith('teeth')?1:'any')+'" title="'+range.join(' 至 ')+'" value="'+s[k]+'"><small>'+unit+'</small></span>';
 return '<label class="field"><span>'+(label||name)+'</span>'+input+'</label>';
}
const fields=(...keys)=>keys.map(k=>field(k)).join('');
const fitFields=()=>field('fixed')+(s.fixed?field('a'):'')+kv('标准中心距',s.m1===s.m2?f(c.nominal):'模数不同',s.m1===s.m2?'mm':'',s.m1!==s.m2||Math.abs(c.a-c.nominal)>1e-6);
function params(){
 if(c.dual||c.worm)return dualParams();
 const id=active,j=Number(id[1]),x=c.axes[j];
 const pick=btn('choose','齿轮选配','edit','link');
 const power=motorFields();
 if(!active)return coursePage();
 let inner='';
 if(id==='motor')inner=power+kv('电机转矩',f(c.input.torque),'N·m')+kv('输出转速',f(c.n),'r/min');
 if(id==='coupling')inner=inputFields();
 if(id==='g1'||id==='g2')inner=field('m'+j,'模数')+field('z'+j,'齿数')+field('w','两轮齿宽')+(j===2?field('style')+(s.style==='web'&&x.root<=x.seat*1.65?'<p class="hint">轮缘空间不足，预览按实心轮显示。</p>':''):'')+
 block('几何尺寸',kv('分度圆直径',f(x.r*2),'mm')+kv('齿顶圆直径',f(2*(x.r+x.m)),'mm')+kv('齿根圆直径',f(2*x.root),'mm')+kv('轴孔直径',x.seat,'mm')+kv('压力角',20,'°'))+block('配对条件',fitFields()+btn('part:g'+(3-j),'切换至配对轮','swap','line full'),pick);
 if(id==='s1'||id==='s2')inner=block('轴径与支承',field('d'+j)+kv('轮座直径',x.seat,'mm')+btn('align','匹配两轴轴承与平键','axis','line full'))+
 block('跨距与轮位',fields('span','offset')+tip('轮座比轴颈大 5 mm。齿轮偏移以跨中为原点，正方向朝输出轴伸端。')+reveal('分段尺寸草图表',segments(j),'seg'+j))+
 block('受力与寿命',kv('支反力上界',f(x.Ra)+' / '+f(x.Rb),'N')+kv('较短基本寿命',f(x.life,0),'h',x.life<s.hours)+btn('load','受力与弯矩图','diagram','line full'));
 if(id==='b1'||id==='b2')inner=field('b'+j,'轴承型号')+field('d'+j)+kv('孔径 × 外径 × 宽度',[x.b.d,x.b.D,x.b.B].join(' × '),'mm')+kv('额定动载荷 C',x.b.C,'kN')+kv('较短基本寿命',f(x.life,0),'h',x.life<s.hours)+field('hours')+btn('bearings','对比同孔径轴承','list','line full');
 if(id==='k1'||id==='k2')inner=field('k'+j,'键宽 × 键高')+field('l'+j,'键长')+kv('对应轮座',x.seat,'mm')+kv('推荐截面',E.keys[E.keyIndex(x.seat)].join(' × '),'mm')+kv('工作长度',x.len-x.kw,'mm')+field('w','轮毂宽度')+kv('挤压应力',f(x.pressure),'MPa',x.pressure>s.press);
 if(/^g[12]$/.test(id))inner+=meshReadout(0)+gearFiles(j);
 if(id==='base'||id==='lid')inner=fitFields()+field('span')+'<p class="hint">上下剖分式结构。锁定轴距时仍允许箱体外形随轮径变化。</p>';
 if(id==='bolts'||id==='cap')inner='<p>'+spec(s,c,id)+'</p><p class="hint">'+lessonOf(id)[1]+'</p>';
 return btn('overview','返回课程设计','edit','link')+'<div class="pair" style="margin-top:14px"><h2>'+parts[id]+'</h2>'+badge(has(id)?'已安装':'待装入',has(id)?'':'note')+'</div>'+
 '<div class="wide">'+btn('solo',solo?'退出局部':'单件观察','box','line')+(has(id)?btn('remove:'+id,'拆下','remove','line danger'):btn('install:'+id,'装入','add','primary'))+'</div>'+(id==='s'+j?segmentEditor(j):'')+(/^[kg][12]$/.test(id)?btn('locate:'+j,'轴段与定位','axis','link'):'')+materialFields(id)+inner+
 (c.issues.some(q=>q.id===id)?block('相关问题',c.issues.map((q,i)=>q.id===id?issue(q,i):'').join('')):'');
}
function issue(q,i){
 return '<div class="issue '+q.level+'"><b>'+q.title+'</b><p>'+q.msg+'</p><div class="row">'+btn('part:'+q.id,'查看'+parts[q.id],'','link')+(q.patch?btn('fix:'+i,q.patch.install?'装入':'匹配规格','','link'):q.id==='g2'?btn('choose','重选齿轮','','link'):'')+'</div></div>'
}
function results(j){
 const x=c.axes[j];
 return kv('转矩',f(x.t),'N·m')+kv('齿根弯曲估算',f(x.lewis)+' / '+s.bend,'MPa',x.lewis>s.bend)+kv('轴颈切应力',f(x.tau)+' / '+s.tau,'MPa',x.tau>s.tau)+kv('键挤压应力',f(x.pressure)+' / '+s.press,'MPa',x.pressure>s.press)+kv('轴承较短寿命',f(x.life,0),'h',x.life<s.hours);
}
function checks(){if(c.worm)return wormCheck();if(c.dual)return dualCheck();
 return '<div class="pair"><h2>方案检查</h2>'+btn('mission','任务书','book','link')+'</div>'+
 (c.complete?'<div class="good">装配完整，转速与课堂校核条件均满足。</div>':c.issues.map(issue).join(''))+
 block('传动试算',kv('目标转速',s.goal,'r/min')+kv('转速偏差',f(c.err)+' / ±'+s.tol,'%',Math.abs(c.err)>s.tol)+kv('圆周力',f(c.ft),'N')+kv('径向力',f(c.fr),'N')+kv('仅齿轮支反力',f(c.left,0)+' / '+f(c.right,0),'N')+btn('load','支点反力与弯矩','diagram','on full')+btn('formula','查看计算过程','doc','line full'))+
 '<p class="hint">数值按当前规格试算。应力显示计算值 / 许用值。寿命目标 '+s.hours+' h。</p>'+block('高速轴系',results(1))+block('低速轴系',results(2))+btn('overview','调整校核条件','edit','link');
}
function diagram(){if(c.worm)return wormDiagram();if(c.dual)return dualDiagram();
 const r=c.axes[1].r,R=c.axes[2].r,rad=Math.max(r,R);
 const l=Math.min(-r,c.a-R),h=Math.max(r,c.a+R),k=Math.min(200/(rad*2),406/(h-l));
 const x=235-(h+l)*k/2,y=135,X=x+c.a*k;
 const wheel=(x,r,color,z)=>'<g stroke="'+color+'" fill="none"><circle cx="'+x+'" cy="'+y+'" r="'+r*k+'" fill="'+color+'" fill-opacity=".09" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="6"/><path d="M'+(x-10)+' 135h20M'+x+' 125v20"/></g><text x="'+x+'" y="'+(y-r*k-10)+'">'+z+' 齿</text>';
 return '<svg class="diagram" viewBox="0 0 470 290" role="img" aria-label="两轮分度圆与轴距，尺寸单位毫米"><g font-size="16" text-anchor="middle" fill="#324969">'+wheel(x,r,'#296ed0',s.z1)+wheel(X,R,'#ba7321',s.z2)+'<path d="M'+x+' 146V274M'+X+' 146V274" stroke="#6c7e96" stroke-dasharray="5 4"/><path d="M'+x+' 267H'+X+'m-6 -4 6 4-6 4M'+x+' 267l6 -4m-6 4 6 4" fill="none" stroke="#40536f"/><text x="'+((x+X)/2)+'" y="257">'+f(c.a)+' mm</text></g></svg>';
}
function learn(){return handbook()}
function editor(){
 $('rightnav').innerHTML=btn('tab:params',active?'零件参数':'课程设计','edit',tab==='params'?'selected':'')+btn('tab:check','校核'+(c.issues.length?' '+badge(c.issues.length,c.stop?'stop':c.warn?'warn':'note'):''),'ok',tab==='check'?'selected':'')+btn('tab:learn','手册','book',tab==='learn'?'selected':'');
 const kept=[...$('editor').querySelectorAll('details[open]')].map(d=>d.dataset.keep);
 $('editor').innerHTML=tab==='params'?params():tab==='check'?checks():learn();
 for(const d of $('editor').querySelectorAll('details[data-keep]'))d.open=kept.includes(d.dataset.keep);
 if(bench.sectionShaft&&planeAxis)markSection(bench.sectionShaft);
 syncStep();
}
function dialog(type,title,body,foot=''){
 dialogType=type;
 $('dialoghead').innerHTML='<h2>'+title+'</h2>'+btn('close','','close','','关闭');
 $('contents').innerHTML=body;$('contents').scrollTop=0;
 $('dialogfoot').innerHTML=foot;
 if(!modal.open)modal.showModal();
}
function table(head,rows){return '<table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
function choose(){if(c.worm)return wormPick();if($('inlinePicks')&&!modal.open){inlineChoose();return}if(c.dual)return dualChoose();
 proposals=E.candidates(s);
 dialog('choose','齿轮副选配','<p>目标 '+s.goal+' r/min，允许偏差 ±'+s.tol+'%。'+(s.fixed?'锁定轴距 '+s.a+' mm。':'允许调整轴距。')+'</p>'+
 (proposals.length?table(['模数','主动 / 从动','中心距 mm','转速 r/min','误差',''],proposals.map((p,i)=>[p.m,p.z1+' / '+p.z2,p.a,f(p.n),f(p.err)+'%',btn('apply:'+i,'采用','','on')])):'<div class="hint">没有符合条件的齿轮副。请调整目标、允许误差或轴距，再试一次。</div>')+
 '<p class="muted">列出最多 8 组候选。优先接近目标转速与当前规格，排除轮缘余量、端盖空间不足的组合。采用后装入两轮，其他零件仍需检查。</p>',btn('overview','调整工况','','line'));
}
function bearingChoices(){
 const j=Number(active[1]),x=c.axes[j];
 dialog('bearings','轴颈 Ø'+x.d+' mm 的深沟球轴承','<p>支点中较大设计载荷 '+f(x.equiv)+' N，目标寿命 '+s.hours+' h。</p>'+
 table(['型号','内径 × 外径 × 宽 mm','C / kN','寿命 h',''],E.bearings.filter(b=>b.d===x.d).map(b=>[b.id,[b.d,b.D,b.B].join(' × '),b.C,f(x.life*(b.C/x.b.C)**3,0),btn('bearing:'+b.id,'采用','','on')]))+'<p class="muted">尺寸和动载荷取自参考表。课堂估算按同型号成对支承，采用后同时装入两只轴承。</p>');
}
const scenarios={worm:['下置蜗杆减速器','从头数与齿数确定传动比，校核蜗轮强度、轴承寿命和热平衡。','axis'],bevel:['二级锥齿—斜齿','沿总装图追踪相交轴传动，在 150 mm 轴距下匹配斜齿轮。','axis'],parallel:['二级展开式','改变两级齿数，比较传动比分配和中间轴转矩。','layers'],demo:['一级直齿整机','拆解示例，观察动力传递，改变工况做对比。','box'],task:['定轴距选配','沿用 150 mm 轴距，达到 480 r/min。','axis'],fix:['装配改错','修复缺件和三处规格错误，恢复试转。','edit'],empty:['自由装配','从空台开始，自选规格，组装一级减速器。','add']};
function newProject(){
 dialog('new','选择课堂任务','<div class="scenarios">'+Object.entries(scenarios).map(([id,[t,d,ic]])=>btn('start:'+id,'<b>'+t+'</b><small>'+d+'</small>',ic,'line')).join('')+'</div><p class="muted">切换任务后可以撤销。要长期保留当前方案，请先下载。</p>',btn('save','保存当前方案','save','line'));
}
function mission(){
 const target=s.mode==='task'?s.fixed&&s.a===150&&s.goal===480&&s.rpm===1440&&s.tol<=2:true;
 const done=[['装齐传动件、轴系和箱体附件',s.installed.length===ids.length],['消除装配冲突和缺件',!c.stop],['满足转速、强度与寿命条件',!c.warn&&!c.stop&&target],['试转并解释选型理由，导出设计报告',false]];
 dialog('mission',scenarios[s.mode][0]+'任务书','<p>'+scenarios[s.mode][1]+'</p>'+
 (s.mode==='task'?'<p>保持输入 1440 r/min，目标偏差不超过 ±2%。先计算所需传动比，再考虑齿数之和。</p>':'')+
 '<div class="eq">输入 '+s.power+' kW，'+s.rpm+' r/min　目标 '+s.goal+' r/min　允许误差 ±'+s.tol+'%</div>'+
 done.map(([t,ok],i)=>'<p>'+badge(ok?'完成':String(i+1),ok?'':'note')+'　'+t+'</p>').join('')+
 '<div class="hint">'+(c.worm?'增加头数后，效率、转速和稳态油温怎样变化？':c.dual&&c.right?'为什么锥齿轮能改变传动方向？改变低速级螺旋角后，中心距和轴向力如何变化？':c.dual?'保持总传动比不变，改变高速级传动比。中间轴转矩和两级中心距有什么变化？':'保持齿数比不变，增加模数会影响哪些安装尺寸？改变齿轮在轴上的位置，哪端轴承寿命会缩短？')+'</div>',
 btn('overview','调整工况','','line')+btn('tab:check','查看校核','ok','primary'));
}
function formula(){if(c.worm)return designReport()+wormDiagram()+wormResults();if(c.dual)return dualFormula();
 return designReport()+'<p class="muted">'+sourceText+'</p><h3>传动与几何</h3><div class="eq">'+
 'i = z₂ / z₁ = '+s.z2+' / '+s.z1+' = '+f(c.ratio,4)+'<br>n₂ = n₁ / i = '+f(c.n)+' r/min<br>T₁ = 9550 P₁ / n₁ = '+f(c.T)+' N·m<br>T₂ = 9550 P₂ / n₂ = '+f(c.outputT)+' N·m<br>'+
 (s.m1===s.m2?'a₀ = m (z₁ + z₂) / 2 = '+c.nominal+' mm':'模数不同，不能按标准齿轮副计算中心距')+'</div>'+
 '<h3>仅齿轮载荷下的支承反力</h3><div class="eq">Ft = 2000 T₁ / d₁ = '+f(c.ft)+' N<br>Fr = Ft tan 20° = '+f(c.fr)+' N<br>F = K √(Ft² + Fr²) = '+f(c.left+c.right)+' N<br>跨距 L = '+s.span+' mm，距负向支点 x = '+(s.span/2+s.offset)+' mm<br>R₋ = F (L − x) / L = '+f(c.left)+' N<br>R₊ = F x / L = '+f(c.right)+' N</div>'+
 '<h3>两根轴分别试算</h3><div class="eq">σF ≈ K Ft / [π b m (0.154 − 0.912/z)]<br>τ = 16000 K T / (π d³)<br>σp = 4000 K T / [D h (l − B)]</div>'+
 '<p class="micro">d₁ 是主动轮分度圆直径。b 是齿宽，d 是轴颈，D 是轮座直径。B、h、l 为键宽、高、长，均用 mm。T 用 N·m，C 用 kN。K = '+s.factor+'。不满足装配条件时，计算值只表示待选规格的理论结果。</p>'+resultTable();
}
function resultTable(){return table(['位置','齿根 MPa','轴扭转 MPa','键挤压 MPa','较短寿命 h'],[1,2].map(j=>{const x=c.axes[j];return [j===1?'高速轴':'低速轴',f(x.lewis),f(x.tau),f(x.pressure),f(x.life,0)]}).concat([['要求','≤ '+s.bend,'≤ '+s.tau,'≤ '+s.press,'≥ '+s.hours]]))}
function bomRows(){return ids.filter(has).map(id=>{
 const row=(desc,count)=>[parts[id],desc,Plan.material(s,id),count];
 if(c.worm&&id==='g1')return row(spec(s,c,id),'与轴一体');
 if(c.dual||c.worm){
   const j=+id.at(-1),u=c.axes[j];
   let desc=spec(s,c,id);
   if(/^b\d/.test(id))desc+=' / '+[u.b.d,u.b.D,u.b.B].join(' × ')+' mm';
   if(/^s\d/.test(id))desc+=' / 跨距 '+u.span+' mm';
   if(c.dual&&/^g\d/.test(id)){const g=c.gears[j];desc+=(g.helix?' / m '+g.m:'')+' / 宽 '+g.w+' mm'}
   return row(desc,/^b\d/.test(id)?'2 只':/^(s|g)\d/.test(id)?'1 件':'1 组');}
 const u=c.axes[Number(id[1])],b=/^b[12]$/.test(id);
 let detail=spec(s,c,id);
 if(b)detail=u.b.id+' / '+[u.b.d,u.b.D,u.b.B].join(' × ')+' mm';
 if(/^g[12]$/.test(id))detail+=' / 宽 '+s.w+' mm / 孔 Ø'+u.seat+(id==='g2'&&s.style==='web'&&u.root>u.seat*1.65?' / 腹板式':' / 实心式');
 if(/^s[12]$/.test(id))detail+=' / 跨距 '+s.span+' mm';
 return row(detail,b?'2 只':id==='cap'?'4 件':id==='bolts'?'1 组':'1 件');
})}
const bomHead=['零件或组件','规格','材料','数量'];
function reportHTML(){if(c.worm)return wormReport();if(c.dual)return dualReport();
 return '<h2>一级直齿减速器设计报告</h2><p>'+scenarios[s.mode][0]+'　'+new Date().toLocaleDateString('zh-CN')+'　已装 '+s.installed.length+' / '+ids.length+' 组</p>'+
 '<img class="reportpic" alt="沙盘当前视角" src="'+bench.picture()+'">'+
 '<p>设计工况　'+s.power+' kW，输入 '+s.rpm+' r/min，目标 '+s.goal+' r/min，允许误差 ±'+s.tol+'%。'+(s.fixed?'固定':'设计')+'轴距 '+f(c.a)+' mm，齿轮偏移 '+s.offset+' mm。</p>'+
 '<p>试算结果　总传动比 '+f(c.total,4)+'，输出 '+f(c.n)+' r/min，偏差 '+f(c.err)+'%，输出转矩 '+f(c.outputT)+' N·m。</p>'+
 '<h3>检查记录</h3>'+(c.complete?'<p>当前课堂检查项全部满足。</p>':'<ol>'+c.issues.map(q=>'<li>'+q.title+'。'+q.msg+'</li>').join('')+'</ol>')+
 '<h3>选型理由与实验结论</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(note||'尚未填写')+'</p>'+
 '<h3>已装零件</h3>'+table(bomHead,bomRows())+formula()+'<p class="micro">'+visualText+'</p>';
}
function report(){
 dialog('report','设计报告','<label>选型理由与实验结论<textarea maxlength="1200" id="notes" placeholder="记录你为什么选择这对齿轮，以及解决了哪些装配问题。">'+esc(note)+'</textarea></label><div id="preview">'+reportHTML()+'</div>',
 btn('csv','零件清单 CSV','','line')+btn('print','打印 / PDF','','line')+btn('export','导出报告','doc','primary'));
}
function help(){
 dialog('help','使用帮助与计算依据','<h3>开始一堂课</h3><p>右侧「课程设计」从工况到复核连续填写。按回车应用修改。点「局部观察」查看对应组件，双击模型恢复。上方四个机型可直接切换。点「新建」选择练习，切换机型会记住本窗口各机型的上次编辑。新建会重新开始。打开任务书了解目标。</p><h3>操作模型</h3><p>工具栏的对比可标记当前方案。二维图中可以打开支点反力与弯矩图，拖动齿轮偏移并预览寿命变化。</p><p>左键拖动旋转，滚轮缩放，右键拖动平移。双击回到轴测图。点击「剖切」选择 X、Y、Z，拖动剖面，切换保留方向。悬停轴名可预览轴的位置。选中轴，在「零件参数」点「剖开这根轴」，按编号修改段长。取消勾选「显示轴上其他零件」可单看轴。静止时显示剖面填充，运动时只裁切表面。开盖仅隐藏上箱盖与箱体紧固件，传动链隐藏整个箱体。单件观察可预览未安装的零件。</p><p>从零件库拖到装配区会自动吸附到指定轴位。每种组件对应一个工位。选中后可改规格或拆下。调整轴径后可保留不匹配的型号进行改错。</p><p>空格试转或暂停，Ctrl+Z 撤销，Ctrl+Y 重做，Ctrl+S 下载方案。演示速度与工况转速分开设置。装配冲突阻止试转，校核警告允许演示。</p><h3>文件与隐私</h3><p>所有计算都在本机完成。浏览器允许时暂存最近一次修改，下载 JSON 可跨电脑继续。报告包含当前视角和实验结论，请勿填写个人信息。</p><h3>教学边界</h3><p>'+(c.worm?wormBoundary:c.dual?dualBoundary:sourceText+visualText)+'</p><p class="micro">一级轴承参数参考 EICAC，主案例查王军等第十四章，平键截面参考 DIN 6885，寿命公式参考 NTN。详见随附使用手册。齿研台 4.0.5</p>',btn('formula','计算过程','doc','line')+btn('new','切换任务','layers','primary'));
}
function download(name,content,type){
 const a=document.createElement('a');a.download='齿研台-'+name;
 a.href=type?URL.createObjectURL(new Blob([content],{type})):content;a.click();
 if(type)setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function fileAction(cmd){
 if(cmd==='save'){download('设计方案.json',JSON.stringify(snap(),null,2),'application/json')}
 if(cmd==='csv')download('零件清单.csv','\ufeff'+[bomHead,...bomRows()].map(row=>row.map(x=>'"'+x+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8');
 if(cmd==='shot')download('三维视图.png',bench.picture());
 if(cmd==='print'||cmd==='export'){
  const html=reportHTML();
  if(cmd==='print'){
    $('contents').innerHTML=html;
    window.print();report();return
  }
  download('设计报告.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>齿研台减速器设计报告</title><style>body{max-width:820px;margin:30px auto;padding:0 22px;font:14px/1.75 "Microsoft YaHei",sans-serif;color:#20334b}h2{font-size:20px}h3{font-size:16px;border-bottom:1px solid #dae2ed;padding-bottom:5px;break-after:avoid}img{width:100%;max-height:320px;object-fit:contain;background:#f1f5fa}table{width:100%;border-collapse:collapse;text-align:left}td,th{padding:6px;border-bottom:1px solid #dae2ed}th,.eq{background:#f1f5fa}.eq{padding:12px}tr,.eq{break-inside:avoid}.micro{font-size:12px}</style><body>'+html+'</body></html>','text/html;charset=utf-8');
 }
}
function select(id,mode='params'){
 if(bench.sectionShaft&&planeAxis)slice('off');
 active=id;tab=mode;
 if(bench.detailActive===true)bench.exitDetail();
 if(solo){const seat=solo.startsWith('seat');solo=seat?'':id;display();if(seat)bench.view('iso')}else if(has(id)&&(['lid','bolts'].includes(id)&&cut!=='all'||cut==='train'&&['base','cap','aux'].includes(id))){cut='all';display()}else bench.select(id);
 tree();tools();editor();$('editor').scrollTop=0;
}
const packId=id=>c.worm&&['s1','g1'].includes(id)?['s1','g1']:[id];
function install(id){
 if(!ids.includes(id))return;
 const seat=solo.startsWith('seat');active=id;tab='params';solo='';
 if(['lid','bolts'].includes(id)||cut==='train'&&['base','cap','aux'].includes(id))cut='all';
 if(!has(id)){change({installed:[...s.installed,...packId(id)]});toast(parts[id]+'已装入')}else{display();render();toast('已定位到'+parts[id]+'，可在参数中换型')}
 if(seat)bench.view('iso');$('editor').scrollTop=0;
}
function playback(kind){
 if(c.stop){tab='check';editor();$('editor').scrollTop=0;toast('请先解决 '+c.stop+' 项装配问题');return}
 if(explode||solo){explode=0;solo='';display();tools();editor()}
 if(kind==='step'){run=false;bench.step(reverse?-15:15)}else run=!run;
 bench.play(run,reverse?-rate:rate);transport();
}
function startCase(mode,missionFirst){
 change(modelFor(mode).initial(mode),true,'');
 if(missionFirst&&['task','fix','empty'].includes(mode))mission();
}
function action(str){
 const [cmd,arg]=str.split(':');
 if(cmd==='close'&&dialogType==='report')render();
 if(['print','csv','export','save','shot'].includes(cmd)){fileAction(cmd);return}
 const inline=!modal.open&&!!$('inlinePicks');
 if(modal.open)modal.close();
 switch(cmd){
  case 'gearSTL':saveGear(+arg,'stl');break;
  case 'gearDXF':saveGear(+arg,'dxf');break;
  case 'critical':focusCritical(+arg);break;
  case 'segment':showSection(...arg.split(',').map(Number));break;
  case 'length':saveSection(...arg.split(',').map(Number));break;
  case 'solve':lockDialog();break;
  case 'solveRun':runSolver();break;
  case 'usePlan':change(solutions[+arg].patch);toast('已采用方案，可撤销');break;
  case 'slice':if(arg==='off'&&bench.sectionShaft)action('cut:train');else slice(arg);break;
  case 'axial':case 'locate':openSection(+arg);break;
  case 'keyCut':openSection(+arg,true);break;
  case 'factor':change({factor:+arg});break;
  case 'match':change({['bearing'+arg]:Plan.match(s,+arg)});break;
  case 'stockFit':{const [j,id]=arg.split(',');change({['bearing'+j]:id});break}
  case 'resize':{const [j,d]=arg.split(',').map(Number);change({['journal'+j]:d,['bearing'+j]:Plan.match(s,j,d)});break}
  case 'splitFit':trialSplit();break;
  case 'motorType':{const [,power,rpm]=motorTable[+arg];change({power,rpm});break}
  case 'wormFit':change(proposals[+arg].patch);break;
  case 'detail':{
    const focus=arg.split(',').filter(has);
    if(!focus.length){toast('请先装入对应部件');break}
    cut='train';solo='';explode=0;dim=false;display();transport();bench.detail(focus);tools();
    const row=$('editor').querySelector('[data-do="'+str+'"]').closest('[data-focus]');
    row.scrollIntoView({block:'start'});syncStep(row);break;
  }
  case 'jump':bench.exitDetail();if(planeAxis)slice('off');tools();jumpStep(+arg);break;
  case 'motorFit':if(c.motor)change({power:c.motor});break;
  case 'modFit':{
    const m=arg==='sync'?s.m1:c.stages[+arg].suggest;
    change(c.dual?{['m'+(+arg+1)]:m}:{m1:m,m2:m});break;
  }
  case 'new':newProject();break;
  case 'start':startCase(arg,true);break;
  case 'model':{
   if(arg===bucket(s.mode))break;
   const prev=workingCases.get(arg);
   if(prev)change(prev.state,true,prev.note);else startCase(arg,false);
   break;
  }
  case 'chainView':{
   if(!c.input.chain||!has('coupling')){toast('请先装入链传动');break}
   if(planeAxis)slice('off');
   run=false;bench.play(false,rate);bench.reset();solo='';cut='train';explode=0;dim=false;
   display();bench.detail(['coupling']);bench.inspectChain(true);bench.focusParts([]);
   bench.view(c.dual&&c.right?'side':'front');bench.scale(.94);tools();transport();break;
  }
  case 'plates':bench.inspectChain(!bench.showRollers);tools();break;
  case 'seat':{
   if(!has('s'+arg)){toast('请先装入对应轴');break}
   run=false;bench.play(false,rate);bench.reset();explode=0;
   if(bench.sectionShaft&&planeAxis)slice('off');
   solo=solo==='seat'+arg?'':'seat'+arg;
   display();if(!solo)bench.view('iso');tools();editor();transport();break;
  }
  case 'removeAll':active=solo='';cut='open';explode=0;dim=false;left='library';$('search').value='';closed.clear();change({installed:[]});break;
  case 'original':change({z1:26,z2:65,m1:3,width1:30,width2:60,m2:3,z3:20,z4:78,beta:11.48,hand:1});break;
  case 'solveBeta':{
    const x=s.m2*(s.z3+s.z4)/300;
    if(x>1||x<Math.cos(Math.PI/6)){toast('当前齿数和模数无法在 0° 至 30° 内匹配，请重新选配');break}
    change({beta:+(Math.acos(x)*180/Math.PI).toFixed(2)});break;
  }
  case 'pair':active=solo='';tab='params';change({...proposals[+arg].patch,installed:[...new Set([...s.installed,'g1','g2','g3','g4'])]});if(!inline)$('editor').scrollTop=0;break;
  case 'undo':back(false);break;
  case 'redo':back(true);break;
  case 'import':$('upload').click();break;
  case 'draft':try{const d=lastDraft||parse(JSON.parse(localStorage.getItem(KEY)));draftAvailable=false;change(d.state,true,d.note)}catch{toast('没有可用的暂存方案')}break;
  case 'mission':mission();break;
  case 'help':help();break;
  case 'catalog':bearingCatalog();break;
  case 'stock':{
    active='b'+arg;tab='params';solo='';
    change({[active]:Number(str.split(':')[2]),installed:[...new Set([...s.installed,active])]});
    $('editor').scrollTop=0;break;
  }
  case 'compare':(c.worm?wormCompare:c.dual?dualCompare:compareCases)();break;
  case 'markRef':baseline=s;toast('已标记基准，可继续调整并对比');break;
  case 'clearRef':baseline=null;(c.worm?wormCompare:c.dual?dualCompare:compareCases)();break;
  case 'load':loadDiagram();break;
  case 'applyOffset':change({offset:trialOffset});break;
  case 'report':run=false;bench.play(false,rate);transport();report();break;
  case 'formula':dialog('formula','计算过程与假设',formula());break;
  case 'bom':dialog('bom','已装零件清单',table(bomHead,bomRows())+'<p class="micro">轴与套筒合并计为组件，紧固件按组统计。用于课程设计记录。</p>',btn('csv','下载 CSV','save','primary'));break;
  case 'diagram':if(c.worm){dialog('diagram','蜗杆副与受力',wormDiagram()+wormResults());break}if(c.dual){dialog('diagram','两级传动与受力',dualFormula(),btn('choose','选配','edit','primary'));break}dialog('diagram','分度圆与中心距',diagram()+table(['齿轮','模数','齿数','分度圆 Ø','齿顶圆 Ø','齿根圆 Ø'],[1,2].map(i=>{const x=c.axes[i];return [parts['g'+i],x.m,x.z,x.r*2,f(2*(x.r+x.m)),f(2*x.root)]}))+'<p>尺寸单位 mm。'+(s.m1!==s.m2?'模数不一致，无法标准啮合。':'标准中心距 '+f(c.nominal)+' mm，安装偏差 '+f(c.a-c.nominal)+' mm。')+'</p>',btn('load','受力与弯矩图','diagram','line')+btn('choose','齿轮选配','edit','primary'));break;
  case 'left':left=arg;$('search').value='';closed.clear();tree();$('tree').scrollTop=0;break;
  case 'fold':closed.has(arg)?closed.delete(arg):closed.add(arg);tree();break;
  case 'part':select(arg);break;
  case 'learn':select(arg,'learn');break;
  case 'overview':select('');jumpStep(lastStep);break;
  case 'tab':if(bench.sectionShaft&&planeAxis)slice('off');if(bench.detailActive===true){bench.exitDetail();tools()}tab=arg;editor();$('editor').scrollTop=0;break;
  case 'install':install(arg);break;
  case 'remove':
   solo=/^k\d$/.test(arg)&&has('s'+arg[1])?'seat'+arg[1]:'';
   change({installed:s.installed.filter(id=>!packId(arg).includes(id))});toast(parts[arg]+'已拆下');break;
  case 'study':case 'solo':if(bench.sectionShaft&&planeAxis)slice('off');if(arg)active=arg;solo=solo?'':active;display();if(!solo)bench.view('iso');tools();editor();tree();break;
  case 'align':{
    const patch={};for(const j of [1,2]){const x=c.axes[j];patch['b'+j]=Math.floor(x.b.id/100)*100+x.d/5;patch['k'+j]=E.keyIndex(x.seat);patch['l'+j]=Math.min(x.len,E.lens.filter(v=>v<=s.w).at(-1))}
    change(patch);toast('两轴规格已匹配');break;
  }
  case 'fix':{
   solo='';
   const p=c.issues[Number(arg)]?.patch;if(!p)break;
   if(p.install)change({installed:[...s.installed,...packId(p.install)]});else change(p);break;
  }
  case 'choose':choose();break;
  case 'apply':{
   const {z1,z2,m}=proposals[Number(arg)];solo='';active='';tab='params';
   change({z1,z2,m1:m,m2:m,installed:[...new Set([...s.installed,'g1','g2'])]});toast('已装入 '+z1+' / '+z2+' 齿组合');break;
  }
  case 'bearings':bearingChoices();break;
  case 'bearing':change({[active]:Number(arg),installed:[...new Set([...s.installed,active])]});break;
  case 'cut':if(bench.detailActive===true&&planeAxis)slice('off');bench.exitDetail();cut=arg;solo='';display();tools();editor();break;
  case 'dim':if(bench.sectionShaft&&planeAxis)slice('off');bench.exitDetail();dim=!dim;solo='';display();tools();editor();break;
  case 'view':bench.view(arg);break;
  case 'fit':bench.fit();break;
  case 'in':bench.scale(1.25);break;
  case 'out':bench.scale(.8);break;
  case 'fullscreen':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('请使用 F11 进入全屏'));break;
  case 'play':case 'step':playback(cmd);break;
  case 'reverse':reverse=!reverse;bench.play(run,reverse?-rate:rate);transport();break;
  case 'reset':if(bench.sectionShaft&&planeAxis){openSection(bench.sectionShaft,planeAxis!=='y');break}run=false;bench.play(false,rate);bench.reset();explode=0;display();transport();break;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 if(b.matches('#shaftSection > summary')){
   e.preventDefault();
   if(b.parentElement.open){action('cut:train');return}
 }
 action(b.dataset.do);
});
$('tree').addEventListener('pointerover',e=>bench.preview(e.target.closest('[data-part]')?.dataset.part));
$('tree').addEventListener('pointerleave',()=>bench.preview(''));
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='planeSlider'){planeZero=false;updateSlice()}
 if(el.id==='search')tree();
 if(el.id==='explode'){
   explode=Number(el.value)/100;run=false;bench.play(false,rate);solo='';display();tools();editor();
   $('pct').textContent=el.value+'%';$('transport').querySelector('[data-do="play"]').innerHTML=ico('play')+'试转';
 }
 if(el.id==='notes'){note=el.value;autoSave();$('preview').querySelector('[style*="pre-wrap"]').textContent=note||'尚未填写'}
});
document.addEventListener('change',async e=>{
 const el=e.target,k=el.dataset.field;
 if(el.id==='shaftParts'){bench.shaftParts(el.checked);return}
 if(k){
  if(el.type==='number'&&(!el.value||!el.checkValidity()||Math.abs(Number(el.value)*1000-Math.round(Number(el.value)*1000))>1e-6)){toast('请输入 '+E.ranges[k].join(' 至 ')+(k.startsWith('z')||k.startsWith('teeth')?' 的整数':' 范围内的数值，最多三位小数'));el.value=s[k];return}
  const v=typeof s[k]==='boolean'?el.value==='true':typeof s[k]==='number'?Number(el.value):el.value;
  if(s[k]!==v){
    const step=el.closest('.calcStep'),top=el.getBoundingClientRect().top;
    const patch={[k]:v};
    if(k==='taskType'&&v==='已知功率与转速'){
      const def=E.initial(s.mode);
      for(const key of ['goal','demand']){
        const [lo,hi]=E.ranges[key];patch[key]=s[key]<lo||s[key]>hi?def[key]:+s[key].toFixed(3);
      }
    }
    if(k==='dutyMode'&&v==='指定小时数')patch.hours=Math.max(E.ranges.hours[0],Math.min(E.ranges.hours[1],Math.round(s.hours)));
    change(patch);
    if(step){
      const next=$('editor').querySelector('[data-field="'+k+'"]');
      if(next)$('editor').scrollTop+=next.getBoundingClientRect().top-top;
      syncStep(next);
    }
  }
 }
 if(el.id==='rate'){rate=Number(el.value);bench.play(run,reverse?-rate:rate)}
 if(el.id==='upload'&&el.files.length){
  const file=el.files[0];el.value='';
  try{if(file.size>65536)throw Error('文件过大');const d=parse(JSON.parse(await file.text()));change(d.state,true,d.note);toast('已载入设计方案')}
  catch{toast('文件无效，请选择齿研台保存的 JSON 方案')}
 }
});
document.addEventListener('keydown',e=>{
 if(modal.open)return;
 if(e.target.matches('input,textarea,select')){
   if(e.key==='Enter'&&e.target.id==='segmentLength'){
     e.preventDefault();e.target.closest('.lengthEdit').querySelector('button').click();
   }else if(e.key==='Tab'&&e.target.closest('.calcStep')&&e.target.type==='number'){
     const all=[...$('editor').querySelectorAll('[data-field]')].filter(x=>x.getClientRects().length);
     const k=all[all.indexOf(e.target)+(e.shiftKey?-1:1)]?.dataset.field;
     if(k){
       e.preventDefault();e.target.blur();
       const next=$('editor').querySelector('[data-field="'+k+'"]');
       next?.focus();if(next?.type==='number')next.select();
     }
   }else if(e.key==='Enter')e.target.blur();
   return;
 }
 const key=e.key.toLowerCase();
 if(e.ctrlKey&&['s','z','y'].includes(key)){e.preventDefault();action(({s:'save',z:'undo',y:'redo'})[key])}
 if(e.code==='Space'&&(!e.target.closest('button')||e.target.closest('[data-do="play"]'))){e.preventDefault();action('play')}
 if(key==='Escape'&&solo)action('solo');
});
$('tree').ondragstart=e=>{const el=e.target.closest('[data-part]');if(el){e.dataTransfer.setData('text/plain',el.dataset.part);e.dataTransfer.effectAllowed='copy'}};
$('stage').ondragover=e=>{e.preventDefault();$('stage').classList.add('drag')};
$('stage').ondragleave=e=>{if(!$('stage').contains(e.relatedTarget))$('stage').classList.remove('drag')};
$('stage').ondrop=e=>{e.preventDefault();$('stage').classList.remove('drag');install(e.dataTransfer.getData('text/plain'))};
document.ondragend=()=>$('stage').classList.remove('drag');
$('view').ondblclick=e=>{if(e.target.closest('button'))return;if(bench.sectionShaft)action('cut:train');else bench.exitDetail();bench.view('iso');tools()};
$('stage').insertAdjacentHTML('beforeend',sectionBar());
$('glass').innerHTML=ico('search');
try{lastDraft=parse(JSON.parse(localStorage.getItem(KEY)));draftAvailable=!!lastDraft}catch{}
try{bench=createBench($('view'),id=>select(id))}
catch(e){console.error(e);$('empty').innerHTML='<h2>三维环境未启动</h2><p>请使用开启硬件加速的新版 Edge 或 Chrome。仍可修改参数、查看二维图和导出试算结果。</p>';
 const noop=()=>{};bench=new Proxy({thumbnail:()=>blank(),picture:()=>blank()},{get:(o,k)=>o[k]||noop});function blank(){return 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E'}
 $('view').innerHTML='<div style="padding:90px 12px 0;text-align:center">WebGL 不可用，请启用硬件加速后刷新。<div id="fallback"></div></div>'}
refresh(true);
