(() => {
'use strict';
const API=(window.STOCK_MARKET_API_BASE||'').replace(/\/$/,'')+'/api/market';
const STORAGE='spyStockGameSaveV1';
const MODE_STORAGE='spyStockMarketModeV1';
const START_CASH=100000;
const DEFAULT_SYMBOLS=['SPY','QQQ','AAPL','MSFT','NVDA','AMZN','GOOGL','TSLA'];
const MODES={
 eod:{label:'全市场日终行情',feed:'eod',maxAge:5*24*60*60*1000,description:'全美市场覆盖 · 日终数据 · 非盘中实时'},
 iex:{label:'实时 IEX 行情',feed:'iex',maxAge:120000,description:'盘中实时 · IEX 单一交易所 · 非全市场综合报价'}
};
let mode=localStorage.getItem(MODE_STORAGE)==='iex'?'iex':'eod';
let state={cash:START_CASH,positions:{},trades:[],watchlist:DEFAULT_SYMBOLS};
let quotes={};
let connected=false;
let refreshTimer=null;
const $=id=>document.getElementById(id);
const money=n=>Number(n||0).toLocaleString('en-US',{style:'currency',currency:'USD'});
const fmt=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:4});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){localStorage.setItem(STORAGE,JSON.stringify(state));}
function load(){try{const s=JSON.parse(localStorage.getItem(STORAGE)||'null');if(s&&typeof s.cash==='number'&&s.positions&&Array.isArray(s.trades)&&Array.isArray(s.watchlist))state=s;}catch(e){}}
function validQuote(q){
 if(!q||!Number.isFinite(Number(q.price))||Number(q.price)<=0||!q.timestamp)return false;
 const age=Date.now()-new Date(q.timestamp).getTime();
 return Number.isFinite(age)&&age>=-60000&&age<=MODES[mode].maxAge;
}
function portfolio(){let holdings=0;for(const [sym,p] of Object.entries(state.positions)){const q=quotes[sym];if(q&&validQuote(q))holdings+=p.qty*Number(q.price);}return {holdings,total:state.cash+holdings,profit:state.cash+holdings-START_CASH};}
function render(){
 const p=portfolio();
 $('totalValue').textContent=money(p.total);$('cashValue').textContent=money(state.cash);$('holdingsValue').textContent=money(p.holdings);$('profitValue').textContent=money(p.profit);$('profitValue').className='metric '+(p.profit>=0?'positive':'negative');$('profitPct').textContent=(p.profit/START_CASH*100).toFixed(2)+'%';
 $('watchlist').innerHTML=state.watchlist.map(sym=>{const q=quotes[sym],ok=validQuote(q),ch=ok&&Number.isFinite(Number(q.changePct))?Number(q.changePct):null;return '<tr><td><span class="symbol">'+esc(sym)+'</span></td><td>'+(ok?money(q.price):'—')+'</td><td class="'+(ch===null?'muted':ch>=0?'positive':'negative')+'">'+(ch===null?'—':(ch>=0?'+':'')+ch.toFixed(2)+'%')+'</td><td class="muted">'+(ok?new Date(q.timestamp).toLocaleString():'等待有效报价')+'</td></tr>';}).join('')||'<tr><td colspan="4" class="empty">请添加股票代码</td></tr>';
 const rows=Object.entries(state.positions).filter(([,p])=>p.qty>0).map(([sym,pos])=>{const q=quotes[sym],ok=validQuote(q),mv=ok?pos.qty*Number(q.price):null,pl=ok?mv-pos.qty*pos.avgCost:null;return '<tr><td class="symbol">'+esc(sym)+'</td><td>'+fmt(pos.qty)+'</td><td>'+(ok?money(q.price):'—')+'</td><td>'+(ok?money(mv):'—')+'</td><td class="'+(pl===null?'muted':pl>=0?'positive':'negative')+'">'+(pl===null?'—':money(pl))+'</td></tr>';});
 $('positions').innerHTML=rows.join('');$('positionsEmpty').style.display=rows.length?'none':'block';
 $('history').innerHTML=state.trades.slice().reverse().map(t=>'<tr><td>'+new Date(t.time).toLocaleString()+'</td><td class="'+(t.side==='BUY'?'positive':'negative')+'">'+(t.side==='BUY'?'买入':'卖出')+'</td><td>'+esc(t.symbol)+'</td><td>'+fmt(t.qty)+'</td><td>'+money(t.price)+'</td><td>'+money(t.qty*t.price)+'</td></tr>').join('');$('historyEmpty').style.display=state.trades.length?'none':'block';
 const sym=$('tradeSymbol').value.trim().toUpperCase(),q=quotes[sym],ok=connected&&validQuote(q);
 $('tradePrice').textContent=ok?money(q.price):'—';$('tradeQuoteTime').textContent=ok?'行情时间：'+new Date(q.timestamp).toLocaleString():'当前模式暂无有效报价';$('buyButton').disabled=!ok;$('sellButton').disabled=!ok||!state.positions[sym]||state.positions[sym].qty<=0;
 $('modeDescription').textContent=MODES[mode].description;
 $('modeEod').classList.toggle('active',mode==='eod');$('modeIex').classList.toggle('active',mode==='iex');
}
async function refresh(){
 connected=false;
 $('connectionStatus').textContent='正在连接'+MODES[mode].label+'…';
 try{
  const health=await fetch(API+'/status?mode='+mode,{cache:'no-store'});const status=await health.json();if(!health.ok)throw Error(status.error||'行情后台未就绪');
  if(status.feed!==MODES[mode].feed)throw Error('后台返回的行情类型与所选模式不一致');
  if(mode==='iex'&&status.fullMarket===true)throw Error('IEX 模式不能标记为全市场行情');
  if(mode==='eod'&&status.fullMarket!==true)throw Error('日终行情尚未确认覆盖全美市场');
  const symbols=[...new Set([...state.watchlist,...Object.keys(state.positions),$('tradeSymbol').value.trim().toUpperCase()].filter(Boolean))];
  const r=await fetch(API+'/quotes?mode='+mode+'&symbols='+encodeURIComponent(symbols.join(',')),{cache:'no-store'});const data=await r.json();if(!r.ok)throw Error(data.error||'报价请求失败');
  const next={};for(const q of (data.quotes||[])){if(q.symbol&&q.timestamp&&Number.isFinite(Number(q.price))&&Number(q.price)>0)next[q.symbol.toUpperCase()]=q;}
  quotes=next;
  if(!symbols.some(s=>validQuote(quotes[s])))throw Error('供应商没有返回当前模式下有效的行情');
  connected=true;
  $('connectionStatus').textContent=MODES[mode].label+'已连接';$('connectionStatus').style.color='var(--mint)';$('connectionStatus').style.borderColor='#286c5c';
  $('quoteFootnote').textContent='数据源：'+(status.provider||'已配置')+'；'+MODES[mode].description+'；报价时间以供应商时间戳为准。';
 }catch(e){
  quotes={};$('connectionStatus').textContent='行情未连接';$('connectionStatus').style.color='var(--gold)';$('quoteFootnote').textContent=e.message+'。当前不会展示估算价格，也不会开放交易。';
 }
 render();
}
function changeMode(next){if(!MODES[next]||next===mode)return;mode=next;localStorage.setItem(MODE_STORAGE,mode);quotes={};connected=false;if(refreshTimer)clearInterval(refreshTimer);refreshTimer=setInterval(refresh,mode==='iex'?15000:300000);render();refresh();}
function trade(side){
 const sym=$('tradeSymbol').value.trim().toUpperCase(),qty=Number($('quantity').value),q=quotes[sym];
 if(!connected||!/^[A-Z.]{1,12}$/.test(sym)||!Number.isFinite(qty)||qty<=0||!validQuote(q))return;
 const price=Number(q.price),amount=qty*price,pos=state.positions[sym]||{qty:0,avgCost:0};
 if(side==='BUY'){if(amount>state.cash)return alert('虚拟现金不足。');pos.avgCost=(pos.qty*pos.avgCost+amount)/(pos.qty+qty);pos.qty+=qty;state.cash-=amount;}
 else{if(qty>pos.qty)return alert('卖出数量超过持仓。');pos.qty-=qty;state.cash+=amount;if(pos.qty<0.0000001)delete state.positions[sym];}
 if(side==='BUY')state.positions[sym]=pos;
 state.trades.push({side,symbol:sym,qty,price,time:new Date().toISOString(),mode});save();render();
}
$('modeEod').addEventListener('click',()=>changeMode('eod'));
$('modeIex').addEventListener('click',()=>changeMode('iex'));
$('addSymbol').addEventListener('click',()=>{const s=$('symbolInput').value.trim().toUpperCase();if(!/^[A-Z.]{1,12}$/.test(s))return alert('请输入正确的股票代码。');if(!state.watchlist.includes(s))state.watchlist.push(s);$('symbolInput').value='';save();refresh();});
$('symbolInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('addSymbol').click();});
$('refreshQuotes').addEventListener('click',refresh);$('tradeSymbol').addEventListener('change',render);$('tradeSymbol').addEventListener('keydown',e=>{if(e.key==='Enter')refresh();});$('buyButton').addEventListener('click',()=>trade('BUY'));$('sellButton').addEventListener('click',()=>trade('SELL'));
$('resetAccount').addEventListener('click',()=>{if(confirm('确定清空本浏览器中的虚拟资金、持仓和交易记录吗？')){state={cash:START_CASH,positions:{},trades:[],watchlist:DEFAULT_SYMBOLS};quotes={};save();render();refresh();}});
load();render();refresh();refreshTimer=setInterval(refresh,mode==='iex'?15000:300000);
})();