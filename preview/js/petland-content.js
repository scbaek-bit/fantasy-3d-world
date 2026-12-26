/* CPL P1 — read-only registry over the existing registered game content.
   Legacy registries still own gameplay. New designs are proposals, never live grants. */
(function(D){
'use strict';
if (!D) return;
const fields = Object.freeze({
  rush:'rushStage', petdoku:'petdokuStage', survival:'survivalStage', match3:'match3Stage',
  suika:'suikaStage', mole:'moleStage', bungeo:'bungeoStage', blockblast:'blockStage',
  arrow:'busjamStage', potionsort:'potionStage', helix:'helixStage', tidy:'tidyStage',
  tileking:'tileKingStage', tetris:'tetrisStage'
});
const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze); Object.freeze(value);
  }
  return value;
};
const rows = (order, definitions) => (order || []).map(id => ({id, definition:clone((definitions || {})[id])}));
function itemKey(kind,id){ return kind+':'+id; }
function snapshot(){
  const items=[];
  for(const e of D.EQUIPS || []) items.push({key:itemKey('gear',e.id),kind:'gear',id:e.id,name:e.ko,rarity:{namespace:'equipment',id:e.rarity},definition:clone(e),tradeStatus:'legacy-not-listed'});
  for(const f of D.FURNITURE || []) items.push({key:itemKey('furn',f.id),kind:'furn',id:f.id,name:f.ko,rarity:null,definition:clone(f),tradeStatus:'legacy-market'});
  for(const id of D.DISH_ORDER || []){const d=D.DISHES[id]; if(d) items.push({key:itemKey('dish',id),kind:'dish',id,name:d.ko,rarity:null,definition:clone(d),tradeStatus:'legacy-market'});}
  for(const key of D.PET_KEYS || []){const p=D.PETS[key]; if(p)items.push({key:itemKey('pet',key),kind:'pet',id:key,name:p.ko,rarity:{namespace:'pet',id:p.rarity},definition:clone(p),tradeStatus:'not-enabled'});}
  return freeze({
    contentVersion:D.VERSION,saveVersion:D.SAVE_VERSION,saveKey:D.SAVE_KEY,
    classes:rows(D.HERO_ORDER,D.HERO_CLASSES),
    pets:rows(D.PET_KEYS,D.PETS),petColors:clone(D.PET_COLORS || []),
    games:rows(D.ARCADE_GAME_ORDER,D.ARCADE_GAMES).map(g=>({...g,stageFunction:fields[g.id],stageCount:D.ARCADE_STAGES})),
    items, story:clone(D.STORY || []), cups:clone(D.CUPS || []),
    rarityNamespaces:{pet:clone(D.RARITY_ORDER || []),equipment:[...new Set((D.EQUIPS || []).map(e=>e.rarity))]}
  });
}
function stage(id,n){
  const fn = Object.prototype.hasOwnProperty.call(fields,id) && fields[id];
  if (!fn || typeof D[fn] !== 'function' || !Number.isInteger(n) || n<1 || n>D.ARCADE_STAGES) return null;
  return freeze(clone(D[fn](n)));
}
function validate(){
  const data=snapshot(),errors=[],warnings=[];
  const unique=(label,ids)=>{if(new Set(ids).size!==ids.length)errors.push(label+' duplicate ID');};
  for(const kind of ['classes','pets','games']){
    unique(kind,data[kind].map(r=>r.id));
    for(const r of data[kind])if(!r.definition)errors.push(kind+' missing '+r.id);
  }
  unique('items',data.items.map(i=>i.key));
  unique('story',data.story.map(s=>s.id));
  const classes=new Set(data.classes.map(c=>c.id)),games=new Set(data.games.map(g=>g.id));
  for(const g of data.games){
    if(!g.stageFunction || typeof D[g.stageFunction]!=='function')errors.push('missing stage function '+g.id);
    if(g.stageCount!==30)warnings.push('stage count '+g.id+' '+g.stageCount);
  }
  for(const c of classes){
    const gear=data.items.filter(i=>i.kind==='gear'&&i.definition.cls===c);
    for(const suffix of ['w0','w1','w2','s0','s1'])if(!gear.some(i=>i.id===c+'_'+suffix))errors.push('missing equipment '+c+'_'+suffix);
  }
  for(const item of data.items){
    const d=item.definition;
    if(item.kind==='gear'&&!classes.has(d.cls))errors.push('invalid gear class '+item.id);
    if(item.kind==='pet'&&!data.rarityNamespaces.pet.includes(d.rarity))errors.push('invalid pet rarity '+item.id);
    if(item.kind==='furn'&&d.limited&&!games.has(d.limited))errors.push('unknown limited source '+item.id);
  }
  return freeze({ok:errors.length===0,errors,warnings,counts:{classes:data.classes.length,pets:data.pets.length,petVariants:data.pets.length*data.petColors.length,games:data.games.length,stages:data.games.reduce((s,g)=>s+(g.stageCount||0),0),items:data.items.length,story:data.story.length,cups:data.cups.length}});
}
D.Content=Object.freeze({snapshot,stage,validate});
})(window.CPL);
