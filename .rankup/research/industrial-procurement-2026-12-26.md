# 工业电气采购扩词 · 2026-12-26
## 已否决对照
rejected.md 与 decisions.md 无历史否决。延续 industrial-circuit-breakers-2026-12-26.md，按用户要求扩至 40 个候选词。
## 入口环节
- 范围：ToastDuck 现有英文商城，主线为工业断路器及相关电机控制产品。目标国家待确认。清单与问法按 ../keywords.md 编号关联。采购意图由型号、规格和目录用途推导，未经搜索日志证实。
- ① Google Trends：尝试以 US 作为试查市场，对 industrial circuit breakers 比较近 12 个月 gpts 基线，opencli 缺失，无有效样本。GSC 近 28 天 query/page 查询无 API 凭据。ABB circuit breaker 英文搜索建议未返回有效数据，联网自动审批服务返回 403。所有候选词的流量和趋势未知。
- ② 问法池：例如 “Where can I buy an ABB S202-C10?”（01）、“Which Schneider contactor has a 220V coil and a 9A rating?”（17）。为拟测问题，无真实首次回答和追问记录。
- ③ Google 与竞品：搜索结果、关键词难度、竞品排名和反查差集未知。未据此认定任何词竞争低。
- ④ 结论：SEO 有现有路径支撑，需求与竞争程度未知待补。GEO 未取得自然推荐证据。优先核验 A 组，不据此创建新页面。
## 目录证据
- 只取本地 .next/cache/fetch-cache 中 /store/products、/store/collections、/store/product-categories 的目录数据，按 handle 去重，有 5,208 个不同商品路径。与同一工作区 toastduck-company/src/config/store-links.json 交集为 3,385 个商品路径。两者均非实时库存。
- 逐条核对 40 个目标路径，商品 24 个，其中 22 个另有公司站 SKU 映射。3rv、3rt 依据商品名称和描述。11 个集合和 5 个分类依据本地商城对应目录。PLC 订货号为便于阅读加连字符，URL 保留原始 handle。
- 编号 01–08 为微型断路器，09–16 为塑壳断路器，17–24 为电机保护与接触器，25–35 为变频器，36–40 为 PLC 与伺服。见 [关键词清单](../keywords.md)。
## 验证方法
按 GSC 查询与页面导出近 28 天曝光、点击及国家，匹配品牌、型号和去掉连字符的订货号。优先复核有曝光且落到不匹配页面的词。再按实际市场查看趋势和搜索结果，并核对页面报价及交付条件。
