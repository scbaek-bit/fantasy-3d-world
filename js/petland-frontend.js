/* GDS front door: loading / failure / title state derived from existing game. */
(function(D){
'use strict';
const $=id=>document.getElementById(id);
let state='loading', percent=0, live=true; /* v143: 타이틀 기본 배경 = 라이브 3D 광장 (일러스트 보기는 토글) */
function label(text){ const el=$('loadSub'); if(el && el.textContent!==text)el.textContent=text; }
function titleHidden(hidden){
  const el=$('titleScr'); if(!el)return;
  el.setAttribute('aria-hidden',String(hidden)); el.inert=hidden;
}
function progress(value,phase){
  if(state!=='loading')return;
  if(!Number.isFinite(value))return;
  percent=Math.max(percent,Math.min(100,Math.round(value*100)));
  const bar=$('loadFill'); if(bar)bar.style.width=percent+'%';
  const p=$('loadPercent'); if(p)p.textContent=percent+'%';
  const a=$('loadProgress'); if(a)a.setAttribute('aria-valuenow',String(percent));
  if(phase)label(phase);
}
function fail(message){
  if(state==='error'||state==='title'||state==='started')return;
  state='error';const l=$('loading');if(l){l.dataset.state='error';l.classList.remove('done');}
  label(message||'게임을 시작하지 못했어요. 다시 시도해 주세요.');
  const retry=$('loadRetry'); if(retry)retry.hidden=false;
  titleHidden(true);
}
function ready(){
  if(state!=='loading')return false;
  progress(1,'준비 완료'); state='title';
  const g=D.game||{}, returning=!!g.creatorDone, hero=g.hero||{}, cls=(D.HERO_CLASSES||{})[hero.cls];
  const title=$('titleStartLabel'); if(title)title.textContent=returning?'이어하기':'모험 시작';
  const profile=$('titleProfile');if(profile)profile.hidden=!returning;
  const player=$('titlePlayer');if(player)player.textContent=(g.playerName||D.DEFAULT_PLAYER_NAME||'큐비')+' · '+(cls?cls.ko:'모험가');
  const summary=$('titleProgress');if(summary)summary.textContent='Lv.'+(hero.lvl||1)+' · 펫 '+(typeof D.codexCount==='function'?D.codexCount():(g.captured||[]).length)+'/'+(D.PET_TOTAL||24);
  const replay=$('titleReplay');if(replay)replay.hidden=!(returning&&g.flags&&g.flags.cutsceneSeen&&D.V96&&typeof D.V96.openCutscene==='function');
  const version=$('titleVersion');if(version)version.textContent='v'+D.VERSION;
  const start=$('btnStart'); if(start)start.disabled=false;
  /* v72(#53125): 저장 기록이 있을 때만 타이틀 아래 '처음부터 시작' 보조 버튼 노출 */
  const tReset=$('btnTitleReset'); if(tReset)tReset.hidden=!returning;
  titleHidden(false);return true;
}
function hideLoading(){ const l=$('loading');if(l && state==='title'){l.classList.add('done');l.setAttribute('aria-hidden','true');l.inert=true;} }
function start(){ state='started';const el=$('titleScr');if(el)el.classList.add('done');titleHidden(true); }
function modal(hidden){ if(state==='title')titleHidden(hidden); }
function toggleScene(){
  if(state!=='title')return false;
  live=!live;const el=$('titleScr');if(el)el.dataset.scene=live?'live':'art';
  const b=$('titleScene');if(b){b.textContent=live?'일러스트 보기':'3D 광장 보기';b.setAttribute('aria-pressed',String(live));}
  return live;
}
function replay(){
  if(state!=='title'||!D.V96||!D.V96.openCutscene||!D.game?.flags?.cutsceneSeen)return false;
  return D.V96.openCutscene(()=>{modal(false);});
}
$('loadRetry')?.addEventListener('click',()=>window.location.reload());
$('titleScene')?.addEventListener('click',toggleScene);
$('titleReplay')?.addEventListener('click',()=>{if(replay())modal(true);});
// Uncaught startup script errors must not leave an endless 0% spinner.
window.addEventListener('error',e=>{
  if(state==='loading'&&(e.error||(e.target&&e.target.tagName==='SCRIPT')))fail(D.bootBlockedReason||'게임 시작 중 오류가 발생했어요. 새로고침 후 다시 시도해 주세요.');
},true);
D.Front=Object.freeze({progress,fail,ready,hideLoading,start,modal,replay,toggleScene,get live(){return live;},get state(){return state;}});
})(window.CPL);
