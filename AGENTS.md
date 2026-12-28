# 工作区模块路径

- 齿研台/ 为当前教学产品源码，入口 index.html。engine.js 负责一级，dual.js 负责二级，scene.js 负责显示和通用几何，machines.js 负责二级机型装配，slots.js 负责键槽。lib/ 是离线依赖与总装网格，搜索时跳过。
- design.js 负责输入传动、效率和校核，design-ui.js 负责课程设计侧栏与报告，transmission.js 负责电动机和输入传动几何。
- app.js 与 dual-ui.js 负责交互和导出，analysis.js 负责受力图与对比，course.js 负责一级知识卡，style.css 负责样式。
- 齿研台-交付版/ 包含生成的单文件、独立维护的教师手册和课堂案例。验收/ 为测试与打包工具。构建与回退见 HANDOFF.md。
- 原始模型在一级齿轮减速器/、减速器.HTML 和总装图.HTML，旧课件在机械设计/，会议资料在会议/。这些资料均不纳入本地产品仓库。
