# 美股投资游戏：实时行情接入说明

## 当前实现
- 前端模拟账户：初始虚拟资金 100,000 美元。
- 自选列表、持仓、交易记录、买卖逻辑及浏览器本地存档。
- 不连接真实券商；买卖只更新虚拟账户。
- 没有行情后台时不显示假价格、不允许下单。

## 行情服务要求
本项目部署在公开 GitHub Pages。行情 API 密钥不得写入 HTML/JavaScript，也不得提交到 Git 仓库。
正式上线需要一个安全的服务端代理，并确认供应商合同允许在公开网站向访客展示实时行情。

优先评估全市场 SIP 行情源（例如 Massive 的商业/Business 方案）。需要确认：
1. NYSE、Nasdaq、Cboe、IEX、MEMX 等市场及 SIP 综合数据覆盖；
2. 实时交易与 NBBO 报价权限；
3. 面向公开网站访客展示行情的再分发/展示授权；
4. WebSocket 并发、请求额度、服务等级、费用和超额规则；
5. ETF、IPO、停牌、退市证券和公司行动的覆盖。

## 前端需要的服务端 API 契约

### GET /api/market/status
成功返回示例：
```json
{"provider":"Massive SIP","feed":"sip","fullMarket":true,"coverage":"US consolidated SIP","asOf":"2026-12-29T14:30:00Z"}
```
只有确认全市场 SIP 实时授权后，才能返回 `feed=sip` 和 `fullMarket=true`。

### GET /api/market/quotes?symbols=SPY,AAPL
返回示例：
```json
{"quotes":[{"symbol":"SPY","price":600.12,"changePct":0.32,"timestamp":"2026-12-29T14:30:00Z"}]}
```
时间戳必须是行情时间（ISO 8601），不能用服务器当前时间伪装行情时间。

## 安全与可靠性
- API Key 只放服务端 Secret 环境变量。
- 服务端限制请求频率、校验股票代码、缓存短时行情并监控供应商连接。
- 数据断流、报价过期（前端 120 秒）或供应商状态异常时，前端必须禁用下单。
- 不允许将 IEX 单一交易所行情标记成全市场 SIP。
- 公开展示前先取得供应商书面授权并确认费用。

## 当前供应商比较（2026-12-29 核查）

### Massive
- Stocks Advanced：$199/月，实时行情、100% 美股市场覆盖，但属于个人/非专业用途；不能把行情展示给公开网站访客。
- Stocks Business：官网当前显示 $2,499/月，包含实时 FMV（公平市值估算）和 EOD SIP；基础 Business 并不包含盘中实时逐笔成交和实时报价。
- Full Market 扩展：官网当前显示另加 $1,999/月，才提供所有美国交易所的实时 trades 和 quotes。按公开标价简单相加约 $4,498/月，最终以供应商书面报价、授权和税费为准。
- 如果目标是公开网站展示“全市场实时逐笔成交/报价”，这是目前资料中最明确的候选方案，但成本很高。

### Twelve Data
- Business Venture 页面显示起价 $149/月，并提供实时美国股票数据和外部展示权限；但其美国默认实时数据来自无需额外交易所许可的场所，合计约占美国市场成交量 5%。
- 100% 全市场实时数据需要联系销售并确认额外授权/报价；普通套餐不能直接等同全市场 SIP。
- 网站显示行情和进一步转发/再分发的授权范围需在合同中逐条确认。

### 结论
不能只按月费选最便宜的供应商。用户要求优先覆盖与可靠性，因此必须拿到“100% 全市场实时数据 + 面向公开网页访客展示”的书面授权和服务说明后，才接入生产环境。当前不自动购买任何套餐，也不把个人用途套餐用于公开展示。


## 双行情模式前端契约（2026-12-29）

前端提供两个模式，并通过 `mode` 参数请求行情服务：

- `GET /api/market/status?mode=eod`：必须返回 `feed:"eod"`、`fullMarket:true`，表示供应商授权覆盖范围内的美国市场日终数据。
- `GET /api/market/status?mode=iex`：必须返回 `feed:"iex"`，且不得返回 `fullMarket:true`，以免把 IEX 单一交易所误标成全市场。
- `GET /api/market/quotes?mode=eod&symbols=SPY,AAPL`
- `GET /api/market/quotes?mode=iex&symbols=SPY,AAPL`

报价仍使用供应商实际行情时间戳。前端日终模式最多接受 5 天内的报价（跨周末/节假日留出余量）；IEX 模式最多接受 120 秒内的报价。前端每 5 分钟刷新日终模式，每 15 秒刷新 IEX 模式。切换模式不会清空虚拟账户，但报价会重新获取。

**重要：目前仓库只完成双模式前端和接口契约，尚未部署 `/api/market` 服务端，也没有配置任何供应商 API Key。因此两个模式当前都会显示未连接，模拟买卖按钮保持禁用。** 公开网站启用行情前，仍需核实供应商对公开展示的授权；不因 API 免费就推定有公开展示权。


## 独立行情后台

已增加 `market-worker/` Cloudflare Workers 项目：
- `market-worker/src/index.js`：Alpaca IEX 最新成交 + Massive grouped daily EOD 的服务端代理。
- `market-worker/wrangler.toml`：Cloudflare 部署配置，公开展示开关默认关闭。
- `market-worker/README.md`：账号授权、密钥配置、部署及公开展示权限步骤。

前端通过 `window.STOCK_MARKET_API_BASE` 指向 Worker 的 `workers.dev` 域名。当前 HTML 留空，因此在 Worker 实际部署并配置域名之前，网页不会自动连上行情后台。Cloudflare Worker 的供应商 API Key 必须使用 Secrets 保存。

EOD 采用 Massive grouped daily endpoint，一次请求可取某交易日所有美国上市股票/ETF日线；默认不含 OTC。IEX 采用 Alpaca latest trades endpoint，明确指定 `feed=iex`。供应商文档：<https://massive.com/docs/rest/stocks/aggregates/daily-market-summary>；<https://docs.alpaca.markets/us/reference/stocklatesttrades-1>。
