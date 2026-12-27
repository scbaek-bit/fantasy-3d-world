#!/usr/bin/env python3
"""dev/pickle-bungeo-tech 전용 자동검사 — 『펫 붕어빵 타이쿤』 기술 항목만 (14게임 전체 재실행 없음).
사이트 배포 파일 아님(tools-fantasy3d/ 자동검사).

usage:
  python3 tools-fantasy3d/test_bungeo_tech.py                # APP 의 js/petland-v96-games-a.js (수정본) 로 검사
  python3 tools-fantasy3d/test_bungeo_tech.py --base <path>   # base(main 606d6fc) games-a 로 잠시 바꿔 비교 실행 후 원복
"""
import os, sys, json, time, shutil, subprocess
os.environ['LD_LIBRARY_PATH'] = '/workspace/.tmpbig/libs/usr/lib/x86_64-linux-gnu' + (':' + os.environ.get('LD_LIBRARY_PATH', '') if os.environ.get('LD_LIBRARY_PATH') else '')
os.environ['PLAYWRIGHT_BROWSERS_PATH'] = '/workspace/.pw-browsers'; os.environ['TMPDIR'] = '/workspace/tmp'
from playwright.sync_api import sync_playwright

APP = "/workspace/projects/fantasy-3d-world"
OUT = APP + "/shots"; PORT = 5873
TMP = "/workspace/tmp/v105"; os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)
TARGET = APP + "/js/petland-v96-games-a.js"
LAUNCH = ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--disable-gpu-watchdog", "--disable-dev-shm-usage"]

BASE_JS = None
for i, a in enumerate(sys.argv[1:]):
    if a == '--base' and i + 2 < len(sys.argv): BASE_JS = sys.argv[i + 2]
    elif a.startswith('--base='): BASE_JS = a.split('=', 1)[1]

INIT = r"""
(function(){
  var P = window.__probe = { images: 0, nanTr: 0, canvasL: 0, winL: {}, bungeoDraws: 0 };
  var _Img = window.Image;
  window.Image = new Proxy(_Img, { construct: function(t, a){ P.images++; return Reflect.construct(t, a); } });
  var _ael = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function(type, fn, opt){
    try { if (this instanceof HTMLCanvasElement) P.canvasL++; if (this === window) P.winL[type] = (P.winL[type] || 0) + 1; } catch(e){}
    return _ael.apply(this, arguments);
  };
  var _tr = CanvasRenderingContext2D.prototype.translate;
  CanvasRenderingContext2D.prototype.translate = function(x, y){ if (!isFinite(x) || !isFinite(y)) P.nanTr++; return _tr.apply(this, arguments); };
  var _cr = CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.clearRect = function(){ try { var c = this.canvas; if (c && c.closest && c.closest('#bungeoHud')) P.bungeoDraws++; } catch(e){} return _cr.apply(this, arguments); };
  var _st = window.setTimeout, _ct = window.clearTimeout;
  P.pt = new Map();
  window.setTimeout = function(fn, ms){ var id; var w = function(){ P.pt.delete(id); if (typeof fn === 'function') return fn.apply(this, arguments); }; id = _st.call(window, w, ms); P.pt.set(id, ms || 0); return id; };
  window.clearTimeout = function(id){ P.pt.delete(id); return _ct.call(window, id); };
  window.__pendT = function(){ return Array.from(P.pt.values()); };
})();
"""

def main():
    backup = None
    if BASE_JS:
        backup = TMP + '/app_games_a_backup_test.js'
        shutil.copy2(TARGET, backup); shutil.copy2(BASE_JS, TARGET)
        print('SWAPPED base games-a: ' + BASE_JS, flush=True)
    proc = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.7)
    errs, cerrs, http4, results = [], [], [], []
    def chk(name, ok, detail=''):
        results.append([name, bool(ok), str(detail)[:500]])
        print(("PASS " if ok else "FAIL ") + name + (" :: " + str(detail)[:300] if detail != '' else ""), flush=True)
    pw = sync_playwright().start(); b = pw.chromium.launch(args=LAUNCH)
    pg = None
    try:
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); pg.add_init_script(INIT)
        pg.on("pageerror", lambda e: (errs.append(str(e)), print("PAGEERR", str(e)[:300], flush=True)))
        pg.on("console", lambda m: (cerrs.append(m.text), print("CERR", m.text[:300], flush=True)) if m.type == "error" else None)
        pg.on("response", lambda r: (http4.append((r.status, r.url)), print("HTTP", r.status, r.url[:160], flush=True)) if r.status >= 400 else None)
        def J(e):
            try: return pg.evaluate(e)
            except Exception as ex: print("EVALERR", str(ex)[:300], flush=True); return None
        def JJ(e):
            try: return json.loads(J("JSON.stringify(" + e + ")") or 'null')
            except Exception as ex: print("JSONERR", str(ex)[:200], flush=True); return None
        def tap(x, y): return J("CPL.D.V96.api.v96Tap(%s, %s)" % (x, y))
        def st(): return JJ("CPL.W.bungeoState()") or {}
        def shot(name):
            for att in range(3):
                try: pg.screenshot(path=OUT + '/' + name, timeout=30000); return True
                except Exception as ex: print("SHOTFAIL", name, str(ex)[:120], flush=True); pg.wait_for_timeout(500)
            return False
        t0 = time.time()
        def mark(x): print('MARK %5.1f %s' % (time.time() - t0, x), flush=True)

        pg.goto("http://127.0.0.1:%d/index.html" % PORT, wait_until="domcontentloaded", timeout=120000)
        pg.wait_for_function("window.FANTASY && window.FANTASY.ready === true", timeout=180000); pg.wait_for_timeout(800)
        J("document.querySelector('#btnStart').click()"); pg.wait_for_timeout(1400)
        J("(function(){var el=document.querySelector('#crNameCheck'); if(el) el.click();})()"); pg.wait_for_timeout(300)
        J("document.querySelector('#crStart').click()"); pg.wait_for_timeout(800)
        J("FANTASY.api.cutsceneSkip && FANTASY.api.cutsceneSkip()"); pg.wait_for_timeout(1500)
        J("FANTASY.api.ftueSkip && FANTASY.api.ftueSkip()"); pg.wait_for_timeout(500)
        mark('field ' + str(J("FANTASY.state().mode")))

        # ---- 0) version / save key 불변
        chk("version 10.8.0 · SAVE_KEY cube-pet-land-v37-save(v37) 유지",
            J("FANTASY.version === '10.8.0' && CPL.D.SAVE_KEY === 'cube-pet-land-v37-save' && CPL.D.SAVE_VERSION === 37 && CPL.D.VERSION === '10.8.0'"),
            J("JSON.stringify([FANTASY.version, CPL.D.SAVE_KEY, CPL.D.SAVE_VERSION])"))
        win_before = JJ("(function(){ return { resize: window.__probe.winL.resize || 0, orientationchange: window.__probe.winL.orientationchange || 0 }; })()")

        # ---- 1) 입장 + 이미지 프리로드
        J("window.__probe.images = 0; window.__probe.canvasL = 0; window.__probe.nanTr = 0;")
        J("FANTASY.api.enterArcade('bungeo', 1, {})"); pg.wait_for_timeout(900)
        win_first = JJ("(function(){ return { resize: window.__probe.winL.resize || 0, orientationchange: window.__probe.winL.orientationchange || 0 }; })()") or {}
        chk("붕어빵 입장(active)", J("CPL.W.arcade.active === 'bungeo' && CPL.W.bungeoState().active === true"), J("CPL.W.bungeoState().active"))
        ia = JJ("""(function(){
          var V = CPL.D.V96; var cust = { ok: 0, total: 0, bad: [] };
          ['a','b','c','d','e','f','g','h','i','j','k','l'].forEach(function(id){ ['wait','happy','angry'].forEach(function(e){ var k = 'v101-bungeo-cust/cust-'+id+'-'+e; cust.total++; if (V.mgReady(k)) cust.ok++; else cust.bad.push(k); }); });
          var core = {}; ['bungeo-mold-cut','bungeo-raw','bungeo-golden','bungeo-burnt','bungeo-bag','bungeo-kettle','bungeo-bean'].forEach(function(k){ var im = V._mgImg[k]; core[k] = !!(im && im.complete && im.naturalWidth > 0); });
          var flips = 0; [0,45,90,135,180].forEach(function(a){ var im = V._mgImg['v112-motion/flip-'+a]; if (im && im.complete && im.naturalWidth > 0) flips++; });
          var dbg = V.bungeoDebug ? V.bungeoDebug.debug() : null;
          var rigOk = dbg ? dbg.rigReady.filter(function(r){ return r.ok; }).length : 0;
          var rigImgOk = dbg ? dbg.rigImgs.filter(function(r){ return r.ok; }).length : 0;
          var urls = performance.getEntriesByType('resource').map(function(r){ return r.name; });
          var badRes = performance.getEntriesByType('resource').filter(function(r){ return /bungeo|artpack\/(rig|griddle|mechanics|extras)/.test(r.name) && r.responseStatus >= 400; }).map(function(r){ return r.name; });
          var stageBg = getComputedStyle(document.querySelector('#bungeoHud .v96-screen')).backgroundImage.indexOf('bungeo-bg') >= 0;
          var deadGold = urls.some(function(u){ return /bungeo-gold\.(png|webp)/.test(u); }) || !!V._mgImg['bungeo-gold'];
          return { cust: cust, core: core, flips: flips, rigOk: rigOk, rigImgOk: rigImgOk, badRes: badRes, stageBg: stageBg, deadGold: deadGold, nImages: window.__probe.images };
        })()""") or {}
        cust = ia.get('cust', {})
        chk("손님 스프라이트 36/36 로드 (a~l × wait/happy/angry)", cust.get('ok') == cust.get('total') == 36, cust.get('bad'))
        chk("핵심 스프라이트 7종 + flip 5종 + 리그 손님 3종 + rig 이미지 7종 로드",
            all((ia.get('core') or {}).values()) and ia.get('flips') == 5 and ia.get('rigOk') == 3 and ia.get('rigImgOk') == 7,
            {'core': ia.get('core'), 'flips': ia.get('flips'), 'rigOk': ia.get('rigOk'), 'rigImgOk': ia.get('rigImgOk')})
        chk("배경은 CSS(bungeo-bg) · HTTP≥400 0 · 그리지 않는 bungeo-gold 요청 없음(dead preload 제거)",
            ia.get('stageBg') is True and len(ia.get('badRes') or []) == 0 and ia.get('deadGold') is False and len(http4) == 0,
            {'stageBg': ia.get('stageBg'), 'badRes': ia.get('badRes'), 'deadGold': ia.get('deadGold'), 'http4': len(http4)})

        # ---- 2) 실제 플레이: 반죽 → 펌프 → 뒤집기 → 황금 꺼내기
        s0 = st(); molds = s0.get('molds', []); centers = s0.get('centers', [])
        mi = next((i for i, m in enumerate(molds) if m.get('center')), 0)
        r = centers[mi]; tempo = s0.get('tempo', 1.42)
        tap(r['x'], r['y']); pg.wait_for_timeout(140)
        s1 = st(); chk("틀 탭 → 반죽 붓기(cooking)", s1['molds'][mi]['st'] == 'cooking', s1['molds'][mi])
        pm = s1.get('pump') or {}; pn0 = s1.get('pumpN', 0); h0 = s1.get('heat', 0)
        tap(pm['x'], pm['y']); pg.wait_for_timeout(140); s2 = st()
        chk("펌프질 탭 → pumpN/화력 상승", s2.get('pumpN', 0) > pn0 and s2.get('heat', 0) >= h0, {'pumpN': [pn0, s2.get('pumpN')], 'heat': [h0, s2.get('heat')]})
        shot('bungeo-tech-01.png')
        flipped = False; tf = time.time()
        while time.time() - tf < 14:
            s = st(); m = s['molds'][mi]
            if m['st'] == 'cooking' and m['t'] >= m['flipAt'] - 0.42 * tempo:
                tap(r['x'], r['y']); pg.wait_for_timeout(70); m = st()['molds'][mi]
                if m['st'] == 'flipped': flipped = True; break
            elif m['st'] in ('flipped', 'burnt', 'empty'): break
            pg.wait_for_timeout(35)
        chk("노란 링 창 탭 → 뒤집기(flipped)", flipped, st()['molds'][mi])
        golden = False
        if flipped:
            tf = time.time()
            while time.time() - tf < 14:
                s = st(); m = s['molds'][mi]
                if m['st'] != 'flipped': break
                p = m['t'] / max(0.01, m['doneAt'])
                if 0.58 <= p < 0.92: tap(r['x'], r['y']); pg.wait_for_timeout(70); break
                pg.wait_for_timeout(30)
            pg.wait_for_timeout(700)
            sp = st(); golden = sp.get('golden', 0) >= 1
            chk("반짝일 때 탭 → 황금 붕어빵(score/combo 증가)", golden and sp.get('score', 0) >= 50, {k: sp.get(k) for k in ('golden', 'burnt', 'score', 'combo')})
        fin = JJ("""(function(){ var s = CPL.W.bungeoState(); var bad = []; (function walk(o, p){ if (o === null) { if (/time|score|heat|speed|patience|tempo|flipAt|doneAt/.test(p)) bad.push(p + '=null'); return; } if (typeof o === 'number') { if (!isFinite(o)) bad.push(p + '=' + o); return; } if (typeof o === 'object') for (var k in o) walk(o[k], p + '.' + k); })(s, 's'); return { bad: bad.slice(0, 8), time: s.time, heat: s.heat }; })()""") or {}
        chk("플레이 상태 유한값(시간·점수·화력 NaN/null 없음)", len(fin.get('bad') or []) == 0, fin)

        # ---- 3) 화난 손님 퇴장 드리프트: NaN 캔버스 변환 0 (base: L.W=undefined → NaN)
        nan_counts = {}
        for kk, nm in ((0, 'slot0'), (1, 'slot1'), (2, 'slot2')):
            J("window.__probe.nanTr = 0"); J("CPL.D.V96.bungeoDebug.setCust(%d, 'angry')" % kk); pg.wait_for_timeout(420)
            nan_counts[nm] = J("window.__probe.nanTr")
        chk("화난 손님 3칸 퇴장 중 NaN translate 0회 (우측 카드 드리프트 클램프 G.W)", all(v == 0 for v in nan_counts.values()), nan_counts)
        pg.wait_for_timeout(600)

        # ---- 4) 느린 프레임 dt 클램프
        sa = st(); ta = sa.get('time', 0)
        J("(function(){ var t = performance.now(); while (performance.now() - t < 900) {} })()"); pg.wait_for_timeout(220)
        sb = st(); tb = sb.get('time', 0); drop = round(ta - tb, 3)
        chk("900ms 블록 후 dt 클램프: 게임 시간 감소 ≤ 0.25s (0.05s/프레임 상한)", 0 <= drop <= 0.25 and sb.get('active') is True, {'ta': ta, 'tb': tb, 'drop': drop})

        # ---- 5) draw 루프 유지 + 종료 정리
        J("window.__probe.bungeoDraws = 0"); pg.wait_for_timeout(800)
        draws_active = J("window.__probe.bungeoDraws")
        chk("플레이 중 붕어빵 캔버스 렌더 루프 1개(800ms 내 draw > 0)", draws_active > 0, draws_active)
        J("FANTASY.api.exitArcade(false)"); pg.wait_for_timeout(500)
        ae = JJ("(function(){ var s = CPL.W.bungeoState(); var rt = CPL.D.V96.rt; return { active: s && s.active, arc: CPL.W.arcade.active, rtActive: rt.active, rtG: !!rt.G, onDown: rt.onDown, pendT: window.__pendT() }; })()") or {}
        chk("종료: 게임/활성·RT 정리 (active=false, arcade.active=null, rt.active/G/onDown null)",
            ae.get('active') is False and ae.get('arc') is None and ae.get('rtActive') is None and ae.get('rtG') is False and ae.get('onDown') is None,
            {k: ae.get(k) for k in ('active', 'arc', 'rtActive', 'rtG', 'onDown')})
        J("window.__probe.bungeoDraws = 0"); pg.wait_for_timeout(700)
        chk("종료 후 붕어빵 draw 0회 (RAF 루프 잔존 없음)", J("window.__probe.bungeoDraws") == 0, J("window.__probe.bungeoDraws"))
        pend_after = J("window.__pendT()")
        chk("종료 0.5초 후 붕어빵 잔여 setTimeout 없음 (앱 공용 50ms·일회성 1600ms 외 없음, 60ms fit 없음)",
            all(t in (50, 1600) for t in pend_after) and len(pend_after) <= 2, pend_after)

        # ---- 6) 재입장 ×3: 리스너/이미지/DOM 증가 0, 60ms fit 타이머 취소
        J("(function(){ var V = CPL.D.V96; if (!V.__fitWrapped) { var of = V.fitCanvas; V.__fitCount = 0; V.fitCanvas = function(){ V.__fitCount++; return of.apply(this, arguments); }; V.__fitWrapped = true; } })()")
        J("FANTASY.api.enterArcade('bungeo', 1, {})"); pg.wait_for_timeout(20); J("FANTASY.api.exitArcade(false)")
        J("CPL.D.V96.__fitCount = 0"); pg.wait_for_timeout(250)
        chk("빠른 입장→종료(20ms): 종료 뒤 지연 fitCanvas(60ms) 호출 0회 (타이머 취소)", J("CPL.D.V96.__fitCount") == 0, J("CPL.D.V96.__fitCount"))
        re = []
        for k in range(3):
            J("FANTASY.api.enterArcade('bungeo', 1, {})"); pg.wait_for_timeout(700)
            s = st(); c0 = (s.get('centers') or [{}])[0]
            tap(c0.get('x', 100), c0.get('y', 200)); pg.wait_for_timeout(150)
            dom = JJ("(function(){ var play = document.getElementById('arcadePlay'); var h = document.getElementById('bungeoHud'); return { huds: document.querySelectorAll('.v96-hud').length, bungeoHuds: document.querySelectorAll('#bungeoHud').length, playChildren: play ? play.children.length : -1, nodes: document.getElementsByTagName('*').length, canvases: document.querySelectorAll('canvas').length, hudCanvases: h ? h.querySelectorAll('canvas').length : -1, fillBtns: h ? h.querySelectorAll('.v96-subhead [data-fill]').length : -1 }; })()") or {}
            win_k = JJ("(function(){ return { resize: window.__probe.winL.resize || 0, orientationchange: window.__probe.winL.orientationchange || 0 }; })()") or {}
            re.append({'k': k, 'active': s.get('active'), 'canvasL': J("window.__probe.canvasL"), 'images': J("window.__probe.images"), 'dom': dom, 'win': win_k})
            if k == 0: shot('bungeo-tech-02-reenter.png')
            J("FANTASY.api.exitArcade(false)"); pg.wait_for_timeout(400)
        ok_re = all(x['active'] is True for x in re) and len(set(x['canvasL'] for x in re)) == 1 and len(set(x['images'] for x in re)) == 1
        dom0 = re[0]['dom']
        ok_dom = all(x['dom'] == dom0 for x in re) and dom0.get('huds') == 1 and dom0.get('bungeoHuds') == 1 and dom0.get('hudCanvases') == 1 and dom0.get('fillBtns') == 3
        chk("재입장 3회: active 유지 · 캔버스 리스너 4 고정 · 신규 Image 0 (재디코드 없음)", ok_re, [(x['k'], x['active'], x['canvasL'], x['images']) for x in re])
        chk("재입장 3회: DOM 고정 (HUD 1개·캔버스 1개·play 자식·전체 노드 수 동일, 맛 버튼 3개)", ok_dom, [dom0, re[1]['dom'], re[2]['dom']])
        chk("resize·orientationchange 리스너: 첫 입장에서 1회씩만 등록 · 재입장 3회 동안 누적 0 (FX 레이어 등 타 모듈 1회성 등록은 제외)",
            win_first.get('resize') == win_before.get('resize', -9) + 1 and win_first.get('orientationchange') == win_before.get('orientationchange', -9) + 1 and all(x['win'] == re[0]['win'] for x in re),
            {'before': win_before, 'after_first_enter': win_first, 'reenter': [x['win'] for x in re]})

        # ---- 7) 회전/리사이즈 시 캔버스 비율 재맞춤
        J("FANTASY.api.enterArcade('bungeo', 1, {})"); pg.wait_for_timeout(700)
        def rects():
            return JJ("(function(){ var cv=document.querySelector('#bungeoHud .v96-cv'); var st=cv.parentElement; var c=cv.getBoundingClientRect(); var s=st.getBoundingClientRect(); return { cw: Math.round(c.width), ch: Math.round(c.height), sw: Math.round(s.width), sh: Math.round(s.height), cvH: cv.style.height }; })()") or {}
        rp = rects()
        pg.set_viewport_size({"width": 844, "height": 390}); pg.wait_for_timeout(700)
        rl = rects()
        ar_p = rp['cw'] / max(1, rp['ch']); ar_l = rl['cw'] / max(1, rl['ch'])
        chk("390×844 회전 → 844×390: 캔버스가 420:560(0.75) 비율·스테이지 안에 재배치",
            abs(ar_p - 0.75) < 0.02 and abs(ar_l - 0.75) < 0.02 and rl['cw'] <= rl['sw'] and rl['ch'] <= rl['sh'] and rl['cvH'] != rp['cvH'],
            {'portrait': rp, 'landscape': rl, 'ar_p': round(ar_p, 3), 'ar_l': round(ar_l, 3)})
        pg.set_viewport_size({"width": 390, "height": 844}); pg.wait_for_timeout(400)
        J("FANTASY.api.exitArcade(false)"); pg.wait_for_timeout(300)

        # ---- 8) 오류 0
        chk("pageerror 0 · console.error 0 · HTTP≥400 0", len(errs) == 0 and len(cerrs) == 0 and len(http4) == 0, {'pageerror': errs[:2], 'cerr': cerrs[:2], 'http': http4[:2]})
    finally:
        try: b.close(); pw.stop()
        except Exception: pass
        try: proc.terminate()
        except Exception: pass
        if backup:
            shutil.copy2(backup, TARGET); print('RESTORED app games-a from backup', flush=True)
    npass = sum(1 for r in results if r[1]); print('SUMMARY %d/%d PASS' % (npass, len(results)), flush=True)
    try: json.dump(results, open(TMP + '/bungeo_tech_results.json', 'w'), ensure_ascii=False)
    except Exception: pass

if __name__ == '__main__':
    main()
