function shaftRows(j){return Review.rows(s,c,j)}
function editSection(j,i,value){
 const rows=shaftRows(j),r=rows[i],delta=value-r.l,patch={};
 if(!r.kind||!Number.isFinite(value)||value<=0)throw Error('请输入正的轴段长度');
 const span=c.dual||c.worm?'span'+j:'span';
 const inc=(k,x)=>patch[k]=+(s[k]+x).toFixed(5);
 if(r.key)inc(r.key,delta);
 if(r.kind==='body'){inc(span,delta);inc('where1',delta/2)}
 else if(r.kind==='over'||r.kind==='nose')inc('where1',delta*(r.kind==='nose'?.5:1));
 else if(r.kind!=='reach'){
   inc(span,delta);
   rows.forEach((q,k)=>{if(/^(where\d|second|offset)$/.test(q.kind))inc(q.kind,Math.sign(k-i)*delta/2)});
 }
 for(const [k,v] of Object.entries(patch)){
   const [lo,hi]=E.ranges[k];
   if(v<lo||v>hi)throw Error('联动后'+(/span/.test(k)?'跨距':/where|second|offset/.test(k)?'轮位':'配合尺寸')+'超出 '+lo+' 至 '+hi+' mm，请调整长度');
 }
 return patch;
}
function locate(j,key=false,withParts=true){
 const items=['s'+j,'sp'+j,'k'+j,'b'+j,'cap',...(c.dual?c.gears.slice(1).filter(g=>g.shaft===j).map(g=>'g'+g.j):['g'+j])].filter(has);
 if(!has('s'+j))return toast('请先装入对应轴');
 solo='';cut='train';explode=0;dim=run=false;bench.play(false,rate);bench.reset();display();bench.detail(items,j);bench.shaftParts(withParts);bench.focusParts([]);
 const across=c.worm&&j===2||c.dual&&c.right&&j===1;
 const axis=key?(across?'z':'x'):'y';
 bench.view(axis==='x'?'side':axis==='z'?'front':'top');bench.scale(.9);transport();slice(axis);planeZero=true;updateSlice();
}
const segmentSelection=new Map();
function selectedSegment(j){
 return segmentSelection.get(s.mode+'-'+j)??shaftRows(j).findIndex(r=>r.kind);
}
function safety(v){return v===null?'—':f(v,2)}
function focusCritical(j){
 const r=Review.assess(s,c,j);
 if(r.error||!has('s'+j))return toast(r.error||'请先装入对应轴');
 segmentSelection.set(s.mode+'-'+j,r.critical);
 if(bench.sectionShaft===j&&planeAxis)showSection(j,r.critical);else openSection(j);
 const detail=$('sectionReview');
 detail.open=true;markSection(j);
 detail.scrollIntoView({block:'nearest'});
}
function criticalLink(j){
 const r=Review.assess(s,c,j);
 if(r.error)return tip(r.error);
 const i=r.critical;
 return '<div class="riskLine"><span>'+(r.mat?(s.fatigueMode==='仅试算'?'疲劳试算':'疲劳薄弱段'):'最大等效应力')+'</span>'+
 btn('critical:'+j,'第 '+(i+1)+' 段　'+(r.mat?'S = '+safety(r.lowest):f(r.list[i].eq)+' MPa'),'right',
 'link'+(r.lowest!==null&&r.lowest<s.fatigueTarget?' stop':''),'定位并查看截面计算')+'</div>';
}
function sectionReview(j,i){
 const r=Review.assess(s,c,j);
 if(r.error)return '';
 const q=r.list[i],k=String(j)+(i+1);
 const spot=Math.abs(q.x-q.left)<1e-7?'A 侧端面':Math.abs(q.x-q.right)<1e-7?'B 侧端面':'距本段 A 端 '+f(q.x-q.left)+' mm';
 const factors=!r.mat?tip('蜗杆表面处理与轴材料表不一致，仅列名义应力。此轴不参与疲劳筛选。'):
 kv('屈服安全系数估算',safety(q.staticSF))+kv('疲劳安全系数 S',safety(q.sf),'',q.sf!==null&&q.sf<s.fatigueTarget)+
 tip(s.shaftMat+'，弯曲 / 剪切疲劳极限 '+r.mat.slice(1).join(' / ')+' MPa。弯曲对称循环，扭转'+(r.reverse?'对称':'脉动')+'循环。')+
 field('kfB'+k,'本段弯曲系数 Kσ')+field('kfT'+k,'本段扭转系数 Kτ')+
 tip('默认综合系数来自教材算例。按本段轴肩圆角、键槽、配合、尺寸和表面状态复核后再采用。')+
 reveal('整机疲劳条件',field('fatigueMode','疲劳计算')+field('fatigueTarget','目标安全系数')+field('meanShear','平均剪应力系数 φτ')+
 tip('选择参与校核后，固定参数求解也将排除疲劳系数不足的方案。'),'stressPolicy');
 return '<details id="sectionReview" data-keep="sectionCheck'+j+'"><summary>第 '+(i+1)+' 段截面校核　'+(r.mat?'S = '+safety(q.sf):f(q.eq)+' MPa')+'</summary>'+
 kv('校核位置',spot)+kv('弯矩上界 / 扭矩',f(q.M)+' / '+f(q.T),'N·m')+
 kv('弯曲 / 扭转应力',f(q.b)+' / '+f(q.t),'MPa')+kv('本段最大等效应力',f(q.staticMax),'MPa')+
 factors+tip('按圆实轴名义截面，计入轴向力的力偶，不计直接轴向正应力。按各力弯矩幅值相加。')+'</details>';
}
function segmentEditor(j){
 const opened=bench.sectionShaft===j&&planeAxis||solo==='seat'+j;
 const a=c.axes[j];
 return '<div class="shaftDuty">'+f(a.rpm)+' r/min<span>'+f(a.t)+' N·m</span></div><details id="shaftSection"'+(opened?' open':'')+'><summary data-do="locate:'+j+'">轴段长度<span class="openCut">剖开这根轴</span><span class="closeCut">收起</span></summary>'+
 segmentFields(j,selectedSegment(j))+'</details>'+criticalLink(j);
}
function openSection(j,key=false){
 if(!has('s'+j))return toast('请先装入对应轴');
 const withParts=bench.sectionShaft!==j&&solo!=='seat'+j||bench.withShaftParts;
 active='s'+j;tab='params';
 locate(j,key,withParts);
 tree();editor();$('editor').scrollTop=0;
 if(window.innerWidth<=860)$('shaftSection').scrollIntoView({block:'nearest'});
}
function markSection(j){
 const target='segment:'+j+','+selectedSegment(j),r=Review.assess(s,c,j);
 for(const b of document.querySelectorAll('.shaftMarks button')){
   b.classList.toggle('current',b.dataset.do===target);
   b.classList.toggle('weak',!!r.mat&&b.dataset.do==='segment:'+j+','+r.critical);
 }
}
function segmentFields(j,i){
 const rows=shaftRows(j),r=rows[i],a=c.axes[j],gap=s['relief'+j];
 const hint=r.kind==='reach'?'轴伸按轴承外端面至轴端计。':r.kind==='nose'||r.kind==='over'?'同步调整悬臂力点。':r.kind?'保持其余轴段长度，联动跨距和轮位。':'宽度由 '+a.b.id+' 决定。';
 const related=r.key&&r.kind!=='reach'?(r.key==='hubWidth'?'同步调整蜗轮轮毂宽。':r.key==='wormLength'?'':'同步调整该级齿宽。'):'';
 const seat=solo==='seat'+j,along=!seat&&(planeAxis==='x'||planeAxis==='z');
 return '<section id="sectionFields"><div class="shaftViews">'+
 btn('axial:'+j,'轴向定位','',!seat&&!along?'on':'','查看轴向定位')+
 btn('keyCut:'+j,'沿键槽剖切','',along?'on':'')+btn('seat:'+j,'轴与键','',seat?'on':'','单独观察轴和键')+'</div>'+
 (seat?'':'<label class="showParts"><input type="checkbox" id="shaftParts" '+(bench.withShaftParts?'checked':'')+'>显示轴上其他零件</label>')+
 '<div class="segmentNav" aria-label="选择轴段">'+
 rows.map((q,k)=>btn('segment:'+j+','+k,k+1,'',i===k?'on':'',q.name)).join('')+'</div>'+
 kv('第 '+(i+1)+' 段　'+r.name,'Ø'+f(r.d,2),'mm')+
 (r.kind?'<div class="lengthEdit"><label>段长 mm <input id="segmentLength" type="number" min="0.001" step="0.001" value="'+(+r.l.toFixed(3))+'"></label>'+btn('length:'+j+','+i,'应用','','on')+'</div>':kv('标准宽度',f(r.l,3),'mm')+btn('part:b'+j,'改选轴承','','link'))+
 tip(hint+related+(r.name.includes('套')&&gap?'轴段含轮座退让量 '+f(gap)+' mm。':'')+'剖面只示意装配关系。')+
 kv('支点跨距',f(a.span||s.span,3),'mm')+kv('最短轴承寿命',f(a.life,0),'h',a.life<s.hours)+sectionReview(j,i)+
 (c.issues.length?btn('tab:check','查看 '+c.issues.length+' 项校核提示','','link'):'')+'</section>';
}
function showSection(j,i){
 segmentSelection.set(s.mode+'-'+j,i);
 if(solo==='seat'+j){openSection(j);return}
 active='s'+j;tab='params';tree();editor();
 markSection(j);
 $('shaftSection').scrollIntoView({block:'nearest'});
}
function saveSection(j,i){
 const el=$('segmentLength');
 if(!el.checkValidity()||!el.value)return toast('请输入正数，最多三位小数');
 try{
   const patch=editSection(j,i,el.valueAsNumber);
   E.validate({...s,...patch});change(patch);showSection(j,i);
 }catch(e){toast(e.message)}
}
function modelBounds(s,c,j){
 if(c.dual&&c.right)return [
   [-378.26,-278.26,-258.26,-156.26,-139.26,-119.26,-71.26],
   [-101.5,-81.5,-46.5,11.5,25.5,50.5,70.5,88.5],
   [-91.5,-65.5,-50.5,17.5,68.5,89,203.5]][j-1];
 const single=!c.dual&&!c.worm,H=single?s.span/2:c.worm?(j===1?32+2.5*s.z2:74):90;
 const b=c.axes[j].b.B/2,h=H-b,t=H+b;
 const inner=single?[s.offset-s.w/2,s.offset+s.w/2]:c.worm?(j===1?[-52,52]:[-27,26.2]):
   j===1?[-51.2,-18]:j===2?[-51.2,-18,14,55.2]:[14,55.2];
 return [...(j===1?[-H-(single?76:74.5)]:[]),-t,-h,...inner,h,t,...(j===c.axes.length-1?[H+(single?76:74.5)]:[])];
}
function segmentOverlay(host){
 const strip=document.createElement('div');strip.className='shaftMarks';host.append(strip);
 let previous='';
 return (s,c,j,o,camera,axis,width,height)=>{
   const along=c.worm&&j===2||c.dual&&c.right&&j===1?'x':'z';
   if(!j||!o?.visible||!axis||axis===along||width<280||height<280){strip.hidden=true;return}
   const at=o.userData.axisOrigin||o.position;
   const points=modelBounds(s,c,j).map(n=>{
     const p=at.clone();p[along]=n;p.project(camera);
     return [(1+p.x)*width/2,(1-p.y)*height/2];
   });
   const dx=Math.abs(points[0][0]-points.at(-1)[0]),dy=Math.abs(points[0][1]-points.at(-1)[1]),dir=dy>dx?1:0;
   strip.hidden=Math.max(dx,dy)<140||Math.min(dx,dy)>12;
   if(strip.hidden)return;
   const pos=points.map(p=>Math.round(p[dir])),hash=[s.mode,j,dir,width,height,Math.round(points[0][1-dir]),...pos].join(',');
   if(hash===previous)return;
   previous=hash;
   const size=dir?height:width,cross=dir?Math.round(width*.82):Math.max(80,Math.round(height*.18));
   const css=dir?'top':'left',names=shaftRows(j);
   strip.classList.toggle('vertical',!!dir);strip.style[dir?'left':'top']=cross+'px';strip.style[css]='0px';
   strip.style.setProperty('--reach',Math.max(18,Math.round((cross-points[0][1-dir])*(dir?1:-1)))+'px');
   const ticks=pos.map(v=>'<i style="'+css+':'+v+'px"></i>').join('');
   const step=Math.sign(pos.at(-1)-pos[0]);
   let last=-Infinity;
   const marks=pos.slice(1).map((v,k)=>{
     const mid=(pos[k]+v)/2;
     if(mid<14||mid>size-14)return '';
     const center=Math.max(step*mid,last+27);last=center;
     return '<button data-do="segment:'+j+','+k+'" title="'+names[k].name+'" style="'+css+':'+step*center+'px">'+(k+1)+'</button>';
   }).join('');
   strip.innerHTML=ticks+marks;markSection(j);
 };
}
