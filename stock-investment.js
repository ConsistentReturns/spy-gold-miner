(() => {
'use strict';
const API='/api/market';
const STORAGE='spyStockGameSaveV1';
const START_CASH=100000;
const DEFAULT_SYMBOLS=['SPY','QQQ','AAPL','MSFT','NVDA','AMZN','GOOGL','TSLA'];
let state={cash:START_CASH,positions:{},trades:[],watchlist:DEFAULT_SYMBOLS};
let quotes={};
const $=id=>document.getElementById(id);
const money=n=>Number(n||0).toLocaleString('en-US',{style:'currency',currency:'USD'});
const fmt=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:4});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){localStorage.setItem(STORAGE,JSON.stringify(state));}
function load(){try{const s=JSON.parse(localStorage.getItem(STORAGE)||'null');if(s&&typeof s.cash==='number'&&s.positions&&Array.isArray(s.trades)&&Array.isArray(s.watchlist))state=s;}catch(e){}}
function validQuote(q){return q&&Number.isFinite(Number(q.price))&&Number(q.price)>0&&q.timestamp&&Date.now()-new Date(q.timestamp).getTime()<120000;}
function portfolio(){let holdings=0,book=0;for(const [sym,p] of Object.entries(state.positions)){const q=quotes[sym];if(q&&validQuote(q)){holdings+=p.qty*Number(q.price);book+=p.qty*p.avgCost;}}return {holdings,book,total:state.cash+holdings,profit:state.cash+holdings-START_CASH};}
function render(){
 const p=portfolio();$('totalValue').textContent=money(p.total);$('cashValue').textContent=money(state.cash);$('holdingsValue').textContent=money(p.holdings);$('profitValue').textContent=money(p.profit);$('profitValue').className='metric '+(p.profit>=0?'positive':'negative');$('profitPct').textContent=(p.profit/START_CASH*100).toFixed(2)+'%';
 $('watchlist').innerHTML=state.watchlist.map(sym=>{const q=quotes[sym];const ok=validQuote(q);const ch=ok&&Number.isFinite(Number(q.changePct))?Number(q.changePct):null;return '<tr><td><span class="symbol">'+esc(sym)+'</span></td><td>'+(ok?money(q.price):'—')+'</td><td class="'+(ch===null?'muted':ch>=0?'positive':'negative')+'">'+(ch===null?'—':(ch>=0?'+':'')+ch.toFixed(2)+'%')+'</td><td class="muted">'+(ok?new Date(q.timestamp).toLocaleTimeString():'等待报价')+'</td></tr>';}).join('')||'<tr><td colspan="4" class="empty">请添加股票代码</td></tr>';
 const rows=Object.entries(state.positions).filter(([,p])=>p.qty>0).map(([sym,pos])=>{const q=quotes[sym],ok=validQuote(q),mv=ok?pos.qty*Number(q.price):null,pl=ok?mv-pos.qty*pos.avgCost:null;return '<tr><td class="symbol">'+esc(sym)+'</td><td>'+fmt(pos.qty)+'</td><td>'+(ok?money(q.price):'—')+'</td><td>'+(ok?money(mv):'—')+'</td><td class="'+(pl===null?'muted':pl>=0?'positive':'negative')+'">'+(pl===null?'—':money(pl))+'</td></tr>';});
 $('positions').innerHTML=rows.join('');$('positionsEmpty').style.display=rows.length?'none':'block';
 $('history').innerHTML=state.trades.slice().reverse().map(t=>'<tr><td>'+new Date(t.time).toLocaleString()+'</td><td class="'+(t.side==='BUY'?'positive':'negative')+'">'+(t.side==='BUY'?'买入':'卖出')+'</td><td>'+esc(t.symbol)+'</td><td>'+fmt(t.qty)+'</td><td>'+money(t.price)+'</td><td>'+money(t.qty*t.price)+'</td></tr>').join('');$('historyEmpty').style.display=state.trades.length?'none':'block';
 const sym=$('tradeSymbol').value.trim().toUpperCase(),q=quotes[sym],ok=validQuote(q);$('tradePrice').textContent=ok?money(q.price):'—';$('tradeQuoteTime').textContent=ok?'报价时间：'+new Date(q.timestamp).toLocaleString():'尚无有效实时行情';$('buyButton').disabled=!ok;$('sellButton').disabled=!ok||!state.positions[sym]||state.positions[sym].qty<=0;
}
async function refresh(){
 $('connectionStatus').textContent='正在连接行情服务…';
 try{
  const health=await fetch(API+'/status',{cache:'no-store'});if(!health.ok)throw Error('行情后台未就绪');const status=await health.json();
  if(status.feed!=='sip'&&status.fullMarket!==true)throw Error('行情源未确认全市场 SIP 覆盖');
  const symbols=[...new Set([...state.watchlist,...Object.keys(state.positions),$('tradeSymbol').value.trim().toUpperCase()].filter(Boolean))];
  const r=await fetch(API+'/quotes?symbols='+encodeURIComponent(symbols.join(',')),{cache:'no-store'});if(!r.ok)throw Error('报价请求失败');const data=await r.json();
  for(const q of (data.quotes||[])){if(q.symbol&&validQuote(q))quotes[q.symbol.toUpperCase()]=q;}
  $('connectionStatus').textContent='实时行情已连接 · '+(status.provider||'全市场行情源');$('connectionStatus').style.color='var(--mint)';$('connectionStatus').style.borderColor='#286c5c';$('quoteFootnote').textContent='行情源：'+(status.provider||'已配置')+'；数据范围：'+(status.coverage||'全市场 SIP')+'。报价超过 120 秒视为过期。';
 }catch(e){$('connectionStatus').textContent='实时行情未连接';$('connectionStatus').style.color='var(--gold)';$('quoteFootnote').textContent=e.message+'。为避免误导，暂不展示估算价格，也不开放交易。';}
 render();
}
function trade(side){
 const sym=$('tradeSymbol').value.trim().toUpperCase(),qty=Number($('quantity').value),q=quotes[sym];
 if(!/^[A-Z.]{1,12}$/.test(sym)||!Number.isFinite(qty)||qty<=0||!validQuote(q))return;
 const price=Number(q.price),amount=qty*price,pos=state.positions[sym]||{qty:0,avgCost:0};
 if(side==='BUY'){
  if(amount>state.cash)return alert('虚拟现金不足。');
  pos.avgCost=(pos.qty*pos.avgCost+amount)/(pos.qty+qty);pos.qty+=qty;state.cash-=amount;
 }else{
  if(qty>pos.qty)return alert('卖出数量超过持仓。');
  pos.qty-=qty;state.cash+=amount;if(pos.qty<0.0000001)delete state.positions[sym];
 }
 if(side==='BUY')state.positions[sym]=pos;
 state.trades.push({side,symbol:sym,qty,price,time:new Date().toISOString()});save();render();
}
$('addSymbol').addEventListener('click',()=>{const s=$('symbolInput').value.trim().toUpperCase();if(!/^[A-Z.]{1,12}$/.test(s))return alert('请输入正确的股票代码。');if(!state.watchlist.includes(s))state.watchlist.push(s);$('symbolInput').value='';save();refresh();});
$('symbolInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('addSymbol').click();});
$('refreshQuotes').addEventListener('click',refresh);$('tradeSymbol').addEventListener('change',render);$('buyButton').addEventListener('click',()=>trade('BUY'));$('sellButton').addEventListener('click',()=>trade('SELL'));
$('resetAccount').addEventListener('click',()=>{if(confirm('确定清空本浏览器中的虚拟资金、持仓和交易记录吗？')){state={cash:START_CASH,positions:{},trades:[],watchlist:DEFAULT_SYMBOLS};quotes={};save();render();refresh();}});
load();render();refresh();setInterval(refresh,15000);
})();