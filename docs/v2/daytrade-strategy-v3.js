/* Experimental research dashboard. Read-only public market data; no broker access. */
(()=>{
'use strict';
const E=window.InukoDaytradeRiskV2;
if(!E)return;
let host=null, market=null,candidates=[],date='',loading=false,loaded=0;
const $=(s,p=document)=>p.querySelector(s);
const weights=[25,20,20,20,15];
const labels=['加權／櫃買月季線結構','全市場漲跌家數廣度','法人現貨及族群資金','期貨及散戶多空','台幣／VIX／Put-Call'];
const n=v=>v==null||String(v).trim()===''?null:Number.isFinite(Number(v))?Number(v):null;
const fmt=x=>Number.isFinite(x)?x.toFixed(1):'—';
function init(){
 if(host||!$('#radarPanel'))return;
 host=document.createElement('section');host.id='inukoDaytradeV3';host.className='panel';host.hidden=true;
 host.style.cssText='margin:12px 0;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink)';
 host.innerHTML='<h3 style="margin:0 0 10px">當沖作戰 3.0・研究版</h3><div id="dt3Candidates"></div><details><summary>市場溫度與資料覆蓋</summary><p id="dt3Date"></p><label>時段 <select id="dt3Session"><option value="close">最近完成盤後／盤前參考</option><option value="live">盤中（人工核對）</option></select></label><div id="dt3Components"></div><p id="dt3Temperature" aria-live="polite"></p><small>0–100 分以中性 50、偏弱低分、偏強高分輸入。權重為試行，只有五項皆有資料才顯示總分；手動分數不是自動行情，請確認同一時段。35 以下偏弱、65 以上偏強，不代表買賣訊號。</small><p><button type="button" id="dt3Reset">清除手動補值／重取盤後</button></p></details><details><summary>個股補充指標與波動檢核</summary><p>手動輸入同一交易日數據，成交量與法人淨買超使用相同單位。ATR14 請使用已完成日K數值；未取得請留空。</p><div id="dt3Indicators" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px"></div><p id="dt3Metrics" aria-live="polite"></p></details>';
 const form=$('#dt3Components',host);
 labels.forEach((label,i)=>{
   const d=document.createElement('label');d.style.cssText='display:grid;grid-template-columns:1fr 82px;gap:6px;margin:8px 0;align-items:center';
   const h=document.createElement('span');h.textContent=label+'（'+weights[i]+'分）';const small=document.createElement('small');small.id='dt3Source'+i;small.style.display='block';h.appendChild(small);
   const inp=document.createElement('input');inp.type='number';inp.min='0';inp.max='100';inp.step='any';inp.inputMode='decimal';inp.placeholder='待補';inp.dataset.part=String(i);inp.style.cssText='width:100%;min-width:0;font-size:16px';d.append(h,inp);form.appendChild(d);
 });
 for(const [k,label] of [['high','昨日最高'],['low','昨日最低'],['close','昨日收盤'],['net','法人淨買賣超'],['volume','成交量'],['atr','ATR14（元）']]){
   const d=document.createElement('label');d.textContent=label;const inp=document.createElement('input');inp.type='number';inp.step='any';inp.inputMode='decimal';inp.dataset.indicator=k;inp.style.cssText='display:block;width:100%;min-width:0;font-size:16px';d.appendChild(inp);$('#dt3Indicators',host).appendChild(d);
 }
 $('#radarPanel').insertAdjacentElement('beforebegin',host);
 host.addEventListener('input',e=>{if(e.target.dataset.part!==undefined)e.target.dataset.manual='1';if(e.target.id==='dt3Session')reset(false);renderMarket();renderIndicators()});
 $('#dt3Reset',host).addEventListener('click',()=>{reset(true);loadMarket(true)});
 renderCandidates();
}
function reset(clearMode){host.querySelectorAll('[data-part]').forEach(x=>{x.value='';delete x.dataset.manual});if(clearMode)$('#dt3Session',host).value='close';renderMarket()}
async function loadMarket(force=false){
 if(loading||!force&&Date.now()-loaded<120000)return;loading=true;
 try{const r=await fetch('../data/market.json',{cache:'no-store'});if(!r.ok)throw Error('market');const j=await r.json();market=j?.trade_date&&j.data_complete===true?j:null;loaded=Date.now()}catch{market=null}finally{loading=false;renderMarket()}
}
function renderMarket(){
 if(!host)return;
 const live=$('#dt3Session',host).value==='live',parts=[null,null,null,null,null];
 // Only use auditable raw breadth and both indexes above the provided month/quarter averages.
 if(!live&&market){
   const idx=[market.taiex,market.otc];const marks=[];
   for(const x of idx){for(const ma of ['ma20','ma60']){const price=n(x?.close),avg=n(x?.[ma]);if(price>0&&avg>0&&x.date===market.trade_date)marks.push(price>=avg?100:0)}}
   if(marks.length===4)parts[0]=marks.reduce((a,b)=>a+b,0)/4;
   const breadth=n(market.breadth_up_pct);if(breadth!=null&&breadth>=0&&breadth<=100)parts[1]=breadth;
 }
 $('#dt3Date',host).textContent=live?'盤中人工核對｜'+E.taipeiDate(new Date()):market?'盤後資料日 '+market.trade_date+'｜僅供盤前參考，不視為即時': '盤後資料待補';
 const values=[...host.querySelectorAll('[data-part]')].map((el,i)=>{
   let source='待補（不可假設中性）';
   if(el.dataset.manual==='1'){source='人工評分';}
   else{el.value=parts[i]??'';if(parts[i]!=null)source='盤後原始資料';}
   $('#dt3Source'+i,host).textContent=source;return n(el.value);
 });
 const r=E.temperature(values);$('#dt3Temperature',host).textContent=r.score==null?'資料覆蓋 '+r.coverage+'／100；目前已知貢獻 '+fmt(r.knownPoints)+' 分，總溫度待補。':'市場溫度 '+r.score+'／100｜'+(r.score<35?'偏弱':r.score>65?'偏強':'震盪')+'（研究用）';
}
function renderIndicators(){
 if(!host)return;const o={};host.querySelectorAll('[data-indicator]').forEach(el=>o[el.dataset.indicator]=el.value);
 const cl=E.closePosition(o.high,o.low,o.close),nb=E.netBuyShare(o.net,o.volume),atr=n(o.atr),c=n(o.close);
 $('#dt3Metrics',host).textContent='收盤力道 '+fmt(cl)+'%｜法人淨買超相對成交量 '+fmt(nb)+'%｜ATR14 '+(atr>0&&c>0?fmt(atr/c*100)+'%':'—')+'。ATR 高低僅供判斷合理停損，不自動縮短支撐距離。';
}
function renderCandidates(){
 if(!host)return;
 const d=$('#dt3Candidates',host);d.replaceChildren();const h=document.createElement('p');h.textContent=date?'當沖候選（'+date+'）｜既有即時評分，最多5檔，尚未通過個人風控':'當沖候選待驗證';d.append(h);
 if(!candidates.length){const p=document.createElement('small');p.textContent='尚無符合既有即時資料條件的候選；不以舊資料補足。';d.append(p)}
 for(const x of candidates){const b=document.createElement('button');b.type='button';b.style.cssText='display:block;width:100%;margin:5px 0;text-align:left;padding:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:8px';b.textContent=x.code+' '+x.name+'｜當沖 '+x.score+'｜'+x.status+'｜設定風控';b.onclick=()=>{const f=$('#sopSetupForm');if(!f)return;f.elements.code.value=x.code;f.elements.entry.value=x.price;['trigger','stop','target','target2'].forEach(k=>f.elements[k].value='');f.elements.eligible.checked=false;$('#sopDetails').open=true;f.dispatchEvent(new Event('input',{bubbles:true}));f.scrollIntoView({block:'center',behavior:'smooth'})};d.append(b)}
}
function sync(){init();if(!host)return;host.hidden=!$('.tab.active[data-view="daytrade"]');if(!host.hidden){loadMarket();renderMarket();renderIndicators();renderCandidates()}}
document.addEventListener('inuko:daytrade-candidates-v3',e=>{candidates=Array.isArray(e.detail?.rows)?e.detail.rows:[];date=String(e.detail?.date||'');sync()});
document.addEventListener('radar:view-rendered',sync);
document.addEventListener('radar:data-reloaded',()=>{candidates=[];date='';sync()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();
})();
