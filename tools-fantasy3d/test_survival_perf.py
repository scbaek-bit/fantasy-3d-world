import os, sys, json, time, shutil, hashlib
sys.path.insert(0, '/workspace/tools-fantasy3d')
from v105lib import QA, OUT, APP

PORT = 5872
MODE = 'fixed'
for a in sys.argv[1:]:
    if a == '--base':
        MODE = 'base'
BASE_SWAP = (MODE == 'base')
if BASE_SWAP:
    bak = '/workspace/tmp/v105/arcade_fixed_backup_test.js'
    shutil.copy2(APP + '/js/petland-arcade.js', bak)
    shutil.copy2('/workspace/tmp/v105/deploy-repo/js/petland-arcade.js', APP + '/js/petland-arcade.js')
    print('SWAPPED main arcade.js (baseline run)', flush=True)

q = None
results = []
EXTRA = {}

def chk(name, ok, detail=''):
    q.chk(name, ok, detail); results.append([name, bool(ok), str(detail)[:600]])

def jss(x):
    try:
        v = json.loads(x or '{}')
        if isinstance(v, str): v = json.loads(v)
        return v
    except Exception:
        return {}

WATCH = """(function(){
  if (window.__resWrap) return; window.__resWrap = true;
  window.__live = { mat: 0, geo: 0, alloc: 0, matSet: new WeakSet(), geoSet: new WeakSet(), matDisposed: new WeakSet(), geoDisposed: new WeakSet() };
  window.__allocOn = false;
  var L = window.__live;
  ['MeshStandardMaterial','MeshBasicMaterial','MeshLambertMaterial','MeshPhongMaterial','MeshPhysicalMaterial','MeshToonMaterial','SpriteMaterial','ShaderMaterial','LineBasicMaterial','PointsMaterial'].forEach(function(n){
    var C = THREE[n]; if (!C) return;
    THREE[n] = new Proxy(C, { construct: function(t, a){ var o = Reflect.construct(t, a); if (!L.matSet.has(o)) { L.matSet.add(o); L.mat++; } return o; } });
    if (C.prototype.clone) { var oc = C.prototype.clone; C.prototype.clone = function(){ var c = oc.apply(this, arguments); if (!L.matSet.has(c)) { L.matSet.add(c); L.mat++; } return c; }; }
  });
  ['BoxGeometry','CylinderGeometry','ConeGeometry','SphereGeometry','IcosahedronGeometry','RingGeometry','PlaneGeometry','CircleGeometry','OctahedronGeometry','TorusGeometry','DodecahedronGeometry','BufferGeometry','CapsuleGeometry','TorusKnotGeometry'].forEach(function(n){
    var C = THREE[n]; if (!C) return;
    THREE[n] = new Proxy(C, { construct: function(t, a){ var o = Reflect.construct(t, a); if (!L.geoSet.has(o)) { L.geoSet.add(o); L.geo++; } return o; } });
    if (C.prototype.clone) { var oc = C.prototype.clone; C.prototype.clone = function(){ var c = oc.apply(this, arguments); if (!L.geoSet.has(c)) { L.geoSet.add(c); L.geo++; } return c; }; }
  });
  ['Matrix4','Quaternion','Vector3','Vector2','Euler','Color'].forEach(function(n){
    var C = THREE[n]; if (!C) return;
    THREE[n] = new Proxy(C, { construct: function(t, a){ if (window.__allocOn) L.alloc++; return Reflect.construct(t, a); } });
  });
  var md = THREE.Material.prototype.dispose;
  THREE.Material.prototype.dispose = function(){ try { if (L.matSet.has(this) && !L.matDisposed.has(this)) { L.matDisposed.add(this); L.mat--; } } catch(e){} return md.apply(this, arguments); };
  var gd = THREE.BufferGeometry.prototype.dispose;
  THREE.BufferGeometry.prototype.dispose = function(){ try { if (L.geoSet.has(this) && !L.geoDisposed.has(this)) { L.geoDisposed.add(this); L.geo--; } } catch(e){} return gd.apply(this, arguments); };
})()"""

SNAP = """
(function(){
  var W=CPL.W, AR=W.arcade, S=AR&&AR.sv, r=W.renderer, info=r?r.info:null;
  var sc=S&&S.scene; var meshes=0;
  if(sc){ sc.traverse(function(o){ if(o.isMesh||o.isSkinnedMesh) meshes++; }); }
  var L = window.__live || {};
  return JSON.stringify({
    version: FANTASY.version, saveKey: CPL.D.SAVE_KEY, saveVer: CPL.D.SAVE_VERSION,
    active: AR&&AR.active, mode: CPL.D.app&&CPL.D.app.mode,
    sceneChildren: sc?sc.children.length:0, meshes: meshes,
    canvases: document.querySelectorAll('canvas').length,
    memory: info?{geometries:info.memory.geometries, textures:info.memory.textures}:null,
    programs: info&&info.programs?info.programs.length:0,
    liveMat: L.mat|0, liveGeo: L.geo|0,
    sv: S&&S.cfg?{t:+(S.t||0).toFixed(1), kills:S.kills, enemies:(S.enemies||[]).filter(function(e){return e.alive;}).length, poolActive:(S.pool||[]).filter(function(p){return p.active;}).length, projects:S.projectiles?S.projectiles.length:0, slashes:(S.slashes||[]).length, breaksLeft:S.breaksLeft, paused:S.paused||null, over:!!S.over, hero:!!S.hero, hasHeroDispose: !!(S.hero&&S.hero.dispose), gold:S.gold||0}:null
  });
})()
"""

def sim(n, x=0, z=0):
    """synchronous simulation of n survival frames at 1/60 (no render)"""
    return q.J("(function(){ for (var i=0;i<%d;i++) CPL.W.updateArcade(1/60, {x:%s, z:%s}); return true; })()" % (n, x, z))

try:
    q = QA(port=PORT)
    ctx, pg = q.new_page(tag='main')
    chk("version 10.8.0 · SAVE_KEY cube-pet-land-v37-save(v37) · VERSION 유지",
        q.J("FANTASY.version === '10.8.0' && CPL.D.SAVE_KEY === 'cube-pet-land-v37-save' && CPL.D.SAVE_VERSION === 37 && CPL.D.VERSION === '10.8.0'"),
        q.J("JSON.stringify([FANTASY.version, CPL.D.SAVE_KEY, CPL.D.SAVE_VERSION])"))
    q.enter_field(); pg.wait_for_timeout(600)
    q.J(WATCH)
    chk("Three 자원 계측 훅 설치 (liveMat/liveGeo/alloc)", q.J("!!(window.__live && window.__live.matSet)"), '')

    # ------------------------------------------------------------------ A) 반복 재시작(한 번 더 경로) 3회 — 누수 0
    q.J("FANTASY.api.enterArcade('survival', 1, {cls:'knight', mode:'quick'})")
    pg.wait_for_timeout(1300)
    s_base_enter = jss(q.J(SNAP))
    # 첫 판은 씬·풀 1회 생성 + 전투 FX 풀 워밍업 → 기준을 잡기 위해 워밍업 1회 후 3회 측정
    q.J("CPL.W.arcade._touch = true; CPL.W.arcadeInput(1, 0.3);")
    sim(120, 1, 0.3)
    q.J("CPL.W.arcadeInput(0, 0); CPL.W.arcade._touch = false;")
    RESTART = []
    for k in range(4):
        q.J("FANTASY.api.enterArcade('survival', 1, {cls:'knight', mode:'quick'})")
        pg.wait_for_timeout(450)
        snap = jss(q.J(SNAP))  # 재시작 직후(새 히어로·펫 생성 시점) 스냅샷 — 생성 누수만 검출
        RESTART.append(snap)
    EXTRA['restarts_knight'] = [{k: s.get(k) for k in ['liveMat', 'liveGeo', 'sceneChildren', 'canvases', 'memory', 'programs', 'sv']} for s in RESTART]
    R3 = RESTART[1:]
    mats = [s['liveMat'] for s in R3]; geos = [s['liveGeo'] for s in R3]; memg = [(s.get('memory') or {}).get('geometries') for s in R3]; kids = [s['sceneChildren'] for s in R3]; canv = [s['canvases'] for s in R3]
    chk("기사 재시작 3회: live material/geometry 증가 0 (히어로·펫 clone 누수 제거)",
        max(mats) - min(mats) == 0 and max(geos) - min(geos) == 0, {'liveMat': mats, 'liveGeo': geos})
    chk("기사 재시작 3회: renderer geometries/씬 자식/캔버스 수 유지",
        max(memg) - min(memg) <= 1 and max(kids) - min(kids) <= 1 and max(canv) - min(canv) == 0, {'memGeo': memg, 'sceneChildren': kids, 'canvases': canv, 'programs': [s.get('programs') for s in R3]}),
    # rAF 루프 중복 0
    raf = jss(q.J("""new Promise(function(res){ var seen=new Set(), n=0, t0=performance.now(); var orig=window.requestAnimationFrame; window.requestAnimationFrame=function(cb){ if(cb && cb !== loop) seen.add(cb); return orig.call(window, cb); };
        function loop(){ n++; if(performance.now()-t0<1600) orig.call(window, loop); else { window.requestAnimationFrame=orig; res(JSON.stringify({frames:n, distinct:seen.size})); } }
        orig.call(window, loop); })"""))
    EXTRA['raf'] = raf
    chk("재시작 후 rAF 콜백 루프 1개 (중복 RAF 0 — 샘플러 제외; FX 루프 이동 시 최대 2)", 1 <= raf.get('distinct', 9) <= 2, raf)

    # ------------------------------------------------------------------ B) 바버리안(비-네이티브 무기 소품 지오메트리) 재시작 2회
    q.J("FANTASY.api.enterArcade('survival', 1, {cls:'barbarian', mode:'quick'})"); pg.wait_for_timeout(500)
    sim(30, 1, 0)
    q.J("FANTASY.api.enterArcade('survival', 1, {cls:'barbarian', mode:'quick'})"); pg.wait_for_timeout(400); sim(30, 1, 0)
    rb1 = jss(q.J(SNAP))
    q.J("FANTASY.api.enterArcade('survival', 1, {cls:'barbarian', mode:'quick'})"); pg.wait_for_timeout(400); sim(30, 1, 0)
    rb2 = jss(q.J(SNAP))
    EXTRA['barbarian'] = [rb1, rb2]
    chk("버서커 재시작: 무기·방패 소품 지오메트리/material 증가 0",
        rb2['liveGeo'] - rb1['liveGeo'] == 0 and rb2['liveMat'] - rb1['liveMat'] == 0 and ((rb2.get('memory') or {}).get('geometries') - (rb1.get('memory') or {}).get('geometries')) == 0,
        {'liveGeo': [rb1['liveGeo'], rb2['liveGeo']], 'liveMat': [rb1['liveMat'], rb2['liveMat']], 'memGeo': [(rb1.get('memory') or {}).get('geometries'), (rb2.get('memory') or {}).get('geometries')]})

    # ------------------------------------------------------------------ C) 프레임당 할당 (THREE Vector3/Matrix4/Quaternion/Euler/Color)
    q.J("FANTASY.api.enterArcade('survival', 1, {cls:'knight', mode:'quick'})"); pg.wait_for_timeout(400)
    q.J("CPL.W.arcadeDebug.svGod(true); CPL.W.arcadeDebug.svSetT(20); CPL.W.arcadeDebug.svGrantWeapon('arrow'); CPL.W.arcadeDebug.svGrantWeapon('daggerfan'); CPL.W.arcadeDebug.svGrantWeapon('aura');")
    sim(60, 0, 0)  # warm: enemies/projectiles present
    alloc = jss(q.J("""(function(){ var L=window.__live; L.alloc=0; window.__allocOn=true; for (var i=0;i<60;i++) CPL.W.updateArcade(1/60, {x:0.3, z:0.1}); window.__allocOn=false; return JSON.stringify({alloc:L.alloc, perFrame: +(L.alloc/60).toFixed(1), projectiles: CPL.W.arcade.sv.projectiles.length, enemies: CPL.W.arcade.sv.enemies.filter(function(e){return e.alive;}).length}); })()"""))
    EXTRA['alloc'] = alloc
    chk("프레임당 THREE 임시객체 할당 ≤ 2개 (구: Matrix4·Quat·Vec3×2·Euler·Color × 2함수 = 12/프레임)",
        alloc.get('perFrame', 99) <= 2.0, alloc)

    # ------------------------------------------------------------------ D) dt 클램프 · 탭 전환(3초 정지) 안전
    dtr = jss(q.J("""(function(){ var S=CPL.W.arcade.sv; var x0=S.player.x; var t0=S.t; CPL.W.updateArcade(5, {x:1, z:0}); return JSON.stringify({dx:+(S.player.x-x0).toFixed(3), dS:+(S.t-t0).toFixed(3), speed:+S.player.speed.toFixed(2), maxAllowed:+(S.player.speed*0.05+0.01).toFixed(3)}); })()"""))
    EXTRA['dt'] = dtr
    chk("dt=5s 직접 호출 시 이동·시간 ≤ 50ms 상한 (구: 26m 순간이동·5초 경과)", dtr.get('dx', 99) <= dtr.get('maxAllowed', 0) and dtr.get('dS', 99) <= 0.051, dtr)
    ts = {}
    for attempt in range(2):
        q.J("""(function(){ var S=CPL.W.arcade.sv; window.__ts=[]; window.__samp=true; (function l(){ try { window.__ts.push([performance.now(), S.t, S.player.x, S.player.hp]); } catch(e){} if (window.__samp) requestAnimationFrame(l); })(); return JSON.stringify({x0:S.player.x, hp0:S.player.hp, t0:S.t}); })()""")
        pg.wait_for_timeout(500)
        q.J("(function(){ var t=performance.now(); while(performance.now()-t<2000){} return true; })()")
        pg.wait_for_timeout(4000)
        ts = jss(q.J("JSON.stringify((function(){ window.__samp=false; var a=window.__ts, maxJump=0, maxTdt=0, gap=0; for (var i=1;i<a.length;i++){ var w=a[i][0]-a[i-1][0]; if (w>=500 && w>gap) { gap=w; maxTdt=a[i][1]-a[i-1][1]; maxJump=Math.abs(a[i][2]-a[i-1][2]); } } return {n:a.length, gap:+gap.toFixed(0), maxTdt:+maxTdt.toFixed(3), maxJump:+maxJump.toFixed(3)}; })())"))
        if ts.get('gap', 0) > 0:
            break
    EXTRA['stall'] = ts
    chk("2초 메인스레드 정지(탭 전환 모사) 후 첫 프레임 시간 진행 ≤ 50ms · 순간이동 없음", 0 < ts.get('gap', 0) and ts.get('maxTdt', 9) <= 0.06 and ts.get('maxJump', 9) <= 0.31, ts)

    # ------------------------------------------------------------------ E) 스테일 경계 클램프 버그 (먼 좌표에서 스폰/보스/화살/상자)
    q.J("FANTASY.api.enterArcade('survival', 1, {cls:'knight', mode:'quick'})"); pg.wait_for_timeout(400)
    far = jss(q.J("""(function(){ var S=CPL.W.arcade.sv, D=CPL.W.arcadeDebug; D.svGod(true); S.player.x=160; S.player.z=160; D.svSetT(29); S.waveT=0.001; S.spawnT=0.001;
        for (var i=0;i<80;i++) CPL.W.updateArcade(1/60, {x:0, z:0});
        var pts=S.enemies.filter(function(e){return e.alive;}).map(function(e){ return Math.hypot(e.x-S.player.x, e.z-S.player.z); });
        return JSON.stringify({n:pts.length, maxDist: pts.length?+Math.max.apply(null, pts).toFixed(1):null, minDist: pts.length?+Math.min.apply(null, pts).toFixed(1):null, waveN:S.waveN}); })()"""))
    EXTRA['far_wave'] = far
    chk("먼 곳(x160,z160) 웨이브: 적이 플레이어 주변(≤22m)에 스폰 (구: z ±15.5 고정 클램프로 140m 밖)",
        far.get('n', 0) > 0 and (far.get('maxDist') or 999) <= 22, far)
    boss = jss(q.J("""(function(){ var S=CPL.W.arcade.sv, D=CPL.W.arcadeDebug; D.svForceBoss('final'); S.bossT=0.001; S.boss=null;
        for (var i=0;i<6;i++) CPL.W.updateArcade(1/60, {x:0, z:0});
        return JSON.stringify(S.boss ? {dist:+Math.hypot(S.boss.x-S.player.x, S.boss.z-S.player.z).toFixed(1), x:+S.boss.x.toFixed(1), z:+S.boss.z.toFixed(1)} : null); })()"""))
    EXTRA['far_boss'] = boss
    chk("먼 곳 보스 등장: 플레이어 주변 반경 ~11m (구: ±13 고정 스폰으로 200m 밖)", bool(boss) and 3 <= boss.get('dist', 999) <= 16, boss)
    arrow = jss(q.J("""(function(){ var S=CPL.W.arcade.sv, D=CPL.W.arcadeDebug; D.svGod(true); D.svGrantWeapon('arrow'); D.svGrantWeapon('arrow'); var d0=S.dmgDealt||0, k0=S.kills; var maxProj=0, killed=0; for (var i=0;i<60;i++){ CPL.W.updateArcade(1/60, {x:0, z:0}); if (S.projectiles.length>maxProj) maxProj=S.projectiles.length; }
        return JSON.stringify({dmgDealt0:d0, dmgDealt1:S.dmgDealt||0, dmg:+( (S.dmgDealt||0)-d0 ).toFixed(1), kills:[k0, S.kills], maxProj:maxProj}); })()"""))
    EXTRA['far_arrow'] = arrow
    chk("먼 곳 화살: 투사체 생성·적 타격 (구: |x|>19 즉시 소멸로 피해 0)", arrow.get('dmg', 0) > 0 and arrow.get('maxProj', 0) > 0, arrow)
    chest = jss(q.J("""(function(){ var S=CPL.W.arcade.sv, D=CPL.W.arcadeDebug; S.chest=null; S.chestMesh.visible=false; D.svSetT(26); S.chestT=0.001;
        for (var i=0;i<3;i++) CPL.W.updateArcade(1/60, {x:0, z:0});
        return JSON.stringify(S.chest ? {x:+S.chest.x.toFixed(1), z:+S.chest.z.toFixed(1), dz:+(S.chest.z-S.player.z).toFixed(1)} : null); })()"""))
    EXTRA['far_chest'] = chest
    chk("먼 곳(z160) 보물상자: 플레이어 근처 z≈160 에 등장 (구: z≤11 클램프)", bool(chest) and chest.get('z', 0) > 100, chest)

    # ------------------------------------------------------------------ F) 게임플레이 회귀 — 처치·젬·레벨업 카드·상자 스핀·보스·부서지는 소품 수
    q.J("FANTASY.api.enterArcade('survival', 1, {cls:'knight', mode:'quick'})"); pg.wait_for_timeout(400)
    gp = jss(q.J("""(function(){ var S=CPL.W.arcade.sv, D=CPL.W.arcadeDebug, W=CPL.W; D.svGod(true); D.svSetT(22); S.waveT=0.001; S.spawnT=0.001;
        for (var i=0;i<90;i++) CPL.W.updateArcade(1/60, {x:0, z:0});
        var n0=S.kills; var killed=D.svKills(); for (var i=0;i<5;i++) CPL.W.updateArcade(1/60, {x:0, z:0});
        var gemsAlive=S.gems.filter(function(g){return g.alive;}).length;
        var breaks0=S.breaks; S.player.x=S.breakables[0].x; S.player.z=S.breakables[0].z; for (var i=0;i<3;i++) CPL.W.updateArcade(1/60, {x:0, z:0});
        var b0=S.breakables.filter(function(b){return b.alive;}).length;
        D.svLevelUp(); var paused=S.paused, cards=S.draft?S.draft.cards.length:0;
        return JSON.stringify({enemies: n0, killed:killed, kills:S.kills, gemsAlive:gemsAlive, breaks0:breaks0, breaks:S.breaks, breakablesLeft:S.breaksLeft, breakablesAliveFilter:b0, paused:paused, cards:cards, hudBreakLeft: W.arcadeHud().survival.breakablesLeft}); })()"""))
    EXTRA['gameplay'] = gp
    chk("처치·젬 드랍·부서지는 소품 파괴 동작", gp.get('killed', 0) > 0 and gp.get('gemsAlive', 0) > 0 and gp.get('breaks', 0) > gp.get('breaks0', 0), gp)
    chk("breaksLeft 카운터가 실제 alive 수와 일치", gp.get('breakablesLeft') == gp.get('breakablesAliveFilter') and gp.get('hudBreakLeft') == gp.get('breakablesAliveFilter'), {'counter': gp.get('breakablesLeft'), 'alive': gp.get('breakablesAliveFilter'), 'hud': gp.get('hudBreakLeft')})
    chk("레벨업 → 3장 카드 draft 일시정지", gp.get('paused') == 'draft' and gp.get('cards') == 3, {'paused': gp.get('paused'), 'cards': gp.get('cards')})
    pick = q.J("JSON.stringify(CPL.W.arcadeDraftPick(0))")
    chk("카드 선택 → 일시정지 해제", '"ok":true' in (pick or ''), pick)
    chest2 = jss(q.J("""(function(){ try { var S=CPL.W.arcade.sv, D=CPL.W.arcadeDebug; S.paused=null; var c=D.svSpawnChest(); for (var i=0;i<3;i++) CPL.W.updateArcade(1/60, {x:0, z:0});
        var paused=S.paused; var sp=CPL.W.arcadeChestSpin(); CPL.UI.arcade.svChestClose(); S.paused=null; return JSON.stringify({paused:paused, spin: sp?{ok:sp.ok, spins:sp.spins, n:sp.rewards.length}:null}); } catch(e){ return JSON.stringify({err: String(e && e.stack || e)}); } })()"""))
    EXTRA['chest'] = chest2
    chk("보물상자 픽업 → 룰렛 스핀 보상 지급", chest2.get('paused') == 'chest' and bool(chest2.get('spin')) and chest2['spin'].get('ok') is True and chest2['spin'].get('n', 0) >= 1, chest2)

    # ------------------------------------------------------------------ G) 검기(성스러운 대검) 슬래시 메시 — 스윙 중 재시작 시 지오메트리/재질 해제
    sl = jss(q.J("""(function(){ try { var S=CPL.W.arcade.sv, D=CPL.W.arcadeDebug; S.paused=null; D.svSetT(5); S.weapons=[{id:'holy',lvl:1,evolved:false,cdT:0}]; S.slashes=[];
        var k0=S.scene.children.length; var liveBefore=window.__live.geo; var got=0; for (var i=0;i<10;i++){ CPL.W.updateArcade(1/60, {x:0, z:0}); if (S.slashes.length>0){ got=S.slashes.length; break; } }
        var k1=S.scene.children.length;
        FANTASY.api.enterArcade('survival', 1, {cls:'knight', mode:'quick'});
        return JSON.stringify({got:got, k0:k0, k1:k1, k2:S.scene.children.length, after:S.slashes.length, geoDelta: window.__live.geo - liveBefore}); } catch(e){ return JSON.stringify({err: String(e && e.stack || e)}); } })()"""))
    EXTRA['slash'] = sl
    chk("성스러운 베기 검기 메시: 스윙 중 재시작 시 제거 + 지오메트리 해제 (누수 0)", sl.get('got', 0) > 0 and sl.get('after') == 0 and sl.get('k2', 99) <= sl.get('k0', 0) and sl.get('geoDelta', 99) <= 0, sl)

    # ------------------------------------------------------------------ H) 일시정지(상자 룰렛 대기) 중 이탈 — setInterval·오버레이 정리 + 생존골드 저장
    quit = jss(q.J("""(function(){ try { var S=CPL.W.arcade.sv, D=CPL.W.arcadeDebug; D.svGod(true); D.svSetT(30); S.waveT=0.001; S.spawnT=0.001; S.paused=null;
        for (var i=0;i<90;i++) CPL.W.updateArcade(1/60, {x:0, z:0}); D.svKills(); S.gold = Math.max(S.gold||0, 5); S.paused='chest'; S.chest={x:S.player.x, z:S.player.z, t:10, jackpot:false, spins:0, tim:0}; S.draft=null;
        var AUI=CPL.UI.arcade; AUI.svChestKey=null; AUI.renderSurvivalHud(CPL.W.arcadeHud().survival);
        var timerOn = !!AUI._reelTimer; var chestOn = document.getElementById('svChest').classList.contains('on');
        var before = {goldMem: (CPL.D.game.arcade.survivalGold||0)};
        FANTASY.api.arcadeQuit(false);
        var saved = JSON.parse(localStorage.getItem('cube-pet-land-v37-save')||'{}');
        return JSON.stringify({timerOn:timerOn, timerAfter:!!AUI._reelTimer, chestOn:chestOn, chestAfter: document.getElementById('svChest').classList.contains('on'), goldMem:before.goldMem, goldSaved: (saved.arcade||{}).survivalGold||0}); } catch(e){ return JSON.stringify({err: String(e && e.stack || e)}); } })()"""))
    EXTRA['quit_cleanup'] = quit
    chk("상자 룰렛 대기 중 이탈: 70ms setInterval 해제 + #svChest 오버레이 닫힘", quit.get('timerOn') is True and quit.get('timerAfter') is False and quit.get('chestAfter') is False, quit)
    chk("중도 이탈 시 획득 생존 골드 localStorage 저장", quit.get('goldMem', 0) > 0 and quit.get('goldSaved', -1) == quit.get('goldMem', 0), {'mem': quit.get('goldMem'), 'saved': quit.get('goldSaved')})

    # (스크린샷은 별도 캡처: projects/fantasy-3d-world/shots/surv-perf-01.png · surv-perf-02-reenter.png — SwiftShader 셰이더 검증 플레이크 시 재시도 필요)

    # ------------------------------------------------------------------ 오류 카운트
    perrs = q.errs[:]; cerrs = q.real_cerrs()[:]; http = q.http404[:]
    EXTRA['errors'] = {'pageerror': perrs, 'consoleError': cerrs, 'http400': http}
    chk("pageerror 0", len(perrs) == 0, perrs[:5])
    chk("console.error 0", len(cerrs) == 0, cerrs[:5])
    chk("HTTP ≥ 400 = 0 (에셋 로딩 실패 0)", len(http) == 0, http[:5])

    passed = sum(1 for r in results if r[1]); total = len(results)
    print('\n===== SURVIVAL PERF TEST [%s] %d/%d PASS =====' % (MODE, passed, total), flush=True)
    for r in results:
        print(('PASS ' if r[1] else 'FAIL ') + r[0] + ((' :: ' + r[2][:220]) if r[2] else ''), flush=True)
    out = '/workspace/tmp/v105/test_survival_perf_%s.json' % MODE
    open(out, 'w').write(json.dumps({'mode': MODE, 'passed': passed, 'total': total, 'results': results, 'extra': EXTRA}, ensure_ascii=False, indent=1))
    print('SAVED', out, flush=True)
finally:
    try: q and q.close()
    except Exception: pass
    if BASE_SWAP:
        shutil.copy2('/workspace/tmp/v105/arcade_fixed_backup_test.js', APP + '/js/petland-arcade.js')
        print('RESTORED fixed arcade.js', hashlib.sha256(open(APP + '/js/petland-arcade.js', 'rb').read()).hexdigest()[:12], flush=True)
