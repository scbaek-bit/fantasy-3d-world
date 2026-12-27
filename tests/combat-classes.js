// Synchronous stat checks in the running game. Never save the temporary hero.
() => {
  const {W,game,HERO_ORDER,HERO_CLASSES}=CPL.D;
  const original=game.hero, player=W.field.player, snapshot={...player};
  const results=[];
  try {
    for (const cls of HERO_ORDER) {
      game.hero={cls,gearLv:1,lvl:1};
      const read=()=>{
        W.syncHeroHealth();
        const g=W.heroGear();
        if(g.def!==player.defense || g.spd!==player.moveSpeed || g.hpMax!==player.maxHp)
          throw Error('HUD mismatch '+cls);
        return [player.moveSpeed,W.heroDamageTaken(player,100)];
      };
      const [base,hit]=read();
      if(base!==HERO_CLASSES[cls].spd || player.block!==(cls==='knight')) throw Error('starter '+cls);
      game.hero.equip={weapon:cls+'_w2',shield:cls+'_s1'};
      game.hero.equipLv={[cls+'_w2']:1};
      const [fast,reduced]=read();
      game.hero.equip={weapon:null,shield:null};
      game.hero.armorOn=false;
      const [plain,exposed]=read();
      if(!(fast>base && base===plain && reduced<hit && hit<exposed && !player.block))
        throw Error('progression '+[cls,fast,base,plain,reduced,hit,exposed]);
      results.push(cls);
    }
    return results;
  } finally {
    game.hero=original;
    Object.assign(player,snapshot);
  }
}
