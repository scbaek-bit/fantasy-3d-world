// Evaluate on a fresh, isolated level-one knight profile in the field.
() => {
  const {W,UI,app} = CPL.D;
  const results = [];
  function check(player, expected) {
    UI.updateHeroStatus();
    const hp = Math.round(player.hp);
    const hud = document.getElementById('heroHpNum').textContent;
    if (player.maxHp !== expected || W.equipState().stats.hp !== expected ||
        W.heroGear().hpMax !== expected || hud !== hp + ' / ' + expected)
      throw Error([app.mode, expected, hud, player.maxHp, W.equipState().stats.hp].join(' '));
    results.push([app.mode,hud]);
  }
  if (app.mode !== 'field') throw Error('Start in the field');
  const field = W.field.player;
  check(field,134);
  field.hp = 67;
  W.setArmorOn(false);
  check(field,114);
  W.setArmorOn(true);
  check(field,134);
  if (Math.abs(field.hp-67)>1e-8) throw Error('Gear healed player');
  if (!app.enterDungeon().ok) throw Error('Dungeon failed to open');
  check(W.dungeon.player,210);
  W.unequipAll();
  check(W.dungeon.player,180);
  app.exitDungeon();
  check(field,104);
  return results;
}
