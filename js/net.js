/* 🌐 몽글 용사단 v6 — Network Adapter 계층 (PeerJS P2P ↔ 추후 Supabase Realtime 드롭인 교체) */
window.V6Net = (function(){
  'use strict';
  /**
   * NetAdapter 계약 (모든 구현체가 맞춰야 하는 최소 인터페이스):
   *   kind: 'peerjs' | 'supabase' | 'local'
   *   host(), join(code), leave()
   *   send(obj)            — 상대(호스트 또는 전체)에게 메시지 전송
   *   onMessage(handler)   — 수신 메시지 구독
   *   tick(dt)             — 프레임 동기화
   *   get room(), get status(), get isHost(), get players() / get remotes()
   * game.js 는 이 인터페이스만 호출하므로, Supabase Realtime 구현체를 register() 하면
   * 나머지 게임 코드 수정 없이 10~30명+ 상시 서버로 교체 가능하다.
   */
  class NetAdapter {
    constructor(){ this.kind = 'base'; }
    host(){ throw new Error('not implemented'); }
    join(){ throw new Error('not implemented'); }
    leave(){ throw new Error('not implemented'); }
    send(){ throw new Error('not implemented'); }
    onMessage(){ return () => {}; }
    tick(){}
    get room(){ return null; }
    get status(){ return 'offline'; }
    get isHost(){ return false; }
    get remotes(){ return {}; }
  }

  /* PeerJS P2P 구현체 — 기존 game.js `Net` 객체를 감싸 계약을 통일 */
  class PeerAdapter extends NetAdapter {
    constructor(legacy){ super(); this.kind = 'peerjs'; this.legacy = legacy; this._handlers = []; }
    host(){ return this.legacy.host(); }
    join(code){ return this.legacy.join(code); }
    leave(){ return this.legacy.leave(); }
    send(obj){ if (this.legacy.rawSend) this.legacy.rawSend(obj); }
    onMessage(fn){ this._handlers.push(fn); return () => { this._handlers = this._handlers.filter(h => h !== fn); }; }
    _emit(d, conn){ this._handlers.forEach(h => { try { h(d, conn); } catch (e) {} }); }
    tick(dt){ return this.legacy.tick(dt); }
    broadcastDefense(){ return this.legacy.broadcastDefense(); }
    sendHit(e, dmg, crit){ return this.legacy.sendHit(e, dmg, crit); }
    sendEmote(em){ return this.legacy.sendEmote(em); }
    get room(){ return this.legacy.room; }
    get status(){ return this.legacy.status; }
    get isHost(){ return this.legacy.isHost; }
    get remotes(){ return this.legacy.remotes; }
  }

  /* Supabase Realtime 어댑터 스켈레톤 — createClient만 주입하면 드롭인 교체 */
  class SupabaseAdapter extends NetAdapter {
    constructor(opts){ super(); this.kind = 'supabase'; this.opts = opts || {}; this.channel = null; this._handlers = []; this._room = null; this._isHost = false; this._players = {}; }
    attach(channel){ this.channel = channel; channel.on('broadcast', { event: 'msg' }, (p) => { (p.payload && p.payload.__h ? [] : []); this._handlers.forEach(h => { try { h(p.payload, p); } catch (e) {} }); }); }
    send(obj){ if (this.channel) this.channel.send({ type: 'broadcast', event: 'msg', payload: obj }); }
    onMessage(fn){ this._handlers.push(fn); return () => { this._handlers = this._handlers.filter(h => h !== fn); }; }
    get room(){ return this._room; } get status(){ return this.channel ? 'online' : 'offline'; } get isHost(){ return this._isHost; } get remotes(){ return this._players; }
  }

  let current = null;
  function register(adapter){ current = adapter; return adapter; }
  function bindLegacy(legacyNet){ current = new PeerAdapter(legacyNet); return current; }
  return { NetAdapter, PeerAdapter, SupabaseAdapter, register, bindLegacy, get current(){ return current; }, get kind(){ return current ? current.kind : 'none'; } };
})();
