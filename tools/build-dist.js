const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT='E:\\BF\\NBA2K27文字版';
const DIST=path.join(ROOT,'dist');
const PACK=path.join(DIST,'photos');

function rmrf(p){if(fs.existsSync(p))fs.rmSync(p,{recursive:true,force:true})}
function mkdir(p){fs.mkdirSync(p,{recursive:true})}
function copy(rel){const s=path.join(ROOT,rel),d=path.join(DIST,rel);mkdir(path.dirname(d));fs.copyFileSync(s,d)}
function readText(rel){return fs.readFileSync(path.join(ROOT,rel),'utf8')}
function writeText(rel,txt){const d=path.join(DIST,rel);mkdir(path.dirname(d));fs.writeFileSync(d,txt)}
const MIME={'.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.wav':'audio/wav','.m4a':'audio/mp4'};

// 去重索引
const uriIndex=new Map(), uriList=[];
function uriFor(relPath){
  if(uriIndex.has(relPath))return uriIndex.get(relPath);
  const abs=path.join(ROOT,relPath.replace(/\//g,path.sep));
  if(!fs.existsSync(abs))throw new Error('missing '+relPath);
  const buf=fs.readFileSync(abs);
  const mime=MIME[path.extname(abs).toLowerCase()]||'application/octet-stream';
  const u=`data:${mime};base64,${buf.toString('base64')}`;
  const idx=uriList.length;uriList.push(u);uriIndex.set(relPath,idx);return idx;
}
function loadGlobals(rel){const code=readText(rel);const ctx={window:{}};vm.createContext(ctx);vm.runInContext(code,ctx);return ctx.window}

rmrf(DIST);mkdir(DIST);mkdir(PACK);

// 1. 原样拷贝
const keep=['style.css','data.js','data/salary-data.js','player-potential.js','roster_2k27.js','draft-classes.js',
 'front-office/office-league.css','front-office/era-rosters.js','front-office/player-ages.js',
 'badges.js','ad-gate.js','vatask.js','engine.js','lz-string.min.js','league.js','bc3d.js',
 'front-office/office-model.js','front-office/office-league-bridge.js','front-office/office-league-ui.js',
 'manifest.webmanifest'];
keep.forEach(copy);
['assets/audio/ui-click.wav','assets/audio/nobodys-holding-us-down.m4a','assets/audio/neon-skyline.m4a',
 'assets/icon/app-icon-32.png','assets/icon/app-icon-180.png','assets/icon/app-icon-192.png','assets/icon/app-icon-512.png'].forEach(copy);

// 2. 读映射
const PLAYER_PHOTOS=loadGlobals('front-office/player-photos.js').PLAYER_PHOTOS;
const ERA=loadGlobals('front-office/era-player-photos.js').ERA_PLAYER_PHOTOS;
const FA=loadGlobals('data/free-agents.js').NBA_FREE_AGENTS;
const eraNames=Object.keys(ERA);

// 3. 预生成所有图片索引（顺序固定）
const headMap={},eraMap={},faIdx={},teamMap={};
for(const k of Object.keys(PLAYER_PHOTOS))headMap[k]=uriFor(PLAYER_PHOTOS[k]);
for(const e of eraNames){eraMap[e]={};for(const k of Object.keys(ERA[e]))eraMap[e][k]=uriFor(ERA[e][k])}
const teamDir=path.join(ROOT,'assets','teams');
for(const f of fs.readdirSync(teamDir)){const abbr=path.basename(f,path.extname(f));teamMap[abbr]=uriFor('assets/teams/'+f)}
for(const e of Object.keys(FA))for(const p of FA[e]){if(p.avatar&&p.avatar.startsWith('assets/')&&!(p.avatar in faIdx))faIdx[p.avatar]=uriFor(p.avatar)}
const heroIdx=uriFor('assets/start/mynba-hero.webp');

// 4. 输出 URI 分片（每片 <=1.2MB）
let chunk=[],chunkSize=0,chunkNo=0,chunkFiles=[];
function flush(){
  if(!chunk.length)return;
  const body=chunk.map(x=>`window.__AU[${x.i}]=${JSON.stringify(x.u)};`).join('\n');
  const name=`photos/uri-${chunkNo+1}.js`;
  writeText(name,`window.__AU=window.__AU||[];\n${body}\n`);
  chunkFiles.push(name);chunkNo++;chunk=[];chunkSize=0;
}
uriList.forEach((u,i)=>{chunk.push({i,u});chunkSize+=u.length;if(chunkSize>1.2e6)flush()});
flush();

// 5. 头像包
let headChunks=[],cur=[],curSize=0;
for(const k of Object.keys(headMap)){
  const line=`${JSON.stringify(k)}:window.__AU[${headMap[k]}]`;
  cur.push(line);curSize+=line.length;
  if(curSize>1.2e6){headChunks.push(cur);cur=[];curSize=0}
}
if(cur.length)headChunks.push(cur);
headChunks.forEach((lines,i)=>writeText(`photos/head-${i+1}.js`,`Object.assign(window.PLAYER_PHOTOS,{\n${lines.join(',\n')}\n});\n`));
writeText('front-office/player-photos.js','window.PLAYER_PHOTOS = window.PLAYER_PHOTOS || {};\n');

eraNames.forEach((era,i)=>{
  const lines=Object.keys(eraMap[era]).map(k=>`${JSON.stringify(k)}:window.__AU[${eraMap[era][k]}]`);
  writeText(`photos/era-${i+1}-${era}.js`,`window.ERA_PLAYER_PHOTOS[${JSON.stringify(era)}]={\n${lines.join(',\n')}\n};\n`);
});
writeText('front-office/era-player-photos.js','window.ERA_PLAYER_PHOTOS = window.ERA_PLAYER_PHOTOS || {};\n');
writeText('photos/teams.js',`window.TEAM_LOGOS={${Object.entries(teamMap).map(([k,v])=>JSON.stringify(k)+':window.__AU['+v+']').join(',')}};\n`);

// 6. 自由球员头像
let faText=readText('data/free-agents.js');
for(const p of Object.keys(faIdx)){
  faText=faText.split('"'+p+'"').join('window.__AU['+faIdx[p]+']');
  faText=faText.split("'"+p+"'").join('window.__AU['+faIdx[p]+']');
}
writeText('data/free-agents.js',faText);

// 7. HTML 内嵌开始页大图 + 队徽函数 + 脚本注入
let html=readText('index.html');
const heroURI=uriList[heroIdx];
html=html.split("url('assets/start/mynba-hero.webp')").join(`url('${heroURI}')`);
html=html.split('url("assets/start/mynba-hero.webp")').join(`url("${heroURI}")`);
html=html.split('assets/start/mynba-hero.webp').join(heroURI);
html=html.replace(/return 'assets\/teams\/' \+ encodeURIComponent\(abbr\) \+ '\.svg';/g,
  "return (window.TEAM_LOGOS && window.TEAM_LOGOS[abbr]) || ('assets/teams/' + encodeURIComponent(abbr) + '.svg');");

const uriTags=chunkFiles.map(f=>`<script src="${f}"></script>`).join('\n');
html=html.replace(/<script src="data\.js(?:\?[^"]*)?"><\/script>/,`${uriTags}\n<script src="data.js"></script>`);
const headTags=headChunks.map((_,i)=>`<script src="photos/head-${i+1}.js"></script>`).join('\n');
html=html.replace(/<script src="front-office\/player-photos\.js[^"]*"><\/script>/,
  `<script src="front-office/player-photos.js"></script>\n${headTags}`);
const eraTags=eraNames.map((e,i)=>`<script src="photos/era-${i+1}-${e}.js"></script>`).join('\n');
html=html.replace(/<script src="front-office\/era-player-photos\.js[^"]*"><\/script>/,
  `<script src="front-office/era-player-photos.js"></script>\n${eraTags}`);
const officeUiVer=(html.match(/office-league-ui\.js\?v=([^"&]+)/)||[])[1]||'20261204-ext2';
html=html.replace(/<script src="front-office\/office-league-ui\.js[^"]*"><\/script>/,
  `<script src="photos/teams.js"></script>\n<script src="front-office/office-league-ui.js?v=${officeUiVer}"></script>`);

// 8. 发布优化：内联样式/大脚本外置 + defer + 首屏骨架
const SPLASH_CSS=`
#boot-splash{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:radial-gradient(circle at 50% 38%,#0d201d 0,#050b0a 72%);color:#e9f7f2;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;transition:opacity .4s ease}
#boot-splash.boot-hide{opacity:0;pointer-events:none}
#boot-splash .bs-icon img{display:block;width:76px;height:76px;border-radius:20px;box-shadow:0 14px 38px rgba(0,0,0,.45),0 0 0 1px rgba(232,199,122,.22)}
#boot-splash .bs-logo{font-size:clamp(26px,8vw,42px);font-weight:800;letter-spacing:.04em;color:#fff;text-align:center;padding:0 20px;text-shadow:0 8px 34px rgba(0,229,184,.28)}
#boot-splash .bs-sub{font-size:12.5px;letter-spacing:4px;color:#6fe3c6;margin-top:-2px;text-align:center}
#boot-splash .bs-bar{width:180px;height:3px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:12px}
#boot-splash .bs-bar i{display:block;width:38%;height:100%;border-radius:3px;background:linear-gradient(90deg,#00e5b8,#7cf7d9);animation:bsRun 1.1s ease-in-out infinite}
#boot-splash .bs-tip{font-size:11.5px;color:#7f9c95;letter-spacing:1px}
@keyframes bsRun{0%{transform:translateX(-130%)}100%{transform:translateX(340%)}}
`;
const SPLASH_HTML=`<div id="boot-splash" role="status" aria-live="polite">
  <div class="bs-icon"><img src="assets/icon/app-icon-192.png?v=20261204-name2" alt=""></div>
  <div class="bs-logo">我的篮球经理王朝</div>
  <div class="bs-sub">MY BASKETBALL DYNASTY</div>
  <div class="bs-bar"><i></i></div>
  <div class="bs-tip">正在加载球队与球员数据…</div>
</div>`;

const styleMatch=html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/i);
if(styleMatch){
  writeText('app.css',styleMatch[1]+'\n'+SPLASH_CSS);
  html=html.replace(styleMatch[0],'<link rel="stylesheet" href="app.css">');
}
let appCode=null;
html=html.replace(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi,(m,code)=>{
  if(!appCode&&code.length>50000){appCode=code;return '<script src="app.js" defer></script>'}
  return m;
});
if(!appCode)throw new Error('inline app script not found');
const BOOT_TAIL=`
;(function(){
  var splash=document.getElementById('boot-splash');
  if(!splash)return;
  function hide(){splash.classList.add('boot-hide');setTimeout(function(){if(splash.parentNode)splash.parentNode.removeChild(splash)},420)}
  requestAnimationFrame(function(){requestAnimationFrame(hide)});
  setTimeout(hide,8000);
})();
`;
writeText('app.js',appCode+BOOT_TAIL);
html=html.replace(/<script\s+src="([^"]+)"([^>]*)><\/script>/gi,(m,src,attrs)=>{
  if(/\b(defer|async)\b/.test(attrs)||/type\s*=\s*"module"/.test(attrs))return m;
  return `<script src="${src}"${attrs} defer></script>`;
});
html=html.replace(/<body([^>]*)>/i,`<body$1>\n${SPLASH_HTML}`);
writeText('index.html',html);

// 9. 报告
let total=0,list=[];
(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);e.isDirectory()?walk(p):(total++,list.push([path.relative(DIST,p).replace(/\\/g,'/'),fs.statSync(p).size]))}})(DIST);
list.sort((a,b)=>b[1]-a[1]);
const indexSize=fs.statSync(path.join(DIST,'index.html')).size;
const appSize=fs.statSync(path.join(DIST,'app.js')).size;
const appCssSize=fs.statSync(path.join(DIST,'app.css')).size;
const outHtml=fs.readFileSync(path.join(DIST,'index.html'),'utf8');
const tags=[...outHtml.matchAll(/<script\s+src="([^"]+)"([^>]*)>/gi)];
const blocking=tags.filter(t=>!/\b(defer|async)\b/.test(t[2])&&!/type\s*=\s*"module"/.test(t[2]));
let blockingBytes=0;blocking.forEach(t=>{try{blockingBytes+=fs.statSync(path.join(DIST,t[1])).size}catch(e){}});
console.log('DIST files:',total,' total MB:',(list.reduce((s,x)=>s+x[1],0)/1048576).toFixed(2));
console.log('index.html KB:',(indexSize/1024).toFixed(0),' app.js KB:',(appSize/1024).toFixed(0),' app.css KB:',(appCssSize/1024).toFixed(0));
console.log('script tags:',tags.length,' blocking(non-defer):',blocking.length,' bytes:',(blockingBytes/1048576).toFixed(2),'MiB');
console.log('unique images:',uriList.length,' uri chunks:',chunkFiles.length,' head chunks:',headChunks.length);
console.log('top:');list.slice(0,8).forEach(x=>console.log(' ',x[0],(x[1]/1048576).toFixed(2)+'MB'));
