// Run with node --test tests/hud-joy.cjs. Exercise the shipped input handlers without WebGL.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(__dirname + '/../js/petland.js', 'utf8');
const resize = require('node:fs').readFileSync(__dirname + '/../js/petland-v92.js', 'utf8')
  .split('\n').find(line => line.includes("addEventListener('resize'") && line.includes('UI._joyRest'));
assert.ok(resize, 'HUD resize handler missing');
const handlers = src.slice(src.indexOf('function initJoy()'), src.indexOf('function jumpPlayer()'));

function setup(mode) {
  const window = Object.assign(new EventTarget(), {innerWidth:360, innerHeight:740});
  const document = new EventTarget();
  const app = {mode, joy:{x:0,z:0}, keys:{}};
  const UI = {};
  const elements = {};
  for (const id of ['#joyZone','#joyBase','#joyKnob']) {
    elements[id] = Object.assign(new EventTarget(), {
      style:{}, closest(){return null;}, classList:{add(){},remove(){}},
      setPointerCapture(id){ this.capture=id; },
      hasPointerCapture(id){ return this.capture===id; },
      releasePointerCapture(){ this.capture=null; }
    });
  }
  vm.runInNewContext(handlers+';initJoy();'+resize, {
    window, document, UI, app, D:{game:{}}, $:id=>elements[id]
  });
  const pad = elements[mode==='field'?'#joyZone':'#joyBase'];
  const send = (type, pointerId=1, clientX=72) =>
    pad.dispatchEvent(Object.assign(new Event(type),{pointerId,clientX,clientY:600}));
  return {window,document,UI,app,pad,send};
}

for (const mode of ['field','dungeon','arena']) {
  for (const end of ['pointerup','pointercancel','lostpointercapture','resize','blur','hidden','swap']) {
    test(mode+' '+end,()=>{
      const {window,document,UI,app,pad,send} = setup(mode);
      send('pointerdown');
      send('pointermove',1,75);
      assert.equal(app.joy.x,0);
      send('pointermove',1,145);
      send('pointerdown',2);
      send('pointercancel',2);
      assert.equal(app.joy.x,1);
      if (end==='hidden') {
        document.hidden=true;
        document.dispatchEvent(new Event('visibilitychange'));
        document.hidden=false;
      } else if (end==='swap') UI._joyRest();
      else if (end==='blur' || end==='resize') window.dispatchEvent(new Event(end));
      else { pad.capture=null; send(end); }
      send('pointermove',1,135);
      assert.equal(app.joy.x,0);
      assert.equal(app.joy.pid,null);
      assert.ok(!pad.hasPointerCapture(1));
      send('pointerdown',3);
      send('pointermove',3,0);
      assert.equal(app.joy.x,-1);
    });
  }
}
test('lost focus clears held movement keys',()=>{
  const {window,app}=setup('field');
  window.dispatchEvent(Object.assign(new Event('keydown'),{code:'KeyW'}));
  assert.ok(app.keys.KeyW);
  window.dispatchEvent(new Event('blur'));
  assert.ok(!app.keys.KeyW);
});
