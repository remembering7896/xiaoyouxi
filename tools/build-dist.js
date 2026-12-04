const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const ROOT='E:\\BF\\NBA2K27文字版';
const DIST=path.join(ROOT,'dist');
const PACK=path.join(DIST,'photos');

function rmrf(p){if(fs.existsSync(p))fs.rmSync(p,{recursive:true,force:true})}
function mkdir(p){fs.mkdirSync(p,{recursive:true})}
function copy(rel){const s=path.join(ROOT,rel),d=path.join(DIST,rel);mkdir(path.dirname(d));fs.copyFileSync(s,d)}
function copyDir(src,dst,skip){
  if(skip && skip.has(path.resolve(src)))return;
  mkdir(dst);
  for(const e of fs.readdirSync(src,{withFileTypes:true})){
    const s=path.join(src,e.name),d=path.join(dst,e.name);
    if(e.isDirectory())copyDir(s,d,skip);
    else if(e.isFile())fs.copyFileSync(s,d);
  }
}
function readText(rel){return fs.readFileSync(path.join(ROOT,rel),'utf8')}
function writeText(rel,txt){const d=path.join(DIST,rel);mkdir(path.dirname(d));fs.writeFileSync(d,txt)}

const spriteDir=path.join(ROOT,'assets','players','sprites');
const spriteMap=path.join(ROOT,'photos','player-sprites.js');
if(!fs.existsSync(spriteDir)||!fs.existsSync(spriteMap)){
  console.log('player sprites missing, generating with tools/build-player-sprites.py ...');
  const r=spawnSync('python',[path.join(ROOT,'tools','build-player-sprites.py')],{stdio:'inherit'});
  if(r.status!==0)throw new Error('player sprite generation failed');
}

rmrf(DIST);mkdir(DIST);mkdir(PACK);

// 1. 原样拷贝脚本与样式。图片不再转 base64，直接走静态资源，浏览器按需加载/缓存。
const keep=['style.css','data.js','data/salary-data.js','player-potential.js','roster_2k27.js','draft-classes.js','player-names.js',
 'front-office/office-league.css','front-office/era-rosters.js','front-office/player-ages.js',
 'badges.js','ad-gate.js','vatask.js','engine.js','lz-string.min.js','league.js','bc3d.js',
 'front-office/office-model.js','front-office/office-league-bridge.js','front-office/office-league-ui.js',
 'front-office/player-photos.js','front-office/era-player-photos.js','data/free-agents.js',
 'photos/player-sprites.js','manifest.webmanifest'];
keep.forEach(copy);
['assets/audio/ui-click.wav','assets/audio/nobodys-holding-us-down.m4a','assets/audio/neon-skyline.m4a',
 'assets/icon/app-icon-32.png','assets/icon/app-icon-180.png','assets/icon/app-icon-192.png','assets/icon/app-icon-512.png'].forEach(copy);

// 2. 拷贝静态资源；球员头像走 52 张精灵图，不再把 1,295 张单图塞进上传包。
const skipAssets=new Set([
  path.resolve(ROOT,'assets','players','head'),
  path.resolve(ROOT,'assets','players','era')
]);
copyDir(path.join(ROOT,'assets'),path.join(DIST,'assets'),skipAssets);

// 3. 生成队徽路径映射，替代原来的 base64 索引。
const teamDir=path.join(ROOT,'assets','teams');
const teamMap={};
for(const f of fs.readdirSync(teamDir)){
  const ext=path.extname(f),abbr=path.basename(f,ext);
  if(!/^[A-Z0-9]{2,4}$/.test(abbr))continue;
  teamMap[abbr]='assets/teams/'+encodeURIComponent(f);
}
writeText('photos/teams.js',`window.TEAM_LOGOS=${JSON.stringify(teamMap)};\n`);

// 4. 入口 HTML：保留 hero 静态路径；把队徽函数指向路径映射；注入 teams.js 与 app.js。
let html=readText('index.html');
html=html.replace(/return 'assets\/teams\/' \+ encodeURIComponent\(abbr\) \+ '\.svg';/g,
  "return (window.TEAM_LOGOS && window.TEAM_LOGOS[abbr]) || ('assets/teams/' + encodeURIComponent(abbr) + '.svg');");

const officeUiVer=(html.match(/office-league-ui\.js\?v=([^"&]+)/)||[])[1]||'20261204-ext2';
html=html.replace(/<script src="front-office\/office-league-ui\.js[^"]*"><\/script>/,
  `<script src="photos/teams.js"></script>\n<script src="photos/player-sprites.js"></script>\n<script src="front-office/office-league-ui.js?v=${officeUiVer}"></script>`);

// 5. 发布优化：样式/大脚本外置 + defer + 首屏骨架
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
  if(!appCode&&code.length>50000){appCode=code;return '<script src="app.js?v=20261204-zh8" defer></script>'}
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
writeText('league.html',html);

// 6. 报告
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
console.log('team logos:',Object.keys(teamMap).length,' player sprite sheets:',fs.readdirSync(path.join(DIST,'assets','players','sprites')).length);
console.log('top:');list.slice(0,8).forEach(x=>console.log(' ',x[0],(x[1]/1048576).toFixed(2)+'MB'));
