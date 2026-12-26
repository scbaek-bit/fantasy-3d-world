const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('js/petland-fullscreen.js','utf8'),html=fs.readFileSync('index.html','utf8');
const ids=['loadFullscreen','frontFullscreen','crFullscreen','optFullscreenTop','optFullscreen'];
const buttons=ids.map(id=>({id,attrs:{},classList:{toggle(){}},label:{textContent:''},setAttribute(k,v){this.attrs[k]=v;},querySelector(){return this.label;},closest(){return this;}}));
const notice={hidden:true,textContent:''},listeners={};let requests=0,exits=0;
const document={fullscreenElement:null,documentElement:{requestFullscreen(){requests++;document.fullscreenElement=this;listeners.fullscreenchange?.();return Promise.resolve();}},exitFullscreen(){exits++;document.fullscreenElement=null;listeners.fullscreenchange?.();return Promise.resolve();},querySelectorAll:()=>buttons,getElementById:()=>notice,addEventListener(k,f){listeners[k]=f;}};
const D={};vm.runInContext(code,vm.createContext({document,window:{CPL:D},setTimeout:()=>0,clearTimeout(){}}));
(async()=>{
 for(const id of ids.slice(0,3))assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);
 listeners.click({target:buttons[1],preventDefault(){}});await new Promise(setImmediate);
 assert(D.Fullscreen.active());assert.equal(requests,1);assert(buttons.every(b=>b.attrs['aria-pressed']==='true'));
 listeners.click({target:buttons[2],preventDefault(){}});await new Promise(setImmediate);
 assert(!D.Fullscreen.active());assert.equal(exits,1);
 delete document.documentElement.requestFullscreen;assert.equal(await D.Fullscreen.toggle(),false);assert(!notice.hidden);
 document.documentElement.webkitRequestFullscreen=function(){document.webkitFullscreenElement=this;listeners.webkitfullscreenchange();};
 assert(await D.Fullscreen.toggle());assert(buttons.every(b=>b.attrs['aria-pressed']==='true'));
 console.log(JSON.stringify({startControls:3,sharedController:true,requestCount:requests,exitCount:exits,unsupportedNotice:true,webkitSupport:true,actualBrowser:'not-run'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
