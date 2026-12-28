// 课堂对照用临时副本，应用修改后才进入设计历史。
let baseline=null,trialOffset=0;
function compareCases(){
 const ref=baseline&&!Dual.is(baseline.mode)?baseline:E.initial(),before=E.compute(ref);
 const rows=[
  ['输入功率','kW',ref.power,s.power],['输入转速','r/min',ref.rpm,s.rpm],
  ['总效率','%',before.efficiency*100,c.efficiency*100],['总传动比','',before.total,c.total],['中心距','mm',before.a,c.a],
  ['输出转速','r/min',before.n,c.n],['输出转矩','N·m',before.outputT,c.outputT],
  ['圆周力','N',before.ft,c.ft],['输入轴左支承上界','N',before.axes[1].Ra,c.axes[1].Ra],['输入轴右支承上界','N',before.axes[1].Rb,c.axes[1].Rb],
  ['主动轮齿根应力','MPa',before.axes[1].lewis,c.axes[1].lewis],
  ['输出轴扭转应力','MPa',before.axes[2].tau,c.axes[2].tau],
  ['输出键挤压应力','MPa',before.axes[2].pressure,c.axes[2].pressure],
  ['输入侧较短寿命','h',before.axes[1].life,c.axes[1].life],
  ['输出侧较短寿命','h',before.axes[2].life,c.axes[2].life]
 ];
 const gear=x=>x.z1+' / '+x.z2+' 齿，模数 '+x.m1+' / '+x.m2;
 const details=rows.map(([label,u,a,b])=>[label+(u?' ('+u+')':''),f(a),f(b),Math.abs(b-a)<1e-7?'—':'<b class="note">'+(b>a?'+':'')+f(b-a)+'</b>']);
 dialog('compare','方案对比','<p>基准为'+(ref===baseline?'本次标记的方案':'初始整机示例')+'。可标记当前方案，改动一个参数后再查看差值。</p>'+
 table(['设计量','基准方案','当前方案','变化'],[['齿轮副',gear(ref),gear(s),''],...details,['装配问题',before.stop,c.stop,''],['校核警告',before.warn,c.warn,'']])+
 '<p class="micro">仅比较已选规格的理论值。基准只在当前窗口保留，刷新后回到整机示例。</p>',
 btn('clearRef','恢复示例基准','','line')+btn('markRef','将当前方案设为基准','record','primary'));
}
function reactions(){
 const a=E.compute({...s,offset:trialOffset}),L=s.span,u=L/2+trialOffset,R=L-u,F=a.left+a.right,M=a.left*u/1000;
 const x0=72,x1=528,x=x0+(x1-x0)*u/L,peak=300-76*4*u*R/(L*L);
 const text=(x,y,t,color='#354760')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'">'+t+'</text>';
 const arrow=(x,y1,y2,col)=>'<path stroke="'+col+'" stroke-width="2.4" fill="none" d="M'+x+' '+y1+'V'+y2+'m-5 '+(y1>y2?8:-8)+' 5 '+(y1>y2?-8:8)+' 5 '+(y1>y2?8:-8)+'"/>';
 return '<svg class="diagram" viewBox="0 0 600 350" role="img" aria-label="齿轮集中载荷、两支点反力和弯矩图"><g text-anchor="middle" font-size="14">'+
 '<rect x="38" y="80" width="524" height="16" fill="#a3b6cc" rx="2"/><rect x="'+(x-13)+'" y="58" width="26" height="60" rx="3" fill="#d18b31"/>'+
 '<path d="M58 116l14-20 14 20ZM514 116l14-20 14 20Z" fill="#51667e"/>'+
 '<path d="M49 120h46m410 0h46" stroke="#51667e" stroke-width="2"/>'+
 text(x,20,'载荷 '+f(F,1)+' N','#ab541a')+arrow(x,27,56,'#b65c1b')+
 [0,1].map((i)=>{const X=i?x1:x0,p=i?a.right:a.left;return arrow(X,133+64*p/F,123,'#2464c2')+text(X,210,f(p,1)+' N','#1852a6')+text(X,69,i?'正向支点':'负向支点')}).join('')+
 text((x+x0)/2,147,f(u)+' mm')+text((x+x1)/2,147,f(R)+' mm')+
 '<path d="M72 300L'+x+' '+peak+' 528 300Z" fill="#dceaff" stroke="#2560b8" stroke-width="2"/><path d="M'+x+' 120V300" stroke="#68798c" stroke-dasharray="4 4"/>'+
 text(x,peak-10,'最大弯矩 '+f(M)+' N·m')+text(300,329,'合成弯矩图')+'</g></svg>'+
 '<div class="eq">输入侧轴承寿命 '+f(a.axes[1].life,0)+' h　输出侧轴承寿命 '+f(a.axes[2].life,0)+' h</div>'+
 (a.issues.some(i=>i.title.includes('轴向空间'))?'<p class="stop">轴向空间不足。请减小偏移或增大支点跨距。</p>':'');
}
function loadDiagram(){
 trialOffset=s.offset;
 dialog('load','支点反力与弯矩','<div id="reaction">'+reactions()+'</div>'+
 '<label class="row">齿轮偏移<input type="range" id="trial" style="flex:1;width:auto" min="-25" max="25" step="0.5" value="'+trialOffset+'"><b id="trialValue">'+trialOffset+' mm</b></label>'+
 '<p class="muted">图中单列齿轮载荷，寿命另计输入端压轴力。将两根轴的直齿轮一起移动，观察两端反力和较短基本额定寿命。正方向朝输出轴伸端。</p>',
 btn('diagram','分度圆图','diagram','line')+btn('applyOffset','应用到模型','ok','primary'));
 $('trial').oninput=e=>{trialOffset=Number(e.target.value);$('trialValue').textContent=trialOffset+' mm';$('reaction').innerHTML=reactions()};
}
function bearingCatalog(){
 const b=E.bearings;
 dialog('catalog','标准件选型表','<p>选择安装工位即可替换轴承组。内径与轴颈不匹配时，装配检查会标记对应位置。</p>'+
 '<p class="micro">当前输入轴颈 Ø'+s.d1+' mm，输出轴颈 Ø'+s.d2+' mm。蓝色按钮表示孔径匹配。</p>'+
 table(['型号','内径 × 外径 × 宽 mm','C / kN','装到输入轴','装到输出轴'],b.map(x=>[x.id,[x.d,x.D,x.B].join(' × '),x.C,...[1,2].map(j=>btn('stock:'+j+':'+x.id, x.d===s['d'+j]?'匹配':'试装','',x.d===s['d'+j]?'on':'line'))]))+
 '<h3>平键参考截面</h3>'+table(['轮座直径范围 mm','键宽 × 键高 mm'],E.keys.map((k,i)=>[['22 < D ≤ 30','30 < D ≤ 38','38 < D ≤ 44','44 < D ≤ 50'][i],k.join(' × ')])));
}
