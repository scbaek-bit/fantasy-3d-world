/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v170-shell.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 3개: petland-v170-active-mode.js → petland-fullscreen.js → petland-frontend.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/3] petland-v170-active-mode.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v170 병렬 2 — 단일 활성 루프 게이트 ACTIVE_MODE (#70532)
   ────────────────────────────────────────────────────────────────────────────────────────────
   "한 화면에서 실제로 돌아야 하는 루프는 딱 하나" — field · dungeon · match3 · tileking · rush · survival · aqua
   사이를 오갈 때마다 현재 활성 모드 1개만 남기고 나머지 루프·캔버스·배경 rAF 를 등록(pause/resume)으로 멈춘다.
   · 2D 미니게임(스위트 팡팡! match3 · 타일 트리오! tileking)이 활성일 때 is3DPaused() === true
     → 3D 월드 업데이트/렌더(petland-world.js · petland.js frame)가 통째로 건너뛰어 100% 자원을 2D 게임에 넘긴다.
   · 의존성 0 · DOM 없이도 동작(단위 테스트) · 어떤 콜백이 던져도 예외 0 (카운터만 증가)

   공개 API — window.CPL.ActiveMode (별칭 CPL.W.ActiveMode · CPL.D.ActiveMode)
     set(mode)          현재 활성 모드 지정 (멱등 · 모르는 문자열도 안전 통과) → 최종 모드 반환
     current()          현재 모드 (미설정 null)
     is(mode)           현재 모드 === mode (인자 없으면 모드가 설정돼 있는지)
     is2D() / is3DPaused()  2D 미니게임 활성 → 3D 렌더/업데이트 스킵해야 하면 true
     isMainWorldPaused()  v172 병렬 5 (#71271): 본게임 3D 월드(필드·타이틀) 정지 — 2D 미니게임(match3·tileking) + 자체 WebGLRenderer 아쿠아(aqua)
     is3D()            3D 를 쓰는 모드(field · dungeon · rush · survival · aqua)인지
     register(id, opt) 루프 등록 — opt: { when(mode)→bool | [modes] | 생략 시 id===mode, pause(), resume() }
     unregister(id)    등록 해제
     wants(id)         지금 이 루프가 돌아야 하나 (boolean)
     modes() / state() 검증용 스냅샷 (DOM/네트워크/저장 호출 0)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (C) {
'use strict';

var VERSION = 170;
var MODES = ['field', 'dungeon', 'match3', 'tileking', 'rush', 'survival', 'aqua'];
var TWO_D = ['match3', 'tileking'];
var THREE_D = ['field', 'dungeon', 'rush', 'survival', 'aqua'];
var HISTORY_MAX = 12;

var S = { mode: null, prev: null, sets: 0, changes: 0, pauses: 0, resumes: 0, errors: 0, events: 0 };
var hist = [];
var loops = [];   /* { id, when, pause, resume, runs } */

function norm(mode) {
  if (mode == null) return null;
  var s = String(mode).trim().toLowerCase();
  return s || null;
}
function inList(list, v) { return list.indexOf(v) >= 0; }
function safe(fn, arg) { try { return fn ? fn(arg) : undefined; } catch (e) { S.errors++; return undefined; } }

function modeOfLoop(rec, mode) {
  try {
    if (typeof rec.when === 'function') return !!rec.when(mode);
    if (Object.prototype.toString.call(rec.when) === '[object Array]') return inList(rec.when, mode);
  } catch (e) { S.errors++; return false; }
  return rec.id === mode;   /* 기본값 — 루프 id 와 모드 이름이 같으면 그 모드에서만 돈다 */
}

function findLoop(id) { for (var i = 0; i < loops.length; i++) if (loops[i].id === id) return loops[i]; return null; }

function applyLoops() {
  for (var i = 0; i < loops.length; i++) {
    var rec = loops[i];
    var want = modeOfLoop(rec, S.mode);
    rec.want = want;
    if (want && !rec.runs) { rec.runs = true; S.resumes++; safe(rec.resume, S.mode); }
    else if (!want && rec.runs) { rec.runs = false; S.pauses++; safe(rec.pause, S.mode); }
  }
}

function emit(mode, prev) {
  try {
    S.events++;
    if (typeof document !== 'undefined' && document && typeof CustomEvent === 'function' && document.dispatchEvent) {
      document.dispatchEvent(new CustomEvent('cpl-active-mode', { detail: { mode: mode, prev: prev, is3DPaused: is3DPaused() } }));
    }
  } catch (e) { S.errors++; }
}

function set(mode) {
  var m = norm(mode);
  if (!m) return S.mode;
  S.sets++;
  if (m === S.mode) { applyLoops(); return S.mode; }
  S.prev = S.mode; S.mode = m; S.changes++;
  hist.push(m); if (hist.length > HISTORY_MAX) hist.shift();
  applyLoops();
  emit(m, S.prev);
  return S.mode;
}

function is(mode) {
  if (arguments.length === 0 || mode == null) return !!S.mode;
  return S.mode === norm(mode);
}

function is3DPaused() { return inList(TWO_D, S.mode); }   /* 2D 미니게임 활성 → 3D 스킵 */
/* v172 병렬 5 (#71271): 본게임 3D 월드(필드·타이틀) 정지 — 2D 미니게임 + 자체 WebGLRenderer 를 쓰는 아쿠아까지.
   아쿠아(aqua)는 자기 렌더러로 따로 그리므로 본게임 W.renderer.render()·W.updateField()·마을/들판 보조 rAF 가 전부 멈춰야 한다 */
function isMainWorldPaused() { return is3DPaused() || S.mode === 'aqua'; }
function is3D() { return inList(THREE_D, S.mode); }
function isGame() { return inList(MODES, S.mode); }

function register(id, opt) {
  var key = norm(id); if (!key) return false;
  opt = opt || {};
  var rec = findLoop(key);
  if (rec) unregister(key);
  rec = { id: key, when: opt.when != null ? opt.when : null, pause: typeof opt.pause === 'function' ? opt.pause : null, resume: typeof opt.resume === 'function' ? opt.resume : null, runs: true, want: true };
  loops.push(rec);
  rec.want = modeOfLoop(rec, S.mode);
  if (!rec.want) { rec.runs = false; S.pauses++; safe(rec.pause, S.mode); }   /* 이미 꺼져 있어야 하는 루프는 즉시 일시정지 */
  return key;
}

function unregister(id) {
  var key = norm(id); if (!key) return false;
  for (var i = 0; i < loops.length; i++) if (loops[i].id === key) { loops.splice(i, 1); return true; }
  return false;
}

function wants(id) { var rec = findLoop(norm(id)); return !!(rec && rec.want); }
function loopRuns(id) { var rec = findLoop(norm(id)); return !!(rec && rec.runs); }

function state() {
  var ls = [];
  for (var i = 0; i < loops.length; i++) ls.push({ id: loops[i].id, runs: !!loops[i].runs, want: !!loops[i].want });
  return {
    version: VERSION, mode: S.mode, prev: S.prev, sets: S.sets, changes: S.changes,
    pauses: S.pauses, resumes: S.resumes, errors: S.errors, events: S.events,
    is2D: is3DPaused(), is3DPaused: is3DPaused(), isMainWorldPaused: isMainWorldPaused(), is3D: is3D(), isGame: isGame(),
    history: hist.slice(), loops: ls
  };
}

function reset() {
  S = { mode: null, prev: null, sets: 0, changes: 0, pauses: 0, resumes: 0, errors: 0, events: 0 };
  hist = []; loops = [];
  return true;
}

var AM = {
  VERSION: VERSION, version: VERSION, name: 'ActiveMode',
  MODES: MODES.slice(), TWO_D: TWO_D.slice(), THREE_D: THREE_D.slice(),
  set: set, current: function () { return S.mode; }, is: is, is2D: is3DPaused, is3DPaused: is3DPaused, isMainWorldPaused: isMainWorldPaused, is3D: is3D, isGame: isGame,
  register: register, unregister: unregister, wants: wants, runs: loopRuns, modes: function () { return MODES.slice(); },
  state: state, reset: reset
};

try {
  C.ActiveMode = AM;
  if (C.W && typeof C.W === 'object') C.W.ActiveMode = AM;
  if (C.D && typeof C.D === 'object') C.D.ActiveMode = AM;
} catch (e) {}

})(window.CPL);

;

/* ─── [2/3] petland-fullscreen.js ─── */
/* Single full-document fullscreen controller, available before title startup. */
(function(D){
'use strict';
const selector='#loadFullscreen,#frontFullscreen,#crFullscreen,#optFullscreenTop,#optFullscreen';
/* v146: 로딩·타이틀 전체화면 버튼 아이콘 — 소리 버튼(#titleMusic)과 같은 단색 라인 SVG
   (viewBox 24 · stroke currentColor · 굵기 2 · 둥근 끝). 켜짐=↘↖ 접기 / 꺼짐=↗↙ 펼치기 */
const SVG_EXPAND='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
const SVG_COLLAPSE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
let pending=false,noticeTimer=0;
const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const isIOS=()=>/iP(hone|ad|od)/.test(String(navigator.userAgent||''))||(navigator.platform==='MacIntel'&&(navigator.maxTouchPoints||0)>1);
const isIPhone=()=>/iP(hone|od)/.test(String(navigator.userAgent||''));
const isStandalone=()=>{try{return !!(navigator.standalone===true||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches));}catch(e){return false;}};
/* v106: iOS Safari(아이폰)는 전체화면 API 미지원 → 공유 → 홈 화면에 추가 안내로 대체 */
const needsGuide=()=>{ if(isStandalone()||!isIOS())return false; if(isIPhone())return true; return !(document.fullscreenEnabled||document.webkitFullscreenEnabled); };
function sync(){
 const on=active();
 for(const b of document.querySelectorAll(selector)){
  b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'전체화면 끄기':'전체화면 보기');
  b.classList.toggle('on',on);
  const label=b.querySelector('[data-fs-label]');if(label)label.textContent=on?'전체화면 끄기':'전체화면';
  const ico=b.querySelector('.gds-full-icon');
  if(ico&&ico.getAttribute('data-fs-state')!==String(on)){ico.innerHTML=on?SVG_COLLAPSE:SVG_EXPAND;ico.setAttribute('data-fs-state',String(on));}
  if(b.id==='optFullscreen'&&!needsGuide())b.textContent=on?'전체화면 끄기':'전체화면 켜기';
 }
 return on;
}
function notice(message){
 const b=document.getElementById('fullscreenNotice');if(!b)return;
 b.textContent=message;b.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{b.hidden=true;},3500);
}
function ensureGuideCss(){
 if(document.getElementById('fsIosGuideCss'))return;
 const st=document.createElement('style');st.id='fsIosGuideCss';
 st.textContent=
  '#fsIosGuide{position:fixed;inset:0;z-index:99990;display:flex;align-items:flex-end;justify-content:center;padding:18px 14px calc(18px + env(safe-area-inset-bottom,0px));background:rgba(8,14,16,.56);opacity:0;transition:opacity .18s ease;box-sizing:border-box}'+
  '#fsIosGuide.on{opacity:1}'+
  '#fsIosGuide .fs-ios-card{width:min(360px,100%);background:#FCFAF7;border-radius:24px;padding:20px 18px 16px;box-shadow:0 18px 44px rgba(0,0,0,.34);color:#1E5B52;font-family:\'Jalnan\',\'Jua\',\'Noto Sans KR\',sans-serif;transform:translateY(14px);transition:transform .2s cubic-bezier(.2,.9,.3,1);box-sizing:border-box}'+
  '#fsIosGuide.on .fs-ios-card{transform:none}'+
  '#fsIosGuide .fs-ios-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}'+
  '#fsIosGuide .fs-ios-ico{width:44px;height:44px;flex:0 0 44px;border-radius:14px;background:#EAF2EF;color:#1E5B52;display:flex;align-items:center;justify-content:center}'+
  '#fsIosGuide .fs-ios-ico svg{width:26px;height:26px;display:block}'+
  '#fsIosGuide .fs-ios-head b{display:block;font-size:16px;font-weight:900;line-height:1.28;color:#16332E;word-break:keep-all}'+
  '#fsIosGuide .fs-ios-head small{display:block;margin-top:3px;font-size:12px;font-weight:700;color:#5E736F;line-height:1.3}'+
  '#fsIosGuide ol{margin:0 0 12px;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}'+
  '#fsIosGuide li{display:flex;align-items:flex-start;gap:9px;padding:10px 12px;border-radius:14px;background:#F2F7F5;font-size:13.5px;font-weight:800;line-height:1.34;color:#1E5B52;word-break:keep-all}'+
  '#fsIosGuide li i{flex:0 0 22px;width:22px;height:22px;border-radius:999px;background:#1E5B52;color:#FCFAF7;font-style:normal;font-size:12px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;margin-top:1px}'+
  '#fsIosGuide li b{color:#123E37}'+
  '#fsIosGuide .fs-ios-ok{display:block;width:100%;height:46px;border:0;border-radius:999px;background:#1E5B52;color:#FCFAF7;font:900 15px/46px \'Jalnan\',\'Jua\',sans-serif;cursor:pointer;box-shadow:0 3px 0 #143f38;-webkit-appearance:none;appearance:none}';
 (document.head||document.documentElement).appendChild(st);
}
function closeGuide(){
 const g=document.getElementById('fsIosGuide');if(!g)return;
 g.classList.remove('on');
 setTimeout(()=>{try{g.remove();}catch(e){}},220);
}
function showIosGuide(){
 try{
  closeGuide();ensureGuideCss();
  const g=document.createElement('div');g.id='fsIosGuide';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-label','홈 화면에 추가 안내');
  g.innerHTML=
   '<div class="fs-ios-card">'+
    '<div class="fs-ios-head"><span class="fs-ios-ico" aria-hidden="true">'+SVG_EXPAND+'</span>'+
     '<div><b>아이폰은 홈 화면에 추가하면 전체화면!</b><small>사파리 전체화면 버튼 대신 이 방법을 써 주세요</small></div></div>'+
    '<ol>'+
     '<li><i>1</i><span>사파리 아래쪽 <b>공유(⬆️)</b> 버튼을 누르세요</span></li>'+
     '<li><i>2</i><span>목록에서 <b>홈 화면에 추가</b>를 선택하세요</span></li>'+
     '<li><i>3</i><span>홈 화면의 <b>팡팡 펫 월드</b>를 누르면 주소창 없이 전체화면으로 열려요!</span></li>'+
    '</ol>'+
    '<button type="button" class="fs-ios-ok" id="fsIosGuideOk">확인</button>'+
   '</div>';
  document.body.appendChild(g);
  requestAnimationFrame(()=>{try{g.classList.add('on');}catch(e){}});
  g.addEventListener('click',(e)=>{const t=e.target;if(t===g||(t&&t.closest&&t.closest('#fsIosGuideOk'))){e.preventDefault();closeGuide();}});
  const ok=g.querySelector('#fsIosGuideOk');if(ok)try{ok.focus({preventScroll:true});}catch(e){}
 }catch(e){notice('공유(⬆️) → 홈 화면에 추가 로 전체화면처럼 즐겨 주세요.');}
}
async function toggle(){
 if(pending)return active();
 if(needsGuide()){showIosGuide();return false;}
 pending=true;
 try{
  const el=document.documentElement,on=active();
  const fn=on?(document.exitFullscreen||document.webkitExitFullscreen):(el.requestFullscreen||el.webkitRequestFullscreen);
  if(!fn){notice('이 브라우저에서는 전체화면을 지원하지 않아요.');return active();}
  await fn.call(on?document:el);
 }catch(e){
  if(needsGuide()){showIosGuide();return false;}
  notice('전체화면을 사용할 수 없어요. 브라우저 메뉴를 확인해 주세요.');
 }
 finally{pending=false;sync();}
 return active();
}
document.addEventListener('fullscreenchange',sync);
document.addEventListener('webkitfullscreenchange',sync);
document.addEventListener('keydown',(e)=>{if(e.key==='Escape')closeGuide();});
document.addEventListener('click',e=>{
 const b=e.target?.closest?.(selector);if(!b)return;
 e.preventDefault();toggle();
});
D.Fullscreen={active,sync,toggle,needsGuide,showIosGuide};sync();
})(window.CPL);

;

/* ─── [3/3] petland-frontend.js ─── */
/* GDS front door: loading / failure / title state derived from existing game. */
(function(D){
'use strict';
const $=id=>document.getElementById(id);
let state='loading', percent=0, live=true; /* v144: 타이틀 배경은 항상 라이브 3D 광장 — '일러스트 보기' 토글 제거(Front.live 는 호환용 true 고정) */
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
  const title=$('titleStartLabel'); if(title)title.textContent=returning?'이어하기':'시작하기!';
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
function replay(){
  if(state!=='title'||!D.V96||!D.V96.openCutscene||!D.game?.flags?.cutsceneSeen)return false;
  return D.V96.openCutscene(()=>{modal(false);});
}
$('loadRetry')?.addEventListener('click',()=>window.location.reload());
$('titleReplay')?.addEventListener('click',()=>{if(replay())modal(true);});
// Uncaught startup script errors must not leave an endless 0% spinner.
window.addEventListener('error',e=>{
  if(state==='loading'&&(e.error||(e.target&&e.target.tagName==='SCRIPT')))fail(D.bootBlockedReason||'게임 시작 중 오류가 발생했어요. 새로고침 후 다시 시도해 주세요.');
},true);
D.Front=Object.freeze({progress,fail,ready,hideLoading,start,modal,replay,get live(){return true;},get state(){return state;}});
})(window.CPL);

;
