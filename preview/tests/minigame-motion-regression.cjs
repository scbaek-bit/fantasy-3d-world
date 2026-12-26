const fs=require('fs'), vm=require('vm'), assert=require('assert/strict');
const window={};vm.runInNewContext(fs.readFileSync('js/petland-minigame-motion.js','utf8'),{window});const M=window.CPL.MinigameMotion;
assert.equal(M.flip(0).frame,0);assert.equal(M.flip(.5).frame,90);assert.equal(M.flip(1).frame,180);assert.equal(M.flip(1).reveal,1);
let angle=-1;
for(let i=0;i<=100;i++){const p=M.flip(i/100);assert.ok(p.angle>=angle);angle=p.angle;assert.ok([0,45,90,135,180].includes(p.frame));assert.ok(p.lift>=-1e-8&&p.lift<=1);}
for(const u of [0,.1,.5,.9,1]){const p=M.pour(u,100,200,85,85);assert.ok(Object.values(p).every(Number.isFinite));assert.ok(p.flow>=0&&p.flow<=1);assert.ok(p.fill>=0&&p.fill<=1);}
assert.equal(M.pour(0,0,0,85,85).flow,0);assert.equal(M.pour(1,0,0,85,85).flow,0);assert.equal(M.pour(.5,0,0,85,85).flow,1);
assert.equal(M.pour(1,0,0,85,85).fill,1);
console.log('minigame motion: deterministic flip sequence, easing, fill/flow endpoints PASS');
