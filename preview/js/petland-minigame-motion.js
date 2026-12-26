/* Shared deterministic visual motion. Gameplay clocks and hit detection stay in each game. */
(function(D){
'use strict';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:a));
const ease=(v)=>{v=clamp(v);return v*v*(3-2*v);};
const phase=(v,a,b)=>clamp((v-a)/(b-a));
const lerp=(a,b,u)=>a+(b-a)*u;
function flip(u){
  u=clamp(u); const progress=ease(phase(u,.08,.92));
  return {angle:progress*Math.PI,frame:[0,45,90,135,180][Math.round(progress*4)],lift:Math.sin(progress*Math.PI),front:progress<.5,reveal:ease(phase(u,.83,1))};
}
function pour(u,cx,cy,cw,ch){
  u=clamp(u);const enter=ease(phase(u,0,.17)),exit=ease(phase(u,.78,1));
  const tilt=ease(phase(u,.06,.27))*(1-exit),k=size(cw,ch);
  const angle=-.15-.70*tilt,kx=cx+lerp(52,33,enter)*k+exit*16*k,ky=cy-lerp(64,52,enter)*k-exit*12*k;
  const spoutX=-21*k,spoutY=6*k;
  const sx=kx+spoutX*Math.cos(angle)-spoutY*Math.sin(angle),sy=ky+spoutX*Math.sin(angle)+spoutY*Math.cos(angle);
  return {angle,kx,ky,sx,sy,k,flow:ease(phase(u,.18,.32))*(1-ease(phase(u,.7,.89))),fill:ease(phase(u,.22,.9))};
}
function size(w,h){return clamp(Math.min(w,h)/92,.65,1.35);}
D.MinigameMotion=Object.freeze({clamp,ease,phase,lerp,flip,pour});
})(window.CPL=window.CPL||{});
