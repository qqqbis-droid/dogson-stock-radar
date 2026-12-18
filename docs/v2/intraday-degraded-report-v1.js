/* Independent degraded-day quote panel. Never modifies manifest, stock scores, orders or rankings. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)api.boot(root);
})(typeof window!=="undefined"?window:null,function(){
"use strict";
const SOURCE="https://raw.githubusercontent.com/qqqbis-droid/dogson-stock-radar/main/docs/data/intraday_recovery.json";
function taipeiDate(value=new Date()){
  const d=new Date(value);
  if(!Number.isFinite(d.getTime()))return "";
  const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);
  const x=Object.fromEntries(p.map(i=>[i.type,i.value]));return x.year+"-"+x.month+"-"+x.day;
}
function clock(value=new Date()){
  const d=new Date(value);
  if(!Number.isFinite(d.getTime()))return "";
  return new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Taipei",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(d);
}
function active(view,canonical,now=new Date()){
  if(!["intraday","daytrade"].includes(view)||!canonical)return false;
  const t=clock(now),day=taipeiDate(now);const wd=new Date(day+"T00:00:00Z").getUTCDay();
  if(wd===0||wd===6||t<"09:00:00"||t>"13:40:00")return false;
  const asof=Date.parse(canonical.asOf||"");
  const age=(now.getTime()-asof)/60000;
  return !(canonical.date===day&&canonical.phase==="LIVE"&&Number.isFinite(age)&&age>=-2&&age<=12);
}
function nonnegInt(x){return Number.isInteger(x)&&x>=0}
function parseReport(j,now=new Date()){
  const today=taipeiDate(now),reported=Date.parse(j?.reported_at||"");
  if(!j||j.schema!==1||j.actionable!==false||j.trade_date!==today||taipeiDate(reported)!==today||!Number.isFinite(reported)||reported>now.getTime()+60000||
    !nonnegInt(j.requested)||j.requested===0||!nonnegInt(j.official_snapshot_rows)||j.official_snapshot_rows>j.requested||
    !nonnegInt(j.minimum_snapshot_rows)||j.minimum_snapshot_rows>j.requested||!Array.isArray(j.quotes))return null;
  const seen=new Set();
  const quotes=j.quotes.filter(q=>{
    if(!q||!/^\d{4,6}$/.test(String(q.code))||q.trade_date!==today||q.source!=="TWSE MIS matched trade"||
      !/^\d{2}:\d{2}:\d{2}$/.test(String(q.trade_time))||q.trade_time<"09:00:00"||q.trade_time>"13:35:00"||
      !Number.isFinite(q.price)||q.price<=0||seen.has(String(q.code)))return false;
    const t=Date.parse(today+"T"+q.trade_time+"+08:00");
    if(!Number.isFinite(t)||t>reported+60000||t>now.getTime()+60000)return false;
    seen.add(String(q.code));return true;
  }).sort((a,b)=>String(a.code).localeCompare(String(b.code)));
  return {...j,quotes,reportedMillis:reported};
}
function boot(win){
  const doc=win.document,$=s=>doc.querySelector(s);
  let panel=null,ctx=null,report=null,loading=false,lastAttempt=0,error="",timer=null;
  const make=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
  function ensure(){
    if(panel||!$("#healthBanner"))return;
    const style=make("style");style.textContent=`
#intradayRecoveryPanel{margin:12px 0;padding:14px;border:1px solid #d7aa82;border-radius:14px;background:var(--card,#fff);color:var(--ink,#26352e)}
#intradayRecoveryPanel[hidden]{display:none!important}#intradayRecoveryPanel h3{font-size:1rem;margin:0}#intradayRecoveryPanel p{margin:8px 0;line-height:1.55;font-size:.78rem}
#intradayRecoveryPanel .irp-head{display:flex;align-items:center;justify-content:space-between;gap:8px}#intradayRecoveryPanel button{min-height:36px;border:1px solid var(--line,#c6d2c8);border-radius:9px;background:var(--soft,#edf2ee);color:var(--ink,#26352e);font-weight:700;padding:6px 10px}
#intradayRecoveryPanel .irp-warn{padding:8px 10px;background:#9b541015;color:var(--ink,#26352e);border-left:3px solid #bc782e;border-radius:8px}
#intradayRecoveryPanel input{width:100%;font-size:16px;box-sizing:border-box;padding:9px;border-radius:8px;border:1px solid var(--line,#c6d2c8);background:var(--card,#fff);color:var(--ink,#26352e)}
#intradayRecoveryPanel .irp-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:9px 0;border-bottom:1px solid var(--line,#dce2da);font-size:.8rem}
#intradayRecoveryPanel .irp-row small{font-size:.68rem;color:var(--muted,#6b746c);grid-column:1/-1}#intradayRecoveryPanel .irp-row strong{font-variant-numeric:tabular-nums}
#intradayRecoveryPanel .irp-caption{color:var(--muted,#6b746c);font-size:.72rem}
`;doc.head.appendChild(style);
    panel=make("section");panel.id="intradayRecoveryPanel";panel.hidden=true;panel.setAttribute("aria-label","今日備援行情");
    const head=make("div",null,"irp-head");head.append(make("h3","今日備援行情"));const btn=make("button","重查備援");btn.type="button";btn.id="irpRefresh";btn.addEventListener("click",()=>refresh(true));head.append(btn);panel.append(head);
    const warning=make("p","正常盤中更新未通過驗證；本區只列官方來源已觀察到的成交價，不參與當沖評分、排行或進出場訊號。","irp-warn");panel.append(warning);
    const status=make("p","備援資料待載入","irp-caption");status.id="irpStatus";status.setAttribute("aria-live","polite");panel.append(status);
    const details=make("details");details.id="irpDetails";const summary=make("summary","搜尋已取得成交價的個股");details.append(summary);
    const input=make("input");input.id="irpSearch";input.type="search";input.placeholder="股票代號／名稱";input.setAttribute("aria-label","搜尋備援成交價");input.addEventListener("input",drawRows);details.append(input);
    const list=make("div");list.id="irpRows";details.append(list);panel.append(details);
    $("#healthBanner").insertAdjacentElement("afterend",panel);
  }
  function drawRows(){
    if(!panel)return;
    const list=$("#irpRows");list.replaceChildren();
    const q=$("#irpSearch").value.trim().toLowerCase(),now=Date.now();
    const matching=(report?.quotes||[]).filter(x=>!q||String(x.code).toLowerCase().includes(q)||String(x.name||"").toLowerCase().includes(q));
    if(!matching.length){list.append(make("p",q?"此股尚無備援成交紀錄；不補昨日價。":"沒有已驗證的成交價。","irp-caption"));return}
    const shown=matching.slice(0,q?30:12);
    for(const v of shown){
      const row=make("div",null,"irp-row");row.append(make("span",String(v.code)+" "+String(v.name||"")));
      row.append(make("strong",Number(v.price).toLocaleString("zh-TW",{maximumFractionDigits:2})+" 元"));
      const age=Math.max(0,Math.floor((now-Date.parse(v.trade_date+"T"+v.trade_time+"+08:00"))/60000));
      const ch=Number.isFinite(v.change_pct)?"｜"+(v.change_pct>0?"+":"")+v.change_pct.toFixed(2)+"%":"";
      row.append(make("small",v.trade_date+" "+v.trade_time+ch+"｜最後觀察成交，約 "+age+" 分鐘前"+(age>7?"（已過時）":"（僅供核對）")));list.append(row);
    }
    if(matching.length>shown.length)list.append(make("p","另有 "+(matching.length-shown.length)+" 檔，請輸入代號搜尋。","irp-caption"));
  }
  function draw(){
    ensure();if(!panel)return;
    const show=active(ctx?.view,ctx,new Date());panel.hidden=!show;
    if(!show)return;
    if(report&&report.trade_date!==taipeiDate())report=null;
    const s=$("#irpStatus"),btn=$("#irpRefresh");btn.disabled=loading;
    if(report){
      const age=Math.max(0,Math.floor((Date.now()-report.reportedMillis)/60000));
      const ratio=(report.official_snapshot_rows/report.requested*100).toFixed(1);
      s.textContent="整理時間 "+report.trade_date+" "+clock(report.reportedMillis)+"｜快照 "+report.official_snapshot_rows+"/"+report.requested+"（"+ratio+"%）｜已驗證成交 "+report.quotes.length+" 檔；"+(age>7?"備援已過時，":"")+"全部僅供核對。"+(error?" "+error:"");
    }else s.textContent=loading?"正在讀取獨立備援資料…":error||"目前沒有同日可驗證的備援報告。";
    drawRows();
  }
  async function refresh(force=false){
    if(!active(ctx?.view,ctx,new Date())||loading||(!force&&Date.now()-lastAttempt<90000))return;
    loading=true;lastAttempt=Date.now();draw();
    const ac=new AbortController(),t=setTimeout(()=>ac.abort(),8000);
    try{
      // Raw public GitHub file is independent from the previous Pages bundle.
      const r=await win.fetch(SOURCE+"?m="+Math.floor(Date.now()/60000),{cache:"no-store",signal:ac.signal});
      if(!r.ok)throw Error("HTTP "+r.status);
      const valid=parseReport(await r.json());
      if(!valid){report=null;error="尚未取得今日合格的備援報告。"}
      else if(!report||valid.reportedMillis>=report.reportedMillis){report=valid;error=""}
    }catch(e){error="本次未取得最新備援，請稍後重查。"}
    finally{clearTimeout(t);loading=false;draw()}
  }
  doc.addEventListener("radar:view-rendered",e=>{
     ctx={view:e.detail?.view,date:e.detail?.date,asOf:e.detail?.asOf,phase:e.detail?.phase};draw();refresh();
  });
  doc.addEventListener("visibilitychange",()=>{if(!doc.hidden){draw();refresh()}});
  timer=win.setInterval(()=>{draw();refresh()},90000);
}
return{parseReport,active,taipeiDate,clock,boot};
});