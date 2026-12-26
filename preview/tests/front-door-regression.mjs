import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html'), code=read('js/petland-frontend.js');
function fixture(returning=false){
  const elements={};
  for(const id of ['loading','loadFill','loadPercent','loadProgress','loadSub','loadRetry','titleScr','titleStartLabel','titleProfile','titlePlayer','titleProgress','titleReplay','titleVersion','btnStart','titleScene']){
    const attr={}, classes=new Set(), listeners={};
    elements[id]={hidden:true,disabled:true,inert:true,style:{},dataset:{},textContent:'',attr,listeners,
      setAttribute(k,v){attr[k]=v;},classList:{add(c){classes.add(c);},remove(c){classes.delete(c);},contains(c){return classes.has(c);}},addEventListener(k,f){listeners[k]=f;}};
    assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);
  }
  let reloads=0,cutDone;
  const D={VERSION:'10.4.0',DEFAULT_PLAYER_NAME:'큐비',PET_TOTAL:24,HERO_CLASSES:{knight:{ko:'기사'}},game:{creatorDone:returning,hero:{cls:'knight',lvl:7},playerName:'테스트',captured:[{key:'dog'}],flags:{cutsceneSeen:returning}},codexCount:()=>1,V96:{openCutscene(cb){cutDone=cb;return true;}}};
  const save=JSON.stringify(D.game), winEvents={};
  const context=vm.createContext({document:{getElementById:id=>elements[id]},window:{CPL:D,location:{reload(){reloads++;}},addEventListener(k,f){winEvents[k]=f;}}});
  vm.runInContext(code,context);
  return {D,e:elements,front:D.Front,save,winEvents,finishCut:()=>cutDone(),reloads:()=>reloads};
}
let check=0;
for(const returning of [false,true]){
  const {D,e,front,save,finishCut}=fixture(returning);
  front.progress(.23,'모험 준비 중');front.progress(.12,'모험 준비 중');assert.equal(e.loadFill.style.width,'23%');assert.equal(e.loadProgress.attr['aria-valuenow'],'23');check++;
  assert(front.ready());assert.equal(front.state,'title');assert.equal(e.btnStart.disabled,false);assert.equal(e.titleScr.inert,false);
  assert.equal(e.titleStartLabel.textContent,returning?'이어하기':'모험 시작');assert.equal(e.titleProfile.hidden,!returning);assert.equal(e.titleReplay.hidden,!returning);assert.equal(e.titleVersion.textContent,'v10.4.0');check++;
  front.hideLoading();assert(e.loading.classList.contains('done'));assert(e.loading.inert);check++;
  front.modal(true);assert(e.titleScr.inert);front.modal(false);assert(!e.titleScr.inert);check++;
  assert(front.toggleScene());assert.equal(e.titleScr.dataset.scene,'live');assert.equal(e.titleScene.attr['aria-pressed'],'true');assert(!front.toggleScene());assert.equal(e.titleScr.dataset.scene,'art');check++;
  if(returning){e.titleReplay.listeners.click();assert(e.titleScr.inert);finishCut();assert(!e.titleScr.inert);check++;}
  else {assert(!front.replay());check++;}
  front.start();assert.equal(front.state,'started');assert(e.titleScr.classList.contains('done'));assert(e.titleScr.inert);front.modal(false);assert(e.titleScr.inert);check++;
  assert.equal(JSON.stringify(D.game),save);check++;
}
{
 const {front,e,reloads,winEvents}=fixture();
 winEvents.error({error:Error('WebGL')});assert.equal(front.state,'error');assert.equal(e.loadRetry.hidden,false);assert(e.titleScr.inert);assert(!front.ready());front.progress(1,'wrong');assert.equal(front.state,'error');e.loadRetry.listeners.click();assert.equal(reloads(),1);check++;
}
{
 const {front,e,winEvents}=fixture();
 winEvents.error({target:{tagName:'SCRIPT'}});assert.equal(front.state,'error');assert(!e.loadRetry.hidden);check++;
}
assert(html.indexOf('js/petland-frontend.js')<html.indexOf('js/petland-world.js'));
assert(read('js/petland.js').includes('D.Front.ready()'));assert(read('js/petland-v92.js').includes('D.Front.modal(false)'));
assert(!read('js/petland-v100.js').includes('lockTitle()'));
assert(read('js/petland-v98-hub.js').includes("getAttribute('data-brand') === 'p1'"));
for(const file of fs.readdirSync(root).filter(f=>f.startsWith('style')&&f.endsWith('.css')&&f!=='style-gds.css')){
 const css=read(file);assert(!/(?:#loading\b|#loadFill\b|#titleScr\b|\.title-start\b|\.load-card\b)/.test(css),file);
}
assert(!read('style-gds.css').includes('!important'));
assert(fs.existsSync(path.join(root,'assets/brand/front-door-landscape.webp')));
const logoPath = 'assets/brand/title-logo.webp';
assert(fs.existsSync(path.join(root,logoPath)));
assert.equal((html.match(/src="assets\/brand\/title-logo\.webp"/g)||[]).length,2);
assert(read('js/petland-v100.js').includes(logoPath));
assert(html.includes('alt="CUBE PET LAND"'));
console.log(JSON.stringify({logoAssetBytes:fs.statSync(path.join(root,logoPath)).size,controllerChecks:check,legacyTitleStyleConflicts:0,assetBytes:fs.statSync(path.join(root,'assets/brand/front-door-landscape.webp')).size,actualBrowser:'not-run',webgl:'not-verified',preview:'static fixture only'},null,2));
