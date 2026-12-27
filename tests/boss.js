// Run in the isolated combat.py profile. Drive the production dungeon loop.
() => {
  const {W,app}=CPL.D;
  const check=(x,msg)=>{if(!x) throw Error(msg)};
  check(app.enterDungeon().ok,'enter');
  const G=W.dungeon,B=G.boss,p=G.player;
  check(B.mixer && B.model.getObjectByName('Skeleton_Axe'), 'guardian weapon');
  const tick=()=>W.updateDungeon(.01,{x:0,z:0});
  const start=(wave)=>{
    B.state='idle'; B.t=4.21;
    B.x=p.x; B.z=p.z-2;
    p.atkCd=10; p.vx=p.vz=0;
    tick();
    check(B.action===B.actions['1H_Melee_Attack_Chop'], 'attack animation');
    check(G.teleRing.visible && G.warning.safe.visible===wave,'cue');
    check(G.teleRing.scale.x===(wave?8:4.6),'radius');
    const progress=G.warning.timer.scale.x;
    tick();
    check(G.warning.timer.scale.x>progress && G.teleRing.scale.x===B.tele.r,'timer');
  };
  const land=(distance)=>{
    const hp=p.hp;
    p.x=B.tele.x+distance; p.z=B.tele.z;
    B.tele.t=.005;
    tick();
    check(!G.teleRing.visible && !B.tele,'cleanup');
    if (B.state==='stun') check(B.action===B.actions.Hit_A,'recovery');
    return hp-p.hp;
  };
  const hit=()=>{
    const hp=B.hp;
    W.dungeonHitBoss(8);
    return hp-B.hp;
  };
  const origin=[p.x,p.z];
  start(false);
  check(land(4.59)>0 && hit()===8,'inside slam');
  [p.x,p.z]=origin;
  B.hp=Math.floor(B.maxHp/2);
  start(true);
  check(land(2.99)===0,'safe center');
  check(hit()===10 && hit()===8,'one counter');
  [p.x,p.z]=origin;
  start(false);
  check(land(4.61)===0,'outside slam');
  [p.x,p.z]=origin;
  start(true);
  check(land(3.01)>0,'wave damage');
  [p.x,p.z]=origin;
  start(false);
  p.hp=1;
  land(0);
  check(B.state==='sleep' && p.hp===p.maxHp,'respawn');
  start(true);
  check(land(8.01)===0,'outside wave');
  [p.x,p.z]=origin;
  start(false);
  W.dungeonHitBoss(B.hp);
  check(!B.alive && !G.teleRing.visible && !B.tele,'death during windup');
  return 'Guardian patterns, timing, damage, counter, respawn and victory passed';
}
