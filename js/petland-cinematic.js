/* Shared cinematic clock: rendering is owned by the existing game loop. */
(function(D){
'use strict';
const opening = {
 id:'opening', duration:15,
 shots:[{at:0,end:5},{at:5,end:10},{at:10,end:15}],
 captions:[
  {at:0,end:2.6,speaker:'광장',text:'오늘도 간식 축제가 한창이다.'},
  {at:2.6,end:5,speaker:'펫 친구',text:'멍! 저 바구니 내 거지?'},
  {at:5,end:7.5,speaker:'해골 도적',text:'간식은 내가 접수한다!'},
  {at:7.5,end:10,speaker:'펫 친구',text:'멍?! 내 간식!'},
  {at:10,end:12.5,speaker:'모험가',text:'친구들을 데리러 가자!'},
  {at:12.5,end:15,speaker:'펫 친구',text:'멍! 간식도 잊지 마!'}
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
