(() => {
'use strict';
const STORAGE='spyTaiwanStockGameSaveV1';
const START_CASH=1000000;
const SOURCES=[
 {market:'上市',url:'https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL'},
 {market:'上櫃',url:'https://www.tpex.org.tw/openapi/v1/tpex_mainboard_daily_close_quotes'}
];
const DEFAULTS=['2330','2317','2454','2308','2881','2882','0050','0056'];
let state={cash:START_CASH,positions:{},trades:[],watchlist:DEFAULTS};
let quotes={},marketFilter='all',loadedAt=null;
const $=id=>document.getElementById(id);
const money=n=>'NT$'+Number(n||0).toLocaleString('zh-TW',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt=n=>Number(n||0).toLocaleString('zh-TW',{maximumFractionDigits:0});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function num(v){if(v===null||v===undefined||v==='-'||v==='')return NaN;const n=Number(String(v).replace(/[,％%+]/g,'').trim());return Number.isFinite(n)?n:NaN;}
function dateText(v){if(!v)return '';let s=String(v).trim();if(/^\d{3}[/.-]?\d{2}[/.-]?\d{2}$/.test(s)){const d=s.replace(/\D/g,'');return String(Number(d.slice(0,3))+1911)+'-'+d.slice(3,5)+'-'+d.slice(5,7);}if(/^\d{4}[/.-]?\d{2}[/.-]?\d{2}$/.test(s))return s.replace(/[/.]/g,'-');return '';}
function parseTwse(row){const symbol=String(row.Code||row.證券代號||'').trim();const price=num(row.ClosingPrice??row.收盤價);const change=num(row.Change??row.漲跌價差);const date=dateText(row.Date??row.資料日期??row.日期);if(!/^\d{4,6}$/.test(symbol)||!Number.isFinite(price)||price<=0||!date)return null;const prev=Number.isFinite(change)?price-change:NaN;return {symbol,name:String(row.Name||row.證券名稱||symbol),market:'上市',price,changePct:Number.isFinite(prev)&&prev>0?change/prev*100:null,date};}
function parseTpex(row){const symbol=String(row.SecuritiesCompanyCode||row.Code||row.代號||'').trim();const price=num(row.Close??row.收盤價);const change=num(row.Change??row.漲跌);const date=dateText(row.Date??row.資料日期??row.日期);if(!/^\d{4,6}$/.test(symbol)||!Number.isFinite(price)||price<=0||!date)return null;const prev=Number.isFinite(change)?price-change:NaN;return {symbol,name:String(row.CompanyName||row.Name||row.公司名稱||symbol),market:'上櫃',price,changePct:Number.isFinite(prev)&&prev>0?change/prev*100:null,date};}
function valid(q){if(!q||!q.date)return false;const d=new Date(q.date+'T00:00:00+08:00');const age=Date.now()-d.getTime();return Number.isFinite(age)&&age>=-86400000&&age<=5*86400000;}
function save(){localStorage.setItem(STORAGE,JSON.stringify(state));}
function load(){try{const s=JSON.parse(localStorage.getItem(STORAGE)||'null');if(s&&Number.isFinite(s.cash)&&s.positions&&Array.isArray(s.trades)&&Array.isArray(s.watchlist))state=s;}catch(e){}}
function portfolio(){let holdings=0;for(const [sym,p] of Object.entries(state.positions)){const q=quotes[sym];if(valid(q))holdings+=p.qty*q.price;}return {holdings,total:state.cash+holdings,profit:state.cash+holdings-START_CASH};}
function render(){const p=portfolio();$('totalValue').textContent=money(p.total);$('cashValue').textContent=money(state.cash);$('holdingsValue').textContent=money(p.holdings);$('profitValue').textContent=money(p.profit);$('profitValue').className='metric '+(p.profit>=0?'positive':'negative');$('profitPct').textContent=(p.profit/START_CASH*100).toFixed(2)+'%';
 const rows=state.watchlist.map(sym=>quotes[sym]).filter(Boolean).filter(q=>marketFilter==='all'||q.market===marketFilter).sort((a,b)=>state.watchlist.indexOf(a.symbol)-state.watchlist.indexOf(b.symbol));
 $('watchlist').innerHTML=rows.map(q=>'<tr><td><span class="symbol">'+esc(q.symbol)+'</span><div class="company">'+esc(q.name)+'</div></td><td>'+q.market+'</td><td>'+money(q.price)+'</td><td class="'+(q.changePct===null?'muted':q.changePct>=0?'positive':'negative')+'">'+(q.changePct===null?'—':(q.changePct>=0?'+':'')+q.changePct.toFixed(2)+'%')+'</td><td>'+q.date+'</td></tr>').join('')||'<tr><td colspan="5" class="empty">沒有符合條件的有效報價；可加入代碼或重新整理。</td></tr>';
 const pos=Object.entries(state.positions).filter(([,v])=>v.qty>0).map(([sym,v])=>{const q=quotes[sym],ok=valid(q),mv=ok?v.qty*q.price:null,pl=ok?mv-v.qty*v.avgCost:null;return '<tr><td class="symbol">'+esc(sym)+'</td><td>'+fmt(v.qty)+'</td><td>'+(ok?money(q.price):'—')+'</td><td>'+(ok?money(mv):'—')+'</td><td class="'+(pl===null?'muted':pl>=0?'positive':'negative')+'">'+(pl===null?'—':money(pl))+'</td></tr>';});
 $('positions').innerHTML=pos.join('');$('positionsEmpty').style.display=pos.length?'none':'block';
 $('history').innerHTML=state.trades.slice().reverse().map(t=>'<tr><td>'+new Date(t.time).toLocaleString('zh-TW')+'</td><td class="'+(t.side==='BUY'?'positive':'negative')+'">'+(t.side==='BUY'?'買入':'賣出')+'</td><td>'+esc(t.symbol)+'</td><td>'+fmt(t.qty)+'</td><td>'+money(t.price)+'</td><td>'+money(t.qty*t.price)+'</td></tr>').join('');$('historyEmpty').style.display=state.trades.length?'none':'block';
 const sym=$('tradeSymbol').value.trim(),q=quotes[sym],ok=valid(q);$('tradePrice').textContent=ok?money(q.price):'—';$('tradeQuoteTime').textContent=ok?q.market+' · 資料日期 '+q.date:'目前沒有有效收盤行情';$('buyButton').disabled=!ok;$('sellButton').disabled=!ok||!state.positions[sym]||state.positions[sym].qty<=0;
}
async function fetchMarket(source){const r=await fetch(source.url,{cache:'no-store'});if(!r.ok)throw new Error(source.market+'行情 HTTP '+r.status);const data=await r.json();if(!Array.isArray(data))throw new Error(source.market+'行情格式異常');return data.map(source.market==='上市'?parseTwse:parseTpex).filter(Boolean);}
async function refresh(){ $('connectionStatus').textContent='正在讀取官方行情…';$('connectionStatus').style.color='var(--gold)';$('quoteFootnote').textContent='正在連線 TWSE 與 TPEx 官方公開資料…';$('buyButton').disabled=true;$('sellButton').disabled=true;
 try{const results=await Promise.allSettled(SOURCES.map(fetchMarket));const all=[];const errors=[];results.forEach((r,i)=>{if(r.status==='fulfilled')all.push(...r.value);else errors.push(SOURCES[i].market+': '+r.reason.message);});if(!all.length)throw new Error(errors.join('；')||'兩個官方資料來源都沒有回傳可用資料');
 const next={};for(const q of all)if(valid(q))next[q.symbol]=q;quotes=next;if(!Object.keys(quotes).length)throw new Error('已取得資料，但日期欄位無法辨識或資料超過 5 天，為避免使用過期價格已停止交易');
 loadedAt=new Date();$('connectionStatus').textContent='官方日終行情已載入';$('connectionStatus').style.color='var(--mint)';const dates=[...new Set(Object.values(quotes).map(q=>q.date))].sort();$('dataDate').textContent='資料日期：'+dates.join(' / ');$('quoteFootnote').textContent='來源：TWSE OpenAPI（上市）＋ TPEx OpenAPI（上櫃）。'+(errors.length?'部分市場讀取失敗：'+errors.join('；'):'資料僅供模擬，並非盤中即時行情。');
 }catch(e){quotes={};$('connectionStatus').textContent='行情讀取失敗';$('connectionStatus').style.color='var(--gold)';$('dataDate').textContent='';$('quoteFootnote').textContent=e.message+'。不顯示估算價格，也不開放交易。';}
 render();}
function trade(side){const sym=$('tradeSymbol').value.trim(),qty=Number($('quantity').value),q=quotes[sym];if(!valid(q)||!Number.isSafeInteger(qty)||qty<=0)return;const amount=qty*q.price,pos=state.positions[sym]||{qty:0,avgCost:0};if(side==='BUY'){if(amount>state.cash)return alert('虛擬現金不足。');pos.avgCost=(pos.qty*pos.avgCost+amount)/(pos.qty+qty);pos.qty+=qty;state.cash-=amount;state.positions[sym]=pos;}else{if(qty>pos.qty)return alert('賣出數量超過持倉。');pos.qty-=qty;state.cash+=amount;if(pos.qty===0)delete state.positions[sym];}state.trades.push({side,symbol:sym,qty,price:q.price,time:new Date().toISOString(),market:q.market,date:q.date});save();render();}
$('addSymbol').addEventListener('click',()=>{const s=$('symbolInput').value.trim();if(!/^\d{4,6}$/.test(s))return alert('請輸入 4 至 6 位數字股票代碼。');if(!state.watchlist.includes(s))state.watchlist.push(s);$('symbolInput').value='';save();render();});
$('symbolInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('addSymbol').click();});$('refreshQuotes').addEventListener('click',refresh);$('marketFilter').addEventListener('change',e=>{marketFilter=e.target.value;render();});$('tradeSymbol').addEventListener('input',render);$('buyButton').addEventListener('click',()=>trade('BUY'));$('sellButton').addEventListener('click',()=>trade('SELL'));
$('resetAccount').addEventListener('click',()=>{if(confirm('確定清空台股虛擬資金、持倉和交易紀錄？')){state={cash:START_CASH,positions:{},trades:[],watchlist:DEFAULTS};save();render();}});
load();render();refresh();
})();