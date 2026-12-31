/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.6 — ?v=117
   petland-wss-mp.js — 전 기기(PC · 안드로이드 · 아이폰 Safari · 같은 Wi-Fi · 5G/LTE) 8인 실시간 멀티 중계 어댑터
   · 공개 WSS(MQTT 3.1.1 over WebSocket) 브로커로 바로 연결 — NAT/헤어피닝/TURN/호스트 폰 절전 끊김 0
   · 외부 CDN·라이브러리 0 : 브라우저 내장 WebSocket + 자체 MQTT 3.1.1 바이너리 코덱(CONNECT/SUBSCRIBE/PUBLISH/PING/DISCONNECT)
   · 기존 W.multiplayer 객체를 그 자리에서(in-place) 업그레이드 → petland-v105.js 의 _onData/chatBubble 래퍼,
     petland-v106-games.js 의 아쿠아 친구 대전(AQR), petland-v92.js 이름 검사, petland-life.js broadcast 모두 그대로 호환
   · 공용 방 cpl-v1/pub/1 (최대 8명) 자동 입장 → 8명 초과 감지 시 pub/2 · pub/3 … 자동 분산(최대 id 1명만 이동 = 결정적)
   · 수동 방 코드 cpl-v1/room/<code> (방 만들기 · 코드 참가) 유지
   · 상태 10Hz(이동 중) / 1Hz(하트비트) : {t:'s', id, name, cls, lead, x, z, f, wt, dc, ts, mid}
   · 하루 낮/밤(wt=D.game.time · dc=일차) 공유 — 활성 피어 중 가장 낮은 peerId 가 기준(결정적)
   · 채팅 {t:'c', id, name, text} → 기존 chatAdd + v105 3D 머리 위 말풍선 + 미니 피드
   · 12초 무응답 고스트 자동 정리 · 끊기면 즉시 재연결 · visibilitychange/online(아이폰 Safari 탭 복귀) 즉시 복구
   · v112: 원격 아바타·물고기 위치를 속도 보간으로 부드럽게 따라감(대폭 이탈 시만 스냅) · 끊김 재연결 1s→2s→4s→8s→max 10s 지수 백오프 + 배지 '재연결 중…' · 복구 즉시 '공용 N번 · M/8명' 갱신
   · v112: 정지 시 상태 송신 1Hz→0.5Hz(이동 10Hz 유지, 아쿠아 물고기도 정지 시 0.5Hz) · 방 이동(pub/1→aqua/1, aqua/1→aqua/2 등) 시 이전 방 피어 0ms 즉시 정리
   · 브로커 순서(?v=117): Coreflux 443(primary) → Shiftr 443 → EMQX 8084 → HiveMQ 8884 — 전 기기가 같은 1순위 브로커에서 만난다
   · 레인(LANES) 여러 개를 동시에 구독하는 확장도 지원 — 받은 메시지는 mid 로 중복 제거(de-dupe)
   · v129: 절전 복귀 재연결 보강(performance.now 가 잠든 시간을 건너뛰는 기기에서도 Date.now 벽시계로 stale 판정 → 즉시 재연결) ·
           악성 패킷 방어(JSON reviver 로 __proto__/constructor/prototype 키 제거 · 배열/과대 문자열 · 과대 MQTT 패킷·버퍼 상한 ·
           NaN/Infinity/±초과 좌표 클램프 · 미션/클래스 문자열 화이트리스트 · seen 맵 상한)
   · window.CPL_WSS_MP.status() 로 실시간 상태 노출, #mpStatus · #v103PubPill 배지 "광장 N · M/8명" (v148: 라이브 점 + 1줄 정렬)
   ※ index.html 한 줄 추가로 활성화 : <script src="js/petland-wss-mp.js?v=159"></script> (petland-v105.js 뒤)
*/
(function(){
'use strict';
var D = window.CPL; if (!D) return;
var W = D.W, UI = D.UI;
var MP = W && W.multiplayer; if (!MP) return;
if (MP._wssUpgraded) return; MP._wssUpgraded = true;

/* ================================================================ 설정 */
var CFG = {
  PREFIX: 'cpl-v1',
  MAX_ROOM: 8,
  GHOST_MS: 12000,          /* 12초 무응답 → 고스트 정리 */
  STATE_EVERY_MS: 100,      /* 이동 중 10Hz */
  HEARTBEAT_MS: 2000,       /* 정지 중 0.5Hz (v112: 1Hz → 0.5Hz 페이로드 다이어트) */
  TICK_MS: 100,
  /* v112: 원격 위치 보간·텔레포트 방지 */
  SNAP_DIST: 8,             /* 광장 아바타: 현재 보간 위치에서 이 거리(m) 넘게 이탈하면 그때만 스냅 */
  INTERP_RATE: 14,          /* 광장 아바타 위치 추종 계수(1/s) */
  INTERP_LEAD_MS: 250,      /* 마지막 수신 속도로 앞을 내다보는 최대 시간(ms) */
  PEER_MAX_SPEED: 24,       /* 광장 아바타 속도 추정 상한(m/s) — 이상치 차단 */
  AQUA_SNAP_DIST: 900,      /* 아쿠아 물고기(8400×4800): 이 px 넘게 이탈하면 그때만 스냅 */
  AQUA_INTERP_RATE: 16,     /* 아쿠아 물고기 위치 추종 계수(1/s) */
  AQUA_LEAD_MS: 300,        /* 아쿠아 속도 외삽 상한(ms) */
  AQUA_MAX_SPEED: 1200,     /* 아쿠아 물고기 속도 상한(px/s) — 이상치 차단 */
  /* v112: 브로커 끊김 지수 백오프 재연결 — 1s → 2s → 4s → 8s → max 10s */
  RECONNECT_BASE_MS: 1000,
  RECONNECT_MAX_MS: 10000,
  /* v129: 비정상/악성 패킷 상한 */
  MAX_MSG_CHARS: 4096,      /* 수신 JSON 문자열 상한 */
  MAX_PACKET: 32768,        /* MQTT 패킷 본문 상한 */
  MAX_BUF: 262144,          /* 링크 수신 버퍼 상한 */
  COORD_LIMIT: 2000,        /* 광장 좌표 허용 범위(±m) — 초과 시 클램프 */
  AQUA_MAX_X: 20000,        /* 아쿠아 좌표 상한(18000×10000 + 여유) */
  AQUA_MAX_Y: 12000,
  KEEPALIVE_S: 30,          /* MQTT keepalive(초) */
  PING_EVERY_MS: 20000,     /* keepalive ping 주기 */
  DEAD_MS: 55000,           /* 이 시간 동안 아무 패킷도 없으면 죽은 링크로 판정 */
  CONNECT_TIMEOUT_MS: 6000, /* 후보 브로커 1개당 연결 제한(느린 5G 첫 TLS 대비) */
  RTT_EVERY_MS: 4000,       /* 왕복 지연 측정 주기 */
  MAX_PUB: 24,              /* 공용 방 최대 번호 */
  /* v106: 모든 기기(PC·안드로이드·아이폰·와이파이·회사망)가 서로 다른 브로커로 갈라지지 않도록
     443 포트 실검증 브로커 iot.coreflux.cloud 를 1순위로 올리고, 실패 시에만 다음 후보로 내려간다.
     순서: Coreflux 443(primary) → Shiftr 443 → EMQX 8084 → HiveMQ 8884.
     ※ 레인(LANES)은 배열이라 여러 레인을 동시에 구독할 수도 있다(받은 메시지는 mid 로 중복 제거). */
  LANES: [
    { id: 'main', label: 'Coreflux 443 → Shiftr 443 → EMQX 8084 → HiveMQ 8884', list: [
      { url: 'wss://iot.coreflux.cloud:443/mqtt' },
      { url: 'wss://public.cloud.shiftr.io/mqtt', user: 'public', pass: 'public' },
      { url: 'wss://broker.emqx.io:8084/mqtt' },
      { url: 'wss://broker.hivemq.com:8884/mqtt' }
    ]}
  ]
};
/* 테스트/운영 오버라이드 : window.CPL_WSS_MP_CFG = { LANES:[...] } 를 스크립트 앞에 두면 반영 */
try { var OV = window.CPL_WSS_MP_CFG; if (OV && typeof OV === 'object') { Object.keys(OV).forEach(function(k){ CFG[k] = OV[k]; }); } } catch (e) {}

var TE = new TextEncoder(), TD = new TextDecoder();
var TAU = Math.PI * 2;
var nowMs = function(){ return (window.performance && performance.now) ? performance.now() : Date.now(); };
var $ = function(s){ try { return document.querySelector(s); } catch (e) { return null; } };
var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
/* v129: 수신 JSON 안전 파싱 — 프로토타입 오염 키 제거 · 과대 문자열/배열 거부 */
function safeReviver(k, v){ if (k === '__proto__' || k === 'constructor' || k === 'prototype') return undefined; return v; }
function parseMsg(text){
  if (typeof text !== 'string' || !text || text.length > CFG.MAX_MSG_CHARS) return null;
  try { var o = JSON.parse(text, safeReviver); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : null; } catch (e) { return null; }
}
function clamp(v, lo, hi){ return v < lo ? lo : (v > hi ? hi : v); }

/* ================================================================ 0) 내 정체성 · 방 상태 */
var myId = 'p' + Math.random().toString(36).slice(2, 9);
/* v116(감사 3 A4): 피어 id 형식 검증 + null-proto 피어 맵으로 __proto__ 오염 차단 */
var PEER_ID_RE = /^[a-z0-9_-]{1,32}$/i;
function validPeerId(id){ return typeof id === 'string' && PEER_ID_RE.test(id) && id !== '__proto__' && id !== 'prototype' && id !== 'constructor'; }
var seq = 0;
var started = false;
var room = { mode: 'none', idx: 0, code: '' };   /* none | pub | room */
var seenMid = new Map();                          /* 레인 간 중복 메시지 제거 */
var lastX = 0, lastZ = 6, lastF = 0;              /* 마지막으로 알려진 필드 위치(비필드 모드에서도 유지) */
var sentX = NaN, sentZ = NaN, sentF = NaN, sentSig = '';
var lastStateAt = 0, lastSyncAt = 0, lastOverflowAt = 0, lastUiAt = 0, lastRttAt = 0;
var autoTimer = null;
var timeLeader = myId;
var timeSnaps = 0;
var noticeQueue = [];

function myName(){
  try { var n = D.playerName ? D.playerName() : ''; return String(n || '친구').slice(0, 10); } catch (e) { return '친구'; }
}
function cleanName(raw){
  var s = String(raw == null ? '' : raw);
  try { if (D.cleanPlayerName) s = D.cleanPlayerName(s, false); } catch (e) {}
  s = s.replace(/[<>"'`\\\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10);
  return s || '친구';
}
function dayOf(g){
  try {
    if (g && g.daily && typeof g.daily.day === 'number') return g.daily.day | 0;
    if (g && typeof g.dayCount === 'number') return g.dayCount | 0;
  } catch (e) {}
  return 1;
}
function currentTopic(){
  if (room.mode === 'pub') return CFG.PREFIX + '/pub/' + room.idx;
  if (room.mode === 'room') return CFG.PREFIX + '/room/' + room.code;
  return null;
}

/* ================================================================ 1) MQTT 3.1.1 over WebSocket — 미니 바이너리 코덱 */
function merge(a, b){
  if (!a || !a.length) return b;
  if (!b || !b.length) return a;
  var o = new Uint8Array(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o;
}
function encVar(n){ var o = []; do { var d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; }
function encStr(s){ var b = TE.encode(String(s)); return merge(new Uint8Array([(b.length >> 8) & 255, b.length & 255]), b); }
function pkt(first, parts){
  var len = 0, i; for (i = 0; i < parts.length; i++) len += parts[i].length;
  var rl = encVar(len); var o = new Uint8Array(1 + rl.length + len); o[0] = first;
  var off = 1; for (i = 0; i < rl.length; i++) o[off++] = rl[i];
  for (i = 0; i < parts.length; i++) { o.set(parts[i], off); off += parts[i].length; }
  return o;
}
function buildConnect(clientId, broker, keepalive){
  var flags = 0x02; /* clean session */
  var parts = [encStr('MQTT'), new Uint8Array([4, 0, (keepalive >> 8) & 255, keepalive & 255]), encStr(clientId)];
  if (broker && broker.user) { flags |= 0x80; parts.push(encStr(broker.user)); }
  if (broker && broker.pass) { flags |= 0x40; parts.push(encStr(broker.pass)); }
  parts[1][1] = flags;
  return pkt(0x10, parts);
}

function Link(broker, clientId, laneId){
  this.broker = broker; this.clientId = clientId; this.laneId = laneId;
  this.ws = null; this.ready = false; this.buf = new Uint8Array(0); this.pid = 1;
  this.subs = Object.create(null); this.onMsg = null; this.onDown = null; this.onUp = null;
  this.t0 = 0; this.connMs = 0; this.lastRx = 0; this.lastRxWall = 0; this.rtt = null; this.rxCount = 0;
  this.closedByUs = false; this.pingTimer = null; this.rxBytes = 0; this.txCount = 0;
  this.lastErr = '';
}
Link.prototype._send = function(bytes){
  if (!this.ws || this.ws.readyState !== 1) return false;
  try { this.ws.send(bytes); this.txCount++; return true; } catch (e) { return false; }
};
Link.prototype.connect = function(timeoutMs){
  var self = this;
  return new Promise(function(resolve, reject){
    var settled = false;
    var to = setTimeout(function(){ if (settled) return; settled = true; self.lastErr = 'timeout'; self._kill(); reject(new Error('timeout')); }, timeoutMs || CFG.CONNECT_TIMEOUT_MS);
    function ok(){ if (settled) return; settled = true; clearTimeout(to); resolve(); }
    function bad(err){ if (settled) return; settled = true; clearTimeout(to); self.lastErr = String((err && err.message) || err || 'error').slice(0, 48); self._kill(); reject(err instanceof Error ? err : new Error('connect')); }
    self._fail = bad;
    try {
      if (!window.WebSocket) return bad(new Error('no-websocket'));
      var ws = new WebSocket(self.broker.url, 'mqtt');
      self.ws = ws; self.t0 = nowMs(); self.closedByUs = false;
      try { ws.binaryType = 'arraybuffer'; } catch (e) {}
      ws.onopen = function(){
        if (self.ws !== ws) return;
        self._send(buildConnect(self.clientId, self.broker, CFG.KEEPALIVE_S));
      };
      ws.onmessage = function(ev){ if (self.ws !== ws) return; try { self._feed(ev.data); } catch (e) { self.lastErr = 'feed:' + String(e).slice(0, 40); } };
      ws.onerror = function(){ if (self.ws !== ws) return; self.lastErr = self.lastErr || 'ws-error'; if (!self.ready) bad(new Error('ws-error')); else self._down('ws-error'); };
      ws.onclose = function(ev){ if (self.ws !== ws) return; if (!self.ready) bad(new Error('ws-close' + (ev && ev.code ? ':' + ev.code : ''))); else self._down('ws-close'); };
      self._ok = ok;
    } catch (e) { bad(e); }
  });
};
Link.prototype._kill = function(){
  this.ready = false;
  if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
  var ws = this.ws; this.ws = null;
  if (ws) { try { ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null; } catch (e) {} try { ws.close(); } catch (e) {} }
};
Link.prototype._down = function(why){
  if (this.closedByUs) return;
  this._kill();
  try { if (this.onDown) this.onDown(why || 'down'); } catch (e) {}
};
Link.prototype.close = function(){
  this.closedByUs = true;
  try { if (this.ready) this._send(new Uint8Array([0xE0, 0x00])); } catch (e) {}
  this._kill();
};
Link.prototype._startPing = function(){
  var self = this;
  if (this.pingTimer) clearInterval(this.pingTimer);
  this.pingTimer = setInterval(function(){
    if (!self.ready || !self.ws) return;
    self.pingSentAt = nowMs();
    self._send(new Uint8Array([0xC0, 0x00]));
  }, CFG.PING_EVERY_MS);
};
Link.prototype.pingNow = function(){ if (this.ready) { this.pingSentAt = nowMs(); this._send(new Uint8Array([0xC0, 0x00])); } };
Link.prototype._feed = function(data){
  var chunk;
  if (data instanceof ArrayBuffer) chunk = new Uint8Array(data);
  else if (data && data.buffer instanceof ArrayBuffer) chunk = new Uint8Array(data.buffer, data.byteOffset || 0, data.byteLength || data.length);
  else if (typeof data === 'string') chunk = TE.encode(data);
  else return;
  this.buf = merge(this.buf, chunk);
  if (this.buf.length > CFG.MAX_BUF) { this.buf = new Uint8Array(0); return; } /* v129: 비정상 대용량 스트림 폐기 */
  while (this.buf.length >= 2) {
    var first = this.buf[0], type = first >> 4;
    var mult = 1, len = 0, i = 1, okLen = false;
    while (i < this.buf.length && i <= 5) {
      var b = this.buf[i++]; len += (b & 127) * mult; mult *= 128;
      if ((b & 128) === 0) { okLen = true; break; }
    }
    if (!okLen) { if (i > 5) { this.buf = new Uint8Array(0); } return; }
    if (len > CFG.MAX_PACKET) { this.buf = new Uint8Array(0); return; } /* v129: 과대 선언 길이 패킷 폐기 */
    var total = i + len;
    if (this.buf.length < total) return;
    var body = this.buf.slice(i, total);
    this.buf = this.buf.slice(total);
    this._dispatch(type, first, body);
  }
};
Link.prototype._dispatch = function(type, first, body){
  var now = nowMs();
  if (type === 2) { /* CONNACK */
    var rc = body.length > 1 ? body[1] : 1;
    if (rc === 0) {
      this.ready = true; this.lastRx = now; this.lastRxWall = Date.now(); this.connMs = Math.round(now - this.t0);
      for (var t in this.subs) this._sendSub(t);
      this._startPing();
      try { if (this._ok) this._ok(); } catch (e) {}
    } else {
      this.lastErr = 'connack-' + rc;
      try { if (this._fail) this._fail(new Error('connack-' + rc)); } catch (e) {}
    }
    return;
  }
  if (type === 3) { /* PUBLISH */
    this.lastRx = now; this.lastRxWall = Date.now(); this.rxCount++; this.rxBytes += body.length;
    if (body.length < 2) return;
    var qos = (first >> 1) & 3;
    var tlen = (body[0] << 8) | body[1];
    if (body.length < 2 + tlen) return; /* v129: 잘린 PUBLISH 무시 */
    var topic = TD.decode(body.subarray(2, 2 + tlen));
    var off = 2 + tlen;
    if (qos > 0) { if (body.length < off + 2) return; var pid = (body[off] << 8) | body[off + 1]; off += 2; if (qos === 1) this._send(new Uint8Array([0x40, 0x02, (pid >> 8) & 255, pid & 255])); }
    var payload = TD.decode(body.subarray(off));
    if (payload.length > CFG.MAX_MSG_CHARS) return; /* v129: 과대 문자열 무시 */
    try { if (this.onMsg) this.onMsg(topic, payload); } catch (e) {}
    return;
  }
  if (type === 13) { /* PINGRESP */
    this.lastRx = now; this.lastRxWall = Date.now();
    if (this.pingSentAt) { this.rtt = Math.max(0, Math.round(now - this.pingSentAt)); this.pingSentAt = 0; }
    return;
  }
  /* SUBACK(9)·UNSUBACK(11)·PUBACK(4) 등은 조용히 무시 */
};
Link.prototype.subscribe = function(topic){
  if (!topic) return; this.subs[topic] = 1;
  if (this.ready) this._sendSub(topic);
};
Link.prototype._sendSub = function(topic){
  var pid = this.pid = (this.pid % 60000) + 1;
  this._send(pkt(0x82, [new Uint8Array([(pid >> 8) & 255, pid & 255]), encStr(topic), new Uint8Array([0])]));
};
Link.prototype.unsubscribe = function(topic){
  if (!topic) return; delete this.subs[topic];
  if (!this.ready) return;
  var pid = this.pid = (this.pid % 60000) + 1;
  this._send(pkt(0xA2, [new Uint8Array([(pid >> 8) & 255, pid & 255]), encStr(topic)]));
};
Link.prototype.publish = function(topic, text){
  if (!this.ready) return false;
  return this._send(pkt(0x30, [encStr(topic), TE.encode(String(text))]));
};

/* ================================================================ 2) 레인(브로커 묶음) 관리 — 장애 시 자동 후보 전환·재연결 */
var lanes = [];
function initLanes(){
  if (lanes.length) return;
  cfglanes(CFG.LANES);
}
function cfglanes(defs){
  (defs || []).forEach(function(def){
    lanes.push({ id: def.id, def: def, label: def.label || def.id, link: null, state: 'idle', url: null, fails: 0, retryT: null, retryAt: 0, retryInMs: 0, rtt: null, msgs: 0, reconnects: 0, everUp: false, lastErr: '', gen: 0, lastUpAt: 0, goodIdx: -1 });
  });
}
function laneClientId(lane){ return ('cpl' + myId + '-' + lane.id).slice(0, 23); }
function backoffDelay(fails){
  var n = Math.max(0, (fails | 0) - 1);
  return Math.min(CFG.RECONNECT_MAX_MS, Math.round(CFG.RECONNECT_BASE_MS * Math.pow(2, Math.min(n, 10))));
}

function laneConnect(lane, immediate){
  if (MP.available === false) { lane.state = 'idle'; return; } /* v116(감사 3 A4-3): WebSocket 미지원이면 영구 재시도 루프 차단 */
  if (lane.state === 'connecting' || lane.state === 'online') return;
  if (lane.retryT) { clearTimeout(lane.retryT); lane.retryT = null; }
  if (immediate) lane.fails = 0;
  var g = ++lane.gen;
  lane.state = 'connecting'; lane.lastErr = ''; lane.retryAt = 0; lane.retryInMs = 0;
  var order = (lane.def.list || []).slice().map(function(c, i){ return { c: c, i: i }; });
  if (lane.goodIdx > 0 && order[lane.goodIdx]) { var gg = order.splice(lane.goodIdx, 1)[0]; order.unshift(gg); } /* 지난번 성공한 후보를 먼저 */
  var k = 0;
  refreshUI();
  (function next(){
    if (lane.gen !== g) return;
    if (k >= order.length) {
      lane.state = 'waiting'; lane.fails++;
      var delay = backoffDelay(lane.fails);          /* v112: 1s → 2s → 4s → 8s → max 10s */
      lane.retryInMs = delay; lane.retryAt = nowMs() + delay;
      lane.retryT = setTimeout(function(){ lane.retryT = null; lane.retryAt = 0; laneConnect(lane); }, delay);
      refreshUI();
      return;
    }
    var it = order[k++];
    var cand = it.c;
    var link = new Link(cand, laneClientId(lane), lane.id);
    link.onMsg = function(topic, text){ onInbound(lane, topic, text); };
    link.onDown = function(why){ onLaneDown(lane, link, why); };
    link.onUp = function(){};
    var t0 = nowMs();
    link.connect(CFG.CONNECT_TIMEOUT_MS).then(function(){
      if (lane.gen !== g) { try { link.close(); } catch (e) {} return; }
      lane.link = link; lane.url = cand.url; lane.goodIdx = it.i; lane.state = 'online'; lane.fails = 0; lane.lastErr = ''; lane.retryAt = 0; lane.retryInMs = 0;
      lane.rtt = link.connMs; lane.lastUpAt = nowMs();
      if (lane.everUp) lane.reconnects++; lane.everUp = true;
      var topic = currentTopic();
      if (topic) link.subscribe(topic);
      if (AQUA.on && AQUA.topic) link.subscribe(AQUA.topic);      /* v107: 아쿠아 전용 방 */
      if (SCORE.topic) link.subscribe(SCORE.topic);               /* v107: 오락실 점수 피드 */
      link.pingNow();
      onLaneUp(lane, link, Math.round(nowMs() - t0));
    }).catch(function(err){
      lane.lastErr = link.lastErr || String((err && err.message) || err || 'error').slice(0, 40);
      try { link.close(); } catch (e) {}
      if (lane.gen === g) next();
    });
  })();
}
function onLaneUp(lane, link, ms){
  if (room.mode !== 'none') {
    try { _pub({ t: 'hi', id: myId, name: myName(), ts: Date.now() }, lane.id); } catch (e) {}
    try { publishState(true); } catch (e) {}
    try { _pub({ t: 'p', id: myId, a: Date.now() }, lane.id); } catch (e) {}
  }
  /* v107: 다시 연결되면 아쿠아 방·점수 피드에도 즉시 hello */
  if (AQUA.on && AQUA.topic) {
    try { _pubTopic(AQUA.topic, { t: 'ah', id: myId, name: myName(), ts: Date.now() }); } catch (e) {}
    try { aquaPublish(); } catch (e) {}
  }
  if (SCORE.topic) { try { scorePublish(SCORE.myScore, SCORE.myBest, true); } catch (e) {} }
  refreshUI();
}
function onLaneDown(lane, link, why){
  if (lane.link !== link) return;
  lane.link = null;
  if (lane.state === 'online') { lane.state = 'waiting'; lane.fails = 1; }
  if (lane.gen > 0) lane.gen++;   /* 진행 중 connect 무효화 */
  if (lane.retryT) clearTimeout(lane.retryT);
  /* v112: 끊김 재시도도 1s → 2s → 4s → 8s → max 10s 지수 백오프 */
  var delay = backoffDelay(lane.fails || 1);
  lane.retryInMs = delay; lane.retryAt = nowMs() + delay;
  lane.retryT = setTimeout(function(){ lane.retryT = null; lane.retryAt = 0; laneConnect(lane); }, delay);
  refreshUI();                    /* 끊긴 즉시 배지 '재연결 중…' (복구 시 onLaneUp → refreshUI 로 원복) */
}
function lanesOnline(){ var n = 0; for (var i = 0; i < lanes.length; i++) if (lanes[i].state === 'online') n++; return n; }
function pingLanes(force){
  var now = nowMs();
  for (var i = 0; i < lanes.length; i++) {
    var l = lanes[i];
    if (l.state === 'online' && l.link) {
      if (l.link.ready) {
        /* v116(감사 3 A3): tick 에서 매 틱 불러도 실제 ping/에코 발행은 RTT_EVERY_MS 주기로 스로틀(트래픽 폭주 방지).
           죽은 링크 판정은 매 호출마다 즉시 수행한다. */
        if (force || !l.lastPingAt || now - l.lastPingAt >= CFG.RTT_EVERY_MS) { l.lastPingAt = now; l.link.pingNow(); _pub({ t: 'p', id: myId, a: Date.now() }, l.id); }
      }
      else if (now - (l.link.lastRx || 0) > CFG.DEAD_MS || (Date.now() - (l.link.lastRxWall || 0) > CFG.DEAD_MS)) { try { l.link._down('stale'); } catch (e) {} }
    }
  }
}

/* ================================================================ 3) 피어(다른 모험가) 관리 */
function uniqueDisp(p){
  try {
    var others = [myName()];
    for (var k in MP.peers) { var q = MP.peers[k]; if (q && q !== p) others.push(q.disp || q.name); }
    if (D.ensureUniqueName) return D.ensureUniqueName(p.name, others);
  } catch (e) {}
  return p.name;
}
function makeConn(id){
  return {
    peer: id, open: true,
    send: function(obj){ try { if (obj && typeof obj === 'object') { var o = {}; for (var k in obj) o[k] = obj[k]; if (!o.id) o.id = myId; if (!o.name) o.name = myName(); _pub(o); } } catch (e) {} },
    close: function(){}
  };
}
function syncConns(){
  var ids = Object.keys(MP.peers), arr = [];
  for (var i = 0; i < ids.length; i++) { var p = MP.peers[ids[i]]; if (!p) continue; if (!p._conn) p._conn = makeConn(ids[i]); arr.push(p._conn); }
  MP.conns = arr;
}
function ensurePeer(id, name){
  if (!validPeerId(id)) return null; /* v116(감사 3 A4): 잘못된 id 는 피어 생성 자체를 거부 */
  var p = MP.peers[id];
  if (p) {
    if (name) { var nm = cleanName(name); if (nm !== p.name) { p.name = nm; p.disp = uniqueDisp(p); } }
    return p;
  }
  p = MP.peers[id] = {
    id: id, name: cleanName(name), disp: '', cls: 'knight', lead: 'dog',
    x: undefined, z: undefined, tx: null, tz: null, vx: 0, vz: 0, vAt: 0, stepAt: 0, snaps: 0,
    f: 0, wt: undefined, wtAt: 0, dc: undefined,
    last: nowMs(), joinedAt: nowMs(), model: null, _conn: null, via: {}
  };
  p.disp = uniqueDisp(p);
  p._conn = makeConn(id);
  syncConns();
  return p;
}
function removePeer(id){
  var p = MP.peers[id]; if (!p) return;
  if (p.model) { try { if (W.field && W.field.scene) W.field.scene.remove(p.model.group); } catch (e) {} p.model = null; }
  delete MP.peers[id];
  syncConns();
}
function clearPeers(){
  for (var id in MP.peers) { try { removePeer(id); } catch (e) {} }
  MP.peers = Object.create(null); MP.conns = [];
}
function pruneGhosts(now){
  var removed = 0;
  for (var id in MP.peers) {
    var p = MP.peers[id]; if (!p) continue;
    if (now - (p.last || 0) > CFG.GHOST_MS) { removePeer(id); removed++; }
  }
  if (removed) refreshUI();
}
function activeIds(now){
  var out = [];
  for (var id in MP.peers) { var p = MP.peers[id]; if (p && now - (p.last || 0) <= CFG.GHOST_MS) out.push(id); }
  return out;
}
function updatePeerFromState(id, d){
  var isNew = !MP.peers[id];
  var p = ensurePeer(id, d.name); if (!p) return;
  if (typeof d.name === 'string' && d.name) { var nm = cleanName(d.name); if (nm !== p.name) { p.name = nm; p.disp = uniqueDisp(p); } }
  if (typeof d.cls === 'string' && /^[a-z0-9_-]{1,20}$/i.test(d.cls)) p.cls = d.cls;
  if (typeof d.lead === 'string' && /^[a-z0-9_-]{1,20}$/i.test(d.lead)) p.lead = d.lead;
  var now = nowMs();
  if (typeof d.x === 'number' && isFinite(d.x) && typeof d.z === 'number' && isFinite(d.z)) {
    /* v112: 위치는 목표(p.tx/p.tz)로만 저장하고, 실제 표시 위치(p.x/p.z)는 MP.update 가 속도 보간으로 따라간다 */
    var nx = Math.round(clamp(d.x, -CFG.COORD_LIMIT, CFG.COORD_LIMIT) * 100) / 100, nz = Math.round(clamp(d.z, -CFG.COORD_LIMIT, CFG.COORD_LIMIT) * 100) / 100;
    if (p.tx == null) {                       /* 첫 샘플: 바로 그 자리에 세운다 */
      p.x = p.tx = nx; p.z = p.tz = nz; p.vx = 0; p.vz = 0; p.vAt = now; p.stepAt = now;
    } else {
      var jump = Math.sqrt((nx - p.x) * (nx - p.x) + (nz - p.z) * (nz - p.z));
      if (jump > CFG.SNAP_DIST) {             /* 대폭 이탈(리스폰·순간이동·긴 단절)만 즉시 스냅 */
        p.x = p.tx = nx; p.z = p.tz = nz; p.vx = 0; p.vz = 0; p.snaps = (p.snaps || 0) + 1;
      } else {
        var gap = now - (p.vAt || now);
        if (gap > 8) {                        /* 수신 간격으로 속도 추정(이상치 상한) */
          var ivx = (nx - p.tx) * 1000 / gap, ivz = (nz - p.tz) * 1000 / gap;
          var sp = Math.sqrt(ivx * ivx + ivz * ivz);
          if (sp > CFG.PEER_MAX_SPEED && sp > 0) { var kk = CFG.PEER_MAX_SPEED / sp; ivx *= kk; ivz *= kk; }
          p.vx = (p.vx || 0) + (ivx - (p.vx || 0)) * 0.55;
          p.vz = (p.vz || 0) + (ivz - (p.vz || 0)) * 0.55;
        }
        p.tx = nx; p.tz = nz;
      }
      p.vAt = now;
    }
  } else {
    if (typeof d.x === 'number' && isFinite(d.x)) { p.x = Math.round(clamp(d.x, -CFG.COORD_LIMIT, CFG.COORD_LIMIT) * 100) / 100; p.tx = p.x; }
    if (typeof d.z === 'number' && isFinite(d.z)) { p.z = Math.round(clamp(d.z, -CFG.COORD_LIMIT, CFG.COORD_LIMIT) * 100) / 100; p.tz = p.z; }
  }
  if (typeof d.f === 'number' && isFinite(d.f)) p.f = clamp(d.f, -100000, 100000);
  if (typeof d.wt === 'number' && isFinite(d.wt)) { p.wt = clamp(d.wt, 0, 1); p.wtAt = now; }
  if (typeof d.dc === 'number' && isFinite(d.dc)) p.dc = clamp(Math.floor(d.dc), 1, 100000);
  p.last = now;
  if (isNew) { notice(p.disp + '님이 공용 방에 들어왔어요!'); refreshUI(); }
}
function stepPeer(p, dt, now){
  if (!p || p.tx == null || p.x == null) return;
  var age = Math.max(0, (now - (p.vAt || now)) / 1000);
  var lead = Math.min(age, CFG.INTERP_LEAD_MS / 1000);
  var gx = p.tx + (p.vx || 0) * lead, gz = p.tz + (p.vz || 0) * lead;
  var dx = gx - p.x, dz = gz - p.z;
  var dist = Math.sqrt(dx * dx + dz * dz);
  if (dist > CFG.SNAP_DIST) {                 /* 목표가 현재 위치에서 너무 멀면 그때만 스냅 */
    p.x = gx; p.z = gz; p.snaps = (p.snaps || 0) + 1;
  } else {
    var k = 1 - Math.exp(-CFG.INTERP_RATE * dt);
    p.x += dx * k; p.z += dz * k;
    if (dist < 0.01) { p.x = gx; p.z = gz; }
    if (age > 0.35) {                         /* 수신이 끊기면 속도 외삽을 서서히 감속 */
      var dk = Math.exp(-8 * dt); p.vx = (p.vx || 0) * dk; p.vz = (p.vz || 0) * dk;
    }
  }
  p.stepAt = now;
}

/* ================================================================ 4) 송신 : 상태·채팅·이모트·기타 */
function _pub(obj, laneIdOnly){
  var topic = currentTopic(); if (!topic) return false;
  if (!obj.mid) obj.mid = myId + '-' + (++seq);
  var text;
  try { text = JSON.stringify(obj); } catch (e) { return false; }
  var ok = false;
  for (var i = 0; i < lanes.length; i++) {
    var l = lanes[i]; if (laneIdOnly && l.id !== laneIdOnly) continue;
    if (l.state === 'online' && l.link) { try { if (l.link.publish(topic, text)) ok = true; } catch (e) {} }
  }
  return ok;
}
function _pubTo(topic, obj){
  if (!topic) return false;
  if (!obj.mid) obj.mid = myId + '-' + (++seq);
  var text; try { text = JSON.stringify(obj); } catch (e) { return false; }
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i]; if (l.state === 'online' && l.link) { try { l.link.publish(topic, text); } catch (e) {} } }
  return true;
}
function publishState(force){
  var topic = currentTopic(); if (!topic) return false;
  var now = nowMs();
  var g = D.game || {};
  var ax = lastX, az = lastZ, af = lastF, inField = false;
  try { if (D.app && D.app.mode === 'field' && W.field && W.field.player) { var pl = W.field.player; ax = +pl.x || 0; az = +pl.z || 0; af = +pl.facing || 0; inField = true; } } catch (e) {}
  if (inField) { lastX = ax; lastZ = az; lastF = af; }
  var wt = (typeof g.time === 'number') ? g.time : 0.3;
  var dc = dayOf(g);
  var nm = myName();
  var cls = (g.hero && g.hero.cls) || 'knight';
  var lead = 'dog'; try { var ld = D.leader && D.leader(); if (ld && ld.key) lead = ld.key; } catch (e) {}
  var sig = nm + '|' + cls + '|' + lead + '|' + dc;
  var moved = Math.abs(ax - sentX) > 0.04 || Math.abs(az - sentZ) > 0.04 || Math.abs(af - sentF) > 0.04;
  var sigCh = sig !== sentSig;
  var heartDue = now - lastStateAt >= CFG.HEARTBEAT_MS;
  if (!force && !inField && !sigCh && !heartDue) return false;
  if (!force && inField && !moved && !sigCh && !heartDue) return false;
  if (!force && inField && now - lastStateAt < CFG.STATE_EVERY_MS) return false;
  sentX = ax; sentZ = az; sentF = af; sentSig = sig; lastStateAt = now;
  if (typeof g.dayCount !== 'number') { try { g.dayCount = dc; } catch (e) {} }
  return _pub({ t: 's', id: myId, name: nm, cls: cls, lead: lead, x: Math.round(ax * 100) / 100, z: Math.round(az * 100) / 100, f: Math.round(af * 100) / 100, wt: Math.round(wt * 10000) / 10000, dc: dc, ts: Date.now() });
}

/* ================================================================ 5) 수신 — 레인 중복 제거 후 라우팅 */
function onInbound(lane, topic, text){
  /* v107: 아쿠아 전용 방(cpl-v1/aqua/N) · 오락실 점수 피드(cpl-v1/score/<game>) — 광장 로비와 완전히 분리된 토픽 */
  if (topic !== currentTopic()) {
    if (AQUA.on && AQUA.topic && topic === AQUA.topic) { onAquaInbound(lane, text); return; }
    if (typeof topic === 'string' && topic.indexOf(CFG.PREFIX + '/score/') === 0) { onScoreInbound(lane, topic, text); return; }
    return;
  }
  lane.msgs++; lane.link && (lane.link.lastRx = nowMs());
  var d = parseMsg(text); if (!d) return;
  var t = d.t;
  if (t === 'p') { /* 왕복 지연 측정 에코(내가 보낸 것) */
    if (d.id === myId && typeof d.a === 'number' && isFinite(d.a)) {
      var r = Math.max(0, Date.now() - d.a);
      lane.rtt = r; if (lane.link) lane.link.rtt = r;
    }
    return;
  }
  var id = String(d.id == null ? '' : d.id);
  if (!validPeerId(id) || id === myId) return; /* v116(감사 3 A4): id 형식 검증(/^[a-z0-9_-]{1,32}$/i) */
  var midRaw = d.mid;
  var mid = (typeof midRaw === 'string' && midRaw.length > 0 && midRaw.length <= 80)
    ? midRaw
    : (String(t).slice(0, 8) + ':' + id + ':' + (typeof d.ts === 'number' && isFinite(d.ts) ? d.ts : ''));
  if (seenMid.has(mid)) return;
  seenMid.set(mid, Date.now());
  if (seenMid.size > 4000) { var n = 0; for (var k of seenMid.keys()) { seenMid.delete(k); if (++n > 2000) break; } }

  if (t === 's') { updatePeerFromState(id, d); return; }
  if (t === 'c') {
    var pc = ensurePeer(id, d.name); if (!pc) return; pc.last = nowMs();
    var txt = typeof d.text === 'string' ? d.text.slice(0, 120) : '';
    if (!txt) return;
    try { if (typeof MP._onData === 'function') MP._onData(id, { t: 'c', id: id, name: pc.name, text: txt }); } catch (e) {}
    return;
  }
  if (t === 'e') {
    var pe = ensurePeer(id, d.name); if (!pe) return; pe.last = nowMs();
    try { if (typeof MP._onData === 'function') MP._onData(id, { t: 'e', id: id, kind: String(d.kind || '').slice(0, 24) }); } catch (e) {}
    return;
  }
  if (t === 'aq') {
    var pa = ensurePeer(id, d.name); if (!pa) return; pa.last = nowMs();
    try { if (typeof MP._onData === 'function') MP._onData(id, d); } catch (e) {}
    return;
  }
  if (t === 'hi') {
    var isNew = !MP.peers[id];
    var ph = ensurePeer(id, d.name); if (!ph) return; ph.last = nowMs();
    if (isNew) { notice(ph.disp + '님이 공용 방에 들어왔어요!'); refreshUI(); }
    publishState(true); /* 새 친구에게 내 위치 즉시 */
    return;
  }
  if (t === 'bye') { removePeer(id); refreshUI(); return; }
  if (t === 'pubq' || t === 'puba' || t === 'full') return; /* 옛 PeerJS 신호는 무시 */
  /* 그 밖의 커스텀 메시지(예: 생활 {t:'list'})는 기존 체인으로 넘긴다 */
  try { if (typeof MP._onData === 'function') MP._onData(id, d); } catch (e) {}
}

/* ================================================================ 6) 방 입장/이동/분산 */
function notice(text){
  try { var V = D.V105; if (V && V.chatFeed) { V.chatFeed('알림', text, false); return; } } catch (e) {}
  try { if (UI.toast) UI.toast(text, 'good'); } catch (e) {}
}
function clearAutoTimer(){ if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; } }

function setRoom(next){
  if (AQUA.on) { try { aquaLeave(); } catch (e) {} }   /* v112: pub ↔ aqua 방 전환 시 이전 방 피어 0ms 즉시 정리 */
  var old = currentTopic();
  var nextMode = next.mode, nextIdx = next.idx || 0, nextCode = next.code || '';
  room.mode = nextMode; room.idx = nextIdx; room.code = nextCode;
  var t = currentTopic();
  if (old && old !== t) { try { _pubTo(old, { t: 'bye', id: myId, name: myName(), ts: Date.now() }); } catch (e) {} }
  for (var i = 0; i < lanes.length; i++) {
    var l = lanes[i], lk = l.link;
    if (lk && lk.ready) { if (old && old !== t) lk.unsubscribe(old); if (t && t !== old) lk.subscribe(t); }
  }
  clearPeers();
  seenMid.clear();
  MP.code = room.mode === 'pub' ? ('PUB' + room.idx) : (room.mode === 'room' ? room.code : null);
  MP.status = room.mode === 'none' ? 'solo' : 'joined';
  MP.hosting = false;
  MP.err = null;
  if (MP.auto) { MP.auto.busy = false; if (room.mode === 'pub') MP.auto.idx = room.idx; MP.auto.errType = ''; }
  sentX = NaN; sentZ = NaN; sentF = NaN; sentSig = ''; lastStateAt = 0; lastOverflowAt = 0;
  timeLeader = myId;
  if (t) {
    try { _pub({ t: 'hi', id: myId, name: myName(), ts: Date.now() }); } catch (e) {}
    try { publishState(true); } catch (e) {}
    try { for (var j = 0; j < lanes.length; j++) { var L = lanes[j]; if (L.state === 'online' && L.link) _pub({ t: 'p', id: myId, a: Date.now() }, L.id); } } catch (e) {}
  }
  refreshUI();
}
function joinPub(idx){
  idx = Math.max(1, Math.min(CFG.MAX_PUB, idx | 0 || 1));
  var changed = room.mode !== 'pub' || room.idx !== idx;
  setRoom({ mode: 'pub', idx: idx });
  if (changed) notice('공용 ' + idx + '번 방에 자동 입장했어요! (최대 ' + CFG.MAX_ROOM + '명)');
  return { ok: true, room: idx };
}
function checkOverflow(now){
  if (room.mode !== 'pub') return;
  var ids = activeIds(now);
  if (ids.length < CFG.MAX_ROOM) return;          /* 다른 모험가가 8명 이상 = 정원 8명 초과 */
  ids.push(myId); ids.sort();
  if (ids[ids.length - 1] !== myId) return;        /* 결정적 분산: 9명 중 가장 큰 peerId 1명만 다음 방으로 */
  if (room.idx >= CFG.MAX_PUB) return;
  joinPub(room.idx + 1);  /* joinPub 알림이 '공용 N번 방에 자동 입장했어요!' 로 한 번만 표시된다 */
}

/* ================================================================ 7) 하루 낮/밤(wt) · 일차(dc) 동기화 — 가장 낮은 peerId 가 기준 */
function pickLeader(now){
  /* 활성 피어 중 wt(하루 시각)를 가진 가장 낮은 peerId — 결정적 기준(나 포함). wt 없는 피어는 기준에서 제외 */
  var min = myId;
  for (var id in MP.peers) { var p = MP.peers[id]; if (!p) continue; if (now - (p.last || 0) > CFG.GHOST_MS) continue; if (typeof p.wt !== 'number') continue; if (id < min) min = id; }
  return min;
}
function syncTime(now){
  var g = D.game; if (!g) return;
  var leader = pickLeader(now); timeLeader = leader;
  if (leader === myId) { try { if (typeof g.dayCount !== 'number') g.dayCount = dayOf(g); } catch (e) {} return; }
  var p = MP.peers[leader]; if (!p || typeof p.wt !== 'number') return;
  var target = ((p.wt + ((now - (p.wtAt || now)) / 1000) / 720) % 1 + 1) % 1;
  if (typeof g.time === 'number') {
    var d = target - g.time; if (d > 0.5) d -= 1; if (d < -0.5) d += 1;
    if (Math.abs(d) > 0.04) { g.time = target; timeSnaps++; }
    else if (Math.abs(d) > 0.0003) g.time = (((g.time + d * 0.3) % 1) + 1) % 1;
  }
  if (typeof p.dc === 'number') {
    try { if (g.daily && g.daily.day !== p.dc) g.daily.day = p.dc; g.dayCount = dayOf(g); } catch (e) {}
  }
}

/* ================================================================ 8) 메인 틱(100ms) · 프레임 보간(MP.update) */
function tick(){
  var now = nowMs();
  if (!started) return;
  /* v116(감사 3 A3): iOS bfcache 복귀 후 레인이 살아 있는지 매 틱 점검(누락 ping·죽은 링크 정리) */
  try { pingLanes(); } catch (e) {}
  try { tickChannels(now); } catch (e) {}   /* v107: 아쿠아 방·점수 피드 (광장 로비와 독립) */
  pruneGhosts(now);
  if (room.mode === 'none') { if (now - lastUiAt > 900) { lastUiAt = now; refreshUI(); } return; }
  publishState(false);
  if (now - lastSyncAt >= 150) { lastSyncAt = now; syncTime(now); }
  if (now - lastOverflowAt >= 1000) { lastOverflowAt = now; try { checkOverflow(now); } catch (e) {} }
  if (now - lastRttAt >= CFG.RTT_EVERY_MS) {
    lastRttAt = now;
    for (var i = 0; i < lanes.length; i++) { var l = lanes[i]; if (l.state === 'online' && l.link && l.link.ready) _pub({ t: 'p', id: myId, a: Date.now() }, l.id); }
  }
  if (now - lastUiAt >= 450) { lastUiAt = now; refreshUI(); }
}
function modelCleanupGuard(){
  /* 필드 씬이 다시 만들어졌을 때 사라진 모델 참조 정리 */
  try { if (W.field && W.field.scene) { for (var id in MP.peers) { var p = MP.peers[id]; if (p && p.model && p.model.group && !p.model.group.parent) p.model = null; } } } catch (e) {}
}
MP.update = function(dt){
  if (!MP.conns || !MP.conns.length) return;
  dt = (dt > 0 && dt < 0.2) ? dt : 0.016;
  var inField = false; try { inField = !!(D.app && D.app.mode === 'field' && W.field); } catch (e) {}
  var now = nowMs();
  modelCleanupGuard();
  for (var id in MP.peers) {
    var p = MP.peers[id]; if (!p) continue;
    stepPeer(p, dt, now);                    /* v112: 원격 아바타 속도 보간(순간이동 대신 부드럽게) */
    if (!p.model && inField && W.makeClassHero) {
      try {
        p.model = W.makeClassHero(p.cls || 'knight', {});
        if (p.model && p.model.group && W.field.scene) { W.field.scene.add(p.model.group); if (p.x != null && p.z != null) p.model.group.position.set(p.x, 0, p.z); }
      } catch (e) { p.model = null; }
    }
    if (p.model && p.model.group && p.x != null && p.z != null) {
      var grp = p.model.group;
      /* v112: 원격이 대폭 이탈(스냅)한 경우 씬 모델도 그 자리로 바로 — 일반 이동만 부드럽게 추종 */
      if (Math.abs(p.x - grp.position.x) > CFG.SNAP_DIST || Math.abs(p.z - grp.position.z) > CFG.SNAP_DIST) {
        grp.position.x = p.x; grp.position.z = p.z;
      } else {
        grp.position.x += (p.x - grp.position.x) * Math.min(1, dt * 16);
        grp.position.z += (p.z - grp.position.z) * Math.min(1, dt * 16);
      }
      grp.position.y = 0;
      var d = (p.f || 0) - grp.rotation.y; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
      grp.rotation.y += d * Math.min(1, dt * 10);
      try { if (p.model.play) p.model.play('Running_A', 1); if (p.model.update) p.model.update(dt); } catch (e) {}
    }
  }
};

/* ================================================================ 9) 배지 · UI 갱신 */
var pillEl = null;
function ensurePill(){
  if (pillEl && pillEl.isConnected) return pillEl;
  var el = document.getElementById('v103PubPill');
  if (!el) {
    /* v103PubPill 이 마크업에 없으면 직접 만든다 — 좌상단 zone 칩 줄을 밀어내지 않도록 tl-col 의 자체 한 줄로 */
    var col = $('#hudTL .v9-tl-col') || $('#hudTL');
    if (!col) return null;
    el = document.createElement('span');
    el.id = 'v103PubPill'; el.className = 'v9-zone glass v103-pub-pill';
    el.setAttribute('role', 'status');
    el.style.cssText = 'font-family:Jua,"여기어때 잘난체",sans-serif;align-self:flex-start;line-height:1.15;white-space:nowrap;display:none;cursor:pointer;';
    el.addEventListener('click', function(){ try { if (UI.arcade && UI.arcade.openMP) UI.arcade.openMP(); } catch (e) {} });
    var row = col.querySelector('.v9-chiprow');
    if (row && row.parentNode === col) col.insertBefore(el, row.nextSibling); else col.appendChild(el);
  }
  pillEl = el; return el;
}
var _subtitleFixed = false;
function refreshUI(){
  try {
    var now = nowMs();
    var ids = activeIds(now);
    var inRoom = room.mode !== 'none';
    var total = inRoom ? (ids.length + 1) : 0;
    var online = lanesOnline();
    var offline = inRoom && started && online === 0;
    var txt;
    /* v112: 브로커가 끊긴 동안 배지를 '재연결 중…'으로 명확히 — 복구되면 onLaneUp → refreshUI 로 즉시 '광장 N · M/8명' 원복 */
    /* v118(#59170): 펼침 카드 1행(코인·간식과 같은 행)에 말줄임 없이 들어가는 짧은 표기 */
    /* v148(#65750): '공용 1번 · 2/8' → 누구나 바로 읽히게 '광장 1 · 2/8명' (초록 라이브 점 + 좌우 1줄 수평 중앙 정렬) */
    if (offline) txt = room.mode === 'pub' ? ('광장 ' + room.idx + ' · 재연결…') : ('방 ' + room.code + ' · 재연결…');
    else if (room.mode === 'pub') txt = '광장 ' + room.idx + ' · ' + total + '/' + CFG.MAX_ROOM + '명';
    else if (room.mode === 'room') txt = '방 ' + room.code + ' · ' + total + '/' + CFG.MAX_ROOM + '명';
    else if (online === 0 && started) txt = '재연결 중… — 혼자 가능';
    else txt = '혼자 플레이 중';

    var st = $('#mpStatus');
    if (st && st.textContent !== txt) st.textContent = txt;
    var rc = $('#mpRoomCode'); if (rc) { var rct = (inRoom && MP.code) ? MP.code : '—'; if (rc.textContent !== rct) rc.textContent = rct; }
    var cnt = $('#mpPeerCount'); if (cnt) { var ct = total + ' / ' + CFG.MAX_ROOM; if (cnt.textContent !== ct) cnt.textContent = ct; }

    var pill = ensurePill();
    if (pill) {
      if (inRoom) {
        if (pill.textContent !== txt) pill.textContent = txt;
        var pl = txt + ' 접속 중 · 누르면 멀티 메뉴';
        if (pill.getAttribute('aria-label') !== pl) { pill.setAttribute('aria-label', pl); pill.title = '같은 광장에 접속 중인 모험가 (최대 ' + CFG.MAX_ROOM + '명) — 누르면 멀티 메뉴'; }
        if (pill.style.display === 'none') pill.style.display = '';
      } else if (pill.style.display !== 'none') { pill.style.display = 'none'; }
    }
    if (!_subtitleFixed) {
      var sub = $('#mpModal .sheet-title span'); if (sub) { sub.textContent = 'WSS 실시간 중계 · 최대 ' + CFG.MAX_ROOM + '명'; _subtitleFixed = true; }
      var tip = $('#mpModal .mp-tip'); if (tip) tip.textContent = 'WSS(443/8084) 중계라 같은 Wi-Fi·5G·아이폰에서도 바로 연결돼요! 공용 방은 자동 입장되고, 방 코드로 친구끼리 따로 모일 수도 있어요.';
    }
    var hd = document.getElementById('mpModal');
    if (hd && hd.classList.contains('open')) { /* modal 열릴 때만 추가 비용 없음 */ }
  } catch (e) {}
}

/* ================================================================ 10) 공개 API — 기존 W.multiplayer 메서드를 그 자리에서 교체 */
MP.MAX = CFG.MAX_ROOM;
MP.auto = MP.auto || { on: false, idx: 1, busy: false, timer: null, gen: 0, errType: '' };
MP.init = function(){ MP.available = !!(window.WebSocket && TE); return MP.available; };
MP._autoClear = function(){ clearAutoTimer(); if (MP.auto && MP.auto.timer) { try { clearTimeout(MP.auto.timer); } catch (e) {} MP.auto.timer = null; } };
MP._autoRetry = function(delay, idx){
  if (MP.available === false) return; /* v116(감사 3 A4-3): 미지원 환경에서는 자동 재시도 예약 안 함 */
  if (!MP.auto || !MP.auto.on || MP._autoHold) return;
  MP._autoClear();
  var g = MP.auto.gen;
  autoTimer = setTimeout(function(){ autoTimer = null; if (MP.auto && MP.auto.on && !MP._autoHold && g === MP.auto.gen) joinPub(idx == null ? 1 : idx); }, Math.max(60, delay || 600));
};
MP._autoReset = function(){ /* WSS 어댑터에서는 PeerJS 정리 불필요 */ };
MP._autoOnConnClose = function(){};
MP._autoProbe = function(idx){ joinPub(idx == null ? 1 : idx); };
MP._autoHost = function(idx){ joinPub(idx == null ? 1 : idx); };
MP.autoStart = function(){
  MP.init();
  if (!MP.available) { MP.status = 'unavailable'; MP.err = 'WebSocket 미지원 브라우저'; refreshUI(); return; }
  MP.auto.on = true; MP._autoHold = false;
  ensureStarted();
  if (room.mode === 'none') joinPub(MP.auto.idx || 1);
};
MP.autoStop = function(){
  if (MP.auto) { MP.auto.on = false; MP.auto.gen++; MP.auto.busy = false; }
  MP._autoClear();
  if (AQUA.on) { try { aquaLeave(); } catch (e) {} }   /* v112: 방 전환 시 아쿠아 피어 0ms 정리 */
  if (room.mode !== 'none') setRoom({ mode: 'none' });
  refreshUI();
};
MP.host = function(){
  MP.init();
  if (!MP.available) { MP.status = 'unavailable'; MP.err = 'WebSocket 미지원 브라우저'; refreshUI(); return { ok: false, reason: 'unavailable' }; }
  MP._autoHold = true; if (MP.auto) { MP.auto.gen++; MP.auto.busy = false; } MP._autoClear();
  ensureStarted();
  var code = MP._mkCode();
  setRoom({ mode: 'room', code: code });
  MP.hosting = true; refreshUI();
  notice(code + ' 방을 열었어요! (최대 ' + CFG.MAX_ROOM + '명)');
  return { ok: true, code: code };
};
MP.join = function(code){
  code = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,6}$/.test(code)) return { ok: false, reason: 'code' };
  MP.init();
  if (!MP.available) { MP.status = 'unavailable'; refreshUI(); return { ok: false, reason: 'unavailable' }; }
  MP._autoHold = true; if (MP.auto) { MP.auto.gen++; MP.auto.busy = false; } MP._autoClear();
  ensureStarted();
  setRoom({ mode: 'room', code: code });
  notice(code + ' 방에 입장했어요!');
  return { ok: true, code: code };
};
MP.reset = function(){
  MP._autoClear();
  if (AQUA.on) { try { aquaLeave(); } catch (e) {} }   /* v112: 광장 solo 상태여도 아쿠아 방에 있으면 피어 0ms 정리 */
  if (room.mode !== 'none') setRoom({ mode: 'none' });
  MP.code = null; MP.status = 'solo'; MP.hosting = false; MP.err = null;
  refreshUI();
};
MP.send = function(text){
  text = String(text == null ? '' : text).trim().slice(0, 120); if (!text) return false;
  return _pub({ t: 'c', id: myId, name: myName(), text: text });
};
MP.emote = function(kind){
  kind = String(kind || '').slice(0, 24);
  _pub({ t: 'e', id: myId, name: myName(), kind: kind });
  try { if (D.app && D.app.mode === 'field' && W.field && UI.emoteAt) { var p = W.field.player; UI.emoteAt(kind, p.x, 2.0, p.z, W.field.cam, 1.5); } } catch (e) {}
  return true;
};
MP.remoteEmote = function(id, kind){
  var p = MP.peers[id]; if (!p) return;
  try { if (UI.emoteAt && W.field) UI.emoteAt(kind, p.x, 2.0, p.z, W.field.cam, 1.5); } catch (e) {}
};
MP.broadcast = function(obj){
  if (!obj || typeof obj !== 'object') return false;
  var o = {}; for (var k in obj) o[k] = obj[k];
  if (o.id == null) o.id = myId; if (o.name == null) o.name = myName();
  return _pub(o);
};
MP._sendTo = function(conn, data){
  if (!data || typeof data !== 'object') return;
  try { if (conn && typeof conn.send === 'function') { conn.send(data); return; } } catch (e) {}
  MP.broadcast(data);
};
MP._attach = function(){ /* WSS 어댑터: 실제 PeerJS 연결 객체 없음 */ };

/* ================================================================ 11) 시작 · 절전/복귀 · 페이지 숨김 대응 */
function wake(reason){
  if (!started) return;
  var now = nowMs();
  var wall = Date.now();
  for (var i = 0; i < lanes.length; i++) {
    var l = lanes[i];
    if (l.state === 'online' && l.link) {
      /* v129: performance.now 가 기기 절전 시간을 건너뛰는 환경도 벽시계(lastRxWall)로 stale 판정 */
      if (!l.link.ready || now - (l.link.lastRx || 0) > CFG.DEAD_MS || wall - (l.link.lastRxWall || 0) > CFG.DEAD_MS) {
        try { l.link._down('wake-stale'); } catch (e) {}
        if (l.state === 'waiting' || l.state === 'idle') laneConnect(l, true);   /* v112: 탭 복귀·온라인 복구는 백오프 기다리지 않고 즉시 */
      }
      else { l.link.pingNow(); if (room.mode !== 'none') _pub({ t: 'p', id: myId, a: Date.now() }, l.id); }
    } else if (l.state === 'waiting' || l.state === 'idle') {
      laneConnect(l, true);
    }
  }
  if (room.mode !== 'none') { try { publishState(true); } catch (e) {} }
  refreshUI();
}
function ensureStarted(){
  initLanes();
  if (started) return;
  started = true;
  try { MP.available = !!(window.WebSocket && TE); } catch (e) {}
  setInterval(tick, CFG.TICK_MS);
  try {
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) wake('visible'); });
    window.addEventListener('pageshow', function(){ wake('pageshow'); });
    window.addEventListener('focus', function(){ if (!document.hidden) wake('focus'); });
    window.addEventListener('online', function(){ wake('online'); });
    window.addEventListener('offline', function(){ refreshUI(); });
    window.addEventListener('pagehide', function(){
      try { if (room.mode !== 'none') _pub({ t: 'bye', id: myId, name: myName(), ts: Date.now() }); } catch (e) {}
      for (var i = 0; i < lanes.length; i++) {
        try { if (lanes[i].retryT) { clearTimeout(lanes[i].retryT); lanes[i].retryT = null; } } catch (e) {}
        var oldLk = lanes[i].link;
        /* v116(감사 3 A3): bfcache 복귀(pageshow) 후 'online 인데 link 는 닫힘' 영구 먹통 방지 — 상태 초기화 */
        lanes[i].link = null; lanes[i].state = 'idle'; lanes[i].gen++;
        try { if (oldLk) oldLk.close(); } catch (e) {}
      }
    });
  } catch (e) {}
  for (var i = 0; i < lanes.length; i++) laneConnect(lanes[i], true);
}
function forceReconnect(lane){
  var old = lane.link; lane.link = null; lane.gen++;
  if (lane.retryT) { clearTimeout(lane.retryT); lane.retryT = null; }
  lane.state = 'idle'; lane.fails = 0; lane.retryAt = 0; lane.retryInMs = 0;
  if (old) { try { old.close(); } catch (e) {} }
  laneConnect(lane, true);
}

/* ================================================================ 12) 업그레이드 직전 잔재(옛 PeerJS 자동 공용방) 정리 */
(function cleanupLegacy(){
  try { if (MP.auto && MP.auto.timer) { clearTimeout(MP.auto.timer); MP.auto.timer = null; } } catch (e) {}
  try { if (MP.auto) { MP.auto.gen = (MP.auto.gen || 0) + 1; MP.auto.busy = false; } } catch (e) {}
  try { if (MP.peer && MP.peer.destroy) MP.peer.destroy(); } catch (e) {}
  try { (MP.conns || []).forEach(function(c){ try { if (c && c.close) c.close(); } catch (e) {} }); } catch (e) {}
  MP.peer = null; MP.conns = []; MP.peers = Object.create(null);
  try { if (MP._ice) { /* v105 TURN 래퍼는 그대로 둠(참조만 남음) */ } } catch (e) {}
})();

/* ================================================================ 12-b) v107: 전용 채널 — ① 3D 아쿠아 8인 방(cpl-v1/aqua/N) ② 오락실 점수 피드(cpl-v1/score/<game>) */
var AQUA_MAX = 8;                       /* 한 방 최대 8명 — 9명째부터 aqua/2 · aqua/3 … 자동 생성 */
var AQUA = { on: false, idx: 1, topic: null, peers: Object.create(null), seen: new Map(), profile: null, onEaten: null, onMoved: null, lastSendAt: 0, lastSig: '', lastOverflowAt: 0 };
var SCORE = { game: null, topic: null, peers: Object.create(null), seen: new Map(), lastSentAt: 0, myScore: 0, myBest: 0, events: [], seq: 0 };

function _pubTopic(topic, obj){
  if (!topic) return false;
  if (!obj.mid) obj.mid = myId + '-c' + (++seq);
  var text; try { text = JSON.stringify(obj); } catch (e) { return false; }
  var ok = false;
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i]; if (l.state === 'online' && l.link) { try { if (l.link.publish(topic, text)) ok = true; } catch (e) {} } }
  return ok;
}

/* ---- 아쿠아 전용 방 ---- */
function aquaTopicOf(idx){ return CFG.PREFIX + '/aqua/' + idx; }
function aquaPublish(extra){
  if (!AQUA.on || !AQUA.topic) return false;
  var p = null; try { p = AQUA.profile ? AQUA.profile() : null; } catch (e) {}
  if (!p) return false;
  var obj = { t: 'a', id: myId, name: p.name || myName(), lv: p.lv | 0, sz: Math.round((+p.sz || 26) * 10) / 10, cm: (p.cm | 0) || 0, art: String(p.art || 'clown').slice(0, 24), x: Math.round(+p.x || 0), y: Math.round(+p.y || 0), vx: Math.round(+p.vx || 0), vy: Math.round(+p.vy || 0), dead: p.dead ? 1 : 0, ts: Date.now() };
  if (extra) for (var k in extra) obj[k] = extra[k];
  AQUA.lastSig = aquaSig(obj);       /* v112: 정지(위치·속도·dead 불변) 시 0.5Hz 판정용 서명 */
  AQUA.lastSendAt = nowMs();
  return _pubTopic(AQUA.topic, obj);
}
function aquaSig(o){ return (o.x | 0) + '|' + (o.y | 0) + '|' + (o.vx | 0) + '|' + (o.vy | 0) + '|' + (o.dead ? 1 : 0); }
function aquaProfileSig(p){ return Math.round(+p.x || 0) + '|' + Math.round(+p.y || 0) + '|' + Math.round(+p.vx || 0) + '|' + Math.round(+p.vy || 0) + '|' + (p.dead ? 1 : 0); }
function aquaJoin(idx){
  idx = Math.max(1, Math.min(CFG.MAX_PUB, (idx | 0) || 1));
  if (room.mode !== 'none') { try { setRoom({ mode: 'none' }); } catch (e) {} }   /* v112: 광장 방(pub/1 등) 피어 0ms 즉시 정리 */
  var old = AQUA.on ? AQUA.topic : null;
  var next = aquaTopicOf(idx);
  if (old && old !== next) { try { _pubTopic(old, { t: 'abye', id: myId, name: myName(), ts: Date.now() }); } catch (e) {} }
  AQUA.peers = Object.create(null); AQUA.seen.clear();            /* 이전 방 피어 잔상 0ms 제거 */
  AQUA.idx = idx; AQUA.topic = next; AQUA.on = true; AQUA.lastSendAt = 0; AQUA.lastSig = ''; AQUA.lastOverflowAt = nowMs();
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i], lk = l.link; if (lk && lk.ready) { if (old && old !== next) lk.unsubscribe(old); lk.subscribe(next); } }
  _pubTopic(next, { t: 'ah', id: myId, name: myName(), ts: Date.now() });
  aquaPublish();
  return { ok: true, idx: idx, topic: next };
}
function aquaLeave(){
  if (!AQUA.on) return false;
  try { _pubTopic(AQUA.topic, { t: 'abye', id: myId, name: myName(), ts: Date.now() }); } catch (e) {}
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i], lk = l.link; if (lk && lk.ready && AQUA.topic) { try { lk.unsubscribe(AQUA.topic); } catch (e) {} } }
  AQUA.on = false; AQUA.peers = Object.create(null); AQUA.seen.clear(); AQUA.profile = null; AQUA.topic = null; AQUA.lastSig = ''; AQUA.lastSendAt = 0;
  return true;
}
function aquaList(){
  var now = nowMs(), out = [];
  for (var id in AQUA.peers) {
    var p = AQUA.peers[id]; if (!p) continue;
    if (now - (p.last || 0) > CFG.GHOST_MS) continue;
    aquaStepPeer(p, now);        /* v112: list() 가 프레임마다 불릴 때 표시 좌표를 속도 보간으로 전진 */
    out.push(p);
  }
  return out;
}
function aquaStepPeer(p, now){
  if (!p || !p._init || p.tx == null) return;
  var dt = (now - (p.stepAt || now)) / 1000;
  if (dt <= 0) { p.stepAt = now; return; }
  if (dt > 0.25) dt = 0.25;
  p.stepAt = now;
  var age = Math.max(0, (now - (p.vAt || now)) / 1000);
  var lead = Math.min(age, CFG.AQUA_LEAD_MS / 1000);
  var gx = p.tx + (p.vx || 0) * lead, gy = p.ty + (p.vy || 0) * lead;
  var dx = gx - p.x, dy = gy - p.y;
  var dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > CFG.AQUA_SNAP_DIST) {          /* 대폭 이탈(리스폰·순간이동·긴 단절)만 스냅 */
    p.x = gx; p.y = gy; p.snaps = (p.snaps || 0) + 1;
  } else {
    var k = 1 - Math.exp(-CFG.AQUA_INTERP_RATE * dt);
    p.x += dx * k; p.y += dy * k;
    if (dist < 0.05) { p.x = gx; p.y = gy; }
    if (age > 0.35) {                       /* 수신이 끊기면 속도 외삽을 서서히 감속 */
      var dk = Math.exp(-8 * dt); p.vx = (p.vx || 0) * dk; p.vy = (p.vy || 0) * dk;
    }
  }
}
function aquaPrune(now){ for (var id in AQUA.peers) { var p = AQUA.peers[id]; if (p && now - (p.last || 0) > CFG.GHOST_MS) delete AQUA.peers[id]; } }
function aquaOverflow(now){
  if (!AQUA.on || AQUA.idx >= CFG.MAX_PUB) return;
  var ids = aquaList().map(function(p){ return p.id; });
  if (ids.length < AQUA_MAX) return;               /* 다른 사람이 8명 이상 = 나 포함 9명 → 정원 초과 */
  ids.push(myId); ids.sort();
  if (ids[ids.length - 1] !== myId) return;          /* 결정적 이동: 9명 중 가장 큰 peerId 1명만 다음 방으로 */
  var next = AQUA.idx + 1; aquaJoin(next);
  try { if (AQUA.onMoved) AQUA.onMoved(next); } catch (e) {}
}
function aquaSendEat(targetId, name, cm){
  if (!AQUA.on || !AQUA.topic || !targetId) return false;
  var ok = _pubTopic(AQUA.topic, { t: 'aet', id: myId, name: myName(), target: String(targetId), cm: cm | 0, ts: Date.now() });
  var p = AQUA.peers[targetId]; if (p) p.dead = 1;  /* 내 화면에서 즉시 사라짐 — 상대가 살아 있으면 다음 상태로 복귀 */
  return ok;
}
function onAquaInbound(lane, text){
  if (lane) lane.msgs = (lane.msgs || 0) + 1;
  var d = parseMsg(text); if (!d) return;
  var t = d.t; if (t !== 'a' && t !== 'ah' && t !== 'abye' && t !== 'aet') return;
  var id = String(d.id == null ? '' : d.id);
  if (!validPeerId(id) || id === myId) return; /* v116(감사 3 A4): 아쿠아 피어 id 형식 검증 */
  var midRaw = d.mid;
  var mid = (typeof midRaw === 'string' && midRaw.length > 0 && midRaw.length <= 80)
    ? midRaw
    : (String(t).slice(0, 8) + ':' + id + ':' + (typeof d.ts === 'number' && isFinite(d.ts) ? d.ts : ''));
  if (AQUA.seen.has(mid)) return;
  AQUA.seen.set(mid, Date.now());
  if (AQUA.seen.size > 2000) { var n = 0; for (var k of AQUA.seen.keys()) { AQUA.seen.delete(k); if (++n > 1000) break; } }
  var now = nowMs();
  if (t === 'abye') { delete AQUA.peers[id]; return; }
  if (t === 'aet') {
    if (String(d.target || '') === myId) { try { if (AQUA.onEaten) AQUA.onEaten(id, cleanName(d.name), d.cm | 0, d); } catch (e) {} }
    return;
  }
  var p = AQUA.peers[id];
  if (!p) p = AQUA.peers[id] = { id: id, name: cleanName(d.name), lv: 1, sz: 26, cm: 0, art: 'clown', x: 0, y: 0, tx: null, ty: null, vx: 0, vy: 0, dead: 0, last: now, born: now, vAt: now, stepAt: now, _init: false, snaps: 0 };
  if (typeof d.name === 'string' && d.name) p.name = cleanName(d.name);
  if (typeof d.lv === 'number' && isFinite(d.lv)) p.lv = Math.max(1, Math.min(30, d.lv | 0));
  if (typeof d.sz === 'number' && isFinite(d.sz)) p.sz = Math.round(Math.max(8, Math.min(900, d.sz)) * 10) / 10;
  if (typeof d.cm === 'number' && isFinite(d.cm)) p.cm = Math.max(0, d.cm | 0);
  if (typeof d.art === 'string' && d.art) p.art = d.art.replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'clown';
  /* v112: 물고기 좌표도 목표(p.tx/p.ty)로만 저장, 표시 좌표(p.x/p.y)는 aquaList() 가 부드럽게 보간 */
  var rvx = (typeof d.vx === 'number' && isFinite(d.vx)) ? Math.max(-CFG.AQUA_MAX_SPEED, Math.min(CFG.AQUA_MAX_SPEED, d.vx)) : null;
  var rvy = (typeof d.vy === 'number' && isFinite(d.vy)) ? Math.max(-CFG.AQUA_MAX_SPEED, Math.min(CFG.AQUA_MAX_SPEED, d.vy)) : null;
  if (typeof d.x === 'number' && isFinite(d.x) && typeof d.y === 'number' && isFinite(d.y)) {
    var nx = Math.round(clamp(d.x, -CFG.AQUA_MAX_X, CFG.AQUA_MAX_X)), ny = Math.round(clamp(d.y, -CFG.AQUA_MAX_Y, CFG.AQUA_MAX_Y));
    if (!p._init || p.tx == null) {
      p.x = p.tx = nx; p.y = p.ty = ny; p.vx = rvx != null ? rvx : 0; p.vy = rvy != null ? rvy : 0;
      p._init = true; p.vAt = now; p.stepAt = now;
    } else {
      var gap = now - (p.vAt || now);
      var jump = Math.sqrt((nx - p.x) * (nx - p.x) + (ny - p.y) * (ny - p.y));
      if (jump > CFG.AQUA_SNAP_DIST || gap > 1500) {   /* 대폭 이탈·긴 단절만 스냅 */
        p.x = p.tx = nx; p.y = p.ty = ny; p.snaps = (p.snaps || 0) + 1;
        p.vx = rvx != null ? rvx : 0; p.vy = rvy != null ? rvy : 0;
      } else {
        if (gap > 8) {
          var ivx = (nx - p.tx) * 1000 / gap, ivy = (ny - p.ty) * 1000 / gap;
          var sp = Math.sqrt(ivx * ivx + ivy * ivy);
          if (sp > CFG.AQUA_MAX_SPEED && sp > 0) { var kk = CFG.AQUA_MAX_SPEED / sp; ivx *= kk; ivy *= kk; }
          var mvx = rvx != null ? rvx : ivx, mvy = rvy != null ? rvy : ivy;   /* 패킷의 속도 우선, 없으면 수신 간격으로 측정 */
          p.vx = (p.vx || 0) + (mvx - (p.vx || 0)) * 0.45;
          p.vy = (p.vy || 0) + (mvy - (p.vy || 0)) * 0.45;
        }
        p.tx = nx; p.ty = ny;
      }
      p.vAt = now;
    }
  } else {
    if (typeof d.x === 'number' && isFinite(d.x)) { p.x = Math.round(clamp(d.x, -CFG.AQUA_MAX_X, CFG.AQUA_MAX_X)); p.tx = p.x; }
    if (typeof d.y === 'number' && isFinite(d.y)) { p.y = Math.round(clamp(d.y, -CFG.AQUA_MAX_Y, CFG.AQUA_MAX_Y)); p.ty = p.y; }
    if (rvx != null) p.vx = rvx;
    if (rvy != null) p.vy = rvy;
  }
  p.dead = d.dead ? 1 : 0; p.last = now;
  if (t === 'ah') { try { aquaPublish(); } catch (e) {} }  /* 새 친구 hello → 내 위치 즉시 */
}

/* ---- 오락실 점수 피드 (cpl-v1/score/<game>) ---- */
function scoreJoin(game){
  game = String(game || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 16);
  if (!game) return { ok: false };
  var next = CFG.PREFIX + '/score/' + game;
  if (SCORE.topic === next) { SCORE.game = game; return { ok: true, game: game, topic: next }; }
  scoreLeave();
  SCORE.game = game; SCORE.topic = next; SCORE.peers = Object.create(null); SCORE.seen.clear(); SCORE.lastSentAt = 0; SCORE.myScore = 0;
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i], lk = l.link; if (lk && lk.ready) lk.subscribe(next); }
  scorePublish(SCORE.myScore, SCORE.myBest, true);
  return { ok: true, game: game, topic: next };
}
function scoreLeave(){
  if (SCORE.topic) { for (var i = 0; i < lanes.length; i++) { var l = lanes[i], lk = l.link; if (lk && lk.ready) { try { lk.unsubscribe(SCORE.topic); } catch (e) {} } } }
  SCORE.game = null; SCORE.topic = null; SCORE.peers = Object.create(null); SCORE.seen.clear();
}
function scorePublish(score, best, force){
  if (!SCORE.topic) return false;
  var now = nowMs(); if (!force && now - SCORE.lastSentAt < 900) return false;
  SCORE.lastSentAt = now;
  return _pubTopic(SCORE.topic, { t: 'sc', id: myId, name: myName(), g: SCORE.game, s: Math.max(0, score | 0), b: Math.max(0, best | 0), ts: Date.now() });
}
function onScoreInbound(lane, topic, text){
  if (lane) lane.msgs = (lane.msgs || 0) + 1;
  var d = parseMsg(text); if (!d) return;
  if (d.t !== 'sc') return;
  var id = String(d.id == null ? '' : d.id); if (!validPeerId(id) || id === myId) return; /* v116(감사 3 A4): 점수 피드 id 형식 검증 */
  var midRaw = d.mid;
  var mid = (typeof midRaw === 'string' && midRaw.length > 0 && midRaw.length <= 80)
    ? midRaw
    : ('sc:' + id + ':' + (typeof d.ts === 'number' && isFinite(d.ts) ? d.ts : ''));
  if (SCORE.seen.has(mid)) return; SCORE.seen.set(mid, Date.now());
  if (SCORE.seen.size > 2000) { var sn = 0; for (var sk of SCORE.seen.keys()) { SCORE.seen.delete(sk); if (++sn > 1000) break; } }
  var now = nowMs();
  var p = SCORE.peers[id]; if (!p) p = SCORE.peers[id] = { id: id, name: cleanName(d.name), g: '', s: 0, b: 0, last: now, _bestSeen: 0 };
  p.name = cleanName(d.name);
  p.g = typeof d.g === 'string' ? d.g.replace(/[^a-z0-9_-]/gi, '').slice(0, 24) : '';
  p.s = clamp(Math.floor(Number(d.s) || 0), 0, 99999999); p.b = clamp(Math.floor(Number(d.b) || 0), 0, 99999999); p.last = now;
  if (p.b > (p._bestSeen || 0) && p.b > 0) { p._bestSeen = p.b; SCORE.seq++; if (SCORE.events.length > 12) SCORE.events.shift(); SCORE.events.push({ seq: SCORE.seq, id: id, name: p.name, s: p.s, b: p.b, at: now }); }
  else p._bestSeen = Math.max(p._bestSeen || 0, p.b);
}
function scorePrune(now){ for (var id in SCORE.peers) { if (now - ((SCORE.peers[id] || {}).last || 0) > CFG.GHOST_MS * 2.5) delete SCORE.peers[id]; } }
function tickChannels(now){
  if (AQUA.on) {
    aquaPrune(now);
    if (AQUA.profile) {
      var ap = null; try { ap = AQUA.profile(); } catch (e) {}
      if (ap && now - AQUA.lastSendAt >= CFG.STATE_EVERY_MS) {
        /* v112: 이동 중 10Hz 유지, 정지(위치·속도·dead 불변) 시 0.5Hz 하트비트만 */
        var moving = aquaProfileSig(ap) !== AQUA.lastSig;
        if (moving || now - AQUA.lastSendAt >= CFG.HEARTBEAT_MS) aquaPublish();
      }
    }
    if (now - AQUA.lastOverflowAt >= 1000) { AQUA.lastOverflowAt = now; aquaOverflow(now); }
  }
  if (SCORE.topic) scorePrune(now);
}

/* ================================================================ 13) 상태 노출 — window.CPL_WSS_MP.status() */
window.CPL_WSS_MP = {
  version: '112.0',
  policy: CFG.PREFIX,
  /* v107: 3D 아쿠아 전용 실시간 8인 방 (cpl-v1/aqua/N) — 광장 로비(cpl-v1/pub/N)와 완전히 분리 */
  aqua: {
    join: function(idx){ return aquaJoin(idx); },
    leave: function(){ return aquaLeave(); },
    push: function(){ return aquaPublish(); },
    setProfile: function(fn){ AQUA.profile = (typeof fn === 'function') ? fn : null; },
    onEaten: function(fn){ if (fn) AQUA.onEaten = fn; },
    onMoved: function(fn){ if (fn) AQUA.onMoved = fn; },
    eat: function(targetId, name, cm){ return aquaSendEat(targetId, name, cm); },
    list: function(){ return aquaList().map(function(p){ return { id: p.id, name: p.name, lv: p.lv, sz: p.sz, cm: p.cm, art: p.art, x: p.x, y: p.y, vx: p.vx, vy: p.vy, dead: p.dead, snaps: p.snaps || 0, ageMs: Math.round(nowMs() - p.last) }; }); },
    status: function(){ var l = aquaList(); return { on: !!AQUA.on, idx: AQUA.idx, topic: AQUA.topic, max: AQUA_MAX, others: l.length, count: AQUA.on ? Math.min(AQUA_MAX, l.length + 1) : 0, rawCount: AQUA.on ? (l.length + 1) : 0, peers: l.map(function(p){ return { id: p.id, name: p.name, lv: p.lv, cm: p.cm, dead: p.dead }; }) }; },
    _inject: function(text){ onAquaInbound({ msgs: 0, link: null }, String(text)); return Object.keys(AQUA.peers).length; },
    _state: AQUA
  },
  /* v107: 오락실 4종(서바이벌·러시·매치-3·타일 트리오!) 실시간 점수 피드 (cpl-v1/score/<game>) */
  score: {
    join: function(game){ return scoreJoin(game); },
    leave: function(){ scoreLeave(); return true; },
    push: function(game, score, best, force){
      if (game && SCORE.game !== game) scoreJoin(game);
      SCORE.myScore = Math.max(0, score | 0); SCORE.myBest = Math.max(SCORE.myBest || 0, best | 0);
      if (!SCORE.game || (game && SCORE.game !== game)) return false;
      return scorePublish(SCORE.myScore, SCORE.myBest, !!force);
    },
    status: function(){ var out = []; for (var id in SCORE.peers) { var p = SCORE.peers[id]; if (p) out.push({ id: id, name: p.name, s: p.s, b: p.b, ageMs: Math.round(nowMs() - p.last) }); } return { game: SCORE.game, topic: SCORE.topic, count: out.length, peers: out }; },
    events: function(since){ return (SCORE.events || []).filter(function(e){ return e.seq > (since || 0); }); },
    seq: function(){ return SCORE.seq || 0; },
    _inject: function(topic, text){ onScoreInbound({ msgs: 0, link: null }, String(topic), String(text)); return 1; }
  },
  status: function(){
    var now = nowMs();
    var ids = activeIds(now);
    var g = D.game || {};
    var ls = lanes.map(function(l){
      return { id: l.id, state: l.state, url: l.url || null, rtt: (l.link && l.link.rtt != null) ? l.link.rtt : (l.rtt != null ? l.rtt : null), connMs: l.link ? l.link.connMs : null, msgs: l.msgs, reconnects: l.reconnects, err: l.lastErr || null, cand: l.fails, fails: l.fails, retryAt: l.retryAt || 0, retryInMs: l.retryInMs || 0 };
    });
    var bestRtt = null;
    for (var i = 0; i < ls.length; i++) { if (ls[i].state === 'online' && ls[i].rtt != null && (bestRtt == null || ls[i].rtt < bestRtt)) bestRtt = ls[i].rtt; }
    var onlineN = lanesOnline();
    var nextRetry = null;
    for (var li = 0; li < lanes.length; li++) { var lx = lanes[li]; if (lx.state !== 'online' && lx.retryAt) { var left = Math.max(0, Math.round(lx.retryAt - now)); if (nextRetry == null || left < nextRetry) nextRetry = left; } }
    return {
      ok: onlineN > 0,
      online: onlineN > 0,
      reconnecting: started && (room.mode !== 'none' || AQUA.on) && onlineN === 0,
      retryInMs: nextRetry,
      upgraded: true,
      status: MP.status || 'solo',
      kind: room.mode, idx: room.idx, code: MP.code || null,
      topic: currentTopic(),
      max: CFG.MAX_ROOM,
      count: room.mode !== 'none' ? ids.length + 1 : 0,
      others: ids.length,
      myId: myId, myName: myName(),
      leader: timeLeader, wt: (typeof g.time === 'number') ? Math.round(g.time * 10000) / 10000 : null, dc: dayOf(g), timeSnaps: timeSnaps,
      rtt: bestRtt,
      lanes: ls,
      peers: ids.map(function(id){ var p = MP.peers[id]; return { id: id, name: p.name, disp: p.disp, cls: p.cls, x: p.x, z: p.z, tx: p.tx, tz: p.tz, vx: p.vx || 0, vz: p.vz || 0, f: p.f, wt: p.wt, dc: p.dc, snaps: p.snaps || 0, ageMs: Math.round(now - (p.last || 0)) }; }),
      seq: seq, seen: seenMid.size, hidden: !!document.hidden, started: started
    };
  },
  reconnect: function(){ for (var i = 0; i < lanes.length; i++) forceReconnect(lanes[i]); return true; },
  ping: function(){ pingLanes(true); return true; },
  join: function(code){ return MP.join(code); },
  host: function(){ return MP.host(); },
  leave: function(){ MP.reset(); MP._autoHold = false; if (MP.auto && MP.auto.on) MP._autoRetry(400, 1); return true; },
  joinPub: function(i){ return joinPub(i || 1); },
  wake: function(){ wake('manual'); return true; },
  setTime: function(t, dc){ try { if (typeof t === 'number') D.game.time = ((t % 1) + 1) % 1; if (typeof dc === 'number' && D.game.daily) D.game.daily.day = dc; } catch (e) {} return true; },
  _mp: MP, _lanes: lanes, _room: room, _cfg: CFG, _backoff: backoffDelay,
  _codec: { buildConnect: buildConnect, pkt: pkt, encStr: encStr, encVar: encVar, Link: Link },
  _inject: function(laneId, text){ /* 테스트용: 특정 레인으로 수신된 것처럼 주입(레인 간 dedupe 검증) */
    var l = null; for (var i = 0; i < lanes.length; i++) if (lanes[i].id === laneId) l = lanes[i];
    if (!l) l = { id: laneId, msgs: 0, link: null };
    onInbound(l, currentTopic(), String(text)); return l.msgs;
  },
  _boot: function(){ ensureStarted(); }
};

/* ================================================================ 14) 부팅 — 기존 자동 공용방처럼 버튼 없이 백그라운드 접속 */
MP.init();
if (MP.auto) MP.auto.on = true;
if (!MP.available) { MP.status = 'unavailable'; MP.err = 'WebSocket 미지원 브라우저'; refreshUI(); }
else { ensureStarted(); if (room.mode === 'none') joinPub((MP.auto && MP.auto.idx) || 1); refreshUI(); }

})();
