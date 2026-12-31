/* 📦 v153 병렬 3 — KayKit CC0 4팩 테마 카탈로그 로더 (`window.KayKitCatalog`)
   "다 추가해" / "다 활용할 방법도 생각하도" / "로블록스 처럼 나중에는 그런 게임 방식으로 확장할거야 게임속 세상"

   데이터: assets/models/kaykit/catalog.json (schema `kaykit-catalog/1`)
     - 4팩: adventurers(모험가 옷장) · forest(자연 숲) · medieval(중세 마을) · city(현대 시티) — 전부 CC0 1.0
     - 333모델 · 676파일 · 11.02MB (경량 선별 — CREDITS.md·catalog.packs[*].omitted 참고)
   이 모듈은 데이터를 복제하지 않는다 — catalog.json 하나만 읽어 인덱스를 만든다.

   사용법 (브라우저):
     KayKitCatalog.loadCatalog().then(function(){
        return KayKitCatalog.loadTheme('medieval');        // 테마 대표 모델(중세 37종)을 GLTFLoader 캐시로 로드
     }).then(function(res){ res.models.forEach(function(m){ scene.add(m.gltf.scene.clone(true)); }); });
     var e = KayKitCatalog.getModel('forest', 'tree_1_a_color1');   // 조회(동기)
     KayKitCatalog.loadModel(e).then(function(gltf){ ... });       // 같은 모델은 캐시 1회만 요청

   API 요약:
     카탈로그  setCatalog(cat) · getCatalog() · isReady() · loadCatalog(opts?) → Promise<catalog>
     조회      packIds() · themeIds() · getPack(id) · getTheme(id) · resolveTheme(id) (미지 테마 → 기본 테마 폴백)
              getModel(pack, id) / getModel('pack/id') · listModels(pack, filter?) · themeModels(theme) · resolvePath(x)
     로더      loadModel(model|pack, id?) → Promise<gltf> (키 단위 캐시·중복 요청 0)
              loadPack(pack, filter?) → Promise<{pack, models[], failed[]}>
              loadTheme(theme, opts?) → Promise<{theme, requested, fallback, label, emoji, block, models[], failed[]}>
              clearCache() · cacheSize() · stats() · getStats()
*/
(function (root) {
  'use strict';

  var ROOT_DIR = 'assets/models/kaykit/';
  var CATALOG_URL = ROOT_DIR + 'catalog.json';
  var DEFAULT_THEME = 'forest';
  var SCHEMA = 'kaykit-catalog/1';

  var catalog = null;
  var catalogPromise = null;
  var index = { models: Object.create(null), packs: Object.create(null), themes: Object.create(null) };
  var cache = Object.create(null);              /* key → Promise<gltf> */
  var stats = { catalogLoads: 0, requests: 0, loaded: 0, failed: 0, cacheHits: 0, themeLoads: 0 };

  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function copy(o) { var r = {}; for (var k in o) if (own(o, k)) r[k] = o[k]; return r; }

  /* ------------------------------------------------------------------ 카탈로그 */
  function buildIndex(cat) {
    var models = Object.create(null), packs = Object.create(null), themes = Object.create(null);
    for (var pid in cat.packs) {
      if (!own(cat.packs, pid)) continue;
      var pk = cat.packs[pid];
      packs[pid] = pk;
      var list = pk.models || [];
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        var e = copy(m);
        e.pack = pid;
        e.id = String(m.id);
        e.key = pid + '/' + e.id.toLowerCase();
        e.path = ROOT_DIR + m.file;
        models[e.key] = e;
      }
    }
    for (var tid in cat.themes) {
      if (own(cat.themes, tid)) themes[tid] = cat.themes[tid];
    }
    index.models = models; index.packs = packs; index.themes = themes;
  }

  function setCatalog(cat) {
    if (!cat || typeof cat !== 'object' || !cat.packs || typeof cat.packs !== 'object') {
      throw new TypeError('KayKitCatalog: invalid catalog (packs missing)');
    }
    catalog = cat;
    buildIndex(cat);
    return catalog;
  }

  function getCatalog() { return catalog; }
  function isReady() { return !!catalog; }

  function loadCatalog(opts) {
    if (catalog) return Promise.resolve(catalog);
    if (catalogPromise) return catalogPromise;
    var url = (opts && opts.url) || CATALOG_URL;
    var p;
    if (typeof root.fetch === 'function') {
      p = root.fetch(url).then(function (res) {
        if (!res || (res.ok === false)) throw new Error('KayKitCatalog: catalog fetch failed (' + (res && res.status) + ') ' + url);
        return res.json();
      }).then(function (json) {
        stats.catalogLoads++;
        return setCatalog(json);
      });
    } else if (typeof root.XMLHttpRequest === 'function') {
      p = new Promise(function (resolve, reject) {
        try {
          var xhr = new root.XMLHttpRequest();
          xhr.open('GET', url, true);
          xhr.onload = function () {
            if (xhr.status && xhr.status >= 400) { reject(new Error('KayKitCatalog: catalog XHR failed (' + xhr.status + ') ' + url)); return; }
            try { stats.catalogLoads++; resolve(setCatalog(JSON.parse(xhr.responseText))); } catch (e) { reject(e); }
          };
          xhr.onerror = function () { reject(new Error('KayKitCatalog: catalog XHR network error ' + url)); };
          xhr.send();
        } catch (e) { reject(e); }
      });
    } else {
      p = Promise.reject(new Error('KayKitCatalog: no fetch/XHR to load ' + url + ' — call setCatalog() with the parsed JSON'));
    }
    catalogPromise = p;
    /* 실패하면 다음 호출이 다시 시도할 수 있게 약속을 비운다 */
    p.then(null, function () { catalogPromise = null; });
    return p;
  }

  /* ------------------------------------------------------------------ 조회 */
  function packIds() { var a = [], k; for (k in index.packs) a.push(k); return a; }
  function themeIds() { var a = [], k; for (k in index.themes) a.push(k); return a; }
  function getPack(packId) { return (packId != null && own(index.packs, packId)) ? index.packs[packId] : null; }
  function getTheme(themeId) { return (themeId != null && own(index.themes, themeId)) ? index.themes[themeId] : null; }

  /* 미지 테마 → 기본 테마(forest)로 폴백하고 fallback:true 로 알린다 */
  function resolveTheme(themeId) {
    if (!catalog) return null;
    var requested = themeId == null ? null : String(themeId);
    var t = requested != null ? getTheme(requested) : null;
    if (t) return { id: t.id, theme: t, fallback: false, requested: requested };
    var d = getTheme(DEFAULT_THEME);
    if (!d) { var ids = themeIds(); d = ids.length ? getTheme(ids[0]) : null; }
    if (!d) return null;
    return { id: d.id, theme: d, fallback: true, requested: requested };
  }

  function getModel(a, b) {
    if (!catalog) return null;
    if (b !== undefined && b !== null) {
      var k1 = String(a) + '/' + String(b).toLowerCase();
      return own(index.models, k1) ? index.models[k1] : null;
    }
    var key = String(a);
    var slash = key.indexOf('/');
    if (slash >= 0) {
      var k2 = key.slice(0, slash) + '/' + key.slice(slash + 1).toLowerCase();
      return own(index.models, k2) ? index.models[k2] : null;
    }
    var low = key.toLowerCase(), hit = null;
    for (var k in index.models) { if (index.models[k].id.toLowerCase() === low) { hit = index.models[k]; break; } }
    return hit;
  }

  function matchFilter(e, f) {
    if (!f) return true;
    if (f.category && e.category !== f.category) return false;
    if (f.role && e.role !== f.role) return false;
    if (f.format && e.format !== f.format) return false;
    if (f.tag && (e.tags || []).indexOf(f.tag) < 0) return false;
    return true;
  }

  function listModels(packId, filter) {
    var pk = getPack(packId);
    if (!pk) return [];
    var out = [], list = pk.models || [];
    for (var i = 0; i < list.length; i++) {
      var e = index.models[packId + '/' + String(list[i].id).toLowerCase()];
      if (e && matchFilter(e, filter)) out.push(e);
    }
    return out;
  }

  /* 테마 대표(featured) 모델 목록 — 미지 테마면 기본 테마로 폴백 */
  function themeModels(themeId) {
    var r = resolveTheme(themeId);
    if (!r || !r.theme) return [];
    var out = [], ids = r.theme.featured || [];
    for (var i = 0; i < ids.length; i++) {
      var e = getModel(r.theme.pack, ids[i]);
      if (e) out.push(e);
    }
    return out;
  }

  function resolvePath(x) {
    if (!x) return null;
    if (typeof x === 'string') return x.indexOf(ROOT_DIR) === 0 ? x : ROOT_DIR + x;
    if (x.file) return ROOT_DIR + x.file;
    if (x.path) return x.path;
    return null;
  }

  /* ------------------------------------------------------------------ GLTFLoader 캐시 로더 */
  function asEntry(a, b) {
    if (a && typeof a === 'object') {
      if (a.key && own(index.models, a.key)) return index.models[a.key];
      /* v155: 옷장 아이템({slot,id,file,...})처럼 key 없이 id 만 가진 객체도 카탈로그 항목으로 해석 */
      if (a.id != null && catalog) {
        var hit = (a.pack ? getModel(a.pack, a.id) : null) || getModel(a.id);
        if (hit) return hit;
      }
      return a;
    }
    if (b !== undefined && b !== null) return getModel(a, b);
    return getModel(a);
  }

  function loadModel(a, b, opts) {
    var entry = asEntry(a, b);
    if (!entry || !entry.file) {
      return Promise.reject(new Error('KayKitCatalog: unknown model ' + (typeof a === 'object' ? JSON.stringify(a && (a.key || a.id) || null) : a + (b !== undefined && b !== null ? '/' + b : ''))));
    }
    var key = entry.key || ('file:' + entry.file);
    if (cache[key]) { stats.cacheHits++; return cache[key]; }
    var url = ROOT_DIR + entry.file + ((opts && opts.version) ? ('?v=' + opts.version) : '');
    var p = new Promise(function (resolve, reject) {
      try {
        var THREE = root.THREE;
        if (!THREE || typeof THREE.GLTFLoader !== 'function') throw new Error('KayKitCatalog: THREE.GLTFLoader unavailable');
        stats.requests++;
        var loader = new THREE.GLTFLoader();
        loader.load(url, function (gltf) {
          stats.loaded++;
          resolve(gltf);
        }, undefined, function (err) {
          stats.failed++;
          reject((err && err.message) ? err : new Error('KayKitCatalog: load failed ' + url));
        });
      } catch (e) {
        stats.failed++;
        reject(e);
      }
    });
    cache[key] = p;
    /* 실패(동기 throw 포함)하면 이 키만 캐시에서 지운다 — 다음 호출이 다시 시도할 수 있게 */
    p.then(null, function () { if (cache[key] === p) delete cache[key]; });
    return p;
  }

  function loadPack(packId, filter, opts) {
    var list = listModels(packId, filter);
    if (!list.length) return Promise.resolve({ pack: packId, models: [], failed: [] });
    var jobs = list.map(function (e) {
      return loadModel(e, undefined, opts).then(
        function (gltf) { return { entry: e, gltf: gltf }; },
        function (err) { return { entry: e, error: err }; }
      );
    });
    return Promise.all(jobs).then(function (rs) {
      var models = [], failed = [];
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i], e = r.entry;
        if (r.error) { failed.push({ key: e.key, pack: e.pack, id: e.id, file: e.file, error: String((r.error && r.error.message) || r.error) }); continue; }
        models.push({ key: e.key, pack: e.pack, id: e.id, name: e.name, file: e.file, path: e.path, category: e.category, role: e.role, tags: e.tags, size: e.size, gltf: r.gltf });
      }
      return { pack: packId, models: models, failed: failed };
    });
  }

  /* 테마 단위 로드 — 기본은 featured 대표 모델만(경량), opts.all === true 면 그 팩 전체 */
  function loadTheme(themeId, opts) {
    if (!catalog) return Promise.reject(new Error('KayKitCatalog: catalog not loaded — call loadCatalog() or setCatalog() first'));
    var r = resolveTheme(themeId);
    if (!r || !r.theme) return Promise.reject(new Error('KayKitCatalog: no themes in catalog'));
    stats.themeLoads++;
    var pack = r.theme.pack;
    var ids;
    if (opts && opts.all) {
      ids = listModels(pack).map(function (e) { return e.id; });
    } else {
      ids = (r.theme.featured || []).slice();
    }
    var jobs = ids.map(function (id) {
      var e = getModel(pack, id);
      if (!e) return Promise.resolve({ entry: { key: pack + '/' + id, pack: pack, id: id, file: '' }, error: new Error('KayKitCatalog: unknown featured id ' + pack + '/' + id) });
      return loadModel(e, undefined, opts).then(
        function (gltf) { return { entry: e, gltf: gltf }; },
        function (err) { return { entry: e, error: err }; }
      );
    });
    return Promise.all(jobs).then(function (rs) {
      var models = [], failed = [];
      for (var i = 0; i < rs.length; i++) {
        var x = rs[i], e = x.entry;
        if (x.error) { failed.push({ key: e.key, pack: e.pack, id: e.id, file: e.file, error: String((x.error && x.error.message) || x.error) }); continue; }
        models.push({ key: e.key, pack: e.pack, id: e.id, name: e.name, file: e.file, path: e.path, category: e.category, role: e.role, tags: e.tags, size: e.size, gltf: x.gltf });
      }
      return {
        theme: r.id, requested: r.requested, fallback: r.fallback,
        label: r.theme.label, emoji: r.theme.emoji, block: r.theme.block,
        pack: pack, models: models, failed: failed
      };
    });
  }

  function clearCache() {
    var n = 0; for (var k in cache) if (own(cache, k)) n++;
    cache = Object.create(null);
    return n;
  }
  function cacheSize() { var n = 0; for (var k in cache) if (own(cache, k)) n++; return n; }
  function statsCopy() { return copy(stats); }

  var API = {
    ROOT_DIR: ROOT_DIR, CATALOG_URL: CATALOG_URL, DEFAULT_THEME: DEFAULT_THEME, SCHEMA: SCHEMA,
    setCatalog: setCatalog, getCatalog: getCatalog, isReady: isReady, loadCatalog: loadCatalog,
    packIds: packIds, themeIds: themeIds, getPack: getPack, getTheme: getTheme, resolveTheme: resolveTheme,
    getModel: getModel, listModels: listModels, themeModels: themeModels, resolvePath: resolvePath,
    loadModel: loadModel, loadPack: loadPack, loadTheme: loadTheme,
    clearCache: clearCache, cacheSize: cacheSize, stats: statsCopy, getStats: statsCopy
  };

  root.KayKitCatalog = API;
  if (root.CPL && typeof root.CPL === 'object') root.CPL.KayKitCatalog = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
