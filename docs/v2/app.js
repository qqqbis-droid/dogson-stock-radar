const state={
  view:"intraday",closeMode:"swing",manifest:null,cache:{},visibleCount:15,quickFilter:"",
  filterStage:"",filterAction:"",filterPosition:"",filterSector:"",
  search:"",externalSearch:[],loading:false,searchTimer:null,
  livePollTimer:null,livePollBusy:false,lastAutoCheckAt:0
};

const NEXT_DAY_ELITE={qualityMin:75,positionMin:65,confidenceMin:80};

const missionConfig={
  intraday:{label:"🔎 找波段｜現在先盯誰",title:"盤中優先",summary:"decision_intraday_summary",index:"decision_intraday_index",detail:"decision_intraday_detail",scoreKey:"intraday_momentum_score",scoreLabel:"盤中動能",stats:"intraday"},
  close:{label:"🌙 盤後作戰｜明天先準備誰",title:"明日優先",summary:"decision_close_summary",index:"decision_close_index",detail:"decision_close_detail",scoreKey:"swing_quality_score",scoreLabel:"波段品質",stats:"close"},
  portfolio:{label:"💼 我的庫存｜先處理風險",title:"持倉注意力",summary:null,index:null,detail:null,scoreKey:"swing_quality_score",scoreLabel:"波段品質",stats:null},
  daytrade:{label:"🎯 當沖執行｜只做可執行訊號",title:"當沖候選",summary:"decision_daytrade_summary",index:"decision_daytrade_index",detail:"decision_daytrade_detail",scoreKey:"daytrade_score",scoreLabel:"當沖分",stats:"daytrade"}
};

const stageLabel={OBSERVE:"觀察",SETUP:"蓄勢待發",LAUNCH:"剛啟動",TREND:"趨勢持有",PULLBACK_TEST:"回踩觀察",PULLBACK_CONFIRMED:"回踩承接",WEAKENING:"轉弱警戒",FAILED:"結構失效"};
const actionLabel={WATCH:"觀察",WAIT_TRIGGER:"等觸發",SMALL_TEST:"小量試單候選",WAIT_PULLBACK:"等回踩",HOLD:"續抱",ADD_ON_CONFIRM:"確認後加碼候選",DO_NOT_CHASE:"過熱不追",REDUCE_WATCH:"減碼觀察",EXIT_PRIORITY:"優先出場",DATA_STALE:"資料失效"};
const freshnessLabel={LIVE:"即時",FRESH:"新鮮",FROZEN:"收盤定格",STALE:"過期",UNKNOWN:"未知"};
const ignitionStageLabel={"蓄勢":"蓄勢","剛點火":"剛點火","突破回踩":"突破回踩","已發動等回踩":"等回踩","末端過熱／不追":"過熱不追","觀察":"觀察"};
const bucketLabel={TRIGGER_READY:"觸發就緒",WAIT_TRIGGER:"等待觸發",TREND_MONITOR:"趨勢追蹤",WAIT_PULLBACK:"等待回踩",RESEARCH_ONLY:"研究觀察",NEXT_DAY_READY:"明日候選",BREAKOUT_WATCH:"突破觀察",PULLBACK_WATCH:"回踩觀察",TREND_QUALITY:"趨勢品質",RESEARCH:"研究觀察",RISK:"風險優先",ACTIONABLE_NOW:"可執行",NO_TRADE:"不交易",STALE:"資料失效"};

const quickFilterConfig={
  intraday:{title:"盤中雷達快篩",subtitle:"點一下快速縮小名單，可再搭配下方條件",items:[
    {key:"TRIGGER_READY",label:"觸發就緒",icon:"⚡",note:"條件已靠近執行",kind:"bucket",values:["TRIGGER_READY"],tone:"go"},
    {key:"WAIT_TRIGGER",label:"等待觸發",icon:"⏳",note:"差最後一個訊號",kind:"bucket",values:["WAIT_TRIGGER"],tone:"wait"},
    {key:"TREND_MONITOR",label:"趨勢追蹤",icon:"↗",note:"結構仍在延續",kind:"bucket",values:["TREND_MONITOR"],tone:"trend"},
    {key:"RISK",label:"風險",icon:"!",note:"先看風險訊號",kind:"bucket",values:["RISK"],tone:"risk"}
  ]},
  close:{title:"明日作戰｜進場分流",subtitle:"資料待補與風險否決分開列；依同日 S1／R1 與風險報酬比完成第二層審核",items:[
    {key:"PLAN_LAYOUT",label:"布局優先",icon:"✓",note:"位置與風報比通過，隔日仍須量價確認",kind:"plan",lane:"LAYOUT",tone:"go"},
    {key:"PLAN_WAIT",label:"等待觸發",icon:"⏳",note:"等突破、回踩或確認條件",kind:"plan",lane:"WAIT",tone:"wait"},
    {key:"PLAN_PENDING",label:"資料待補",icon:"?",note:"S1／R1 缺漏或尚未驗證；只觀察、不開新倉",kind:"plan",lane:"PENDING",tone:"wait"},
    {key:"PLAN_BLOCKED",label:"暫不進場",icon:"!",note:"已確認追價風險、風報比不足或結構失效",kind:"plan",lane:"BLOCKED",tone:"risk"},
    {key:"NEXT_DAY_READY",label:"品質合格",icon:"✦",note:"僅第一層品質池，不代表明天可買",kind:"elite",values:["NEXT_DAY_READY"],tone:"neutral"}
  ]},
  daytrade:{title:"當沖執行快篩",subtitle:"先分執行狀態，再搭配位置與族群",items:[
    {key:"ACTIONABLE_NOW",label:"可執行",icon:"◎",note:"條件同步較完整",kind:"bucket",values:["ACTIONABLE_NOW"],tone:"go"},
    {key:"WAIT_TRIGGER",label:"等待觸發",icon:"⏳",note:"尚未完成觸發",kind:"bucket",values:["WAIT_TRIGGER"],tone:"wait"},
    {key:"NO_TRADE",label:"不交易",icon:"—",note:"目前不符合執行",kind:"bucket",values:["NO_TRADE"],tone:"neutral"},
    {key:"STALE",label:"資料失效",icon:"!",note:"資料不足不執行",kind:"bucket",values:["STALE"],tone:"risk"}
  ]}
};
const ignitionQuickFilter={title:"🔥 點火雷達快篩",subtitle:"找還沒離起漲點太遠的蓄勢／剛點火，不把末端噴出當機會",items:[
  {key:"IGNITION",label:"剛點火",icon:"🔥",note:"突破＋量能＋共振同步",kind:"ignition_stage",values:["剛點火"],tone:"go"},
  {key:"SETUP",label:"蓄勢",icon:"⌛",note:"平台附近等待正式突破",kind:"ignition_stage",values:["蓄勢"],tone:"trend"},
  {key:"RETEST",label:"突破回踩",icon:"↘",note:"回測突破帶看承接",kind:"ignition_stage",values:["突破回踩"],tone:"wait"},
  {key:"WAIT_PULLBACK",label:"等回踩",icon:"↩",note:"已發動但位置不宜追",kind:"ignition_stage",values:["已發動等回踩"],tone:"wait"},
  {key:"OVERHEAT",label:"過熱不追",icon:"!",note:"Gate 已限制追價",kind:"ignition_stage",values:["末端過熱／不追"],tone:"risk"}
]};

const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const num=v=>v==null||v===''||Number.isNaN(Number(v))?null:Number(v);
const fmt=(v,d=1)=>num(v)==null?"—":Number(v).toLocaleString("zh-TW",{maximumFractionDigits:d});
const priceFmt=v=>num(v)==null?"—":Number(v).toLocaleString("zh-TW",{maximumFractionDigits:2});
const compact=v=>num(v)==null?"—":new Intl.NumberFormat("zh-TW",{notation:"compact",maximumFractionDigits:1}).format(Number(v));
const signedPct=v=>num(v)==null?"—":`${Number(v)>0?"+":""}${fmt(v,2)}%`;
const isIgnitionMode=()=>state.view==="close"&&state.closeMode==="ignition";

function fail(message){
  const b=$("#healthBanner");
  if(b){b.classList.remove("hidden");b.textContent=`資料契約錯誤：${message}`}
  throw new Error(message);
}
async function getJson(url){
  const r=await fetch(url,{cache:"no-store"});
  if(!r.ok)fail(`${url} HTTP ${r.status}`);
  return r.json();
}
function assertSameBuild(objOrList,buildId,name){
  const arr=Array.isArray(objOrList)?objOrList:[objOrList];
  for(const x of arr){if(x?.build_id&&x.build_id!==buildId)fail(`${name} build_id 不一致`)}
}
async function dataset(key){
  if(!key)return null;
  if(state.cache[key])return state.cache[key];
  const meta=state.manifest?.datasets?.[key];
  if(!meta)return null;
  const data=await getJson(meta.url);
  assertSameBuild(Array.isArray(data)?data:(data?.items?Object.values(data.items):data),state.manifest.active_build_id,key);
  state.cache[key]=data;
  return data;
}

function phaseLabel(p){return({PRE_OPEN:"盤前",LIVE:"盤中",CLOSE_FREEZE:"收盤定格",POST_CLOSE:"盤後",NEXT_DAY:"隔日準備"})[p]||p||"—"}
function actionTone(d){
  if(isIgnitionMode()){
    const st=String(d.ignition_stage||""),ex=String(d.ignition_execution_state||"");
    if(ex==="NO_CHASE"||st==="末端過熱／不追")return"risk";
    if(d.ignition_execution_ready===true||["READY","RETEST_READY"].includes(ex))return"go";
    if(["WAIT_BREAKOUT","WAIT_PULLBACK","WAIT_CONFIRM","WAIT_POSITION"].includes(ex)||["蓄勢","已發動等回踩","剛點火","突破回踩"].includes(st))return"wait";
    return"neutral";
  }
  if(d.action_state==="DATA_STALE")return"stale";
  if(["EXIT_PRIORITY","REDUCE_WATCH"].includes(d.action_state)||["FAILED","WEAKENING"].includes(d.lifecycle_stage))return"risk";
  if(d.actionable)return"go";
  if(["WAIT_TRIGGER","WAIT_PULLBACK","DO_NOT_CHASE"].includes(d.action_state))return"wait";
  return"neutral";
}
function verifiedIgnition(d){
  return d?.ignition_model_version==="inuko-ignition-v2.0"
    &&num(d.scores?.ignition_score)!=null
    &&num(d.ignition_rank)>0&&num(d.ignition_confidence)!=null;
}
function scoreFor(d){if(isIgnitionMode())return verifiedIgnition(d)?d.scores.ignition_score:null;const cfg=missionConfig[state.view],s=d.scores||{};return s[cfg.scoreKey]}
function summaryRows(){const cfg=missionConfig[state.view];return cfg?.summary?(state.cache[cfg.summary]||[]):[]}
function missionPhase(){if(state.view==="close")return"CLOSE_FREEZE";if(state.view==="portfolio")return"POST_CLOSE";return summaryRows()[0]?.session_phase||state.manifest?.session_phase}
function missionDate(){const cfg=missionConfig[state.view],meta=cfg?.summary?state.manifest?.datasets?.[cfg.summary]:null;return String(meta?.as_of||state.manifest?.trade_date||"").slice(0,10)}
function missionTime(){const cfg=missionConfig[state.view],meta=cfg?.summary?state.manifest?.datasets?.[cfg.summary]:null;return meta?.as_of||null}
function missionKnownAt(){const cfg=missionConfig[state.view],meta=cfg?.summary?state.manifest?.datasets?.[cfg.summary]:null,row=summaryRows()[0]||null;return row?.known_at||meta?.known_at||null}
function stamp16(v){return String(v||"").replace("T"," ").slice(0,16)}
function stampMDHM(v){
  const s=String(v||"");
  const m=s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m?Number(m[2])+"/"+Number(m[3])+" "+m[4]+":"+m[5]:stamp16(v);
}
function displayFreshness(d){if(state.view==="close"&&["FRESH","FROZEN"].includes(d.freshness))return"盤後定格";return freshnessLabel[d.freshness]||d.freshness||"—"}
function humanReason(text){
  let s=String(text||"").trim();
  s=s.replace(/^20日突破$/,"突破20日高點").replace(/^3日突破$/,"突破近3日高點");
  s=s.replace(/^量比\s*([\d.]+)x$/i,(_,x)=>`量能約平常 ${fmt(x,1)} 倍`);
  s=s.replace(/^距20MA\s*([+-]?[\d.]+%)$/i,(_,x)=>`距20日線 ${x}`);
  s=s.replace(/^均線多頭$/,"短中期均線偏多");
  return s;
}
function humanBlock(text){return String(text||"").trim().replace(/Trigger/g,"觸發條件").replace(/風險 Gate/g,"風險條件")}

function validSessionQuote(row,sessionDate){
  const q=row?.quote||{},px=num(q.price);
  const quoteDay=String(q.quote_time||row?.as_of||'').slice(0,10);
  return px!=null&&px>0&&quoteDay===sessionDate;
}
// The full-universe ranking index can omit quotes/confidence which are already
// present in the same-build top-15 summary. Use that evidence to fill *only*
// display cells. Never modify action states, scores, ordering or execution gate.
function displayEvidenceRow(row,summary,date,build){
  const code=String(row?.code||'');
  const latest=summary?.get(code);
  if(!latest||String(latest.build_id||'')!==String(build||'')||
     String(latest.as_of||'').slice(0,10)!==date)return row;
  const baseGood=validSessionQuote(row,date),summaryGood=validSessionQuote(latest,date);
  // If both are same-session quotes, use the later actual quote clock.
  const quote=baseGood&&summaryGood
    ?(String(latest.quote.quote_time||'')>String(row.quote.quote_time||'')?latest.quote:row.quote)
    :baseGood?row.quote:summaryGood?latest.quote:row.quote;
  const confidence=num(row?.data_confidence)==null?latest.data_confidence:row.data_confidence;
  if(quote===row.quote&&confidence===row.data_confidence)return row;
  return {...row,quote,data_confidence:confidence};
}
function quoteHtml(d){
  const q=d.quote||{},p=num(q.price),chg=num(q.day_change_pct),cls=chg==null?"flat":chg>0?"rise":chg<0?"fall":"flat";
  let vol="量資料待補";
  if(state.view!=="close"&&num(q.pace)!=null)vol=`量速 ${fmt(q.pace,1)}x`;
  else if(num(q.relative_volume)!=null)vol=`量比 ${fmt(q.relative_volume,2)}x`;
  else if(num(q.volume)!=null){const unit=q.volume_unit==="SHARES"?"股":q.volume_unit==="LOTS"?"張":"";vol=`量 ${compact(q.volume)}${unit}`}
  const turnover=num(q.turnover_value_twd)!=null?`<div class="quote-turnover">成交值 ${compact(q.turnover_value_twd)}元</div>`:"";
  const day=missionDate(),sourceDate=String(q.quote_time||"").slice(0,10);
  const clock=String(q.quote_time||"").slice(11,16);
  const verified=(p!=null&&p>0&&sourceDate===day);
  const showPrice=state.view==="close"||verified;
  const timeNote=state.view!=="close"&&verified&&clock
    ?`<div class="quote-asof">成交時間 ${esc(clock)} · 非逐筆即時</div>`
    :"";
  return `<div class="quote-strip"><div class="quote-price">${showPrice?priceFmt(p):"—"}</div><div class="quote-change ${cls}">${showPrice?signedPct(chg):"—"}</div><div class="quote-volume">${esc(vol)}</div>${turnover}${timeNote}</div>`;
}
function rankText(d){if(isIgnitionMode())return verifiedIgnition(d)?"🔥 點火 #"+d.ignition_rank:"🔥 點火資料待驗";if(state.view==="close"&&d.opportunity_bucket==="NEXT_DAY_READY")return "品質候選 #"+(d.opportunity_rank??"—");if(["intraday","daytrade"].includes(state.view)&&d.action_state==="DATA_STALE")return "資料待驗 · 不列排名";return `${bucketLabel[d.opportunity_bucket]||"排序"} #${d.opportunity_rank??"—"}`}
function sectorDisplay(d){
 const primary=String(d?.primary_group||"").trim();
 if(primary)return primary;
 const industry=String(d?.industry||d?.industry_name||d?.official_industry||d?.sector_name||d?.official_sector||"").trim();
 return industry?industry:"分類待補";
}
function sectorFilterKey(d){return String(d?.primary_group||d?.industry||d?.industry_name||d?.official_industry||"").trim()}

function quickSpec(){return isIgnitionMode()?ignitionQuickFilter:(quickFilterConfig[state.view]||null)}
function activeQuickItem(){return quickSpec()?.items?.find(x=>x.key===state.quickFilter)||null}
function isNextDayElite(d){
  const s=d?.scores||{};
  return d?.opportunity_bucket==="NEXT_DAY_READY"
    && num(s.swing_quality_score)!=null&&num(s.swing_quality_score)>=NEXT_DAY_ELITE.qualityMin
    && num(s.entry_position_score)!=null&&num(s.entry_position_score)>=NEXT_DAY_ELITE.positionMin
    && num(d?.data_confidence)!=null&&num(d.data_confidence)>=NEXT_DAY_ELITE.confidenceMin
    && !["WEAKENING","FAILED"].includes(d?.lifecycle_stage)
    && !["DO_NOT_CHASE","REDUCE_WATCH","EXIT_PRIORITY","DATA_STALE"].includes(d?.action_state);
}
// Shared by the verified second-stage auditor and the quality-filter UI.
window.InukoNextDayElite=isNextDayElite;
function quickMatch(d){
  const q=activeQuickItem();
  if(!q)return true;
  if(isIgnitionMode()&&q.kind==="ignition_stage")return q.values.includes(d.ignition_stage);
  if(state.view==="close"&&q.kind==="plan")return isNextDayElite(d)&&window.InukoCloseOps?.laneFor?.(d.code)===q.lane;
  if(state.view==="close"&&q.key==="NEXT_DAY_READY")return isNextDayElite(d);
  return q.kind==="stage"?q.values.includes(d.lifecycle_stage):q.values.includes(d.opportunity_bucket);
}
function applyQuickRows(rows){
  const q=activeQuickItem();
  if(!q)return rows;
  return rows.filter(quickMatch);
}
function quickValue(item,buckets,stages){
  if(isIgnitionMode()&&item.kind==="ignition_stage")return (rowsForView()||[]).filter(d=>item.values.includes(d.ignition_stage)).length;
  if(state.view==="close"&&(item.kind==="plan"||item.key==="NEXT_DAY_READY")){
    const audit=window.InukoCloseOps?.laneSnapshot?.();
    if(!audit?.ready||audit.build!==state.manifest?.active_build_id)return "…";
    return item.kind==="plan"?Number(audit.counts?.[item.lane]||0):Number(audit.total||0);
  }
  const source=item.kind==="stage"?stages:buckets;
  return item.values.reduce((sum,key)=>sum+Number(source?.[key]||0),0);
}

const LIVE_POLL_MS=45000;
let viewLoadSerial=0;
function isEditingRadar(){
  const el=document.activeElement;
  return !!(el&&(el.isContentEditable||el.matches?.('input, textarea, select, [contenteditable="true"]')));
}
function isLiveAutoView(){return ["intraday","close","portfolio","daytrade"].includes(state.view)}
function manifestMissionMeta(manifest,view=state.view){const cfg=missionConfig[view];return cfg?.summary?manifest?.datasets?.[cfg.summary]:null}
function manifestMissionKey(manifest,view=state.view){const meta=manifestMissionMeta(manifest,view);return `${manifest?.active_build_id||""}|${meta?.as_of||""}`}
async function applyFreshManifest(manifest,{source="manual"}={}){
  if(manifest.schema_version!=="2.0.0"||!manifest.health?.validation_passed)throw new Error("最新資料未通過 Contract Gate");
  state.cache={};state.externalSearch=[];window.RadarUniverseSearch?.clear?.();
  state.manifest=manifest;
  showHealth();
  await loadView();
  if(hasDeepFilter()){
    const needDetail=["NEAR_SUPPORT","NEAR_RESISTANCE"].includes(state.filterPosition);
    await applyDeepFilter({needDetail});
  }
  document.dispatchEvent(new CustomEvent("radar:data-reloaded",{detail:{build:manifest.active_build_id,source}}));
}
async function checkLiveUpdate(){
  if(!isLiveAutoView()||document.hidden||state.loading||state.livePollBusy||isEditingRadar())return;
  state.livePollBusy=true;state.lastAutoCheckAt=Date.now();
  try{
    const r=await fetch(`./data/current_manifest.json?t=${Date.now()}`,{cache:"no-store"});
    if(!r.ok)return;
    const manifest=await r.json();
    if(manifest.schema_version!=="2.0.0"||!manifest.health?.validation_passed)return;
    const currentMeta=manifestMissionMeta(state.manifest),nextMeta=manifestMissionMeta(manifest);
    const currentAsOf=String(currentMeta?.as_of||""),nextAsOf=String(nextMeta?.as_of||"");
    if(currentAsOf&&nextAsOf&&nextAsOf<currentAsOf)return;
    if(manifestMissionKey(manifest)===manifestMissionKey(state.manifest))return;
    await applyFreshManifest(manifest,{source:"auto"});
  }catch(err){console.warn("live auto refresh",err)}finally{state.livePollBusy=false}
}
function startLiveAutoRefresh(){
  if(state.livePollTimer)clearInterval(state.livePollTimer);
  state.livePollTimer=setInterval(()=>checkLiveUpdate(),LIVE_POLL_MS);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkLiveUpdate()});
  window.addEventListener("focus",()=>checkLiveUpdate());
}
async function boot(){
  const manifest=await getJson("./data/current_manifest.json");
  if(manifest.schema_version!=="2.0.0")fail("不支援的 schema major");
  if(!manifest.health?.validation_passed)fail("active build validation failed");
  state.manifest=manifest;
  showHealth();
  await loadView();
  startLiveAutoRefresh();
}
async function reloadRadar(){
  if(state.loading)return;
  state.loading=true;
  const btn=$("#refreshBtn");
  if(btn){btn.disabled=true;btn.textContent="更新中…"}
  try{
    const manifest=await getJson(`./data/current_manifest.json?t=${Date.now()}`);
    if(manifest.schema_version!=="2.0.0"||!manifest.health?.validation_passed)fail("最新資料未通過 Contract Gate");
    await applyFreshManifest(manifest,{source:"manual"});
  }finally{
    state.loading=false;
    if(btn){btn.disabled=false;btn.textContent="重新整理"}
  }
}
function showHealth(){const b=$("#healthBanner");if(!b)return;b.classList.add("hidden");b.textContent=""}

async function loadView(){
  const serial=++viewLoadSerial,view=state.view,closeMode=state.closeMode;
  state.visibleCount=15;
  const cfg=missionConfig[view];
  if(state.view!=="portfolio"){
    const jobs=[dataset(cfg.summary),dataset("radar_stats")];
    if(isIgnitionMode()&&cfg.index)jobs.push(dataset(cfg.index));
    await Promise.all(jobs);
  }
  // Ignore completed fetches from a previous tab or mode switch.
  // They must never repaint the user's active screen during text entry.
  if(serial!==viewLoadSerial||state.view!==view||state.closeMode!==closeMode)return;
  renderAll();
  document.dispatchEvent(new CustomEvent("radar:view-rendered",{detail:{view:state.view,build:state.manifest?.active_build_id}}));
  if(state.view==="daytrade"){
    const date=missionDate(),today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const rows=date===today?summaryRows().filter(d=>d.freshness==="LIVE"&&d.trade_date===date&&d.action_state!=="DATA_STALE"&&d.actionable===true&&d.opportunity_bucket==="ACTIONABLE_NOW"&&num(d.data_confidence)>=60&&num(d.quote?.price)>0&&num(d.scores?.daytrade_score)!=null).sort((a,b)=>b.scores.daytrade_score-a.scores.daytrade_score).slice(0,5).map(d=>({code:String(d.code),name:String(d.name||""),score:d.scores.daytrade_score,price:d.quote.price,status:"盤中候選・需風控"})):[];
    document.dispatchEvent(new CustomEvent("inuko:daytrade-candidates-v3",{detail:{rows,date}}));
  }
}
function renderAll(){
  const cfg=missionConfig[state.view],m=state.manifest,phase=missionPhase(),date=missionDate(),time=missionTime(),knownAt=missionKnownAt();
  const dataStamp=stamp16(time||date||"—"),knownStamp=stamp16(knownAt);
  let closeSwitch="";
  if(state.view==="close"){
    closeSwitch='<div class="close-mode-switch" aria-label="盤後雷達模式">'
      +'<button type="button" data-close-mode="swing" class="'+(state.closeMode==="swing"?"active":"")+'">穩健波段</button>'
      +'<button type="button" data-close-mode="ignition" class="ignite '+(state.closeMode==="ignition"?"active":"")+'">🔥 點火雷達</button>'
      +'</div>';
  }
  const metaHtml=state.view==="close"
    ? '<div class="mission-meta"><b>'+esc(phaseLabel(phase))+'</b><span>收盤 '+esc(stampMDHM(time||date||"—"))+'</span>'+(knownAt?'<span>補齊 '+esc(stampMDHM(knownAt))+'</span>':'')+'</div>'
    : '<div class="mission-meta"><b>'+esc(phaseLabel(phase))+'</b><span>資料 '+esc(dataStamp)+'</span></div>';
  $("#mission").innerHTML='<div class="mission-head"><div class="mission-title">'+esc(cfg.label)+'</div>'+metaHtml+'</div>'+closeSwitch;
  $("#rankingTitle").textContent=isIgnitionMode()?"🔥 點火雷達｜找加速前段":cfg.title;
  $("#statusBox").innerHTML="<b>"+esc(date||"—")+"</b><br><span>"+esc(phaseLabel(phase))+"</span><br><small>"+(state.view==="close"&&knownStamp?("定格更新 "+esc(knownStamp)+" · "):"")+(m.health.validation_passed?"Contract ✓":"檢查失敗")+"</small>";
  renderRadarSummary();renderStageFilter();renderActionFilter();renderPositionFilter();renderSectorFilter();renderCards();
}

function renderRadarSummary(){
  const box=$("#radarSummary");
  if(!box)return;
  if(state.view==="portfolio"){box.innerHTML="";box.hidden=true;return}
  box.hidden=false;
  const cfg=missionConfig[state.view],spec=quickSpec(),s=state.cache.radar_stats?.missions?.[cfg.stats]||{},b=s.buckets||{},g=s.stages||{},active=activeQuickItem();
  if(!spec){box.innerHTML="";return}
  const audit=state.view==="close"&&!isIgnitionMode()?window.InukoCloseOps?.laneSnapshot?.():null;
  const audited=!!(audit?.ready&&audit.build===state.manifest?.active_build_id);
  const subtitle=state.view==="close"&&!isIgnitionMode()?(audited
    ?`第一層品質合格 ${audit.total} 檔；資料待補不等於已確認有風險，所有新倉仍須隔日量價驗證`
    :"正在核對候選股的支撐／壓力及進場風報比；完成前不顯示可布局數字"):spec.subtitle;
  box.innerHTML=`<div class="quick-filter-head"><div><b>${esc(spec.title)}</b><span>${esc(subtitle)}</span></div>${active?'<button type="button" class="quick-filter-clear" data-quick-filter-clear>清除快篩 ×</button>':'<span class="quick-filter-tip">點一下篩選</span>'}</div><div class="quick-filter-grid">${spec.items.map(item=>{
    const selected=state.quickFilter===item.key,value=quickValue(item,b,g);
    const waiting=state.view==="close"&&!isIgnitionMode()&&(item.kind==="plan"||item.kind==="elite")&&!audited;
    return `<button type="button" class="quick-filter-card ${esc(item.tone)}${selected?" active":""}" data-quick-filter="${esc(item.key)}" aria-pressed="${selected?"true":"false"}" ${waiting?'disabled aria-disabled="true"':''}><span class="quick-filter-title"><i>${esc(item.icon)}</i><b>${esc(item.label)}</b><em>${selected?"✓":""}</em></span><strong>${typeof value==="number"?value.toLocaleString("zh-TW"):esc(value)}</strong><small>${waiting?"逐檔核對中":esc(item.note)}</small></button>`;
  }).join("")}</div>`;
}
function renderStageFilter(){
  const el=$("#stageFilter");if(!el)return;const current=state.filterStage;
  if(isIgnitionMode()){
    el.innerHTML='<option value="">全部點火階段</option>'+Object.entries(ignitionStageLabel).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join("");
  }else{
    el.innerHTML=['<option value="">全部階段</option>'].concat(Object.entries(stageLabel).map(([k,v])=>'<option value="'+k+'">'+v+'</option>')).join("");
  }
  el.value=current;
}
function renderActionFilter(){
  const el=$("#actionFilter");if(!el)return;const current=state.filterAction;
  el.innerHTML=isIgnitionMode()
    ?'<option value="">全部點火狀態</option><option value="IGNITION_TEST">小量試單候選</option><option value="WAIT_BREAKOUT">等突破</option><option value="WAIT_PULLBACK">等回踩</option><option value="NO_CHASE">不追</option><option value="WATCH">觀察</option>'
    :'<option value="">全部狀態</option><option value="ACTIONABLE">可執行</option><option value="WAIT">等待</option><option value="NO_CHASE">不追</option><option value="RISK">風險優先</option><option value="STALE">資料失效</option>';
  el.value=current;
}
function renderPositionFilter(){
  const el=$("#positionFilter");if(!el)return;const current=state.filterPosition;
  el.innerHTML='<option value="">全部位置</option><option value="NEAR_SUPPORT">靠近支撐／回踩</option><option value="BREAKOUT">突破中</option><option value="NEAR_RESISTANCE">壓力偏近</option><option value="OVERHEAT">過熱不追</option>';
  el.value=current;
}
function renderSectorFilter(){
  const el=$("#sectorFilter");if(!el)return;
  const current=state.filterSector,cfg=missionConfig[state.view],rows=state.cache[cfg.index]||state.cache[cfg.summary]||[],groups=[...new Set(rows.map(sectorFilterKey).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"zh-Hant"));
  el.innerHTML='<option value="">全部族群／產業</option>'+groups.map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join("");
  el.value=groups.includes(current)?current:"";
  if(current&&!groups.includes(current))state.filterSector="";
}

async function ensureIndex(){
  const cfg=missionConfig[state.view];
  if(!cfg.index)return;
  if(!state.cache[cfg.index])await dataset(cfg.index);
  const detail=cfg.detail?state.cache[cfg.detail]:null;
  if(detail?.items){
    for(const row of state.cache[cfg.index]||[]){
      const full=detail.items[String(row.code)]||{};
      if(!row.industry)row.industry=full.industry||null;
      if(!row.primary_group)row.primary_group=full.primary_group||null;
      if(!row.secondary_groups)row.secondary_groups=full.secondary_groups||[];
      if(!row.theme_tags)row.theme_tags=full.theme_tags||[];
    }
  }
}
async function ensureDetail(){const cfg=missionConfig[state.view];if(cfg.detail&&!state.cache[cfg.detail])await dataset(cfg.detail)}
function rowsForView(){
  const cfg=missionConfig[state.view];if(state.view==="portfolio")return[];
  const rows=state.cache[cfg.index]||state.cache[cfg.summary]||[];
  if(!isIgnitionMode())return rows;
  // A close swing score and generic 100% confidence are NOT ignition scores.
  // Hide unscored entries from ignition discovery; explicit code/name search
  // still permits inspecting missing model evidence without ranking it.
  const pool=state.search.trim()?rows:rows.filter(verifiedIgnition);
  return [...pool].sort((a,b)=>(num(b.scores?.ignition_score)??-1)-(num(a.scores?.ignition_score)??-1)||(num(b.ignition_confidence)??0)-(num(a.ignition_confidence)??0)||String(a.code).localeCompare(String(b.code)));
}
function hasDeepFilter(){return Boolean(state.search.trim()||state.quickFilter||state.filterStage||state.filterAction||state.filterPosition||state.filterSector)}
function hasNonSearchFilter(){return Boolean(state.quickFilter||state.filterStage||state.filterAction||state.filterPosition||state.filterSector)}
function fullIndexLoaded(){const cfg=missionConfig[state.view];return Boolean(cfg.index&&state.cache[cfg.index])}
function filterAction(d){
  if(!state.filterAction)return true;
  if(isIgnitionMode()){
    const ex=String(d.ignition_execution_state||"");
    if(state.filterAction==="IGNITION_TEST")return d.ignition_execution_ready===true||["READY","RETEST_READY"].includes(ex);
    if(state.filterAction==="WAIT_BREAKOUT")return ex==="WAIT_BREAKOUT"||d.ignition_action==="等突破";
    if(state.filterAction==="WAIT_PULLBACK")return ["WAIT_PULLBACK","WAIT_CONFIRM","WAIT_POSITION"].includes(ex)||/等回踩|等確認|位置待補/.test(String(d.ignition_action||""));
    if(state.filterAction==="NO_CHASE")return ex==="NO_CHASE"||d.ignition_action==="不追";
    if(state.filterAction==="WATCH")return ex==="WATCH"||d.ignition_action==="觀察";
    return true;
  }
  if(state.filterAction==="ACTIONABLE")return d.actionable===true;
  if(state.filterAction==="WAIT")return["WAIT_TRIGGER","WAIT_PULLBACK"].includes(d.action_state);
  if(state.filterAction==="NO_CHASE")return d.action_state==="DO_NOT_CHASE";
  if(state.filterAction==="RISK")return["EXIT_PRIORITY","REDUCE_WATCH"].includes(d.action_state)||["FAILED","WEAKENING"].includes(d.lifecycle_stage);
  if(state.filterAction==="STALE")return d.action_state==="DATA_STALE";
  return true;
}
function positionMatch(d){
  const f=state.filterPosition;
  if(!f)return true;
  if(f==="BREAKOUT")return isIgnitionMode()?["剛點火","突破回踩"].includes(d.ignition_stage):(d.lifecycle_stage==="LAUNCH"||(d.why_now||[]).some(x=>/突破/.test(String(x))));
  if(f==="OVERHEAT")return isIgnitionMode()?d.ignition_stage==="末端過熱／不追":(d.action_state==="DO_NOT_CHASE"||(d.risk_overlays||[]).includes("OVERHEAT"));
  const cfg=missionConfig[state.view],detail=state.cache[cfg.detail]?.items?.[String(d.code)]||d,labels=(detail.score_explanations?.entry_position?.items||[]).map(x=>String(x.label||"")),texts=[...(detail.blockers||[]),...(detail.upgrade_conditions||[])].join(" ");
  if(f==="NEAR_SUPPORT")return labels.some(x=>/支撐/.test(x))||[ "突破回踩","蓄勢" ].includes(d.ignition_stage)||["PULLBACK_TEST","PULLBACK_CONFIRMED"].includes(d.lifecycle_stage)||d.action_state==="WAIT_PULLBACK";
  if(f==="NEAR_RESISTANCE")return labels.some(x=>/壓力/.test(x))||/壓力|突破/.test(texts);
  return true;
}
function emptyMessage(rows,external){
  if(hasDeepFilter()&&!external.length)return"目前沒有符合篩選條件的股票，換一個條件看看。";
  if(!rows.length&&!external.length)return"目前資料集中沒有候選；雷達會保留空結果，不會用假資料補滿。";
  return"目前沒有符合條件的股票。";
}
function outsideCard(x){
  return `<article class="card neutral outside-pool" data-code="${esc(x.code)}" role="button" tabindex="0"><div class="card-top"><div class="identity"><span class="rank">全市場 · 未排名</span><div><span class="code">${esc(x.code)} ${esc(x.name)}</span><div class="muted">${esc(x.sector_group||x.industry_name||"分類待補")} · ${esc(x.market||"")}</div></div></div><span class="badge stage">未進排名池</span></div><div class="action-line neutral"><span>○</span><b>不產生執行分</b><small>全市場搜尋</small></div><div class="reason">${esc(x._outsideReason||"目前不在雷達排名池。")}</div></article>`;
}

function radarCardIdentity(d,stage){
 // Ranking and same-row sector are context, not a competing second headline.
 const sector=sectorDisplay(d);
 return '<div class="card-top"><div class="identity">'
  +'<div class="card-identity-text"><span class="code">'+esc(d.code)+' '+esc(d.name)+'</span>'
  +'<div class="muted inuko-card-byline"><span class="rank">'+esc(rankText(d))+'</span>'
  +'<span class="inuko-sector"> · '+esc(sector)+'</span></div></div></div>'
  +'<span class="badge stage">'+esc(stage||'待驗')+'</span></div>';
}
function radarCardScores(metrics){
 return '<div class="score-row">'+metrics.map(x=>'<div class="score"><span>'+esc(x.label)+'</span><b>'+x.value+'</b></div>').join('')+'</div>';
}
function radarActionLine(tone,verdict,meta,dot='○'){
 return '<div class="action-line '+esc(tone)+'"><span class="action-symbol" aria-hidden="true">'+esc(dot)+'</span><b>'+esc(verdict)+'</b><small>'+esc(meta)+'</small></div>';
}
function radarOneLine(reason,header='觀察'){
 const val=String(reason||'').trim();return '<div class="reason"><span>'+esc(header)+'</span>'+esc(val||'尚無新的觸發證據')+'</div>';
}

function ignitionCardHtml(d,cfg){
 const s=d.scores||{},ok=verifiedIgnition(d),tone=ok?actionTone(d):"stale";
 const stage=ok?(ignitionStageLabel[d.ignition_stage]||d.ignition_stage||"模型待驗"):"模型待驗";
 const action=ok?(d.ignition_action||"等條件驗證"):"點火分數待驗";
 const confidence=ok?fmt(d.ignition_confidence,0)+"%":"—";
 const explanation=(d.ignition_execution_note||d.ignition_gate_flags?.[0]||"").trim();
 const reason=(d.ignition_reasons||[])[0];
 return '<article class="card inuko-stock-card inuko-editorial-card '+tone+'" data-ignition="1" data-code="'+esc(d.code)+'" role="button" tabindex="0" aria-label="查看 '+esc(d.code)+' '+esc(d.name)+' 個股詳情">'
  +radarCardIdentity(d,stage)+quoteHtml(d)
  +radarActionLine(tone,action,displayFreshness(d),ok&&d.ignition_execution_ready===true?"●":"○")
  +radarCardScores([{label:"點火分數",value:fmt(scoreFor(d))},{label:"進場位置",value:fmt(s.entry_position_score)},{label:"點火信心",value:confidence}])
  +radarOneLine(reason?humanReason(reason):"待突破與量能同步")
  +(explanation?'<div class="blocker"><span>條件</span>'+esc(explanation)+'</div>':'')
  +'<div class="inuko-card-foot"><span>資料日 '+esc(missionDate())+'</span><span>查看完整研究 ↗</span></div></article>';
}
function renderCards(){
  if(state.view==="portfolio"){
    $("#countText").textContent="私人資料";
    $("#cards").innerHTML="";
    $("#loadMore").classList.add("hidden");
    return;
  }
  let rows=rowsForView();
  const originalCount=rows.length,q=state.search.trim().toLowerCase(),cfg=missionConfig[state.view],indexLoaded=fullIndexLoaded(),canLoadFull=Boolean(cfg.index&&state.manifest?.datasets?.[cfg.index]),activeQuick=activeQuickItem();
  const liveMission=["intraday","daytrade"].includes(state.view);
  // Never use stale, price-less data as a top-ranked recommendation by
  // default. Search, filters and favourites still permit forensic inspection.
  const noExplicitSelection=!q&&!hasNonSearchFilter()&&!window.RadarFavorites?.only?.();
  if(liveMission&&noExplicitSelection){
    rows=rows.filter(d=>d.action_state!=="DATA_STALE"
      &&d.freshness==="LIVE"
      &&num(d.quote?.price)!=null&&num(d.quote?.price)>0
      &&num(d.data_confidence)>=60
      &&num(d.scores?.[cfg.scoreKey])!=null);
  }
  if(q)rows=rows.filter(d=>String(d.code||"").toLowerCase().includes(q)||String(d.name||"").toLowerCase().includes(q));
  rows=applyQuickRows(rows);
  if(state.filterStage)rows=rows.filter(d=>isIgnitionMode()?d.ignition_stage===state.filterStage:d.lifecycle_stage===state.filterStage);
  if(state.filterSector)rows=rows.filter(d=>sectorFilterKey(d)===state.filterSector);
  rows=rows.filter(filterAction).filter(positionMatch);
  if(window.RadarFavorites?.only?.())rows=rows.filter(d=>window.RadarFavorites.has(d.code));
  const showAllNextDay=state.view==="close"&&!isIgnitionMode()&&state.quickFilter==="NEXT_DAY_READY";
  const external=q&&!hasNonSearchFilter()&&!window.RadarFavorites?.only?.()?state.externalSearch:[],shown=showAllNextDay?rows:rows.slice(0,state.visibleCount),shownCount=shown.length+external.length,prefix=activeQuick?`${activeQuick.label} · `:"";
  $("#countText").textContent=!indexLoaded&&canLoadFull&&!hasDeepFilter()?`已顯示 ${shown.length} 檔`:`${prefix}${shownCount}/${rows.length+external.length} 檔`;

  const summaryLookup=new Map((summaryRows()||[]).map(d=>[String(d.code),d]));
  const displayDate=missionDate(),displayBuild=state.manifest?.active_build_id;
  const rankedHtml=shown.map(record=>{
    const d=displayEvidenceRow(record,summaryLookup,displayDate,displayBuild);
    if(isIgnitionMode())return ignitionCardHtml(d,cfg);
    const s=d.scores||{},closeStrategy=state.view==="close"&&!isIgnitionMode(),tone=closeStrategy?"neutral":actionTone(d),score=scoreFor(d),reason=(d.why_now||[]).slice(0,2).map(humanReason),block=(d.blockers||[])[0],fresh=displayFreshness(d);
    const verdict=closeStrategy
      ?d.action_state==="DO_NOT_CHASE"?"先不追價":d.action_state==="EXIT_PRIORITY"||d.action_state==="REDUCE_WATCH"?"風險優先":d.action_state==="WAIT_PULLBACK"?"等待回踩":d.action_state==="WAIT_TRIGGER"?"等待突破":"候選・待核對"
      :actionLabel[d.action_state]||d.action_state||"資料待補";
    const scores=[{label:cfg.scoreLabel,value:fmt(score)},{label:"進場位置",value:fmt(s.entry_position_score)},{label:"資料信心",value:fmt(d.data_confidence,0)+"%"}];
    return '<article class="card inuko-stock-card inuko-editorial-card '+tone+'" data-inuko-swing="'+(closeStrategy?'1':'0')+'" data-code="'+esc(d.code)+'" role="button" tabindex="0" aria-label="查看 '+esc(d.code)+' '+esc(d.name)+' 個股詳情">'
      +radarCardIdentity(d,stageLabel[d.lifecycle_stage]||d.lifecycle_stage)
      +quoteHtml(d)+radarActionLine(tone,verdict,closeStrategy?"盤後策略核對中":fresh,d.actionable&&!closeStrategy?"●":"○")
      +radarCardScores(scores)
      +radarOneLine(reason[0]||"",closeStrategy?"入選理由":"盤面觀察")
      +(!closeStrategy&&block?'<div class="blocker"><span>卡點</span>'+esc(humanBlock(block))+'</div>':'')
      +'<div class="inuko-card-foot"><span>資料日 '+esc(missionDate())+'</span><span>查看完整研究 ↗</span></div></article>';
  }).join("");
  const outsideHtml=external.map(outsideCard).join("");
  const liveUnavailable=liveMission&&noExplicitSelection&&originalCount>0&&!shown.length;
  const ignitionUnavailable=isIgnitionMode()&&!q&&!shown.length;
  $("#cards").innerHTML=(rankedHtml+outsideHtml)||(ignitionUnavailable
    ?'<div class="empty-state" data-ignition-evidence-gate><b>本交易日點火模型分數尚未恢復</b><p>一般波段排名不是點火排名。等待同日模型與六項分數恢復驗證後才顯示點火候選；可透過搜尋檢視個股，但缺分數不產生試單建議。</p></div>'
    :liveUnavailable
    ?`<div class="empty-state" data-live-evidence-gate><b>今天尚無通過同日成交價與5分結構驗證的${state.view==="daytrade"?"當沖":"盤中"}候選</b><p>官方快照可能已有更新，但成交價、5分K及分數仍待補齊；原始 ${originalCount} 檔僅供研究，不列成可操作排名。可使用搜尋核對個股；資料未驗證前不提供買進訊號。</p></div>`
    :`<div class="empty-state"><b>${esc(emptyMessage(rows,external))}</b><p>原始雷達池 ${originalCount} 檔；空結果會保留並說明，不會自動放寬成假訊號。</p></div>`);

  const loadMore=$("#loadMore");
  if(showAllNextDay){loadMore.classList.add("hidden")}
  else if(!indexLoaded&&canLoadFull&&!hasDeepFilter()){loadMore.classList.remove("hidden");loadMore.textContent="查看更多全部候選"}
  else{const hasMore=state.visibleCount<rows.length;loadMore.classList.toggle("hidden",!hasMore);loadMore.textContent="查看更多"}
  document.dispatchEvent(new CustomEvent("radar:cards-rendered",{detail:{view:state.view,closeMode:state.closeMode,build:state.manifest?.active_build_id}}));
}

async function applyDeepFilter({needDetail=false}={}){
  if(state.view==="portfolio")return;
  await ensureIndex();
  if(needDetail)await ensureDetail();
  if(state.search.trim().length>=2&&window.RadarUniverseSearch?.search){
    state.externalSearch=await window.RadarUniverseSearch.search(state.search,state.cache[missionConfig[state.view].index]||[]);
  }else state.externalSearch=[];
  state.visibleCount=15;
  renderSectorFilter();renderRadarSummary();renderCards();
}
function resetFilters(){
  state.search="";state.externalSearch=[];state.quickFilter="";state.filterStage="";state.filterAction="";state.filterPosition="";state.filterSector="";window.RadarFavorites?.setOnly(false,false);
  clearTimeout(state.searchTimer);
  for(const id of ["searchInput","stageFilter","actionFilter","positionFilter","sectorFilter"]){const el=$("#"+id);if(el)el.value=""}
}
function openCard(card){
  const code=String(card?.dataset?.code||"").trim();
  if(!code||state.view==="portfolio")return;
  document.dispatchEvent(new CustomEvent("radar:open-stock",{detail:{
    code,
    view:state.view,
    closeMode:state.view==="close"?state.closeMode:null
  }}));
}

document.addEventListener("click",async e=>{
  const closeMode=e.target.closest?.("[data-close-mode]");
  if(closeMode&&state.view==="close"){
    state.closeMode=closeMode.dataset.closeMode==="ignition"?"ignition":"swing";
    resetFilters();state.visibleCount=15;
    if(isIgnitionMode())await ensureIndex();
    renderAll();
    return;
  }
  const tab=e.target.closest?.(".tab");
  if(tab){
    state.view=tab.dataset.view;resetFilters();
    document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===tab));
    // Switching from a long radar list must not drop the user at the bottom
    // of the portfolio (cloud/settings footer), seemingly hiding positions.
    window.scrollTo(0,0);
    document.documentElement.scrollTop=0;document.body.scrollTop=0;
    await loadView();
    if(state.view===tab.dataset.view){
      requestAnimationFrame(()=>{
        if(state.view!==tab.dataset.view||isEditingRadar())return;
        if(state.view==='portfolio'){
          const p=document.getElementById('portfolioPanel');
          const sticky=(document.getElementById('marketPulse')?.offsetHeight||0)
            +(document.getElementById('tabs')?.offsetHeight||0)+16;
          if(p&&!p.hidden)window.scrollTo({top:Math.max(0,window.scrollY+p.getBoundingClientRect().top-sticky),behavior:'auto'});
        }else{
          window.scrollTo(0,0);
          document.documentElement.scrollTop=0;document.body.scrollTop=0;
        }
      });
    }
    if(isLiveAutoView())checkLiveUpdate();return
  }

  const quickClear=e.target.closest?.("[data-quick-filter-clear]");
  if(quickClear){state.quickFilter="";state.visibleCount=15;renderRadarSummary();renderCards();return}

  const quick=e.target.closest?.("[data-quick-filter]");
  if(quick){const key=quick.dataset.quickFilter;state.quickFilter=state.quickFilter===key?"":key;renderRadarSummary();if(state.quickFilter)await applyDeepFilter();else{state.visibleCount=15;renderCards()}return}

  const card=e.target.closest?.("#cards .card[data-code]");
  if(card){openCard(card);return}

  if(e.target.id==="detailClose"){const d=$("#detailDialog");if(d?.open)d.close();return}

  if(e.target.id==="loadMore"){
    const btn=e.target,cfg=missionConfig[state.view],wasLoaded=Boolean(cfg.index&&state.cache[cfg.index]);
    if(!wasLoaded){btn.disabled=true;btn.textContent="載入全部候選中…";try{await ensureIndex();renderSectorFilter()}finally{btn.disabled=false}renderCards()}
    else{state.visibleCount+=15;renderCards()}
    return;
  }
  if(e.target.id==="refreshBtn"){await reloadRadar();return}
});

document.addEventListener("keydown",e=>{
  if(e.key!=="Enter"&&e.key!==" ")return;
  const card=e.target.closest?.("#cards .card[data-code]");
  if(!card||e.target!==card)return;
  e.preventDefault();openCard(card);
});

document.addEventListener("radar:favorites-filter-changed",async e=>{
  if(state.view==="portfolio"||document.querySelector("#radarPanel")?.classList.contains("h60-screen-active"))return;
  try{if(e.detail?.only){await ensureIndex();state.visibleCount=Math.max(state.visibleCount,30)}renderCards()}catch(err){console.warn("收藏篩選載入失敗",err);renderCards()}
});
document.addEventListener("radar:favorites-changed",()=>{
  if(state.view!=="portfolio"&&!document.querySelector("#radarPanel")?.classList.contains("h60-screen-active")&&window.RadarFavorites?.only?.())renderCards();
});

$("#searchInput")?.addEventListener("input",e=>{
  state.search=e.target.value;
  clearTimeout(state.searchTimer);
  if(!state.search.trim()){state.externalSearch=[];renderCards();return}
  state.searchTimer=setTimeout(()=>applyDeepFilter().catch(console.error),220);
});
$("#stageFilter")?.addEventListener("change",async e=>{state.filterStage=e.target.value;if(state.filterStage)await applyDeepFilter();else renderCards()});
$("#actionFilter")?.addEventListener("change",async e=>{state.filterAction=e.target.value;if(state.filterAction)await applyDeepFilter();else renderCards()});
$("#positionFilter")?.addEventListener("change",async e=>{state.filterPosition=e.target.value;const need=["NEAR_SUPPORT","NEAR_RESISTANCE"].includes(state.filterPosition);if(state.filterPosition)await applyDeepFilter({needDetail:need});else renderCards()});
$("#sectorFilter")?.addEventListener("focus",async()=>{if(state.view!=="portfolio"){await ensureIndex();renderSectorFilter()}});
$("#sectorFilter")?.addEventListener("change",async e=>{state.filterSector=e.target.value;if(state.filterSector)await applyDeepFilter();else renderCards()});

// Count only completed, same-build shard audits. Reuse the validated index,
// so iPhone does not download a second megabyte just to open the three lanes.
document.addEventListener("radar:close-plan-lanes-updated",()=>{
  const audit=window.InukoCloseOps?.laneSnapshot?.();
  if(state.view!=="close"||isIgnitionMode()||!audit?.ready||audit.build!==state.manifest?.active_build_id)return;
  const index=window.InukoCloseOps?.indexRows?.();
  if(!state.cache.decision_close_index&&Array.isArray(index))state.cache.decision_close_index=index;
  renderSectorFilter();renderRadarSummary();renderCards();
});

boot().catch(err=>{
  console.error(err);
  const b=$("#healthBanner");
  if(b?.classList.contains("hidden")){b.classList.remove("hidden");b.textContent="資料載入失敗，已停止提供可執行狀態。"}
});
