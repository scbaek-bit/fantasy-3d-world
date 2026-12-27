import os, sys, json, time
sys.path.insert(0, '/workspace/tools-fantasy3d')
from v105lib import QA, OUT, TMP, APP

OUTDIR = OUT  # /workspace/projects/fantasy-3d-world/shots
PORT = 5861
q = None; results = []; EXTRA = {}


def chk(name, ok, detail=''):
    q.chk(name, ok, detail); results.append([name, bool(ok), str(detail)[:500]])


def section(fn):
    try:
        fn()
    except Exception as ex:
        print('SECTION_ERR', getattr(fn, '__name__', fn), str(ex)[:300], flush=True)


def A3(q):
    return q.LD(q.J("JSON.stringify(CPL.W.aquaState() && CPL.W.aquaState().aqua3d)") or '{}')


try:
    q = QA(port=PORT)

    # ------------------------------------------------------------------ 0) 부트 / 버전
    ctx, pg = q.new_page(tag='main')
    chk("version 10.8.0", q.J("FANTASY.version") == '10.8.0', q.J("FANTASY.version"))
    chk("SAVE_KEY v37", q.J("CPL.D.SAVE_KEY") == 'cube-pet-land-v37-save' and q.J("CPL.D.SAVE_VERSION") == 37, q.J("CPL.D.SAVE_KEY"))
    chk("v108 css/js 로드 · ?v=37 (?v=36 없음)", q.J("[...document.styleSheets].some(s=>s.href&&s.href.indexOf('style-v108.css')>=0) && !!CPL.D.V108 && !!CPL.D.V108.aqua3D && document.documentElement.innerHTML.indexOf('?v=36') < 0"), '')

    q.enter_field()
    pg.wait_for_timeout(500)

    # ------------------------------------------------------------------ 1) 아쿠아 3D 본 검사
    def t_aqua():
        print('\n== AQUA 3D ==', flush=True)
        q.J("try { CPL.D.app.enterArcade('aqua', 1, {}); } catch(e){ window.__gErr=String(e && e.stack || e); }")
        chk("아쿠아 오락실 진입", q.wait_js("CPL.W.arcade && CPL.W.arcade.active === 'aqua'", 10), q.J("window.__gErr||null"))
        t0 = time.time()
        ok3d = q.wait_js("(function(){var s=CPL.W.aquaState(); return !!(s && s.aqua3d && s.aqua3d.ok);})()", 45)
        boot = round(time.time() - t0, 2)
        pg.wait_for_timeout(1200)

        a0 = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}'); a3 = a0.get('aqua3d') or {}
        EXTRA['boot_s'] = boot; EXTRA['a0'] = {k: a3.get(k) for k in ['ok', 'reason', 'fishReady', 'reefReady', 'frames', 'player', 'render', 'dprMul', 'reefDraws']}
        chk("3D 아쿠아 레이어 활성 (ok)", ok3d is True and a3.get('ok') is True, {'boot_s': boot, 'ok': a3.get('ok'), 'reason': a3.get('reason')})
        chk("cute_fish_pack 35종 로드 · 구형 fish_pack 0", a3.get('fishReady') == 35 and len(a3.get('fishFiles') or []) == 35 and not any(f in (a3.get('fishFiles') or []) for f in ('dolphin', 'fish1', 'fish2', 'fish3', 'manta_ray', 'whale')), (a3.get('fishReady'), len(a3.get('fishFiles') or [])))
        chk("reef 25종 로드", a3.get('reefReady') == 25 and len(a3.get('reefFiles') or []) == 25, a3.get('reefReady'))
        chk("reef 재질 병합 최적화 (병합 드로우 수 ≤ 60)", (a3.get('reefDraws') or 999) <= 60, a3.get('reefDraws'))

        # --- DOM 캔버스 연결 (v10.8 치명 버그 수정 확인: 렌더러가 DOM에 붙은 canvas.v108-aq3d 를 직접 그림)
        dom = q.LD(q.J("""JSON.stringify((function(){
          var c=document.querySelector('#aquaHud canvas.v108-aq3d'), cv=document.querySelector('#aquaHud .v96-cv');
          var A=CPL.D.V108.aqua3D; var r=c?c.getBoundingClientRect():null;
          return {has3d:!!c, sameCanvas: !!(c && A.renderer && A.renderer.domElement===c), cw:c?c.width:0, ch:c?c.height:0,
            rect:r?[Math.round(r.width),Math.round(r.height)]:null, cls:document.querySelector('#aquaHud').className,
            z3d:c?getComputedStyle(c).zIndex:null, zcv:cv?getComputedStyle(cv).zIndex:null, bgcv:cv?getComputedStyle(cv).backgroundColor:null,
            n3d: document.querySelectorAll('canvas.v108-aq3d').length};
        })())""") or '{}')
        EXTRA['dom'] = dom
        chk("3D 캔버스가 DOM 캔버스와 동일 (빈 캔버스 버그 수정)", dom.get('has3d') is True and dom.get('sameCanvas') is True and (dom.get('cw') or 0) >= 300 and 'a3d-on' in str(dom.get('cls')) and dom.get('n3d') == 1, dom)

        pl = a3.get('player') or {}
        chk("플레이어 3D 눈알 구(2개) + 헤엄 클립 + cute 모델", (pl.get('eyes') or 0) >= 2 and pl.get('clip') is not None and pl.get('file') == 'clownfish' and pl.get('art') == 'clown', pl)
        chk("햇빛 기둥·카우스틱·다시마·boids·숨기 스팟·산호초", (a3.get('godRays') or 0) >= 4 and (a3.get('caustics') or 0) >= 4 and (a3.get('kelps') or 0) >= 4 and (a3.get('school') or 0) >= 6 and (a3.get('hideSpots') or 0) >= 2 and (a3.get('reefObjects') or 0) >= 60, (a3.get('godRays'), a3.get('caustics'), a3.get('kelps'), a3.get('school'), a3.get('hideSpots'), a3.get('reefObjects')))
        chk("표정 텍스처 5종 생성", set(a3.get('eyeTex') or []) >= {'normal', 'blink', 'happy', 'scared', 'angry'}, a3.get('eyeTex'))

        # 01) 오프닝 뷰
        q.shot('aqua3d-01-start.png')

        # 02) 근접 클로즈업 (최대 줌 1.5 — 플레이어 물고기/눈알)
        q.J("CPL.D.V106.aquaDebug.setZoom(1.5)"); pg.wait_for_timeout(900)
        z1 = q.LD(q.J("JSON.stringify(CPL.W.aquaState().zoom)") or '{}')
        chk("수동 확대(zoomMul 1.5) 3D 카메라 반영", abs((z1.get('manual') or 0) - 1.5) < 0.01 and (z1.get('scale') or 0) > 1.0, z1)
        a3z = A3(q)
        chk("확대 시 기준면 초점거리 H 유지·시야 축소", (a3z.get('cam') or {}).get('viewHpx', 9e9) < 900, a3z.get('cam'))
        q.shot('aqua3d-02-closeup.png')
        q.J("CPL.D.V106.aquaDebug.setZoom(1.0)"); pg.wait_for_timeout(500)

        # 먹방(Attack) 클립 + 신남 표정
        e0 = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}')
        q.J("CPL.D.V106.aquaDebug.spawn('clown', 8, 0);"); pg.wait_for_timeout(280)
        e1 = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}'); a3e = e1.get('aqua3d') or {}
        EXTRA['eat'] = {'eats0': e0.get('eats'), 'eats1': e1.get('eats'), 'expr': a3e.get('expression'), 'clip': (a3e.get('player') or {}).get('clip')}
        chk("먹이 흡수 → Attack 클립/신남 표정", (e1.get('eats') or 0) > (e0.get('eats') or 0) and ((a3e.get('player') or {}).get('clip') == 'Attack' or a3e.get('expression') == 'happy'), EXTRA['eat'])
        pg.wait_for_timeout(900)
        a3r = A3(q)
        chk("먹방 후 Swimming_Normal 복귀", (a3r.get('player') or {}).get('clip') in ('Swimming_Normal', 'Swimming_Fast'), (a3r.get('player') or {}).get('clip'))

        # 레벨 성장 → 3D 모델 교체 (v106 AQ_TIER_ART: Lv.3=blue_tang)
        q.J("CPL.D.V106.aquaDebug.grantXp(100)"); pg.wait_for_timeout(1000)
        a3g = A3(q); stg = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}')
        chk("레벨업(Lv.3) → 3D 모델 성장(blue_tang) · 눈알 구 재생성", (stg.get('lv') or 1) >= 3 and (a3g.get('player') or {}).get('art') == 'blue_tang' and (a3g.get('player') or {}).get('eyes') >= 2, {'lv': stg.get('lv'), 'player': a3g.get('player')})

        # 03) 포식자 추격 + 놀람 표정 + 붉은 오라
        q.J("""(function(){ var s=CPL.W.aquaState(); var p=s.player; var d=CPL.D.V106.aquaDebug;
              d.moveRival(6, Math.round(p.x+140), Math.round(p.y+20)); d.moveRival(7, Math.round(p.x-140), Math.round(p.y+40));
              d.spawn('shrimp', 12, 4); d.spawn('shrimp', -12, 4); })()""")
        pg.wait_for_timeout(900)
        a3c = A3(q)
        EXTRA['chase'] = {'predators': a3c.get('predators'), 'scared': a3c.get('scared'), 'expr': a3c.get('expression'), 'ents': a3c.get('ents')}
        chk("포식자 접근 → predators/scared>0 · 놀람 표정", (a3c.get('predators') or 0) >= 1 and (a3c.get('scared') or 0) >= 1 and a3c.get('expression') == 'scared', EXTRA['chase'])
        chk("포식자 레이어 표시 (rivals 렌더 ≥1)", (a3c.get('ents') or {}).get('rivals', 0) >= 1, (a3c.get('ents') or {}).get('rivals'))
        q.shot('aqua3d-03-chase.png')
        # 포식자 멀리 → 표정 복귀 (모든 라이벌을 멀리 보냄)
        q.J("for (var i=0;i<8;i++) CPL.D.V106.aquaDebug.moveRival(i, 120 + i*320, 140 + (i%2)*1300);"); pg.wait_for_timeout(1000)
        a3n = A3(q)
        chk("포식자 이탈 → 표정 정상 복귀", a3n.get('expression') in ('normal', 'blink') and (a3n.get('predators') or 0) == 0, {'expr': a3n.get('expression'), 'pred': a3n.get('predators')})

        # 04) 축소 줌아웃 — 넓은 산호초 / 빛줄기 / boids
        q.J("CPL.D.V106.aquaDebug.setZoom(0.72)"); pg.wait_for_timeout(1000)
        z2 = q.LD(q.J("JSON.stringify(CPL.W.aquaState().zoom)") or '{}')
        a3z2 = A3(q)
        chk("수동 축소(zoomMul 0.72) · 시야 확장", abs((z2.get('manual') or 0) - 0.72) < 0.01 and (a3z2.get('cam') or {}).get('viewHpx', 0) > 1500, {'zoom': z2, 'cam': a3z2.get('cam')})
        q.shot('aqua3d-04-zoom.png')
        q.J("CPL.D.V106.aquaDebug.setZoom(1.0)")

        # 프레임 진행 + 렌더 통계 (적응형 해상도)
        f0 = (A3(q).get('frames') or 0)
        okf = q.wait_js("(function(){var s=CPL.W.aquaState().aqua3d; return s.frames >= %d;})()" % (f0 + 20), 14)
        a3f = A3(q); rd = a3f.get('render') or {}
        EXTRA['render'] = rd
        chk("3D 프레임 렌더 진행 (20프레임 이상 · 렌더 스탯 기록)", okf is True and (rd.get('calls') or 0) > 0, {'frames': a3f.get('frames'), 'render': rd})
        chk("드로우콜/삼각형 최적화 (calls ≤ 260 · tris ≤ 220k)", (rd.get('calls') or 9999) <= 260 and (rd.get('tris') or 9e9) <= 220000, rd)
        chk("적응형 해상도(dprMul) 동작 — 헤드리스 소프트웨어 GL 에서도 프레임 확보", 0.4 <= (a3f.get('dprMul') or 0) <= 1.0, a3f.get('dprMul'))

    section(t_aqua)

    # ------------------------------------------------------------------ 2) 종료 · 재입장 (누수 0)
    def t_lifecycle():
        print('\n== LIFECYCLE ==', flush=True)
        st1 = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}')
        fA = (st1.get('aqua3d') or {}).get('frames') or 0
        q.J("try { CPL.W.arcadeQuit(false); CPL.D.app.exitArcade(false); } catch(e){}")
        pg.wait_for_timeout(700)
        d1 = q.LD(q.J("""JSON.stringify((function(){ var A=CPL.D.V108.aqua3D, i=CPL.D.V108.aquaDebug.info(); return {
          active:A.active, ok:A.ok, renderer: !!A.renderer, scene: !!A.scene, canvasInDom: document.querySelectorAll('canvas.v108-aq3d').length,
          cls:(document.getElementById('aquaHud')||{}).className||'', lastStop:i.lastStop, builds:i.builds, stops:i.stops, gen:i.gen, ctxLost: CPL.D.V108.aquaDebug.lastCtxLost() }; })())""") or '{}')
        EXTRA['exit1'] = d1
        chk("나가기: 3D 정지 · 캔버스 DOM 제거 · 렌더러 해제", d1.get('active') is False and d1.get('ok') is False and d1.get('renderer') is False and d1.get('canvasInDom') == 0 and 'a3d-on' not in str(d1.get('cls')), d1)
        chk("나가기: WebGL 컨텍스트 해제(forceContextLoss → isContextLost)", d1.get('ctxLost') is True or (d1.get('lastStop') or {}).get('lostAfter') is True, {'ctxLost': d1.get('ctxLost'), 'lastStop': d1.get('lastStop')})
        pg.wait_for_timeout(600)
        st2 = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}')
        fB = (st2.get('aqua3d') or {}).get('frames') or 0
        chk("나가기 후 3D 프레임 정지 (중복 RAF 없음)", fA == fB, (fA, fB))

        # 재입장 1 (캐시 즉시 복원)
        t0 = time.time()
        q.J("try { CPL.D.app.enterArcade('aqua', 1, {}); } catch(e){ window.__gErr=String(e && e.stack || e); }")
        q.wait_js("CPL.W.arcade && CPL.W.arcade.active === 'aqua'", 10)
        ok2 = q.wait_js("(function(){var s=CPL.W.aquaState(); return !!(s && s.aqua3d && s.aqua3d.ok);})()", 12)
        re_s = round(time.time() - t0, 2)
        pg.wait_for_timeout(1200)
        a3b = A3(q)
        n3d = q.J("document.querySelectorAll('canvas.v108-aq3d').length")
        EXTRA['reenter'] = {'sec': re_s, 'ok': ok2, 'frames': a3b.get('frames'), 'builds': a3b.get('builds'), 'stops': a3b.get('stops'), 'n3d': n3d}
        chk("재입장: 캐시로 즉시 3D 복원 · 캔버스 1개 · 중복 빌드 없음", ok2 is True and n3d == 1 and a3b.get('builds') == 2, EXTRA['reenter'])
        chk("재입장: 3D 프레임 재개", (a3b.get('frames') or 0) > 5, a3b.get('frames'))
        okf2 = q.wait_js("(function(){var s=CPL.W.aquaState().aqua3d; return s.frames >= %d;})()" % ((a3b.get('frames') or 0) + 6), 10)
        chk("재입장: RAF 정상 진행 (프레임 증가)", okf2 is True, A3(q).get('frames'))

        # 재입장 2 (반복 누수 확인)
        q.J("try { CPL.W.arcadeQuit(false); CPL.D.app.exitArcade(false); } catch(e){}"); pg.wait_for_timeout(500)
        q.J("try { CPL.D.app.enterArcade('aqua', 1, {}); } catch(e){}")
        q.wait_js("CPL.W.arcade && CPL.W.arcade.active === 'aqua'", 10)
        ok3 = q.wait_js("(function(){var s=CPL.W.aquaState(); return !!(s && s.aqua3d && s.aqua3d.ok);})()", 12)
        pg.wait_for_timeout(900)
        a3c = A3(q)
        n3d2 = q.J("document.querySelectorAll('canvas.v108-aq3d').length")
        chk("재입장 2회차: ok · 캔버스 1개 · builds=3 · pageerror 0", ok3 is True and n3d2 == 1 and a3c.get('builds') == 3 and len(q.errs) == 0, {'n3d': n3d2, 'builds': a3c.get('builds'), 'errs': q.errs[:2]})
        q.J("try { CPL.W.arcadeQuit(false); CPL.D.app.exitArcade(false); } catch(e){}"); pg.wait_for_timeout(600)

    section(t_lifecycle)

    # ------------------------------------------------------------------ 2.5) main 세션 클린 검사 (폴백 테스트 전 스냅샷)
    def t_clean():
        print('\n== CLEAN (main session) ==', flush=True)
        EXTRA['main_errs'] = {'pageerror': list(q.errs), 'console_error': list(q.real_cerrs()), 'http4xx': list(q.http404)}
        chk("main 세션 pageerror 0 · console.error(real) 0 · HTTP>=400 0", len(q.errs) == 0 and len(q.real_cerrs()) == 0 and len(q.http404) == 0, EXTRA['main_errs'])

    section(t_clean)

    # ------------------------------------------------------------------ 3) 2D 폴백 (GLB 실패)
    def t_fallback_glb():
        print('\n== FALLBACK GLB ==', flush=True)
        ctx2, pg2 = q.new_page(tag='fbglb')
        try:
            ctx2.route('**/*.glb*', lambda route: route.abort())
        except Exception as ex:
            print('route err', ex, flush=True)
        q.enter_field(); pg2.wait_for_timeout(300)
        q.J("try { CPL.D.app.enterArcade('aqua', 1, {}); } catch(e){ window.__gErr=String(e); }")
        q.wait_js("CPL.W.arcade && CPL.W.arcade.active === 'aqua'", 10)
        pg2.wait_for_timeout(2600)
        s = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}'); a3 = s.get('aqua3d') or {}
        EXTRA['fbglb'] = {k: a3.get(k) for k in ['ok', 'failed', 'reason', 'fishReady', 'reefReady']}
        chk("GLB 로드 실패 → 안전 폴백 (ok=false · failed · reason=glb-failed)", a3.get('ok') is False and a3.get('failed') is True and a3.get('reason') in ('glb-failed', 'timeout'), EXTRA['fbglb'])
        f1 = s.get('drawing') or 0
        inc = q.wait_js("(function(){ var s=CPL.W.aquaState(); return !!s && s.drawing >= %d; })()" % (f1 + 3), 6)
        s2 = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}')
        cls = q.J("(document.getElementById('aquaHud')||{}).className||''")
        n3d = q.J("document.querySelectorAll('canvas.v108-aq3d').length")
        chk("GLB 실패 시 2D 캔버스가 그대로 게임을 그림 (drawing 증가 · a3d-on 없음)", inc is True and (s2.get('imgsOk') or 0) >= 10 and 'a3d-on' not in str(cls) and n3d == 0, {'d': s2.get('drawing'), 'imgsOk': s2.get('imgsOk'), 'cls': cls, 'n3d': n3d})
        q.shot('aqua3d-05-fallback-2d.png')
        q.J("try { CPL.W.arcadeQuit(false); CPL.D.app.exitArcade(false); } catch(e){}"); pg2.wait_for_timeout(300)

    section(t_fallback_glb)

    # ------------------------------------------------------------------ 4) 2D 폴백 (WebGL 생성 실패)
    def t_fallback_webgl():
        print('\n== FALLBACK WEBGL ==', flush=True)
        ctx3, pg3 = q.new_page(tag='fbgl')
        q.enter_field(); pg3.wait_for_timeout(300)
        q.J("(function(){ try { window.__OrigWebGLRenderer = THREE.WebGLRenderer; THREE.WebGLRenderer = function(){ throw new Error('no-webgl-test'); }; } catch(e){} })()")
        q.J("try { CPL.D.app.enterArcade('aqua', 1, {}); } catch(e){ window.__gErr=String(e); }")
        q.wait_js("CPL.W.arcade && CPL.W.arcade.active === 'aqua'", 10)
        okw = q.wait_js("(function(){var s=CPL.W.aquaState(); return !!(s && s.aqua3d && s.aqua3d.failed);})()", 25)
        pg3.wait_for_timeout(900)
        s = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}'); a3 = s.get('aqua3d') or {}
        f1 = s.get('drawing') or 0
        inc = q.wait_js("(function(){ var s=CPL.W.aquaState(); return !!s && s.drawing >= %d; })()" % (f1 + 3), 6)
        s2 = q.LD(q.J("JSON.stringify(CPL.W.aquaState())") or '{}')
        cls = q.J("(document.getElementById('aquaHud')||{}).className||''")
        n3d = q.J("document.querySelectorAll('canvas.v108-aq3d').length")
        EXTRA['fbgl'] = {'ok': a3.get('ok'), 'failed': a3.get('failed'), 'reason': a3.get('reason'), 'd': s2.get('drawing'), 'cls': cls, 'n3d': n3d}
        chk("WebGL 생성 실패 → failed(webgl) · 2D 폴백 계속 동작", okw is True and a3.get('ok') is False and a3.get('reason') == 'webgl' and inc is True and 'a3d-on' not in str(cls) and n3d == 0, EXTRA['fbgl'])
        q.shot('aqua3d-06-fallback-nowebgl.png')
        q.J("try { CPL.W.arcadeQuit(false); CPL.D.app.exitArcade(false); } catch(e){}")

    section(t_fallback_webgl)

    print('\n===== SUMMARY =====', flush=True)
    fails = [r for r in results if not r[1]]
    print('TOTAL %d PASS %d FAIL %d' % (len(results), len(results) - len(fails), len(fails)), flush=True)
    for r in fails:
        print('FAIL', r[0], '::', r[2], flush=True)
    print('PAGEERRORS(total)', len(q.errs), [e[:220] for e in q.errs[:8]], flush=True)
    print('CONSOLE_ERRORS(total)', len(q.real_cerrs()), [c[:220] for c in q.real_cerrs()[:8]], flush=True)
    print('HTTP4XX(total)', len(q.http404), q.http404[:8], flush=True)
    print('MAIN_CLEAN', json.dumps(EXTRA.get('main_errs', {}), ensure_ascii=False)[:500], flush=True)
    print('EXTRA', json.dumps(EXTRA, ensure_ascii=False)[:2000], flush=True)
    json.dump({'res': results, 'errs': q.errs, 'cerrs': q.real_cerrs(), 'http404': q.http404, 'extra': EXTRA}, open(TMP + '/test_v108.json', 'w'), ensure_ascii=False)
finally:
    if q:
        q.close()
