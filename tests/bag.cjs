// node tests/bag.cjs — load the production functions without persistence or WebGL.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname+'/../js/petland-v95.js','utf8');
const gear = fs.readFileSync(__dirname+'/../js/petland-hero.js','utf8');
const D={HERO_TINTS:[{hex:null}],game:{},save(){this.saves++}}, W={};
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
vm.runInNewContext([
  slice(gear,'D.HERO_CLASSES =','D.HERO_TINTS ='),
  slice(gear,'W.heroGear = function','\n};')+'\n};',
  slice(source,'const EQ_RARY','/* 장비 3D 썸네일'),
  slice(source,'const _heroGearBase','/* ---------------- 가방 UI'),
  slice(source,'function armorCard()', "document.addEventListener('click'"),
  'W.html=equipHtml;'
].join('\n'),{D,W,UI:{},esc:s=>s});
for(const cls of ['knight','mage','ranger']){
  D.saves=0;
  const hero={cls,gearLv:1};
  D.game={hero,coins:1000};
  const initial=W.equipState().stats;
  const other=cls==='knight'?'mage':'knight';
  assert.equal(W.buyEquip(other+'_w1').ok,false);
  assert.equal(D.game.coins,1000);
  assert.equal(W.unequipItem('invalid').ok,false);
  assert.equal(D.saves,0);
  assert.equal(W.equipState().shield.id,cls+'_s0');
  assert.equal(W.setArmorOn(false).stats.hp,initial.hp-20);
  assert.equal(W.equipState().stats.def,initial.def-6);
  assert.equal(W.equipState().stats.atk,initial.atk);
  W.unequipAll();
  D.game.hero=JSON.parse(JSON.stringify(hero));
  const empty=W.equipState();
  assert.equal(empty.weapon,null);
  assert.equal(empty.shield,null);
  assert.equal(empty.armorOn,false);
  assert.equal(empty.stats.atk,Math.round(initial.atk*.4));
  assert.ok(W.buyEquip(cls+'_s1').ok);
  const balance=D.game.coins;
  W.buyEquip(cls+'_s1');
  assert.equal(D.game.coins,balance);
  assert.ok(W.upgradeEquip(cls+'_s1').ok);
  const st=W.equipState(),g=W.heroGear();
  assert.equal(st.stats.spd,+(initial.spd+1.3).toFixed(2));
  assert.equal(st.stats.spd,g.spd);
  assert.equal(st.stats.hp,g.hpMax);
  assert.equal(st.stats.def,g.def);
  assert.match(W.html(),/공격 \+4 · 방어 \+13 · 체력 \+30 · 속도 \+1.3/);
  assert.equal(W.unequipItem('shield').stats.spd,initial.spd);
  assert.equal(W.equipItem(cls+'_w0').ok,true);
  assert.equal(W.equipState().stats.atk,initial.atk);
}
if (!process.argv.includes('--html')) console.log('Equipment checks passed for all three starters');
if (process.argv.includes('--html')) {
  D.game.hero={cls:'knight',gearLv:1,equipLv:{knight_w0:5}};
  process.stdout.write(W.html());
}
