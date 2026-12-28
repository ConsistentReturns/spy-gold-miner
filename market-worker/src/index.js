const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function json(data, status=200, origin=null) {
  const headers = new Headers(JSON_HEADERS);
  if (origin) {
    headers.set("access-control-allow-origin", origin);
    headers.set("access-control-allow-methods", "GET, OPTIONS");
    headers.set("access-control-allow-headers", "content-type");
    headers.set("access-control-max-age", "86400");
    headers.set("vary", "Origin");
  }
  return new Response(JSON.stringify(data), { status, headers });
}
function dateInET() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit",
    day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}
function shiftDate(date, days) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function weekday(date) {
  const day = new Date(date + "T12:00:00Z").getUTCDay();
  return day !== 0 && day !== 6;
}
function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = (env.FRONTEND_ORIGIN || "https://consistentreturns.github.io").split(",").map(s => s.trim());
  return origin && allowed.includes(origin) ? origin : null;
}
function symbolsFrom(url) {
  const raw = (url.searchParams.get("symbols") || "").toUpperCase().split(",").filter(Boolean);
  if (!raw.length || raw.length > 50 || raw.some(s => !/^[A-Z][A-Z0-9.\-]{0,11}$/.test(s))) {
    throw new Error("股票代码无效；每次最多请求 50 个代码。");
  }
  return [...new Set(raw)];
}
async function cachedFetch(key, ttl, fetcher) {
  const cache = caches.default;
  const cacheKey = new Request("https://market-cache.invalid/" + encodeURIComponent(key));
  const hit = await cache.match(cacheKey);
  if (hit) return hit.json();
  const value = await fetcher();
  const response = new Response(JSON.stringify(value), {
    headers: { "content-type": "application/json", "cache-control": `public, max-age=${ttl}` }
  });
  await cache.put(cacheKey, response);
  return value;
}
async function alpacaQuotes(symbols, env) {
  const url = new URL("https://data.alpaca.markets/v2/stocks/trades/latest");
  url.searchParams.set("symbols", symbols.join(","));
  url.searchParams.set("feed", "iex");
  const r = await fetch(url, { headers: {
    "APCA-API-KEY-ID": env.ALPACA_API_KEY,
    "APCA-API-SECRET-KEY": env.ALPACA_API_SECRET,
    "accept": "application/json"
  }});
  if (!r.ok) throw new Error(`Alpaca 返回 HTTP ${r.status}`);
  const data = await r.json();
  const quotes = [];
  for (const [symbol, trade] of Object.entries(data.trades || {})) {
    if (Number.isFinite(Number(trade.p)) && trade.p > 0 && trade.t) {
      quotes.push({ symbol, price: trade.p, timestamp: trade.t, changePct: null });
    }
  }
  return quotes;
}
async function massiveEodQuotes(symbols, env) {
  const now = dateInET();
  let candidate = (now.hour > 20 || (now.hour === 20 && now.minute >= 15)) ? now.date : shiftDate(now.date, -1);
  while (!weekday(candidate)) candidate = shiftDate(candidate, -1);
  let data = null, usedDate = null, lastError = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const date = attempt === 0 ? candidate : shiftDate(candidate, -attempt);
    if (!weekday(date)) continue;
    const key = `massive-grouped-${date}`;
    try {
      data = await cachedFetch(key, 21600, async () => {
        const url = new URL(`https://api.massive.com/v2/aggs/grouped/locale/us/market/stocks/${date}`);
        url.searchParams.set("adjusted", "true");
        url.searchParams.set("apiKey", env.MASSIVE_API_KEY);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Massive 返回 HTTP ${response.status}`);
        const payload = await response.json();
        if (payload.status !== "OK") throw new Error("Massive 未返回有效日终数据");
        return { results: payload.results || [], resultsCount: payload.resultsCount || 0 };
      });
      if (data.resultsCount > 0 && data.results?.length) { usedDate = date; break; }
      data = null;
    } catch (e) { lastError = e; data = null; }
  }
  if (!data || !usedDate) throw new Error(lastError?.message || "最近交易日的日终数据暂不可用");
  const wanted = new Set(symbols);
  return data.results.filter(row => wanted.has(String(row.T).toUpperCase()) && Number.isFinite(Number(row.c)) && Number(row.c) > 0)
    .map(row => ({
      symbol: String(row.T).toUpperCase(),
      price: row.c,
      timestamp: new Date(row.t).toISOString(),
      changePct: null
    }));
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = allowedOrigin(request, env);
    const requestOrigin = request.headers.get("Origin");
    if (request.method === "OPTIONS") {
      if (requestOrigin && !origin) return json({ error: "Origin not allowed" }, 403);
      return new Response(null, { status: 204, headers: {
        ...(origin ? { "access-control-allow-origin": origin, "vary": "Origin" } : {}),
        "access-control-allow-methods": "GET, OPTIONS",
        "access-control-allow-headers": "content-type",
        "access-control-max-age": "86400"
      }});
    }
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, origin);
    if (requestOrigin && !origin) return json({ error: "Origin not allowed" }, 403);
    const match = url.pathname.match(/^\/api\/market\/(status|quotes)$/);
    if (!match) return json({ error: "Not found" }, 404, origin);
    const mode = url.searchParams.get("mode") || "eod";
    if (mode !== "eod" && mode !== "iex") return json({ error: "Unknown market mode" }, 400, origin);

    const publicAllowed = mode === "eod"
      ? env.ALLOW_PUBLIC_EOD_DISPLAY === "true"
      : env.ALLOW_PUBLIC_IEX_DISPLAY === "true";
    const configured = mode === "eod"
      ? Boolean(env.MASSIVE_API_KEY)
      : Boolean(env.ALPACA_API_KEY && env.ALPACA_API_SECRET);
    if (!configured) return json({ error: "行情供应商密钥尚未配置" }, 503, origin);
    if (!publicAllowed) return json({ error: "公开展示授权尚未确认，行情接口保持关闭" }, 403, origin);

    if (match[1] === "status") {
      return json(mode === "eod" ? {
        provider: "Massive Stocks Basic",
        feed: "eod",
        fullMarket: true,
        coverage: "美国上市股票及 ETF；默认不含 OTC；真实日终数据，非盘中实时"
      } : {
        provider: "Alpaca Market Data",
        feed: "iex",
        fullMarket: false,
        coverage: "IEX 单一交易所实时成交；非全市场综合行情"
      }, 200, origin);
    }
    let symbols;
    try { symbols = symbolsFrom(url); }
    catch (e) { return json({ error: e.message }, 400, origin); }
    try {
      const key = `${mode}-${symbols.slice().sort().join(",")}`;
      const quotes = await cachedFetch(key, mode === "iex" ? 5 : 21600, () =>
        mode === "iex" ? alpacaQuotes(symbols, env) : massiveEodQuotes(symbols, env)
      );
      return json({ quotes }, 200, origin);
    } catch (e) {
      return json({ error: e.message || "行情供应商请求失败" }, 502, origin);
    }
  }
};