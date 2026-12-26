import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import {root, read, ctx, D, part, store} from './content-fixture.mjs';
// Extract exactly the active story/stage declarations, with wrappers in production order.
part('js/petland-v96-onboarding.js','D.STORY =','D.advanceStory =');
for (const [f,names] of [
  ['js/petland-v96-games-a.js',['bungeoStage','blockStage','potionStage']],
  ['js/petland-v96-games-b.js',['helixStage','tidyStage','tileKingStage']],
  ['js/petland-v101-games.js',['busjamStage','tetrisStage']]
]){
  for(const name of names){
    const match=read(f).match(new RegExp('D\\.'+name+' = function\\(n\\)\\{[\\s\\S]*?\\n\\};'));
    assert(match,name);vm.runInContext(match[0],ctx);
  }
}
part('js/petland-match3-rescue.js','const _m3Stage =','let _timer =');
part('js/petland-v96-boss.js','const _survivalStage =','/* 3)');
vm.runInContext(read('js/petland-content.js'),ctx);
const before=JSON.stringify(D.game), report=D.Content.validate(), snap=D.Content.snapshot();
assert(report.ok, JSON.stringify(report.errors));assert.equal(report.counts.classes,12);assert.equal(report.counts.petVariants,144);assert.equal(report.counts.games,14);assert.equal(report.counts.stages,420);
assert.equal(report.counts.items,107);assert.equal(report.counts.story,4);
assert(Object.isFrozen(snap)); assert(Object.isFrozen(snap.items[0].definition));
assert.throws(()=>{snap.items[0].definition.atk=1000;},TypeError);
for(const game of snap.games)for(let n=1;n<=30;n++){
  const cfg=D.Content.stage(game.id,n); assert.equal(cfg.n,n,game.id);
  assert(Object.isFrozen(cfg));assert.deepEqual(cfg,D.Content.stage(game.id,n));
  assert(Number.isFinite(cfg.seed),game.id);
}
assert.equal(D.Content.stage('unknown',1),null);assert.equal(D.Content.stage('rush',31),null);assert.equal(JSON.stringify(D.game),before);
const draft=JSON.parse(read('docs/P1-MINIGAME-LINKS.json'));assert.equal(draft.status,'proposal-not-live');
assert.deepEqual(draft.links.map(x=>x.gameId).sort(),Array.from(D.ARCADE_GAME_ORDER).sort());
assert.equal(new Set(draft.links.map(x=>x.material.id)).size,14);
assert.equal(new Set(draft.links.map(x=>x.mastery.id)).size,14);
for(const link of draft.links){
  assert(link.material.sourceOnly===true && link.material.tradeable===true);
  assert(link.mastery.tradeable===false && link.mastery.sourceOnly===true);
  assert(link.use.length && link.npc && link.place);
  for(const id of [link.material.id,link.mastery.id]) assert(!snap.items.some(i=>i.id===id));
}
const missingAssets=snap.items.filter(i=>i.definition.file&&!fs.existsSync(path.join(root,i.definition.file))).map(i=>i.key);
const missingClassAssets=snap.classes.filter(i=>i.definition.file&&!fs.existsSync(path.join(root,i.definition.file))).map(i=>i.id);
ctx.W={heroGearUp(){ D.game.hero.gearLv++; }};ctx.UI={toast(){}};
const math=Object.create(Math);math.random=()=>0.1;ctx.Math=math;
part('js/petland-life.js','const MARKET = W.market =','setInterval(() =>');
const market=ctx.W.market;D.game=D.defaultGame();D.game.coins=10000;D.save();
const g=D.game;let count=0;
const unchanged=(fn,reason)=>{const prior=JSON.stringify(g);assert.equal(fn().reason,reason);assert.equal(JSON.stringify(g),prior);count++;};
unchanged(()=>market.sellNPC('gear','knight'),'invalid');
unchanged(()=>market.sellNPC('dish','fake'),'invalid');
unchanged(()=>market.list('gear','knight',100),'invalid');
unchanged(()=>market.list('dish','golden',Infinity),'price');
unchanged(()=>market.list('dish','golden',-4),'price');
unchanged(()=>market.buyShop('furn','nope'),'invalid');
unchanged(()=>market.buyShop('furn','gtable'),'locked');
g.furnSlots={f0:'rug'};unchanged(()=>market.sellNPC('furn','rug'),'placed');
unchanged(()=>market.list('furn','rug',100),'placed');
g.furniture.rug.n=2;unchanged(()=>market.buyShop('furn','rug'),'max');
assert(market.sellNPC('furn','rug').ok);assert.equal(g.furniture.rug.n,1);assert.equal(g.furnSlots.f0,'rug');count++;
assert(market.buyResale(0).ok);assert.equal(g.furniture.rug.n,2);count++;
const gold=g.dishes.golden;const l=market.list('dish','golden',100);assert(l.ok);assert.equal(g.dishes.golden,gold-1);assert(market.cancel(l.listing.lid));assert.equal(g.dishes.golden,gold);count++;
const l2=market.list('dish','golden',1);assert(l2.ok);const cash=g.coins;assert.equal(market.npcTick().lid,l2.listing.lid);assert.equal(g.coins,cash+1);assert(!market.cancel(l2.listing.lid));count++;
g.hero.gearLv=10;unchanged(()=>market.buyShop('gear','knight'),'max');
g.market.resaleRack.push({kind:'dish',id:'golden',price:-1});unchanged(()=>market.buyResale(0),'invalid');
console.log(JSON.stringify({...report,stageConfigs:420,proposedMaterialLinks:14,proposedMasteryLinks:14,marketScenarios:count,missingItemAssets:missingAssets,missingClassAssets,liveGrantChanges:false},null,2));
