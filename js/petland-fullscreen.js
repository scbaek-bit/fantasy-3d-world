/* Single full-document fullscreen controller, available before title startup. */
(function(D){
'use strict';
const selector='#loadFullscreen,#frontFullscreen,#crFullscreen,#optFullscreenTop,#optFullscreen';
let pending=false,noticeTimer=0;
const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function sync(){
 const on=active();
 for(const b of document.querySelectorAll(selector)){
  b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'전체화면 끄기':'전체화면 보기');
  b.classList.toggle('on',on);
  const label=b.querySelector('[data-fs-label]');if(label)label.textContent=on?'전체화면 끄기':'전체화면';
  if(b.id==='optFullscreen')b.textContent=on?'전체화면 끄기':'전체화면 켜기';
 }
 return on;
}
function notice(message){
 const b=document.getElementById('fullscreenNotice');if(!b)return;
 b.textContent=message;b.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{b.hidden=true;},3500);
}
async function toggle(){
 if(pending)return active();pending=true;
 try{
  const el=document.documentElement,on=active();
  const fn=on?(document.exitFullscreen||document.webkitExitFullscreen):(el.requestFullscreen||el.webkitRequestFullscreen);
  if(!fn){notice('이 브라우저에서는 전체화면을 지원하지 않아요.');return active();}
  await fn.call(on?document:el);
 }catch(e){notice('전체화면을 사용할 수 없어요. 브라우저 메뉴를 확인해 주세요.');}
 finally{pending=false;sync();}
 return active();
}
document.addEventListener('fullscreenchange',sync);
document.addEventListener('webkitfullscreenchange',sync);
document.addEventListener('click',e=>{
 const b=e.target?.closest?.(selector);if(!b)return;
 e.preventDefault();toggle();
});
D.Fullscreen={active,sync,toggle};sync();
})(window.CPL);
