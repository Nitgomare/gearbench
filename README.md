# 齿研台 GearBench

面向本科机械设计课程的离线减速器教学沙盘。学生可以拆装零件、移动剖面、选配轴承和键，再根据校核结果修改方案。

**[下载 4.0 离线包](https://raw.githubusercontent.com/Nitgomare/gearbench/v4.0.0/齿研台-减速器教学沙盘-v4.0.zip)**　[版本记录](CHANGELOG.md)　[手动使用 Git 与团队协作](docs/手动使用Git.md)　[下载离线报告](https://raw.githubusercontent.com/Nitgomare/gearbench/main/docs/齿研台-Git手动操作指南与发布报告.html)

解压后用 Chrome 或 Edge 打开 `齿研台.html`。无需安装、联网或启动服务器。压缩包还附带一份教师手册和七个 JSON 课堂案例。

![下置蜗杆减速器传动链与课程设计界面](docs/下置蜗杆.png)

## 上手练习

| 机型 | 先试一件事 | 观察什么 |
| --- | --- | --- |
| 一级直齿 | 导入案例 02，逐项修复装配 | 轴颈、轴承内径和键如何配合 |
| 二级斜齿圆柱 | 选中间轴，在手册里点「沿键槽剖切」 | 轴环、左右套筒怎样限制两轮移动 |
| 锥齿与斜齿圆柱 | 案例 05 直联工况下，把中间轴短键由 14 mm 换成 22 mm | 有效工作长度和挤压应力的变化 |
| 下置蜗杆 | 案例 07 中将散热面积由 0.65 m² 改为 0.1 m² | 油温与散热警告 |

课程设计从工作机功率、转速或输送机工况出发，依次完成电机选择、传动比分配、传动件设计、轴系选配与复核。联轴器、带或链位于电机和减速器之间。方案可保存为 JSON，也可以导出报告。

## 从源码运行

```powershell
git clone https://github.com/Nitgomare/gearbench.git
cd gearbench
Start-Process ".\齿研台\index.html"
```

源码入口为 [齿研台/index.html](齿研台/index.html)。在仓库根目录用 Node.js 和 Python 3 验证并生成单文件。构建会更新交付目录和本版压缩包。

```powershell
node 验收/core.test.js
node 验收/dual.test.js
node 验收/design.test.js
node 验收/course.test.js
python 验收/build.py
```

浏览器验收另需 Python Playwright 和本机 Chrome、Edge。命令见 [维护说明](HANDOFF.md)。普通运行和构建不需要原始 CAD 文件或教材。

## 使用范围与来源

轴系按典型结构示意，部分尺寸保持固定。计算按当前选型试算，部分载荷和轴承数据为课堂假设。请用教师手册核对计算范围，勿将结果直接用于制造。

- 本项目原创代码采用 [MIT 许可证](LICENSE)。
- Three.js 保留[原作者的许可声明](齿研台/lib/THREE-LICENSE.txt)。
- `齿研台/lib/reference.js` 是从原总装图提取的三角网格。项目的 MIT 授权不涵盖该模型及其嵌入副本。单独使用或分发该模型前请核实相应授权。
- 教学参考包括《机械设计》第十版、王军等和徐起贺等的课程设计指导书以及《机械设计手册》减速器和变速器分册。仓库不含书籍原件。
