// 分段按 A 到 B 排列。尺寸表来自设计参数，剖面投影使用各示意模型自己的边界。
function shaftRows(j){
 const a=c.axes[j],single=!c.dual&&!c.worm,mid=c.dual&&j===2,over=c.dual&&c.right&&j===1;
 const L=single?s.span:a.span,B=a.b.B,x=single?s.offset:a.where,H=(L-B)/2;
 const h=s['shoulder'+j]||3,gap=s['relief'+j]||0,rows=[];
 const add=(name,d,l,text,kind='',key='')=>rows.push({name,d,l,text,kind,key});
 const bearing=side=>add(side+' 端轴承段',a.d,B,'内圈装在轴颈上。外圈装入箱体座孔，由端盖止口或座孔挡肩限位。'+(a.b.roller?'两端相对安装，配合垫片调整游隙。':'需按支承方案留出热伸长余量。'));
 const left='套筒一端抵 A 端轴承内圈，另一端压住轮毂端面。检查套筒与轮毂端面有接触环带。';
 const right='套筒从轮毂端面接到 B 端轴承内圈。让轮毂端面略伸出轮座，防止套筒先顶到轴的台阶。';
 if(j===1)add('输入轴伸',over||c.worm?a.seat:a.d*.8,s.reachIn,'输入件装在轴伸上。外传动载荷的力臂随伸长量同步调整。','reach','reachIn');
 bearing('A');
 if(over){
   add('两支承间轴身',a.d+2*h,L-B,'轴身两端形成挡肩。调整跨距会改变支承反力。','body');
   bearing('B');
   add('挡油套段',a.d,x-L/2-B/2-s.width1/2+gap,'挡油套端面抵住小锥齿轮。改变此段长度会改变悬臂力点，需复核安装距。','over');
   add('悬伸轮座',a.seat,s.width1-gap,'小锥齿轮由内侧挡油套和外侧轴端挡板限位。挡板螺钉拧入轴端。','nose','width1');
 }else{
   const addGap=(side,len,sleeve=true)=>{
     const A=side==='A';
     add(side+(sleeve?' 侧套筒段':' 侧轴身及轴肩'),sleeve?a.d:a.seat+2*h,len,
       c.worm&&j===1?'隔套夹在螺纹段台阶与 '+side+' 端轴承内圈之间。':sleeve?(A?left:right):'靠轮毂的一端形成定位肩，另一端抵轴承内圈。检查圆角与配合件倒角，避免端面悬空。','space');
   };
   if(c.worm&&j===1){
     addGap('A',H+x-s.wormLength/2);
     add('螺纹段',c.d1-2.4*s.m1,s.wormLength,'蜗杆和轴制成一体。两端隔套把轴向力传到相应的轴承内圈。','where1','wormLength');
     addGap('B',H-x-s.wormLength/2);
   }else{
     const k=single?'w':c.worm?'hubWidth':j===3?'width2':'width1';
     const levels=[{x,k,at:single?'offset':'where'+j}];
     if(mid){
       levels.push({x:s.second,k:'width2',at:'second'});
       if(c.right)levels.reverse();
     }
     const first=levels[0],last=levels.at(-1);
     const sleeveA=!!(mid||c.dual&&(j===1||c.right)),sleeveB=mid||!sleeveA;
     addGap('A',H+first.x-s[first.k]/2+(sleeveA?gap:0),sleeveA);
     for(const [i,u] of levels.entries()){
       if(i)add('中部轴环',a.seat+2*h,last.x-first.x-(s.width1+s.width2)/2,
          '轴环两侧分别抵住两个轮毂的内端面。两轮从相反方向装入，外端各用套筒限位。','space');
       const name=mid?(u.k==='width2'?'低速小斜齿轮座':c.right?'大锥齿轮座':'高速大轮座'):c.worm?'蜗轮轮座':'齿轮轮座';
       add(name,a.seat,s[u.k]-gap,'轮毂由 '+(i||!sleeveA?'A 侧'+(mid?'轴环':'轴肩')+'和 B 侧套筒':'A 侧套筒和 B 侧'+(mid?'轴环':'轴肩'))+'限位。平键的两侧面传递转矩。',u.at,u.k);
     }
     addGap('B',H-last.x-s[last.k]/2+(sleeveB?gap:0),sleeveB);
   }
   bearing('B');
 }
 if(j===c.axes.length-1)add('输出轴伸',c.worm?36:c.dual&&c.right?44:a.d*.8,s.reachOut,'轴伸穿过透盖与密封件。外接件还要核对轮毂长度及轴端紧固方式。','reach','reachOut');
 return rows;
}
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
function segmentEditor(j){
 const opened=bench.sectionShaft===j&&planeAxis||solo==='seat'+j;
 const a=c.axes[j];
 return '<div class="shaftDuty">'+f(a.rpm)+' r/min<span>'+f(a.t)+' N·m</span></div><details id="shaftSection"'+(opened?' open':'')+'><summary data-do="locate:'+j+'">轴段长度<span class="openCut">剖开这根轴</span><span class="closeCut">收起</span></summary>'+
 segmentFields(j,selectedSegment(j))+'</details>';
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
 const target='segment:'+j+','+selectedSegment(j);
 for(const b of document.querySelectorAll('.shaftMarks button'))b.classList.toggle('current',b.dataset.do===target);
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
 kv('支点跨距',f(a.span||s.span,3),'mm')+kv('最短轴承寿命',f(a.life,0),'h',a.life<s.hours)+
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
