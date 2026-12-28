/* Shared cinematic clock: rendering is owned by the existing game loop. */
(function(D){
'use strict';
const opening = {
 id:'opening', duration:15,
 shots:[{at:0,end:5},{at:5,end:10},{at:10,end:15}],
 captions:[
  /* v69(#50143): 15초 3비트 오프닝 스토리 — ① 평화로운 마을 → ② 어둠의 폭풍 → ③ 목표 부여 */
  {at:0.45,end:4.7,speaker:'평화로운 큐브 펫 마을',text:'평화롭던 큐브 펫 마을에 어느 날 밤...'},
  {at:5.3,end:9.6,speaker:'어둠의 폭풍',text:'어둠의 폭풍이 불어 친구들이 흩어졌어!'},
  {at:10.4,end:14.7,speaker:'모험가',text:'흩어진 펫 친구들을 찾아 마을을 구해 줘!'}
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
