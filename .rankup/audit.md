# 2026-12-26 初始化观察
公开 robots.txt 对 GPTBot、ClaudeBot、Baiduspider 等分别声明 Disallow: /。本地 d417f30 的 src/app/robots.ts 仅对通用爬虫限制后台、账户、交易等路径。应核对线上版本与边缘服务追加规则，来源待确认。训练爬虫受限不能直接推断搜索结果不可见。未逐个模拟爬虫或验证后台。
## 2026-12-26 Rankup check · d417f30
初始审计不足 500 字节，触发扩展检查。本轮为局部核验，未完成全站审计。review.mjs 报 11 项中 8 项存在证据文件，仅表示文件存在。
### 订单分析
从仓库根运行 node .rankup/scripts/check-purchase.cjs。单件 USD 123.45，无税费、折扣或运费。使用本地 TypeScript 和模拟 gtag，未向平台发送数据。实际 purchase.value 为 1.2345，items[0].price 为 123，预期均为 123.45。src/lib/analytics.ts 第 24–26、111–121 行分别取整和除以 100。订单摘要直接格式化原金额（src/modules/order/components/order-summary/index.tsx 第 10–17、53 行）。这是分析事件问题，未发现由此改变支付金额的证据。
确认页调用 PurchaseAnalytics。若 gtag 尚未加载，analytics.ts 第 105 行提前返回，src/modules/order/components/purchase-analytics/index.tsx 第 20–22 行仍置为已追踪，本次挂载可能漏报。生产发生率未知。
### 抓取与公开页面
src/app/sitemap/[countryCode]/route.ts 第 254–262 行在异常时返回空 XML，默认 200。第 143、154 行集合与分类各限 100，是否超限未知。初始化时实测见 baseline.md。公开源码未命中 coming soon 或 under construction，未完成渲染及逐入口检查。
### 覆盖限制
自动审批服务返回 403，未执行子地图和商品页联网抽查。scripts/check-public.mjs 仅通过语法核验。未见本仓库 Workers 配置，Cloudflare 用量、循环与费用未核验。GSC API 未找到凭据，当前命令环境无 opencli 和 gefei，PageSpeed 仅生成计划。真实收录、速度、流量、竞争规模及 AI 推荐情况均未知。版本远端检查失败，沿用 5.1.5。
## 2026-12-26 P0 / P1 修复回归（本地工作区，未部署）
- GA4 使用交易币种和 Medusa 原金额，事件 value 采用折后商品净额，税和不含税运费各自独立。gtag 初始化前的事件按指数退避最多等待约 25.5 秒，同一确认页重复执行 effect 时按订单 ID 去重。未修改支付或订单计算。真实后台接收待核。
- 索引和各国家路由共用 src/lib/sitemap.ts，按实际批量推进到 count。区域为空、缺页、上游报错返回 503、no-store 与 Retry-After 300，未知国家 404。取消强制静态生成，数据按小时重新验证。商品详情仍只进 cn。
- 从仓库根运行 node --test scripts/rankup.test.cjs，10/10 通过。另跑 node .rankup/scripts/check-purchase.cjs 得到 123.45 与 123.45。模拟 SDK 分页 137 条、单批上限 60 条，未重复或漏掉末页。另以实际 Medusa SDK 加模拟 fetch 输出索引与 11 份子地图，经 PowerShell XML 解析全部有效。模拟国家不代表线上名单。
- 与 d417f30 对比，TypeScript 诊断 75 → 70，消除 5 条，无新增。Prettier 和 git diff --check 通过。ESLint 8.10.0 与 Next 插件 15.0.3 上下文 API 不兼容，标准调用失败。仅在检查进程中补齐上下文接口后，6 个改动代码和测试文件通过，未改依赖。
- src/app/robots.ts 的通配规则允许公开页，限制账户、交易、API 和后台。仓库无可核实的边缘规则，保留现有策略。沙箱无法连接，自动审批服务返回 403 导致联网核验脚本未执行。尚未确认线上限制来源、11 份真实子地图、GSC 或 GA4 后台状态。

## 2026-12-26 20:47 +08:00 复查 · 01ec8f3
- node --test scripts/rankup.test.cjs 复跑 10/10 通过，node .rankup/scripts/check-purchase.cjs 得到 123.45 与 123.45。git diff d417f30..HEAD --check 通过。源码和公开文本未命中 coming soon、under construction、正在建设、敬请期待，未检查线上渲染。
- 本地提交与跟踪引用见 releases.md。初始化时的线上 HTTP 记录不能证明当前修复已上线。
- review.mjs 发现 11 项中 9 项存在证据文件，尚缺 AI 代理就绪度基线和 Google/Bing 地图提交凭据。不能据此判断另外 9 项已验收或地图未提交。
- 沙箱无法连接站点，自动审批服务返回 HTTP 403，未放行 check-public.mjs。GSC 只读查询缺凭据，Rankup 远端版本检查失败，沿用 5.1.5。

## 2026-12-26 关键词应用 · 本地工作区
按 toastduck-keywords-2026-12-26.csv 核对 24 个商品、11 个集合、5 个分类。src/lib/util/catalog-seo.ts 保存英文名称和采购说明，价格来自 Medusa。标题、页面摘要、H1、社交预览、面包屑、商品与列表结构化数据已接入。价格提示取决于报价状态。未改变 URL 或创建额外页面。
- node --test scripts/rankup.test.cjs 共 11 项通过。测试使用模拟 Medusa 响应、真实页面元数据函数和 React 服务端组件，逐行比对关键词、可见正文、标题去重、结构化名称、区域链接、分页与无报价回退。保留原有的 GA4 与地图检查。
- Next SWC 转换 11 个源码文件通过。TypeScript 对比 01ec8f3，前后均 70 条诊断，未新增。ESLint 使用前述进程内兼容适配后检查 12 个文件通过。write 文案检查无硬性问题。未跑完整生产构建，未联网核实实时商品、索引或排名。
- 核对表 toastduck-seo-pages-2026-12-26.csv 采用首页码和根布局标题模板；生产部署后优先核对 A 组产品售价、型号与选型说明，再按实际地区跟踪曝光、点击。

## 2026-12-26 GSC 导出复核与本地修复
详见 [索引覆盖排查](reports/gsc-indexing-2026-12-26.md) 和本地 reports/gsc-coverage-2026-12-26.csv。两个导出包含 1,962 个不同网址。已修复分页稳定性、人民币价目表规范地址、目录分页链接、临时故障误判和部分可验证旧地址。自动审批服务 403 阻止本轮公开站点回读，GSC 缺 API 凭据。未部署、未提交地图或操作 GSC。
