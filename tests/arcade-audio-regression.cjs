const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
let contexts=0,starts=0,c;
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}});
const node=()=>({connect(){},disconnect(){},start(){starts++},stop(){},gain:param(),frequency:param(),Q:param(),playbackRate:param()});
class AC{
 constructor(){contexts++;c=this;this.currentTime=1;this.sampleRate=1000;this.state='running';this.destination={};}
 createGain(){return node()}createOscillator(){return node()}createBiquadFilter(){return node()}createConvolver(){return node()}createBufferSource(){return node()}
 createBuffer(ch,len){const arr=Array.from({length:ch},()=>new Float32Array(len));return {getChannelData:i=>arr[i],duration:len/1000};}
 createDynamicsCompressor(){return {...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}}
 resume(){this.state='running';return Promise.resolve()}
}
const window={AudioContext:AC,addEventListener(){}};
const sandbox={window,Math,console,setInterval:()=>0,setTimeout:()=>0,clearTimeout(){},clearInterval(){},fetch:()=>Promise.resolve({ok:false}),Audio:class{constructor(){this.paused=true}addEventListener(){}play(){return Promise.resolve()}},Float32Array};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../js/audio.js'),'utf8'),sandbox);
const S=window.GameAudio;
assert.equal(S.arcadeAction('batter'),false); S.unlock();assert.equal(contexts,1);
const ids=S.arcadeActionIds();assert.equal(ids.length,20);
for(const id of ids){c.currentTime+=.1;assert(S.arcadeAction(id,3));const n=starts;assert(!S.arcadeAction(id,3));assert.equal(starts,n);}
assert(starts>=40);S.setMuted(true);c.currentTime+=1;const n=starts;assert(!S.arcadeAction('batter'));assert.equal(starts,n);
S.setMuted(false);S.setVolumes({sfx:0});assert(!S.arcadeAction('batter'));S.setVolumes({sfx:.7});c.state='suspended';assert(!S.arcadeAction('batter'));assert(!S.arcadeAction('invalid'));
assert.equal(contexts,1);
for(const f of ['petland-v96-games-a.js','petland-v101-games.js'])assert(!fs.readFileSync(require('node:path').join(__dirname,'../js',f),'utf8').includes('new AC()'));
console.log('PASS: 20 action SFX, mute/volume, suspended context, rate limit, single audio context (mock WebAudio).');
