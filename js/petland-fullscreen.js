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
