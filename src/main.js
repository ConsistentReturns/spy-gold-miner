(()=>{'use strict';
const c=document.getElementById('game'),x=c.getContext('2d'),$=id=>document.getElementById(id),W=c.width,H=c.height;
let loot=[],hook={a:0,len:36,dir:1,state:'swing',target:null},score=0,time=60,level=1,goal=650,running=false,last=0,raf=0;
const ACCOUNT_TYPES=[{id:'necessities',name:'生活必需',pct:55,desc:'吃饭、住房、交通和日常账单'},{id:'longTerm',name:'长期储蓄',pct:10,desc:'应急储备和未来的大目标'},{id:'play',name:'玩乐',pct:10,desc:'奖励自己，享受生活'},{id:'education',name:'教育',pct:10,desc:'书籍、课程和学习成长'},{id:'freedom',name:'财务自由',pct:10,desc:'积累资产，让钱为你工作'},{id:'give',name:'赠予',pct:5,desc:'帮助他人，分享财富'}];
let accountBalances=Object.fromEntries(ACCOUNT_TYPES.map(a=>[a.id,0]));
const rnd=(a,b)=>a+Math.random()*(b-a);
function spawn(){loot=[];const types=[['gold',20,30,180],['gold',27,37,320],['gold',32,43,460],['diamond',14,19,650],['stone',22,34,25],['stone',29,40,55]];for(let i=0;i<18;i++){let t=types[Math.floor(Math.random()*types.length)];loot.push({type:t[0],x:rnd(65,895),y:rnd(280,520),r:rnd(t[1],t[2]),value:t[3],taken:false})}}
function background(){let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#8bd4ed');g.addColorStop(.55,'#c6e9d0');g.addColorStop(1,'#b77d4a');x.fillStyle=g;x.fillRect(0,0,W,H);x.fillStyle='#ffffff99';for(let i=0;i<5;i++){let a=(i*223+80)%W,b=45+i%3*34;x.beginPath();x.arc(a,b,18,0,7);x.arc(a+21,b-8,25,0,7);x.arc(a+46,b,17,0,7);x.fill()}x.fillStyle='#638c65';x.beginPath();x.moveTo(0,245);for(let a=0;a<=W;a+=40)x.lineTo(a,220+Math.sin(a*.013)*18);x.lineTo(W,H);x.lineTo(0,H);x.fill();x.fillStyle='#b98550';x.fillRect(0,280,W,H-280);x.fillStyle='#d9aa70';for(let i=0;i<100;i++)x.fillRect(i*97%W,295+i*53%250,2,2);x.fillStyle='#6a4b34';x.fillRect(0,112,W,12);x.fillStyle='#936b42';x.fillRect(0,108,W,5)}
function miner(){x.save();x.translate(W/2,103);x.fillStyle='#283b50';x.fillRect(-28,-4,56,42);x.fillStyle='#f0bd86';x.fillRect(-13,-28,26,27);x.fillStyle='#e9b83f';x.fillRect(-21,-35,42,10);x.fillRect(-13,-43,26,9);x.fillStyle='#27334c';x.fillRect(-8,-17,5,4);x.fillRect(7,-17,5,4);x.fillStyle='#9b593c';x.fillRect(-9,-4,18,4);x.restore()}
function drawLoot(o){if(o.taken)return;x.save();x.translate(o.x,o.y);if(o.type==='gold'){x.fillStyle='#b97920';x.beginPath();x.ellipse(2,4,o.r*1.05,o.r*.72,0,0,7);x.fill();x.fillStyle='#ffd65e';x.beginPath();x.ellipse(0,0,o.r,o.r*.7,-.15,0,7);x.fill();x.fillStyle='#fff1a6';x.fillRect(-o.r*.45,-o.r*.25,o.r*.45,3)}else if(o.type==='diamond'){x.fillStyle='#167f91';x.beginPath();x.moveTo(0,-o.r);x.lineTo(o.r,0);x.lineTo(0,o.r);x.lineTo(-o.r,0);x.fill();x.fillStyle='#9afff4';x.beginPath();x.moveTo(0,-o.r);x.lineTo(o.r*.55,0);x.lineTo(0,o.r*.7);x.lineTo(-o.r*.3,0);x.fill()}else{x.fillStyle='#596477';x.beginPath();x.moveTo(-o.r,-o.r*.3);x.lineTo(-o.r*.3,-o.r);x.lineTo(o.r*.7,-o.r*.7);x.lineTo(o.r,o.r*.3);x.lineTo(o.r*.2,o.r);x.lineTo(-o.r*.8,o.r*.7);x.fill();x.strokeStyle='#aab4c5';x.stroke()}x.restore()}
function drawHook(){let hx=W/2+Math.sin(hook.a)*hook.len,hy=120+Math.cos(hook.a)*hook.len;x.strokeStyle='#344354';x.lineWidth=4;x.beginPath();x.moveTo(W/2,112);x.lineTo(hx,hy);x.stroke();x.strokeStyle='#e0e8ed';x.lineWidth=3;x.beginPath();x.moveTo(hx,hy);x.lineTo(hx+9,hy+16);x.quadraticCurveTo(hx+13,hy+27,hx+1,hy+27);x.stroke()}
function render(){background();loot.forEach(drawLoot);miner();drawHook()}
function hud(){$('score').textContent='$'+score;$('time').textContent=time;$('target').textContent='$'+goal;$('level').textContent=String(level).padStart(2,'0')}
function buildAccountsPanel(){
  if(document.getElementById('accountsPanel'))return;
  const panel=document.createElement('section');panel.id='accountsPanel';panel.className='accounts-panel';
  panel.innerHTML=[
    '<div class="accounts-heading"><div><p class="accounts-kicker">MONEY MANAGEMENT · 6 JARS</p><h2>财富管理 · 六大账户</h2><p class="accounts-subtitle">每挖到一笔收入，自动按比例分进六个账户。</p></div><div class="accounts-total"><span>累计分配</span><strong id="accountsTotal">$0.00</strong></div></div>',
    '<div class="accounts-grid">',
    ACCOUNT_TYPES.map(a=>'<article class="account-card"><div class="account-top"><span>'+a.name+'</span><b>'+a.pct+'%</b></div><strong class="account-balance" id="balance-'+a.id+'">$0.00</strong><p>'+a.desc+'</p></article>').join(''),
    '</div><p class="accounts-note">这是游戏内的模拟记账，不是真实银行账户或投资。</p>'
  ].join('');
  const style=document.createElement('style');
  style.textContent=".accounts-panel{margin-top:14px;padding:18px;border:1px solid #334464;border-radius:18px;background:linear-gradient(145deg,#172544,#101a32);color:#f5f7ff}.accounts-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px}.accounts-kicker{margin:0 0 4px;color:#6ce8c5;font:600 10px Chakra Petch,sans-serif;letter-spacing:1.5px}.accounts-heading h2{font-size:19px;margin:0}.accounts-subtitle,.accounts-note{font-size:11px;color:#9aabc9;margin:5px 0 0}.accounts-total{text-align:right;white-space:nowrap}.accounts-total span{display:block;font-size:11px;color:#9aabc9}.accounts-total strong{font:700 21px Chakra Petch,sans-serif;color:#ffd064}.accounts-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.account-card{padding:12px;border:1px solid #344968;border-radius:11px;background:#0c1730;min-width:0}.account-top{display:flex;justify-content:space-between;gap:6px;color:#dce6fa;font-size:12px}.account-top b{color:#ffd064}.account-balance{display:block;margin-top:9px;font:700 21px Chakra Petch,sans-serif;color:#6ce8c5}.account-card p{margin:5px 0 0;color:#9aabc9;font-size:10px;line-height:1.6}.accounts-note{margin-top:12px}@media(max-width:650px){.accounts-panel{padding:12px}.accounts-heading h2{font-size:16px}.accounts-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.account-card{padding:10px}.account-balance{font-size:18px}}";
  document.head.appendChild(style);document.querySelector('.card').after(panel);
}
function updateAccountsPanel(){
  buildAccountsPanel();let total=0;
  for(const a of ACCOUNT_TYPES){const value=Number(accountBalances[a.id])||0;total+=value;const el=$('balance-'+a.id);if(el)el.textContent='$'+value.toFixed(2)}
  const t=$('accountsTotal');if(t)t.textContent='$'+total.toFixed(2);
}
function allocateIncome(amount){
  for(const a of ACCOUNT_TYPES)accountBalances[a.id]=(Number(accountBalances[a.id])||0)+Math.round(amount*a.pct)/100;
  updateAccountsPanel();
}
const SAVE_KEY='spyGoldMinerSaveV1';
function hasSave(){try{return !!localStorage.getItem(SAVE_KEY)}catch(e){return false}}
function refreshSaveUI(){
  const available=hasSave();
  const btn=$('continueBtn');if(btn)btn.disabled=!available;
  const load=$('loadBtn');if(load)load.disabled=!available;
  if(btn)btn.textContent=available?'继续上次进度 →':'暂无可读取的存档';
}
function showSaveMessage(message,isError=false){
  const el=$('saveStatus');
  if(el){el.textContent=message;el.classList.toggle('error',isError)}
}
function saveGame(showMessage=false){
  try{
    const data={version:1,score,time,level,goal,accountBalances,loot:loot.map(o=>({...o})),
      hook:{a:hook.a,len:hook.len,dir:hook.dir,state:hook.state,targetIndex:hook.target?loot.indexOf(hook.target):-1},
      running,savedAt:Date.now()};
    const serialized=JSON.stringify(data);
    localStorage.setItem(SAVE_KEY,serialized);
    if(localStorage.getItem(SAVE_KEY)!==serialized)throw new Error('浏览器没有成功保存存档');
    refreshSaveUI();
    if(showMessage)showSaveMessage('✓ 已保存到本设备浏览器');
    return true;
  }catch(e){
    console.error('存档失败：',e);
    if(showMessage)showSaveMessage('保存失败：浏览器存储不可用，请检查隐私/存储设置',true);
    return false;
  }
}
function loadGame(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
    const data=JSON.parse(raw);
    if(data.version!==1||!Array.isArray(data.loot)||!data.hook)return false;
    score=Number(data.score)||0;time=Math.max(0,Math.min(60,Number(data.time)||0));
    level=Math.max(1,Number(data.level)||1);goal=Math.max(1,Number(data.goal)||650);accountBalances=Object.fromEntries(ACCOUNT_TYPES.map(a=>[a.id,Math.max(0,Number(data.accountBalances?.[a.id])||0)]));
    loot=data.loot;hook={a:Number(data.hook.a)||0,len:Number(data.hook.len)||36,dir:Number(data.hook.dir)||1,
      state:['swing','out','in'].includes(data.hook.state)?data.hook.state:'swing',
      target:null};
    const i=Number(data.hook.targetIndex);
    if(i>=0&&i<loot.length)hook.target=loot[i];
    hud();updateAccountsPanel();$('overlay').classList.add('hidden');running=true;last=performance.now();
    cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);render();refreshSaveUI();return true;
  }catch(e){console.warn('读取存档失败：',e);return false}
}
function update(dt){if(hook.state==='swing'){hook.a+=.018*hook.dir*dt;if(hook.a>.95||hook.a<-.95)hook.dir*=-1}else if(hook.state==='out'){hook.len+=8*dt;let hx=W/2+Math.sin(hook.a)*hook.len,hy=120+Math.cos(hook.a)*hook.len,hit=loot.find(o=>!o.taken&&Math.hypot(o.x-hx,o.y-hy)<o.r+13);if(hit){hook.target=hit;hook.state='in'}else if(hy>H-8||hx<0||hx>W)hook.state='in'}else if(hook.state==='in'){hook.len-=(hook.target?Math.max(2,hook.target.r*.18):8)*dt;if(hook.target){hook.target.x=W/2+Math.sin(hook.a)*hook.len;hook.target.y=120+Math.cos(hook.a)*hook.len}if(hook.len<38){if(hook.target){const earned=hook.target.value;score+=earned;allocateIncome(earned);hook.target.taken=true;hook.target=null;hud()}hook.len=36;hook.state='swing';if(score>=goal){level++;goal=Math.round(goal*1.55);time=60;spawn();hud()}}}}
function loop(ts){if(!running)return;let dt=Math.min((ts-last)/16.67||1,2);last=ts;update(dt);render();raf=requestAnimationFrame(loop)}
function act(){if(running&&hook.state==='swing')hook.state='out'}
function start(){cancelAnimationFrame(raf);score=0;time=60;level=1;goal=650;accountBalances=Object.fromEntries(ACCOUNT_TYPES.map(a=>[a.id,0]));updateAccountsPanel();hook={a:0,len:36,dir:1,state:'swing',target:null};spawn();hud();$('overlay').classList.add('hidden');running=true;last=performance.now();raf=requestAnimationFrame(loop);saveGame()}
function finish(){running=false;cancelAnimationFrame(raf);$('overlayTitle').textContent='时间到！';$('overlayText').textContent='本轮收益 $'+score+'。再试一次，抓住更多黄金和钻石！';$('startBtn').textContent='再玩一次 →';$('overlay').classList.remove('hidden')}
$('startBtn').addEventListener('click',start);$('restartBtn').addEventListener('click',start);$('continueBtn').addEventListener('click',()=>{if(!loadGame())start()});$('saveBtn').addEventListener('click',()=>{const ok=saveGame(true);alert(ok?'保存成功！游戏进度已保存在当前浏览器。':'保存失败！请检查浏览器是否允许此网站使用本地存储。')});$('loadBtn').addEventListener('click',()=>{if(!hasSave()){alert('当前没有存档，请先点击“保存进度”。');refreshSaveUI();return}if(loadGame())alert('读取成功！已恢复上次保存的游戏进度。');else alert('读取失败：存档可能损坏，请重新保存。')});c.addEventListener('pointerdown',act);window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();act()}});setInterval(()=>{if(running){time--;hud();saveGame();if(time<=0){saveGame();finish()}}},1000);window.addEventListener('pagehide',saveGame);spawn();render();hud();buildAccountsPanel();updateAccountsPanel();refreshSaveUI();
})();+score;$('time').textContent=time;$('target').textContent='
const SAVE_KEY='spyGoldMinerSaveV1';
function hasSave(){try{return !!localStorage.getItem(SAVE_KEY)}catch(e){return false}}
function refreshSaveUI(){
  const available=hasSave();
  const btn=$('continueBtn');if(btn)btn.disabled=!available;
  const load=$('loadBtn');if(load)load.disabled=!available;
  if(btn)btn.textContent=available?'继续上次进度 →':'暂无可读取的存档';
}
function showSaveMessage(message,isError=false){
  const el=$('saveStatus');
  if(el){el.textContent=message;el.classList.toggle('error',isError)}
}
function saveGame(showMessage=false){
  try{
    const data={version:1,score,time,level,goal,loot:loot.map(o=>({...o})),
      hook:{a:hook.a,len:hook.len,dir:hook.dir,state:hook.state,targetIndex:hook.target?loot.indexOf(hook.target):-1},
      running,savedAt:Date.now()};
    const serialized=JSON.stringify(data);
    localStorage.setItem(SAVE_KEY,serialized);
    if(localStorage.getItem(SAVE_KEY)!==serialized)throw new Error('浏览器没有成功保存存档');
    refreshSaveUI();
    if(showMessage)showSaveMessage('✓ 已保存到本设备浏览器');
    return true;
  }catch(e){
    console.error('存档失败：',e);
    if(showMessage)showSaveMessage('保存失败：浏览器存储不可用，请检查隐私/存储设置',true);
    return false;
  }
}
function loadGame(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
    const data=JSON.parse(raw);
    if(data.version!==1||!Array.isArray(data.loot)||!data.hook)return false;
    score=Number(data.score)||0;time=Math.max(0,Math.min(60,Number(data.time)||0));
    level=Math.max(1,Number(data.level)||1);goal=Math.max(1,Number(data.goal)||650);
    loot=data.loot;hook={a:Number(data.hook.a)||0,len:Number(data.hook.len)||36,dir:Number(data.hook.dir)||1,
      state:['swing','out','in'].includes(data.hook.state)?data.hook.state:'swing',
      target:null};
    const i=Number(data.hook.targetIndex);
    if(i>=0&&i<loot.length)hook.target=loot[i];
    hud();$('overlay').classList.add('hidden');running=true;last=performance.now();
    cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);render();refreshSaveUI();return true;
  }catch(e){console.warn('读取存档失败：',e);return false}
}
function update(dt){if(hook.state==='swing'){hook.a+=.018*hook.dir*dt;if(hook.a>.95||hook.a<-.95)hook.dir*=-1}else if(hook.state==='out'){hook.len+=8*dt;let hx=W/2+Math.sin(hook.a)*hook.len,hy=120+Math.cos(hook.a)*hook.len,hit=loot.find(o=>!o.taken&&Math.hypot(o.x-hx,o.y-hy)<o.r+13);if(hit){hook.target=hit;hook.state='in'}else if(hy>H-8||hx<0||hx>W)hook.state='in'}else if(hook.state==='in'){hook.len-=(hook.target?Math.max(2,hook.target.r*.18):8)*dt;if(hook.target){hook.target.x=W/2+Math.sin(hook.a)*hook.len;hook.target.y=120+Math.cos(hook.a)*hook.len}if(hook.len<38){if(hook.target){score+=hook.target.value;hook.target.taken=true;hook.target=null;hud()}hook.len=36;hook.state='swing';if(score>=goal){level++;goal=Math.round(goal*1.55);time=60;spawn();hud()}}}}
function loop(ts){if(!running)return;let dt=Math.min((ts-last)/16.67||1,2);last=ts;update(dt);render();raf=requestAnimationFrame(loop)}
function act(){if(running&&hook.state==='swing')hook.state='out'}
function start(){cancelAnimationFrame(raf);score=0;time=60;level=1;goal=650;hook={a:0,len:36,dir:1,state:'swing',target:null};spawn();hud();$('overlay').classList.add('hidden');running=true;last=performance.now();raf=requestAnimationFrame(loop);saveGame()}
function finish(){running=false;cancelAnimationFrame(raf);$('overlayTitle').textContent='时间到！';$('overlayText').textContent='本轮收益 $'+score+'。再试一次，抓住更多黄金和钻石！';$('startBtn').textContent='再玩一次 →';$('overlay').classList.remove('hidden')}
$('startBtn').addEventListener('click',start);$('restartBtn').addEventListener('click',start);$('continueBtn').addEventListener('click',()=>{if(!loadGame())start()});$('saveBtn').addEventListener('click',()=>{const ok=saveGame(true);alert(ok?'保存成功！游戏进度已保存在当前浏览器。':'保存失败！请检查浏览器是否允许此网站使用本地存储。')});$('loadBtn').addEventListener('click',()=>{if(!hasSave()){alert('当前没有存档，请先点击“保存进度”。');refreshSaveUI();return}if(loadGame())alert('读取成功！已恢复上次保存的游戏进度。');else alert('读取失败：存档可能损坏，请重新保存。')});c.addEventListener('pointerdown',act);window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();act()}});setInterval(()=>{if(running){time--;hud();saveGame();if(time<=0){saveGame();finish()}}},1000);window.addEventListener('pagehide',saveGame);spawn();render();hud();refreshSaveUI();
})();+goal;$('level').textContent=String(level).padStart(2,'0')}
function buildAccountsPanel(){
  if(document.getElementById('accountsPanel'))return;
  const panel=document.createElement('section');panel.id='accountsPanel';panel.className='accounts-panel';
  panel.innerHTML='<div class="accounts-heading"><div><p class="accounts-kicker">MONEY MANAGEMENT · 6 JARS</p><h2>财富管理 · 六大账户</h2><p class="accounts-subtitle">每挖到一笔收入，自动按比例分进六个账户。</p></div><div class="accounts-total"><span>累计分配</span><strong id="accountsTotal">$0.00</strong></div></div><div class="accounts-grid">'+ACCOUNT_TYPES.map(a=>'<article class="account-card account-'+a.id+'"><div class="account-top"><span>'+a.name+'</span><b>'+a.pct+'%</b></div><strong class="account-balance" id="balance-'+a.id+'">$0.00</strong><p>'+a.desc+'</p></article>').join('')+'</div><p class="accounts-note">这是游戏内的模拟记账，不是真实银行账户或投资。</p>';
  const style=document.createElement('style');style.textContent='.accounts-panel{margin-top:14px;padding:18px;border:1px solid #334464;border-radius:18px;background:linear-gradient(145deg,#172544,#101a32);color:#f5f7ff}.accounts-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px}.accounts-kicker{margin:0 0 4px;color:#6ce8c5;font:600 10px Chakra Petch,sans-serif;letter-spacing:1.5px}.accounts-heading h2{font-size:19px;margin:0}.accounts-subtitle,.accounts-note{font-size:11px;color:#9aabc9;margin:5px 0 0}.accounts-total{text-align:right;white-space:nowrap}.accounts-total span{display:block;font-size:11px;color:#9aabc9}.accounts-total strong{font:700 21px Chakra Petch,sans-serif;color:#ffd064}.accounts-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.account-card{padding:12px;border:1px solid #344968;border-radius:11px;background:#0c1730;min-width:0}.account-top{display:flex;justify-content:space-between;gap:6px;color:#dce6fa;font-size:12px}.account-top b{color:#ffd064}.account-balance{display:block;margin-top:9px;font:700 21px Chakra Petch,sans-serif;color:#6ce8c5}.account-card p{margin:5px 0 0;color:#9aabc9;font-size:10px;line-height:1.6}.accounts-note{margin-top:12px}@media(max-width:650px){.accounts-panel{padding:12px}.accounts-heading h2{font-size:16px}.accounts-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.account-card{padding:10px}.account-balance{font-size:18px}}';
  document.head.appendChild(style);document.querySelector('.card').after(panel);
}
function updateAccountsPanel(){buildAccountsPanel();let total=0;for(const a of ACCOUNT_TYPES){const value=Number(accountBalances[a.id])||0;total+=value;const el=$('balance-'+a.id);if(el)el.textContent='
const SAVE_KEY='spyGoldMinerSaveV1';
function hasSave(){try{return !!localStorage.getItem(SAVE_KEY)}catch(e){return false}}
function refreshSaveUI(){
  const available=hasSave();
  const btn=$('continueBtn');if(btn)btn.disabled=!available;
  const load=$('loadBtn');if(load)load.disabled=!available;
  if(btn)btn.textContent=available?'继续上次进度 →':'暂无可读取的存档';
}
function showSaveMessage(message,isError=false){
  const el=$('saveStatus');
  if(el){el.textContent=message;el.classList.toggle('error',isError)}
}
function saveGame(showMessage=false){
  try{
    const data={version:1,score,time,level,goal,loot:loot.map(o=>({...o})),
      hook:{a:hook.a,len:hook.len,dir:hook.dir,state:hook.state,targetIndex:hook.target?loot.indexOf(hook.target):-1},
      running,savedAt:Date.now()};
    const serialized=JSON.stringify(data);
    localStorage.setItem(SAVE_KEY,serialized);
    if(localStorage.getItem(SAVE_KEY)!==serialized)throw new Error('浏览器没有成功保存存档');
    refreshSaveUI();
    if(showMessage)showSaveMessage('✓ 已保存到本设备浏览器');
    return true;
  }catch(e){
    console.error('存档失败：',e);
    if(showMessage)showSaveMessage('保存失败：浏览器存储不可用，请检查隐私/存储设置',true);
    return false;
  }
}
function loadGame(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
    const data=JSON.parse(raw);
    if(data.version!==1||!Array.isArray(data.loot)||!data.hook)return false;
    score=Number(data.score)||0;time=Math.max(0,Math.min(60,Number(data.time)||0));
    level=Math.max(1,Number(data.level)||1);goal=Math.max(1,Number(data.goal)||650);
    loot=data.loot;hook={a:Number(data.hook.a)||0,len:Number(data.hook.len)||36,dir:Number(data.hook.dir)||1,
      state:['swing','out','in'].includes(data.hook.state)?data.hook.state:'swing',
      target:null};
    const i=Number(data.hook.targetIndex);
    if(i>=0&&i<loot.length)hook.target=loot[i];
    hud();$('overlay').classList.add('hidden');running=true;last=performance.now();
    cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);render();refreshSaveUI();return true;
  }catch(e){console.warn('读取存档失败：',e);return false}
}
function update(dt){if(hook.state==='swing'){hook.a+=.018*hook.dir*dt;if(hook.a>.95||hook.a<-.95)hook.dir*=-1}else if(hook.state==='out'){hook.len+=8*dt;let hx=W/2+Math.sin(hook.a)*hook.len,hy=120+Math.cos(hook.a)*hook.len,hit=loot.find(o=>!o.taken&&Math.hypot(o.x-hx,o.y-hy)<o.r+13);if(hit){hook.target=hit;hook.state='in'}else if(hy>H-8||hx<0||hx>W)hook.state='in'}else if(hook.state==='in'){hook.len-=(hook.target?Math.max(2,hook.target.r*.18):8)*dt;if(hook.target){hook.target.x=W/2+Math.sin(hook.a)*hook.len;hook.target.y=120+Math.cos(hook.a)*hook.len}if(hook.len<38){if(hook.target){score+=hook.target.value;hook.target.taken=true;hook.target=null;hud()}hook.len=36;hook.state='swing';if(score>=goal){level++;goal=Math.round(goal*1.55);time=60;spawn();hud()}}}}
function loop(ts){if(!running)return;let dt=Math.min((ts-last)/16.67||1,2);last=ts;update(dt);render();raf=requestAnimationFrame(loop)}
function act(){if(running&&hook.state==='swing')hook.state='out'}
function start(){cancelAnimationFrame(raf);score=0;time=60;level=1;goal=650;hook={a:0,len:36,dir:1,state:'swing',target:null};spawn();hud();$('overlay').classList.add('hidden');running=true;last=performance.now();raf=requestAnimationFrame(loop);saveGame()}
function finish(){running=false;cancelAnimationFrame(raf);$('overlayTitle').textContent='时间到！';$('overlayText').textContent='本轮收益 $'+score+'。再试一次，抓住更多黄金和钻石！';$('startBtn').textContent='再玩一次 →';$('overlay').classList.remove('hidden')}
$('startBtn').addEventListener('click',start);$('restartBtn').addEventListener('click',start);$('continueBtn').addEventListener('click',()=>{if(!loadGame())start()});$('saveBtn').addEventListener('click',()=>{const ok=saveGame(true);alert(ok?'保存成功！游戏进度已保存在当前浏览器。':'保存失败！请检查浏览器是否允许此网站使用本地存储。')});$('loadBtn').addEventListener('click',()=>{if(!hasSave()){alert('当前没有存档，请先点击“保存进度”。');refreshSaveUI();return}if(loadGame())alert('读取成功！已恢复上次保存的游戏进度。');else alert('读取失败：存档可能损坏，请重新保存。')});c.addEventListener('pointerdown',act);window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();act()}});setInterval(()=>{if(running){time--;hud();saveGame();if(time<=0){saveGame();finish()}}},1000);window.addEventListener('pagehide',saveGame);spawn();render();hud();refreshSaveUI();
})();+value.toFixed(2)}const t=$('accountsTotal');if(t)t.textContent='
const SAVE_KEY='spyGoldMinerSaveV1';
function hasSave(){try{return !!localStorage.getItem(SAVE_KEY)}catch(e){return false}}
function refreshSaveUI(){
  const available=hasSave();
  const btn=$('continueBtn');if(btn)btn.disabled=!available;
  const load=$('loadBtn');if(load)load.disabled=!available;
  if(btn)btn.textContent=available?'继续上次进度 →':'暂无可读取的存档';
}
function showSaveMessage(message,isError=false){
  const el=$('saveStatus');
  if(el){el.textContent=message;el.classList.toggle('error',isError)}
}
function saveGame(showMessage=false){
  try{
    const data={version:1,score,time,level,goal,loot:loot.map(o=>({...o})),
      hook:{a:hook.a,len:hook.len,dir:hook.dir,state:hook.state,targetIndex:hook.target?loot.indexOf(hook.target):-1},
      running,savedAt:Date.now()};
    const serialized=JSON.stringify(data);
    localStorage.setItem(SAVE_KEY,serialized);
    if(localStorage.getItem(SAVE_KEY)!==serialized)throw new Error('浏览器没有成功保存存档');
    refreshSaveUI();
    if(showMessage)showSaveMessage('✓ 已保存到本设备浏览器');
    return true;
  }catch(e){
    console.error('存档失败：',e);
    if(showMessage)showSaveMessage('保存失败：浏览器存储不可用，请检查隐私/存储设置',true);
    return false;
  }
}
function loadGame(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
    const data=JSON.parse(raw);
    if(data.version!==1||!Array.isArray(data.loot)||!data.hook)return false;
    score=Number(data.score)||0;time=Math.max(0,Math.min(60,Number(data.time)||0));
    level=Math.max(1,Number(data.level)||1);goal=Math.max(1,Number(data.goal)||650);
    loot=data.loot;hook={a:Number(data.hook.a)||0,len:Number(data.hook.len)||36,dir:Number(data.hook.dir)||1,
      state:['swing','out','in'].includes(data.hook.state)?data.hook.state:'swing',
      target:null};
    const i=Number(data.hook.targetIndex);
    if(i>=0&&i<loot.length)hook.target=loot[i];
    hud();$('overlay').classList.add('hidden');running=true;last=performance.now();
    cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);render();refreshSaveUI();return true;
  }catch(e){console.warn('读取存档失败：',e);return false}
}
function update(dt){if(hook.state==='swing'){hook.a+=.018*hook.dir*dt;if(hook.a>.95||hook.a<-.95)hook.dir*=-1}else if(hook.state==='out'){hook.len+=8*dt;let hx=W/2+Math.sin(hook.a)*hook.len,hy=120+Math.cos(hook.a)*hook.len,hit=loot.find(o=>!o.taken&&Math.hypot(o.x-hx,o.y-hy)<o.r+13);if(hit){hook.target=hit;hook.state='in'}else if(hy>H-8||hx<0||hx>W)hook.state='in'}else if(hook.state==='in'){hook.len-=(hook.target?Math.max(2,hook.target.r*.18):8)*dt;if(hook.target){hook.target.x=W/2+Math.sin(hook.a)*hook.len;hook.target.y=120+Math.cos(hook.a)*hook.len}if(hook.len<38){if(hook.target){score+=hook.target.value;hook.target.taken=true;hook.target=null;hud()}hook.len=36;hook.state='swing';if(score>=goal){level++;goal=Math.round(goal*1.55);time=60;spawn();hud()}}}}
function loop(ts){if(!running)return;let dt=Math.min((ts-last)/16.67||1,2);last=ts;update(dt);render();raf=requestAnimationFrame(loop)}
function act(){if(running&&hook.state==='swing')hook.state='out'}
function start(){cancelAnimationFrame(raf);score=0;time=60;level=1;goal=650;hook={a:0,len:36,dir:1,state:'swing',target:null};spawn();hud();$('overlay').classList.add('hidden');running=true;last=performance.now();raf=requestAnimationFrame(loop);saveGame()}
function finish(){running=false;cancelAnimationFrame(raf);$('overlayTitle').textContent='时间到！';$('overlayText').textContent='本轮收益 $'+score+'。再试一次，抓住更多黄金和钻石！';$('startBtn').textContent='再玩一次 →';$('overlay').classList.remove('hidden')}
$('startBtn').addEventListener('click',start);$('restartBtn').addEventListener('click',start);$('continueBtn').addEventListener('click',()=>{if(!loadGame())start()});$('saveBtn').addEventListener('click',()=>{const ok=saveGame(true);alert(ok?'保存成功！游戏进度已保存在当前浏览器。':'保存失败！请检查浏览器是否允许此网站使用本地存储。')});$('loadBtn').addEventListener('click',()=>{if(!hasSave()){alert('当前没有存档，请先点击“保存进度”。');refreshSaveUI();return}if(loadGame())alert('读取成功！已恢复上次保存的游戏进度。');else alert('读取失败：存档可能损坏，请重新保存。')});c.addEventListener('pointerdown',act);window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();act()}});setInterval(()=>{if(running){time--;hud();saveGame();if(time<=0){saveGame();finish()}}},1000);window.addEventListener('pagehide',saveGame);spawn();render();hud();refreshSaveUI();
})();+total.toFixed(2)}
function allocateIncome(amount){for(const a of ACCOUNT_TYPES){accountBalances[a.id]=(Number(accountBalances[a.id])||0)+Math.round(amount*a.pct)/100}updateAccountsPanel()}
const SAVE_KEY='spyGoldMinerSaveV1';
function hasSave(){try{return !!localStorage.getItem(SAVE_KEY)}catch(e){return false}}
function refreshSaveUI(){
  const available=hasSave();
  const btn=$('continueBtn');if(btn)btn.disabled=!available;
  const load=$('loadBtn');if(load)load.disabled=!available;
  if(btn)btn.textContent=available?'继续上次进度 →':'暂无可读取的存档';
}
function showSaveMessage(message,isError=false){
  const el=$('saveStatus');
  if(el){el.textContent=message;el.classList.toggle('error',isError)}
}
function saveGame(showMessage=false){
  try{
    const data={version:1,score,time,level,goal,loot:loot.map(o=>({...o})),
      hook:{a:hook.a,len:hook.len,dir:hook.dir,state:hook.state,targetIndex:hook.target?loot.indexOf(hook.target):-1},
      running,savedAt:Date.now()};
    const serialized=JSON.stringify(data);
    localStorage.setItem(SAVE_KEY,serialized);
    if(localStorage.getItem(SAVE_KEY)!==serialized)throw new Error('浏览器没有成功保存存档');
    refreshSaveUI();
    if(showMessage)showSaveMessage('✓ 已保存到本设备浏览器');
    return true;
  }catch(e){
    console.error('存档失败：',e);
    if(showMessage)showSaveMessage('保存失败：浏览器存储不可用，请检查隐私/存储设置',true);
    return false;
  }
}
function loadGame(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
    const data=JSON.parse(raw);
    if(data.version!==1||!Array.isArray(data.loot)||!data.hook)return false;
    score=Number(data.score)||0;time=Math.max(0,Math.min(60,Number(data.time)||0));
    level=Math.max(1,Number(data.level)||1);goal=Math.max(1,Number(data.goal)||650);
    loot=data.loot;hook={a:Number(data.hook.a)||0,len:Number(data.hook.len)||36,dir:Number(data.hook.dir)||1,
      state:['swing','out','in'].includes(data.hook.state)?data.hook.state:'swing',
      target:null};
    const i=Number(data.hook.targetIndex);
    if(i>=0&&i<loot.length)hook.target=loot[i];
    hud();$('overlay').classList.add('hidden');running=true;last=performance.now();
    cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);render();refreshSaveUI();return true;
  }catch(e){console.warn('读取存档失败：',e);return false}
}
function update(dt){if(hook.state==='swing'){hook.a+=.018*hook.dir*dt;if(hook.a>.95||hook.a<-.95)hook.dir*=-1}else if(hook.state==='out'){hook.len+=8*dt;let hx=W/2+Math.sin(hook.a)*hook.len,hy=120+Math.cos(hook.a)*hook.len,hit=loot.find(o=>!o.taken&&Math.hypot(o.x-hx,o.y-hy)<o.r+13);if(hit){hook.target=hit;hook.state='in'}else if(hy>H-8||hx<0||hx>W)hook.state='in'}else if(hook.state==='in'){hook.len-=(hook.target?Math.max(2,hook.target.r*.18):8)*dt;if(hook.target){hook.target.x=W/2+Math.sin(hook.a)*hook.len;hook.target.y=120+Math.cos(hook.a)*hook.len}if(hook.len<38){if(hook.target){score+=hook.target.value;hook.target.taken=true;hook.target=null;hud()}hook.len=36;hook.state='swing';if(score>=goal){level++;goal=Math.round(goal*1.55);time=60;spawn();hud()}}}}
function loop(ts){if(!running)return;let dt=Math.min((ts-last)/16.67||1,2);last=ts;update(dt);render();raf=requestAnimationFrame(loop)}
function act(){if(running&&hook.state==='swing')hook.state='out'}
function start(){cancelAnimationFrame(raf);score=0;time=60;level=1;goal=650;hook={a:0,len:36,dir:1,state:'swing',target:null};spawn();hud();$('overlay').classList.add('hidden');running=true;last=performance.now();raf=requestAnimationFrame(loop);saveGame()}
function finish(){running=false;cancelAnimationFrame(raf);$('overlayTitle').textContent='时间到！';$('overlayText').textContent='本轮收益 $'+score+'。再试一次，抓住更多黄金和钻石！';$('startBtn').textContent='再玩一次 →';$('overlay').classList.remove('hidden')}
$('startBtn').addEventListener('click',start);$('restartBtn').addEventListener('click',start);$('continueBtn').addEventListener('click',()=>{if(!loadGame())start()});$('saveBtn').addEventListener('click',()=>{const ok=saveGame(true);alert(ok?'保存成功！游戏进度已保存在当前浏览器。':'保存失败！请检查浏览器是否允许此网站使用本地存储。')});$('loadBtn').addEventListener('click',()=>{if(!hasSave()){alert('当前没有存档，请先点击“保存进度”。');refreshSaveUI();return}if(loadGame())alert('读取成功！已恢复上次保存的游戏进度。');else alert('读取失败：存档可能损坏，请重新保存。')});c.addEventListener('pointerdown',act);window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();act()}});setInterval(()=>{if(running){time--;hud();saveGame();if(time<=0){saveGame();finish()}}},1000);window.addEventListener('pagehide',saveGame);spawn();render();hud();refreshSaveUI();
})();