"""构建单文件和离线交付压缩包。保留源文件及已有工作目录。"""
from pathlib import Path
import json, re, subprocess, zipfile, hashlib, base64
from html import escape
root=Path(__file__).resolve().parents[1]
source=root/'齿研台'
out=root/'齿研台-交付版'
out.mkdir(exist_ok=True)
(out/'课堂案例').mkdir(exist_ok=True)
def read(name):return (source/name).read_text('utf-8').strip()
# Each embedded script is hash-authorized. No network resources or remote scripts.
hashes=[]
def js(match):
    code=read(match.group(1)).replace('</script>','<\\/script>')
    digest=base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
    hashes.append("'sha256-"+digest+"'")
    return '<script>'+code+'</script>'
html=re.sub(r'<script src="([^"]+)"></script>',js,read('index.html'))
html=html.replace("script-src 'self' file:","script-src "+' '.join(hashes)).replace("default-src 'self' file: data: blob:","default-src 'none'; img-src data: blob:")
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
html=html.replace('</head>','<!--\n'+read('lib/THREE-LICENSE.txt')+'\n-->\n</head>')
(out/'齿研台.html').write_bytes(html.encode('utf-8'))
cases=json.loads(subprocess.check_output(['node','-e',"""
const E=require('./engine.js');
let s=E.initial();
console.log(JSON.stringify([E.initial('task'),E.initial('fix'),{...s,power:7.5,offset:20,d2:25,b2:6005,k2:0},{...s,z1:25,z2:75,goal:480,fixed:true}]))
"""],cwd=source).decode('utf-8'))
for name,state in zip(['01 定轴距选配','02 四处装配错误','03 偏载与寿命','04 定轴距参考方案'],cases):
    (out/'课堂案例'/(name+'.json')).write_text(json.dumps(dict(version=1,state=state,note=''),ensure_ascii=False,indent=2),encoding='utf-8')
files=[out/'齿研台.html',out/'教师手册.html',*sorted((out/'课堂案例').glob('0[1-4] *.json'))]
if all(f.is_file() for f in files):
    with zipfile.ZipFile(root/'齿研台-一级减速器教学沙盘-v1.0.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
        for file in files:z.write(file,file.relative_to(out))
    print('Offline ZIP verified:',len(files))
print('Single page bytes:',len(html.encode('utf8')))

