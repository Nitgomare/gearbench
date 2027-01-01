# 工作区模块路径

- 齿研台/ 为当前教学产品源码，入口 index.html。engine.js 负责一级，dual.js 负责二级，worm.js 负责蜗杆传动。scene.js 负责显示、剖切和通用几何，machines.js 负责二级装配，training.js 负责阶梯轴、支承与蜗杆总装，slots.js 负责键槽。lib/ 是离线依赖与总装网格，搜索时跳过。
- plan.js 负责任务、轴段和选型表，design.js 负责输入传动、效率和校核，design-ui.js 负责课程设计侧栏与报告，manual.js 负责零件手册、设计步骤和分段草图，transmission.js 负责电动机和输入传动几何。
- solver.js 负责固定条件搜索、排序和复算，sections.js 负责轴段投影、定位说明和段长联动。review.js 负责轴段尺寸、疲劳、啮合及邻轴间隙，gear-export.js 负责圆柱齿轮 DXF 和 STL。
- app.js 与 dual-ui.js 负责交互和导出，analysis.js 负责受力图与对比，course.js 负责一级知识卡，style.css 负责样式。
- 齿研台-交付版/ 包含生成的单文件、独立维护的教师手册和课堂案例。验收/ 为测试与打包工具，截图和导出文件在验收/结果/。历史版本/ 存放旧版压缩包。构建与交付见 HANDOFF.md。
- 原始模型/ 存放一级齿轮减速器、减速器.HTML 和总装图.HTML，旧课件在机械设计/，会议资料在会议/。本地归档/ 存放学习库压缩包和验收副本。这些资料仅供本地查阅。
- 设计资料/ 为本地教材与三本参考书，入口为查阅指南.html。按需查阅，不随产品分发。教材目录联接见 HANDOFF.md。
- README.md 是公开入口。docs/ 存放产品截图。
