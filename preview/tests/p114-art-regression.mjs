import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {root,read,ctx,D,part} from './content-fixture.mjs';
const require=createRequire(import.meta.url);
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const registry=JSON.parse(read('docs/P1-14-ART-INTEGRATION.json'));
for(const entry of registry.installed){
 const bytes=fs.readFileSync(path.join(root,entry.legacy_path));
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),entry.sha256);
 const image=await loadImage(bytes);assert(image.width>0&&image.height>0);
}
vm.runInContext(read('js/petland-campaign.js'),ctx);
D.game=D.defaultGame();
ctx.V98={META:{},THUMB:{},THUMB_BASE:'assets/hub-thumbs/'};
ctx.IC={lock:'LOCK',star:'STAR',gamepad:'PLAY'};
ctx.UI={icon:()=>''};ctx.esc=x=>String(x??'');ctx.starStr=n=>'<span>'+n+'</span>';
ctx.svShopEntry=()=>'';ctx.extraChips=()=>'';ctx.pityBlock=()=>'';ctx.clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
part('js/petland-v98-hub.js','V98.rowHtml =','function renderListHub');
let count=0;
for(const id of D.ARCADE_GAME_ORDER){
 const ag=D.game.arcade.games[id];ag.stars={1:3,2:2};
 const before=JSON.stringify(D.game);
 const html=ctx.V98.rowHtml(id,D.game.arcade,D.game);
 assert.equal(JSON.stringify(D.game),before);
 const nodes=[...html.matchAll(/<button type="button" class="arc-stage route-node [^"]*"[^>]*>/g)].map(x=>x[0]);
 assert.equal(nodes.length,30);assert.equal(nodes.filter(x=>!x.includes(' disabled')).length,3);
 assert(nodes[2].includes('data-stage="3"'));assert(nodes[2].includes('route-next'));assert(nodes[3].includes(' disabled'));
 assert(html.includes('p114/maps/'+id+'.webp'));assert(fs.existsSync(path.join(root,'assets/minigames/p114/maps',id+'.webp')));
 count+=nodes.length;
}
const gemImages={};
for(const name of ['sapphire','emerald','citrine','amethyst','ruby','pearl']){
 gemImages['p114/gems/'+name]=await loadImage(fs.readFileSync(path.join(root,'assets/minigames/p114/gems',name+'.png')));
 Object.defineProperty(gemImages['p114/gems/'+name],'naturalWidth',{value:gemImages['p114/gems/'+name].width});
}
ctx.V96={mgImg:name=>gemImages[name],rr:(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)}};
part('js/petland-v96-core.js','const P114_GEMS=','/* 소스 영역 잘라 그리기');
const canvas=createCanvas(8*64,80),x=canvas.getContext('2d');
const colors=['blue','pink','green','yellow','purple','orange','red','cyan'];
for(let i=0;i<colors.length;i++)assert(ctx.V96.gemCell(x,colors[i],32+i*64,40,60,60,1));
assert.equal(ctx.V96.gemCell(x,'invalid',0,0,20,20,1),false);
for(let i=0;i<8;i++)assert(x.getImageData(32+i*64,40,1,1).data[3]>0);
fs.writeFileSync('/tmp/cpl14-gem-proof.png',canvas.toBuffer('image/png'));
part('js/petland-suika.js','const SU14_ART=','function ensureImgs');
const keys=vm.runInContext('Object.keys(SU14_ART)',ctx);
assert.deepEqual(Array.from(keys),['chick','bee','cat','dog','bunny','fox','panda','tiger']);
for(const key of keys){const file=vm.runInContext('SU14_ART['+JSON.stringify(key)+']',ctx);const im=await loadImage(fs.readFileSync(path.join(root,'assets/minigames/p114/suika',file+'.webp')));assert(im.width>0&&im.height>0)}
console.log(JSON.stringify({imagesDecode:registry.installed.length,stageNodes:count,unlocksCorrect:true,oldSaveUnchanged:true,gemSwatchesRasterized:8,suikaExactIdentityAssets:keys.length},null,2));
