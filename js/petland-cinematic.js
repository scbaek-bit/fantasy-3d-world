/* Shared cinematic clock: rendering is owned by the existing game loop. */
(function(D){
'use strict';
const opening = {
 id:'opening', duration:15,
 shots:[{at:0,end:5},{at:5,end:10},{at:10,end:15}],
 captions:[
  /* v105: 현재 본게임 스토리(광장 → 간식으로 첫 친구 → 오락실·던전·설원·공룡 모험)와 이어지는 기승전결 3막 자막 */
  {at:0.45,end:4.6,speaker:'평화로운 펫 광장',text:'광장에 오늘도 펫 친구들이 신나게 모여 있어요.'},
  {at:5.2,end:9.5,speaker:'첫 친구',text:'떨어진 간식을 냠냠! 배가 부른 친구가 꼬리를 흔들며 다가와요.'},
  {at:10.2,end:14.7,speaker:'모험가',text:'이제 오락실 · 던전 · 설원 · 공룡 모험까지 함께 떠나 볼까요?'}
 ]
};
const activeAt=(items,t)=>items.findIndex(x=>t>=x.at&&t<x.end);
function create(def,hooks={}){
 if(!Number.isFinite(def.duration)||def.duration<=0)throw Error('Invalid cinematic duration');
 for(const list of [def.shots,def.captions]){
  if(!Array.isArray(list)||list.some((x,i)=>!Number.isFinite(x.at)||!Number.isFinite(x.end)||x.at<0||x.end<=x.at||x.end>def.duration||(i&&x.at<list[i-1].end)))throw Error('Invalid cinematic timeline');
 }
 let t=0,shot=-1,caption=-1,paused=false,done=false;
 function sample(){
  const s=activeAt(def.shots,t), c=activeAt(def.captions,t);
  if(s!==shot){shot=s;hooks.shot?.(s,def.shots[s]);}
  if(c!==caption){caption=c;hooks.caption?.(def.captions[c]||null);}
  const q=def.shots[s];return {t,shot:s,u:q?(t-q.at)/(q.end-q.at):0,paused,done};
 }
 function finish(reason){if(done)return false;done=true;hooks.finish?.(reason);return true;}
 return {start:sample,step(dt){if(done)return {t,shot,u:1,paused,done};if(!paused){t=Math.min(def.duration,t+Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0)));if(t>=def.duration){finish('complete');return {t,shot,u:1,paused,done};}}return sample();},pause(v){paused=!!v;return paused;},skip(){return finish('skip');},state(){return {t,shot,caption,paused,done};}};
}
D.Cinematic={create,opening};
})(window.CPL=window.CPL||{});
