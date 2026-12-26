import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const base='e9ff2e7';const old=f=>execFileSync('git',['show',base+':'+f],{cwd:root,encoding:'utf8',maxBuffer:2e6});
const asset='data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets/brand/front-door-landscape.webp')).toString('base64');
const now=read('index.html'), before=old('index.html');
const section=(html,a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const logo='data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets/brand/title-logo.webp')).toString('base64');
const currentMarkup=section(now,'<!-- P1 시작 화면','<!-- 12클래스 캐릭터 선택').replaceAll('assets/brand/title-logo.webp',logo);
let oldMarkup=section(before,'<!-- 로딩 (코믹팝) -->','<!-- 12클래스 캐릭터 선택');
const svg=old('js/petland-v98-hub.js').match(/V98\.LOGO_SVG = `([\s\S]*?)`;/)?.[1];
if(svg)oldMarkup=oldMarkup.replace(/<svg class="title-wordmark"[\s\S]*?<\/svg>/,svg);
const files=['style.css','style-arcade.css','style-v92.css','style-v93.css','style-v94.css','style-v95.css','style-v96.css','style-v98-hub.css','style-v100.css','style-v101-ds.css'];
const oldCSS=files.map(old).join('\n');
const newCSS=read('style-gds.css').replace(/url\("assets\/brand\/front-door-landscape\.webp"\)/,'var(--review-art)');
const controller=read('js/petland-frontend.js');
const data=JSON.stringify({asset,currentMarkup,oldMarkup,oldCSS,newCSS,controller}).replace(/<\//g,'<\\/');
const outer=`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>큐브 펫 랜드 시작 화면 비교</title>
<style> *{box-sizing:border-box}body{margin:0;background:#142722;color:#faf5e9;font:15px system-ui,sans-serif}main{max-width:1600px;margin:0 auto;padding:24px}h1{font-size:clamp(23px,4vw,34px);margin:0 0 6px}p{line-height:1.55;color:#c3d1c3;margin:8px 0 20px}fieldset{display:flex;flex-wrap:wrap;gap:10px;border:0;padding:0;margin:0 0 14px}label{display:flex;flex-direction:column;gap:5px;font-size:12px;color:#c3d1c3}select{min-height:42px;background:#263b32;border:1px solid #718e7b;border-radius:8px;padding:8px 12px;color:#fff;font:inherit}.comparison{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.panel{min-width:0}h2{font-size:15px;margin:10px 0;color:#f1e1bd}.frame{background:#111c17;border:1px solid #547060;position:relative;overflow:hidden;border-radius:9px}iframe{border:0;position:absolute;top:0;left:0;transform-origin:top left;display:block}.hint{font-size:12px;color:#c3d1c3;margin:8px 0 0}@media(max-width:760px){main{padding:14px}.comparison{grid-template-columns:1fr}} </style>
<main><h1>시작 화면 변경 전·후</h1><p>실제 소스의 HTML/CSS를 사용한 화면 검토용 프리뷰입니다. 3D 런타임이나 저장에는 연결되지 않습니다. 타이틀 비교 시 기존 3D 장면 대신 동일한 새 일러스트를 배경으로 사용합니다.</p>
<fieldset><label>화면<select id="view"><option value="title">시작 화면</option><option value="loading">로딩 화면</option><option value="error">실패 상태</option></select></label><label>저장<select id="profile"><option value="returning">기존 플레이어</option><option value="new">새 플레이어</option></select></label><label>화면 크기<select id="device"><option value="desktop">PC 1440×900</option><option value="mobile">모바일 390×844</option><option value="landscape">가로 844×390</option></select></label></fieldset>
<div class="comparison"><section class="panel"><h2>개선 전 · 기존 레이아웃</h2><div class="frame"><iframe id="prior" title="기존 시작 화면" sandbox="allow-scripts"></iframe></div></section><section class="panel"><h2>개선 후 · 신규 레이아웃</h2><div class="frame"><iframe id="next" title="개선 시작 화면" sandbox="allow-scripts"></iframe></div></section></div><p class="hint" id="result" aria-live="polite">새로운 타이틀의 3D 광장 보기·오프닝·게임 시작은 실제 게임 빌드에서 이용할 수 있습니다.</p></main>
<script>const data=${data};const el=id=>document.getElementById(id);const map={desktop:[1440,900],mobile:[390,844],landscape:[844,390]};if(innerWidth<760)el('device').value='mobile';
function render(){const view=el('view').value, returning=el('profile').value==='returning';const [w,h]=map[el('device').value];const common='<style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#20382f;color:#fff}*{box-sizing:border-box}body{background-image:var(--review-art);background-size:cover;background-position:center} :root{--review-art:url('+data.asset+')}</style>';const fake=JSON.stringify({VERSION:'10.4.0',DEFAULT_PLAYER_NAME:'큐비',PET_TOTAL:24,HERO_CLASSES:{knight:{ko:'기사'}},game:{creatorDone:returning,hero:{cls:'knight',lvl:7},playerName:'큐비',captured:[{}],flags:{cutsceneSeen:returning}}});
let fixture='window.CPL='+fake+';CPL.codexCount=()=>1;CPL.V96={openCutscene:()=>false};'+data.controller+';const F=CPL.Front;';
if(view==='loading')fixture+='F.progress(.58,"월드와 캐릭터 불러오는 중");';else if(view==='error')fixture+='F.fail("3D 그래픽을 시작할 수 없어요. 브라우저의 그래픽 가속을 확인한 뒤 다시 시도해 주세요.");';else fixture+='F.ready();F.hideLoading();';
fixture+='for(const id of ["btnStart","titleScene","titleReplay","loadRetry"]){const b=document.getElementById(id);if(b)b.addEventListener("click",e=>{e.stopImmediatePropagation();parent.postMessage("프리뷰입니다. 실제 게임 빌드에서 해당 동작을 확인할 수 있어요.","*");},true);}';
const state=view==='title'?'document.getElementById("loading").classList.add("done");':view==='error'?'document.getElementById("loadSub").textContent="시작 중 문제가 생겼어요";document.getElementById("loadFill").style.width="0%";':'document.getElementById("loadSub").textContent="불러오는 중… 58%";document.getElementById("loadFill").style.width="58%";';
const script=x=>'<scr'+'ipt>'+x+'</scr'+'ipt>';
el('prior').srcdoc='<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width,initial-scale=1">'+common+'<style>'+data.oldCSS+'\\nbody{background-image:var(--review-art);background-size:cover;background-position:center}</style><body class="mode-title">'+data.oldMarkup+script(state)+'</body></html>';
el('next').srcdoc='<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width,initial-scale=1">'+common+'<style>'+data.newCSS+'</style><body class="mode-title">'+data.currentMarkup+script(fixture)+'</body></html>';
for(const id of ['prior','next']){const f=el(id);f.style.width=w+'px';f.style.height=h+'px';f.dataset.w=w;f.dataset.h=h;}fit();}
function fit(){for(const id of ['prior','next']){const f=el(id),p=f.parentElement,w=+f.dataset.w,h=+f.dataset.h;if(!w)return;const scale=Math.min(1,p.clientWidth/w);f.style.transform='scale('+scale+')';p.style.height=(h*scale)+'px';f.style.left=Math.max(0,(p.clientWidth-w*scale)/2)+'px';}}
for(const id of ['view','profile','device'])el(id).addEventListener('change',render);window.addEventListener('resize',fit);window.addEventListener('message',e=>{if(typeof e.data==='string'&&e.data.startsWith('프리뷰입니다.'))el('result').textContent=e.data;});render();
</script></html>`;
const out=process.argv[2]||path.join(root,'..','handoff','CUBE-PET-LAND-FRONT-REVIEW.html');fs.writeFileSync(out,outer);console.log(out,fs.statSync(out).size);
