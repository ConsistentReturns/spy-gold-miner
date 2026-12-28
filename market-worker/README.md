# 美股投资游戏行情后台部署（Cloudflare Workers）

## 当前状态
此目录提供独立行情代理 Worker。GitHub Pages 继续托管前端；Cloudflare Worker 保存供应商密钥并代理行情请求。代码不会把供应商密钥发送到浏览器。

**默认安全状态：两个公开展示开关均为 false。** 即使密钥已经配置，Worker 也会拒绝向公开网页返回行情，直到供应商书面确认允许公开展示并由维护者主动打开对应开关。

## 数据源与接口
- IEX：Alpaca 最新成交 API，明确使用 `feed=iex`，单一交易所成交，不代表全美市场。官方 API：`GET /v2/stocks/trades/latest?symbols=...`。
- EOD：Massive grouped daily aggregates，一次请求可取得指定交易日所有美国上市股票/ETF的日线；默认不包含 OTC。免费 Basic 的当日数据通常在美东时间 20:15 后可用，周末/节假日会回退到最近有数据的交易日。
- `GET /api/market/status?mode=iex|eod`
- `GET /api/market/quotes?mode=iex|eod&symbols=SPY,AAPL`

EOD 使用真实日线收盘价及供应商时间戳；IEX 使用真实最新成交价及成交时间戳。两种数据都不伪装成 SIP 全市场实时行情。

## 部署步骤（需要用户自己的 Cloudflare 账号）
1. 安装 Node.js LTS。
2. 在本目录执行 `npm install -g wrangler`。
3. 执行 `wrangler login`，在浏览器授权 Cloudflare。
4. 在 Cloudflare Worker secrets 中设置密钥（不会写入 Git）：
   - `wrangler secret put MASSIVE_API_KEY`
   - `wrangler secret put ALPACA_API_KEY`
   - `wrangler secret put ALPACA_API_SECRET`
5. 执行 `wrangler deploy`，记录输出的 `workers.dev` URL。
6. 在 Cloudflare Worker 的 Settings → Variables and Secrets 中确认：
   - `FRONTEND_ORIGIN=https://consistentreturns.github.io`
   - `ALLOW_PUBLIC_EOD_DISPLAY=false`
   - `ALLOW_PUBLIC_IEX_DISPLAY=false`
7. 在供应商确认公开网站展示权后，才把相应开关改为 `true` 并重新部署。
8. 把 Worker URL 填入前端的 `window.STOCK_MARKET_API_BASE` 配置，然后发布 GitHub Pages。

## 安全与限制
- 不要把任何 API Key 提交到 GitHub、聊天记录或公开网页。
- CORS 只允许指定 GitHub Pages 源；CORS 不是访问控制。公开启用后还应在 Cloudflare 配置 WAF/Rate Limiting，防止接口被第三方直接滥用。
- IEX 模式每 5 秒缓存；EOD 按交易日缓存 6 小时。前端仍会验证报价时间，过期数据不能用于下单。
- Massive Basic 的免费套餐不自动授予公开展示/再分发权；Alpaca IEX 的免费数据也不能在未确认条款前假设有公开展示许可。
- 公开展示权限未确认前，不要将任何展示开关设为 true。
- Worker 免费额度及账户限制以 Cloudflare 当前套餐和仪表板为准；此方案不购买任何付费套餐。
