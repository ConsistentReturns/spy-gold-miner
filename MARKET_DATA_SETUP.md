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
