"""从原始 eDrawings 的本地副本读取三角面片，按 0.02 mm 定点存储。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,struct,json
root=Path(__file__).resolve().parents[1]
view=root/'原始模型'/'总装图.HTML'
if not view.exists():
 view=root/'总装图.HTML'  # 兼容旧工作区
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 pg=b.new_page(offline=True)
 pg.add_init_script("""document.addEventListener('DOMContentLoaded', () => {
   window.jQuery(document).on('edw:ModelLoaded', (_, viewer) => {
     window.assemblyViewer = viewer;
   });
 });""")
 pg.goto(view.as_uri())
 pg.wait_for_function('window.assemblyViewer')
 pg.wait_for_timeout(600)
 data=pg.evaluate("""async()=>{
 let viewer=window.assemblyViewer.getModel(),m=viewer.getHCModel(),out={};
 for(const n of viewer.getActiveModelView().Hierarchy.getChildren()[0].getChildren()){
   const id=n.HOOPSID,body=m.getNodeChildren(id)[0],f=(await m.getNodeMeshData(body)).faces;
   const M=m.getNodeNetMatrix(body).m, it=f.iterate(), positions=[],indices=[],dict=new Map();
   while(!it.done()){
    const {position:[x,y,z],normal:[a,b,c]}=it.next(),v=[];
    for(let i=0;i<3;i++)v.push(Math.round(((M[i]*x+M[i+4]*y+M[i+8]*z+M[i+12])*1000+[78,-180,0][i])*50));
    for(let i=0;i<3;i++)v.push(Math.round((M[i]*a+M[i+4]*b+M[i+8]*c)*127));
    const key=v.join(',');
    if(!dict.has(key)){dict.set(key,dict.size);positions.push(v)}
    indices.push(dict.get(key));
   }
   out[id]=[positions,indices];
 }
 return out;
}""")
 b.close()
assert len(data)==91
record={}
for k,(pts,ids) in data.items():
 assert len(pts)<65536 and len(ids)%3==0
 buf=b''.join(struct.pack('<hhhbbb',*map(int,row)) for row in pts)+struct.pack('<%dH'%len(ids),*ids)
 record[k]=[len(pts),base64.b64encode(buf).decode()]
 if k in ('147','153','159','165','15','21','33','39','45','51','519','525','531','537','543','87','93','105','495','501','507','513'):
  print(k,[(min(col)/50,max(col)/50) for col in list(zip(*pts))[:3]])
(root/'齿研台/lib/reference.js').write_text('const ReferenceMeshes='+json.dumps(record)+';',encoding='ascii')
print(len(json.dumps(record)))


