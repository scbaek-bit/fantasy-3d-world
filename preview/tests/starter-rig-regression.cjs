// Executes the real Three.js GLTF rig + animation path in Node. Only texture decoding is bypassed.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const c=vm.createContext({console,TextDecoder,TextEncoder,setTimeout,clearTimeout,URL,Blob,atob,performance});c.window=c;c.self=c;
for(const f of ['three.min.js','GLTFLoader.js','SkeletonUtils.js'])vm.runInContext(fs.readFileSync('lib/'+f,'utf8'),c);
const T=c.THREE;
function parseGLB(name){
 const b=fs.readFileSync('assets/heroes/'+name+'.glb');const n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(20+n+8);
 const image=g.images[0],view=g.bufferViews[image.bufferView];const atlas=bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);
 for(const m of g.materials||[]){delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;if(m.pbrMetallicRoughness){delete m.pbrMetallicRoughness.baseColorTexture;delete m.pbrMetallicRoughness.metallicRoughnessTexture;}}
 delete g.textures;delete g.images;
 const j=Buffer.from(JSON.stringify(g)),pad=Buffer.alloc((4-j.length%4)%4,32),tail=b.subarray(20+n),h=Buffer.alloc(20);h.writeUInt32LE(0x46546c67);h.writeUInt32LE(2,4);h.writeUInt32LE(20+j.length+pad.length+tail.length,8);h.writeUInt32LE(j.length+pad.length,12);h.writeUInt32LE(0x4e4f534a,16);
 c._b64=Buffer.concat([h,j,pad,tail]).toString('base64');const bytes=vm.runInContext('Uint8Array.from(atob(_b64),c=>c.charCodeAt(0)).buffer',c);
 return new Promise((resolve,reject)=>new T.GLTFLoader().parse(bytes,'',v=>resolve({v,atlas,mime:image.mimeType}),reject));
}
function meshSnapshot(root){
 root.updateMatrixWorld(true);const rows=[];
 root.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes?.position)return;
  for(let q=o;q;q=q.parent)if(!q.visible)return;
  const pa=o.geometry.attributes.position,uv=o.geometry.attributes.uv,idx=o.geometry.index,v=new T.Vector3(),verts=[],uvs=[],faces=[];
  for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i);if(o.isSkinnedMesh&&o.boneTransform)o.boneTransform(i,v);else if(o.isSkinnedMesh&&o.applyBoneTransform)o.applyBoneTransform(i,v);v.applyMatrix4(o.matrixWorld);verts.push(v.toArray());uvs.push(uv?[uv.getX(i),1-uv.getY(i)]:[0,0]);}
  for(let i=0;i<(idx?idx.count:pa.count);i+=3)faces.push(idx?[idx.getX(i),idx.getX(i+1),idx.getX(i+2)]:[i,i+1,i+2]);
  rows.push({name:o.name,verts,faces,uvs,color:o.material?.color?.toArray()||[1,1,1],texture:o.isSkinnedMesh||['1H_Sword','Round_Shield','1H_Wand','1H_Crossbow','Knight_Helmet','Knight_Cape','Mage_Hat','Mage_Cape','Rogue_Cape'].includes(o.name)});
 });return rows;
}
(async()=>{
 const src=fs.readFileSync('js/petland-hero.js','utf8');c.D={game:{hero:{cls:'knight',gearLv:1}},W:{ASSETS:{heroes:{},vfx:{}}}};c.W=c.D.W;
 vm.runInContext(src.slice(src.indexOf('D.HERO_CLASSES ='),src.indexOf('/* 필드 히어로 교체 */')),c);
 const output=[],exportDir=process.argv[2];if(exportDir)fs.mkdirSync(exportDir,{recursive:true});
 for(const [cls,n,expected] of [['knight','knight',['1H_Sword','Round_Shield']],['ranger','rogue',['1H_Crossbow']],['mage','mage',['1H_Wand']]]){
   const {v:g,atlas,mime}=await parseGLB(n);c.W.ASSETS.heroes[cls]=g;
   const h=c.W.makeClassHero(cls,{height:1.42,preview:true});assert(h);const scene=new T.Scene();scene.add(h.group);h.update(.04);
   assert.deepEqual(Array.from(h.inspect().visibleEquipment).sort(),expected.sort());
   assert.equal(h.inspect().bodyHeight,1.42);assert(h.fit.scale.x===h.fit.scale.y&&h.fit.scale.y===h.fit.scale.z);
   // Real-model projection in the same camera + pedestal bounds used by the creator.
   const projection=[];for(const asp of [.65,.85,1,1.25,1.6,2]){
     const cam=new T.PerspectiveCamera(34,asp,.05,40);cam.position.set(0,1.32,c.D.creatorCameraDistance(asp,false));cam.lookAt(0,.69,0);cam.updateMatrixWorld(true);
     h.group.rotation.y=-.24;h.group.updateMatrixWorld(true);const points=meshSnapshot(h.group).flatMap(r=>r.verts);
     for(let i=0;i<32;i++){const a=i*Math.PI/16;points.push([Math.cos(a)*.73,-.12,Math.sin(a)*.73]);}
     let x=0,y=0;for(const pt of points){const q=new T.Vector3(...pt).project(cam);x=Math.max(x,Math.abs(q.x));y=Math.max(y,Math.abs(q.y));}
     assert(x<.97&&y<.97,cls+' aspect='+asp+' x='+x+' y='+y);projection.push({aspect:asp,x:+x.toFixed(3),y:+y.toFixed(3)});
   }h.group.rotation.y=0;h.group.updateMatrixWorld(true);
   if(exportDir){fs.writeFileSync(path.join(exportDir,cls+(mime==='image/jpeg'?'.jpg':'.png')),atlas);fs.writeFileSync(path.join(exportDir,cls+'-idle.json'),JSON.stringify(meshSnapshot(h.group)));}
   // Real atlas colors sampled from the source GLB palette; neutral skin/metal and unrelated pixels untouched.
   const sample=new Uint8ClampedArray(8*4*4);for(let i=0;i<32;i++)sample.set([211,37,42,255],i*4);
   const mask=c.D.STARTER_CLOTH_CELLS[cls];const changed=c.D.recolorStarterCloth(cls,sample,8,4,0x5fc8ff);
   assert.equal(changed,mask.length);assert.deepEqual(Array.from(sample.slice(0,4)),[211,37,42,255]);
   for(const [x,y] of mask){const i=(y*8+x)*4;assert(sample[i+2]>sample[i]);}
   const evt=h.attack({dur:.8});assert.equal(h.inspect().charging,cls==='mage');
   let trailMax=0,trailFront=true;function step(){h.update(1/240);trailMax=Math.max(trailMax,h.inspect().bladeTrailPoints);const ribbon=scene.getObjectByName('CPL_SwordBladeTrail');if(ribbon){const pos=ribbon.geometry.attributes.position;const n=h.inspect().bladeTrailPoints;for(let i=0;i<n;i++)if(pos.getZ(i*2+1)<-.036)trailFront=false;}}
   for(let i=0;i<Math.ceil(evt.release*240)+1;i++)step();
   const at=h.inspect();assert.equal(at.charging,false);if(cls!=='knight')assert(at.effects>0);let forwardDot=null;if(cls!=='knight'){
      h.group.updateMatrixWorld(true);const axis=new T.Vector3(0,cls==='mage'?1:0,cls==='ranger'?1:0).applyQuaternion(h.prop.getWorldQuaternion(new T.Quaternion()));forwardDot=axis.z;assert(forwardDot>.97);assert.equal(at.projectiles,1);
      for(let i=0;i<30;i++)h.update(1/240);
   }else assert.equal(at.projectiles,0);
   if(exportDir)fs.writeFileSync(path.join(exportDir,cls+'-attack.json'),JSON.stringify(meshSnapshot(scene)));
   for(let i=0;i<400;i++)step();if(cls==='knight'){assert(trailMax>=2);assert(trailFront);assert(!scene.getObjectByName('CPL_SwordBladeTrail'));}assert.equal(h.inspect().projectiles,0);assert.equal(h.inspect().effects,0);assert.equal(h.cur,'Idle');
   output.push({class:cls,equipment:at.visibleEquipment,attack:at.attack,release:evt.release,forwardDot,projectileAtRelease:at.projectiles,bodyHeight:at.bodyHeight,uniformScale:true,clothCells:changed,charge:cls==='mage',releaseEffects:at.effects,bladeTrailMax:trailMax,bladeTrailFront:trailFront,projection,allEffectsDisposed:true});
   let releases=0,lands=0,steps=0;
   const skill=h.attack({dur:.65,shield:cls==='knight',volley:cls==='ranger',meteor:cls==='mage',onRelease:()=>releases++,onLand:()=>lands++,onStep:()=>{steps++;return null;}});
   for(let i=0;i<Math.ceil(skill.release*240)+1;i++)h.update(1/240);
   assert.equal(releases,1);assert.equal(h.inspect().projectiles,cls==='ranger'?5:cls==='mage'?3:0);
   if(cls==='knight')assert.equal(h.cur,'Block');
   for(let i=0;i<400;i++)h.update(1/240);
   assert.equal(lands,cls==='mage'?3:0);assert.equal(h.inspect().projectiles,0);assert.equal(h.inspect().effects,0);assert.equal(releases,1);
   output[output.length-1].skillReleaseOnce=true;output[output.length-1].skillProjectiles=cls==='ranger'?5:cls==='mage'?3:0;output[output.length-1].meteorLandings=lands;
   h.dispose();
 }
 console.log(JSON.stringify({rigs:output,source:'actual Three.js native GLB animation and meshes; texture decoding omitted in Node',browserRender:'not-run'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
