import assert from 'node:assert/strict';
import { read, ctx, D, part, store } from './content-fixture.mjs';
import vm from 'node:vm';
assert.equal(D.HERO_ORDER.length,12);assert.equal(D.EQUIPS.length,60);assert.equal(new Set(D.EQUIPS.map(e=>e.id)).size,60);
for(const cls of D.HERO_ORDER){
  for(const slot of ['w0','w1','w2','s0','s1']) assert.equal(D.EQUIPS_BY_ID[cls+'_'+slot].cls,cls);
  D.registerClassEquipment(cls);
  const save=D.defaultGame();save.hero.cls=cls;save.coins=999;save.shop.tickets=77;save.arcade.games.arrow.wins=7;save.arcade.games.arrow.clears=0;
  store.set(D.SAVE_KEY,JSON.stringify(save));assert.equal(D.load(),true);assert.equal(D.game.hero.cls,cls);assert.equal(D.game.coins,999);assert.equal(D.game.shop.tickets,77);assert.equal(D.game.arcade.games.arrow.clears,7);
}
assert.equal(D.EQUIPS.length,60);
store.clear();const original=JSON.stringify({...D.defaultGame(),hero:{cls:'ninja'},coins:543});store.set(D.LEGACY_SAVE_KEYS[0],original);
assert.equal(D.load(),true);assert.equal(D.game.hero.cls,'ninja');assert.equal(D.game.coins,543);assert.equal(store.get(D.LEGACY_SAVE_KEYS[0]),original);assert(store.has(D.SAVE_KEY));
store.set(D.SAVE_KEY,'{bad');assert.equal(D.load(),false);assert(D.saveBlockedReason);assert.equal(D.save(),false);assert.equal(store.get(D.SAVE_KEY),'{bad');
store.set(D.SAVE_KEY,JSON.stringify({version:999,coins:500}));assert.equal(D.load(),false);assert.equal(D.save(),false);
store.clear();assert.equal(D.load(),false);assert.equal(D.saveBlockedReason,null);
assert.equal(D.ARCADE_GAME_ORDER.length,14);
for(const id of ['petdoku','match3','suika','mole']){
  D.game=D.defaultGame();const ag=D.game.arcade.games[id];
  D.arcadeResult(id,{win:true,stage:1,coins:0,xp:0});
  assert.equal(ag.clears,1);
}
const status={textContent:''};
const rendererCtx=vm.createContext({window:{CPL:{},THREE:{WebGLRenderer:class {constructor(){throw Error('WebGL unavailable');}}}},document:{getElementById:id=>id==='loadSub'?status:{}},console:{error(){}}});
assert.throws(()=>vm.runInContext(read('js/petland-world.js'),rendererCtx),/WebGL unavailable/);
assert(rendererCtx.window.CPL.bootBlockedReason);
assert.equal(status.textContent,rendererCtx.window.CPL.bootBlockedReason);
for(const id of D.NEW_GAME_ORDER){
  D.game=D.defaultGame();
  const g=D.game,a=g.arcade.games[id];const t=g.treats,s=g.shop.tickets;
  a.pity=9;D.arcadeResult(id,{win:true,stage:1,coins:0,xp:0});
  assert.equal(a.clears,1);assert.equal(g.treats,t+5);assert(a.claimed.p1);
  a.pity=29;D.arcadeResult(id,{win:true,stage:1,coins:0,xp:0});assert.equal(g.shop.tickets,s+10);assert(a.claimed.p2);
  a.pity=49;const out=D.arcadeResult(id,{win:true,stage:1,coins:0,xp:0});assert(a.claimed.p3);assert.equal(D.PETS[out.pet].rarity,'mythic');
  D.arcadeResult(id,{win:true,stage:1,coins:0,xp:0});assert.equal(g.shop.tickets,s+10);assert.equal(a.clears,4);
  D.arcadeResult(id,{win:false,stage:1,coins:0,xp:0});assert.equal(a.clears,4);
}
part('js/petland-match3-rescue.js','const _m3Stage =','let _timer =');
for(let n=1;n<=30;n++){
  const st=D.match3Stage(n);assert.equal(new Set(st.targets.map(t=>t.t)).size,st.targets.length);assert(st.targets.every(t=>t.need>0));
}
part('js/petland-v101-games.js','const BJ_COLS =','function bjAng');
part('js/petland-v96-games-b.js','D.tileKingStage =','function tileStart');
let boards=0, fallbacks=0, tiles=0, maxTray=0;
for(let n=1;n<=30;n++)for(let seedOffset=0;seedOffset<20;seedOffset++){
  ctx.cfg={...D.busjamStage(n),seed:D.busjamStage(n).seed+seedOffset*1009};
  const b=vm.runInContext('bjGen(cfg)',ctx);
  assert.equal(b.vehicles.length,ctx.cfg.count);assert.equal(b.vehicles.filter(v=>v.bus).length,ctx.cfg.buses);
  const cells=b.vehicles.flatMap(v=>v.cells);assert.equal(cells.length,2*ctx.cfg.count+ctx.cfg.buses);assert.equal(new Set(cells.map(c=>c.join(','))).size,cells.length);
  assert(cells.every(([r,c])=>r>=0&&r<5&&c>=0&&c<5));
  assert.equal(b.totalPax,cells.length);assert.equal(b.queue.length,b.totalPax);
  for(const color of ['red','blue','yellow','green'])assert.equal(b.queue.filter(p=>p.color===color).length,b.vehicles.filter(v=>v.color===color).reduce((a,v)=>a+v.seats,0));
  ctx.board=b;assert(vm.runInContext('bjSolvable(board.vehicles)',ctx));boards++;if(b.fallback)fallbacks++;
  ctx.G={cfg:{...D.tileKingStage(n),seed:D.tileKingStage(n).seed+seedOffset*1009}};
  vm.runInContext('tkBuild(G)',ctx);const g=ctx.G;assert.equal(g.tiles.length,g.cfg.tiles);assert.equal(new Set(g.tiles.map(t=>[t.l,t.r,t.c].join(','))).size,g.tiles.length);
  const tray=[];
  for(const tile of g.tiles){assert(tile.free);tile.gone=true;tray.push(tile.type);maxTray=Math.max(maxTray,tray.length);assert(tray.length<7);if(tray.filter(t=>t===tile.type).length===3){for(let i=0;i<3;i++)tray.splice(tray.indexOf(tile.type),1);}vm.runInContext('tkRecompute(G)',ctx);}
  assert.equal(tray.length,0);tiles++;
}
console.log(JSON.stringify({classes:12,equipment:60,arcadeGames:14,newGameRewardChecks:8,match3Stages:30,busBoards:boards,fullSizeFallbacks:fallbacks,tileBoards:tiles,tileMaxTray:maxTray,saveMigration:'pass',corruptSaveProtection:'pass',rendererFailureMessage:'pass',originalClearCounters:4},null,2));
