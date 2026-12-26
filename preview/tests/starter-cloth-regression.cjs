// Optional pixel-level check for the exact source PNGs contained in the production GLBs.
// Requires ImageMagick for decoding PNG only. The recolor function is the production JS.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const THREE=require('../lib/three.min.js');
const s=fs.readFileSync('js/petland-hero.js','utf8'),ctx=vm.createContext({D:{},THREE});vm.runInContext(s.slice(s.indexOf('D.STARTER_CLOTH_CELLS='),s.indexOf('function nativeRigHero')),ctx);
vm.runInContext(s.slice(s.indexOf('D.HERO_TINTS ='),s.indexOf('/* 장비 성장')),ctx);
const palette=ctx.D.HERO_TINTS.map(t=>t.hex);assert.equal(palette.length,17);assert.equal(new Set(palette).size,17);
assert.deepEqual(Array.from(palette.slice(0,5)),[null,0xff7a9c,0x5fc8ff,0x7fe08a,0xffd45e]);
const out=[];
for(const [cls,filename] of [['knight','knight'],['ranger','rogue'],['mage','mage']]){
 const b=fs.readFileSync('assets/heroes/'+filename+'.glb'),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),v=j.bufferViews[j.images[0].bufferView],atlas=b.subarray(28+n+(v.byteOffset||0),28+n+(v.byteOffset||0)+v.byteLength);
 const w=atlas.readUInt32BE(16),h=atlas.readUInt32BE(20),orig=execFileSync('magick',['png:-','-depth','8','rgba:-'],{input:atlas,maxBuffer:10*1024*1024});
 assert.equal(orig.length,w*h*4);
 // Use the production texture factory on the real r149 Texture/Source objects.
 const originalImage={width:w,height:h,bytes:new Uint8ClampedArray(orig)};
 ctx.document={createElement(){const canvas={width:0,height:0,bytes:null};canvas.getContext=()=>({drawImage(im){canvas.bytes=new Uint8ClampedArray(im.bytes);},getImageData(){return {data:canvas.bytes};},putImageData(p){canvas.bytes=p.data;}});return canvas;}};
 const originalMap=new THREE.Texture(originalImage);originalMap.flipY=false;const origSource=originalMap.source;
 ctx.map=originalMap;ctx.cls=cls;
 let before=Buffer.from(orig);
 for(const tint of [...palette,null,0xff7a9c,null]){
  ctx.tint=tint;const variant=vm.runInContext('starterClothTexture(cls,map,tint)',ctx);
  if(tint===null){assert.equal(variant,null);assert.equal(originalMap.image,originalImage);assert(Buffer.from(originalMap.image.bytes).equals(before));}
  else{assert(variant);assert.notEqual(variant.source,origSource);assert.equal(originalMap.source,origSource);assert.equal(originalMap.image,originalImage);assert(!Buffer.from(variant.image.bytes).equals(before));assert(Buffer.from(originalMap.image.bytes).equals(before));assert.equal(variant.flipY,false);variant.dispose();}
 }
 const cells=ctx.D.STARTER_CLOTH_CELLS[cls],variants=[];
 for(const tint of palette.slice(1)){
  const rgba=new Uint8ClampedArray(orig),count=ctx.D.recolorStarterCloth(cls,rgba,w,h,tint);assert(count>5000);
  let changed=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;let diff=rgba[i]!==orig[i]||rgba[i+1]!==orig[i+1]||rgba[i+2]!==orig[i+2];if(diff){changed++;assert(cells.some(([cx,cy])=>cx===Math.floor(x*8/w)&&cy===Math.floor(y*4/h)));}assert.equal(rgba[i+3],orig[i+3]);}
  assert(changed>5000);variants.push({tint:tint.toString(16),changedPixels:changed});
 }
 out.push({cls,dimensions:[w,h],variants,otherPixelsUnchanged:true,originalSourceUnchanged:true,defaultRestoreAfterRepeatedChanges:true});
}
console.log(JSON.stringify(out,null,2));
