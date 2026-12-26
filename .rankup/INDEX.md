# ToastDuck 项目索引
- 项目：toastduck-web | 最近更新：2026-12-26T19:13:35.4751893+08:00
- 当前阶段：段 5 已上线补验，工作区修复未发布 | 上一个完成的关卡：待确认
- 下一步动作：核对线上 robots.txt 和子地图 | 当前阻塞：联网自动审批 403，GSC 凭据不可用
## 接力
- 写入时间：2026-12-26T19:13:35.4767332+08:00
- 正在做的任务：P0 与 P1 本地修复及回归完成，线上验证待执行。
- 本次限制：未提交、未部署，未改边缘配置。
- 本轮已完成：GA4 与地图代码修复，10 项测试通过，证据见 audit.md 修复回归。
- 下一条要执行的动作：获得联网权限后执行 node .rankup/scripts/check-public.mjs，对照线上及源站配置，逐份核实 XML、商品与爬虫规则。
- 仍在运行的后台任务：无
- 未提交的改动：toastduck-web 的 package.json、scripts/rankup.test.cjs、src 下分析组件与地图逻辑、.rankup/。
- 已知坑：TypeScript 仍有历史错误，ESLint 插件兼容问题见 audit.md。
## 项目概要
电气元件商城，测试身份待确认。
## 推荐读取顺序 / 文件状态 / 最近变化
2026-12-26 先读 plan.md 和 audit.md。仓库根运行 node --test scripts/rankup.test.cjs，原金额复现脚本为 .rankup/scripts/check-purchase.cjs。
