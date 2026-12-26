const assert=require('node:assert/strict');
global.window={CPL:{ARCADE_STAGES:30}};
require('../js/petland-campaign.js');
const C=window.CPL.Campaign;
const old={stars:{1:3,2:2,3:1},best:3};const snapshot=JSON.stringify(old);
let nodes=[];
for(const id of C.ids){
 assert(C.profile(id));
 for(let c=1;c<=10;c++)nodes.push(...C.page(id,c,old));
 assert(C.info(id,4,old).available);assert(!C.info(id,5,old).available);
 assert(C.info(id,31,old).planned&&!C.info(id,31,old).available);
 assert.equal(C.info(id,1,old).stars,3);
}
assert.equal(nodes.length,4200);assert.equal(new Set(nodes.map(n=>n.id)).size,4200);
assert.equal(nodes.filter(n=>!n.planned).length,420);
assert.equal(nodes.filter(n=>n.milestone==='chapter').length,140);
assert.equal(JSON.stringify(old),snapshot);
assert.deepEqual(C.page('arrow',2,old),C.page('arrow',2,old));
assert.equal(C.info('invalid',1),null);
assert.equal(C.info('rush',301),null);
console.log('PASS: 4200 stable planned nodes; 420 current stages; 140 chapter milestones; save untouched.');
