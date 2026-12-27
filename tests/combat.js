// Playwright page.evaluate on a disposable, fresh knight save after entering the field.
() => {
  const {W,app,game}=CPL.D, field=W.field.player;
  const check=(ok,label)=>{if(!ok) throw Error(label)};
  const near=(a,b,label)=>check(Math.abs(a-b)<.001,label+' '+a+' vs '+b);
  const right={x:1,z:0}, idle={x:0,z:0};
  const tick=(dt=.01)=>W.updateDungeon(dt,idle);
  check(app.mode==='field','start in field');
  game.coins=1000;
  W.updateField(.05,right);
  near(field.speed,7.4,'base');
  check(W.buyEquip('knight_w2').ok,'purchase');
  W.updateField(.05,right);
  near(field.speed,9.4,'legend');
  W.equipItem('knight_w0');
  field.vx=field.vz=0;
  function arrow(offset){
    const hp=field.hp;
    const shot={alive:true,t:0,dur:.005,sx:field.x-2,sz:field.z,tx:field.x+offset,tz:field.z,
      dmg:20,mesh:{userData:{},position:{set(){}}}};
    W.wildV93.arrows.push(shot);
    W.updateField(.01,idle);
    check(!shot.alive,'arrow resolved');
    return hp-field.hp;
  }
  near(arrow(2),0,'escaped arrow');
  W.field.dodgeT=.1;
  near(arrow(0),0,'dodge');
  W.field.dodgeT=0;
  near(arrow(0),15,'block');
  W.setShieldOn(false);
  near(arrow(0),22,'unblocked');
  W.setShieldOn(true);
  check(app.enterDungeon().ok,'enter');
  const G=W.dungeon,p=G.player,B=G.boss;
  G.camYaw=Math.PI/2;
  W.updateDungeon(.05,right);
  near(p.speed,8,'dungeon base');
  W.field.skillCd=2;
  const hud=()=>CPL.D.UI.updateHeroStatus();
  const label=document.querySelector('#skillCdTxt');
  hud();
  check(!label.textContent,'stale field timer');
  const z=p.z;
  check(W.dungeonDodge().ok && p.z<z-3,'camera dodge');
  check(!W.dungeonDodge().ok,'dodge cooldown');
  check(W.dungeonForceSkill().ok,'skill');
  hud();
  const dodge=document.querySelector('#btnDodge');
  check(label.textContent==='6' && getComputedStyle(label).display==='grid','skill timer');
  check(getComputedStyle(dodge,'::after').backgroundImage.includes('conic-gradient'),'dodge ring');
  function slam(){
    const hp=p.hp;
    B.tele={x:p.x,z:p.z,r:4.6,t:.005};
    tick();
    return hp-p.hp;
  }
  near(slam(),0,'evaded slam');
  G.dodgeT=0;
  near(slam(),17,'shield slam');
  W.setShieldOn(false);
  near(slam(),24,'unblocked slam');
  W.setShieldOn(true);
  W.equipItem('knight_w2');
  W.updateDungeon(.05,right);
  near(p.speed,9.4*8/7.4,'dungeon legend');
  B.state='idle'; B.t=0;
  p.atkCd=0;
  check(W.dungeonForceAttack().ok,'attack');
  check(!W.dungeonForceAttack().ok,'spam');
  const cd=p.atkCd;
  tick(.02);
  near(p.atkCd,cd-.02,'single cooldown');
  const state={combo:0};
  check(!W.heroDungeonStrike(0,0,4,0,state)&&!state.combo,'miss');
  const hits=[1,2,3].map(()=>W.heroDungeonStrike(0,0,2,0,state).dmg);
  check(hits[2]>hits[1] && hits[1]===hits[0],'third hit');
  app.exitDungeon();
  hud();
  check(label.textContent==='2' && !dodge.classList.contains('cooling'),'field timers');
  near(field.moveSpeed,9.4,'field return');
  return {hits,cd,spd:field.moveSpeed};
}
