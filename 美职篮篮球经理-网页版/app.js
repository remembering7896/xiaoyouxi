
(function(){
  const D = window.GAME_DATA, E = window.NBAEngine, LG = window.NBALeague;
  E.setData(D); LG.setData(D);
  const $ = id => document.getElementById(id);
  const COLORS = {
    ATL:'#E03A3E', BOS:'#007A33', BKN:'#4b4b4b', CHA:'#1D1160', CHI:'#CE1141',
    CLE:'#860038', DAL:'#00538C', DEN:'#0E2240', DET:'#C8102E', GSW:'#1D428A',
    HOU:'#CE1141', IND:'#002D62', LAC:'#C8102E', LAL:'#552583', MEM:'#5D76A9',
    MIA:'#98002E', MIL:'#00471B', MIN:'#0C2340', NOP:'#85714D', NYK:'#006BB6',
    OKC:'#007AC1', ORL:'#0077C0', PHI:'#006BB6', PHX:'#1D1160', POR:'#E03A3E',
    SAC:'#5A2D81', SAS:'#9EA2A2', TOR:'#CE1141', UTA:'#002B5C', WAS:'#C4CED4'
  };
  const ORD = ['一','二','三','四','五','六','七','八','九','十'];
  function teamLogoSrc(abbr){
    return (window.TEAM_LOGOS && window.TEAM_LOGOS[abbr]) || ('assets/teams/' + encodeURIComponent(abbr) + '.svg');
  }
  function teamLogoFallbackSrc(abbr){
    const c = teamColorOf(abbr);
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><circle cx='20' cy='20' r='19' fill='${c}'/><circle cx='20' cy='20' r='16' fill='none' stroke='rgba(255,255,255,.45)' stroke-width='1'/><text x='20' y='25' text-anchor='middle' font-family='Arial,Helvetica,sans-serif' font-size='14' font-weight='700' fill='#fff'>${abbr}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function teamLogoTag(abbr, cls){
    if(!abbr || abbr === '待定' || abbr === 'TBD') return '';
    return `<img class="${cls || 'team-logo'}" src="${teamLogoSrc(abbr)}" data-fallback="${teamLogoFallbackSrc(abbr)}" alt="" loading="lazy" onerror="this.onerror=null;this.src=this.dataset.fallback">`;
  }
  function teamColorOf(abbr){
    return COLORS[abbr] || '#7e8a9c';
  }
  function teamTintStyle(abbr, alpha){
    const c = teamColorOf(abbr).replace('#','');
    return `--tc:${teamColorOf(abbr)};--tc-soft:#${c}${alpha || '26'}`;
  }
  /* 30 队紧凑主题：主色、辅色、强调色、纹理编号。只存字符串，不增加图片或字体。 */
  const TEAM_THEMES = {
    ATL:'e03a3e,26282a,c1d32f,2', BOS:'007a33,ba9653,ffffff,0', BKN:'5b5b5b,111111,e8e8e8,4',
    CHA:'1d1160,00788c,a1a1a1,4', CHI:'ce1141,000000,ffffff,1', CLE:'860038,fdbb30,041e42,2',
    DAL:'00538c,b8c4ca,002b5e,5', DEN:'0e2240,fec524,8b2131,2', DET:'c8102e,1d42ba,bec0c2,2',
    GSW:'1d428a,ffc72c,ffffff,2', HOU:'ce1141,000000,c4ced4,1', IND:'002d62,fdbb30,bec0c2,1',
    LAC:'c8102e,1d428a,bec0c2,1', LAL:'552583,fdb927,ffffff,3', MEM:'5d76a9,12173f,f5b112,4',
    MIA:'98002e,f9a01b,000000,3', MIL:'00471b,eee1c6,0077c0,2', MIN:'0c2340,236192,78be20,1',
    NOP:'0c2340,85714d,e31837,1', NYK:'006bb6,f58426,bec0c2,0', OKC:'007ac1,ef3b24,fdbb30,4',
    ORL:'0077c0,c4ced4,000000,1', PHI:'006bb6,ed174c,ffffff,2', PHX:'e56020,1d1160,63727a,3',
    POR:'e03a3e,000000,ffffff,2', SAC:'5a2d81,63727a,ffffff,3', SAS:'6f7a7d,000000,d9e2e4,0',
    TOR:'ce1141,000000,b4975a,4', UTA:'002b5c,f9a01b,ffffff,2', WAS:'002b5c,e31837,c4ced4,5'
  };
  const ERA_THEME_OVERRIDES = {
    magic1983:{BKN:'c8102e,002b5c,ffffff,2',OKC:'00653a,ffc72c,ffffff,0',SAC:'5a2d81,007ac1,ffffff,3',WAS:'c8102e,002b5c,ffffff,5'},
    jordan1991:{BKN:'c8102e,002b5c,ffffff,2',OKC:'00653a,ffc72c,ffffff,0',SAC:'5a2d81,007ac1,ffffff,3',WAS:'c8102e,002b5c,ffffff,5'},
    kobe2002:{BKN:'002b5c,c8102e,ffffff,4',MEM:'00b2a9,0c2340,ffffff,4',NOP:'00778b,5a2d81,ffffff,1',OKC:'00653a,ffc72c,ffffff,0',WAS:'002b5c,c8102e,c4ced4,5'},
    lebron2012:{NOP:'00778b,5a2d81,ffffff,1',MEM:'5d76a9,12173f,f5b112,4'},
    curry2016:{NOP:'0c2340,85714d,e31837,1',MEM:'5d76a9,12173f,f5b112,4'}
  };
  function themeTuple(abbr, era){
    const over = (ERA_THEME_OVERRIDES[era] || {})[abbr];
    return String(over || TEAM_THEMES[abbr] || '7e8a9c,2a3444,ffffff,0').split(',');
  }
  function themeRgba(hex, alpha){
    const h = String(hex || '7e8a9c').replace('#','');
    const full = h.length === 3 ? h.replace(/(.)/g,'$1$1') : h;
    const n = parseInt(full, 16) || 0;
    return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${alpha})`;
  }
  function applyTeamTheme(abbr){
    if(!abbr || !document.body) return;
    const t = themeTuple(abbr, S && S.era);
    const r = document.documentElement.style;
    r.setProperty('--team','#'+t[0]);
    r.setProperty('--team-2','#'+t[1]);
    r.setProperty('--team-3','#'+t[2]);
    r.setProperty('--team-soft',themeRgba(t[0],.12));
    r.setProperty('--team-soft2',themeRgba(t[1],.065));
    document.body.dataset.team = abbr;
    document.body.dataset.tpat = t[3];
    const mark = $('topbarMark');
    if(mark){ mark.src = teamLogoSrc(abbr); mark.style.display = ''; }
  }
  let S = null, pick = null, conf = 'E', leadKey = 'pts';
  // 浏览器验收钩子：只在带 qa 参数时暴露，不影响正常游戏。
  if(/[?&]qa=/.test(location.search)){
    window.__NBA_QA__ = {
      get state(){ return S; },
      renderHub: function(){ renderHub(); },
      renderPo: function(){ renderPo(); },
      gameBest: gameBest,
      showPoGame: function(opts){ showPoGame(opts); },
      openRetirementPanel: function(){ openRetirementPanel(); },
      resolveRetirements: function(){ return LG.resolveRetirements(S); },
      afterSimStep: function(preDay, cb){ return afterSimStep(preDay, cb); },
      maybePromptSeasonEnd: maybePromptSeasonEnd,
      poEliminationRisk: poEliminationRisk,
      simulatePoRound: simulatePoRound
    };
  }
  /* ---------- 横向滑动增强：不必找滚动条，直接在区域内左右拖 ---------- */
  (function(){
    let hs = null, suppressClick = false, resetTimer = 0;
    function findScroller(node){
      for(let n = node; n && n.nodeType === 1 && n !== document.body; n = n.parentElement){
        const cs = getComputedStyle(n);
        if((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 4) return n;
      }
      return null;
    }
    function isFormEl(t){
      return !!(t && t.closest && t.closest('input,textarea,select,canvas,[contenteditable="true"],.fa-sal-wrap'));
    }
    document.addEventListener('touchstart', e=>{
      suppressClick = false;
      clearTimeout(resetTimer);
      if(e.touches.length !== 1){ hs = null; return; }
      const t = e.touches[0];
      const el = findScroller(e.target);
      if(!el || isFormEl(e.target)){ hs = null; return; }
      el.classList.add('hs-x');
      hs = { el, x:t.clientX, y:t.clientY, left:el.scrollLeft, startLeft:el.scrollLeft,
             moved:false, engaged:false, still:0, lastX:t.clientX, lastT:performance.now(), v:0 };
    }, {passive:true});
    document.addEventListener('touchmove', e=>{
      if(!hs) return;
      if(e.touches.length !== 1){ hs = null; return; }
      const t = e.touches[0];
      const dx = t.clientX - hs.x, dy = t.clientY - hs.y;
      if(!hs.engaged){
        if(Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if(Math.abs(dx) <= Math.abs(dy) * 1.2){ hs = null; return; }   // 纵向手势让页面滚
        if(Math.abs(hs.el.scrollLeft - hs.startLeft) > 1){ hs = null; return; } // 原生已经在滚，别抢
        hs.still++;
        if(hs.still < 2) return;
        hs.engaged = true;
      }
      const now = performance.now();
      if(now > hs.lastT){ hs.v = (t.clientX - hs.lastX) / (now - hs.lastT); hs.lastT = now; hs.lastX = t.clientX; }
      hs.moved = true;
      hs.el.scrollLeft = hs.left - dx;
      if(e.cancelable) e.preventDefault();
    }, {passive:false});
    document.addEventListener('touchend', ()=>{
      if(!hs) return;
      if(hs.moved){
        suppressClick = true;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(()=>{ suppressClick = false; }, 350);
      }
      if(hs.engaged && Math.abs(hs.v) > 0.2){
        let v = Math.max(-3, Math.min(3, hs.v)), el = hs.el;
        const step = ()=>{
          if(!el.isConnected) return;
          el.scrollLeft -= v * 16;
          v *= 0.92;
          if(Math.abs(v) > 0.06) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
      hs = null;
    }, {passive:true});
    document.addEventListener('touchcancel', ()=>{
      if(hs && hs.moved){
        suppressClick = true;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(()=>{ suppressClick = false; }, 350);
      }
      hs = null;
    }, {passive:true});
    document.addEventListener('click', e=>{
      if(!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  })();
  /* ---------- 全局按钮点击音 ---------- */
  (function(){
    const audio = $('uiClickAudio');
    if(!audio) return;
    audio.volume = 0.32;
    let lastAt = 0;
    function play(){
      const now = performance.now();
      if(now - lastAt < 45) return;
      lastAt = now;
      try {
        audio.pause();
        audio.currentTime = 0;
        const p = audio.play();
        if(p && p.catch) p.catch(()=>{});
      } catch(e) {}
    }
    function trigger(target){
      if(!target || !target.closest) return;
      const el = target.closest('button, summary, [role="button"], .tcard, .era-card');
      if(!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      play();
    }
    document.addEventListener('pointerdown', e => trigger(e.target), true);
    document.addEventListener('click', e => { if(e.detail === 0) trigger(e.target); }, true);
  })();
  /* ---------- 顶部背景音乐 ---------- */
  const BGM_TRACKS = [
    { src: 'assets/audio/nobodys-holding-us-down.m4a', title: "Nobody's Holding Us Down" },
    { src: 'assets/audio/neon-skyline.m4a', title: 'Neon Skyline' }
  ];
  const BGM_ICON_PATHS = {
    prev: 'M6 5h2v14H6zM19 5v14L9 12z',
    next: 'M16 5h2v14h-2zM5 5v14l10-7z',
    pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
    play: 'M8 5v14l11-7z'
  };
  const BGM_ICON_NODES = {};
  function bgmIcon(kind){
    if(!BGM_ICON_NODES[kind]){
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', BGM_ICON_PATHS[kind] || BGM_ICON_PATHS.play);
      svg.appendChild(path);
      BGM_ICON_NODES[kind] = svg;
    }
    return BGM_ICON_NODES[kind].cloneNode(true);
  }
  let bgmIndex = 0, bgmUserPaused = false, bgmReady = false, bgmGestureArmed = false, bgmMutedFallback = false, bgmAutoPaused = false, bgmFirstGestureArmed = false, bgmInteracted = false;
  function bgmEl(){ return $('bgmAudio'); }
  function bgmTrack(){ return BGM_TRACKS[bgmIndex] || BGM_TRACKS[0]; }
  function bgmSync(){
    const audio = bgmEl();
    if(!audio) return;
    const playing = !audio.paused && !audio.ended;
    ['bgmToggle','startBgmToggle'].forEach(id=>{
      const btn = $(id);
      if(!btn) return;
      btn.replaceChildren(bgmIcon(playing ? 'pause' : 'play'));
      btn.title = playing ? '暂停背景音乐' : '播放背景音乐';
      btn.setAttribute('aria-label', btn.title);
    });
    ['bgmPlayer','startBgmPlayer'].forEach(id=>{
      const player = $(id);
      if(player) player.classList.toggle('playing', playing);
    });
    ['bgmName','startBgmName'].forEach(id=>{
      const name = $(id);
      if(name) name.textContent = bgmTrack().title;
    });
  }
  function bgmLoad(autoplay){
    const audio = bgmEl();
    if(!audio) return;
    bgmReady = true;
    audio.loop = false;
    audio.volume = 0.30;
    // 首屏不预载音频；首次交互/用户点播放后再让浏览器拉流，避免 4MB 级音频阻塞打开。
    audio.preload = 'none';
    audio.src = bgmTrack().src;
    bgmSync();
    if(autoplay) bgmTryPlay();
  }
  function bgmPrimeOnFirstGesture(){
    if(bgmInteracted) return;
    if(bgmFirstGestureArmed) return;
    bgmFirstGestureArmed = true;
    const evs = ['pointerdown','keydown','touchstart'];
    const start = (e)=>{
      bgmInteracted = true;
      bgmFirstGestureArmed = false;
      evs.forEach(ev=>document.removeEventListener(ev, start, true));
      // 播放器自身的按钮交给 onclick 处理，避免首次点播放键时“先播再暂停”。
      if(e && e.target && e.target.closest && e.target.closest('#bgmToggle,#startBgmToggle,#bgmPrev,#startBgmPrev,#bgmNext,#startBgmNext')) return;
      if(!bgmUserPaused) bgmTryPlay();
    };
    evs.forEach(ev=>document.addEventListener(ev, start, {capture:true}));
  }
  function bgmArmGesture(){
    if(bgmGestureArmed) return;
    bgmGestureArmed = true;
    const evs = ['pointerdown','keydown','touchstart'];
    const retry = ()=>{
      bgmGestureArmed = false;
      evs.forEach(ev=>document.removeEventListener(ev, retry, true));
      if(bgmMutedFallback){
        bgmMutedFallback = false;
        const audio = bgmEl();
        if(audio){ audio.muted = false; bgmSync(); }
      }
      if(!bgmUserPaused && bgmEl() && bgmEl().paused) bgmTryPlay();
    };
    evs.forEach(ev=>document.addEventListener(ev, retry, {capture:true}));
  }
  function bgmTryPlay(){
    const audio = bgmEl();
    if(!audio || bgmUserPaused) return;
    if(!bgmReady) bgmLoad(false);
    const p = audio.play();
    if(p && p.catch) p.catch(()=>{
      bgmSync();
      // 浏览器拦截有声自动播放：先静音起播占位，首次任意点击/按键后解除静音
      if(!bgmMutedFallback){
        bgmMutedFallback = true;
        audio.muted = true;
        const mp = audio.play();
        if(mp && mp.catch) mp.catch(()=>{ bgmMutedFallback = false; audio.muted = false; });
      }
      bgmArmGesture();
    });
  }
  function bgmTogglePlay(){
    const audio = bgmEl();
    if(!audio) return;
    bgmAutoPaused = false;
    bgmInteracted = true;
    if(audio.paused){
      bgmUserPaused = false;
      bgmMutedFallback = false;
      audio.muted = false;
      if(!audio.src) bgmLoad(false);
      audio.preload = 'auto';
      const p = audio.play();
      if(p && p.catch) p.catch(()=>bgmSync());
    } else {
      bgmUserPaused = true;
      audio.pause();
    }
    bgmSync();
  }
  function bgmStep(dir){
    if(!BGM_TRACKS.length) return;
    bgmIndex = (bgmIndex + dir + BGM_TRACKS.length) % BGM_TRACKS.length;
    bgmUserPaused = false;
    bgmAutoPaused = false;
    bgmInteracted = true;
    const audio = bgmEl();
    if(!audio) return;
    audio.preload = 'auto';
    audio.src = bgmTrack().src;
    try { audio.currentTime = 0; } catch(e) {}
    const p = audio.play();
    if(p && p.catch) p.catch(()=>{});
    bgmSync();
  }
  if($('bgmPrev')) $('bgmPrev').onclick = ()=>bgmStep(-1);
  if($('bgmToggle')) $('bgmToggle').onclick = bgmTogglePlay;
  if($('bgmNext')) $('bgmNext').onclick = ()=>bgmStep(1);
  if($('startBgmPrev')) $('startBgmPrev').onclick = ()=>bgmStep(-1);
  if($('startBgmToggle')) $('startBgmToggle').onclick = bgmTogglePlay;
  if($('startBgmNext')) $('startBgmNext').onclick = ()=>bgmStep(1);
  if(bgmEl()){
    ['play','pause','ended','loadedmetadata'].forEach(ev=>bgmEl().addEventListener(ev, bgmSync));
    // 列表循环：一首播完自动切下一首，最后一首播完回到第一首
    bgmEl().addEventListener('ended', ()=>{ if(!bgmUserPaused) bgmStep(1); });
    // 音频有 4MB 级文件，首屏只登记首次交互，不设置 src、不 load，避免阻塞打开。
    bgmPrimeOnFirstGesture();
  }
  // 最小化/切后台时暂停 BGM，回到前台且用户未手动暂停则续播
  function bgmPauseForHide(){
    const audio = bgmEl();
    if(!audio || audio.paused) return;
    bgmAutoPaused = true;
    audio.pause();
    bgmSync();
  }
  function bgmResumeFromHide(){
    if(!bgmAutoPaused) return;
    bgmAutoPaused = false;
    if(bgmUserPaused) return;
    bgmTryPlay();
  }
  document.addEventListener('visibilitychange', ()=>{
    if(document.hidden) bgmPauseForHide(); else bgmResumeFromHide();
  });
  window.addEventListener('pagehide', bgmPauseForHide);
  window.addEventListener('pageshow', bgmResumeFromHide);
  let demoMode = false;
  let unsaved = false;
  const AUTOSAVE_CLOSE_KEY = 'nba_league_autosave_on_close_v2';
  function autoSaveCloseOn(){
    try { return localStorage.getItem(AUTOSAVE_CLOSE_KEY) !== '0'; }
    catch(e){ return true; }
  }
  function setAutoSaveClose(on){
    try { localStorage.setItem(AUTOSAVE_CLOSE_KEY, on ? '1' : '0'); } catch(e){}
  }
  // 只有显式保存（选择槽位 / 开启关闭自动保存）才写 localStorage；
  // 普通操作里的 saveGame() 只标记未保存，避免覆盖用户刚选好的槽位。
  function saveGame(slotId, force){
    if(demoMode || !S) return false;
    if(!force && !slotId){ unsaved = true; return false; }
    const ok = LG.save(S, slotId);
    if(ok) unsaved = false;
    return ok;
  }
  function flushAutoSaveOnClose(){
    if(!autoSaveCloseOn() || demoMode || !S) return false;
    const ok = saveGame(null, true);
    if(ok && hupuCloudApi()){
      cloudPush(S).catch(()=>{});
    }
    return ok;
  }

  /* ---------------- 虎扑云存档 / 社区 ----------------
   * 云存档只保存“可恢复的最小快照”：完整联盟 state 经 LZString 压缩后
   * 包进一个带版本和元信息的信封，写入 ColorboxAI.cloudSave 的 slot 1。
   * 本地 localStorage 存档仍是主存档；云端恢复只新建本地槽，不覆盖旧档。 */
  const HUPU_CLOUD_SLOT = 1;
  const HUPU_CLOUD_LIMIT = 2 * 1024 * 1024;
  const HupuCloud = {
    available: false, checked: false, loading: false, busy: false,
    snapshot: null, meta: null, error: ''
  };
  function hupuCloudApi(){
    const ai = window.ColorboxAI;
    const cs = ai && ai.cloudSave;
    return cs && typeof cs.save === 'function' && typeof cs.load === 'function' ? cs : null;
  }
  function hupuBbsApi(){
    const ai = window.ColorboxAI;
    return ai && ai.request && ai.request.bbs ? ai.request.bbs : null;
  }
  function cloudByteLength(str){
    try { return new TextEncoder().encode(String(str)).length; }
    catch(e){
      try { return unescape(encodeURIComponent(String(str))).length; }
      catch(e2){ return String(str).length; }
    }
  }
  function cloudEncodeState(state){
    try {
      if(LG && typeof LG.encodeSave === 'function') return LG.encodeSave(state);
    } catch(e){}
    let raw;
    try { raw = JSON.stringify(state); } catch(e){ return null; }
    try {
      if(typeof LZString !== 'undefined' && LZString.compressToUTF16){
        const packed = LZString.compressToUTF16(raw);
        if(packed && packed.length < raw.length) return 'lz1:' + packed;
      }
    } catch(e){}
    return raw;
  }
  function cloudDecodeState(payload){
    try {
      if(LG && typeof LG.decodeSave === 'function') return LG.decodeSave(payload);
    } catch(e){}
    if(typeof payload !== 'string') return null;
    if(payload.indexOf('lz1:') === 0 && typeof LZString !== 'undefined' && LZString.decompressFromUTF16){
      try { return LZString.decompressFromUTF16(payload.slice(4)) || null; } catch(e){ return null; }
    }
    return payload;
  }
  function cloudMetaFromState(state, updatedAt){
    let t = {}, era = {}, season = '';
    try { t = (state && state.teams && state.teams[state.user]) || {}; } catch(e){}
    try { era = (LG && LG.eraOf) ? (LG.eraOf(state) || {}) : {}; } catch(e){}
    try { season = (LG && LG.seasonLabel) ? (LG.seasonLabel(state) || '') : ''; } catch(e){}
    const team = String((t.city || '') + (t.cn || (state && state.user) || '')).trim() || ((state && state.user) || '存档');
    return {
      user: (state && state.user) || '',
      team: team,
      abbr: (state && state.user) || '',
      eraLabel: era.label || '',
      eraYears: era.years || '',
      seasonLabel: season,
      w: t.w || 0,
      l: t.l || 0,
      day: (state && state.day) || 0,
      phase: (state && state.phase) || 'regular',
      title: team + (season ? ' · ' + season : ''),
      updatedAt: updatedAt || Date.now()
    };
  }
  function parseCloudData(raw){
    if(typeof raw !== 'string' || !raw.trim()) return null;
    let env = null;
    try { env = JSON.parse(raw); } catch(e){ env = null; }
    let payload = raw;
    let meta = null;
    let updatedAt = 0;
    if(env && env.v === 1 && typeof env.payload === 'string'){
      payload = env.payload;
      meta = env.meta || null;
      updatedAt = env.updatedAt || 0;
    }
    const plain = cloudDecodeState(payload);
    if(!plain) return null;
    let state = null;
    try { state = JSON.parse(plain); } catch(e){ return null; }
    if(!state || !state.sched || !state.teams) return null;
    if(!meta) meta = cloudMetaFromState(state, updatedAt);
    if(!updatedAt && meta.updatedAt) updatedAt = meta.updatedAt;
    return { state: state, meta: meta, updatedAt: updatedAt || Date.now() };
  }
  function cloudTimeText(ts){
    if(!ts) return '';
    const d = new Date(ts);
    if(isNaN(d.getTime())) return '';
    const now = new Date();
    const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return sameDay ? ('今天 ' + hm) : ((d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hm);
  }
  function renderCloudUI(){
    const api = hupuCloudApi();
    HupuCloud.available = !!api;
    let stateText = '仅虎扑 App 内可用';
    let metaText = '用虎扑 App 打开后可跨设备恢复';
    let canRestore = false;
    if(api){
      if(HupuCloud.loading){ stateText = '正在检查云端存档…'; metaText = '请稍候'; }
      else if(HupuCloud.error){ stateText = HupuCloud.error; metaText = '本地存档不受影响'; }
      else if(HupuCloud.meta){
        const m = HupuCloud.meta;
        const ts = m.updatedAt || (HupuCloud.snapshot && HupuCloud.snapshot.updatedAt);
        const t = cloudTimeText(ts);
        stateText = '云端有存档' + (t ? ' · ' + t : '');
        metaText = (m.team || '存档') + (m.seasonLabel ? ' · ' + m.seasonLabel : '') + ' · ' + (m.w || 0) + '-' + (m.l || 0);
      } else { stateText = '暂无云存档'; metaText = '保存或上传后可跨设备恢复'; }
      canRestore = !HupuCloud.loading;
    }
    document.querySelectorAll('[data-cloud-state]').forEach(el=>{ el.textContent = stateText; });
    document.querySelectorAll('[data-cloud-meta]').forEach(el=>{ el.textContent = metaText; });
    document.querySelectorAll('[data-cloud-action="restore"]').forEach(b=>{ b.disabled = !canRestore || HupuCloud.busy; });
    document.querySelectorAll('[data-cloud-action="upload"]').forEach(b=>{ b.disabled = !api || !S || demoMode || HupuCloud.busy; });
  }
  async function cloudInit(){
    if(HupuCloud.checked || HupuCloud.loading) return HupuCloud.snapshot;
    const api = hupuCloudApi();
    if(!api){ HupuCloud.available = false; HupuCloud.checked = true; renderCloudUI(); return null; }
    HupuCloud.available = true;
    HupuCloud.loading = true;
    HupuCloud.error = '';
    HupuCloud.meta = null;
    HupuCloud.snapshot = null;
    renderCloudUI();
    try {
      const res = await api.load({ slot: HUPU_CLOUD_SLOT });
      if(res && res.code === 200){
        if(typeof res.data === 'string' && res.data.trim()){
          const parsed = parseCloudData(res.data);
          if(parsed){
            HupuCloud.snapshot = { state: null, meta: parsed.meta, updatedAt: parsed.updatedAt };
            HupuCloud.meta = parsed.meta;
          }
          else HupuCloud.error = '云存档格式无法识别';
        }
      } else if(res && res.code === 401){
        HupuCloud.error = '请先登录后使用云存档';
      } else {
        HupuCloud.error = (res && res.message) || '云存档读取失败';
      }
    } catch(e){
      HupuCloud.error = '云存档读取失败';
    }
    HupuCloud.loading = false;
    HupuCloud.checked = true;
    renderCloudUI();
    return HupuCloud.snapshot;
  }
  function ensureCloudStatus(){
    if(HupuCloud.loading) return;
    if(!HupuCloud.checked){ cloudInit(); return; }
    if(!HupuCloud.available && hupuCloudApi()){
      HupuCloud.checked = false;
      cloudInit();
    }
  }
  async function cloudPush(state){
    const api = hupuCloudApi();
    if(!api) return { ok: false, message: '仅虎扑 App 内可用' };
    if(!state) return { ok: false, message: '当前没有可上传的联盟' };
    let payload = null;
    try { payload = cloudEncodeState(state); } catch(e){ return { ok: false, message: '存档序列化失败' }; }
    if(!payload) return { ok: false, message: '存档序列化失败' };
    const meta = cloudMetaFromState(state, Date.now());
    const value = JSON.stringify({ v: 1, app: 'nba2k27-text', updatedAt: meta.updatedAt, meta: meta, payload: payload });
    if(cloudByteLength(value) > HUPU_CLOUD_LIMIT) return { ok: false, message: '存档超过 2MB，无法上传云端' };
    try {
      const res = await api.save({ slot: HUPU_CLOUD_SLOT, value: value });
      if(res && res.code === 200){
        HupuCloud.available = true;
        HupuCloud.checked = true;
        HupuCloud.error = '';
        HupuCloud.snapshot = { state: null, meta: meta, updatedAt: meta.updatedAt };
        HupuCloud.meta = meta;
        renderCloudUI();
        return { ok: true };
      }
      const msg = (res && res.code === 401) ? '请先登录后使用云存档' : ((res && res.message) || '云存档保存失败');
      return { ok: false, message: msg };
    } catch(e){
      return { ok: false, message: '云存档保存失败' };
    }
  }
  async function cloudRestoreNow(){
    const api = hupuCloudApi();
    if(!api) return { ok: false, message: '仅虎扑 App 内可用' };
    let res = null;
    try { res = await api.load({ slot: HUPU_CLOUD_SLOT }); }
    catch(e){ return { ok: false, message: '云存档读取失败' }; }
    if(!res || res.code !== 200){
      const msg = (res && res.code === 401) ? '请先登录后使用云存档' : ((res && res.message) || '云存档读取失败');
      return { ok: false, message: msg };
    }
    if(typeof res.data !== 'string' || !res.data.trim()) return { ok: false, message: '云端暂无存档' };
    const parsed = parseCloudData(res.data);
    if(!parsed) return { ok: false, message: '云存档格式无法识别' };
    let state = parsed.state;
    try { if(LG && LG.migrate) state = LG.migrate(state); } catch(e){}
    let meta = null;
    try { meta = LG.createSlot(state); } catch(e){ meta = null; }
    if(!meta) return { ok: false, message: '云端存档写入本地失败' };
    const cloudMeta = parsed.meta || cloudMetaFromState(state, Date.now());
    HupuCloud.snapshot = { state: null, meta: cloudMeta, updatedAt: cloudMeta.updatedAt || Date.now() };
    HupuCloud.meta = cloudMeta;
    HupuCloud.error = '';
    renderCloudUI();
    return { ok: true, meta: meta };
  }
  async function cloudUploadCurrent(){
    if(demoMode) return toast('演示模式不写存档');
    if(!S) return toast('当前没有可上传的联盟');
    if(HupuCloud.busy) return;
    HupuCloud.busy = true;
    renderCloudUI();
    let r;
    try { r = await cloudPush(S); }
    catch(e){ r = { ok: false, message: '云存档上传失败' }; }
    HupuCloud.busy = false;
    renderCloudUI();
    toast(r.ok ? '已上传云存档' : r.message);
  }
  async function cloudRestoreToLocal(){
    if(HupuCloud.busy) return;
    const ok = await uiConfirm({
      title: '从云端恢复？',
      message: '会新建一个本地存档槽，不会覆盖现有存档；当前未保存的进度不会自动保存。',
      okText: '恢复存档'
    });
    if(!ok) return;
    HupuCloud.busy = true;
    renderCloudUI();
    let r;
    try { r = await cloudRestoreNow(); }
    catch(e){ r = { ok: false, message: '云存档读取失败' }; }
    HupuCloud.busy = false;
    renderCloudUI();
    if(r.ok){
      closeSavePanel();
      closeSaveSlotPanel();
      if(loadCareer(r.meta.id)) toast('已从云端恢复 · ' + (r.meta.title || ''));
    } else toast(r.message);
  }

  /* ---------------- 虎扑社区：发帖 / 回帖 ---------------- */
  function hupuTeamName(abbr){
    try { return (LG && LG.teamName) ? (LG.teamName(abbr) || abbr) : (abbr || '对手'); }
    catch(e){ return abbr || '对手'; }
  }
  function hupuLastUserGame(){
    if(!S || !Array.isArray(S.sched)) return null;
    const games = S.sched.filter(g => g && g.done && (g.h === S.user || g.a === S.user));
    games.sort((a, b) => (b.d || 0) - (a.d || 0));
    return games[0] || null;
  }
  function hupuPostDraft(){
    const t = (S && S.teams && S.teams[S.user]) || {};
    const team = String((t.city || '') + (t.cn || S.user || '')).trim() || '我的球队';
    let era = {}, season = '';
    try { era = (LG && LG.eraOf) ? (LG.eraOf(S) || {}) : {}; } catch(e){}
    try { season = (LG && LG.seasonLabel) ? (LG.seasonLabel(S) || '') : ''; } catch(e){}
    const record = (t.w || 0) + '胜' + (t.l || 0) + '负';
    const eraText = [era.label, era.years].filter(Boolean).join(' ');
    let content = '我在《篮球经理王朝》带队征战' + (eraText || '') + '，';
    content += (season && season !== era.years ? season + '目前' : '目前') + record + '。';
    const g = hupuLastUserGame();
    if(g && typeof g.hs === 'number' && typeof g.as === 'number'){
      const home = g.h === S.user;
      const my = home ? g.hs : g.as;
      const opp = home ? g.as : g.hs;
      const oppAbbr = home ? g.a : g.h;
      content += '\n最近一场：' + team + ' ' + my + '-' + opp + ' ' + (my > opp ? '战胜' : '惜败') + ' ' + hupuTeamName(oppAbbr) + '。';
    }
    let stars = [];
    try {
      stars = (S.players || []).filter(p => p && p.t === S.user)
        .sort((a, b) => (b.o || 0) - (a.o || 0))
        .slice(0, 3)
        .map(p => p.n + '(' + p.o + ')');
    } catch(e){}
    if(stars.length) content += '\n核心阵容：' + stars.join('、') + '。';
    content += '\n来虎扑记录一下这个赛季，欢迎 JRs 交流建队思路。';
    const title = ('【篮球经理王朝】' + team + ' ' + season + ' ' + record).replace(/\s+/g, ' ').trim();
    return { title: title.slice(0, 45), content: content };
  }
  function closeHupuPanel(){
    const p = $('hupuPanel');
    if(p) p.classList.add('hidden');
  }
  function renderHupuPanel(){
    const api = hupuBbsApi();
    const postOk = !!(api && typeof api.openPostEditor === 'function');
    const replyOk = !!(api && typeof api.replyPost === 'function');
    if($('hupuPostBtn')) $('hupuPostBtn').disabled = !postOk;
    if($('hupuReplyBtn')) $('hupuReplyBtn').disabled = !replyOk;
    if($('hupuSub')) $('hupuSub').textContent = (postOk || replyOk) ? '发帖分享王朝 · 回复活动帖' : '仅支持在虎扑 App 内使用';
    if($('hupuNote')){
      $('hupuNote').innerHTML = (postOk || replyOk)
        ? '<b>提示：</b>发帖会打开虎扑编辑器，最终由你确认发布；回帖会直接提交到目标帖子。'
        : '<b>提示：</b>当前不在虎扑 App 内，发帖与回帖入口不可用。';
    }
    const tid = detectHupuTid();
    if(tid && $('hupuTid') && !$('hupuTid').value) $('hupuTid').value = tid;
  }
  function openHupuPanel(){
    if(!S){ toast('请先进入一个联盟'); return; }
    renderHupuPanel();
    $('hupuPanel').classList.remove('hidden');
  }
  async function hupuSharePost(){
    if(!S) return toast('请先进入一个联盟');
    const api = hupuBbsApi();
    if(!api || typeof api.openPostEditor !== 'function') return toast('请在虎扑 App 内发帖');
    const btn = $('hupuPostBtn');
    if(btn) btn.disabled = true;
    try {
      const draft = hupuPostDraft();
      const params = { title: draft.title, content: draft.content };
      try {
        const ai = window.ColorboxAI;
        if(ai && ai.bbsConfig && typeof ai.bbsConfig.get === 'function'){
          const cfg = await ai.bbsConfig.get();
          if(cfg && typeof cfg.bbsTagId === 'string' && cfg.bbsTagId.trim() !== ''){
            params.topicId = cfg.bbsTopicId;
            params.tagId = cfg.bbsTagId;
            params.topicName = cfg.bbsTopicName;
            params.tagName = cfg.bbsTagName;
          }
        }
      } catch(e){}
      const res = await api.openPostEditor(params);
      if(res && res.code === 200){ toast('已打开虎扑发帖编辑器，确认后发布'); closeHupuPanel(); }
      else toast((res && res.message) || '发帖编辑器打开失败');
    } catch(e){
      toast('发帖失败，请稍后重试');
    } finally {
      if(btn) btn.disabled = false;
    }
  }
  function parseHupuTid(value){
    const s = String(value == null ? '' : value).trim();
    if(!s) return '';
    if(/^\d{5,}$/.test(s)) return s;
    let m = s.match(/[?&#](?:tid|postId|postid)=(\d+)/i);
    if(m) return m[1];
    m = s.match(/hupu\.com\/(?:[^/?#]+\/)?(\d+)(?:\.html)?/i);
    return m ? m[1] : '';
  }
  function detectHupuTid(){
    try {
      if(window.__HUPU_TID__){
        const t = parseHupuTid(window.__HUPU_TID__);
        if(t) return t;
      }
      let found = '';
      const q = new URLSearchParams(location.search || '');
      for(const k of ['tid', 'postId', 'postid']){
        const v = q.get(k);
        const t = parseHupuTid(v);
        if(t){ found = t; break; }
      }
      if(found) return found;
      const hp = new URLSearchParams(String(location.hash || '').replace(/^#/, ''));
      for(const k of ['tid', 'postId', 'postid']){
        const v = hp.get(k);
        const t = parseHupuTid(v);
        if(t) return t;
      }
    } catch(e){}
    return '';
  }
  async function hupuReplyPost(){
    if(!S) return toast('请先进入一个联盟');
    const api = hupuBbsApi();
    if(!api || typeof api.replyPost !== 'function') return toast('请在虎扑 App 内回帖');
    const tid = parseHupuTid($('hupuTid') ? $('hupuTid').value : '');
    if(!tid) return toast('请填写虎扑帖子链接或 ID');
    const content = $('hupuReply') ? $('hupuReply').value.trim() : '';
    if(!content) return toast('请先填写回复内容');
    const btn = $('hupuReplyBtn');
    if(btn) btn.disabled = true;
    try {
      const res = await api.replyPost({ tid: tid, content: content });
      if(res && res.code === 200){
        toast('回帖成功');
        if($('hupuReply')) $('hupuReply').value = '';
      } else if(res && res.code === 401) toast('请先登录虎扑 App 后回帖');
      else if(res && res.code === 404) toast('帖子不存在或已删除');
      else toast((res && res.message) || '回帖失败，请稍后重试');
    } catch(e){
      toast('回帖失败，请稍后重试');
    } finally {
      if(btn) btn.disabled = false;
    }
  }

  let eraPick = 'modern2026', autoPick = Object.assign({}, LG.DEFAULT_AUTO), archivePick = true;
  let cur = null, speed = 380, timer = null;

  function esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(t){
    const el = $('toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('on'), 2200);
  }
  /* 应用内确认框：竖屏 WebView / 添加到主屏幕后原生 confirm 可能被宿主吞掉 */
  let confirmResolve = null;
  function uiConfirm(opts){
    const p = $('confirmPanel');
    if(!p){ toast('确认框未加载，请刷新页面重试'); return Promise.resolve(false); }
    if(confirmResolve){ const prev = confirmResolve; confirmResolve = null; prev(false); }
    return new Promise(resolve=>{
      confirmResolve = resolve;
      $('confirmTitle').textContent = (opts && opts.title) || '确认操作';
      $('confirmMessage').textContent = (opts && opts.message) || '';
      $('confirmOk').textContent = (opts && opts.okText) || '确认';
      $('confirmCancel').textContent = (opts && opts.cancelText) || '取消';
      $('confirmOk').classList.toggle('confirm-danger', !opts || opts.danger !== false);
      const sheet = p.querySelector('.confirm-sheet');
      if(sheet) sheet.classList.toggle('is-plain', !!(opts && opts.plain));
      p.classList.remove('hidden');
      setTimeout(()=>{ try{ $('confirmCancel').focus({preventScroll:true}); }catch(e){} }, 30);
    });
  }
  function settleConfirm(ok){
    const p = $('confirmPanel');
    if(!p || p.classList.contains('hidden')) return;
    p.classList.add('hidden');
    const resolve = confirmResolve; confirmResolve = null;
    if(resolve) resolve(!!ok);
  }
  window.muConfirm = uiConfirm;
  /* 广告解锁入口：完整看完激励视频才执行 fn。
     宿主优先级：虎扑 vatask → TapTap 网关 → 本地 file:// 测试放行。 */
  function adUnlock(key, label, fn){
    if (typeof VATASK !== 'undefined' && VATASK.isAvailable()){
      VATASK.rewardVideo(fn, function(msg){ toast(msg || '广告未完成，请完整观看后再领取'); });
      return;
    }
    if (typeof AD_GATE === 'undefined' || !AD_GATE.unlock){
      toast('广告组件未加载，请更新游戏后重试');
      return;
    }
    /* file:// 本地调试：明确告知是测试放行，避免误以为广告失效 */
    if (typeof AD_GATE.isMock === 'function' && AD_GATE.isMock()){
      toast('本地测试：已跳过广告（广告仅在虎扑 App 内展示）');
      fn();
      return;
    }
    if (AD_GATE.hasTap){
      AD_GATE.unlock(key, label, fn);
      return;
    }
    toast('未检测到广告组件：请在虎扑 App 内打开后再试');
  }
  /* 广告环境自检：只输出到控制台，不再在“更多”面板里放按钮。 */
  function adDiag(){
    const c = window.ColorboxAI;
    const v = c && c.vatask;
    const cfg = window.__COLORBOX_AI_CONFIG__ || {};
    const gate = (typeof AD_GATE !== 'undefined') ? AD_GATE : null;
    const hasTap = !!(gate && gate.hasTap);
    const mock = !!(gate && typeof gate.isMock === 'function' && gate.isMock());
    let mode;
    if (typeof VATASK !== 'undefined' && VATASK.isAvailable()) mode = 'vatask';
    else if (hasTap) mode = 'taptap';
    else if (mock) mode = 'mock';
    else mode = 'none';
    try { console.log('[AD_DIAG]', { mode: mode, ColorboxAI: !!c, vatask: !!v, activityId: cfg.ActivityId || '', hasTap: hasTap, mock: mock }); } catch(e){}
  }
  window.adDiag = adDiag;
  function hideToast(){
    const el = $('toast');
    if(!el) return;
    clearTimeout(el._t);
    el.classList.remove('on');
  }
  function view(v){
    if(S) applyTeamTheme(S.user);
    closeTradeAi();
    closeTradeFinder();
    if($('poDetailPanel')) closePoDetail();
    if($('poMvpPanel')) closePoMvp();
    if(v === 'vStart' || v === 'vSetup' || v === 'vProgress') hideToast();
    document.body.classList.toggle('start-mode', v==='vStart');
    document.body.classList.toggle('progress-mode', v==='vProgress');
    ['vStart','vSetup','vHub','vPo','vOffice','vCoach','vScout','vTrain','vProgress','vStats','vNews','vCalendar','vDraft','vFA','vHistory']
      .forEach(k=>$(k).classList.toggle('hidden', k!==v));
    if($('nav')){
      $('nav').classList.toggle('hidden', !S || v==='vStart' || v==='vProgress');
      [...$('nav').children].forEach(b=>b.classList.toggle('on', b.dataset.v===v));
    }
    if(v==='vStart') renderStart();
    if(v==='vHub' && S) renderHub();
    if(v==='vOffice' && S) renderOffice();
    if(v==='vCoach' && S) renderCoach();
    if(v==='vScout' && S) renderScout();
    if(v==='vTrain' && S) renderTrain();
    if(v==='vProgress' && S) renderProgress();
    if(v==='vStats' && S) renderStats();
    if(v==='vNews' && S) renderNews();
    if(v==='vCalendar' && S) renderCalendar();
    if(v==='vDraft' && S) renderDraft();
    if(v==='vFA' && S) renderFA();
    if(v==='vHistory' && S) renderHistory();
    if(v==='vStart'){
      bgmPrimeOnFirstGesture();
      if(bgmInteracted && !bgmUserPaused) bgmTryPlay();
    } else if(S) {
      bgmPrimeOnFirstGesture();
      if(bgmInteracted && !bgmUserPaused) bgmTryPlay();
    }
    if(typeof muSync === 'function') muSync(v);
  }

  // 行政办公室外壳（front-office）在独立闭包里运行，提供顶层视图导航桥。
  window.__NBA_NAV__ = { go: view };

  /* ---------------- 竖屏手机 UI（测试版） ---------------- */
  const MU_PREF_KEY = 'nba2k27_mobile_ui_v1';
  const MU_LEFTY_KEY = 'nba2k27_lefty_v1';
  const MU_MORE = [
    ['office:overview', '行政办公室', '⌂'],
    ['vScout', '球员考察', '◎'],
    ['vDraft', '选秀', '✧'],
    ['vFA', '自由市场', '⇄'],
    ['vStats', '数据与排名', '▤'],
    ['vPo', '季后赛', '★'],
    ['vNews', '联盟新闻', '✉'],
    ['vHistory', '历史', '◷'],
    ['hupu', '虎扑社区', '✎']
  ];
  let muUndoTimer = null;
  function muPref(key){ try { return localStorage.getItem(key); } catch(e){ return null; } }
  function muSavePref(key, val){ try { localStorage.setItem(key, val); } catch(e){} }
  function muIsOn(){ return document.body.classList.contains('mu-mobile'); }
  function muSetOn(on, persist){
    document.body.classList.toggle('mu-mobile', !!on);
    // 桌面手动打开时套一个手机框，方便对比效果
    document.body.classList.toggle('mu-frame', !!on && window.innerWidth > 820);
    if(persist !== false) muSavePref(MU_PREF_KEY, on ? '1' : '0');
    const b = $('muStyle'); if(b) b.textContent = '新版竖屏 UI：' + (on ? '开' : '关');
    muSync();
  }
  function muSetLefty(on, persist){
    document.body.classList.toggle('mu-lefty', !!on);
    if(persist !== false) muSavePref(MU_LEFTY_KEY, on ? '1' : '0');
    const b = $('muLefty'); if(b) b.textContent = '左利手布局：' + (on ? '开' : '关');
  }
  function muOfficePage(){
    // 行政办公室当前在哪个子页（由 officeStartPage / 上次进入推断）
    return window.__muOfficePage || 'roster';
  }
  // 全屏浮层（虚拟播报 / 交易搜索器 / AI 报价 / 退役 / 存档面板）打开时，不显示底部主按钮
  const MU_OVERLAYS = ['ov','tradeFinderPanel','tradeAiPanel','retirePanel','savePanel','saveSlotPanel','hupuPanel','confirmPanel'];
  function muOverlayOpen(){
    return MU_OVERLAYS.some(id=>{ const e=$(id); return e && !e.classList.contains('hidden') && e.getClientRects().length>0; });
  }
  function muSync(v){
    const bar = $('muTabbar'), ab = $('muActionbar');
    if(!S || !bar){ document.body.classList.remove('mu-live'); if(ab) ab.classList.remove('show'); return; }
    const cur = v || (document.querySelector('.view:not(.hidden)') || {}).id || '';
    document.body.classList.toggle('mu-live', muIsOn() && cur && cur !== 'vStart' && cur !== 'vSetup' && cur !== 'vProgress');
    document.body.classList.toggle('mu-overlay-open', muIsOn() && muOverlayOpen());
    const map = { vHub:'vHub', vCalendar:'vCalendar', vOffice:'office:' + muOfficePage() };
    let tabKey = map[cur] || '';
    [...bar.children].forEach(b=>{
      const t = b.dataset.mu;
      b.classList.toggle('on', t === tabKey || (t === 'office:trade' && cur === 'vOffice' && muOfficePage() === 'trade'));
    });
    // 底部高频操作栏：仅在首页且无全屏浮层时显示；次按钮=虚拟播报/模拟本场，主按钮=进入季后赛
    const watchEl = $('bWatch'), simEl = $('bSimGame'), poEl = $('bPo');
    const abWatch = $('muAbWatch'), abSim = $('muAbSim'), abMain = $('muAbMain');
    const showBar = cur === 'vHub' && !muOverlayOpen();
    if(ab) ab.classList.toggle('show', showBar);
    const syncSub = (btn, el)=>{
      if(!btn) return;
      const ok = !!(el && !el.disabled);
      btn.disabled = !ok;
      btn.dataset.muTarget = ok ? el.id : '';
    };
    syncSub(abWatch, watchEl);
    syncSub(abSim, simEl);
    // 主按钮：季后赛 → 新赛季 → 选秀 → 模拟到赛季结束；保证与左侧两个快捷键不重名
    let mainTarget = null, mainLabel = '';
    const seasonEl = $('bSimSeason');
    if(poEl && !poEl.disabled){ mainTarget = 'bPo'; mainLabel = poEl.textContent; }
    else if($('bNewSeason') && !$('bNewSeason').disabled){ mainTarget = 'bNewSeason'; mainLabel = '开启新赛季'; }
    else if($('bDraft')){ mainTarget = 'bDraft'; mainLabel = '前往选秀'; }
    else if(seasonEl && !seasonEl.disabled){ mainTarget = 'bSimSeason'; mainLabel = '模拟到赛季结束'; }
    if(ab) ab.classList.toggle('no-main', !mainTarget);
    if(abMain){
      if(mainTarget){ abMain.textContent = mainLabel; abMain.dataset.muTarget = mainTarget; abMain.disabled = false; }
      else { abMain.dataset.muTarget = ''; abMain.disabled = true; abMain.textContent = ''; }
    }
  }
  function muOpenMore(open){
    const sheet = $('muMore');
    if(!sheet) return;
    const grid = $('muMoreGrid');
    if(grid && !grid.dataset.ready){
      const frag = document.createDocumentFragment();
      MU_MORE.forEach(x=>{
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.muGo = String(x[0]);
        const ico = document.createElement('span');
        ico.className = 'ico';
        ico.textContent = String(x[2]);
        b.appendChild(ico);
        b.appendChild(document.createTextNode(String(x[1])));
        b.onclick = ()=>{ muOpenMore(false); muGo(b.dataset.muGo); };
        frag.appendChild(b);
      });
      grid.replaceChildren(frag);
      grid.dataset.ready = '1';
    }
    sheet.classList.toggle('show', open !== false);
    sheet.setAttribute('aria-hidden', open === false ? 'true' : 'false');
  }
  function muGo(target){
    if(!target) return;
    if(target === 'more'){ muOpenMore(true); return; }
    if(target === 'hupu'){ openHupuPanel(); return; }
    if(target.indexOf('office:') === 0){
      window.__muOfficePage = target.split(':')[1] || 'roster';
      officeStartPage = window.__muOfficePage;
      view('vOffice');
      return;
    }
    view(target);
  }
  function muUndo(text, undoFn){
    const bar = $('muUndo'), label = $('muUndoText'), btn = $('muUndoBtn');
    if(!bar || !label || !btn) { if(typeof undoFn === 'function') undoFn(); return; }
    label.textContent = text;
    bar.classList.add('show');
    clearTimeout(muUndoTimer);
    muUndoTimer = setTimeout(()=>{ bar.classList.remove('show'); }, 8000);
    btn.onclick = ()=>{
      clearTimeout(muUndoTimer);
      bar.classList.remove('show');
      try { undoFn && undoFn(); } catch(e) { toast('撤销失败'); }
    };
  }
  window.muUndo = muUndo;

  /* ---------------- 开始界面 / 多存档 ---------------- */
  function renderStart(){
    const n = LG.listSaves().length;
    if($('startSaveCount')) $('startSaveCount').textContent = n;
  }
  function phaseLabel(phase){
    return phase === 'playoffs' ? '季后赛'
      : phase === 'offseason' ? '休赛期'
      : phase === 'done' ? '赛季结束'
      : '常规赛';
  }
  function renderSaveList(){
    const box = $('saveList');
    if(!box) return;
    const saves = LG.listSaves();
    const active = LG.getActiveSlot();
    if(!saves.length){
      box.innerHTML = '<div class="save-empty"><b>还没有存档</b>先打造一支王朝球队，系统会自动创建第一个存档。</div>';
      return;
    }
    box.innerHTML = saves.map(s=>{
      const color = COLORS[s.abbr] || '#2a6d6a';
      const recent = s.id === active ? ' · 当前' : '';
      const seasonLine = s.seasonLabel && s.seasonLabel !== s.eraYears ? ' · ' + esc(s.seasonLabel) : '';
      return `<div class="save-row${s.id === active ? ' active' : ''}">
        <div class="save-badge" style="background:${color}">${esc(s.abbr || '?')}</div>
        <div class="save-info">
          <b>${esc(s.team || s.abbr || '存档')}</b>
          <span>${esc(s.eraLabel || '')} ${esc(s.eraYears || '')}${seasonLine}</span>
          <small>${s.w || 0}-${s.l || 0} · 第 ${s.day || 0} 比赛日 · ${phaseLabel(s.phase)}${recent}</small>
        </div>
        <div class="save-actions">
          <button class="save-load-btn" data-load-save="${esc(s.id)}">继续</button>
          <button class="save-del-btn" data-del-save="${esc(s.id)}">删除</button>
        </div>
      </div>`;
    }).join('');
  }
  function openSavePanel(){
    hideToast();
    renderSaveList();
    ensureCloudStatus();
    renderCloudUI();
    $('savePanel').classList.remove('hidden');
  }
  function closeSavePanel(){
    $('savePanel').classList.add('hidden');
  }
  function renderSaveSlotList(){
    const box = $('saveSlotList');
    if(!box) return;
    const saves = LG.listSaves();
    const active = LG.getActiveSlot();
    if(!saves.length){
      box.innerHTML = '<div class="save-empty"><b>还没有存档槽位</b>可以点下方「新建存档槽」保存当前进度。</div>';
      const emptyNew = $('btnSaveNewSlot');
      if(emptyNew){ emptyNew.disabled = false; emptyNew.textContent = '＋ 新建存档槽'; emptyNew.title = ''; }
      updateSaveCurrentBtn();
      return;
    }
    box.innerHTML = saves.map(s=>{
      const color = COLORS[s.abbr] || '#2a6d6a';
      const current = s.id === active;
      const seasonLine = s.seasonLabel && s.seasonLabel !== s.eraYears ? ' · ' + esc(s.seasonLabel) : '';
      return `<div class="save-row${current ? ' active' : ''}">
        <div class="save-badge" style="background:${color}">${esc(s.abbr || '?')}</div>
        <div class="save-info">
          <b>${esc(s.team || s.abbr || '存档')}${current ? ' · 当前' : ''}</b>
          <span>${esc(s.eraLabel || '')} ${esc(s.eraYears || '')}${seasonLine}</span>
          <small>${s.w || 0}-${s.l || 0} · 第 ${s.day || 0} 比赛日 · ${phaseLabel(s.phase)}</small>
        </div>
        <div class="save-actions">
          <button class="save-load-btn" data-save-slot="${esc(s.id)}">${current ? '覆盖保存' : '保存到此槽'}</button>
          <button class="save-del-btn" data-save-slot-del="${esc(s.id)}">删除</button>
        </div>
      </div>`;
    }).join('');
    const limit = (LG.getSlotLimit && LG.getSlotLimit()) || 6;
    const newBtn = $('btnSaveNewSlot');
    if(newBtn){
      newBtn.disabled = saves.length >= limit;
      newBtn.textContent = saves.length >= limit ? '存档位已满（' + saves.length + '/' + limit + '）' : '＋ 新建存档槽';
      newBtn.title = saves.length >= limit ? '请先删除不用的存档，或使用「保存到当前槽」' : '';
    }
    updateSaveCurrentBtn();
  }
  function updateSaveCurrentBtn(){
    const b = $('btnSaveCurrent');
    if(!b) return;
    const active = LG.getActiveSlot();
    b.disabled = !active;
    b.textContent = active ? '保存到当前槽' : '暂无当前槽';
  }
  function openSaveSlotPanel(){
    if(demoMode || !S){ toast('当前没有可保存的联盟'); return; }
    hideToast();
    renderSaveSlotList();
    updateSaveCurrentBtn();
    if($('autoSaveOnClose')) $('autoSaveOnClose').checked = autoSaveCloseOn();
    const slots = LG.listSaves().length, limit = (LG.getSlotLimit && LG.getSlotLimit()) || 6;
    $('saveSlotSub').textContent = '当前联盟：' + (S.teams[S.user].cn || S.user) + ' · ' + LG.seasonLabel(S) + ' · 存档位 ' + slots + '/' + limit + (unsaved ? ' · 有未保存改动' : '');
    ensureCloudStatus();
    renderCloudUI();
    $('saveSlotPanel').classList.remove('hidden');
  }
  function closeSaveSlotPanel(){
    $('saveSlotPanel').classList.add('hidden');
  }
  async function saveToSlot(id){
    if(!id || !S) return;
    const meta = LG.listSaves().find(s => s.id === id);
    const label = meta && meta.title ? meta.title : id;
    if(id !== LG.getActiveSlot()){
      const ok = await uiConfirm({
        title: '覆盖这个存档？',
        message: '存档「' + label + '」会被当前进度覆盖，原内容无法恢复。',
        okText: '覆盖保存'
      });
      if(!ok) return;
    }
    if(saveGame(id, true)){
      const notice = (LG.getSaveNotice && LG.getSaveNotice()) || '';
      toast('已保存 · ' + label + (notice ? ' · ' + notice : ''));
      closeSaveSlotPanel();
      renderStart();
      if(hupuCloudApi()) cloudPush(S).then(r=>{
        toast(r.ok ? ('已保存 · ' + label + ' · 已同步云端') : ('本地已保存 · 云端未同步：' + r.message));
      }).catch(()=>{ toast('本地已保存 · 云端同步失败'); });
    } else toast('保存失败 · ' + ((LG.getSaveError && LG.getSaveError()) || '请稍后重试'));
  }
  function saveToNewSlot(){
    if(!S){ toast('当前没有可保存的联盟'); return; }
    const meta = LG.createSlot(S);
    if(meta){
      unsaved = false;
      const notice = (LG.getSaveNotice && LG.getSaveNotice()) || '';
      toast('已保存到新槽位 · ' + meta.title + (notice ? ' · ' + notice : ''));
      closeSaveSlotPanel();
      renderStart();
      if(hupuCloudApi()) cloudPush(S).then(r=>{
        toast(r.ok ? ('已保存 · ' + meta.title + ' · 已同步云端') : ('本地已保存 · 云端未同步：' + r.message));
      }).catch(()=>{ toast('本地已保存 · 云端同步失败'); });
    } else toast('保存失败 · ' + ((LG.getSaveError && LG.getSaveError()) || '请稍后重试'));
  }
  function closeTradeAi(){
    const p = $('tradeAiPanel');
    if(p) p.classList.add('hidden');
  }
  function startNewCareer(){
    closeSavePanel();
    S = null; pick = null; demoMode = false; unsaved = false;
    LG.resetData();
    eraPick = 'modern2026';
    autoPick = Object.assign({}, LG.DEFAULT_AUTO);
    archivePick = true;
    $('btnStart').disabled = true;
    $('pickHint').textContent = '先选时代，再选一支球队';
    $('btnSave').disabled = true;
    renderSetup();
    view('vSetup');
  }
  function loadCareer(id){
    if(!id) return false;
    LG.resetData();
    const state = LG.loadSlot(id);
    if(!state){ toast('存档读取失败'); renderSaveList(); return false; }
    S = state; pick = S.user; conf = LG.CONF[S.user] || 'E';
    demoMode = false;
    unsaved = false;
    $('btnSave').disabled = false;
    closeSavePanel();
    view('vOffice');
    moneyTag();
    updateSeasonTag();
    toast('已读取存档 · ' + (S.teams[S.user].cn || S.user));
    return true;
  }
  async function goStartScreen(){
    if(S && !demoMode){
      if(autoSaveCloseOn()){
        const ok = saveGame(null, true);
        if(ok && hupuCloudApi()) cloudPush(S).catch(()=>{});
      }
      else if(unsaved){
        const ok = await uiConfirm({
          title: '退出当前联盟？',
          message: '当前进度尚未保存，退出后不会保留。',
          okText: '仍然退出',
          cancelText: '留下继续'
        });
        if(!ok) return;
      }
    }
    S = null; pick = null; demoMode = false; unsaved = false;
    LG.resetData();
    $('btnSave').disabled = true;
    view('vStart');
  }

  /* ---------------- 选队 ---------------- */
  const ranked = D.teams.map(t=>{
    const ps = D.players.filter(p=>p.t===t.abbr).sort((a,b)=>b.o-a.o);
    const ovr = Math.round(ps.slice(0,5).reduce((a,p)=>a+p.o,0)/Math.max(1,Math.min(5,ps.length)));
    return {abbr:t.abbr, cn:t.cn, ovr, star:ps[0]};
  }).sort((a,b)=>b.ovr-a.ovr);

  function renderEraNote(){
    const e = LG.ERAS[eraPick];
    const tax = e.tax ? e.tax.toFixed(1)+'M' : '无';
    const first = e.firstApron ? e.firstApron.toFixed(1)+'M' : '无';
    const second = e.secondApron ? e.secondApron.toFixed(1)+'M' : '无';
    $('eraNote').innerHTML = `<b>${e.label} ${e.years}</b> · 工资帽 <b>${e.cap.toFixed(1)}M</b> · 奢侈税 ${tax} · 第一土豪线 ${first} · 第二土豪线 ${second} · 季后赛 ${e.playoffTeams} 队 · 选秀 ${e.draftRounds} 轮<br>
      <span style="color:#7f8ea3">${e.note}</span><br>
      <span style="color:#9a7c3a">时代规则模式：工资帽、税线、土豪线、三分节奏、季后赛规模随时代变化。${eraPick==='modern2026'?'现代联盟使用现役 525 人评分。':'历史时代使用 2kAuction MyNBA 对应年代名单：球队数量按当时联盟实际规模生成（1983 23 队、1991 27 队、2002 29 队），球员与现役均不混入；2012 使用最接近的 2010-11 档案。'}</span>`;
  }
  function renderAutoRow(){
    const items = [['draft','自动选秀'],['freeAgency','自动签自由球员'],['reSign','自动续约'],['trade','AI 向你报价'],['leagueTrade','AI 互相交易']];
    $('autoRow').innerHTML = '<span class="lbl">联盟自动化</span>' + items.map(([k,label])=>
      `<button class="toggle ${autoPick[k]?'on':''}" data-auto="${k}">${autoPick[k]?'✓':'○'} ${label}</button>`).join('');
    $('autoRow').querySelectorAll('[data-auto]').forEach(b=>{
      b.onclick = ()=>{ autoPick[b.dataset.auto] = !autoPick[b.dataset.auto]; renderAutoRow(); };
    });
  }
  function renderArchiveRow(){
    const can = eraPick !== 'modern2026';
    const src = window.NBA_ROSTER_2K27;
    const total = src ? src.total : 0;
    const hist = src && src.players ? src.players.filter(p=>!p.cur).length : 0;
    const eraMeta = window.ERA_ROSTERS_2K27 && window.ERA_ROSTERS_2K27[eraPick];
    const eraCount = eraMeta && eraMeta.teams ? Object.keys(eraMeta.teams).reduce((n,ab)=>n + ((eraMeta.teams[ab].players||[]).length),0) : 0;
    $('archiveRow').innerHTML = `<span class="lbl">${can?'年代名单':'现役'}</span>
      <button class="toggle ${can?'on':''}" id="archiveToggle" disabled>${can?'✓ 使用对应年代阵容':'现代联盟使用现役'}</button>
      <span class="hint">${eraMeta?`${eraMeta.source} · ${eraCount} 名年代球员 · 现役不混入`:(can&&total?`${total} 人存档 · ${hist} 名非现役`:'data.js · 30 队 525 名现役')}</span>`;
  }
  function renderScenarioPreview(){
    if(eraPick!=='modern2026'){
      $('scenarioBox').innerHTML = '<div class="sc-ico">🏛️</div><div class="sc-main"><b>历史时代开局</b><p>该时代直接使用 2kAuction MyNBA 对应年代名单；球队数量按当时联盟规模生成，现代扩张队不会出现在历史赛季里。</p></div>';
      return;
    }
    if(!pick){ $('scenarioBox').innerHTML = '<div class="sc-ico">🧩</div><div class="sc-main"><b>MyGM 休赛期场景</b><p>选择球队后显示该队的 30 个专属开局之一：薪资空间、核心球员、选秀权与老板目标。</p></div>'; return; }
    const sc = LG.previewScenario(pick, eraPick);
    const color = sc.capSpace >= 0 ? '#7ee2a8' : '#ff8f6b';
    $('scenarioBox').innerHTML = `<div class="sc-ico">🧩</div><div class="sc-main">
      <b>${sc.title} · ${pick}</b>
      <p>${sc.objective}</p>
      <p style="color:#7f8ea3">核心 ${sc.star} · 阵容评分 ${sc.ovr} · 预估薪资 ${sc.payroll.toFixed(1)}M · 空间 <span style="color:${color}">${sc.capSpace>=0?'+':''}${sc.capSpace.toFixed(1)}M</span>${eraPick!=='modern2026'?' · 使用年代名单':''}</p>
    </div>`;
  }
  function renderSetup(){
    $('eraGrid').innerHTML = LG.ERA_ORDER.map(k=>{
      const e = LG.ERAS[k];
      return `<button class="era-card ${eraPick===k?'on':''}" data-era="${k}"><b>${e.label}</b><span>${e.years} · 帽 ${e.cap.toFixed(1)}M<br>季后赛 ${e.playoffTeams} 队</span></button>`;
    }).join('');
    $('eraGrid').querySelectorAll('[data-era]').forEach(b=>{
      b.onclick = ()=>{ eraPick = b.dataset.era; renderSetup(); };
    });
    renderEraNote();
    renderAutoRow();
    renderArchiveRow();

    const eraMeta = window.ERA_ROSTERS_2K27 && window.ERA_ROSTERS_2K27[eraPick];
    let teamRows;
    if(eraMeta){
      teamRows = Object.keys(eraMeta.teams).map(ab=>{
        const ps = (eraMeta.teams[ab].players||[]).slice().sort((a,b)=>b.o-a.o);
        const m = D.teams.find(t=>t.abbr===ab) || {cn:ab};
        const label = eraMeta.teamLabels && eraMeta.teamLabels[ab];
        return {abbr:ab, cn: label || m.cn || ab, city: label ? '' : (LG.CITY[ab]||''), ovr: Math.round(ps.slice(0,5).reduce((a,p)=>a+p.o,0)/Math.max(1,Math.min(5,ps.length))), star: ps[0] ? {n:ps[0].n,o:ps[0].o} : null};
      }).sort((a,b)=>b.ovr-a.ovr);
    } else {
      teamRows = ranked;
    }
    if(pick && !teamRows.some(t=>t.abbr===pick)){ pick = null; $('btnStart').disabled = true; }
    const g = $('teamGrid');
    g.innerHTML = '';
    teamRows.forEach(t=>{
      const b = document.createElement('button');
      b.className = 'tcard' + (pick===t.abbr ? ' on' : '');
      const city = t.city !== undefined ? t.city : (LG.CITY[t.abbr]||'');
      b.innerHTML = `<span class="dot" style="background:${COLORS[t.abbr]||'#666'}"></span>${teamLogoTag(t.abbr,'tcard-logo')}
        <span class="nm"><b>${t.abbr} ${city}${t.cn}</b><span>${t.star ? t.star.n+' '+t.star.o : ''}</span></span>
        <span class="ovr">${t.ovr}</span>`;
      b.onclick = ()=>{
        pick = t.abbr; renderSetup();
        $('btnStart').disabled = false;
        $('pickHint').textContent = '已选 ' + t.abbr + ' ' + t.cn + ' · 阵容评分 ' + t.ovr;
      };
      g.appendChild(b);
    });
    renderScenarioPreview();
  }

  $('btnStart').onclick = ()=>{
    if(!pick) return;
    LG.resetData();
    S = LG.create(pick, {seed: (Date.now() % 99991) + 1, era: eraPick, auto: autoPick, archive: eraPick !== 'modern2026'});
    const slot = LG.createSlot(S);
    conf = LG.CONF[pick];
    unsaved = false;
    $('btnSave').disabled = false;
    view('vHub'); renderHub();
    moneyTag();
    toast('新赛季开始，' + pick + ' · ' + LG.ERAS[eraPick].label + (S.archiveInfo ? ' · 年代名单 ' + S.archiveInfo.used + ' 人' : '') + (slot ? ' · 已创建存档' : ' · 存档创建失败'));
  };

  /* ---------------- 主页 ---------------- */
  function seasonStart(){
    const y = (S && S.eraInfo && S.eraInfo.startYear) || (S && S.startYear) || 2026;
    return new Date(y, 9, 20);
  }
  function dayLabel(d){
    const dt = new Date(seasonStart().getTime() + (d-1)*86400000);
    return (dt.getMonth()+1) + '月' + dt.getDate() + '日';
  }
  function streakText(n){
    if(!n) return '—';
    return n > 0 ? n + ' 连胜' : (-n) + ' 连败';
  }

  function poResultText(){
    const po = S.playoffs;
    if(!po) return '赛季结束';
    if(S.champion === S.user) return '总冠军 🏆';
    const seeded = (po.E.seeds || []).concat(po.W.seeds || []).some(r => r.abbr === S.user);
    if(!seeded) return '无缘季后赛';
    const names = ['首轮', '分区半决赛', '分区决赛'];
    let lostAt = null;
    ['E', 'W'].forEach(c => {
      po[c].rounds.forEach((r, i) => {
        r.series.forEach(s => {
          if((s.hi === S.user || s.lo === S.user) && s.done && s.winner !== S.user) lostAt = names[i];
        });
      });
    });
    const f = po.finals;
    if(f && (f.hi === S.user || f.lo === S.user) && f.done && f.winner !== S.user) lostAt = '总决赛';
    if(lostAt) return '止步' + lostAt;
    return '系列赛进行中';
  }

  /* ---------- 退役流程 ---------- */
  function retirementWin(){
    if(!S || S.phase !== 'done') return null;
    return LG.prepareRetirementWindow(S);
  }
  function retirementHomeHtml(win){
    const own = win.candidates.filter(c=>c.mine);
    const total = win.candidates.length;
    const pills = own.slice(0,6).map(c=>`<span class="retire-pill">${c.n}<small>${c.age}岁 · ${c.o} OVR${c.forced?' · 42岁默认':''}</small></span>`).join('');
    const sub = own.length
      ? `${LG.seasonLabel(S)} 赛季结束。你的球队有球员提交退役申请，需要你同意或不同意；42 岁默认强制退役，可点「不同意」留队。`
      : total
        ? `${LG.seasonLabel(S)} 赛季结束。本队暂无退役申请；联盟有 ${total} 名球员进入退役名单，可查看后确认。`
        : `${LG.seasonLabel(S)} 赛季结束，本赛季没有球员提交退役申请；仍需确认完成退役流程，才能进入休赛期。`;
    return `<div class="retire-card">
      <div class="retire-card-h"><b>退役流程</b><span class="tag">待确认</span><span class="spacer"></span><span class="mini">${own.length?'本队 '+own.length+' 人':'本队暂无'} · 联盟 ${total} 人</span></div>
      <div class="retire-card-sub">${sub}</div>
      ${own.length?`<div class="retire-card-list">${pills}${own.length>6?`<span class="retire-pill">+${own.length-6}</span>`:''}</div>`:''}
      <div class="retire-card-foot"><span class="mini">完成本赛季退役确认后本卡片消失，「进入休赛期」按钮才会开放。</span><button class="btn ghost" id="bRetireOpen" type="button">${total?'查看退役名单':'进入退役流程'}</button></div>
    </div>`;
  }
  function renderRetirementPanel(){
    const win = retirementWin();
    if(!win) return;
    const own = win.candidates.filter(c=>c.mine);
    const ai = win.candidates.filter(c=>!c.mine);
    const row = (c, mine)=>{
      const reason = c.forced ? `<em>42 岁默认强制退役</em>` : c.reason;
      const decide = mine ? `<div class="retire-decide">
          <button type="button" data-retire-name="${c.n}" data-retire-keep="0" class="${!c.keep?'on':''}">同意退役</button>
          <button type="button" data-retire-name="${c.n}" data-retire-keep="1" class="${c.keep?'on ':''}ad-use">不同意（留队）</button>
        </div>` : `<span class="retire-force">AI 球队自动处理</span>`;
      return `<div class="retire-row ${mine?'mine':''} ${c.forced&&!c.keep?'forced':''}">
        <div class="retire-who"><b>${c.n}</b><span>${c.team||'自由球员'} · ${c.pos||'—'} · ${c.age} 岁 · ${c.o} OVR</span></div>
        <div class="retire-reason">${reason}</div>
        ${decide}
      </div>`;
    };
    let h = '';
    if(!win.candidates.length){
      h += `<div class="save-empty" style="padding:24px 10px"><b>本赛季没有球员提交退役申请</b>确认后即可进入休赛期。</div>`;
    } else {
      h += `<div class="retire-group"><div class="retire-group-h"><b>我的球队</b><span>${own.length?'选择同意或不同意；默认同意，42 岁可点不同意留队':'暂无退役申请'}</span></div>`;
      h += own.length ? own.map(c=>row(c,true)).join('') : `<div class="save-empty" style="padding:18px 10px"><b>本队暂无退役申请</b>可以查看下方联盟退役名单，或直接关闭。</div>`;
      h += `</div>`;
      if(ai.length){
        h += `<div class="retire-group"><div class="retire-group-h"><b>联盟其他退役球员</b><span>${ai.length} 人 · 自动退役</span></div>${ai.map(c=>row(c,false)).join('')}</div>`;
      }
    }
    $('retireSub').textContent = `${LG.seasonLabel(S)} 赛季结束 · 本队 ${own.length} 人 / 联盟 ${win.candidates.length} 人`;
    $('retireFootNote').textContent = win.candidates.length
      ? '同意退役的球员会在流程完成后离队；不同意则留队继续征战。42 岁默认强制退役，本队球员点「不同意（留队）」即可保留；38 岁以上且能力值低于 74 的球员有 80% 概率申请退役。'
      : '本赛季无退役申请；点击「完成退役流程」确认后，即可进入休赛期。';
    $('retireList').innerHTML = h;
    $('retireList').onclick = (e)=>{
      const b = e.target.closest('[data-retire-name]');
      if(!b || b.disabled) return;
      const c = win.candidates.filter(x=>x.n===b.dataset.retireName)[0];
      if (!c) return;
      const keep = b.dataset.retireKeep === '1';
      const applyKeep = () => { c.keep = keep; saveGame(); renderRetirementPanel(); };
      if (keep) adUnlock('retireKeep', '不同意（留队）', applyKeep);
      else applyKeep();
    };
  }
  function openRetirementPanel(){
    const win = retirementWin();
    if(!win) return;
    renderRetirementPanel();
    $('retirePanel').classList.remove('hidden');
  }
  function closeRetirementPanel(){ $('retirePanel').classList.add('hidden'); }
  function finishRetirementFlow(){
    const r = LG.resolveRetirements(S);
    saveGame();
    closeRetirementPanel();
    renderHub();
    if(r.ok) toast(r.retired.length ? `退役流程完成：${r.retired.length} 人退役${r.stayed.length?`，${r.stayed.length} 人留队`:''}` : r.stayed.length ? `退役流程完成：${r.stayed.length} 人留队` : '退役流程完成 · 本赛季无球员退役');
    else toast(r.msg || '退役流程未完成');
  }

  function renderHub(){
    if(!S) return;
    const t = S.teams[S.user];
    const st = LG.standings(S, t.conf);
    const mine = st.find(r=>r.abbr===S.user);
    const nxt = LG.nextUserGame(S);
    const gd = LG.regularSeasonDone(S);
    const userDone = LG.userSeasonDone ? LG.userSeasonDone(S) : gd;
    const leftGames = S.sched.filter(g=>!g.done).length;
    const oppRec = nxt ? S.teams[nxt.h===S.user ? nxt.a : nxt.h] : null;
    const retireWin = S.phase === 'done' ? LG.prepareRetirementWindow(S) : null;
    const retirePending = !!(retireWin && !retireWin.done);

    let h = `<div class="mt-top">
      <div class="crest" style="background:${COLORS[S.user]||'#444'}">${teamLogoTag(S.user,'crest-logo')}</div>
      <div class="mt-name"><b>${t.city}${t.cn}</b><span>${t.conf==='E'?'东部':'西部'} · ${t.div}赛区 · 阵容评分 ${LG.teamOvr(S.user)}${S.archiveInfo ? ' · 年代 ' + S.archiveInfo.used + ' 人' : ''}</span></div>
      <div class="mt-rec"><b>${t.w}-${t.l}</b><span>${t.conf==='E'?'东部':'西部'}第 ${mine.rank} 名</span></div>
    </div>
    <div class="mt-strip">
      <div><span>主场</span><b>${t.hw}-${t.hl}</b></div>
      <div><span>客场</span><b>${t.aw}-${t.al}</b></div>
      <div><span>近 10 场</span><b>${t.last10.filter(x=>x==='W').length}-${t.last10.filter(x=>x==='L').length}</b></div>
      <div><span>状态</span><b>${streakText(t.streak)}</b></div>
      <div><span>场均得失</span><b>${(t.pf/Math.max(1,t.w+t.l)).toFixed(1)} / ${(t.pa/Math.max(1,t.w+t.l)).toFixed(1)}</b></div>
    </div>`;

    const perConf = Math.round((S.eraInfo.playoffTeams || 16) / 2);
    if(S.phase === 'offseason'){
      const stage = S.offseasonStage || 'draft';
      const faStage = S.freeAgency ? (S.freeAgency.stage==='moratorium'?'莫拉托里姆':S.freeAgency.stage==='offers'?'报价阶段':S.freeAgency.done?'已结束':'') : '';
      const stageCn = stage === 'draft' ? '选秀大会' : stage === 'freeAgency' ? ('自由市场' + (faStage ? ' · ' + faStage : '')) : '新赛季准备';
      h += `<div class="nextbox"><div class="lbl">休赛期 · ${stageCn}</div>
        <div class="mt"><b class="team-line">${teamLogoTag(S.user,'inline-team-logo')}<span>${S.user} ${t.cn}</span></b><span class="at">${S.draft && S.draft.done ? '选秀已完成' : '选秀待进行'} · ${S.freeAgency && S.freeAgency.done ? '自由市场已结束' : S.freeAgency ? ('自由市场 · ' + (S.freeAgency.stageLabel || '进行中')) : '自由市场待进行'}</span>
        <span class="spacer"></span><span class="rec">薪资 ${LG.payrollOf(S.user,S).toFixed(1)}M · 空间 ${LG.capSheet(S).space.toFixed(1)}M</span></div>
        <div class="mt" style="margin-top:8px;font-size:11.5px;color:#8a96aa">老板目标：${S.goals.wins} 胜 · ${S.goals.playoff}${S.scenario ? ' · ' + S.scenario.title : ''}</div>
      </div>`;
    } else if(nxt){
      const home = nxt.h === S.user;
      const opp = home ? nxt.a : nxt.h;
      const o = S.teams[opp];
      h += `<div class="nextbox">
        <div class="lbl">下一场 · ${dayLabel(nxt.d)}（第 ${nxt.d} 比赛日）</div>
        <div class="mt"><b class="team-line">${teamLogoTag(S.user,'inline-team-logo')}<span>${S.user} ${t.cn}</span></b><span class="at">${home?'主场':'客场'} vs</span><b class="team-line">${teamLogoTag(opp,'inline-team-logo')}<span>${opp} ${o.cn}</span></b>
          <span class="spacer"></span><span class="rec">对手 ${o.w}-${o.l} · ${S.teams[opp].last10.slice(-5).join('')||'—'}</span></div>
      </div>`;
    } else if(!S.playoffs && userDone){
      h += `<div class="nextbox"><div class="lbl">${gd?'常规赛结束':'你的常规赛已结束'}</div><div class="mt"><b>${t.w}-${t.l}</b><span class="at">${mine.rank<=perConf?'进入季后赛':'无缘季后赛'}（${t.conf==='E'?'东部':'西部'}第 ${mine.rank}）${!gd?' · 联盟剩余 '+leftGames+' 场补赛':''}</span></div></div>`;
    } else {
      h += `<div class="nextbox"><div class="lbl">${S.phase === 'done' ? '赛季结束' : '季后赛'}</div>
        <div class="mt"><b class="team-line">${teamLogoTag(S.user,'inline-team-logo')}<span>${S.user}</span></b><span class="at">${poResultText()}</span>
        <span class="spacer"></span><span class="rec">${S.phase === 'done' ? '总冠军 ' + S.champion : '进行中'}</span></div></div>`;
    }
    if(retirePending) h += retirementHomeHtml(retireWin);

    if(S.phase === 'offseason'){
      h += `<div class="btnrow">
        <button class="btn" id="bDraft">前往选秀</button>
        <button class="btn ghost" id="bFA">自由市场</button>
        ${S.freeAgency && S.freeAgency.done ? '<button class="btn ghost" id="bProgress">球员进步</button>' : ''}
        <button class="btn ghost" id="bFinishFA" ${S.freeAgency && !S.freeAgency.done?'':'disabled'}>完成自由市场</button>
        <button class="btn" id="bNewSeason" ${(S.freeAgency && S.freeAgency.done) || S.offseasonStage==='ready' ? '' : 'disabled'}>开启新赛季</button>
        <button class="btn ghost" id="bOfficeCba">劳资协议</button>
      </div>`;
    } else {
      h += `<div class="btnrow">
        <button class="btn" id="bWatch" ${nxt?'':'disabled'}>虚拟现场播报</button>
        <button class="btn ghost" id="bSimGame" ${nxt?'':'disabled'}>模拟本场</button>
        <button class="btn ghost" id="bSimSeason" ${gd?'disabled':''}>模拟到赛季结束</button>
        <button class="btn ghost" id="bPo" ${userDone?'':'disabled'}>${S.playoffs?'季后赛对阵':'进入季后赛'}</button>
        ${S.phase === 'done' ? `<button class="btn" id="bNew" ${retirePending?'disabled title="请先完成退役流程"':''}>进入休赛期</button>` : ''}
      </div>`;
    }
    if(S.history && S.history.length) h += `<div class="history">队史：${S.history.map(h=>'第'+h.season+'季 '+(h.champion||'—')+(h.champion===S.user?'（你）':'')).join('　')}</div>`;
    $('myCard').innerHTML = h;

    if($('bWatch')) $('bWatch').onclick = watchNext;
    if($('bSimGame')) $('bSimGame').onclick = simMyGame;
    if($('bSimSeason')) $('bSimSeason').onclick = ()=>{ toast('正在模拟剩余赛程…'); setTimeout(simRest, 40); };
    if($('bPo')) $('bPo').onclick = enterPlayoffsFlow;
    if($('bNew')) $('bNew').onclick = ()=>{
      const r = LG.enterOffseason(S); saveGame(); renderHub();
      toast(r.ok ? '休赛期开始：先选秀，再自由市场' : r.msg);
    };
    if($('bRetireOpen')) $('bRetireOpen').onclick = ()=>{ if(retireWin) retireWin.popupShown = true; openRetirementPanel(); };
    if($('bDraft')) $('bDraft').onclick = ()=>view('vDraft');
    if($('bFA')) $('bFA').onclick = ()=>view('vFA');
    if($('bProgress')) $('bProgress').onclick = ()=>{ progressSel = null; progressPos = 'ALL'; progressTab = '球员名单'; progressTeam = null; view('vProgress'); };
    if($('bFinishFA')) $('bFinishFA').onclick = ()=>{
      LG.finishFreeAgency(S); saveGame(); renderHub(); progressSel = null; progressPos = 'ALL'; progressTab = '球员名单'; progressTeam = null; view('vProgress');
      toast('自由市场结束 · 球员进步已结算');
    };
    if($('bNewSeason')) $('bNewSeason').onclick = ()=>{
      LG.newSeason(S); saveGame(); renderHub();
      toast(LG.seasonLabel(S) + ' 赛季开始');
    };
    if($('bOfficeCba')) $('bOfficeCba').onclick = ()=>{ officeStartPage = 'classic'; subSel.office = 'cba'; view('vOffice'); };

    if(retirePending && retireWin && !retireWin.popupShown && retireWin.candidates.some(c=>c.mine)){
      retireWin.popupShown = true;
      openRetirementPanel();
    }

    $('dayLbl').textContent = S.day ? ('第 ' + S.day + ' 比赛日 · ' + dayLabel(S.day)) : '尚未开赛';
    renderDayGames();
    renderMyGames();
    renderStandings();
    renderLeaders();
    moneyTag();
    updateSeasonTag();
    if(S.aiOffer && !S.aiOffer.dismissed && $('aiOfferPanel') && $('aiOfferPanel').classList.contains('hidden')) renderAiOffer();
  }

  function renderDayGames(){
    const box = $('dayGames');
    let d = S.day;
    while(d > 0 && LG.gamesOnDay(S, d).filter(g=>g.done).length === 0) d--;
    const list = d > 0 ? LG.gamesOnDay(S, d).filter(g=>g.done) : [];
    if(!list.length){ box.innerHTML = '<div style="padding:14px;color:#5d6879;font-size:12px">还没有比赛结果，点上方按钮开始。</div>'; return; }
    box.innerHTML = list.map(g=>{
      const me = g.h===S.user || g.a===S.user;
      const hs = g.hs, as = g.as;
      const gi = S.sched.indexOf(g);
      return `<button type="button" class="gline gline-btn ${me?'me':''}" data-game="${gi}" title="查看本场比赛数据" aria-label="查看 ${g.a} 对 ${g.h} 的比赛数据">
        <span class="t">${g.a} @ ${g.h}</span>
        <span class="s"><b class="${as>hs?'w':''}">${as}</b> - <b class="${hs>as?'w':''}">${hs}</b></span>
        <span class="gview" aria-hidden="true">›</span>
      </button>`;
    }).join('');
  }

  function renderMyGames(){
    const done = S.sched.filter(g => g.done && (g.h === S.user || g.a === S.user)).slice(-6).reverse();
    $('myRecLbl').textContent = done.length ? ('近 ' + done.length + ' 场') : '';
    $('myGames').innerHTML = done.length ? done.map(g => {
      const home = g.h === S.user;
      const my = home ? g.hs : g.as, op = home ? g.as : g.hs;
      const win = my > op;
      const gi = S.sched.indexOf(g);
      return `<button type="button" class="gline gline-btn" data-game="${gi}" title="查看本场比赛数据" aria-label="查看 ${home ? '主场对 ' + g.a : '客场对 ' + g.h} 的比赛数据">
        <span class="t">${home ? '主' : '客'} vs ${home ? g.a : g.h}</span>
        <span class="s"><b class="${win ? 'w' : ''}">${win ? '胜' : '负'}</b> ${my}-${op}</span>
        <span class="gview" aria-hidden="true">›</span>
      </button>`;
    }).join('') : '<div style="padding:14px;color:#5d6879;font-size:12px">还没有比赛，点上方按钮开始。</div>';
  }

  function renderStandings(){
    const rows = LG.standings(S, conf);
    const perConf = Math.round((S.eraInfo.playoffTeams || 16) / 2);
    let h = `<table class="st"><thead><tr><th>#</th><th class="nm">球队</th><th>胜</th><th>负</th><th>胜率</th><th>胜差</th><th>近10</th><th>净胜</th></tr></thead><tbody>`;
    rows.forEach(r=>{
      h += `<tr class="${r.isUser?'me':''} ${r.rank===perConf?'cut':''}">
        <td>${r.rank}</td><td class="nm">${teamLogoTag(r.abbr,'tbl-team-logo')}${r.abbr} <span style="color:#5d6879">${r.cn}</span></td>
        <td>${r.w}</td><td>${r.l}</td><td>${r.pct.toFixed(3).replace(/^0/,'')}</td>
        <td>${r.gb?r.gb.toFixed(1):'—'}</td><td>${r.last10||'—'}</td><td>${r.diff>0?'+':''}${r.diff}</td></tr>`;
    });
    h += `</tbody></table><div class="legend-row"><span>东西部前 ${perConf} 名进入季后赛 · 七场四胜</span></div>`;
    $('standings').innerHTML = h;
  }

  function renderLeaders(){
    const rows = LG.playerLeaders(S, leadKey, 10);
    const unit = {pts:'分',reb:'板',ast:'助',stl:'断',blk:'帽'}[leadKey];
    if(!rows.length){ $('leaders').innerHTML = '<div style="padding:14px;color:#5d6879;font-size:12px">还没有出场数据</div>'; return; }
    $('leaders').innerHTML = rows.map((r,i)=>{
      const p = S.players[r.n];
      return `<div class="row ${p && p.t===S.user?'me':''}"><span class="idx">${i+1}</span>
        <span class="nm">${r.n}</span><span class="tm">${teamLogoTag(r.t,'tbl-team-logo xs')}${r.t}</span>
        <span class="v">${r.val.toFixed(1)}<span style="color:#5d6879;font-weight:400;font-size:10.5px"> ${unit}</span></span></div>`;
    }).join('');
  }

  function openGameFromRow(e){
    const row = e.target.closest('[data-game]');
    if(!row || !S) return;
    const g = S.sched[Number(row.dataset.game)];
    if(g) showRegularGame(g);
  }
  $('dayGames').addEventListener('click', openGameFromRow);
  $('myGames').addEventListener('click', openGameFromRow);

  $('confTabs').onclick = e=>{
    const b = e.target.closest('.tab'); if(!b) return;
    conf = b.dataset.conf;
    [...$('confTabs').children].forEach(x=>x.classList.toggle('on', x===b));
    renderStandings();
  };
  $('leadTabs').onclick = e=>{
    const b = e.target.closest('.tab'); if(!b) return;
    leadKey = b.dataset.k;
    [...$('leadTabs').children].forEach(x=>x.classList.toggle('on', x===b));
    renderLeaders();
  };

  function simMyGame(){
    const g = LG.nextUserGame(S);
    if(!g) return;
    const preDay = S.day;
    // 先把用户下一场之前的联盟赛程补完，再打用户这场；否则日期会从第 1 天直接跳到第 4 天，其他球队的第 2、3 天比赛会永远悬空。
    LG.simToUserGame(S);
    LG.playGame(S, g, true);
    S.day = Math.max(S.day, g.d);
    const extra = LG.finishDay(S, g.d);
    saveGame();
    const win = (g.h===S.user ? g.hs>g.as : g.as>g.hs);
    toast((win?'胜 ':'负 ') + (g.h===S.user ? g.hs+'-'+g.as : g.as+'-'+g.hs) + ' vs ' + (g.h===S.user?g.a:g.h) + (extra?' · 同日晚场 '+extra+' 场已结束':''));
    renderHub();
    // 最后一场若同时触发报价/截止日，拒绝或继续后还要继续检查“常规赛结束→季后赛”。
    afterSimStep(preDay, ()=>{ afterSimStep(S.day, null); });
  }
  // 每步模拟后的中断检查：未处理的 AI 报价弹窗；已关闭（dismissed）的报价直接丢弃，绝不阻塞后续模拟。
  function afterSimStep(preDay, resumeCb){
    // 截止日必须先于 AI 报价检查：一次 simThrough 可能同时跨过截止日并生成报价。
    // 旧顺序先弹报价，玩家拒绝后模拟从当前位置继续，preDay 已越过截止日，节点就被永久跳过。
    var ddl = LG.AI_TRADE_DEADLINE_DAY;
    if(S && S.day >= ddl && preDay <= ddl && S.deadlinePromptedSeason !== S.season){
      S.deadlinePromptedSeason = S.season;
      renderHub();
      showDeadlineHit(resumeCb);
      return true;
    }
    if(S && S.aiOffer){
      if(S.aiOffer.dismissed){ S.aiOffer = null; }
      else { renderHub(); renderAiOffer(resumeCb); return true; }
    }
    // 常规赛最后一场结束后，用应用内确认框询问是否进入季后赛。
    if(maybePromptSeasonEnd()) return true;
    return false;
  }
  let seasonPromptSeason = null;
  function userPlayoffRank(){
    if(!S || !S.teams || !S.teams[S.user]) return 99;
    const row = LG.standings(S, S.teams[S.user].conf).find(x=>x.abbr === S.user);
    return row ? row.rank : 99;
  }
  function enterPlayoffsFlow(){
    if(!S) return;
    if(!S.playoffs){
      if(!LG.regularSeasonDone(S)) LG.finishRegularSeason(S);
      LG.buildPlayoffs(S);
    }
    saveGame();
    view('vPo');
    renderPo();
    renderHub();
  }
  function maybePromptSeasonEnd(){
    if(!S || S.playoffs || S.phase === 'done' || !LG.regularSeasonDone(S)) return false;
    if(seasonPromptSeason === S.season) return false;
    const perConf = Math.max(1, Math.round(((S.eraInfo && S.eraInfo.playoffTeams) || 16) / 2));
    const rank = userPlayoffRank();
    if(rank > perConf) return false;
    seasonPromptSeason = S.season;
    const t = S.teams[S.user];
    const label = LG.seasonLabel ? LG.seasonLabel(S) : ('第 ' + S.season + ' 赛季');
    renderHub();
    uiConfirm({
      title:'常规赛结束',
      message: label + '常规赛结束，你以 ' + t.w + '-' + t.l + ' 排在' + (t.conf === 'E' ? '东部' : '西部') + '第 ' + rank + '，已锁定季后赛席位。是否现在进入季后赛对阵？',
      okText:'进入季后赛',
      cancelText:'留在主页',
      plain:true,
      danger:false
    }).then(ok=>{ if(ok) enterPlayoffsFlow(); });
    return true;
  }
  function openPlayerDetail(p, sub){
    const panel = $('playerDetailPanel'), body = $('playerDetailBody');
    $('playerDetailTitle').textContent = p ? (p.n || '球员') : '球员详情';
    $('playerDetailSub').textContent = sub || '';
    body.innerHTML = p ? progDetailHtml(p) : '<div class="empty">该球员已不在阵容中。</div>';
    $('playerDetailClose').onclick = ()=> panel.classList.add('hidden');
    panel.classList.remove('hidden');
  }
  function openPlayerDetailByName(abbr, name){
    const p = LG.rosterOf(abbr).find(x=>x.n===name);
    const sub = S && S.teams[abbr] ? S.teams[abbr].cn : (abbr || '');
    openPlayerDetail(p, sub);
  }
  function renderAiOffer(resumeCb){
    const o = S && S.aiOffer;
    if(!o || !S.teams[o.from]) return;
    const from = o.from;
    const want = LG.rosterOf(S.user).find(p=>p.n===o.want);
    const givePs = o.players.map(n=>LG.rosterOf(from).find(p=>p.n===n)).filter(Boolean);
    const givePicks = (S.picks||[]).filter(p=>p.owner===from && o.picks.includes(LG.pickKey(p)));
    const sal = p => LG.contractSalary(S,p);
    let h = `<div class="ai-tip-grid">
      <div><span>报价球队</span><b>${from} ${esc(S.teams[from].cn)}</b></div>
      <div><span>球队阶段</span><b>${esc(LG.tradeAiInfo(S,from).profile.title)}</b></div>
      <div><span>提出日期</span><b>第 ${o.day} 日</b></div>
      <div><span>薪资配平</span><b style="color:#7ee2a8">校验通过</b></div>
    </div>
    <div class="card" style="background:#0f1621;margin-top:10px"><div class="card-h"><b>他们想要</b><span class="mini">你的球员</span></div>
      <div class="rowline"><button type="button" class="nm rowlink" data-team="${S.user}" data-name="${esc(o.want)}">${esc(o.want)}</button><span class="mini">${want ? posOf(want.n)+' · 评分 '+want.o+' · '+sal(want).toFixed(1)+'M' : ''}</span></div></div>
    <div class="card" style="background:#0f1621;margin-top:10px"><div class="card-h"><b>他们愿意送出</b></div>
      ${givePs.map(p=>`<div class="rowline"><button type="button" class="nm rowlink" data-team="${from}" data-name="${esc(p.n)}">${esc(p.n)}</button><span class="mini">${posOf(p.n)} · 评分 ${p.o} · ${sal(p).toFixed(1)}M</span></div>`).join('')}
      ${givePicks.map(p=>`<div class="rowline"><span class="nm">${p.year} ${p.round===1?'首轮':'次轮'}签</span><span class="mini">${p.orig} · ${LG.PICK_PROTECTION_CN[p.protection||'none']}</span></div>`).join('')}
      ${(!givePs.length && !givePicks.length) ? '<div class="empty">报价内容已失效（对方阵容变化）</div>' : ''}</div>
    <p class="mini" style="margin:10px 2px;line-height:1.8">接受立即成交；拒绝后对方收回报价；「去还价」会把双方筹码带入行政办公室的交易页，你可以自由增减后再提议。</p>
    <div class="btnrow">
      <button class="btn" id="aiOfferAccept">接受交易</button>
      <button class="btn ghost" id="aiOfferReject">拒绝</button>
      <button class="btn ghost" id="aiOfferCounter">去还价</button>
    </div>`;
    $('aiOfferBody').innerHTML = h;
    $('aiOfferBody').querySelectorAll('.rowlink').forEach(btn=>{
      btn.onclick = ()=> openPlayerDetailByName(btn.dataset.team, btn.dataset.name);
    });
    $('aiOfferPanel').classList.remove('hidden');
    $('aiOfferAccept').onclick = ()=>{
      const r = LG.resolveAiOffer(S, true);
      $('aiOfferPanel').classList.add('hidden');
      saveGame(); renderHub(); toast(r.msg);
      if(resumeCb) setTimeout(resumeCb, 60);
    };
    $('aiOfferReject').onclick = ()=>{
      const r = LG.resolveAiOffer(S, false);
      $('aiOfferPanel').classList.add('hidden');
      saveGame(); toast(r.msg);
      if(resumeCb) setTimeout(resumeCb, 60);
    };
    $('aiOfferCounter').onclick = ()=>{
      tradeTeam = o.from;
      tradeGive = [o.want];
      tradeGet = o.players.slice();
      tradeGivePicks = [];
      tradeGetPicks = (S.picks||[]).filter(p=>p.owner===o.from && o.picks.includes(LG.pickKey(p)));
      S.aiOffer = null;
      $('aiOfferPanel').classList.add('hidden');
      if(window.OfficeLeagueUI && window.OfficeLeagueUI.applyTradeOffer){
        window.OfficeLeagueUI.applyTradeOffer({ team: o.from, give: tradeGive.slice(), get: tradeGet.slice(), givePicks: tradeGivePicks.slice(), getPicks: tradeGetPicks.slice() });
      }
      officeStartPage = 'trade';
      view('vOffice');
      toast('双方筹码已带入行政办公室 · 交易页，增减后点「执行交易」');
    };
    $('aiOfferClose').onclick = ()=>{ if(S.aiOffer) S.aiOffer.dismissed = true; $('aiOfferPanel').classList.add('hidden'); };
  }
  function showDeadlineHit(resumeCb){
    // 截止日和 AI 报价可能由同一次模拟同时触发；先只展示截止日，
    // 关掉底层报价面板，避免两个弹窗叠在一起。报价本身仍保留在 S.aiOffer，
    // 继续模拟后会由 afterSimStep 重新弹出。
    if($('aiOfferPanel')) $('aiOfferPanel').classList.add('hidden');
    const ddl = LG.AI_TRADE_DEADLINE_DAY;
    $('deadlineBody').innerHTML = `<p style="line-height:1.9;color:#a9b6c9;margin:4px 2px">模拟已推进到<b>第 ${ddl} 日——交易截止日</b>。AI 之间的交易市场已经关闭，这是本赛季你最后完成交易的机会。要暂停模拟去交易台看看吗？</p>
      <div class="btnrow">
        <button class="btn" id="deadlineTrade">暂停模拟 · 前往交易</button>
        <button class="btn ghost" id="deadlineContinue">${resumeCb ? '继续模拟' : '继续游戏'}</button>
      </div>`;
    $('deadlinePanel').classList.remove('hidden');
    $('deadlineTrade').onclick = ()=>{ $('deadlinePanel').classList.add('hidden'); officeStartPage = 'trade'; view('vOffice'); };
    $('deadlineContinue').onclick = ()=>{ $('deadlinePanel').classList.add('hidden'); if(resumeCb) setTimeout(resumeCb, 40); };
    $('deadlineClose').onclick = ()=>{ $('deadlinePanel').classList.add('hidden'); };
  }
  function simRest(){
    let guard = 0;
    while(!LG.regularSeasonDone(S) && guard++ < 60){
      // 先处理上一次暂停留下的报价/截止日，避免恢复后先白模拟一段赛程。
      if(afterSimStep(S.day, simRest)) return;
      const preDay = S.day;
      LG.simThrough(S, S.day + 20);
      saveGame();
      if(afterSimStep(preDay, simRest)) return;
    }
    if(LG.finishRegularSeason && !LG.regularSeasonDone(S)) LG.finishRegularSeason(S);
    if(maybePromptSeasonEnd()) return;
    renderHub();
    toast('常规赛结束：' + S.teams[S.user].w + '-' + S.teams[S.user].l);
  }
  function watchNext(){
    LG.simToUserGame(S);
    const g = LG.nextUserGame(S);
    if(!g) return;
    const res = LG.playGame(S, g, false);
    S.day = Math.max(S.day, g.d);
    openGame(g, res, {mode:'league'});
  }

  /* ---------------- 季后赛 ---------------- */
  function poBoxRows(game, side){
    const box = game && game.box;
    if(!box) return [];
    const raw = Array.isArray(box[side]) ? box[side] : ((box[side] && box[side].rows) || []);
    return raw.map(r=>{
      if(!Array.isArray(r)) return r;
      return { n:r[0], pos:r[1]||'', min:+r[2]||0, pts:+r[3]||0,
        fgm:+r[4]||0, fga:+r[5]||0, tpm:+r[6]||0, tpa:+r[7]||0,
        ftm:+r[8]||0, fta:+r[9]||0, orb:+r[10]||0, drb:+r[11]||0,
        ast:+r[12]||0, stl:+r[13]||0, blk:+r[14]||0, to:+r[15]||0, pf:+r[16]||0 };
    }).filter(r=>r && r.n);
  }
  function poQuarterRows(game){
    return ((game && game.quarters) || []).map(q=>Array.isArray(q)
      ? {q:q[0], away:+q[1]||0, home:+q[2]||0}
      : q).filter(Boolean);
  }
  function poPosLabel(pos){
    return String(pos || '').replace(/^([A-Z]{2})([A-Z]{2})$/, '$1/$2');
  }
  function closePoDetail(){
    const panel = $('poDetailPanel');
    if(!panel) return;
    panel.classList.add('hidden');
    document.body.style.overflow = '';
  }
  function closePoMvp(){
    const panel = $('poMvpPanel');
    if(!panel) return;
    panel.classList.add('hidden');
    document.body.style.overflow = '';
  }
  function showFinalsMvp(){
    const po = S && S.playoffs, fm = po && LG.finalsMVP(S);
    if(!fm) return;
    const f = po.finals, ct = S.teams[fm.t] || {};
    const wins = fm.t === f.hi ? f.hs : f.ls;
    const losses = fm.t === f.hi ? f.ls : f.hs;
    $('poMvpSub').textContent = `${fm.t} ${ct.cn || ''} · 总决赛 ${wins}-${losses} · ${fm.gp} 场`;
    const stat = (v, label) => `<div class="po-mvp-stat"><b>${Number(v).toFixed(1)}</b><span>${label}</span></div>`;
    $('poMvpBody').innerHTML = `
      <div class="po-mvp-hero">${teamLogoTag(fm.t, 'po-mvp-logo')}<div><b>${esc(fm.n)}</b><span>${fm.t} ${esc(ct.cn || '')} · 总决赛 MVP</span></div></div>
      <div class="po-mvp-stats">${stat(fm.pts, '场均得分')}${stat(fm.reb, '场均篮板')}${stat(fm.ast, '场均助攻')}${stat(fm.stl, '场均抢断')}${stat(fm.blk, '场均盖帽')}${stat(fm.to, '场均失误')}</div>
      <div class="po-mvp-note"><b>评选口径：</b>只统计总冠军球队在总决赛系列赛的逐场 box，按“得分 + 0.7×篮板 + 0.9×助攻 + 2×抢断 + 2×盖帽 − 失误”累计排序；<b>${esc(fm.n)}</b> 以 ${fm.score.toFixed(1)} 综合分排在冠军球队首位。</div>`;
    $('poMvpPanel').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    hideToast();
  }
  function showPoGame(opts){
    const g = opts && opts.game;
    if(!g) return;
    hideToast();
    const s = opts.series || null;
    const label = opts.label || '季后赛';
    const awayAb = g.a || g.lo, homeAb = g.h || g.hi;
    if(!awayAb || !homeAb) return;
    const fm = s && S.playoffs && S.playoffs.finals === s ? LG.finalsMVP(S) : null;
    const awayRows = poBoxRows(g, 'away'), homeRows = poBoxRows(g, 'home');
    const qs = poQuarterRows(g);
    const awayWin = g.as > g.hs, homeWin = g.hs > g.as;
    const t = ab => S.teams[ab] || {cn:ab};
    const titleSuffix = opts.playin ? '' : opts.regular
      ? (g.d ? ' · 第 ' + g.d + ' 比赛日' : '')
      : ' · 第 ' + (g.no || (opts.index != null ? opts.index + 1 : 1)) + ' 场';
    $('poDetailTitle').textContent = label + titleSuffix;
    $('poDetailSub').textContent = (g.d ? dayLabel(g.d) + ' · ' : '') + awayAb + ' @ ' + homeAb + (s ? ' · 系列赛 ' + s.hs + '-' + s.ls : '');
    let h = `<div class="po-detail-score">
      <div class="po-detail-side away">${teamLogoTag(awayAb,'po-detail-logo')}<div><b>${awayAb}</b><small>${esc(t(awayAb).cn || awayAb)}</small></div></div>
      <div class="po-detail-scoremid"><strong>${g.as} - ${g.hs}</strong><small>${homeWin?'主队胜':awayWin?'客队胜':'平'}</small></div>
      <div class="po-detail-side home"><div><b>${homeAb}</b><small>${esc(t(homeAb).cn || homeAb)}</small></div>${teamLogoTag(homeAb,'po-detail-logo')}</div>
    </div>
    <div class="po-detail-meta"><span class="pill">${esc(label)}</span><span>${g.d ? dayLabel(g.d) : '日期未知'}</span>${g.poss ? `<span>回合 ${g.poss}</span>` : ''}${fm ? `<span>总决赛 MVP <b style="color:#ffd166">${esc(fm.n)}</b></span>` : ''}</div>`;
    let qh = qs.length ? `<table class="po-qtable"><thead><tr><th>球队</th>${qs.map(q=>`<th>${esc(q.q)}</th>`).join('')}<th>总分</th></tr></thead><tbody>` : '';
    if(qs.length){
      let pa = 0, ph = 0;
      qh += `<tr><td>${awayAb}</td>${qs.map(q=>{ const v=q.away-pa; pa=q.away; return `<td>${v}</td>`; }).join('')}<td><b>${g.as}</b></td></tr>`;
      qh += `<tr><td>${homeAb}</td>${qs.map(q=>{ const v=q.home-ph; ph=q.home; return `<td>${v}</td>`; }).join('')}<td><b>${g.hs}</b></td></tr></tbody></table>`;
    } else {
      qh = `<div class="po-detail-empty">该场没有保存分节比分。</div>`;
    }
    const best = gameBest(homeRows, awayRows, g.hs, g.as);
    let bestHtml = '<div class="po-detail-empty">该场没有保存逐球员数据。</div>';
    if(best){
      const bestTeam = homeRows.indexOf(best) >= 0 ? homeAb : awayAb;
      bestHtml = `<div class="po-detail-best"><strong>${esc(best.n)} <span class="mini">${esc(bestTeam)} · ${esc(poPosLabel(best.pos))}</span></strong><span>${best.pts} 分 · ${best.orb+best.drb} 板 · ${best.ast} 助 · ${best.stl} 断 · ${best.blk} 帽</span><span class="mini">${best.fgm}-${best.fga} 投篮 · ${best.tpm}-${best.tpa} 三分 · ${best.ftm}-${best.fta} 罚球</span></div>`;
    }
    h += `<div class="po-detail-grid">
      <div class="po-detail-card"><h4>分节比分</h4>${qh}</div>
      <div class="po-detail-card"><h4>本场最佳</h4>${bestHtml}${fm ? `<div class="po-detail-best" style="margin-top:10px;padding-top:9px;border-top:1px solid #1c3044"><h4 style="margin:0 0 5px">总决赛 MVP</h4><strong>${esc(fm.n)}</strong><span>${fm.pts.toFixed(1)} 分 · ${fm.reb.toFixed(1)} 板 · ${fm.ast.toFixed(1)} 助</span></div>` : ''}</div>
    </div>`;
    const mkBox = (side, ab, rows) => {
      let hh = `<div class="po-box-card"><h4>${teamLogoTag(ab,'po-box-logo')} ${ab} ${esc((S.teams[ab]||{}).cn||'')}</h4>`;
      if(!rows.length){ hh += '<div class="po-detail-empty">该场没有保存逐球员数据。</div></div>'; return hh; }
      let tp=0,tr=0,ta=0,ts=0,tb=0,tto=0,tfgm=0,tfga=0,t3=0,t3a=0,tft=0,tfta=0;
      hh += `<table class="po-box-table"><thead><tr><th>球员</th><th>时</th><th>分</th><th>板</th><th>助</th><th>断</th><th>帽</th><th>失</th><th>投</th><th>3分</th><th>罚</th></tr></thead><tbody>`;
      rows.forEach(p=>{
        tp+=p.pts; tr+=p.orb+p.drb; ta+=p.ast; ts+=p.stl; tb+=p.blk; tto+=p.to;
        tfgm+=p.fgm; tfga+=p.fga; t3+=p.tpm; t3a+=p.tpa; tft+=p.ftm; tfta+=p.fta;
        hh += `<tr><td title="${esc(p.n)}">${esc(p.n)}</td><td>${Math.round(p.min)}</td><td><b>${p.pts}</b></td><td>${p.orb+p.drb}</td><td>${p.ast}</td><td>${p.stl}</td><td>${p.blk}</td><td>${p.to}</td><td>${p.fgm}-${p.fga}</td><td>${p.tpm}-${p.tpa}</td><td>${p.ftm}-${p.fta}</td></tr>`;
      });
      hh += `</tbody><tfoot><tr><td>合计</td><td></td><td>${tp}</td><td>${tr}</td><td>${ta}</td><td>${ts}</td><td>${tb}</td><td>${tto}</td><td>${tfgm}-${tfga}</td><td>${t3}-${t3a}</td><td>${tft}-${tfta}</td></tr></tfoot></table></div>`;
      return hh;
    };
    h += `<div class="po-box-grid">${mkBox('away',awayAb,awayRows)}${mkBox('home',homeAb,homeRows)}</div>`;
    $('poDetailBody').innerHTML = h;
    $('poDetailPanel').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function showRegularGame(g){
    if(!g || !g.done) return;
    showPoGame({ game: g, label: '常规赛', regular: true });
  }

  /* ---------- 季后赛虚拟现场播报入口 ---------- */
  function poSeriesHost(s){
    const order = ['hi','hi','lo','lo','hi','lo','hi'];
    return s[order[Math.min((s.hs || 0) + (s.ls || 0), 6)]];
  }
  // 系列赛胜场优先按逐场比分重算。旧存档可能只更新了展示字段，
  // 或者 s.hs/s.ls 被旧版主客场计分写反；淘汰边缘不能依赖这些字段。
  function poSeriesWins(s){
    let hs = Number(s && s.hs) || 0;
    let ls = Number(s && s.ls) || 0;
    if(s && Array.isArray(s.games) && s.games.length){
      let ah = 0, al = 0, valid = 0;
      s.games.forEach(g=>{
        if(!g || !g.h || !g.a) return;
        const sh = Number(g.hs), sa = Number(g.as);
        if(!isFinite(sh) || !isFinite(sa) || sh === sa) return;
        valid++;
        const winner = sh > sa ? g.h : g.a;
        if(winner === s.hi) ah++;
        else if(winner === s.lo) al++;
      });
      if(valid) return { hs:ah, ls:al };
    }
    return { hs:hs, ls:ls };
  }
  // 季后赛关键节点：赛点 / 淘汰边缘 / 抢七。只对“我的球队”生效，避免全联盟提示刷屏。
  function poSeriesAlert(s, name){
    if(!s || s.done || !S) return null;
    const uid = S.user;
    if(s.hi !== uid && s.lo !== uid) return null;
    const score = poSeriesWins(s);
    const userHi = s.hi === uid;
    const uw = userHi ? score.hs : score.ls;
    const ow = userHi ? score.ls : score.hs;
    const next = uw + ow + 1;
    const prefix = name ? name + '：' : '';
    if(uw === 3 && ow === 3){
      return { level:'danger', title:'G7 生死战', text:prefix + '系列赛 3-3，本场落败即结束赛季，赢球晋级。' };
    }
    if(ow === 3){
      return { level:'danger', title:'淘汰边缘 · G' + next, text:prefix + '系列赛 ' + uw + '-' + ow + '，本场再负即被淘汰；赢球才能把系列赛拖入下一场。' };
    }
    if(uw === 3){
      return { level:'warn', title:'赛点 · G' + next, text:prefix + '系列赛 ' + uw + '-' + ow + '，本场获胜即晋级。' };
    }
    if(uw === 2 && ow === 2){
      return { level:'warn', title:'天王山 · G5', text:prefix + '系列赛 2-2，赢下本场拿到赛点。' };
    }
    return null;
  }
  function poPlayinAlert(){
    const po = S && S.playoffs;
    if(!po || !po.playinActive) return null;
    const uid = S.user;
    let found = null;
    ['E','W'].forEach(c=>{
      const p = po[c] && po[c].playin;
      if(!p || !p.games || found) return;
      p.games.forEach((g, idx)=>{
        if(g.done || found) return;
        let hi = g.hi, lo = g.lo;
        if(idx === 2){
          if(!p.games[0].done || !p.games[1].done) return;
          hi = p.games[0].loser; lo = p.games[1].winner;
        }
        if(!hi || !lo || (hi !== uid && lo !== uid)) return;
        found = idx === 1 || idx === 2
          ? { level:'danger', title:'附加赛生死战', text:(g.label || '附加赛') + '：本场落败即结束赛季。' }
          : { level:'warn', title:'附加赛关键战', text:(g.label || '附加赛') + '：赢球直接锁定 7 号种子，输球进入 8 号种子赛。' };
      });
    });
    return found;
  }
  function poNodeAlert(){
    const po = S && S.playoffs;
    if(!po || po.champion) return null;
    if(po.playinActive) return poPlayinAlert();
    const entry = (LG.currentSeries(S) || []).find(x=>x.series && (x.series.hi === S.user || x.series.lo === S.user));
    return entry ? poSeriesAlert(entry.series, entry.name) : null;
  }
  // 找“我的球队当前未结束的系列赛”。先走 currentSeries，再兜底扫描所有轮次，
  // 避免极旧存档 stage 与对阵不同步时，淘汰边缘被静默跳过。
  function poUserSeriesEntry(){
    const cur = (LG.currentSeries(S) || []).find(x=>x.series && !x.series.done && (x.series.hi === S.user || x.series.lo === S.user));
    if(cur) return cur;
    const po = S && S.playoffs;
    if(!po || po.playinActive) return null;
    let found = null;
    ['E','W'].forEach(c=>{
      ((po[c] && po[c].rounds) || []).forEach(r=>{
        (r.series || []).forEach(s=>{
          if(found || !s || s.done) return;
          if(s.hi === S.user || s.lo === S.user) found = { series:s, name:r.name, conf:c };
        });
      });
    });
    if(!found && po.finals && !po.finals.done && (po.finals.hi === S.user || po.finals.lo === S.user)){
      found = { series:po.finals, name:'总决赛', conf:'F' };
    }
    return found;
  }
  // 只拦截“下一场输球就结束赛季”的节点；赛点领先不拦，避免无意义打断。
  function poEliminationRisk(){
    const po = S && S.playoffs;
    if(!po) return null;
    if(po.playinActive){
      const a = poPlayinAlert();
      return a && a.level === 'danger' ? a : null;
    }
    const entry = poUserSeriesEntry();
    if(!entry) return null;
    const s = entry.series;
    const score = poSeriesWins(s);
    const userHi = s.hi === S.user;
    const ow = userHi ? score.ls : score.hs;
    if(ow < 3) return null;
    return poSeriesAlert(s, entry.name) || {
      level:'danger', title:'淘汰边缘 · G' + (score.hs + score.ls + 1),
      text:(entry.name || '季后赛') + '：系列赛 ' + score.hs + '-' + score.ls + '，下一场再输就结束赛季。'
    };
  }
  // 统一淘汰边缘确认框：所有自动模拟入口都走这里，避免只保护某一个按钮。
  function poConfirmElimination(actionText, onConfirm){
    const risk = poEliminationRisk();
    if(!risk) return false;
    hideToast();
    uiConfirm({
      title: risk.title || '淘汰边缘',
      message: (risk.text || '下一场再输就会结束本赛季。') + ' ' + (actionText || '继续模拟') + '可能直接结束你的赛季；建议暂停后使用「模拟本场」或「虚拟播报」逐场进行。',
      okText: actionText || '继续模拟',
      cancelText:'暂停模拟',
      plain:false,
      danger:true
    }).then(ok=>{ if(ok) onConfirm(); });
    return true;
  }
  function poAlertHtml(info){
    if(!info) return '';
    return `<div class="po-alert ${info.level}"><span class="po-alert-ico">${info.level==='danger'?'!':'◆'}</span><div><b>${esc(info.title)}</b><span>${esc(info.text)}</span></div></div>`;
  }
  function poLiveAlertHtml(info){
    if(!info) return '';
    return `<div class="po-live-alert ${info.level}"><b>${esc(info.title)}</b><span>${esc(info.text)}</span></div>`;
  }
  function poLiveCandidates(){
    const po = S && S.playoffs;
    if(!po) return [];
    const out = [];
    if(po.playinActive){
      ['E','W'].forEach(conf=>{
        const p = po[conf] && po[conf].playin;
        if(!p || !p.games) return;
        p.games.forEach((g, idx)=>{
          if(g.done) return;
          let hi = g.hi, lo = g.lo;
          if(idx === 2){
            if(!p.games[0].done || !p.games[1].done) return;
            hi = p.games[0].loser; lo = p.games[1].winner;
          }
          if(!hi || !lo) return;
          out.push({ kind:'playin', conf, idx, hi, lo, label:g.label || '附加赛', user:hi === S.user || lo === S.user });
        });
      });
    } else {
      LG.currentSeries(S).forEach(x=>{
        const s = x.series;
        if(!s || s.done) return;
        out.push({ kind:'series', series:s, name:x.name, hi:s.hi, lo:s.lo, user:s.hi === S.user || s.lo === S.user });
      });
    }
    out.forEach((e, i)=>{ e.key = 'live' + i; });
    return out;
  }
  // 我的系列赛已结束、但本轮其他系列赛还没打完：播报栏必须以我的球队为主体，不能拿别人的对阵顶替
  function poUserWait(){
    const po = S && S.playoffs;
    if(!po || po.playinActive || po.champion) return null;
    const uid = S.user;
    if(LG.currentSeries(S).some(x=>x.series && !x.series.done && (x.series.hi===uid || x.series.lo===uid))) return null;
    const all = [];
    ['E','W'].forEach(c=>{
      ((po[c] && po[c].rounds) || []).forEach((r, ri)=>{
        (r.series || []).forEach(s=>{ if(s.hi===uid || s.lo===uid) all.push({s, ri, name:r.name}); });
      });
    });
    if(po.finals && (po.finals.hi===uid || po.finals.lo===uid)) all.push({s:po.finals, ri:3, name:'总决赛'});
    const done = all.filter(x=>x.s.done).sort((a,b)=>b.ri-a.ri)[0];
    if(!done || done.s.winner !== uid) return null;
    return {
      series:done.s, ri:done.ri,
      nextName: done.ri>=3 ? '总冠军' : ['分区半决赛','分区决赛','总决赛'][done.ri],
      opp: done.s.hi===uid ? done.s.lo : done.s.hi
    };
  }
  function poWaitDesk(w){
    const uid = S.user;
    const uw = w.series.hi===uid ? w.series.hs : w.series.ls;
    const ow = w.series.hi===uid ? w.series.ls : w.series.hs;
    return `<div class="po-live-desk is-wait">
      <div class="po-live-mark"><span class="po-live-dot"></span><b>王朝 LIVE</b><em>虚拟现场播报</em></div>
      <div class="po-live-fixture">
        <div class="po-live-side">${teamLogoTag(uid,'po-live-logo')}<div><b>${esc(uid)}</b><small>${esc((S.teams[uid] || {}).cn || '')}</small></div></div>
        <div class="po-live-mid"><b>已晋级</b><small>${esc(w.nextName)} · 对手待定</small></div>
        <div class="po-live-side home"><div><b>TBD</b><small>等待系列赛胜者</small></div><span class="po-live-tbd">?</span></div>
      </div>
      <div class="po-live-meta"><span class="po-live-tag">我的系列赛</span><button type="button" class="btn po-live-go" data-po-round="1">模拟本轮，确定对手</button></div>
      <div class="po-live-note">你已 ${uw}-${ow} 淘汰 ${esc(w.opp)}，晋级${esc(w.nextName)}；另一组系列赛尚未结束，对手待定。</div>
    </div>`;
  }
  function poLiveDesk(cands){
    const po = S && S.playoffs;
    const wait = poUserWait();
    if(wait && !cands.some(x=>x.user)) return poWaitDesk(wait);
    if(!cands.length){
      const champ = po && po.champion;
      const note = champ
        ? `赛季已结束 · 总冠军 <b>${esc(champ)} ${esc((S.teams[champ] || {}).cn || '')}</b>`
        : (po && po.playinActive ? '附加赛已完成 · 点击「模拟本轮」进入首轮' : '当前没有待播比赛');
      return `<div class="po-live-desk is-off"><div class="po-live-mark"><span class="po-live-dot"></span><b>王朝 LIVE</b><em>虚拟现场播报</em></div><div class="po-live-note">${note}</div></div>`;
    }
    const live = cands.find(x=>x.user) || cands[0];
    let leftAb = live.lo, rightAb = live.hi, leftScore = 0, rightScore = 0;
    let mid = 'VS', sub = '', detail = '';
    if(live.kind === 'series'){
      const s = live.series, host = poSeriesHost(s);
      const away = host === s.hi ? s.lo : s.hi;
      const total = s.hs + s.ls, nextNo = total + 1;
      leftAb = away; rightAb = host;
      leftScore = host === s.hi ? s.ls : s.hs;
      rightScore = host === s.hi ? s.hs : s.ls;
      mid = `${leftScore} : ${rightScore}`;
      sub = `${live.name || '季后赛'} · G${nextNo} · ${host} 主场`;
      if(total === 0) detail = `系列赛开打，G1 在 ${host} 主场。`;
      else if(s.hs === 3 && s.ls === 3) detail = '系列赛 3-3，G7 抢七大战。';
      else if(s.hs === 3 || s.ls === 3) detail = `系列赛 ${s.hs}-${s.ls}，G${nextNo} 赛点战。`;
      else if(s.hs === 2 && s.ls === 2) detail = '系列赛 2-2，G5 天王山，胜者拿到赛点。';
      else detail = `系列赛 ${s.hs}-${s.ls}，G${nextNo} 即将开打。`;
    } else {
      sub = `附加赛 · ${live.label}`;
      mid = 'VS';
      detail = '胜者继续前进，败者结束赛季。';
    }
    const tag = live.user ? '我的比赛' : '联盟焦点';
    const node = live.user ? poNodeAlert() : null;
    return `<div class="po-live-desk">
      <div class="po-live-mark"><span class="po-live-dot"></span><b>王朝 LIVE</b><em>虚拟现场播报</em></div>
      <div class="po-live-fixture">
        <div class="po-live-side">${teamLogoTag(leftAb,'po-live-logo')}<div><b>${esc(leftAb)}</b><small>${esc((S.teams[leftAb] || {}).cn || '')}</small></div></div>
        <div class="po-live-mid"><b>${mid}</b><small>${esc(sub)}</small></div>
        <div class="po-live-side home"><div><b>${esc(rightAb)}</b><small>${esc((S.teams[rightAb] || {}).cn || '')}</small></div>${teamLogoTag(rightAb,'po-live-logo')}</div>
      </div>
      ${poLiveAlertHtml(node)}
      <div class="po-live-meta"><span class="po-live-tag">${tag}</span><button type="button" class="btn po-live-go" data-po-live="${live.key}">进入虚拟现场</button></div>
      <div class="po-live-note">${detail}</div>
    </div>`;
  }
  function startPoBroadcast(entry){
    if(!entry){ toast('当前没有可播报的季后赛'); return; }
    const neutral = !entry.user;
    hideToast();
    closePoDetail();
    closePoMvp();
    if(entry.kind === 'playin'){
      const out = LG.playPlayinGame(S, entry.conf, entry.idx, false);
      if(!out){ toast('这场附加赛还不能进行'); return; }
      saveGame();
      openGame({ h:out.h, a:out.a, hs:out.hs, as:out.as }, out.res, { mode:'playin', playinGame:out.game, neutral });
      return;
    }
    const s = entry.series;
    if(!s || s.done){ toast('该系列赛已结束'); return; }
    const out = LG.playSeriesGame(S, s, false);
    if(!out) return;
    saveGame();
    openGame({ h:out.h, a:out.a, hs:out.hs, as:out.as }, out.res, {
      mode:'series', series:s, championship:entry.name === '总决赛', neutral
    });
  }
  function poSeriesResultText(s, out){
    const uid = S.user;
    if(!s || (s.hi !== uid && s.lo !== uid)){
      const win = out.hs > out.as ? out.h : out.a;
      return '模拟本场：' + out.a + ' ' + out.as + ' - ' + out.hs + ' ' + out.h + ' · ' + win + ' 胜 · 系列赛 ' + s.hs + '-' + s.ls;
    }
    const userHi = s.hi === uid;
    const uw = userHi ? s.hs : s.ls, ow = userHi ? s.ls : s.hs;
    if(s.done) return uw > ow
      ? '系列赛结束：你以 ' + uw + '-' + ow + ' 晋级下一轮'
      : '系列赛结束：你以 ' + uw + '-' + ow + ' 被淘汰，赛季结束';
    if(ow === 3) return '系列赛 ' + uw + '-' + ow + ' · 下一场淘汰边缘：再输就结束赛季';
    if(uw === 3) return '系列赛 ' + uw + '-' + ow + ' · 下一场赛点：赢球晋级';
    return '模拟本场：' + out.a + ' ' + out.as + ' - ' + out.hs + ' ' + out.h + ' · 系列赛 ' + s.hs + '-' + s.ls;
  }
  function simPoEntry(entry, force){
    if(!entry){ toast('当前没有可模拟的季后赛'); return; }
    // 单场模拟也保护玩家：如果这一场就是淘汰边缘，先确认再打。
    if(!force && entry.user && poConfirmElimination('继续模拟本场', ()=>simPoEntry(entry, true))) return;
    hideToast();
    if(entry.kind === 'playin'){
      const out = LG.playPlayinGame(S, entry.conf, entry.idx, true);
      if(!out){ toast('这场附加赛还不能进行'); return; }
      saveGame(); renderPo(); renderHub();
      const win = out.hs > out.as ? out.h : out.a;
      toast('模拟本场：' + out.a + ' ' + out.as + ' - ' + out.hs + ' ' + out.h + ' · ' + win + ' 胜');
      return;
    }
    const s = entry.series;
    if(!s || s.done){ toast('该系列赛已结束'); return; }
    const out = LG.playSeriesGame(S, s, true);
    if(!out) return;
    const resultMsg = poSeriesResultText(s, out);
    LG.advanceRoundIfDone(S);
    saveGame(); renderPo(); renderHub();
    toast(resultMsg);
  }
  function simulatePoRound(force){
    if(!S || !S.playoffs) return;
    // 把保护放在模拟函数本身：不管从顶部按钮、等待席按钮还是其他入口进来，都不能静默淘汰玩家。
    if(!force && poConfirmElimination('继续模拟本轮', ()=>simulatePoRound(true))) return;
    if(S.playoffs.playinActive){
      const r = LG.simPlayin(S);
      saveGame(); renderPo(); renderHub();
      toast(r.msg || '附加赛结束');
      return;
    }
    LG.currentSeries(S).forEach(x=>LG.autoSeries(S, x.series));
    LG.advanceRoundIfDone(S);
    saveGame(); renderPo(); renderHub();
    toast('本轮模拟完成');
  }
  function simPoGame(){
    const cands = poLiveCandidates();
    simPoEntry(cands.find(x=>x.user) || cands[0]);
  }
  function simulatePoAll(force){
    if(!S || !S.playoffs) return;
    if(!force && poConfirmElimination('继续模拟整个季后赛', ()=>simulatePoAll(true))) return;
    toast('正在模拟季后赛…');
    setTimeout(()=>{
      let guard = 0;
      if(S.playoffs && S.playoffs.playinActive) LG.simPlayin(S);
      while(S.phase !== 'done' && guard++ < 80){
        LG.currentSeries(S).forEach(x=>LG.autoSeries(S, x.series));
        if(!LG.advanceRoundIfDone(S)) break;
      }
      saveGame(); renderPo(); renderHub();
      toast(S.champion ? ('总冠军：' + S.champion) : '季后赛结束');
    }, 40);
  }

  function poAwardsHtml(){
    const a = S.seasonAwards || (LG.awardsOf && LG.awardsOf(S,S.season));
    if(!a) return '';
    const line = p => p ? `<span class="aw-player"><b>${esc(p.n)}</b><i>${esc(p.t||'')}</i></span>` : '<span class="aw-empty">—</span>';
    const group = (title, list) => `<div class="aw-team"><span class="aw-label">${title}</span><div class="aw-names">${(list||[]).map(line).join('')}</div></div>`;
    const major = [['MVP','最有价值球员',a.mvp],['DPOY','最佳防守球员',a.dpoy],['MIP','进步最快球员',a.mip],['ROY','最佳新秀',a.roy],['最佳第六人','最佳第六人',a.sixth]];
    let h = `<section class="po-awards card"><div class="aw-head"><div><b>${LG.seasonLabel ? LG.seasonLabel(S) : ('第 '+S.season+' 赛季')} 常规赛奖项</b><span>季后赛开打前结算 · 完整阵容可在下方展开</span></div><span class="aw-badge">已结算</span></div><div class="aw-major">`;
    major.forEach(x=>{ h += `<div class="aw-mvp"><span>${x[0]}</span><b>${x[2]?esc(x[2].n):'—'}</b><i>${x[2]?esc(x[2].t||''):x[1]}</i></div>`; });
    h += `</div><details class="aw-details"><summary>最佳阵容 · 最佳防守阵容 · 最佳新秀阵容</summary><div class="aw-groups">`;
    h += group('最佳阵容一阵', a.allNba1) + group('最佳阵容二阵', a.allNba2) + group('最佳阵容三阵', a.allNba3);
    h += group('最佳防守一阵', a.allDef1) + group('最佳防守二阵', a.allDef2) + group('最佳防守三阵', a.allDef3 || (a.allDef||[]).slice(10,15));
    h += group('最佳新秀阵容', a.allRookie);
    h += `</div></details></section>`;
    return h;
  }

  function renderPo(){
    const po = S.playoffs;
    if(!po){ $('poBody').innerHTML = '<div style="color:#8a96aa">还没有生成季后赛对阵。</div>'; $('poWatch').disabled = true; $('poWatch').textContent = '虚拟现场播报'; $('poSimGame').disabled = true; return; }
    if(!S.seasonAwards && LG.recordAwards){
      try { LG.recordAwards(S); saveGame(); } catch(e) { /* 旧存档缺少统计时不影响对阵图 */ }
    }
    // 旧存档 / 中途退出可能停在“本轮全部打完但没推进”，先自愈一轮，避免播报栏拿别人的对阵顶替我的下一轮
    if(!po.playinActive && !po.champion && LG.advanceRoundIfDone(S)) saveGame();
    $('poStage').textContent = po.playinActive ? '附加赛' : (po.stage < 3 ? ['首轮','分区半决赛','分区决赛'][po.stage] : (po.stage===3?'总决赛':'赛季结束'));

    const liveCands = poLiveCandidates();
    const liveMap = new Map(liveCands.map(x=>[x.key, x]));
    const seriesMap = new Map(), playinMap = new Map();
    let seriesSeq = 0;
    function gameLine(g, attrs, n){
      const awayWin = g.as > g.hs, homeWin = g.hs > g.as;
      const gno = g.no || n;
      return `<button type="button" class="po-game-line" ${attrs} title="点击查看本场技术统计">
        <span class="gno">G${gno}</span><span class="gdate">${g.d ? dayLabel(g.d) : '—'}</span>
        <span class="gscore"><b class="${awayWin?'win':''}">${g.a} ${g.as}</b> <span style="color:#425469">-</span> <b class="${homeWin?'win':''}">${g.hs} ${g.h}</b></span>
        <span class="gview">详情 ›</span></button>`;
    }
    function seriesHtml(s, my, label){
      if(!s) return '';
      const done = s.done;
      const sid = 's' + (++seriesSeq);
      seriesMap.set(sid, {series:s, label:label || '季后赛'});
      const games = (s.games || []).length
        ? s.games.map((g,i)=>gameLine(g, `data-sid="${sid}" data-gi="${i}"`, i+1)).join('')
        : '<div class="po-games-empty">系列赛尚未开始</div>';
      const live = liveCands.find(x=>x.kind==='series' && x.series===s);
      const liveBtn = live ? `<div class="po-live-actions">
        <button type="button" class="po-sim-btn" data-po-sim="${live.key}" title="只模拟这一场">模拟本场</button>
        <button type="button" class="po-live-btn" data-po-live="${live.key}" title="进入虚拟现场播报"><span>●</span>虚拟现场播报 · G${s.hs + s.ls + 1}<i>进入 ›</i></button>
      </div>` : '';
      return `<div class="series ${my?'me':''}" data-sid="${sid}">
        <div class="r ${done && s.winner===s.hi?'win':''} ${done && s.winner!==s.hi?'lose':''}" style="${teamTintStyle(s.hi,'40')}">${teamLogoTag(s.hi,'po-team-logo')}<span>${s.hi}</span><b>${s.hs}</b></div>
        <div class="r ${done && s.winner===s.lo?'win':''} ${done && s.winner!==s.lo?'lose':''}" style="${teamTintStyle(s.lo,'40')}">${teamLogoTag(s.lo,'po-team-logo')}<span>${s.lo}</span><b>${s.ls}</b></div>
        <div class="po-games">${games}</div>${liveBtn}
      </div>`;
    }
    function playinHtml(c){
      const p = po[c].playin;
      const confClass = c === 'E' ? 'po-east' : 'po-west';
      let s = `<div class="po-conf ${confClass}"><h3>${c==='E'?'东部':'西部'}附加赛</h3><div class="card" style="margin:0 0 10px">`;
      p.games.forEach((g,i)=>{
        const hi = i===2 ? (g.hi || (p.games[0].done ? p.games[0].loser : '待定')) : g.hi;
        const lo = i===2 ? (g.lo || (p.games[1].done ? p.games[1].winner : '待定')) : g.lo;
        const key = 'p' + c + i;
        playinMap.set(key, {game:g, label:`${c==='E'?'东部':'西部'}附加赛 · ${g.label}`, playin:true});
        const inner = `<span class="po-playin-label">${g.label}</span><span class="po-playin-line">${teamLogoTag(hi,'po-team-logo sm')} ${hi} ${g.done?g.hs:''} — ${g.done?g.as:''} ${lo} ${teamLogoTag(lo,'po-team-logo sm')}</span>`;
        const live = !g.done && liveCands.find(x=>x.kind==='playin' && x.conf===c && x.idx===i);
        s += g.done
          ? `<button type="button" class="po-playin-row" data-playin="${key}" title="点击查看本场技术统计">${inner}<span class="gview">详情 ›</span></button>`
          : live
            ? `<div class="po-playin-live"><button type="button" class="po-playin-row live" data-po-live="${live.key}" title="进入虚拟现场播报">${inner}<span class="gview">播报 ›</span></button><button type="button" class="po-sim-btn" data-po-sim="${live.key}" title="只模拟这一场">模拟本场</button></div>`
            : `<div class="po-playin-row disabled">${inner}</div>`;
      });
      if(p.done) s += `<div class="mini" style="padding:6px 0;color:#7ee2a8">7 号种子 ${p.seed7} · 8 号种子 ${p.seed8}</div>`;
      s += `</div></div>`;
      return s;
    }
    let h = '';
    h += poAlertHtml(poNodeAlert());
    h += poAwardsHtml();
    let finalsHtml = '', champHtml = '';
    if(po.playinActive){
      h += playinHtml('E') + playinHtml('W');
    } else {
      const rounds = ['首轮','半决赛','决赛'];
      const col = (c,i,label,extra) => {
        const cf = po[c];
        let inner = '';
        (cf.rounds[i].series || []).forEach(s=>{ inner += seriesHtml(s, s.hi===S.user||s.lo===S.user, (c==='E'?'东部':'西部') + ' · ' + rounds[i]); });
        if(!inner) inner = '<div class="po-bracket-empty">待定</div>';
        return `<div class="po-bracket-col ${c==='E'?'po-bracket-east':'po-bracket-west'} ${extra||''}"><div class="lbl">${label}</div>${inner}</div>`;
      };
      h += `<div class="po-bracket-hint">由外到内：首轮 → 半决赛 → 分区决赛 → 总决赛 · 左右滑动查看完整对阵</div>`;
      h += `<div class="po-bracket">`;
      h += col('E',0,'东部首轮') + col('E',1,'东部半决赛') + col('E',2,'东部决赛');
      h += `<div class="po-bracket-col po-bracket-finals"><div class="lbl">总决赛</div>${po.finals?seriesHtml(po.finals, po.finals.hi===S.user||po.finals.lo===S.user,'总决赛'):'<div class="po-bracket-empty">东西部冠军待定</div>'}</div>`;
      h += col('W',2,'西部决赛') + col('W',1,'西部半决赛') + col('W',0,'西部首轮');
      h += `</div>`;
    }
    if(po.finals && po.playinActive){
      finalsHtml = `<div class="po-conf po-finals"><h3>总决赛</h3><div class="po-finals-card">${seriesHtml(po.finals, po.finals.hi===S.user||po.finals.lo===S.user, '总决赛')}</div></div>`;
    }
    if(po.champion){
      const fm = LG.finalsMVP(S);
      const champWins = po.champion === po.finals.hi ? po.finals.hs : po.finals.ls;
      const champLosses = po.champion === po.finals.hi ? po.finals.ls : po.finals.hs;
      champHtml = `<div class="champ"><div class="cup">🏆</div><div><b>${po.champion} ${S.teams[po.champion].cn}</b> 夺得 ${LG.seasonLabel(S)} 赛季总冠军<br>
        <span class="champ-meta">总决赛 ${champWins}-${champLosses} · 总决赛 MVP <b>${fm?esc(fm.n):'—'}</b>${fm?` <span style="color:#8ca3b9">${fm.pts.toFixed(1)} 分 · ${fm.reb.toFixed(1)} 板 · ${fm.ast.toFixed(1)} 助</span>`:' <span style="color:#6d849b">旧存档未保存总决赛逐场数据</span>'}${fm?' <button type="button" class="mvp-open" data-mvp-open="1" title="查看总决赛 MVP 详情">MVP详情 ›</button>':''}</span></div></div>`;
    }
    // 总决赛已经放进对称对阵图的正中间；冠军横幅手机端置顶、桌面端保持在底部。
    h = muIsOn() ? champHtml + finalsHtml + h : h + finalsHtml + champHtml;
    $('poBody').innerHTML = poLiveDesk(liveCands) + h;
    if(muIsOn()) requestAnimationFrame(()=>{
      const br = $('poBody').querySelector('.po-bracket');
      if(br && br.scrollWidth > br.clientWidth) br.scrollLeft = (br.scrollWidth - br.clientWidth) / 2;
    });
    $('poBody').onclick = e=>{
      const rb = e.target.closest('[data-po-round]');
      if(rb){
        const b = $('poSimRound');
        if(b && !b.disabled) b.click();
        return;
      }
      const sb = e.target.closest('[data-po-sim]');
      if(sb){
        const item = liveMap.get(sb.dataset.poSim);
        if(item) simPoEntry(item);
        return;
      }
      const lb = e.target.closest('[data-po-live]');
      if(lb){
        const item = liveMap.get(lb.dataset.poLive);
        if(item) startPoBroadcast(item);
        return;
      }
      const mb = e.target.closest('[data-mvp-open]');
      if(mb){ showFinalsMvp(); return; }
      const line = e.target.closest('.po-game-line[data-sid]');
      if(line){
        const item = seriesMap.get(line.dataset.sid);
        if(item) showPoGame({game:item.series.games[+line.dataset.gi], series:item.series, label:item.label, index:+line.dataset.gi});
        return;
      }
      const pl = e.target.closest('.po-playin-row[data-playin]');
      if(pl){
        const item = playinMap.get(pl.dataset.playin);
        if(item) showPoGame(item);
      }
    };

    const userLive = liveCands.find(x=>x.user);
    const waitInfo = poUserWait();
    $('poWatch').disabled = !liveCands.length;
    $('poWatch').textContent = liveCands.length
      ? (userLive ? (userLive.kind==='playin' ? '虚拟播报我的附加赛' : '虚拟播报我的比赛') : (waitInfo ? '观看联盟焦点' : '虚拟现场播报'))
      : (waitInfo ? '等待下一轮' : (po.champion || S.phase==='done' ? '季后赛已结束' : '等待下一场'));
    $('poSimGame').disabled = !liveCands.length || S.phase === 'done';
    const simT = liveCands.find(x=>x.user) || liveCands[0];
    $('poSimGame').title = simT
      ? (simT.kind === 'playin' ? `模拟附加赛：${simT.label}` : `模拟焦点战：${simT.hi} vs ${simT.lo} · G${simT.series.hs + simT.series.ls + 1}`)
      : '当前没有可模拟的季后赛';
    $('poSimRound').disabled = S.phase==='done';
    $('poSimAll').disabled = S.phase==='done';
  }

  $('poDetailClose').onclick = closePoDetail;
  $('poDetailPanel').onclick = e=>{ if(e.target === $('poDetailPanel')) closePoDetail(); };
  $('poMvpClose').onclick = closePoMvp;
  $('poMvpPanel').onclick = e=>{ if(e.target === $('poMvpPanel')) closePoMvp(); };
  document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && !$('poDetailPanel').classList.contains('hidden')) closePoDetail(); });
  document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && !$('poMvpPanel').classList.contains('hidden')) closePoMvp(); });


  $('poSimRound').onclick = ()=>simulatePoRound();
  $('poSimAll').onclick = ()=>simulatePoAll();
  $('poSimGame').onclick = ()=>simPoGame();
  $('poWatch').onclick = ()=>{
    const cands = poLiveCandidates();
    const entry = cands.find(x=>x.user) || cands[0];
    if(!entry){ toast('当前没有可播报的季后赛'); return; }
    startPoBroadcast(entry);
  };

  /* ---------------- 比赛浮层 ---------------- */
  function gs(s){ return s.pts + 0.7*(s.orb+s.drb) + 0.9*s.ast + 2*s.stl + 2*s.blk - s.to; }
  // 本场最佳只能从胜方球员中产生；平局时退回双方全部球员。
  function gameBest(homeRows, awayRows, homeScore, awayScore){
    const h = Array.isArray(homeRows) ? homeRows : [];
    const a = Array.isArray(awayRows) ? awayRows : [];
    const rows = homeScore > awayScore ? h : awayScore > homeScore ? a : h.concat(a);
    return rows.slice().sort((x,y)=>gs(y)-gs(x))[0] || null;
  }

  /* ---------- 虚拟现场播报：球场、球员、球和现场解说联动 ---------- */
  function bcShortName(n){
    const s = String(n || '').trim();
    if(/·/.test(s)){ const p=s.split('·'); return p[p.length-1] || s; }
    if(/[\u4e00-\u9fff]/.test(s)) return s.length > 2 ? s.slice(-2) : s;
    const p = s.split(/\s+/);
    return p.length > 1 ? p[p.length - 1] : (p[0] || '');
  }
  function bcInitials(n){
    const s = String(n || '?').trim();
    if(/·/.test(s)) return s.split('·').map(x=>x[0] || '').join('').slice(0,2).toUpperCase();
    if(/[\u4e00-\u9fff]/.test(s)) return s.slice(0,2);
    return s.split(/\s+/).map(x=>x[0] || '').join('').slice(0,2).toUpperCase();
  }
  function bcClearBallTimers(){
    if(cur && cur.bc && typeof BC3D !== 'undefined') BC3D.cancel();
  }
  function bcResetBall(){
    if(cur && cur.bc && typeof BC3D !== 'undefined') BC3D.resetBall();
  }
  function bcCreatePlayers(){
    if(typeof BC3D === 'undefined' || !$('ovCanvas')) return;
    cur.bc = BC3D.init({
      canvas:$('ovCanvas'), callout:$('ovCourtCall'), game:cur.game,
      box:cur.res.box, colors:COLORS, onScore:bcFlashScore
    });
  }
  function bcLayout(shot){
    if(cur && cur.bc && typeof BC3D !== 'undefined') BC3D.layout(shot);
  }
  function bcStopRender(){
    if(typeof BC3D !== 'undefined') BC3D.stop();
  }
  function bcResize(){
    if(cur && cur.bc && typeof BC3D !== 'undefined') BC3D.resize();
  }
  window.addEventListener('resize', ()=>{ if(cur && cur.bc) bcResize(); });
  function bcFlashScore(){
    const el = document.querySelector('.bc-score');
    if(!el) return;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }
  function bcCall(e){
    const el = $('ovCall');
    if(!el) return;
    const txt = String(e.txt || '').replace(/^[\s\u3000]*└\s*/, '');
    el.textContent = txt || '比赛进行中…';
    el.className = 'bc-now' + (e.key ? ' key' : '') + (/失误|不中|犯规|盖掉/.test(txt) ? ' bad' : '');
    if($('ovCallTag')) $('ovCallTag').textContent = cur.q + ' · LIVE';
  }
  function bcShoot(shot){
    if(!cur || !cur.bc || typeof BC3D === 'undefined') return;
    BC3D.shoot(shot, speed);
  }
  function bcAnimate(e, idx){
    if(!cur || !cur.bc) return;
    const shot = (cur.res.shots || []).find(s=>s.i === idx);
    if(shot) cur.bc.offense = shot.team;
    else cur.bc.offense = cur.bc.offense === cur.game.h ? cur.game.a : cur.game.h;
    bcLayout(shot);
    bcCall(e);
    if($('ovPossession')) $('ovPossession').textContent = cur.bc.offense + ' 球权';
    if(shot) bcShoot(shot);
    else {
      bcClearBallTimers();
      if(typeof BC3D !== 'undefined') BC3D.call(
        /盖掉/.test(e.txt || '') ? 'BLOCKED!' : /抢断/.test(e.txt || '') ? 'STEAL!' : /失误/.test(e.txt || '') ? 'TURNOVER' : '',
        /盖掉|抢断|失误/.test(e.txt || '') ? 'bad' : ''
      );
      if(/失误|盖掉/.test(e.txt || '')) bcFlashScore();
    }
  }

  // 强制本场胜利：改写本场结果，并把已经写入的常规赛战绩一起纠正。
  function bcPatchRegular(homeAb, awayAb, oldHome, oldAway, newHome, newAway){
    if(!S || !S.teams) return;
    const H = S.teams[homeAb], A = S.teams[awayAb];
    if(!H || !A) return;
    const oldHomeWin = oldHome > oldAway;
    const newHomeWin = newHome > newAway;
    if(oldHomeWin === newHomeWin) return;
    const oldW = oldHomeWin ? H : A, oldL = oldHomeWin ? A : H;
    const newW = newHomeWin ? H : A, newL = newHomeWin ? A : H;
    oldW.w = Math.max(0, (oldW.w || 0) - 1);
    oldW.l = (oldW.l || 0) + 1;
    newW.l = Math.max(0, (newW.l || 0) - 1);
    newW.w = (newW.w || 0) + 1;
    if(oldHomeWin){ H.hw = Math.max(0, (H.hw || 0) - 1); A.al = Math.max(0, (A.al || 0) - 1); }
    else { H.hl = Math.max(0, (H.hl || 0) - 1); A.aw = Math.max(0, (A.aw || 0) - 1); }
    if(newHomeWin){ H.hw = (H.hw || 0) + 1; A.al = (A.al || 0) + 1; }
    else { H.hl = (H.hl || 0) + 1; A.aw = (A.aw || 0) + 1; }
    const dh = newHome - oldHome, da = newAway - oldAway;
    H.pf = (H.pf || 0) + dh; H.pa = (H.pa || 0) + da;
    A.pf = (A.pf || 0) + da; A.pa = (A.pa || 0) + dh;
    const preH = (H.last10 || []).slice(0, -1);
    const preA = (A.last10 || []).slice(0, -1);
    const trailing = (arr, ch)=>{
      let n = 0;
      for(let i = arr.length - 1; i >= 0 && arr[i] === ch; i--) n++;
      return n;
    };
    const newWPre = newW === H ? preH : preA;
    const newLPre = newL === H ? preH : preA;
    const wRun = trailing(newWPre, 'W');
    const lRun = trailing(newLPre, 'L');
    newW.streak = wRun ? wRun + 1 : 1;
    newL.streak = lRun ? -(lRun + 1) : -1;
    [H, A].forEach(t=>{ if(t.last10 && t.last10.length) t.last10.pop(); });
    if(H.last10) H.last10.push(newHomeWin ? 'W' : 'L');
    if(A.last10) A.last10.push(newHomeWin ? 'L' : 'W');
    const day = cur && cur.game ? cur.game.d : null;
    if(day != null && S.daily && S.daily[day]){
      const rec = S.daily[day].find(x=>x.h === homeAb && x.a === awayAb);
      if(rec){ rec.hs = newHome; rec.as = newAway; }
    }
    const user = S.user;
    if(user === homeAb || user === awayAb){
      const userHome = user === homeAb;
      const oppAb = userHome ? awayAb : homeAb;
      const oldScore = userHome ? oldHome + '-' + oldAway : oldAway + '-' + oldHome;
      const newScore = userHome ? newHome + '-' + newAway : newAway + '-' + newHome;
      const un = (S.teams[user].city || '') + (S.teams[user].cn || user);
      const on = (S.teams[oppAb].city || '') + (S.teams[oppAb].cn || oppAb);
      const item = (S.news || []).find(n=>n.cat === '战报' && n.txt.indexOf(un) >= 0 && n.txt.indexOf(on) >= 0 && n.txt.indexOf(oldScore) >= 0);
      if(item){
        const wasWin = userHome ? oldHome > oldAway : oldAway > oldHome;
        const nowWin = userHome ? newHome > newAway : newAway > newHome;
        item.txt = item.txt.replace(oldScore, newScore);
        if(wasWin !== nowWin) item.txt = item.txt.replace(wasWin ? '击败' : '不敌', nowWin ? '击败' : '不敌');
      }
    }
  }
  function bcPatchSeries(homeAb, awayAb, oldHome, oldAway, newHome, newAway){
    const s = cur && cur.series;
    if(!s) return;
    const oldWinAb = oldHome > oldAway ? homeAb : awayAb;
    const newWinAb = newHome > newAway ? homeAb : awayAb;
    if(oldWinAb === newWinAb) return;
    const oldSide = oldWinAb === s.hi ? 'hs' : 'ls';
    const newSide = newWinAb === s.hi ? 'hs' : 'ls';
    s[oldSide] = Math.max(0, (s[oldSide] || 0) - 1);
    s[newSide] = (s[newSide] || 0) + 1;
    const last = (s.games && s.games.length) ? s.games[s.games.length - 1] : null;
    if(last){ last.hs = newHome; last.as = newAway; }
    s.done = s.hs >= 4 || s.ls >= 4;
    s.winner = s.done ? (s.hs >= 4 ? s.hi : s.lo) : null;
  }
  function bcPatchPlayin(homeAb, awayAb, newHome, newAway){
    const g = cur && cur.playinGame;
    if(!g) return;
    g.hs = newHome; g.as = newAway;
    g.winner = newHome > newAway ? g.hi : g.lo;
    g.loser = newHome > newAway ? g.lo : g.hi;
  }
  function forceWinGame(){
    if(!cur || cur.over) return;
    const user = S && S.user;
    const homeAb = cur.game.h, awayAb = cur.game.a;
    if(!user || (homeAb !== user && awayAb !== user)){
      toast('这不是你的比赛，无法强制胜利');
      return;
    }
    const oldHome = Number(cur.res.score[1]) || 0;
    const oldAway = Number(cur.res.score[0]) || 0;
    const userHome = homeAb === user;
    const userPts = userHome ? oldHome : oldAway;
    const oppPts = userHome ? oldAway : oldHome;
    let newHome = oldHome, newAway = oldAway;
    if(userPts <= oppPts){
      const target = oppPts + 1;
      if(userHome) newHome = target; else newAway = target;
      cur.res.score = [newAway, newHome];
      const qs = cur.res.quarters;
      if(qs && qs.length){
        const last = qs[qs.length - 1];
        if(userHome) last.home = (last.home || 0) + (newHome - oldHome);
        else last.away = (last.away || 0) + (newAway - oldAway);
      }
      if(cur.mode === 'series') bcPatchSeries(homeAb, awayAb, oldHome, oldAway, newHome, newAway);
      else if(cur.mode === 'playin') bcPatchPlayin(homeAb, awayAb, newHome, newAway);
      else bcPatchRegular(homeAb, awayAb, oldHome, oldAway, newHome, newAway);
    }
    cur.game.hs = newHome; cur.game.as = newAway;
    cur.forceWin = true;
    finishGame();
    toast('已强制判定 ' + user + ' 本场获胜');
  }

  function openGame(game, res, opts){
    clearTimeout(timer);
    bcClearBallTimers();
    cur = {
      game, res, idx:0, lastQ:'', over:false, day: game.d || null,
      live:{home:{}, away:{}}, score:[0,0], q:'Q1', paused:false,
      mode:(opts&&opts.mode)||'league', series:(opts&&opts.series)||null,
      playinGame:(opts&&opts.playinGame)||null, championship:!!(opts&&opts.championship), forceWin:false,
      neutral:!!(opts&&opts.neutral)
    };
    ['home','away'].forEach(k=>res.box[k].forEach(s=>{
      cur.live[k][s.n] = {n:s.n, min:0, pts:0, fgm:0, fga:0, tpm:0, tpa:0, ftm:0, fta:0, orb:0, drb:0, ast:0, stl:0, blk:0, to:0, pf:0};
    }));
    $('ovAway').textContent = game.a; $('ovHome').textContent = game.h;
    $('ovAway').style.color = COLORS[game.a] || '#fff';
    $('ovHome').style.color = COLORS[game.h] || '#fff';
    const awayLogo = $('ovAwayLogo'), homeLogo = $('ovHomeLogo');
    if(awayLogo){ awayLogo.style.display=''; awayLogo.src=teamLogoSrc(game.a); awayLogo.alt=(S.teams[game.a]||{}).cn||game.a; }
    if(homeLogo){ homeLogo.style.display=''; homeLogo.src=teamLogoSrc(game.h); homeLogo.alt=(S.teams[game.h]||{}).cn||game.h; }
    $('ovChampion').classList.remove('on');
    $('ov').scrollTop = 0;
    $('ovChampionTeam').textContent = '';
    $('ovAwayMeta').textContent = '客队 · ' + S.teams[game.a].cn;
    $('ovHomeMeta').textContent = '主队 · ' + S.teams[game.h].cn;
    $('ovVenue').textContent = (S.teams[game.h].cn || game.h) + ' 主场 · 虚拟现场';
    $('ovAwayScore').textContent = '0'; $('ovHomeScore').textContent = '0';
    $('ovQ').textContent = 'Q1'; $('ovClock').textContent = '12:00';
    $('ovFeed').innerHTML = ''; $('finishBar').classList.remove('on'); $('finishBar').innerHTML = '';
    ['ovChampionKicker','ovChampionTeam','ovChampionScore','ovChampionMvp'].forEach(id=>{ if($(id)) $(id).textContent = ''; });
    if($('ovChampionKicker')) $('ovChampionKicker').textContent = '本场获胜';
    if($('ovDoneMobile')) $('ovDoneMobile').hidden = true;
    $('ovCall').textContent = '比赛开始，双方跳球…'; $('ovCallTag').textContent = 'Q1 · LIVE';
    $('ovPossession').textContent = game.h + ' 球权';
    $('ovLiveMini').textContent = '● LIVE';
    $('ovPossessionBar').classList.remove('final');
    $('ovPause').disabled = false; $('ovPause').textContent = '暂停'; $('ovPause').classList.remove('on');
    $('ovForceWin').disabled = !!cur.neutral;
    $('ovForceWin').textContent = cur.neutral ? '观战模式' : '强制获得本场胜利';
    $('ovForceWin').title = cur.neutral ? '联盟比赛仅供观战' : '';
    $('ovForceWin').classList.remove('on');
    $('ov').classList.remove('paused');
    $('ov').classList.remove('hidden');
    document.querySelectorAll('.ov-side .tab').forEach(t=>t.classList.toggle('on', t.dataset.pane==='box'));
    document.querySelectorAll('.ov-side .pane').forEach(p=>p.classList.toggle('on', p.id==='paneBox'));
    bcCreatePlayers();
    bcLayout(null);
    bcResetBall();
    renderOvBox(); renderOvQ();
    clearTimeout(timer);
    play();
  }

  function applyEvent(e){
    if(e.d) e.d.forEach(d=>{
      const side = d[0] === cur.game.h ? 'home' : 'away';
      const s = cur.live[side][d[1]];
      if(s) s[d[2]] = (s[d[2]] || 0) + d[3];
    });
    cur.score = e.s.slice();
    cur.q = e.t.split(' ')[0];
  }
  function lineHtml(e){
    const isSub = /^\s*└/.test(e.txt || '');
    const txt = String(e.txt || '').replace(/^[\s\u3000]*└\s*/, isSub ? '↳ ' : '');
    return `<div class="line${e.key?' key':''}${isSub?' sub':''}"><span class="tm">${isSub?'':e.t.split(' ')[1]}</span><span class="tx">${txt}</span></div>`;
  }
  function lineNode(e){
    const t = document.createElement('template');
    t.innerHTML = lineHtml(e);
    return t.content.firstElementChild;
  }
  function addLine(e){
    const f = $('ovFeed'); f.appendChild(lineNode(e)); f.scrollTop = f.scrollHeight;
  }
  function dividerHtml(q){
    return `<div class="qdiv">${({Q1:'第一节',Q2:'第二节',Q3:'第三节',Q4:'第四节'})[q] || q}</div>`;
  }
  function dividerNode(q){
    const t = document.createElement('template');
    t.innerHTML = dividerHtml(q);
    return t.content.firstElementChild;
  }
  function addDivider(q){
    $('ovFeed').appendChild(dividerNode(q));
  }
  function play(){
    clearTimeout(timer);
    if(!cur || cur.paused) return;
    if(cur.idx >= cur.res.events.length){ finishGame(); return; }
    const e = cur.res.events[cur.idx++];
    const q = e.t.split(' ')[0];
    if(q !== cur.lastQ){ cur.lastQ = q; addDivider(q); }
    addLine(e); applyEvent(e); bcAnimate(e, cur.idx - 1);
    $('ovAwayScore').textContent = e.s[0];
    $('ovHomeScore').textContent = e.s[1];
    $('ovQ').textContent = q;
    $('ovClock').textContent = e.t.split(' ')[1] || '';
    if((e.d && e.d.length) || cur.idx % 5 === 0) renderOvBox();
    if(cur.idx % 17 === 0) renderOvQ();
    timer = setTimeout(play, speed);
  }
  function renderOvBox(){
    if(!cur) return;
    const src = side => cur.over
      ? cur.res.box[side]
      : Object.keys(cur.live[side]).map(k=>cur.live[side][k]).sort((a,b)=>b.min-a.min);
    const mk = (label, rows, abbr)=>{
      let h = `<div class="bc-box-block"><div class="tteam">${abbr} ${label}</div><table class="bc-box-table"><colgroup>
        <col class="c-nm"><col class="c-min"><col class="c-pts"><col class="c-reb"><col class="c-ast"><col class="c-fg"><col class="c-t3"><col class="c-ft"><col class="c-stl"><col class="c-blk"><col class="c-to">
        </colgroup><thead><tr class="grp">
        <th class="nm"></th><th colspan="4">基础</th><th colspan="3">投篮</th><th colspan="3">防守</th></tr>
        <tr><th class="nm">球员</th><th title="出场时间">时间</th><th title="得分">得分</th><th title="篮板">篮板</th><th title="助攻">助攻</th><th title="投篮命中-出手">投篮</th><th title="三分命中-出手">三分</th><th title="罚球命中-出手">罚球</th><th title="抢断">抢断</th><th title="盖帽">盖帽</th><th title="失误">失误</th></tr></thead><tbody>`;
      let tp=0,tr=0,ta=0,tfgm=0,tfga=0,t3=0,t3a=0,tft=0,tfta=0,tst=0,tbl=0,tto=0;
      rows.forEach(s=>{
        tp+=s.pts; tr+=s.orb+s.drb; ta+=s.ast; tfgm+=s.fgm; tfga+=s.fga; t3+=s.tpm; t3a+=s.tpa; tft+=s.ftm; tfta+=s.fta;
        tst+=s.stl; tbl+=s.blk; tto+=s.to;
        h += `<tr><td class="nm" title="${esc(s.n)}">${esc(bcShortName(s.n))}</td><td>${s.min.toFixed(0)}</td><td>${s.pts}</td><td>${s.orb+s.drb}</td><td>${s.ast}</td>
          <td>${s.fgm}-${s.fga}</td><td>${s.tpm}-${s.tpa}</td><td>${s.ftm}-${s.fta}</td><td>${s.stl}</td><td>${s.blk}</td><td>${s.to}</td></tr>`;
      });
      h += `</tbody><tfoot class="tsum"><tr><td class="nm">合计</td><td></td><td>${tp}</td><td>${tr}</td><td>${ta}</td>
        <td>${tfgm}-${tfga}</td><td>${t3}-${t3a}</td><td>${tft}-${tfta}</td><td>${tst}</td><td>${tbl}</td><td>${tto}</td></tr></tfoot></table></div>`;
      return h;
    };
    const pane = $('paneBox');
    const st = pane ? pane.scrollTop : 0;
    const sl = pane ? pane.scrollLeft : 0;
    $('paneBox').innerHTML = '<div class="bc-scroll-hint">← 左右滑动查看完整数据 →</div>' + mk('客队', src('away'), cur.game.a) + mk('主队', src('home'), cur.game.h);
    if(pane){ pane.scrollTop = st; pane.scrollLeft = sl; }
  }
  function renderOvQ(){
    if(!cur) return;
    const qs = cur.res.quarters;
    let n = qs.length;
    if(!cur.over){
      let qi = ['Q1','Q2','Q3','Q4'].indexOf(cur.q);
      if(cur.q.indexOf('OT') === 0) qi = 3 + parseInt(cur.q.slice(2), 10);
      n = Math.max(0, Math.min(qi, qs.length));
    }
    const cols = qs.slice(0, n);
    const base = cols.length ? cols[cols.length-1] : {away:0,home:0};
    const curQ = cur.over ? null : [cur.score[0]-base.away, cur.score[1]-base.home];
    let h = `<table><thead><tr><th class="nm">球队</th>${cols.map(q=>`<th>${q.q}</th>`).join('')}${curQ?'<th>进行中</th>':''}<th>总分</th></tr></thead><tbody>`;
    const row = (label, key, i2)=>{
      let prev = 0;
      let tds = cols.map(q=>{ const v=q[key]-prev; prev=q[key]; return `<td>${v}</td>`; }).join('');
      if(curQ) tds += `<td>${curQ[i2]}</td>`;
      const total = cur.over ? (qs.length?qs[qs.length-1][key]:0) : cur.score[i2];
      return `<tr><td class="nm">${label}</td>${tds}<td><b>${total}</b></td></tr>`;
    };
    h += row(cur.game.a,'away',0) + row(cur.game.h,'home',1) + '</tbody></table>';
    h += `<div style="margin-top:12px;color:#5d6879;font-size:11.5px">回合数 ${cur.res.possessions} · 数据源 2kratings.com</div>`;
    $('paneQ').innerHTML = h;
  }

  function finishGame(){
    clearTimeout(timer);
    if(!cur || cur.over) return;
    const feed = $('ovFeed');
    let html = '';
    while(cur.idx < cur.res.events.length){
      const e = cur.res.events[cur.idx++];
      const q = e.t.split(' ')[0];
      if(q !== cur.lastQ){ cur.lastQ = q; html += dividerHtml(q); }
      html += lineHtml(e);
      applyEvent(e);
    }
    // 一次性插入剩余播报，避免逐条 append + scrollHeight 触发几十次同步布局。
    if(html) feed.insertAdjacentHTML('beforeend', html);
    feed.scrollTop = feed.scrollHeight;
    cur.over = true;
    cur.paused = false;
    bcClearBallTimers();
    $('ovPause').disabled = true;
    $('ovPause').textContent = '已结束';
    $('ovPause').classList.remove('on');
    $('ovForceWin').disabled = true;
    $('ovForceWin').textContent = cur.forceWin ? '已强制判定' : '已结束';
    $('ov').classList.remove('paused');
    $('ovAwayScore').textContent = cur.res.score[0];
    $('ovHomeScore').textContent = cur.res.score[1];
    $('ovQ').textContent = '终场'; $('ovClock').textContent = '';
    $('ovPossession').textContent = '终场';
    $('ovLiveMini').textContent = 'FINAL';
    $('ovPossessionBar').classList.add('final');
    if($('ovCall')) {
      $('ovCall').textContent = '终场！' + cur.game.a + ' ' + cur.res.score[0] + ' - ' + cur.res.score[1] + ' ' + cur.game.h;
      $('ovCall').className = 'bc-now final';
      $('ovCallTag').textContent = 'FINAL';
    }
    renderOvBox(); renderOvQ();

    const win = cur.res.score[1] > cur.res.score[0] ? cur.game.h : cur.game.a;
    const all = cur.res.box.home.concat(cur.res.box.away);
    const mvp = gameBest(cur.res.box.home, cur.res.box.away, cur.res.score[1], cur.res.score[0]) || all[0] || { n: '—', pts: 0, orb: 0, drb: 0, ast: 0 };
    const champSeries = cur.championship && cur.series && cur.series.done ? cur.series : null;
    const champAbbr = champSeries ? (champSeries.winner || win) : '';
    const finalAbbr = champAbbr || win;
    const finalTeam = S.teams[finalAbbr] || {};
    const champBox = $('ovChampion');
    if($('ovChampionKicker')) $('ovChampionKicker').textContent = champAbbr ? '总冠军' : '本场获胜';
    $('ovChampionTeam').textContent = finalAbbr + (finalTeam.cn ? ' · ' + finalTeam.cn : '');
    if($('ovChampionScore')) $('ovChampionScore').textContent = `${cur.game.a} ${cur.res.score[0]} : ${cur.res.score[1]} ${cur.game.h}`;
    if($('ovChampionMvp')) $('ovChampionMvp').innerHTML = `<span>本场最佳</span><b>${esc(mvp.n)}</b><em>${mvp.pts} 分 · ${mvp.orb+mvp.drb} 板 · ${mvp.ast} 助</em>`;
    champBox.classList.add('on');
    $('ov').scrollTop = 0;
    const bar = $('finishBar');
    let risk = null;
    if(cur.mode === 'series' && cur.series){
      const uid = S.user;
      if(cur.series.hi === uid || cur.series.lo === uid){
        if(cur.series.done && win !== uid) risk = { level:'danger', title:'赛季结束', text:'系列赛被淘汰，本场成为本赛季最后一场。' };
        else if(cur.series.done && win === uid) risk = { level:'warn', title:'晋级', text:'系列赛获胜，继续下一轮。' };
        else risk = poSeriesAlert(cur.series, cur.championship ? '总决赛' : '季后赛');
      }
    }
    const riskLine = risk ? `<div class="po-finish-alert"><b>${esc(risk.title)}</b> ${esc(risk.text)}</div>` : '';
    bar.innerHTML = `<div class="who">比赛结束　${cur.game.a} ${cur.res.score[0]} - ${cur.res.score[1]} ${cur.game.h}${riskLine}</div>
      <button class="btn" id="ovDone">继续</button>`;
    bar.classList.add('on');
    $('ovDone').onclick = closeGame;
    if($('ovDoneMobile')) $('ovDoneMobile').hidden = false;
  }
  function closeGame(){
    clearTimeout(timer);
    bcClearBallTimers();
    bcStopRender();
    $('ov').classList.add('hidden');
    $('ovChampion').classList.remove('on');
    if($('ovDoneMobile')) $('ovDoneMobile').hidden = true;
    const mode = cur ? cur.mode : 'league';
    const day = cur ? cur.day : null;
    cur = null;
    if(S){
      if(mode === 'league' && day) LG.finishDay(S, day);
      saveGame();
      renderHub();
      if(mode === 'series' || mode === 'playin'){
        if(mode === 'series') LG.advanceRoundIfDone(S);
        saveGame();
        view('vPo'); renderPo();
      }
    }
  }

  $('ovSkip').onclick = ()=>finishGame();
  $('ovForceWin').onclick = ()=>adUnlock('forceWin', '强制获得本场胜利', forceWinGame);
  $('ovPause').onclick = ()=>{
    if(!cur || cur.over) return;
    cur.paused = !cur.paused;
    clearTimeout(timer);
    $('ovPause').textContent = cur.paused ? '继续' : '暂停';
    $('ovPause').classList.toggle('on', cur.paused);
    $('ov').classList.toggle('paused', cur.paused);
    if(!cur.paused) play();
  };
  const ovBackToLeague = ()=>{
    if(cur && !cur.over) finishGame();
    else closeGame();
  };
  $('ovBack').onclick = ovBackToLeague;
  if($('ovBackMobile')) $('ovBackMobile').onclick = ovBackToLeague;
  if($('ovDoneMobile')) $('ovDoneMobile').onclick = closeGame;
  document.querySelectorAll('.ov-side .tab').forEach(t=>{
    t.onclick = ()=>{
      document.querySelectorAll('.ov-side .tab').forEach(x=>x.classList.remove('on'));
      t.classList.add('on');
      document.querySelectorAll('.ov-side .pane').forEach(p=>p.classList.toggle('on', p.id === 'pane' + (t.dataset.pane==='box'?'Box':'Q')));
      if(t.dataset.pane==='q') renderOvQ();
    };
  });
  document.querySelectorAll('.bc-speed .chip[data-speed]').forEach(b=>{
    b.onclick = ()=>{
      document.querySelectorAll('.bc-speed .chip[data-speed]').forEach(x=>x.classList.remove('on'));
      b.classList.add('on'); speed = +b.dataset.speed;
      if(cur && !cur.over && !cur.paused){ clearTimeout(timer); play(); }
    };
  });

  /* ---------------- 六大模块（两级菜单 + 子页面） ---------------- */
  const SUBDEF = {
    office: [['overview', '概览'], ['tasks', '待办任务'], ['finance', '财务'], ['business', '经营与升级'], ['facilities', '设施'], ['staff', '教练组'], ['cba', '劳资协议'], ['auto', '自动化'], ['gm', 'GM 关系']],
    coach: [['tactics', '战术板'], ['rotation', '轮换与时间'], ['matchups', '对位安排'], ['conditions', '条件执教'], ['plan', '比赛计划'], ['roles', '球员角色'], ['development', '团队发展']],
    scout: [['opp', '对手报告'], ['bigboard', '选秀大榜'], ['combine', '联合试训'], ['watch', '关注名单'], ['tasks', '考察任务']],
    train: [['team', '团队训练'], ['individual', '个人特训'], ['focus', '周训练计划'], ['load', '负荷与伤病'], ['development', '球员发展'], ['log', '训练记录']],
    stats: [['power', '实力榜'], ['standings', '联盟排名'], ['team', '球队数据'], ['player', '球员数据'], ['schedule', '赛程与赛果'], ['daily', '每日战报'], ['awards', '奖项与历史'], ['career', '生涯轨迹'], ['injuries', '伤病历史'], ['recap', '赛季回顾']],
    news: [['all', '头条'], ['trades', '交易'], ['rumors', '流言'], ['awards', '奖项榜']]
  };
  let subSel = { office: 'overview', coach: 'tactics', scout: 'opp', train: 'team', stats: 'power', news: 'all' };
  let officeStartPage = null;
  let statsConf = 'E', schedDay = null, trainSel = null, trainIntensity = 'normal', scoutQ = '', scoutPos = 'ALL', newsCat = '全部', scoutBoardMine = false;
  let progressSel = null, progressPos = 'ALL', progressTab = '球员名单', progressTeam = null;

  const FAC_COST = [0, 8, 16, 28, 45];
  const FAC_META = {
    training: { n: '训练馆', icon: '🏋', desc: lv => '每周训练点 ' + (2 + Math.floor((lv - 1) / 2)) + ' 点' },
    medical: { n: '医疗中心', icon: '🩺', desc: lv => '体力衰减 ×' + (1.08 - 0.03 * (lv - 1)).toFixed(2) },
    scouting: { n: '球探部', icon: '🔎', desc: lv => '每周考察点 ' + (2 + Math.floor((lv - 1) / 2)) + ' 点' },
    arena: { n: '主场馆', icon: '🏟', desc: lv => '门票收入 ×' + (1 + 0.12 * (lv - 1)).toFixed(2) }
  };
  const TAC_META = [
    { k: 'pace', n: '比赛节奏', opts: [['fast', '快打'], ['normal', '常规'], ['slow', '慢打']] },
    { k: 'offense', n: '进攻重心', opts: [['balanced', '均衡'], ['three', '三分'], ['inside', '内线']] },
    { k: 'defense', n: '防守策略', opts: [['man', '人盯人'], ['zone', '联防'], ['press', '全场紧逼']] },
    { k: 'star', n: '球星使用', opts: [['high', '高'], ['normal', '常规'], ['low', '平均']] }
  ];

  function updateSeasonTag(){
    if(!S) return;
    $('seasonTag').textContent = LG.seasonLabel(S) + ' 赛季' + (S.phase === 'done' ? ' · 已结束' : S.phase === 'offseason' ? ' · 休赛期' : '');
  }
  function moneyTag(){
    if(!S) return;
    const sheet = LG.capSheet(S);
    const capTxt = sheet.tax ? (sheet.payroll > sheet.tax ? '超税' : '税下') : '无税线';
    $('teamTag').textContent = S.user + ' · 资金 ' + S.money.toFixed(1) + 'M · 薪资 ' + sheet.payroll.toFixed(1) + 'M · ' + capTxt;
    const mm = $('muMoney'), mp = $('muPayroll'), mc = $('muCap');
    if(mm){ mm.textContent = S.money.toFixed(1) + 'M'; mm.className = S.money >= 0 ? 'good' : 'bad'; }
    if(mp){ mp.textContent = sheet.payroll.toFixed(1) + 'M'; mp.className = ''; }
    if(mc){ mc.textContent = capTxt; mc.className = capTxt === '超税' ? 'bad' : (capTxt === '税下' ? 'good' : ''); }
  }
  function afterAction(msg){
    if(!demoMode) saveGame();
    moneyTag();
    const v = document.querySelector('.view:not(.hidden)').id;
    if(v==='vOffice') renderOffice();
    if(v==='vCoach') renderCoach();
    if(v==='vScout') renderScout();
    if(v==='vTrain') renderTrain();
    if(v==='vStats') renderStats();
    if(v==='vNews') renderNews();
    if(v==='vCalendar') renderCalendar();
    if(v==='vDraft') renderDraft();
    if(v==='vFA') renderFA();
    if(v==='vHistory') renderHistory();
    if(msg) toast(msg);
  }
  function modHead(title, desc){
    return `<div class="mod-head"><h2>${title}</h2><p>${desc}</p></div>`;
  }
  function subnav(key){
    return `<div class="subnav">` + SUBDEF[key].map(x =>
      `<button data-sub="${x[0]}" class="${subSel[key]===x[0]?'on':''}">${x[1]}</button>`).join('') + `</div>`;
  }
  function bindSub(key, rerender){
    const box = $(key + 'Body');
    box.querySelectorAll('[data-sub]').forEach(b => {
      b.onclick = () => { subSel[key] = b.dataset.sub; rerender(); };
    });
  }

  /* ================= 行政办公室 ================= */
  function officePlayerSource(name){
    const lists = [S.basePlayers || [], S.extraPlayers || []];
    if(window.GAME_DATA && GAME_DATA.players) lists.push(GAME_DATA.players);
    for(const list of lists){
      const p = list.find(x => x && x.n === name);
      if(p) return p;
    }
    return null;
  }
  function applyOfficePlayerEdit(p, patch){
    if(!S || !p || !p.n) return;
    const target = officePlayerSource(p.n);
    if(target){
      if(patch.a) target.a = Object.assign({}, patch.a);
      if(patch.dna) target.dna = Object.assign({}, patch.dna);
      if(patch.badges){
        target.badges = patch.badges.map(b => ({ id: b.id, level: Math.max(1, Math.min(4, Math.round(+b.level || 1))) }));
      }
      ['h','wt','age','o'].forEach(k => { if(patch[k] != null && isFinite(+patch[k])) target[k] = +patch[k]; });
    }
    if(!demoMode) saveGame();
  }
  function renderOffice(){
    if(!window.OfficeLeagueUI){
      $('officeBody').innerHTML = '<div class="empty">行政办公室界面未加载。</div>';
      return;
    }
    const initial = officeStartPage; officeStartPage = null;
    $('officeBody').innerHTML = '';
    window.OfficeLeagueUI.render($('officeBody'), S, {
      afterAction: function(msg){ afterAction(msg); },
      onPlayerEdit: function(p, patch){ applyOfficePlayerEdit(p, patch); },
      initialPage: initial || '',
      mountClassic: function(host){ renderClassicInto(host); },
      mountMultiTrade: function(host){ renderMultiTradeInto(host); }
    });
  }
  function renderClassicInto(host){
    const cashAmt = Math.max(0.1, Math.round(3 * (((S.eraInfo && S.eraInfo.cap) || 180) / 180) * 10) / 10);
    host.innerHTML = '<div class="fo27-classic-head">' +
      modHead('经营', '资金、设施、老板与教练组') +
      '<button class="fo27-classic-cash ad-use" type="button" data-office-cash title="点击增加 ' + cashAmt.toFixed(1) + 'M 可用资金">获得资金 +' + cashAmt.toFixed(1) + 'M</button>' +
      '</div>' + subnav('office') + '<div id="officePane"></div>';
    bindSub('office', function(){ renderClassicInto(host); });
    const cashBtn = host.querySelector('[data-office-cash]');
    if(cashBtn) cashBtn.onclick = () => {
      adUnlock('cash', '获得资金 +' + cashAmt.toFixed(1) + 'M', () => {
        S.money = Math.round(((Number(S.money) || 0) + cashAmt) * 10) / 10;
        afterAction('获得资金 +' + cashAmt.toFixed(1) + 'M');
      });
    };
    const P = host.querySelector('#officePane');
    if(subSel.office === 'finance') officeFinance(P);
    else if(subSel.office === 'tasks') officeTasks(P);
    else if(subSel.office === 'business') officeBusiness(P);
    else if(subSel.office === 'facilities') officeFacilities(P);
    else if(subSel.office === 'staff') officeStaff(P);
    else if(subSel.office === 'cba') officeCba(P);
    else if(subSel.office === 'auto') officeAuto(P);
    else if(subSel.office === 'gm') officeGm(P);
    else officeOverview(P);
  }
  function officeKpis(){
    const t = S.teams[S.user], gp = t.w + t.l;
    const st = LG.standings(S, t.conf), mine = st.find(r => r.abbr === S.user);
    const payroll = LG.payrollOf(S.user, S), ovr = LG.teamOvr(S.user);
    const appr = Math.round(S.approval);
    const apprCls = appr >= 70 ? 'good' : appr >= 40 ? 'warn' : 'bad';
    return { t, gp, mine, payroll, ovr, appr, apprCls };
  }
  function officeOverview(P){
    const k = officeKpis();
    let h = `<div class="kpis">
      <div class="kpi ${S.money>=0?'good':'bad'}"><span>可用资金</span><b>${S.money.toFixed(1)}M</b><small>门票 + 分成 − 运营成本</small></div>
      <div class="kpi"><span>薪资总额</span><b>${k.payroll.toFixed(1)}M</b><small>阵容评分 ${k.ovr}</small></div>
      <div class="kpi ${k.apprCls}"><span>老板满意度</span><b>${k.appr}</b><small>${k.appr>=70?'非常信任':k.appr>=55?'基本满意':k.appr>=40?'有些不耐烦':'帅位不稳'}</small></div>
      <div class="kpi"><span>赛季目标</span><b>${S.goals.wins} 胜</b><small>${S.goals.playoff} · 目前 ${k.t.w}-${k.t.l}</small></div>
    </div>`;
    h += `<div class="two">
      <div class="card"><div class="card-h"><b>老板与目标</b><span class="spacer"></span><span class="mini">满意度 ${k.appr}/100</span></div>
        <div class="panel"><div class="meter gold"><i style="width:${k.appr}%"></i></div></div>
        <div style="padding:2px 14px 12px">
          <div class="goal"><span class="g">常规赛胜场 ≥ ${S.goals.wins}</span><span class="${k.t.w>=S.goals.wins?'ok':'no'}">${k.t.w} 胜</span></div>
          <div class="goal"><span class="g">季后赛：${S.goals.playoff}</span><span class="${k.mine.rank<=Math.round((S.eraInfo.playoffTeams||16)/2)?'ok':'no'}">${(k.t.conf==='E'?'东部':'西部')}第 ${k.mine.rank}</span></div>
          <div class="goal"><span class="g">保持财政健康（资金 ≥ 0）</span><span class="${S.money>=0?'ok':'no'}">${S.money.toFixed(1)}M</span></div>
          <div class="goal"><span class="g">赛季进度</span><span style="color:#8a96aa">${k.gp}/82 场</span></div>
        </div>
      </div>
      <div class="card"><div class="card-h"><b>经营快照</b><span class="spacer"></span>
        <button class="chip" data-goto="finance">财务明细</button></div>
        <div class="panel" style="font-size:12px;line-height:2;color:#a9b6c9">
          ${officeFinanceLines().map(x=>`<div>${x}</div>`).join('')}
        </div>
      </div>
    </div>`;
    h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>设施概况</b><span class="spacer"></span>
      <button class="chip" data-goto="facilities">去升级</button></div><div class="panel">
      ${Object.keys(FAC_META).map(k2=>{
        const lv = S.facilities[k2];
        return `<div class="rowline"><span class="nm">${FAC_META[k2].n}</span><span class="mini">Lv.${lv}/5</span>
          <span style="color:#8a96aa;font-size:11px">${FAC_META[k2].desc(lv)}</span></div>`;
      }).join('')}
    </div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-goto]').forEach(b => {
      b.onclick = () => { subSel.office = b.dataset.goto; renderOffice(); };
    });
  }
  function officeFinanceLines(){
    const t = S.teams[S.user], gp = t.w + t.l, wp = gp ? t.w/gp : 0.5;
    const ms = ((S.eraInfo && S.eraInfo.cap) || 180) / 180;
    const ps = Math.sqrt(ms);
    const gate = 1.15 * ps * (1 + 0.12*(S.facilities.arena-1)) * (0.82 + 0.36*wp);
    const cost = (0.62 + 0.02*(S.facilities.training + S.facilities.medical + S.facilities.scouting - 3)) * ps;
    return [
      `主场门票系数：<b style="color:#e9eef7">${(1+0.12*(S.facilities.arena-1)).toFixed(2)}×</b>`,
      `预估主场收入：<b style="color:#7ee2a8">${gate.toFixed(2)}M</b> / 场`,
      `客场分成：<b style="color:#7ee2a8">${(0.32*ps).toFixed(2)}M</b> / 场`,
      `每场运营成本：<b style="color:#ffb454">${cost.toFixed(2)}M</b>`,
      `单场净额（主/客）：<b style="color:#e9eef7">${(gate-cost).toFixed(2)} / ${(0.32*ps-cost).toFixed(2)}M</b>`
    ];
  }
  function officeFinance(P){
    const t = S.teams[S.user], gp = t.w + t.l, wp = gp ? t.w/gp : 0.5;
    const ms = ((S.eraInfo && S.eraInfo.cap) || 180) / 180;
    const ps = Math.sqrt(ms);
    const gate = 1.15 * ps * (1 + 0.12*(S.facilities.arena-1)) * (0.82 + 0.36*wp);
    const cost = (0.62 + 0.02*(S.facilities.training + S.facilities.medical + S.facilities.scouting - 3)) * ps;
    const payroll = LG.payrollOf(S.user, S);
    const sh = LG.capSheet(S);
    const cap = sh.cap, tax = sh.tax;
    const rows = LG.payrollTable(S);
    const seasonNet = 41*(gate-cost) + 41*(0.32*ps-cost);
    let h = `<div class="two">
      <div class="card"><div class="card-h"><b>收支结构</b></div><div class="panel" style="font-size:12px;line-height:2;color:#a9b6c9">
        ${officeFinanceLines().join('<br>')}
        <div style="margin-top:8px;border-top:1px solid #1a2230;padding-top:8px">
          赛季预估净收入：<b style="color:${seasonNet>=0?'#7ee2a8':'#ff8b7b'}">${seasonNet>=0?'+':''}${seasonNet.toFixed(1)}M</b>
          <div class="mini" style="margin-top:4px">按当前胜率与设施等级线性推算，不含季后赛奖金。</div>
        </div>
      </div></div>
      <div class="card"><div class="card-h"><b>工资帽</b><span class="spacer"></span><span class="mini">${S.eraInfo.label}</span></div>
        <div class="panel" style="font-size:12px;color:#a9b6c9;line-height:2">
          <div>薪资总额：<b style="color:#e9eef7">${payroll.toFixed(1)}M</b> · 空间 <b style="color:${sh.space>=0?'#7ee2a8':'#ff8b7b'}">${sh.space>=0?'+':''}${sh.space.toFixed(1)}M</b></div>
          <div>工资帽：${cap.toFixed(1)}M · 奢侈税线：${tax?tax.toFixed(1)+'M':'无'}</div>
          <div>第一土豪线：${sh.first?sh.first.toFixed(1)+'M':'无'} · 第二土豪线：${sh.second?sh.second.toFixed(1)+'M':'无'}</div>
          <div class="meter ${sh.status==='under'?'gold':''}"><i style="width:${Math.min(100, payroll/(sh.second||tax||cap)*100)}%"></i></div>
          <div style="margin-top:6px">${sh.statusCn}${sh.taxBill?' · 预估税单 '+sh.taxBill.toFixed(1)+'M':''}</div>
          <div class="mini" style="margin-top:6px">合同、交易、选秀与自由市场都会改变薪资结构。</div>
        </div>
      </div>
    </div>`;
    h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>球员薪资单</b><span class="spacer"></span><span class="mini">按年薪排序</span></div>
      <table class="st2"><thead><tr><th>#</th><th class="nm">球员</th><th>评分</th><th>年薪</th><th>年限</th><th>占比</th></tr></thead><tbody>`;
    rows.forEach((r,i)=>{
      h += `<tr><td>${i+1}</td><td class="nm">${r.n}</td><td>${r.o}</td><td>${r.salary.toFixed(1)}M</td><td>${r.years}</td><td>${(r.salary/Math.max(0.1,payroll)*100).toFixed(0)}%</td></tr>`;
    });
    h += `</tbody></table><div class="legend-row"><span>合计 ${payroll.toFixed(1)}M · 阵容 ${rows.length} 人</span></div></div>`;
    P.innerHTML = h;
  }
  function officeTasks(P){
    LG.ensureOfficeTasks(S);
    const tasks = S.office.tasks || [];
    let h = `<div class="kpis">
      <div class="kpi"><span>进行中任务</span><b>${tasks.filter(t=>!t.done&&!t.failed).length}</b><small>老板与运营团队派发</small></div>
      <div class="kpi"><span>已完成</span><b>${tasks.filter(t=>t.done).length}</b><small>奖励资金 / 满意度 / 信任</small></div>
      <div class="kpi"><span>已超期</span><b style="color:#ff8f6b">${tasks.filter(t=>t.failed).length}</b><small>会扣老板满意度</small></div>
    </div><div class="card"><div class="card-h"><b>行政待办</b><span class="spacer"></span><span class="mini">完成后领取奖励</span></div>`;
    if(!tasks.length) h += '<div class="empty">暂无任务，推进赛程后会生成新任务。</div>';
    else {
      h += '<table class="st2"><thead><tr><th>任务</th><th>进度</th><th>截止</th><th>奖励</th><th></th></tr></thead><tbody>';
      tasks.forEach(t=>{
        const meta = LG.OFFICE_TASK_TYPES[t.type] || {label:t.type,unit:''};
        const prog = LG.officeTaskProgress(S,t);
        const can = !t.done && !t.failed && prog >= t.need;
        h += `<tr class="${t.done?'me':''}"><td class="nm">${meta.label} ${t.need}${meta.unit}</td>
          <td>${t.done?'<span style="color:#7ee2a8">已完成</span>':t.failed?'<span style="color:#ff8f6b">已超期</span>':`${prog} / ${t.need}${meta.unit}`}</td>
          <td>第 ${t.due} 日</td><td class="mini">+${t.reward.money}M · 满意度 +${t.reward.approval} · 信任 +${t.reward.trust}</td>
          <td>${t.done||t.failed?'':`<button class="btn ghost" data-taskdone="${t.id}" ${can?'':'disabled'}>领取</button>`}</td></tr>`;
      });
      h += '</tbody></table>';
    }
    h += '</div>';
    P.innerHTML = h;
    P.querySelectorAll('[data-taskdone]').forEach(b=>{
      b.onclick = ()=>{ const r = LG.completeOfficeTask(S,b.dataset.taskdone); afterAction(r.msg); };
    });
  }

  const OFFICE_UPGRADES = {
    scouting: { n:'球探网络', cost:4, desc:'每周考察点 +1' },
    training: { n:'训练中心', cost:4, desc:'每周训练点 +1' },
    negotiation: { n:'谈判团队', cost:3, desc:'自由市场要价 -2%' },
    analytics: { n:'数据部门', cost:3, desc:'主场商品收入 +4%' }
  };
  function officeBusiness(P){
    const sum = LG.officeSummary(S);
    const rev = S.office.revenue || {tickets:0,jerseys:0,total:0};
    let h = `<div class="kpis">
      <div class="kpi ${S.money>=0?'good':'bad'}"><span>可用资金</span><b>${S.money.toFixed(1)}M</b><small>票价 ${S.office.pricing.ticket} · 场边运营</small></div>
      <div class="kpi"><span>累计门票</span><b>${(rev.tickets||0).toFixed(1)}M</b><small>主场门票 + 客场分成</small></div>
      <div class="kpi"><span>商品收入</span><b>${(rev.jerseys||0).toFixed(1)}M</b><small>球衣与周边</small></div>
      <div class="kpi"><span>员工工资</span><b>${sum.staffCost.toFixed(1)}M</b><small>主教练 + 助教组</small></div>
    </div>`;
    h += `<div class="two"><div class="card"><div class="card-h"><b>票价策略</b><span class="spacer"></span><span class="mini">本时代基准 ${Math.round(85*Math.sqrt(((S.eraInfo&&S.eraInfo.cap)||180)/180))} · 范围 ${Math.max(1,Math.round(20*Math.sqrt(((S.eraInfo&&S.eraInfo.cap)||180)/180)))}–${Math.round(150*Math.sqrt(((S.eraInfo&&S.eraInfo.cap)||180)/180))}</span></div>
      <div class="panel"><div style="display:flex;align-items:center;gap:10px">
        <input type="range" min="${Math.max(1,Math.round(20*Math.sqrt(((S.eraInfo&&S.eraInfo.cap)||180)/180)))}" max="${Math.round(150*Math.sqrt(((S.eraInfo&&S.eraInfo.cap)||180)/180))}" step="1" value="${S.office.pricing.ticket}" id="ticketRange" style="flex:1">
        <b id="ticketVal" style="color:var(--gold);min-width:42px">${S.office.pricing.ticket}</b>
        <button class="btn ghost" id="ticketGo">应用</button></div>
        <div class="mini" style="margin-top:8px">票价越高单场收入越高，但明显高于本时代基准后上座率下降；季后赛与强强对话更敏感。</div>
      </div></div>
      <div class="card"><div class="card-h"><b>经营升级</b><span class="spacer"></span><span class="mini">永久生效</span></div><div class="panel">`;
    Object.keys(OFFICE_UPGRADES).forEach(k=>{
      const u = OFFICE_UPGRADES[k], lv = S.office.upgrades[k]||0;
      const ucost = Math.round(u.cost * ((S.eraInfo && S.eraInfo.cap || 180) / 180) * 10) / 10;
      h += `<div class="rowline"><span class="nm">${u.n} <span class="mini">Lv.${lv}/5</span></span><span class="mini">${u.desc}</span>
        <button class="btn ghost" data-upg="${k}" ${lv>=5||S.money<ucost?'disabled':''}>${lv>=5?'已满级':'升级 '+ucost+'M'}</button></div>`;
    });
    h += `</div></div></div>`;
    h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>经营流水</b></div><div class="panel" style="font-size:12px;line-height:2;color:#a9b6c9">
      <div>本赛季累计净收入：<b style="color:${(rev.total||0)>=0?'#7ee2a8':'#ff8f7b'}">${(rev.total||0).toFixed(1)}M</b></div>
      <div>工资帽状态：${LG.capSheet(S).statusCn} · 阵容 ${LG.capSheet(S).roster} 人</div>
      <div class="mini">经营收入会进入可用资金，用于设施、员工与买断；长期赤字会导致老板信任下降。</div>
    </div></div>`;
    P.innerHTML = h;
    const range = $('ticketRange');
    if(range) range.oninput = ()=>{ $('ticketVal').textContent = range.value; };
    if($('ticketGo')) $('ticketGo').onclick = ()=>{ const r = LG.setTicketPrice(S, $('ticketRange').value); afterAction(r.msg); };
    P.querySelectorAll('[data-upg]').forEach(b=>{
      b.onclick = ()=>{ const r = LG.upgradeOffice(S,b.dataset.upg); afterAction(r.msg); };
    });
  }


  function officeFacilities(P){
    let h = `<div class="card"><div class="card-h"><b>球队设施</b><span class="spacer"></span><span class="mini">升级立即生效，永久保留</span></div>`;
    Object.keys(FAC_META).forEach(k => {
      const lv = S.facilities[k], m = FAC_META[k];
      const cost = lv < 5 ? FAC_COST[lv] : null;
      const can = cost != null && S.money >= cost;
      h += `<div class="frow">
        <div class="fname">${m.icon} ${m.n}</div>
        <div class="flv">Lv.${lv} / 5</div>
        <div class="fdesc">${m.desc(lv)}${lv < 5 ? '<br><span style="color:#5d6879">升级后：' + m.desc(lv + 1) + '</span>' : ''}</div>
        ${lv >= 5 ? '<span class="tag">已满级</span>' : `<button class="btn ghost" data-fac="${k}" ${can ? '' : 'disabled'}>升级 ${cost}M</button>`}
      </div>`;
    });
    h += `</div><div class="card" style="margin-top:14px"><div class="card-h"><b>升级路线建议</b></div>
      <div class="panel" style="font-size:11.5px;color:#8a96aa;line-height:1.9">
        训练馆 → 每周更多训练点，长期收益最高；主场馆 → 直接抬高每场门票；医疗中心 → 降低体力衰减，第四节更准；球探部 → 考察点更多，选人更快。
      </div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-fac]').forEach(b => {
      b.onclick = () => { const r = LG.upgradeFacility(S, b.dataset.fac); afterAction(r.msg); };
    });
  }
  function officeStaff(P){
    const c = S.staff.coach, A = S.staff.assist || {};
    const eff = (v) => ((v - 75) * 0.05 >= 0 ? '+' : '') + ((v - 75) * 0.05).toFixed(1) + '%';
    const effA = (v) => ((v - 75) * 0.08 >= 0 ? '+' : '') + ((v - 75) * 0.08).toFixed(1) + '%';
    let h = `<div class="card"><div class="card-h"><b>主教练</b><span class="spacer"></span><span class="tag off">${c.name}</span></div>
      <div class="panel">
        <div class="coach-bars">
          <div><span class="lb">进攻</span><div class="meter"><i style="width:${c.off}%"></i></div><b>${c.off}</b></div>
          <div><span class="lb">防守</span><div class="meter"><i style="width:${c.def}%"></i></div><b>${c.def}</b></div>
          <div><span class="lb">培养</span><div class="meter"><i style="width:${c.dev}%"></i></div><b>${c.dev}</b></div>
        </div>
        <div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center;font-size:11.5px;color:#8a96aa;margin-top:12px">
          <span>全队命中率 <b style="color:#7ee2a8">${eff(c.off)}</b></span>
          <span>对手命中率 <b style="color:#7ee2a8">${eff(c.def)}</b></span>
          <span>年薪 <b style="color:#e9eef7">${c.salary}M</b></span>
          <span>合同 <b style="color:#e9eef7">${(S.staff.contracts&&S.staff.contracts.coach)?S.staff.contracts.coach.years+' 年':'—'}</b></span>
          <span>徽章 <b style="color:var(--gold)">${((S.staff.badges&&S.staff.badges.coach)||[]).map(k=>LG.STAFF_BADGES[k]?LG.STAFF_BADGES[k].n:k).join('、')||'—'}</b></span>
        </div>
      </div></div>`;

    h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>助理教练组</b><span class="spacer"></span><span class="mini">每人各司其职，可单独更换</span></div>`;
    Object.keys(A).forEach(role => {
      const a = A[role], cand = (S.assistMarket || {})[role];
      const effTxt = role==='off' ? '全队命中率 ' + effA(a.rating)
        : role==='def' ? '对手命中率 ' + effA(a.rating)
        : role==='fit' ? '体力衰减 ' + (a.rating>=75?'-':'+') + Math.abs((a.rating-75)*0.25).toFixed(1) + '%'
        : '每周考察点 +' + (a.rating >= 80 ? 1 : 0);
      h += `<div class="rowline" style="align-items:flex-start;padding:10px 14px">
        <span class="nm"><b>${LG.ROLE_LABEL[role]}</b> ${a.name}
          <div class="mini" style="margin-top:3px">评分 ${a.rating} · ${effTxt} · 年薪 ${a.salary}M · 合同 ${((S.staff.contracts||{})[role]||{}).years||'—'} 年 · 徽章 ${((S.staff.badges||{})[role]||[]).map(k=>LG.STAFF_BADGES[k]?LG.STAFF_BADGES[k].n:k).join('、')||'—'}</div>
          ${cand ? `<div class="mini" style="margin-top:3px;color:#9fb0c7">候选：${cand.name}（${cand.rating}）签约费 ${(cand.salary*2).toFixed(1)}M</div>` : ''}
        </span>
        ${cand ? `<button class="btn ghost" data-assist="${role}" ${S.money>=cand.salary*2?'':'disabled'}>聘请</button>` : ''}
      </div>`;
    });
    h += `</div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-assist]').forEach(b => {
      b.onclick = () => { const r = LG.hireAssist(S, b.dataset.assist); afterAction(r.msg); };
    });
  }

  /* ================= 劳资协议 / 自动化 / GM ================= */
  function officeCba(P){
    const sh = LG.capSheet(S), e = S.eraInfo;
    const rows = LG.payrollTable(S);
    const max = Math.max(sh.second || sh.tax || sh.cap, sh.payroll) * 1.08;
    const pct = v => Math.min(100, v / max * 100);
    let h = `<div class="kpis">
      <div class="kpi"><span>工资帽</span><b>${sh.cap.toFixed(1)}M</b><small>${e.years} · ${e.label}</small></div>
      <div class="kpi ${sh.space>=0?'good':'bad'}"><span>薪资空间</span><b>${sh.space>=0?'+':''}${sh.space.toFixed(1)}M</b><small>薪资 ${sh.payroll.toFixed(1)}M · ${sh.roster} 人</small></div>
      <div class="kpi ${sh.taxBill>0?'warn':''}"><span>奢侈税</span><b>${sh.taxBill.toFixed(1)}M</b><small>${sh.tax?('税线 '+sh.tax.toFixed(1)+'M'):'该时代无奢侈税'}</small></div>
      <div class="kpi ${sh.status==='second'?'bad':sh.status==='first'?'warn':''}"><span>土豪线状态</span><b style="font-size:15px">${sh.statusCn}</b><small>第一 ${sh.first?sh.first.toFixed(1)+'M':'无'} · 第二 ${sh.second?sh.second.toFixed(1)+'M':'无'}</small></div>
    </div>`;
    h += `<div class="card"><div class="card-h"><b>薪资线</b><span class="spacer"></span><span class="mini">${e.note}</span></div>
      <div class="panel"><div class="capbar ${sh.payroll>sh.cap?'over':''}"><i style="width:${pct(sh.payroll)}%"></i>
        ${sh.tax?`<span class="tick" style="left:${pct(sh.tax)}%"></span>`:''}
        ${sh.first?`<span class="tick" style="left:${pct(sh.first)}%"></span>`:''}
        ${sh.second?`<span class="tick" style="left:${pct(sh.second)}%"></span>`:''}
      </div>
      <div class="mini" style="display:flex;gap:14px;flex-wrap:wrap;margin-top:6px">
        <span>0</span><span>帽 ${sh.cap.toFixed(0)}M</span>${sh.tax?`<span>税 ${sh.tax.toFixed(0)}M</span>`:''}${sh.first?`<span>一土 ${sh.first.toFixed(0)}M</span>`:''}${sh.second?`<span>二土 ${sh.second.toFixed(0)}M</span>`:''}
      </div></div></div>`;
    h += `<div class="two" style="margin-top:14px">
      <div class="card"><div class="card-h"><b>合同表</b><span class="spacer"></span><span class="mini">按年薪排序 · 共 ${rows.length} 人</span></div>
        <div style="max-height:390px;overflow:auto"><table class="st2"><thead><tr><th class="nm">球员</th><th>年龄</th><th>评分</th><th>年薪</th><th>年限</th><th>类型</th></tr></thead><tbody>`;
    rows.forEach(r=>{
      const tn = {rookie:'rookie',bird:'bird',max:'max',min:'min',veteran:'veteran'}[r.type]||r.type;
      h += `<tr><td class="nm">${r.n}</td><td>${r.age||'—'}</td><td>${r.o}</td><td>${r.salary.toFixed(1)}M</td><td>${r.years}</td><td><span class="tag ${tn}">${tn}</span></td></tr>`;
    });
    h += `</tbody></table></div></div>
      <div class="card"><div class="card-h"><b>交易与签约规则</b></div><div class="panel" style="font-size:11.5px;line-height:1.9;color:#a9b6c9">
        <div>· 工资帽以下：可直接用空间吃进合同。</div>
        <div>· 超过工资帽：吃进 ≤ 送出 × 125% + 0.1M。</div>
        <div>· 超过第一土豪线：吃进 ≤ 送出 × 110% + 0.1M，只能用迷你中产/底薪。</div>
        <div>· 超过第二土豪线：不能聚合多名球员薪资，交易后总薪资不得高于交易前（等薪/降薪的 1 换 1 仍可做），只能底薪签约。</div>
        <div>· 伯德条款：母队可超帽续约自己的自由球员。</div>
        <div>· 新秀合同：按顺位新秀 scale，4 年（2 年保障 + 2 年球队选项）。</div>
        <div>· 薪资定价：真实薪资优先，其余按「工资帽 × 能力占帽曲线 × 年龄 / 潜力」；谈判区间随年龄与能力浮动，自由球员放宽最多。</div>
        <div style="margin-top:8px;color:#ffcf5c">选秀权：${sh.picks.length} 个（${sh.picks.map(p=>p.year+' '+p.round+'轮').join('、')||'—'}）</div>
      </div></div>
    </div>`;
    P.innerHTML = h;
  }

  function officeAuto(P){
    const items = [
      ['draft','自动选秀','轮到你的签时，AI 按需求自动挑最好的新秀。'],
      ['freeAgency','自动签自由球员','自由市场开启后，AI 自动为你的空缺位置签人。'],
      ['reSign','自动续约','休赛期自动用伯德条款留下你的前三名到期球员。'],
      ['trade','AI 向你报价','每 10 天让一支 AI 球队评估并可能向你报价；不会送出 93+ 核心。'],
      ['leagueTrade','AI 球队互相交易','非玩家球队每 10 天按球队阶段、位置需求、薪资与选秀权规则自行交易；第 112 天截止，截止日当天最多两笔。']
    ];
    let h = `<div class="card"><div class="card-h"><b>联盟自动化</b><span class="spacer"></span><span class="mini">不影响你手动操作；AI 不会交易你的球员</span></div>`;
    items.forEach(([k,label,desc])=>{
      const on = !!(S.auto && S.auto[k]);
      h += `<div class="frow"><div class="fname">${label}</div><div class="flv">${on?'开启':'关闭'}</div>
        <div class="fdesc">${desc}</div>
        <button class="btn ghost" data-auto2="${k}">${on?'关闭':'开启'}</button></div>`;
    });
    h += `</div><div class="card" style="margin-top:14px"><div class="card-h"><b>休赛期流程</b></div><div class="panel" style="font-size:12px;line-height:2;color:#a9b6c9">
      赛季结束 → 进入休赛期 → 选秀大会（${LG.draftClassSize(S)} 签）→ 自由市场 → 开启新赛季。<br>
      选秀前可查看球探报告；自由市场可给报价，球员会按要价、角色、球队吸引力与 GM 信任决定是否签约。
    </div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-auto2]').forEach(b=>{
      b.onclick = ()=>{ LG.setAuto(S, b.dataset.auto2, !S.auto[b.dataset.auto2]); afterAction(); };
    });
  }

  function officeGm(P){
    const t = S.trust || {owner:60,players:60,agents:55};
    const sc = S.scenario || LG.scenarioFor(S, S.user);
    const rows = Object.keys(S.scenarios||{}).map(k=>S.scenarios[k]).filter(Boolean).sort((a,b)=>a.team.localeCompare(b.team));
    const bar = (v,cls) => `<div class="meter ${cls||''}"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></div>`;
    let h = `<div class="kpis">
      <div class="kpi"><span>老板信任</span><b>${Math.round(t.owner)}</b><small>影响预算与帅位</small></div>
      <div class="kpi"><span>球员信任</span><b>${Math.round(t.players)}</b><small>影响续约与自由球员</small></div>
      <div class="kpi"><span>经纪人信任</span><b>${Math.round(t.agents)}</b><small>影响交易要价</small></div>
      <div class="kpi"><span>当前场景</span><b style="font-size:15px">${sc.title}</b><small>${sc.difficulty}</small></div>
    </div>`;
    h += `<div class="card"><div class="card-h"><b>GM Trust</b><span class="spacer"></span><span class="mini">赢球、交易、续约都会改变</span></div>
      <div class="panel">
        <div class="trust-row"><span class="lb">老板</span>${bar(t.owner,'gold')}<b>${Math.round(t.owner)}</b></div>
        <div class="trust-row"><span class="lb">球员</span>${bar(t.players)}<b>${Math.round(t.players)}</b></div>
        <div class="trust-row"><span class="lb">经纪人</span>${bar(t.agents)}<b>${Math.round(t.agents)}</b></div>
      </div></div>`;
    h += `<div class="scenario-card" style="margin:14px 0 0"><div class="sc-ico">🧩</div><div class="sc-main"><b>${sc.title} · ${S.user}</b>
      <p>${sc.objective}</p><p style="color:#7f8ea3">核心 ${sc.star} · 评分 ${sc.ovr} · 薪资 ${sc.payroll.toFixed(1)}M · 空间 ${sc.capSpace.toFixed(1)}M · 选秀权 ${sc.picks}</p></div></div>`;
    h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>30 个 MyGM 开局场景</b><span class="spacer"></span><span class="mini">每队一个，按薪资与阵容自动判定</span></div>
      <div style="max-height:360px;overflow:auto"><table class="st2"><thead><tr><th>球队</th><th class="nm">场景</th><th>评分</th><th>薪资</th><th>空间</th><th>核心</th><th>难度</th></tr></thead><tbody>`;
    rows.forEach(r=>{
      h += `<tr class="${r.team===S.user?'me':''}"><td>${r.team}</td><td class="nm">${r.title}</td><td>${r.ovr}</td><td>${r.payroll.toFixed(1)}</td>
        <td style="color:${r.capSpace>=0?'#7ee2a8':'#ff8f6b'}">${r.capSpace>=0?'+':''}${r.capSpace.toFixed(1)}</td><td class="nm">${r.star}</td><td>${r.difficulty}</td></tr>`;
    });
    h += `</tbody></table></div></div>`;
    P.innerHTML = h;
  }

  /* ================= 执教 ================= */
  function renderCoach(){
    $('coachBody').innerHTML = modHead('执教', '战术、轮换、比赛计划与球员角色') + subnav('coach') + '<div id="coachPane"></div>';
    bindSub('coach', renderCoach);
    const P = $('coachPane');
    if(subSel.coach === 'rotation') coachRotation(P);
    else if(subSel.coach === 'matchups') coachMatchups(P);
    else if(subSel.coach === 'conditions') coachConditions(P);
    else if(subSel.coach === 'plan') coachPlan(P);
    else if(subSel.coach === 'roles') coachRoles(P);
    else if(subSel.coach === 'development') coachDevelopment(P);
    else coachTactics(P);
  }
  function coachTactics(P){
    const c = S.staff.coach;
    const eff = v => ((v - 75) * 0.05 >= 0 ? '+' : '') + ((v - 75) * 0.05).toFixed(1) + '%';
    let h = `<div class="two"><div class="card"><div class="card-h"><b>战术板</b><span class="spacer"></span><span class="mini">决定临场风格</span></div>
      <div class="panel">`;
    TAC_META.forEach(g => {
      h += `<div class="tacrow"><span class="lb">${g.n}</span><div class="chips">` +
        g.opts.map(o => `<button class="chip ${S.tactics[g.k]===o[0]?'sel':''}" data-tac="${g.k}" data-val="${o[0]}">${o[1]}</button>`).join('') +
        `</div></div>`;
    });
    h += `</div></div>
      <div class="card"><div class="card-h"><b>主教练</b><span class="spacer"></span><span class="tag off">${c.name}</span></div>
      <div class="panel">
        <div class="coach-bars">
          <div><span class="lb">进攻</span><div class="meter"><i style="width:${c.off}%"></i></div><b>${c.off}</b></div>
          <div><span class="lb">防守</span><div class="meter"><i style="width:${c.def}%"></i></div><b>${c.def}</b></div>
          <div><span class="lb">培养</span><div class="meter"><i style="width:${c.dev}%"></i></div><b>${c.dev}</b></div>
        </div>
        <div style="font-size:11.5px;color:#8a96aa;line-height:1.9;margin-top:8px">
          进攻影响 ${eff(c.off)}　防守影响 ${eff(c.def)}<br>年薪 ${c.salary}M
        </div>
      </div></div></div>`;

    P.innerHTML = h;
    P.querySelectorAll('[data-tac]').forEach(b => {
      b.onclick = () => { S.tactics[b.dataset.tac] = b.dataset.val; afterAction('战术已调整：' + b.textContent); };
    });
  }
  function coachMatchups(P){
    const others = Object.keys(S.teams).filter(a=>a!==S.user);
    if(!window._matchOpp || !S.teams[window._matchOpp]) window._matchOpp = others[0];
    const opp = window._matchOpp;
    const star = LG.rosterOf(opp).slice().sort((a,b)=>b.o-a.o)[0];
    const roster = LG.rosterOf(S.user);
    const cur = (S.matchups||{})[opp] || '';
    let h = `<div class="card"><div class="card-h"><b>对位安排</b><span class="spacer"></span><span class="mini">指定主防人，影响对手头号球员的使用率</span></div>
      <div class="panel" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <span class="mini">对手</span><select class="sel" id="matchOpp">${others.map(a=>`<option value="${a}" ${a===opp?'selected':''}>${a} ${S.teams[a].cn}</option>`).join('')}</select>
        <span class="mini">对手核心：<b style="color:#e9eef7">${star?star.n+'（'+star.p+' / '+star.o+'）':'—'}</b></span>
      </div>
      <div class="panel chips">${roster.map(p=>`<button class="chip ${cur===p.n?'sel':''}" data-match="${p.n}">${p.n} <span style="color:#5d6879">${p.o}</span></button>`).join('')}
        <button class="chip" data-match="">不指定</button></div>
      <div class="panel mini">已安排：${Object.keys(S.matchups||{}).map(k=>`${k} → ${S.matchups[k]}`).join('；')||'无'}。对位只在对手是对方时生效，防守人评分与外防属性越高，压制越明显。</div>
    </div>`;
    P.innerHTML = h;
    $('matchOpp').onchange = e => { window._matchOpp = e.target.value; coachMatchups(P); };
    P.querySelectorAll('[data-match]').forEach(b=>{
      b.onclick = ()=>{ const r = LG.setMatchup(S, opp, b.dataset.match); afterAction(r.msg); };
    });
  }

  function coachConditions(P){
    const rules = S.conditionRules || [];
    let h = `<div class="card"><div class="card-h"><b>条件执教</b><span class="spacer"></span><span class="mini">最多 8 条 · 赛前自动触发</span></div>
      <div class="panel" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <select class="sel" id="condWhen"><option value="opp">对手是</option><option value="home">主/客场</option><option value="rest">休息天数 ≤</option><option value="injury">伤员 ≥</option></select>
        <input class="sel" id="condValue" placeholder="对手缩写 / home / away / 数字" style="min-width:150px">
        <select class="sel" id="condAction">${Object.keys(LG.CONDITION_ACTIONS).map(k=>`<option value="${k}">${LG.CONDITION_ACTIONS[k].label}</option>`).join('')}</select>
        <button class="btn ghost" id="condAdd">添加条件</button>
      </div>`;
    if(!rules.length) h += '<div class="empty">还没有条件规则。比如：对手 BOS → 加强防守；主场 → 加强进攻。</div>';
    else {
      h += '<table class="st2"><thead><tr><th>触发条件</th><th>动作</th><th></th></tr></thead><tbody>';
      rules.forEach(r=>{
        h += `<tr><td class="nm">${LG.conditionLabel(S,r)}</td><td>${(LG.CONDITION_ACTIONS[r.action]||{}).label||r.action}</td>
          <td><button class="btn ghost" data-condel="${r.id}">删除</button></td></tr>`;
      });
      h += '</tbody></table>';
    }
    h += `</div>`;
    P.innerHTML = h;
    if($('condAdd')) $('condAdd').onclick = ()=>{
      const r = LG.addConditionRule(S, { when:$('condWhen').value, value:$('condValue').value.trim(), action:$('condAction').value });
      afterAction(r.msg);
    };
    P.querySelectorAll('[data-condel]').forEach(b=>{
      b.onclick = ()=>{ const r = LG.removeConditionRule(S,b.dataset.condel); afterAction(r.msg); };
    });
  }

  function coachDevelopment(P){
    const td = S.teamDevelopment || {focus:'balanced'};
    const loads = S.training.load || {};
    const heavy = Object.keys(loads).filter(n=>loads[n].intensity==='heavy').length;
    let h = `<div class="kpis">
      <div class="kpi"><span>体系熟练度</span><b>${Math.round(S.training.system||50)}</b><small>影响进攻/防守效率</small></div>
      <div class="kpi"><span>团队方向</span><b style="font-size:15px">${( {balanced:'均衡',offense:'进攻养成',defense:'防守养成',young:'年轻球员'} )[td.focus]||td.focus}</b><small>赛季内持续生效</small></div>
      <div class="kpi"><span>高强度负荷</span><b style="color:${heavy>2?'#ff8f6b':'#e9eef7'}">${heavy} 人</b><small>会增加训练伤病风险</small></div>
    </div>
    <div class="card"><div class="card-h"><b>团队发展方向</b><span class="spacer"></span><span class="mini">每场小幅加成</span></div>
      <div class="panel chips">${[['balanced','均衡'],['offense','进攻养成'],['defense','防守养成'],['young','年轻球员']].map(x=>`<button class="chip ${td.focus===x[0]?'sel':''}" data-dev="${x[0]}">${x[1]}</button>`).join('')}</div>
      <div class="panel mini">均衡：无额外加成；进攻/防守：对应端 +0.4%；年轻球员：体力衰减略低，适合重建期。</div>
    </div>
    <div class="card" style="margin-top:14px"><div class="card-h"><b>负荷概览</b></div><div class="panel">`;
    const roster = LG.rosterOf(S.user);
    roster.slice(0,12).forEach(p=>{
      const l = loads[p.n];
      h += `<div class="rowline"><span class="nm">${p.n}</span><span class="mini">${l?({light:'轻负荷',normal:'常规',heavy:'高强度'}[l.intensity]||l.intensity)+' · 第 '+l.day+' 日':'未安排'}</span></div>`;
    });
    h += `</div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-dev]').forEach(b=>{
      b.onclick = ()=>{ const r = LG.setTeamDevelopment(S,b.dataset.dev); afterAction(r.msg); };
    });
  }


  function coachRotation(P){
    const mode = S.tactics.rotation || 'auto';
    const roster = LG.rosterOf(S.user);
    const plan = LG.rotationPlan(S);
    const planMap = {};
    plan.forEach(p => { planMap[p.n] = p; });
    const mins = S.minutes || {};
    const rows = plan.map(p => ({ ...p, active: true, injured: false, setMin: mins[p.n]!=null?mins[p.n]:0 }));
    roster.forEach(p => {
      if(planMap[p.n]) return;
      rows.push({
        n: p.n, o: p.o, role: (S.roles||{})[p.n] || 'bench', min: 0, active: false,
        injured: !!(S.injuries && S.injuries[p.n] > 0),
        setMin: mins[p.n]!=null?mins[p.n]:0
      });
    });
    const autoTotal = rows.reduce((a,p)=>a+p.min,0);
    const customTotal = LG.minutesTotal(S);
    const total = mode==='custom' ? customTotal : autoTotal;
    const MODES = [['auto','自动（按能力）'],['star','短轮换（主力多打）'],['deep','长轮换（11 人）'],['custom','自定义分钟']];
    let h = `<div class="card"><div class="card-h"><b>轮换策略</b><span class="spacer"></span><span class="mini">共 ${roster.length} 人 · 参与轮换 ${plan.length} 人</span></div>
      <div class="panel chips">${MODES.map(m=>`<button class="chip ${mode===m[0]?'sel':''}" data-rot="${m[0]}">${m[1]}</button>`).join('')}</div>
      <div class="panel mini" style="padding-top:0">${mode==='custom'?'用 − / + 调整上场分钟（0 为坐板凳，单人 0–40，全队合计不超过 240 分钟）。':'自动模式按能力加权分配 16~36 分钟；短轮换把时间堆给主力（上限 40）；长轮换用 11 人、下限 6 分钟。未进入轮换的球员显示 0 分钟。'}</div></div>
      <table class="st2 rotation-table"><thead><tr><th class="nm">球员</th><th>评分</th><th>角色</th><th>轮换</th><th>${mode==='custom'?'上场时间':'预计时间'}</th></tr></thead><tbody>`;
    rows.forEach(p => {
      const state = p.injured ? '伤停' : p.active ? '轮换' : '未进入';
      const editable = mode==='custom' && !p.injured;
      const val = p.setMin;
      const disMinus = val<=0;
      const disPlus = val>=40;
      h += `<tr><td class="nm">${p.n}</td><td>${p.o}</td><td>${LG.ROLE_CN[p.role]||'替补'}</td><td>${state}</td>
        <td>${p.injured ? '伤停'
          : editable
            ? `<span class="step"><button data-min="${p.n}" data-d="-1" ${disMinus?'disabled':''}>−</button><b>${val}</b><button data-min="${p.n}" data-d="1" ${disPlus?'disabled':''}>+</button></span>`
            : (mode==='custom' ? '0 分钟' : p.min.toFixed(0) + ' 分钟')}</td></tr>`;
    });
    h += `</tbody></table><div class="legend-row"><span>${mode==='custom'?'当前设定合计 '+customTotal.toFixed(0)+' / 240 分钟':'合计 '+total.toFixed(0)+' 分钟'}</span></div></div>`;
    if(mode==='custom'){
      h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>四节轮换网格</b><span class="spacer"></span><span class="mini">每节 0–12 分钟 · 合计即全场时间</span></div>
        <table class="st2"><thead><tr><th class="nm">球员</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th><th>合计</th></tr></thead><tbody>`;
      rows.filter(x=>!x.injured).forEach(p=>{
        const grid = LG.rotationGridOf(S,p.n);
        h += `<tr><td class="nm">${p.n}</td>${grid.map((v,i)=>`<td><input type="number" min="0" max="12" step="0.5" value="${v}" data-grid="${p.n}" data-q="${i}" style="width:54px;background:#0d131d;border:1px solid #243044;color:#e9eef7;border-radius:5px;padding:3px"></td>`).join('')}
          <td><b>${grid.reduce((a,b)=>a+b,0).toFixed(1)}</b></td></tr>`;
      });
      h += `</tbody></table><div class="legend-row"><span>修改任意一格后自动保存；总时间不为 240 时引擎会按比例补/压。</span></div></div>`;
    }
    P.innerHTML = h;
    P.querySelectorAll('[data-rot]').forEach(b => {
      b.onclick = () => { S.tactics.rotation = b.dataset.rot; if(b.dataset.rot==='custom') LG.ensureMinutes(S); afterAction('轮换策略已更新'); };
    });
    P.querySelectorAll('[data-min]').forEach(b => {
      b.onclick = () => { const r = LG.setMinutes(S, b.dataset.min, +b.dataset.d); afterAction(r.msg); };
    });
    P.querySelectorAll('[data-grid]').forEach(inp => {
      inp.onchange = () => {
        const name = inp.dataset.grid;
        const qs = [...P.querySelectorAll(`[data-grid="${CSS.escape(name)}"]`)].map(x=>+x.value);
        const r = LG.setRotationGrid(S,name,qs);
        afterAction(r.msg);
      };
    });
  }
  function coachPlan(P){
    const nxt = LG.nextUserGame(S);
    const opp = nxt ? (nxt.h===S.user ? nxt.a : nxt.h) : null;
    const cur = S.plan || {opp:null, focus:'none'};
    let h = `<div class="card"><div class="card-h"><b>下一场比赛计划</b><span class="spacer"></span>
      <span class="mini">${opp ? '对手 ' + opp + ' · 第 ' + nxt.d + ' 日' : '暂无比赛'}</span></div>
      <div class="panel" style="font-size:12px;color:#a9b6c9">`;
    if(!opp){
      h += '常规赛已结束，没有可布置的比赛。';
    } else {
      h += `当前计划：<b style="color:var(--gold)">${cur.opp===opp ? (LG.PLAN_META[cur.focus]||LG.PLAN_META.none).label : '常规应对（未针对本场）'}</b>
        <div class="mini" style="margin-top:4px">比赛结束后自动恢复常规。</div>`;
    }
    h += `</div><div class="panel chips">`;
    Object.keys(LG.PLAN_META).forEach(k => {
      const on = opp && cur.opp===opp && cur.focus===k;
      h += `<button class="chip ${on?'sel':''}" data-plan="${k}" ${opp?'':'disabled'}>${LG.PLAN_META[k].label}</button>`;
    });
    h += `</div><div class="panel" style="font-size:11.5px;color:#8a96aa;line-height:1.9">`;
    Object.keys(LG.PLAN_META).forEach(k => { h += `<div><b style="color:#cfd8e6">${LG.PLAN_META[k].label}</b>：${LG.PLAN_META[k].desc}</div>`; });
    h += `</div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-plan]').forEach(b => {
      b.onclick = () => { if(!opp) return; LG.setPlan(S, opp, b.dataset.plan); afterAction('比赛计划：' + LG.PLAN_META[b.dataset.plan].label); };
    });
  }
  function coachRoles(P){
    LG.ensureRoles(S);
    const plan = LG.rotationPlan(S);
    let h = `<div class="card"><div class="card-h"><b>球员角色</b><span class="spacer"></span><span class="mini">核心最多 2 人 · 角色影响使用率</span></div>`;
    plan.forEach(p => {
      h += `<div class="rowline"><span class="nm"><b>${p.n}</b> <span class="mini">评分 ${p.o} · 预计 ${p.min.toFixed(0)} 分钟</span></span>
        <div class="chips">${Object.keys(LG.ROLE_CN).map(r=>`<button class="chip ${S.roles[p.n]===r?'sel':''}" data-role="${p.n}" data-rv="${r}">${LG.ROLE_CN[r]}</button>`).join('')}</div></div>`;
    });
    h += `</div><div class="card" style="margin-top:14px"><div class="card-h"><b>角色效果</b></div><div class="panel" style="font-size:11.5px;color:#8a96aa;line-height:1.9">
      核心 ×1.28 使用率 · 首发 ×1.06 · 轮换 ×0.92 · 替补 ×0.72。使用率越高，出手越集中；把高效得分手设为核心，把他的时间拉满，是最直接的提升方式。
    </div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-role]').forEach(b => {
      b.onclick = () => { const r = LG.setRole(S, b.dataset.role, b.dataset.rv); afterAction(r.ok ? r.msg : r.msg); };
    });
  }

  /* ================= 球员考察 ================= */
  function styleTag(v, kind){
    const map = {
      pace: { fast: '快节奏', normal: '常规节奏', slow: '慢节奏' },
      offense: { balanced: '均衡进攻', three: '三分大队', inside: '内线强攻' },
      defense: { man: '人盯人', zone: '联防', press: '全场紧逼' }
    };
    return `<span class="tag ${kind==='defense'?'def':kind==='offense'?'off':'hot'}">${(map[kind]||{})[v]||v}</span>`;
  }
  function scoutChiefRating(){
    const st = S && S.staff || {};
    const sd = st.chiefScout || (st.assist && st.assist.scout) || {};
    return Number(sd.rating) || 70;
  }
  function scoutPotentialInfo(p){
    const lvl = Math.max(0, Math.min(3, LG.scoutLevelOf(S, p.n)));
    const pot = Math.max(25, Math.min(99, Number(p.pot) || 70));
    if(lvl >= 3) return { exact: true, lvl: lvl, pct: 100, low: pot, high: pot, span: 0, rating: scoutChiefRating() };
    const rating = scoutChiefRating();
    const quality = Math.max(0, Math.min(1, (rating - 60) / 39));
    const progress = lvl / 3;
    const span = Math.max(2, Math.round((11 - 5.5 * quality) * (1 - progress * 0.75)));
    let h = 2166136261;
    const key = String((S && S.seed) || 0) + '|' + p.n + '|' + lvl + '|' + Math.round(rating);
    for(let i=0;i<key.length;i++){ h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    const noise = ((h >>> 0) % 2001) / 1000 - 1;
    const bias = Math.round(noise * span * 0.9 * (1 - 0.35 * quality));
    const center = pot + bias;
    return {
      exact: false, lvl: lvl, pct: Math.round(progress * 100), rating: rating, span: span,
      low: Math.max(25, Math.min(99, Math.round(center - span))),
      high: Math.max(25, Math.min(99, Math.round(center + span)))
    };
  }
  function potentialCell(p){
    const e = scoutPotentialInfo(p);
    if(e.exact) return `<span class="tag def">${p.pot}</span><span class="mini"> 准确</span>`;
    return `<b style="color:#ffcf5c">${e.low}–${e.high}</b><span class="mini"> 预估 · ${e.pct}%</span>`;
  }
  function scoutProgressCell(p, withBar){
    const lvl = Math.max(0, Math.min(3, LG.scoutLevelOf(S, p.n)));
    const pct = Math.round(lvl / 3 * 100);
    return `<span class="mini">${lvl}/3 · ${pct}%</span>${withBar ? `<div class="scout-progress"><i style="width:${pct}%"></i></div>` : ''}`;
  }
  function scoutAdvice(sty){
    const tips = [];
    if(sty.defense === 'zone') tips.push('对手守联防：多打中距离、底角三分，别硬突');
    if(sty.defense === 'press') tips.push('对手全场紧逼：让控卫多持球，减少横传');
    if(sty.defense === 'man') tips.push('对手人盯人：用挡拆制造错位');
    if(sty.offense === 'three') tips.push('对手三分出手多：外线贴防，别过度协防');
    if(sty.offense === 'inside') tips.push('对手主打内线：收缩禁区，逼他们外线出手');
    if(sty.pace === 'fast') tips.push('对手节奏快：保护后场篮板，减少活球失误');
    if(sty.pace === 'slow') tips.push('对手节奏慢：提高防守压迫，逼他们早出手');
    return tips.slice(0, 2);
  }
  function renderScout(){
    if(subSel.scout === 'board') subSel.scout = 'bigboard';
    $('scoutBody').innerHTML = modHead('球员考察', '对手情报、选秀大榜与球探任务') + subnav('scout') + '<div id="scoutPane"></div>';
    bindSub('scout', renderScout);
    const P = $('scoutPane');
    if(subSel.scout === 'bigboard') scoutBigBoard(P);
    else if(subSel.scout === 'combine') scoutCombine(P);
    else if(subSel.scout === 'watch') scoutWatch(P);
    else if(subSel.scout === 'tasks') scoutTasks(P);
    else scoutOpponent(P);
  }
  function scoutOpponent(P){
    const nxt = LG.nextUserGame(S);
    if(!nxt){ P.innerHTML = '<div class="card"><div class="empty">常规赛已结束，没有下一场对手。</div></div>'; return; }
    const oppAb = nxt.h === S.user ? nxt.a : nxt.h;
    const o = S.teams[oppAb];
    const sty = S.aiStyles[oppAb] || {};
    const roster = LG.rosterOf(oppAb);
    const gp = Math.max(1, o.w + o.l);
    let h = `<div class="card"><div class="card-h"><b>下一场对手报告</b><span class="spacer"></span>
      <span class="tag">${nxt.h===S.user?'我的主场':'我的客场'} · 第 ${nxt.d} 日</span></div>
      <div class="panel" style="display:flex;align-items:center;gap:12px">
        <div class="crest" style="background:${COLORS[oppAb]||'#444'};width:40px;height:40px;font-size:12px">${oppAb}</div>
        <div style="flex:1"><b style="font-size:15px">${o.city}${o.cn}</b>
          <div class="mini" style="margin-top:3px">${o.w}-${o.l} · 场均 ${(o.pf/gp).toFixed(1)} 分 / 失 ${(o.pa/gp).toFixed(1)} · 近 5 场 ${o.last10.slice(-5).join('')||'—'}</div></div>
        <div class="chips">${styleTag(sty.pace,'pace')}${styleTag(sty.offense,'offense')}${styleTag(sty.defense,'defense')}</div>
      </div>`;
    roster.slice(0,5).forEach(p=>{
      const s = S.players[p.n] || {};
      const g = Math.max(1, s.gp || 0);
      h += `<div class="rowline"><span class="nm"><b>${p.n}</b> <span class="mini">${p.p} · ${p.o}</span></span>
        <span class="mini">${s.gp ? (s.pts/g).toFixed(1)+' 分 '+(s.reb/g).toFixed(1)+' 板 '+(s.ast/g).toFixed(1)+' 助' : '暂无出场'}</span></div>`;
    });
    h += `<div class="panel" style="font-size:11.5px;color:#9fb0c7;line-height:1.8">
      <b style="color:var(--gold)">球探建议</b><br>${scoutAdvice(sty).map(x=>'· '+x).join('<br>')}</div></div>`;
    P.innerHTML = h;
  }
  function scoutBigBoard(P){
    LG.ensureDraftPreview(S);
    const all = ((S.draftPreview&&S.draftPreview.prospects)||[]).slice();
    const board = S.scout.board || [];
    const mine = !!scoutBoardMine;
    const list = mine ? all.filter(p=>board.indexOf(p.n)>=0).sort((a,b)=>a.expertRank-b.expertRank) : all.slice().sort((a,b)=>a.expertRank-b.expertRank).slice(0,60);
    const rating = scoutChiefRating();
    let h = `<div class="kpis">
      <div class="kpi"><span>专家总排名</span><b>${all.length}</b><small>按真实潜力排序（球探不可全信）</small></div>
      <div class="kpi" data-board-tab="mine" style="cursor:pointer"><span>我的榜单</span><b>${board.length}</b><small>点击进入 · 查看考察进度与预估潜力</small></div>
      <div class="kpi"><span>首席球探</span><b>${rating}</b><small>能力越高，潜力浮动越小</small></div>
      <div class="kpi"><span>考察点</span><b>${S.scout.points}</b><small>每份报告 1 点</small></div>
    </div>
    <div class="card"><div class="card-h"><b>${mine?'我的榜单':'选秀大榜'}</b><span class="spacer"></span><span class="mini">${mine?'仅显示已收藏新秀':'球探排名带噪声；考察 3/3 才显示准确潜力'}</span></div>
      <div class="panel" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <div class="chips">
          <button class="chip ${mine?'':'sel'}" data-board-tab="all">选秀大榜</button>
          <button class="chip ${mine?'sel':''}" data-board-tab="mine">我的榜单 ${board.length}</button>
        </div>
        <span class="spacer" style="flex:1"></span>
        <span class="mini">首席球探 ${rating} · 预估区间随考察进度收窄</span>
      </div>`;
    if(mine && !list.length){
      h += `<div class="empty">我的榜单还是空的。去「选秀大榜」把目标新秀加入榜单。</div></div>`;
      P.innerHTML = h;
      P.querySelectorAll('[data-board-tab]').forEach(b=>{ b.onclick = ()=>{ scoutBoardMine = b.dataset.boardTab === 'mine'; renderScout(); }; });
      return;
    }
    h += `<div style="max-height:560px;overflow:auto"><table class="st2 ${mine?'scout-mine':''}"><thead><tr>`;
    if(mine){
      h += `<th>专家</th><th class="nm">新秀</th><th>位置</th><th>学校</th><th>考察进度</th><th>预估潜力</th><th>当前评分</th><th></th>`;
    } else {
      h += `<th>专家</th><th>球探</th><th class="nm">新秀</th><th>位置</th><th>学校</th><th>预测</th><th>考察</th><th>预估潜力</th><th>我的榜</th><th></th>`;
    }
    h += `</tr></thead><tbody>`;
    list.forEach(p=>{
      const lvl = LG.scoutLevelOf(S,p.n);
      const inBoard = board.indexOf(p.n)>=0;
      if(mine){
        h += `<tr><td>${p.expertRank}</td>
          <td class="nm">${p.n}${lvl>=3?' <span class="mini" style="color:#d7b45a">✓</span>':''}</td>
          <td>${p.p}</td><td class="mini">${p.from||'—'}</td>
          <td>${scoutProgressCell(p,true)}</td>
          <td>${potentialCell(p)}</td>
          <td>${p.o}</td>
          <td>${lvl>=3?'<span class="tag def">完整报告</span>':`<button class="btn ghost" data-scoutb="${p.n}" ${S.scout.points<1?'disabled':''}>考察</button>`}
            <button class="chip" data-unboard="${p.n}">移出</button></td></tr>`;
      } else {
        h += `<tr><td>${p.expertRank}</td><td style="color:${Math.abs(p.scoutRank-p.expertRank)>8?'#ffb454':'#a9b6c9'}">${p.scoutRank}</td>
          <td class="nm">${p.n}${lvl>=3?' <span class="mini" style="color:#d7b45a">✓</span>':''}</td><td>${p.p}</td><td class="mini">${p.from||'—'}</td>
          <td class="mini">${p.projection||'—'}</td>
          <td>${scoutProgressCell(p,false)}</td>
          <td>${potentialCell(p)}</td>
          <td>${inBoard?'<span class="tag def">已收藏</span>':`<button class="chip" data-board="${p.n}">加入</button>`}</td>
          <td>${lvl>=3?`<span class="tag def">${p.o}/${p.pot}</span>`:`<button class="btn ghost" data-scoutb="${p.n}" ${S.scout.points<1?'disabled':''}>考察 ${lvl}/3</button>`}</td></tr>`;
      }
    });
    h += `</tbody></table></div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-board-tab]').forEach(b=>{ b.onclick = ()=>{ scoutBoardMine = b.dataset.boardTab === 'mine'; renderScout(); }; });
    P.querySelectorAll('[data-scoutb]').forEach(b=>{
      b.onclick = ()=>{ const r = LG.scoutPlayer(S,b.dataset.scoutb); afterAction(r.msg); };
    });
    P.querySelectorAll('[data-board]').forEach(b=>{
      b.onclick = ()=>{ if(!S.scout.board.includes(b.dataset.board)) S.scout.board.push(b.dataset.board); afterAction('已加入我的选秀榜'); };
    });
    P.querySelectorAll('[data-unboard]').forEach(b=>{
      b.onclick = ()=>{ S.scout.board = (S.scout.board||[]).filter(x=>x!==b.dataset.unboard); afterAction('已移出我的选秀榜'); };
    });
  }

  function scoutCombine(P){
    LG.ensureDraftPreview(S);
    const rows = (S.scout.combine && S.scout.combine.length ? S.scout.combine : LG.buildCombine(S)).slice(0,40);
    let h = `<div class="card"><div class="card-h"><b>联合试训</b><span class="spacer"></span><span class="mini">身高/体重/臂展为估算值；考察后逐步校准</span></div>
      <table class="st2"><thead><tr><th>#</th><th class="nm">新秀</th><th>位置</th><th>身高</th><th>体重</th><th>臂展</th><th>学校</th><th>资料</th></tr></thead><tbody>`;
    rows.forEach(p=>{
      const lvl = LG.scoutLevelOf(S,p.n);
      const wt = lvl>=1 ? p.wt+' kg' : '—';
      const ws = lvl>=2 ? (Math.floor(p.ws/12)+"'"+ (p.ws%12) +'"') : '—';
      h += `<tr><td>${p.rank}</td><td class="nm">${p.n}</td><td>${p.p}</td><td>${p.h}</td><td>${wt}</td><td>${ws}</td><td class="mini">${p.from||'—'}</td><td>${lvl}/3</td></tr>`;
    });
    h += '</tbody></table></div>';
    P.innerHTML = h;
  }

  function scoutWatch(P){
    let h = `<div class="card"><div class="card-h"><b>关注名单</b><span class="spacer"></span><span class="mini">${S.scout.watch.length} 人</span></div>`;
    if(!S.scout.watch.length){
      h += '<div class="empty">还没有考察过球员。去「选秀大榜」花考察点解锁，或派球探做任务。</div></div>';
      P.innerHTML = h; return;
    }
    S.scout.watch.forEach(n => {
      const p = D.players.find(x=>x.n===n); if(!p) return;
      const s = S.players[n] || {};
      const g = Math.max(1, s.gp || 0);
      const A = p.a;
      h += `<div style="padding:10px 14px;border-bottom:1px solid #171f2b">
        <div style="display:flex;align-items:center;gap:8px"><b>${p.n}</b><span class="mini">${p.t} · ${p.p} · 评分 ${p.o}</span>
          <span class="spacer" style="flex:1"></span><button class="chip" data-unwatch="${p.n}">移出</button></div>
        <div class="mini" style="margin-top:4px">三分 ${A.tp} · 中投 ${A.mid} · 传球 ${A.pas} · 控球 ${A.bhd} · 抢断 ${A.stl} · 盖帽 ${A.blk} · 速度 ${A.spd} · 力量 ${A.str}</div>
        <div class="mini" style="margin-top:2px">${s.gp ? `本季 ${(s.pts/g).toFixed(1)} 分 ${(s.reb/g).toFixed(1)} 板 ${(s.ast/g).toFixed(1)} 助` : '本季暂无出场'}</div>
      </div>`;
    });
    h += `</div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-unwatch]').forEach(b => {
      b.onclick = () => { S.scout.watch = S.scout.watch.filter(x=>x!==b.dataset.unwatch); afterAction('已移出关注名单'); };
    });
  }
  function scoutTasks(P){
    const tasks = S.scout.tasks || [];
    const opts = [['PG','后卫'],['SF','锋线'],['C','内线'],['ALL','全位置']];
    const sd = (S.staff.chiefScout || (S.staff.assist || {}).scout);
    const seen = Object.keys(S.scout.seen || {}).length;
    let h = `<div class="two">
      <div class="card"><div class="card-h"><b>派遣球探</b><span class="spacer"></span><span class="pill">考察点 ${S.scout.points}</span></div>
        <div class="panel" style="font-size:12px;color:#a9b6c9">每次任务消耗 2 点，3 天后回报 3 名球员的完整报告（1 名重点 + 2 名潜力）。</div>
        <div class="panel chips">${opts.map(o=>`<button class="btn ghost" data-task="${o[0]}" ${S.scout.points>=2?'':'disabled'}>考察${o[1]}</button>`).join('')}</div>`;
    if(tasks.length){
      h += `<div class="card-h" style="border-top:1px solid var(--line)"><b>进行中的任务</b></div>`;
      tasks.forEach(t=>{
        h += `<div class="rowline"><span class="nm">${t.pos==='ALL'?'全位置':t.pos} 考察</span><span class="mini">第 ${t.due} 日回报（还有 ${Math.max(0,t.due-S.day)} 天）</span></div>`;
      });
    } else {
      h += `<div class="empty">暂无进行中的考察任务。</div>`;
    }
    h += `</div>
      <div class="card"><div class="card-h"><b>球探部门</b></div>
        <div class="panel" style="font-size:12px;color:#a9b6c9;line-height:2">
          <div>球探主管：<b style="color:#e9eef7">${sd?sd.name:'—'}</b>${sd?`（评分 ${sd.rating}）`:''}</div>
          <div>每周考察点：<b style="color:#e9eef7">${2 + Math.floor((S.facilities.scouting-1)/2) + (sd&&sd.rating>=80?1:0)}</b>${sd&&sd.rating>=80?'（含主管 +1）':''}</div>
          <div>已掌握报告：<b style="color:#7ee2a8">${seen}</b> 人</div>
          <div>关注名单：<b style="color:#7ee2a8">${S.scout.watch.length}</b> 人</div>
          <div class="mini" style="margin-top:6px">升级球探部可提高每周考察点；主管评分 80 以上每周额外 +1。</div>
        </div>
      </div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-task]').forEach(b => {
      b.onclick = () => { const r = LG.assignScoutTask(S, b.dataset.task); afterAction(r.msg); };
    });
  }

  /* ================= 训练 ================= */
  function renderTrain(){
    $('trainBody').innerHTML = '<div class="train-head">' +
      modHead('训练', '团队、个人与每周计划') +
      '<button class="train-points-btn ad-use" type="button" data-train-points title="每次增加 6 点训练点数">增加训练点数 6 点</button>' +
      '</div>' + subnav('train') + '<div id="trainPane"></div>';
    bindSub('train', renderTrain);
    const trainAddBtn = $('trainBody').querySelector('[data-train-points]');
    if(trainAddBtn) trainAddBtn.onclick = () => {
      adUnlock('trainPoints', '增加训练点数 6 点', () => {
        S.training = S.training || {};
        S.training.points = Math.max(0, (Number(S.training.points) || 0) + 6);
        afterAction('训练点数 +6');
      });
    };
    const P = $('trainPane');
    if(subSel.train === 'individual') trainIndividual(P);
    else if(subSel.train === 'focus') trainFocus(P);
    else if(subSel.train === 'load') trainLoad(P);
    else if(subSel.train === 'development') trainDevelopment(P);
    else if(subSel.train === 'log') trainLog(P);
    else trainTeam(P);
  }
  function trainTeam(P){
    const weekly = 2 + Math.floor((S.facilities.training - 1) / 2);
    let h = `<div class="kpis">
      <div class="kpi"><span>训练点</span><b>${S.training.points}</b><small>每周 +${weekly} 点</small></div>
      <div class="kpi"><span>训练馆等级</span><b>${S.facilities.training}</b><small>Lv.${S.facilities.training} / 5</small></div>
      <div class="kpi"><span>生效中的特训</span><b>${S.training.buffs.length}</b><small>每场消耗 1 场</small></div>
      <div class="kpi"><span>个人特训次数</span><b>${S.training.log.filter(x=>x.txt.indexOf('全队')<0).length}</b><small>单项上限 +5</small></div>
    </div>`;
    h += `<div class="card"><div class="card-h"><b>团队训练</b><span class="spacer"></span><span class="mini">持续 6 场 · 可叠加</span></div><div class="grid2" style="padding:12px 14px">`;
    Object.keys(LG.DRILLS).forEach(k=>{
      const d = LG.DRILLS[k];
      h += `<div style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:#121925">
        <div style="display:flex;align-items:center;gap:8px"><b style="font-size:13px">${d.label}</b><span style="flex:1"></span><span class="tag off">${d.cost} 点</span></div>
        <div class="mini" style="margin:6px 0 8px">${d.desc}</div>
        <button class="btn ghost" data-drill="${k}" ${S.training.points>=d.cost?'':'disabled'}>安排训练</button></div>`;
    });
    h += `</div>`;
    if(S.training.buffs.length){
      h += `<div class="panel chips">${S.training.buffs.map(b=>`<span class="tag def">${b.label} · 剩 ${b.games} 场</span>`).join('')}</div>`;
    }
    h += `</div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-drill]').forEach(b => {
      b.onclick = () => { const r = LG.buyDrill(S, b.dataset.drill); afterAction(r.msg); };
    });
  }
  function trainIndividual(P){
    const roster = LG.rosterOf(S.user).slice(0, 10);
    if(!trainSel || !roster.some(p=>p.n===trainSel)) trainSel = roster[0].n;
    let h = `<div class="card"><div class="card-h"><b>个人特训</b><span class="spacer"></span><span class="mini">2 点 / 次 · 单项上限 +5 · 强度影响收益与伤病风险</span></div>
      <div class="panel chips">${roster.map(p=>`<button class="chip ${trainSel===p.n?'sel':''}" data-tp="${p.n}">${p.n} <span style="color:#5d6879">${p.o}</span></button>`).join('')}</div>
      <div class="panel chips">${[['light','轻负荷（+1 / 风险 0）'],['normal','常规（+1 / 风险 2%）'],['heavy','高强度（+2 / 风险 7%）']].map(x=>`<button class="chip ${trainIntensity===x[0]?'sel':''}" data-int="${x[0]}">${x[1]}</button>`).join('')}</div>
      <div class="panel chips">${Object.keys(LG.TRAIN_GROUPS).map(k=>`<button class="btn ghost" data-tg="${k}" ${S.training.points>=2?'':'disabled'}>${LG.TRAIN_GROUPS[k].label}特训</button>`).join('')}</div>
      <div id="trainDetail" class="panel"></div></div>`;
    P.innerHTML = h;
    const detail = () => {
      const p = roster.find(x=>x.n===trainSel);
      const dev = S.training.dev[trainSel] || {};
      const keys = Object.keys(dev);
      const label = { tp:'三分', mid:'中投', lay:'上篮', ft:'罚球', bhd:'控球', pas:'传球', pvs:'视野', piq:'球商', stl:'抢断', blk:'盖帽', idf:'内防', pdf:'外防', spd:'速度', str:'力量', sta:'体力', agi:'敏捷' };
      $('trainDetail').innerHTML = `<div style="font-size:11.5px;color:#8a96aa;line-height:1.9">
        <b style="color:#e9eef7">${p.n}</b> · ${p.p} · 评分 ${p.o}<br>
        ${keys.length ? '本赛季已提升：' + keys.map(k=>`${label[k]||k} +${dev[k]}`).join('、') : '还没有接受过个人特训'}</div>`;
    };
    detail();
    P.querySelectorAll('[data-tp]').forEach(b => {
      b.onclick = () => { trainSel = b.dataset.tp; [...P.querySelectorAll('[data-tp]')].forEach(x=>x.classList.toggle('sel', x===b)); detail(); };
    });
    P.querySelectorAll('[data-tg]').forEach(b => {
      b.onclick = () => { const r = LG.trainPlayer(S, trainSel, b.dataset.tg, trainIntensity); afterAction(r.msg); };
    });
    P.querySelectorAll('[data-int]').forEach(b => {
      b.onclick = () => { trainIntensity = b.dataset.int; trainIndividual(P); };
    });
  }
  const FOCUS_META = [
    ['off','进攻重点','全队命中率 +0.8%'],
    ['def','防守重点','对手命中率 -0.8%'],
    ['cond','体能重点','体力衰减 -7%'],
    ['rec','恢复为主','体力衰减 -10%（不练战术）']
  ];
  function trainFocus(P){
    let h = `<div class="card"><div class="card-h"><b>本周训练计划</b><span class="spacer"></span><span class="mini">持续生效，直到你更换</span></div>
      <div class="panel chips">${FOCUS_META.map(f=>`<button class="chip ${S.training.focus===f[0]?'sel':''}" data-focus="${f[0]}">${f[1]}</button>`).join('')}</div>
      <div class="panel" style="font-size:11.5px;color:#8a96aa;line-height:1.9">`;
    FOCUS_META.forEach(f=>{ h += `<div><b style="color:#cfd8e6">${f[1]}</b>：${f[2]}</div>`; });
    h += `</div><div class="panel" style="font-size:12px;color:#a9b6c9">当前：<b style="color:var(--gold)">${(FOCUS_META.find(f=>f[0]===S.training.focus)||['','未设置'])[1]}</b>
      <button class="chip" data-focus="none" style="margin-left:8px">取消重点</button></div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-focus]').forEach(b => {
      b.onclick = () => {
        S.training.focus = b.dataset.focus === 'none' ? null : b.dataset.focus;
        afterAction('训练重点已更新');
      };
    });
  }
  function trainLoad(P){
    const loads = S.training.load || {};
    const roster = LG.rosterOf(S.user);
    let h = `<div class="kpis">
      <div class="kpi"><span>体系熟练度</span><b>${Math.round(S.training.system||50)}</b><small>0–100 · 训练与比赛积累</small></div>
      <div class="kpi"><span>高负荷球员</span><b style="color:${Object.values(loads).filter(x=>x.intensity==='heavy').length>2?'#ff8f6b':'#e9eef7'}">${Object.values(loads).filter(x=>x.intensity==='heavy').length}</b><small>高强度训练有伤病风险</small></div>
      <div class="kpi"><span>伤停</span><b>${LG.injuryList(S).length}</b><small>训练或比赛受伤</small></div>
    </div><div class="card"><div class="card-h"><b>负荷管理</b><span class="spacer"></span><span class="mini">轻 / 常规 / 高强度</span></div>
      <table class="st2"><thead><tr><th class="nm">球员</th><th>评分</th><th>最近强度</th><th>日期</th><th>伤病风险</th><th>伤停</th></tr></thead><tbody>`;
    roster.slice(0,14).forEach(p=>{
      const l = loads[p.n];
      const risk = l ? ({light:0,normal:2,heavy:7}[l.intensity]||0) : 0;
      const inj = (S.injuries||{})[p.n];
      const idt = (S.injuryDetails||{})[p.n];
      h += `<tr><td class="nm">${p.n}</td><td>${p.o}</td><td>${l?({light:'轻负荷',normal:'常规',heavy:'高强度'}[l.intensity]||l.intensity):'未安排'}</td>
        <td>${l?('第 '+l.day+' 日'):'—'}</td><td style="color:${risk>=7?'#ff8f6b':'#a9b6c9'}">${risk}%</td><td>${inj?`<span style="color:#ff8f6b">${idt?idt.label+' · ':''}${inj} 场</span>`:'健康'}</td></tr>`;
    });
    h += `</tbody></table><div class="legend-row"><span>负荷只影响下一次特训的伤病判定；医疗中心等级会降低比赛伤病概率。</span></div></div>`;
    P.innerHTML = h;
  }

  function trainDevelopment(P){
    const dev = S.training.dev || {};
    const roster = LG.rosterOf(S.user);
    let h = `<div class="card"><div class="card-h"><b>球员发展</b><span class="spacer"></span><span class="mini">本赛季个人特训累计</span></div>
      <table class="st2 dev-table"><thead><tr><th class="nm">球员</th><th>位置</th><th>年龄</th><th>评分</th><th>潜力</th><th>已提升</th></tr></thead><tbody>`;
    roster.forEach(p=>{
      const d = dev[p.n] || {};
      const keys = Object.keys(d);
      h += `<tr><td class="nm">${p.n}</td><td>${p.p}</td><td>${p.age||'—'}</td><td>${p.o}</td><td>${p.pot}</td><td class="mini">${keys.length?keys.map(k=>k+' +'+d[k]).join('、'):'—'}</td></tr>`;
    });
    h += `</tbody></table><div class="legend-row"><span>单项属性上限 +5；高强度一次可提升 2 项，轻负荷适合赛季中维持。</span></div></div>`;
    const ag = (S.agingLog||[]).filter(x=>x.team===S.user).slice(-40).reverse();
    h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>跨赛季年龄与成长</b><span class="spacer"></span><span class="mini">每次进入新赛季自动结算</span></div>
      <div class="panel mini">按 GROWTH / PEAK / DECLINE 三阶段结算：未到 PeakAge 成长；达到 PeakAge 停止成长；PeakAge+1 起按 RegressionRate 衰退。PeakAge 和潜力范围固定写在球员身上，每个新存档在范围内随机抽取一次；年龄和潜力评级决定属性点预算，年轻高潜会集中加到少数属性上，单项可能 <b>+3～+10</b>；总评再由位置/原型权重和综评补偿反推，所以单项 +1 不等于总评 +1。</div>`;
    if(!ag.length) h += `<div class="empty">还没有跨赛季记录，完成一个赛季后查看。</div>`;
    else {
      h += `<table class="st2 aging-table"><thead><tr><th>赛季</th><th class="nm">球员</th><th>年龄</th><th>评分变化</th><th>潜力</th></tr></thead><tbody>`;
      ag.forEach(x=>{ h += `<tr><td>${LG.yearLabelFor(S, x.season)}</td><td class="nm">${x.n}</td><td>${x.age}</td><td style="color:${x.delta>0?'#7ee2a8':x.delta<0?'#ff8f6b':'#a9b6c9'}">${x.from} → ${x.to}（${x.delta>0?'+':''}${x.delta}）<br><span class="mini">${x.phase==='growth'?'成长':x.phase==='peak'?'巅峰':x.phase==='decline'?'衰退':'—'}</span></td><td>${x.pot}</td></tr>`; });
      h += `</tbody></table><div class="legend-row"><span>成长：未到 PeakAge · 停止：PeakAge 当年 · 衰退：PeakAge+1 起；每名球员的峰值年龄和潜力范围固定，具体值在每个新存档中随机。</span></div>`;
    }
    h += `</div>`;
    const young = roster.filter(p=>p.age<=26 || p.pot-p.o>=6);
    const vets = roster.filter(p=>(p.age||25)>=29 || p.o>=84);
    const mentors = S.training.mentor || {};
    h += `<div class="card"><div class="card-h"><b>导师制度</b><span class="spacer"></span><span class="mini">Mentor Badges</span></div>
      <div class="form-row"><label>学员</label><select id="mentorYoung">${young.map(p=>`<option value="${p.n}">${p.n}（${p.age} 岁 · ${p.o}）</option>`).join('')}</select>
      <label>导师</label><select id="mentorVet">${vets.map(p=>`<option value="${p.n}">${p.n}（${p.age} 岁 · ${p.o}）</option>`).join('')}</select>
      <button class="btn" data-act="mentor-set">指派导师</button><button class="btn ghost" data-act="mentor-clear">取消</button></div>
      <div class="legend-row"><span>导师需 29 岁以上或评分 84+；被指导球员特训时额外提升 1 项属性。</span></div>
      <table class="st2"><thead><tr><th class="nm">学员</th><th>导师</th><th>效果</th><th></th></tr></thead><tbody>`;
    Object.keys(mentors).forEach(k=>{
      h += `<tr><td class="nm">${k}</td><td>${mentors[k]}</td><td class="mini">特训 +1 项属性</td><td><button class="btn ghost sm" data-mclear="${k}">解除</button></td></tr>`;
    });
    if(!Object.keys(mentors).length) h += `<tr><td colspan="4" class="mini">还没有指派导师。</td></tr>`;
    h += `</tbody></table></div>`;
    P.innerHTML = h;
    P.querySelector('[data-act="mentor-set"]')?.addEventListener('click', ()=>{
      const y = $('mentorYoung')?.value, v = $('mentorVet')?.value;
      const r = LG.setMentor(S, y, v);
      afterAction(r.msg);
    });
    P.querySelector('[data-act="mentor-clear"]')?.addEventListener('click', ()=>{
      const y = $('mentorYoung')?.value;
      const r = LG.setMentor(S, y, '');
      afterAction(r.msg);
    });
    P.querySelectorAll('[data-mclear]').forEach(b=>{
      b.onclick = ()=>{ const r = LG.setMentor(S, b.dataset.mclear, ''); afterAction(r.msg); };
    });
  }

  function trainLog(P){
    const log = S.training.log || [];
    if(!log.length){ P.innerHTML = '<div class="card"><div class="empty">还没有训练记录。</div></div>'; return; }
    let h = `<div class="card"><div class="card-h"><b>训练记录</b><span class="spacer"></span><span class="mini">最近 50 条</span></div>`;
    log.slice(0,50).forEach(x=>{
      h += `<div class="rowline"><span class="nm">${x.txt}</span><span class="mini">第 ${x.d} 日</span></div>`;
    });
    h += `</div>`;
    P.innerHTML = h;
  }

  /* ================= 球员进步（自由市场结束后） ================= */
  const PROG_ATTR_COLS = [
    ['csh', '内线'], ['mid', '中投'], ['tp', '三分'], ['idf', '内线防守'],
    ['pdf', '外线防守'], ['pas', '组织'], ['drb', '篮板'], ['spd', '运动能力'], ['piq', '智商']
  ];
  const PROG_ATTR_GROUPS = [
    { label: '终结', keys: [['csh', '内线终结'], ['lay', '上篮'], ['dnk', '扣篮'], ['sdk', '扣篮包'], ['phk', '勾手'], ['pfd', '造犯规']] },
    { label: '投篮', keys: [['mid', '中投'], ['tp', '三分'], ['ft', '罚球'], ['ofc', '无球进攻'], ['siq', '投篮智商']] },
    { label: '组织', keys: [['pas', '传球'], ['bhd', '控球'], ['swb', '运球'], ['pvs', '传球视野'], ['hnd', '持球']] },
    { label: '防守', keys: [['idf', '内线防守'], ['pdf', '外线防守'], ['stl', '抢断'], ['blk', '盖帽'], ['ppr', '防守篮板'], ['dfc', '防守意识']] },
    { label: '运动', keys: [['spd', '速度'], ['agi', '敏捷'], ['vrt', '弹跳'], ['hst', '加速'], ['sta', '体力'], ['dur', '耐久']] },
    { label: '篮板', keys: [['drb', '防守篮板'], ['orb', '进攻篮板'], ['str', '力量'], ['int', '综评补偿']] },
    { label: '智商', keys: [['piq', '进攻智商'], ['hiq', '防守智商'], ['pct', '投篮选择'], ['drf', '造犯规']] }
  ];
  function progGrade(v){
    if(v == null || isNaN(v)) return '—';
    if(v >= 95) return 'A+'; if(v >= 90) return 'A'; if(v >= 85) return 'A-';
    if(v >= 80) return 'B+'; if(v >= 75) return 'B'; if(v >= 70) return 'B-';
    if(v >= 65) return 'C+'; if(v >= 60) return 'C'; if(v >= 55) return 'C-';
    if(v >= 50) return 'D+'; if(v >= 45) return 'D'; return 'D-';
  }
  function progPotText(pot){
    if(pot == null) return '—';
    const g = LG && LG.potentialGrade ? LG.potentialGrade(pot).label : progGrade(pot);
    return `${pot} · ${g}`;
  }
  function progPotRangeText(p){
    if(!p || p.pot == null) return '—';
    const base = progPotText(p.pot);
    if(p.potMin == null || p.potMax == null) return base;
    return `${base}（${Math.round(p.potMin)}–${Math.round(p.potMax)}）`;
  }
  function progPeakRangeText(p){
    if(!p || p.peakAge == null) return '—';
    if(p.peakMin == null || p.peakMax == null) return String(p.peakAge);
    return `${p.peakAge} 岁（${Math.round(p.peakMin)}–${Math.round(p.peakMax)}）`;
  }
  function progDeltaTag(d){
    if(!d) return '';
    return `<span class="prog-delta ${d>0?'up':'down'}">${d>0?'▲':'▼'} ${Math.abs(d)}</span>`;
  }
  function progPosText(p){
    if(p && p.pz) return p.pz;
    const raw = p && p.p != null ? p.p : p;
    const map = { PG:'控卫', SG:'分卫', SF:'小前', PF:'大前', C:'中锋' };
    const s = String(raw || '').toUpperCase().replace(/[^A-Z]/g, '');
    const out = [];
    for(let i=0;i<s.length;){
      const two = s.slice(i,i+2);
      if(map[two]){ out.push(map[two]); i += 2; continue; }
      const one = s.charAt(i);
      if(map[one]){ out.push(map[one]); i += 1; continue; }
      i += 1;
    }
    return out.length ? out.join('/') : '—';
  }
  function progHeight(h){
    if(h == null || h === '') return '—';
    let inches = 0;
    if(typeof h === 'number') inches = h;
    else {
      const s = String(h).trim();
      const m = s.match(/^(\d+)\s*[-'’]\s*(\d+)/);
      if(m) inches = (+m[1]) * 12 + (+m[2]);
      else if(/^\d+(\.\d+)?$/.test(s)) inches = +s;
      else return s;
    }
    if(!inches) return '—';
    return `${Math.floor(inches / 12)}'${inches % 12}" / ${(inches * 2.54 / 100).toFixed(2)}米`;
  }
  function progPhaseText(phase){
    return phase === 'growth' ? '成长' : phase === 'peak' ? '巅峰' : phase === 'decline' ? '衰退' : '—';
  }
  function progBadgeLevel(lv){
    const B = window.NBABadges;
    const m = B && B.levelMeta ? B.levelMeta(lv) : null;
    return m && m.level ? m.cn : '—';
  }
  function progBadgeChangeText(c){
    if (!c) return '';
    if (c.from > 0 && c.to > 0) return `${c.name || c.id} ${progBadgeLevel(c.from)} → ${progBadgeLevel(c.to)}`;
    if (c.to > 0) return `获得 ${c.name || c.id} · ${progBadgeLevel(c.to)}`;
    return `失去 ${c.name || c.id}`;
  }
  function progBadgeHistoryHtml(p){
    const hist = (p && p.devHistory || []).filter(r=>r.badges && r.badges.changes && r.badges.changes.length).slice(-3).reverse();
    if (!hist.length) return '<div class="prog-badge-history"><div class="prog-badge-empty">暂无跨赛季徽章变化；赛季结算后会在这里记录升降级。</div></div>';
    return '<div class="prog-badge-history"><div class="prog-badge-head"><b>徽章成长</b><span>年龄阶段 · 特训 · 出场表现</span></div>' +
      hist.map(r=>`<div class="prog-badge-log"><b>${LG.yearLabelFor(S, r.season)}</b><span>${esc(progPhaseText(r.phase))} · ${r.badges.source === 'data' ? '原始徽章' : '推导徽章'}</span>` +
        r.badges.changes.map(c=>`<em>${esc(progBadgeChangeText(c))}</em><small>${esc(c.reason || '赛季结算')}</small>`).join('') + '</div>').join('') + '</div>';
  }
  function progBar(v){
    const n = Math.max(0, Math.min(100, Number(v) || 0));
    return `<div class="prog-bar"><i style="width:${n}%"></i></div>`;
  }
  function progDetailHtml(p){
    const a = p.a || {};
    const rec = (p.devHistory || []).slice(-1)[0] || null;
    const currentPhase = LG && LG.progressionPhase ? LG.progressionPhase(p) : (rec && rec.phase);
    const salary = LG.contractSalary(S, p), years = LG.contractYears(S, p);
    const arch = p.archLabel || p.arch || '—';
    const groups = PROG_ATTR_GROUPS.map(g=>{
      const rows = g.keys.map(([k, label])=>{
        const v = a[k] == null ? '—' : a[k];
        const ad = rec && rec.attrs && rec.attrs[k] ? rec.attrs[k].delta : 0;
        return `<div class="prog-detail-row"><span>${esc(label)}</span><b>${esc(v)}</b>${progDeltaTag(ad)}</div>`;
      }).join('');
      return `<div class="prog-detail-group"><div class="prog-detail-gh"><b>${esc(g.label)}</b></div><div class="prog-detail-rows">${rows}</div></div>`;
    }).join('');
    return `<div class="prog-tab-panel">
      <div class="prog-tab-head"><b>球员详情</b><span>${esc(progPosText(p))} · ${p.age || '—'} 岁 · ${esc(progHeight(p.h))}</span></div>
      <div class="prog-detail-info">
        <div><span>位置</span><b>${esc(progPosText(p))}</b></div>
        <div><span>身高</span><b>${esc(progHeight(p.h))}</b></div>
        <div><span>体重</span><b>${p.wt ? p.wt + ' kg' : '—'}</b></div>
        <div><span>年龄</span><b>${p.age || '—'}</b></div>
        <div><span>潜力</span><b>${progPotRangeText(p)}</b></div>
        <div><span>巅峰年龄</span><b>${progPeakRangeText(p)}</b></div>
        <div><span>原型</span><b>${esc(arch)}</b></div>
        <div><span>合同</span><b>${years} 年 · $${salary.toFixed(1)}M</b></div>
        <div><span>发展阶段</span><b>${esc(progPhaseText(currentPhase))}</b></div>
      </div>
      <div class="prog-detail-groups">${groups}</div>
    </div>`;
  }
  function progTendencyHtml(p){
    const a = p.a || {}, dna = p.dna || {};
    const rows = [
      ['使用率', dna.usage != null ? dna.usage : (Number(p.o || 60) - 60) * 2.2 + 25],
      ['三分', dna.three != null ? dna.three : (Number(a.tp || 40) - 40) * 1.6],
      ['中投', dna.mid != null ? dna.mid : a.mid],
      ['篮下', dna.rim != null ? dna.rim : a.csh],
      ['传球', dna.pass != null ? dna.pass : a.pas],
      ['篮板', a.drb],
      ['防守', Math.round(((Number(a.idf) || 0) + (Number(a.pdf) || 0)) / 2)],
      ['运动', Math.round(((Number(a.spd) || 0) + (Number(a.agi) || 0) + (Number(a.vrt) || 0)) / 3)]
    ];
    return `<div class="prog-tab-panel">
      <div class="prog-tab-head"><b>球员倾向</b><span>由细项与 DNA 推导</span></div>
      <div class="prog-tendency-list">${rows.map(([label, v])=>`<div class="prog-tendency-row"><div><span>${esc(label)}</span><b>${Math.round(Number(v) || 0)}</b></div>${progBar(v)}</div>`).join('')}</div>
    </div>`;
  }
  function progBadgesHtml(p){
    const B = window.NBABadges;
    if (!B || !B.resolve) return '<div class="prog-tab-panel"><div class="prog-badge-empty">徽章模块未加载。</div></div>';
    const list = B.resolve(p) || [];
    const hasData = list.some(b=>b.origin === 'data'), hasDerived = list.some(b=>b.origin !== 'data');
    const source = hasData && hasDerived ? '数据 + 细项推导' : hasData ? '原始数据' : '按细项推导';
    const cards = list.map(b=>{
      const m = B.meta(b.id), lm = B.levelMeta(b.level);
      const cls = lm.level >= 4 ? 'hof' : lm.level === 3 ? 'gold' : lm.level === 2 ? 'silver' : 'bronze';
      return `<div class="prog-badge-card ${cls}"><b>${esc(m.cn)}</b><span>${esc(lm.cn)} · ${esc(m.desc)}</span></div>`;
    }).join('');
    return `<div class="prog-tab-panel">
      <div class="prog-tab-head"><b>能力徽章</b><span>${esc(source)} · 已参与模拟</span></div>
      <div class="prog-badge-grid">${cards || '<div class="prog-badge-empty">暂无徽章</div>'}</div>
      ${progBadgeHistoryHtml(p)}
    </div>`;
  }
  function progRoleText(p){
    const a = p.a || {};
    const vals = PROG_ATTR_COLS.map(x=>[x[0], a[x[0]]]).filter(x=>x[1] != null).sort((x,y)=>y[1]-x[1]);
    if(!vals.length) return '全能轮换';
    const k = vals[0][0];
    if(k === 'tp' || k === 'mid') return '外线得分手';
    if(k === 'idf' || k === 'pdf') return '防守尖兵';
    if(k === 'pas') return '组织核心';
    if(k === 'drb') return '篮板终结者';
    if(k === 'spd') return '转换推进器';
    return '全能轮换';
  }
  function progStrengthText(p){
    const a = p.a || {};
    return PROG_ATTR_COLS.map(x=>[x[1], a[x[0]]]).filter(x=>x[1] != null)
      .sort((x,y)=>y[1]-x[1]).slice(0,3).map(x=>x[0]).join(' / ');
  }
  function progPlayerPhoto(p){
    const eraKey = S.era || 'modern2026';
    const key = (p && (p.en || p.n)) || '';
    const eraPhotos = window.ERA_PLAYER_PHOTOS && window.ERA_PLAYER_PHOTOS[eraKey];
    const modern = window.PLAYER_PHOTOS && window.PLAYER_PHOTOS[key];
    const eraPhoto = eraPhotos && eraPhotos[key];
    return eraKey !== 'modern2026' ? (eraPhoto || modern || '') : (modern || eraPhoto || '');
  }
  function spriteForPhoto(src){
    const map = window.PLAYER_PHOTO_SPRITES;
    return src && map && map[src] ? map[src] : null;
  }
  function spritePhotoHtml(src, cls, label, square){
    const sp = spriteForPhoto(src);
    if(!sp){
      if(square) return '';
      return `<img class="${cls}" src="${esc(src)}" alt="${esc(label)}" loading="lazy" decoding="async">`;
    }
    const left = (-sp.x / sp.sw * 100).toFixed(3) + '%';
    const top = (-sp.y / sp.sh * 100).toFixed(3) + '%';
    const width = (sp.sw / sp.cw * 100).toFixed(3) + '%';
    const shift = square ? ' + 2%' : '';
    return `<span class="${cls} sprite-photo" role="img" aria-label="${esc(label)}"><img src="${esc(sp.s)}" alt="" style="left:0;top:0;width:${width};height:auto;transform:translate(${left},calc(${top}${shift}))" loading="lazy" decoding="async"></span>`;
  }
  function renderProgress(){
    const P = $('progressBody');
    if(!P) return;
    const teamAbbr = progressTeam && S.teams[progressTeam] ? progressTeam : S.user;
    progressTeam = teamAbbr;
    const team = S.teams[teamAbbr] || {};
    const teamName = ((team.city || '') + (team.cn || teamAbbr)) || teamAbbr;
    const teamColor = (typeof COLORS !== 'undefined' && COLORS[teamAbbr]) || '#1d4e79';
    const teamOptions = Object.keys(S.teams).sort((a,b)=>{
      const ta = S.teams[a] || {}, tb = S.teams[b] || {};
      return String((ta.city || '') + (ta.cn || a)).localeCompare(String((tb.city || '') + (tb.cn || b)));
    }).map(ab=>{
      const t = S.teams[ab] || {};
      const label = ((t.city || '') + (t.cn || ab)) || ab;
      return `<option value="${esc(ab)}"${ab === teamAbbr ? ' selected' : ''}>${esc(label)}${ab === S.user ? ' · 我的球队' : ''}</option>`;
    }).join('');
    const all = LG.rosterOf(teamAbbr).slice().sort((a,b)=>(b.o-a.o)||String(a.n).localeCompare(String(b.n)));
    if(!all.length){
      P.innerHTML = `<div class="prog-shell"><div class="prog-top"><div class="prog-brand"><b>王朝</b><span>联盟</span><em>球员进步</em></div><div class="prog-team-right"><select id="progTeam" class="prog-team-select" aria-label="切换球队" title="切换球队">${teamOptions}</select><b class="prog-team-badge" style="background:${teamColor}">${teamLogoTag(teamAbbr,'')}</b></div></div><div class="prog-empty"><b>没有可查看的阵容</b>完成自由市场后，这里会列出球员的成长与衰退。</div></div>`;
      const teamSelEmpty = $('progTeam');
      if(teamSelEmpty) teamSelEmpty.onchange = ()=>{ progressTeam = teamSelEmpty.value; progressSel = null; progressPos = 'ALL'; renderProgress(); };
      return;
    }
    const filtered = all.filter(p=>progressPos === 'ALL' || String(p.p || '').indexOf(progressPos) >= 0);
    let p = filtered.find(x=>x.n === progressSel) || filtered[0] || all[0];
    progressSel = p.n;
    const rec = (p.devHistory || []).slice(-1)[0] || null;
    const pn = String(p.n || '?');
    const ini = /·/.test(pn) ? pn.split('·').map(x=>x[0] || '').join('').slice(0,2).toUpperCase()
      : (/[\u4e00-\u9fff]/.test(pn) ? pn.slice(0,2) : pn.split(/\s+/).map(x=>x[0] || '').join('').slice(0,2).toUpperCase());
    const photo = progPlayerPhoto(p);
    const photoHtml = photo ? spritePhotoHtml(photo, 'prog-player-photo', p.n, false) : '';
    const height = progHeight(p.h);
    const inj = S.injuryDetails && S.injuryDetails[p.n];
    const health = inj ? (inj.label || inj.type || '伤停') : '健康';
    const approval = S.approval == null ? 50 : S.approval;
    const mood = teamAbbr === S.user
      ? (approval >= 70 ? '士气高涨' : approval >= 45 ? '稳定' : '低迷')
      : '—';
    const salary = LG.contractSalary(S, p), years = LG.contractYears(S, p);
    const ovrDelta = rec ? rec.delta : 0;
    const phaseText = rec ? progPhaseText(rec.phase) : '暂无结算';
    const recSeason = rec && rec.season != null ? LG.yearLabelFor(S, rec.season) : '—';
    const potDelta = rec && rec.potFrom != null ? p.pot - rec.potFrom : 0;
    const role = progRoleText(p);
    const strengths = progStrengthText(p);
    const tabPanel = progressTab === '详情' ? progDetailHtml(p) :
      progressTab === '倾向' ? progTendencyHtml(p) :
      progressTab === '徽章' ? progBadgesHtml(p) : '';

    let h = `<div class="prog-shell">
      <div class="prog-top">
        <div class="prog-brand"><b>王朝</b><span>联盟</span><em>球员进步</em></div>
        <div class="prog-team-right"><select id="progTeam" class="prog-team-select" aria-label="切换球队" title="切换球队">${teamOptions}</select><b class="prog-team-badge" style="background:${teamColor}">${teamLogoTag(teamAbbr,'')}</b></div>
      </div>
      <div class="prog-hero">
        <div class="prog-team-logo"><span class="lg" style="background:${teamColor}">${teamLogoTag(teamAbbr,'')}</span><small>${esc(teamName)}</small></div>
        <div class="prog-portrait ${photoHtml ? 'has-photo' : ''}"><div class="prog-face">${esc(ini)}</div>${photoHtml}<div class="prog-jersey">${esc(teamAbbr)} · ${esc(p.p || '—')}</div></div>
        <div class="prog-ovr"><div class="prog-ring" style="--ovr:${p.o}"><div class="prog-ring-in"><b>${p.o}</b><span>综评</span></div></div>${progDeltaTag(ovrDelta)}</div>
        <div class="prog-bio">
          <div class="prog-kicker">${esc(progPosText(p))} · ${esc(S.eraInfo && S.eraInfo.label || '王朝')}</div>
          <h1>${esc(p.n)}</h1>
          <div class="prog-meta">身高 ${height} · ${p.age || '—'} 岁 · 潜力 ${progPotRangeText(p)}</div>
          <div class="prog-role">${esc(role)}</div>
          <div class="prog-strengths">强项：${esc(strengths || '—')}</div>
        </div>
        <div class="prog-facts">
          <div><span>疲劳度</span><b>${esc(health)}</b></div>
          <div><span>心情</span><b>${esc(mood)}</b></div>
          <div><span>合约</span><b>${years} 年 · $${salary.toFixed(1)}M</b></div>
          <div><span>发展阶段</span><b>${phaseText}</b></div>
        </div>
      </div>
      <div class="prog-tabs">
        <span class="prog-tab-main">查看名单</span><span class="prog-tab-pill">简单</span>
        ${['详情','倾向','徽章','球员名单'].map(x=>`<button class="prog-tab ${x===progressTab?'on':''}" data-prog-tab="${x}">${x}</button>`).join('')}
      </div>
      ${tabPanel}
      <div class="prog-roster-panel" ${progressTab==='球员名单' ? '' : 'style="display:none"'}>
      <div class="prog-toolbar"><b>球员名单</b><span>${filtered.length} 人 · ${recSeason} 结算</span><span class="spacer"></span><span>位置</span><select id="progPos">${['ALL','PG','SG','SF','PF','C'].map(v=>`<option value="${v}"${progressPos===v?' selected':''}>${v==='ALL'?'所有位置':progPosText(v)}</option>`).join('')}</select><span class="prog-scroll-hint">左右滑动查看属性 →</span></div>
      <div class="prog-table-wrap"><table class="prog-table">
        <thead><tr><th>姓名</th><th>位置</th><th>年龄</th><th>评级</th>${PROG_ATTR_COLS.map(x=>`<th>${x[1]}</th>`).join('')}<th>潜力</th><th>徽章</th></tr></thead>
        <tbody>${filtered.map(row=>{
          const rr = (row.devHistory || []).slice(-1)[0] || null;
          const rd = rr ? rr.delta : 0;
          const rp = rr && rr.potFrom != null ? row.pot - rr.potFrom : 0;
          const bchanges = rr && rr.badges && rr.badges.changes ? rr.badges.changes : [];
          const btext = bchanges.length ? bchanges.map(progBadgeChangeText).join('；') : '—';
          const attrs = PROG_ATTR_COLS.map(([k])=>{
            const val = row.a && row.a[k] != null ? row.a[k] : null;
            const ad = rr && rr.attrs && rr.attrs[k] ? rr.attrs[k].delta : 0;
            return `<td class="${ad>0?'prog-grade up':ad<0?'prog-grade down':''}">${progGrade(val)}${progDeltaTag(ad)}</td>`;
          }).join('');
          return `<tr class="${row.n===progressSel?'sel':''}" data-prog-row="${esc(row.n)}">
            <td class="prog-name-cell"><span class="prog-pname">${esc(row.n)}</span></td>
            <td class="prog-pos">${esc(progPosText(row))}</td>
            <td>${row.age || '—'}</td>
            <td class="${rd>0?'prog-grade up':rd<0?'prog-grade down':''}">${row.o}${progDeltaTag(rd)}</td>
            ${attrs}
            <td class="${rp>0?'prog-grade up':rp<0?'prog-grade down':''}">${progGrade(row.pot)}${progDeltaTag(rp)}</td>
            <td class="prog-badges-cell">${esc(btext)}</td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
      </div>
      <div class="prog-foot">
        <span>${recSeason} 结算 · ${phaseText}${rec && rec.attrPoints ? ' · 本季 '+rec.attrPoints+' 个属性点' : ''} · 绿色为进步，红色为退步；年龄/潜力决定属性预算，年轻高潜集中加点，单项可能大幅变化；总评按位置/原型权重与综评补偿反推。</span>
        <div class="prog-actions">
          <button class="btn ghost" id="progClose">返回休赛期</button>
          <button class="btn" id="progNewSeason" ${S.freeAgency && S.freeAgency.done ? '' : 'disabled'}>开启新赛季</button>
        </div>
      </div>
    </div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-prog-row]').forEach(tr=>{
      tr.onclick = ()=>{ progressSel = tr.dataset.progRow; renderProgress(); };
    });
    P.querySelectorAll('[data-prog-tab]').forEach(b=>{
      b.onclick = ()=>{ progressTab = b.dataset.progTab; renderProgress(); };
    });
    const posSel = $('progPos');
    if(posSel) posSel.onchange = ()=>{ progressPos = posSel.value; renderProgress(); };
    const teamSel = $('progTeam');
    if(teamSel) teamSel.onchange = ()=>{
      progressTeam = teamSel.value;
      progressSel = null;
      progressPos = 'ALL';
      renderProgress();
    };
    if($('progClose')) $('progClose').onclick = ()=>{ view('vHub'); renderHub(); };
    if($('progNewSeason')) $('progNewSeason').onclick = ()=>{
      if(!(S.freeAgency && S.freeAgency.done)) { toast('请先完成自由市场'); return; }
      LG.newSeason(S); saveGame(); progressSel = null; view('vHub'); renderHub();
      toast(LG.seasonLabel(S) + ' 赛季开始');
    };
  }

  /* ================= 数据与排名 ================= */
  function renderStats(){
    $('statsBody').innerHTML = modHead('数据与排名', '联盟、球队、球员与赛程') + subnav('stats') + '<div id="statsPane"></div>';
    bindSub('stats', renderStats);
    const P = $('statsPane');
    if(subSel.stats === 'standings') statsStandings(P);
    else if(subSel.stats === 'team') statsTeam(P);
    else if(subSel.stats === 'player') statsPlayer(P);
    else if(subSel.stats === 'schedule') statsSchedule(P);
    else if(subSel.stats === 'daily') statsDaily(P);
    else if(subSel.stats === 'awards') statsAwards(P);
    else if(subSel.stats === 'career') statsCareer(P);
    else if(subSel.stats === 'injuries') statsInjuries(P);
    else if(subSel.stats === 'recap') statsRecap(P);
    else statsPower(P);
  }
  function statsPower(P){
    const rows = LG.powerRank(S);
    let h = `<div class="card"><div class="card-h"><b>实力榜</b><span class="spacer"></span><span class="mini">${LG.seasonLabel(S)} 赛季 · 第 ${S.day} 日</span></div>
      <table class="st2"><thead><tr><th>#</th><th class="nm">球队</th><th>战绩</th><th>净胜</th><th>近10</th><th>阵容</th><th>评分</th></tr></thead><tbody>`;
    rows.forEach(r=>{
      h += `<tr class="${r.isUser?'me':''}"><td>${r.rank}</td><td class="nm">${teamLogoTag(r.abbr,'tbl-team-logo')}${r.abbr} <span style="color:#5d6879">${r.cn}</span></td>
        <td>${r.w}-${r.l}</td><td style="color:${r.diff>=0?'#7ee2a8':'#ff8f6b'}">${r.diff>0?'+':''}${r.diff.toFixed(1)}</td>
        <td>${r.l10}-${Math.min(10,r.w+r.l)-r.l10}</td><td>${r.ovr}</td><td><b>${r.score.toFixed(1)}</b></td></tr>`;
    });
    h += `</tbody></table><div class="legend-row"><span>评分 = 胜率（早期向 50% 收缩）+ 净胜分 + 近 10 场 + 阵容评分</span></div></div>`;
    P.innerHTML = h;
  }
  function statsStandings(P){
    const rows = LG.standings(S, statsConf);
    let h = `<div class="card"><div class="card-h"><b>联盟排名</b><span class="spacer"></span>
      <div class="chips"><button class="chip ${statsConf==='E'?'sel':''}" data-conf="E">东部</button>
      <button class="chip ${statsConf==='W'?'sel':''}" data-conf="W">西部</button></div></div>
      <table class="st2"><thead><tr><th>#</th><th class="nm">球队</th><th>分区</th><th>胜</th><th>负</th><th>胜率</th><th>胜差</th><th>近10</th><th>净胜</th></tr></thead><tbody>`;
    const perConf = Math.round((S.eraInfo.playoffTeams || 16) / 2);
    const playIn = !!S.eraInfo.playIn;
    const direct = playIn ? 6 : perConf;
    rows.forEach(r=>{
      const zone = playIn && r.rank > 6 && r.rank <= 10 ? ' <span class="tag">附加赛</span>' : '';
      h += `<tr class="${r.isUser?'me':''} ${r.rank===direct?'cut':''}"><td>${r.rank}</td>
        <td class="nm">${teamLogoTag(r.abbr,'tbl-team-logo')}${r.abbr} <span style="color:#5d6879">${r.cn}</span>${zone}</td><td class="mini">${LG.DIV[r.abbr]||''}</td>
        <td>${r.w}</td><td>${r.l}</td><td>${r.pct.toFixed(3).replace(/^0/,'')}</td>
        <td>${r.gb?r.gb.toFixed(1):'—'}</td><td>${r.last10||'—'}</td><td>${r.diff>0?'+':''}${r.diff}</td></tr>`;
    });
    h += `</tbody></table><div class="legend-row"><span>${playIn ? '前 6 名直接进入季后赛 · 第 7-10 名进入附加赛 · 第 6 名下方为 cutoff' : '东西部前 ' + perConf + ' 名进入季后赛 · 第 ' + perConf + ' 名下方为 cutoff'}</span></div></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-conf]').forEach(b=>{
      b.onclick = () => { statsConf = b.dataset.conf; statsStandings(P); };
    });
  }
  function statsTeam(P){
    const rows = LG.teamBoard(S).sort((a,b)=>b.diff-a.diff);
    let h = `<div class="card"><div class="card-h"><b>球队数据</b><span class="spacer"></span><span class="mini">按场均净胜分排序</span></div>
      <table class="st2"><thead><tr><th>#</th><th class="nm">球队</th><th>胜-负</th><th>得分</th><th>失分</th><th>净胜</th><th>FG%</th><th>3P%</th><th>板</th><th>助</th><th>失</th></tr></thead><tbody>`;
    rows.forEach((r,i)=>{
      h += `<tr class="${r.isUser?'me':''}"><td>${i+1}</td><td class="nm">${teamLogoTag(r.abbr,'tbl-team-logo')}${r.abbr} <span style="color:#5d6879">${r.cn}</span></td>
        <td>${r.w}-${r.l}</td><td>${r.pts.toFixed(1)}</td><td>${r.opp.toFixed(1)}</td>
        <td style="color:${r.diff>=0?'#7ee2a8':'#ff8f6b'}">${r.diff>0?'+':''}${r.diff.toFixed(1)}</td>
        <td>${(r.fgp*100).toFixed(1)}</td><td>${(r.tpp*100).toFixed(1)}</td>
        <td>${r.reb.toFixed(1)}</td><td>${r.ast.toFixed(1)}</td><td>${r.to.toFixed(1)}</td></tr>`;
    });
    h += `</tbody></table><div class="legend-row"><span>命中率为球队合计</span></div></div>`;
    P.innerHTML = h;
  }
  function statsPlayer(P){
    const rows = LG.playerBoard(S, 'pts', 20);
    const avg = (v, gp) => ((Number(v) || 0) / gp).toFixed(1);
    const pctCell = (made, att) => {
      const m = Number(made) || 0, a = Number(att) || 0;
      return `<td title="${m}/${a}">${a > 0 ? (m / a * 100).toFixed(1) + '%' : '—'}</td>`;
    };
    let h = `<div class="card stats-card"><div class="card-h"><b>球员数据</b><span class="spacer"></span>
      <span class="mini">场均 · 按得分排序 · 前 20</span><span class="mini stats-mobile-hint">← 左右滑动查看全部 →</span></div>`;
    if(!rows.length){ P.innerHTML = h + '<div class="empty">还没有足够的出场数据</div></div>'; return; }
    h += `<div class="stats-table-wrap"><table class="st2 stats-player-table"><colgroup>
      <col class="c-rank"><col class="c-name"><col class="c-team"><col class="c-gp"><col class="c-min"><col class="c-pts"><col class="c-reb"><col class="c-ast">
      <col class="c-stl"><col class="c-blk"><col class="c-to"><col class="c-tpm"><col class="c-fg"><col class="c-3p"><col class="c-ft">
    </colgroup><thead>
      <tr class="grp"><th rowspan="2" class="pl-rank">#</th><th rowspan="2" class="pl-name">球员</th><th rowspan="2" class="pl-team">球队</th><th rowspan="2">场次</th>
        <th colspan="8">场均</th><th colspan="3">命中率</th></tr>
      <tr><th>分钟</th><th>得分</th><th>篮板</th><th>助攻</th><th>抢断</th><th>盖帽</th><th>失误</th><th>三分</th><th>FG%</th><th>3P%</th><th>FT%</th></tr>
    </thead><tbody>`;
    rows.forEach((r,i)=>{
      const p = r.raw || S.players[r.n] || {};
      const gp = Math.max(1, Number(r.gp) || 0);
      const team = r.t || p.t || '—';
      h += `<tr class="${team===S.user?'me':''}">
        <td class="pl-rank">${i+1}</td><td class="pl-name nm" title="${esc(r.n)}">${esc(r.n)}</td><td class="pl-team">${teamLogoTag(team,'tbl-team-logo sm')}${esc(team)}</td><td>${r.gp}</td>
        <td>${avg(p.min, gp)}</td><td><b>${avg(p.pts, gp)}</b></td><td>${avg(p.reb, gp)}</td><td>${avg(p.ast, gp)}</td>
        <td>${avg(p.stl, gp)}</td><td>${avg(p.blk, gp)}</td><td>${avg(p.to, gp)}</td><td>${avg(p.tpm, gp)}</td>
        ${pctCell(p.fgm, p.fga)}${pctCell(p.tpm, p.tpa)}${pctCell(p.ftm, p.fta)}</tr>`;
    });
    h += `</tbody></table></div><div class="legend-row"><span>命中率为累计数据；0 次出手显示 —（悬停可看命中数/出手数）</span></div></div>`;
    P.innerHTML = h;
  }
  function statsSchedule(P){
    const maxDay = S.sched[S.sched.length-1].d;
    if(schedDay == null) schedDay = Math.max(1, Math.min(maxDay, S.day));
    schedDay = Math.max(1, Math.min(maxDay, schedDay));
    const games = LG.gamesOnDay(S, schedDay);
    let h = `<div class="card"><div class="card-h"><b>赛程与赛果</b><span class="spacer"></span>
      <span class="step"><button data-day="-1">‹</button><b style="width:auto;padding:0 6px">第 ${schedDay} 日</b><button data-day="1">›</button></span>
      <button class="chip ${schedDay===LG.AI_TRADE_DEADLINE_DAY?'sel':''}" data-jump-deadline="1" title="跳到交易截止日">截止日 · 第 ${LG.AI_TRADE_DEADLINE_DAY} 日</button></div>`;
    if(schedDay === LG.AI_TRADE_DEADLINE_DAY){
      h += `<div class="panel" style="margin:0 14px;border:1px solid rgba(255,207,92,.4);background:rgba(255,207,92,.06)"><b style="color:var(--gold)">⚡ 交易截止日</b> · AI 之间的交易市场在今天关闭，这也是本赛季你完成交易的最后机会。<button class="btn ghost sm" data-goto-trade="1" style="margin-left:8px">前往交易</button></div>`;
    }
    if(!games.length){
      h += `<div class="empty">这一天没有比赛。</div>`;
    } else {
      h += `<div style="max-height:420px;overflow:auto">`;
      games.forEach(g=>{
        const me = g.h===S.user || g.a===S.user;
        const done = g.done;
        h += `<div class="gline" ${me?'style="background:rgba(255,207,92,.05)"':''}>
          <span class="t">${g.a} @ ${g.h}</span>
          <span class="s">${done ? `<b class="${g.as>g.hs?'w':''}">${g.as}</b> - <b class="${g.hs>g.as?'w':''}">${g.hs}</b>` : '<span class="mini">未开赛</span>'}</span></div>`;
      });
      h += `</div>`;
    }
    h += `</div>`;
    const upcoming = S.sched.filter(g=>!g.done && (g.h===S.user||g.a===S.user)).slice(0,6);
    if(upcoming.length){
      h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>我的接下来 6 场</b></div>`;
      upcoming.forEach(g=>{
        const home = g.h===S.user, opp = home?g.a:g.h;
        h += `<div class="rowline"><span class="nm">${home?'主场':'客场'} vs ${teamLogoTag(opp,'tbl-team-logo xs')}${opp} ${S.teams[opp].cn}</span><span class="mini">第 ${g.d} 日 · 对手 ${S.teams[opp].w}-${S.teams[opp].l}</span></div>`;
      });
      h += `</div>`;
    }
    P.innerHTML = h;
    P.querySelectorAll('[data-day]').forEach(b=>{
      b.onclick = () => { schedDay += +b.dataset.day; statsSchedule(P); };
    });
    const jd = P.querySelector('[data-jump-deadline]');
    if(jd) jd.onclick = () => { schedDay = LG.AI_TRADE_DEADLINE_DAY; statsSchedule(P); };
    const gt = P.querySelector('[data-goto-trade]');
    if(gt) gt.onclick = () => { officeStartPage = 'trade'; view('vOffice'); };
  }

  /* ================= 联盟新闻 ================= */
  function statsDaily(P){
    const maxDay = S.sched[S.sched.length-1].d;
    if(window._dailyDay == null) window._dailyDay = Math.max(1, Math.min(maxDay, S.day));
    const day = Math.max(1, Math.min(maxDay, window._dailyDay));
    const rows = LG.dailyView(S, day);
    const leaders = LG.dayLeaders(S, day);
    let h = `<div class="card"><div class="card-h"><b>每日战报</b><span class="spacer"></span>
      <span class="step"><button data-daily="-1">‹</button><b style="width:auto;padding:0 6px">第 ${day} 日</b><button data-daily="1">›</button></span></div>`;
    if(!rows.length) h += '<div class="empty">这一天还没有已完成的比赛。</div>';
    else {
      rows.forEach(g=>{
        const q = (g.quarters||[]).filter(x=>x&&x.q!=='FG').map(x=>`${x.q} ${x.away}-${x.home}`).join(' · ');
        h += `<div class="card" style="margin:10px 14px;background:#0f1621"><div class="card-h" style="padding:8px 12px">
          <b>${g.a} @ ${g.h}</b><span class="spacer"></span><b style="color:var(--gold)">${g.as} - ${g.hs}</b></div>
          <div class="panel" style="font-size:11.5px;color:#8a96aa">${q||'暂无分节数据'}</div>
          <div class="panel" style="font-size:11.5px;color:#a9b6c9">${(g.top||[]).map(x=>`${x.n} ${x.pts}分 ${(x.orb||0)+(x.drb||0)}板 ${x.ast}助`).join(' · ')||'—'}</div></div>`;
      });
    }
    h += `</div><div class="card" style="margin-top:14px"><div class="card-h"><b>当日得分领先</b></div><table class="st2"><thead><tr><th>#</th><th class="nm">球员</th><th>分</th><th>板</th><th>助</th></tr></thead><tbody>`;
    leaders.forEach((r,i)=>{ h += `<tr><td>${i+1}</td><td class="nm">${r.n}</td><td>${r.pts}</td><td>${r.reb}</td><td>${r.ast}</td></tr>`; });
    h += `</tbody></table></div>`;
    P.innerHTML = h;
    P.querySelectorAll('[data-daily]').forEach(b=>{
      b.onclick = ()=>{ window._dailyDay = day + (+b.dataset.daily); statsDaily(P); };
    });
  }

  function statsAwards(P){
    const a = LG.awardsOf(S, S.season);
    const hist = S.awardsHistory || [];
    let h = `<div class="card"><div class="card-h"><b>本赛季奖项预测</b><span class="spacer"></span><span class="mini">进入季后赛前结算</span></div>
      <div class="two"><div class="panel"><b>MVP 前 5</b>${LG.mvpBoard(S,5).map((r,i)=>`<div class="rowline"><span class="nm">${i+1}. ${r.n} <span class="mini">${r.t}</span></span><span class="v">${r.val.toFixed(1)}</span></div>`).join('')}</div>
      <div class="panel"><b>DPOY 前 5</b>${LG.dpoyBoard(S,5).map((r,i)=>`<div class="rowline"><span class="nm">${i+1}. ${r.n} <span class="mini">${r.t}</span></span><span class="v">${r.val.toFixed(1)}</span></div>`).join('')}</div></div></div>`;
    if(a){
      const names = arr => (arr||[]).map(x=>x.n).join('、') || '—';
      const nba = (g, i) => g && g.length ? names(g) : names((a.allNba||[]).slice(i*5, i*5+5));
      const def = (g, i) => g && g.length ? names(g) : names((a.allDef||[]).slice(i*5, i*5+5));
      h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>${LG.seasonLabel(S)} 赛季官方奖项</b></div><div class="panel" style="font-size:12px;line-height:2;color:#a9b6c9">
        <div>MVP：<b style="color:var(--gold)">${a.mvp?a.mvp.n:'—'}</b> · DPOY：<b>${a.dpoy?a.dpoy.n:'—'}</b> · MIP：<b>${a.mip?a.mip.n:'—'}</b> · ROY：<b>${a.roy?a.roy.n:'—'}</b> · 最佳第六人：<b>${a.sixth?a.sixth.n:'—'}</b></div>
        <div><b style="color:#cfd9e8">最佳阵容</b>　一阵：${nba(a.allNba1,0)}<br>　二阵：${nba(a.allNba2,1)}<br>　三阵：${nba(a.allNba3,2)}</div>
        <div><b style="color:#cfd9e8">最佳防守阵容</b>　一阵：${def(a.allDef1,0)}<br>　二阵：${def(a.allDef2,1)}<br>　三阵：${def(a.allDef3,2)}</div>
        <div>最佳新秀阵容：${names(a.allRookie)}</div>
      </div></div>`;
    }
    h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>历史奖项</b><span class="spacer"></span><span class="mini">${hist.length} 个赛季</span></div>`;
    if(!hist.length) h += '<div class="empty">完成第一个赛季后，这里会记录 MVP、DPOY、最佳阵容与名人堂。</div>';
    else {
      h += '<table class="st2"><thead><tr><th>赛季</th><th class="nm">MVP</th><th class="nm">DPOY</th><th class="nm">MIP</th><th class="nm">ROY</th><th class="nm">第六人</th></tr></thead><tbody>';
      hist.forEach(x=>{ h += `<tr><td>${LG.yearLabelFor(S, x.season)}</td><td class="nm">${x.mvp?x.mvp.n:'—'}</td><td class="nm">${x.dpoy?x.dpoy.n:'—'}</td><td class="nm">${x.mip?x.mip.n:'—'}</td><td class="nm">${x.roy?x.roy.n:'—'}</td><td class="nm">${x.sixth?x.sixth.n:'—'}</td></tr>`; });
      h += '</tbody></table>';
    }
    h += `</div><div class="card" style="margin-top:14px"><div class="card-h"><b>名人堂</b></div>`;
    if(!(S.hallOfFame||[]).length) h += '<div class="empty">球员退役后，满足任一即入选：MVP/DPOY、两次以上最佳阵、生涯综合评分达标，或年满 36 岁且评分场次达标。</div>';
    else h += (S.hallOfFame||[]).map(x=>`<div class="rowline"><span class="nm">${x.n}</span><span class="mini">${LG.yearLabelFor(S, x.season)} 入选 · 评分 ${x.o}</span></div>`).join('');
    h += `</div>`;
    P.innerHTML = h;
  }

  function statsInjuries(P){
    const cur = LG.injuryList(S), all = LG.injuryList(S,'ALL'), hist = LG.injuryHistoryList(S);
    let h = `<div class="two"><div class="card"><div class="card-h"><b>我的伤停</b><span class="spacer"></span><span class="mini">${cur.length} 人 · 按真实天数恢复</span></div>`;
    if(!cur.length) h += '<div class="empty">全员健康。</div>';
    else h += cur.map(x=>`<div class="rowline"><span class="nm">${x.n} <span class="mini">${x.label}</span></span><span class="mini">${x.severity}${x.seasonEnding?' · 赛季报销':' · 剩余 '+x.daysLeft+' 天'}</span><span style="color:#ff8f6b">${x.games} 场</span></div>`).join('');
    h += `</div><div class="card"><div class="card-h"><b>联盟伤病名单</b><span class="spacer"></span><span class="mini">${all.length} 人 · 各队独立</span></div>`;
    if(!all.length) h += '<div class="empty">联盟没有伤停。</div>';
    else h += `<div style="max-height:300px;overflow:auto">` + all.slice(0,120).map(x=>`<div class="rowline"><span class="nm">${x.team} ${x.n} <span class="mini">${x.label}</span></span><span class="mini">${x.daysLeft} 天 · ${x.games} 场</span></div>`).join('') + `</div>`;
    h += `</div></div>`;
    h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>伤病历史</b><span class="spacer"></span><span class="mini">最近 60 条</span></div>`;
    if(!hist.length) h += '<div class="empty">还没有伤病记录。</div>';
    else h += hist.slice(0,40).map(x=>`<div class="rowline"><span class="nm">${x.team||''} ${x.n} <span class="mini">${x.label||x.type||''}</span></span><span class="mini">第 ${x.day} 日 · ${x.games} 场${x.severity?' · '+x.severity:''}</span></div>`).join('');
    h += `</div>`;
    P.innerHTML = h;
  }

  function statsCareer(P){
    const list = LG.careerList(S).filter(x=>x.seasons>0);
    const retired = list.filter(x=>x.retired), active = list.filter(x=>!x.retired);
    const aw = a => {
      const out=[];
      if(a.mvp)out.push('MVP×'+a.mvp); if(a.dpoy)out.push('DPOY×'+a.dpoy); if(a.champ)out.push('冠军×'+a.champ);
      if(a.allNba)out.push('最佳阵×'+a.allNba); if(a.allDef)out.push('防阵×'+a.allDef); if(a.roy)out.push('ROY');
      return out.join(' · ')||'—';
    };
    let h = `<div class="kpis">
      <div class="kpi"><span>已退役</span><b>${retired.length}</b><small>生涯轨迹保留</small></div>
      <div class="kpi"><span>现役有生涯记录</span><b>${active.length}</b><small>赛季结算累计</small></div>
      <div class="kpi"><span>名人堂</span><b>${(S.hallOfFame||[]).length}</b><small>评分/荣誉综合</small></div>
    </div>`;
    h += `<div class="card"><div class="card-h"><b>生涯轨迹</b><span class="spacer"></span><span class="mini">按生涯评分排序 · 最近 6 段球队经历</span></div>
      <div style="max-height:600px;overflow:auto"><table class="st2"><thead><tr><th>#</th><th class="nm">球员</th><th>年龄</th><th>赛季</th><th>球队轨迹</th><th>生涯场均</th><th>荣誉</th><th>状态</th></tr></thead><tbody>`;
    list.slice(0,80).forEach((x,i)=>{
      const gp = x.totals.gp||0;
      const ppg = gp ? (x.totals.pts/gp).toFixed(1) : '—';
      const rpg = gp ? (x.totals.reb/gp).toFixed(1) : '—';
      const apg = gp ? (x.totals.ast/gp).toFixed(1) : '—';
      const teams = (x.teamLog||[]).map(t=>LG.yearLabelFor(S, t.season)+' '+t.team).join(' → ') || '—';
      h += `<tr class="${x.retired?'':''}"><td>${i+1}</td><td class="nm">${x.n}</td><td>${x.age||'—'}</td><td>${x.seasons}</td>
        <td class="mini">${teams}</td><td>${gp?`${ppg} / ${rpg} / ${apg}`:'—'}<span class="mini"> (${gp} 场)</span></td>
        <td class="mini">${aw(x.awards)}</td><td>${x.retired?`<span class="tag def">${LG.yearLabelFor(S, x.retiredSeason)} 退役</span>`:'现役'}</td></tr>`;
    });
    h += `</tbody></table></div></div>`;
    if(retired.length){
      h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>退役名单</b><span class="spacer"></span><span class="mini">最近 ${Math.min(30,retired.length)} 人</span></div>`;
      h += retired.slice(0,30).map(x=>`<div class="rowline"><span class="nm">${x.n}</span><span class="mini">${LG.yearLabelFor(S, x.retiredSeason)} 赛季退役 · ${x.age} 岁 · ${x.seasons} 季 · 生涯 ${x.totals.gp} 场</span></div>`).join('');
      h += `</div>`;
    }
    P.innerHTML = h;
  }

  function statsRecap(P){
    const season = Math.max(1, S.season - 1);
    const r = LG.seasonRecap(S, season);
    const h0 = r.history;
    let h = `<div class="card"><div class="card-h"><b>${LG.yearLabelFor(S, season)} 赛季回顾</b><span class="spacer"></span><span class="mini">赛季结算后生成</span></div>`;
    if(!h0) h += '<div class="empty">还没有完成过赛季。</div>';
    else {
      h += `<div class="kpis"><div class="kpi"><span>总冠军</span><b>${h0.champion||'—'}</b><small>${r.finals?`总决赛 ${r.finals.wins[0]}-${r.finals.wins[1]}`:''}</small></div>
        <div class="kpi"><span>我的战绩</span><b>${h0.uw}-${h0.ul}</b><small>${h0.winsMet?'完成胜场目标':'未完成胜场目标'}</small></div>
        <div class="kpi"><span>MVP</span><b style="font-size:15px">${h0.mvp||'—'}</b><small>${h0.poMet?'季后赛达标':'季后赛未达标'}</small></div></div>`;
      if(r.awards) h += `<div class="panel" style="font-size:12px;line-height:2;color:#a9b6c9">
        <div>DPOY：${r.awards.dpoy?r.awards.dpoy.n:'—'} · ROY：${r.awards.roy?r.awards.roy.n:'—'} · 第六人：${r.awards.sixth?r.awards.sixth.n:'—'}</div>
        <div>最佳阵容：${(r.awards.allNba||[]).slice(0,5).map(x=>x.n).join('、')||'—'}</div></div>`;
    }
    h += `</div>`;
    P.innerHTML = h;
  }


  function renderNews(){
    $('newsBody').innerHTML = modHead('联盟新闻', '头条、交易、流言与奖项竞争') + subnav('news') + '<div id="newsPane"></div>';
    bindSub('news', renderNews);
    const P = $('newsPane');
    if(subSel.news === 'rumors') newsRumors(P);
    else if(subSel.news === 'awards') newsAwards(P);
    else if(subSel.news === 'trades') newsTrades(P);
    else newsAll(P);
  }
  function newsListHtml(list){
    if(!list.length) return '<div class="empty">还没有新闻。</div>';
    return list.map(n=>{
      const color = n.cat==='季后赛' ? '#ffcf5c' : n.cat==='球队' ? '#7ee2a8' : n.cat==='流言' ? '#ff8f6b' : n.cat==='交易' ? '#6fb8ff' : '#9fb0c7';
      return `<div class="nline"><span class="nd">${LG.yearLabelFor(S, n.s)} 第${n.d}日</span>
        <span class="nc"><span class="tag" style="color:${color}">${n.cat}</span></span>
        <span class="nt">${n.txt}</span></div>`;
    }).join('');
  }
  function newsAll(P){
    const cats = ['全部','战报','交易','联盟','球队','季后赛','流言'];
    const list = (S.news||[]).filter(n=>newsCat==='全部'||n.cat===newsCat).slice(0,150);
    let h = `<div class="card"><div class="card-h"><b>新闻流</b><span class="spacer"></span>
      <div class="chips" id="newsCats">${cats.map(c=>`<button class="chip ${newsCat===c?'sel':''}" data-nc="${c}">${c}</button>`).join('')}</div></div>
      <div class="newslist">${newsListHtml(list)}</div></div>`;
    P.innerHTML = h;
    P.querySelector('#newsCats').onclick = e => {
      const b = e.target.closest('[data-nc]'); if(!b) return;
      newsCat = b.dataset.nc; newsAll(P);
    };
  }
  function newsTrades(P){
    const list = (S.news||[]).filter(n=>n.cat==='交易').slice(0,120);
    P.innerHTML = `<div class="card"><div class="card-h"><b>交易新闻</b><span class="spacer"></span><span class="mini">所有已达成的交易记录</span></div>
      <div class="newslist">${newsListHtml(list)}</div></div>`;
  }
  function newsRumors(P){
    const list = (S.news||[]).filter(n=>n.cat==='流言').slice(0,60);
    P.innerHTML = `<div class="card"><div class="card-h"><b>交易与帅位流言</b><span class="spacer"></span><span class="mini">未经证实</span></div>
      <div class="newslist">${newsListHtml(list)}</div></div>`;
  }
  function newsAwards(P){
    const mv = LG.mvpBoard(S, 8), dp = LG.dpoyBoard(S, 8), co = LG.coachBoard(S, 5);
    let h = `<div class="two">
      <div class="card"><div class="card-h"><b>MVP 榜</b></div>
        <table class="st2"><thead><tr><th>#</th><th class="nm">球员</th><th>球队</th><th>分</th><th>板</th><th>助</th></tr></thead><tbody>`;
    mv.forEach((r,i)=>{ h += `<tr><td>${i+1}</td><td class="nm">${r.n}</td><td>${r.t}</td><td>${r.pts.toFixed(1)}</td><td>${r.reb.toFixed(1)}</td><td>${r.ast.toFixed(1)}</td></tr>`; });
    h += `</tbody></table></div>
      <div class="card"><div class="card-h"><b>最佳防守球员榜</b></div>
        <table class="st2"><thead><tr><th>#</th><th class="nm">球员</th><th>球队</th><th>断</th><th>帽</th><th>板</th></tr></thead><tbody>`;
    dp.forEach((r,i)=>{ h += `<tr><td>${i+1}</td><td class="nm">${r.n}</td><td>${r.t}</td><td>${r.stl.toFixed(1)}</td><td>${r.blk.toFixed(1)}</td><td>${r.reb.toFixed(1)}</td></tr>`; });
    h += `</tbody></table></div></div>
      <div class="card" style="margin-top:14px"><div class="card-h"><b>最佳教练榜</b><span class="spacer"></span><span class="mini">按实际胜场超出预期排序 · 前 10 场波动大</span></div>
        <table class="st2"><thead><tr><th>#</th><th class="nm">球队</th><th>战绩</th><th>阵容</th><th>超出预期</th></tr></thead><tbody>`;
    co.forEach((r,i)=>{ h += `<tr class="${r.abbr===S.user?'me':''}"><td>${i+1}</td><td class="nm">${r.abbr} ${r.cn}</td><td>${r.w}-${r.l}</td><td>${r.ovr}</td><td style="color:${r.over>=0?'#7ee2a8':'#ff8f6b'}">${r.over>0?'+':''}${r.over.toFixed(1)}</td></tr>`; });
    h += `</tbody></table></div>`;
    P.innerHTML = h;
  }

  /* ================= 日历 / 阵容 / 交易 / 历史 ================= */
  function renderCalendar(){
    $('calendarBody').innerHTML = modHead('日历', '全联盟赛程、赛果与我的下一场') + '<div id="calendarPane"></div>';
    statsSchedule($('calendarPane'));
  }

  function posOf(name){
    const p = D.players.find(x => x.n === name);
    return p ? String(p.p || '').replace(/(PG|SG|SF|PF|C)/g, '$1 ') : '—';
  }

  let tradeTeam = null, tradeGive = [], tradeGet = [], tradeGivePicks = [], tradeGetPicks = [], draftTab = 'board';
  let tfMode = 'acquire', tfTeam = 'ALL', tfPos = 'ALL', tfMin = 75, tfAge = 0, tfQuery = '', tfResults = null;
  let multiTeamB = null, multiTeamC = null, multiTeamD = null, multiOut = {};

  function tfAssetText(players, picks){
    const parts = (players||[]).map(p=>esc(p.n));
    (picks||[]).forEach(p=>{
      const prot = p.protection && p.protection !== 'none' ? ' · '+(LG.PICK_PROTECTION_CN[p.protection]||p.protection) : '';
      parts.push(esc(p.year+' '+(p.round===1?'首轮':p.round===2?'次轮':((p.round||'?')+'轮'))+'（'+p.orig+'）'+prot));
    });
    return parts.length ? parts.join('、') : '—';
  }

  function tfMatches(p){
    const pos = $('tfPos') ? $('tfPos').value : 'ALL';
    const min = $('tfMin') ? +$('tfMin').value : 0;
    const age = $('tfAge') ? +$('tfAge').value : 0;
    const pa = p.age == null ? 27 : +p.age;
    return (pos==='ALL' || String(p.p||'').indexOf(pos) >= 0) && (+p.o||0) >= min && (!age || pa <= age);
  }

  function fillTradeFinderTeams(){
    if(!S || !$('tfTeam')) return;
    const others = Object.keys(S.teams).filter(a=>a!==S.user);
    const prev = tfTeam || $('tfTeam').value;
    $('tfTeam').innerHTML = `<option value="ALL">全联盟（${others.length} 队）</option>` +
      others.map(a=>`<option value="${a}">${a} ${esc(S.teams[a].cn)}</option>`).join('');
    $('tfTeam').value = (prev==='ALL' || S.teams[prev]) ? prev : (tradeTeam && S.teams[tradeTeam] ? tradeTeam : 'ALL');
    tfTeam = $('tfTeam').value;
  }

  function fillTradeFinderTargets(){
    if(!S || !$('tfTarget')) return;
    const teamSel = $('tfTeam') ? $('tfTeam').value : 'ALL';
    const q = ($('tfQuery') ? $('tfQuery').value : '').trim().toLowerCase();
    let pool = [];
    if(tfMode === 'outgoing'){
      pool = LG.rosterOf(S.user).filter(tfMatches);
    } else {
      const teams = teamSel==='ALL' ? Object.keys(S.teams).filter(a=>a!==S.user) : [teamSel];
      teams.forEach(ab=>{
        if(!S.teams[ab] || ab===S.user) return;
        LG.rosterOf(ab).forEach(p=>{ if(tfMatches(p)) pool.push(p); });
      });
    }
    if(q) pool = pool.filter(p=>(p.n+' '+p.t+' '+(S.teams[p.t]?S.teams[p.t].cn:'')).toLowerCase().includes(q));
    pool.sort((a,b)=>(b.o-a.o) || ((a.age==null?27:a.age)-(b.age==null?27:b.age)));
    const prev = $('tfTarget').value;
    let opts = tfMode==='acquire' ? `<option value="__ALL__">${teamSel==='ALL'?'全联盟推荐目标':'该队推荐目标'}（自动选）</option>` : '';
    opts += pool.slice(0,400).map(p=>`<option value="${esc(p.n)}">${esc(p.n)} · ${esc(p.p)} · ${p.o}${p.age!=null?' · '+p.age+'岁':''}</option>`).join('');
    $('tfTarget').innerHTML = opts;
    if(prev && [...$('tfTarget').options].some(o=>o.value===prev)) $('tfTarget').value = prev;
    else $('tfTarget').value = tfMode==='acquire' ? '__ALL__' : (pool[0]?pool[0].n:'');
    tfTeam = teamSel;
    $('tfHint').textContent = `${tfMode==='acquire'?'目标球队':'接收球队'}：${teamSel==='ALL'?'全联盟':teamSel+' '+S.teams[teamSel].cn} · 可搜索 ${pool.length} 名球员${q?'（已按姓名筛选）':''}。`;
  }

  function renderTradeFinderResults(){
    const box = $('tfResults');
    if(!box) return;
    if(!tfResults){
      box.innerHTML = '<div class="save-empty"><b>选择目标后搜索</b>搜索器会从全联盟球队中寻找当前能接受、或最接近接受的报价；套用后可在行政办公室的交易页微调。</div>';
      return;
    }
    if(!tfResults.ok){
      box.innerHTML = `<div class="save-empty"><b>没有搜到报价</b>${esc(tfResults.msg||'请调整筛选条件')}</div>`;
      return;
    }
    const offers = tfResults.offers || [];
    if(!offers.length){
      box.innerHTML = '<div class="save-empty"><b>没有匹配的球队</b>放宽评分、年龄或球队范围后再试。</div>';
      return;
    }
    let h = `<div class="tf-summary"><b>${tfResults.total} 支球队</b><span class="tag ${tfResults.accepted?'':'def'}">${tfResults.accepted} 笔可谈</span><span class="mini">按你的价值收益排序；「可谈」= AI 当前会接受，套用后可在交易页微调。</span></div><div class="tf-results">`;
    offers.forEach((o,i)=>{
      const giveText = tfAssetText(o.givePlayers, o.givePicks);
      const getText = tfAssetText(o.getPlayers, o.getPicks);
      const mySize = LG.rosterOf(S.user).length - o.givePlayers.length + o.getPlayers.length;
      const userPct = (o.userRatio*100).toFixed(0);
      const aiPct = (o.ratio*100).toFixed(0);
      const linePct = (o.threshold*100).toFixed(0);
      h += `<article class="tf-offer ${o.accepted?'ok':''}">
        <div class="tf-offer-head"><b>${esc(o.other)} ${esc(o.otherCn)}</b><span class="tag ${o.accepted?'':'def'}">${o.accepted?'可谈':'需调整'}</span><span class="mini">${esc(o.profileTitle||'')}</span><span class="spacer"></span><span class="mini">你的价值比 <b style="color:${o.userRatio>=1?'#7ee2a8':'#ffb454'}">${userPct}%</b></span></div>
        <div class="mini" style="margin-top:5px">${tfMode==='acquire'?'目标':'送出'}：<b style="color:#e4f3ef">${esc(o.target)}</b> · ${esc(o.targetP)} · ${o.targetO}${tfMode==='acquire'?' · 目标队 '+esc(o.other):''}</div>
        <div class="tf-package"><div class="tf-side"><span>你送出</span><b>${giveText}</b></div><div class="tf-arrow">→</div><div class="tf-side"><span>你得到</span><b>${getText}</b></div></div>
        <div class="tf-offer-foot"><span>薪资 ${o.giveSalary.toFixed(1)}M → ${o.getSalary.toFixed(1)}M</span><span>阵容 ${mySize} 人</span><span>AI 得/送 ${aiPct}% · 接受线 ${linePct}%</span>${o.reason?`<span style="color:#ff8f6b">${esc(o.reason)}</span>`:''}<button class="btn ghost sm" data-tfapply="${i}" type="button">套用</button></div>
      </article>`;
    });
    h += `</div>`;
    box.innerHTML = h;
  }

  function renderTradeFinder(){
    if(!S) return;
    fillTradeFinderTeams();
    if($('tfPos')) $('tfPos').value = tfPos;
    if($('tfMin')) $('tfMin').value = String(tfMin);
    if($('tfAge')) $('tfAge').value = String(tfAge);
    if($('tfQuery')) $('tfQuery').value = tfQuery;
    document.querySelectorAll('[data-tfmode]').forEach(b=>b.classList.toggle('sel', b.dataset.tfmode===tfMode));
    if($('tfTeamLabel')) $('tfTeamLabel').textContent = tfMode==='acquire' ? '目标球队' : '接收球队';
    if($('tfTargetLabel')) $('tfTargetLabel').textContent = tfMode==='acquire' ? '搜索目标' : '送出球员';
    if($('tfModeHint')) $('tfModeHint').textContent = tfMode==='acquire'
      ? '选择你想从别人队里得到的球员，搜索器会计算你这边需要送出什么。'
      : '选择本队要送走的球员，全联盟球队会给出他们愿意回给你的包。';
    fillTradeFinderTargets();
    renderTradeFinderResults();
  }

  function openTradeFinder(){
    if(!S) return;
    closeTradeAi();
    if(!tradeTeam || !S.teams[tradeTeam] || tradeTeam===S.user){
      tradeTeam = Object.keys(S.teams).filter(a=>a!==S.user)[0];
    }
    tfMode = 'acquire'; tfTeam = tradeTeam || 'ALL'; tfPos = 'ALL'; tfMin = 75; tfAge = 0; tfQuery = ''; tfResults = null;
    if($('tfPos')) $('tfPos').value = 'ALL';
    if($('tfMin')) $('tfMin').value = '75';
    if($('tfAge')) $('tfAge').value = '0';
    if($('tfQuery')) $('tfQuery').value = '';
    renderTradeFinder();
    $('tradeFinderPanel').classList.remove('hidden');
  }

  function closeTradeFinder(){
    const p = $('tradeFinderPanel');
    if(p) p.classList.add('hidden');
  }
  // 行政办公室的交易页要能从 fo27 外壳里打开搜索器
  window.openTradeFinder = openTradeFinder;

  function runTradeFinder(){
    if(!S) return;
    const target = $('tfTarget') ? $('tfTarget').value : '';
    if(!target) return toast('请选择搜索目标');
    tfTeam = $('tfTeam') ? $('tfTeam').value : 'ALL';
    tfPos = $('tfPos') ? $('tfPos').value : 'ALL';
    tfMin = $('tfMin') ? +$('tfMin').value : 0;
    tfAge = $('tfAge') ? +$('tfAge').value : 0;
    tfQuery = $('tfQuery') ? $('tfQuery').value : '';
    const btn = $('tfSearchBtn');
    if(btn) btn.disabled = true;
    const r = LG.tradeFinderSearch(S, {
      mode: tfMode, team: tfTeam, target: target, position: tfPos,
      minOvr: tfMin, maxAge: tfAge, includePicks: true
    });
    tfResults = r;
    if(btn) btn.disabled = false;
    renderTradeFinderResults();
    if(!r.ok) toast(r.msg || '搜索失败');
  }

  function applyTradeFinderOffer(idx){
    if(!tfResults || !tfResults.offers || !tfResults.offers[idx]) return;
    const o = tfResults.offers[idx];
    tradeTeam = o.other;
    tradeGive = (o.givePlayers||[]).map(p=>p.n);
    tradeGet = (o.getPlayers||[]).map(p=>p.n);
    tradeGivePicks = (o.givePicks||[]).slice();
    tradeGetPicks = (o.getPicks||[]).slice();
    closeTradeFinder();
    // 套用后落到行政办公室 · 交易页：球员和选秀权都带过去，可继续增减
    if(window.OfficeLeagueUI && window.OfficeLeagueUI.applyTradeOffer){
      window.OfficeLeagueUI.applyTradeOffer({ team: o.other, give: tradeGive.slice(), get: tradeGet.slice(), givePicks: tradeGivePicks.slice(), getPicks: tradeGetPicks.slice() });
      officeStartPage = 'trade';
      view('vOffice');
      toast((o.accepted ? '已套用可谈报价，可在交易页微调' : '已套用接近报价，对方当前会拒绝，需调整') + (o.givePicks && o.givePicks.length || o.getPicks && o.getPicks.length ? '；选秀权已同步勾选' : ''));
    } else {
      toast('行政办公室未加载，报价已记录');
    }
  }

  /* ---------- 行政办公室 · 多队交易页（原一级「交易」页的工作台搬到这里） ---------- */
  function renderMultiTradeInto(host){
    if(!host) return;
    if(!S){ host.innerHTML = '<div class="empty">先开始一个联盟。</div>'; return; }
    const others = Object.keys(S.teams).filter(a => a !== S.user);
    if(!others.length){ host.innerHTML = '<div class="empty">当前时代没有其他球队。</div>'; return; }
    const mine = LG.rosterOf(S.user);
    const myPicks = (S.picks||[]).filter(p=>p.owner===S.user).slice(0,20);
    const log = LG.tradeLog(S);
    const redraw = () => renderMultiTradeInto(host);

    if(!multiTeamB || !S.teams[multiTeamB] || multiTeamB === S.user) multiTeamB = others[0];
    if(!multiTeamC || !S.teams[multiTeamC] || multiTeamC === S.user || multiTeamC === multiTeamB) multiTeamC = others.find(a=>a!==multiTeamB) || others[0];
    if(multiTeamD && (!S.teams[multiTeamD] || multiTeamD === S.user || multiTeamD === multiTeamB || multiTeamD === multiTeamC)) multiTeamD = null;

    const mTeams = [S.user, multiTeamB, multiTeamC].concat(multiTeamD ? [multiTeamD] : []);
    const mAssets = [];
    mTeams.forEach(ab=>{
      (multiOut[ab]||[]).forEach(x=>{
        if(x.kind==='player') mAssets.push({kind:'player', name:x.key, from:ab, to:x.to});
        else {
          const pk = (S.picks||[]).find(p=>LG.pickKey(p)===x.key);
          if(pk) mAssets.push({kind:'pick', year:pk.year, round:pk.round, orig:pk.orig, from:ab, to:x.to});
        }
      });
    });
    const mPrev = LG.multiTradePreview(S, mTeams, mAssets);
    const mCol = ab => {
      const mm = mPrev.teams.find(x=>x.ab===ab) || {outSalary:0,inSalary:0,outPlayers:[],inPlayers:[],outPicks:[],inPicks:[],rosterAfter:LG.rosterOf(ab).length};
      const dests = mTeams.filter(x=>x!==ab);
      const entryOf = (kind,key)=>(multiOut[ab]||[]).find(x=>x.kind===kind&&x.key===key);
      const destSel = (kind,key,e) => `<select class="sel" data-mto="1" data-mteam="${ab}" data-mkind="${kind}" data-mkey="${encodeURIComponent(key)}" style="max-width:105px">${dests.map(d=>`<option value="${d}" ${e&&e.to===d?'selected':''}>→ ${d}</option>`).join('')}</select>`;
      let c = `<div><div class="trade-h">${ab} ${S.teams[ab].cn}<span class="spacer"></span><span class="mini">出 ${mm.outSalary.toFixed(1)}M / 入 ${mm.inSalary.toFixed(1)}M</span></div>
        <div class="mini" style="margin:2px 0 6px">阵容 ${mm.rosterAfter} 人 · 送出 ${mm.outPlayers.length} 人 ${mm.outPicks.length} 签</div>
        <div style="max-height:360px;overflow:auto">`;
      LG.rosterOf(ab).forEach(p=>{
        const e = entryOf('player', p.n);
        c += `<div class="trow" style="display:flex;align-items:center;gap:5px">
          <input type="checkbox" data-mcheck="1" data-mteam="${ab}" data-mkind="player" data-mkey="${encodeURIComponent(p.n)}" ${e?'checked':''}>
          <span class="nm">${p.n}</span><span class="mini">${p.o} · ${LG.contractSalary(S,p).toFixed(1)}M</span>
          <span class="spacer"></span>${destSel('player',p.n,e)}</div>`;
      });
      (S.picks||[]).filter(p=>p.owner===ab).slice(0,6).forEach(p=>{
        const k = LG.pickKey(p), e = entryOf('pick', k);
        c += `<div class="trow" style="display:flex;align-items:center;gap:5px">
          <input type="checkbox" data-mcheck="1" data-mteam="${ab}" data-mkind="pick" data-mkey="${encodeURIComponent(k)}" ${e?'checked':''}>
          <span class="nm">${p.year} ${p.round===1?'首轮':'次轮'}</span><span class="mini">${p.orig}</span>
          <span class="spacer"></span>${destSel('pick',k,e)}</div>`;
      });
      c += `</div></div>`;
      return c;
    };
    let mSum = '';
    mPrev.teams.forEach(m=>{
      mSum += `<div class="rowline"><span class="nm">${m.ab}</span><span class="mini">出 ${m.outSalary.toFixed(1)}M / 入 ${m.inSalary.toFixed(1)}M · 价值 ${m.outValue.toFixed(1)} → ${m.inValue.toFixed(1)} · 阵容 ${m.rosterAfter}</span>
        <span class="tag ${m.errors.length?'def':''}">${m.errors.length?'需调整':'结构有效'}</span></div>`;
    });
    if(mPrev.errors.length) mSum += `<div class="mini" style="color:#ff8f6b;margin-top:4px">${mPrev.errors.slice(0,3).join('；')}</div>`;

    let h = `<div class="fo27-classic-head">${modHead('多队交易','你 + 2～3 支球队各自送出资产并指定接收方，逐队校验薪资与阵容')}</div>`;
    h += `<div id="multiPane"></div>`;
    host.innerHTML = h;
    const P = host.querySelector('#multiPane');

    let b = `<div class="card"><div class="card-h"><b>多队交易工作台</b><span class="spacer"></span>
      <span class="mini">球队 B：</span><select id="multiTeamB" class="sel">${others.map(a=>`<option value="${a}" ${a===multiTeamB?'selected':''}>${a} ${S.teams[a].cn}</option>`).join('')}</select>
      <span class="mini">球队 C：</span><select id="multiTeamC" class="sel">${others.filter(a=>a!==multiTeamB).map(a=>`<option value="${a}" ${a===multiTeamC?'selected':''}>${a} ${S.teams[a].cn}</option>`).join('')}</select>
      <span class="mini">球队 D：</span><select id="multiTeamD" class="sel"><option value="">不启用（三队）</option>${others.filter(a=>a!==multiTeamB&&a!==multiTeamC).map(a=>`<option value="${a}" ${a===multiTeamD?'selected':''}>${a} ${S.teams[a].cn}</option>`).join('')}</select></div>
      <div class="panel mini">3–4 队（你 + B + C，可选 D）各自送出资产并指定接收方；每队都要送出并得到至少一项，逐队校验薪资与阵容 12–18 人。</div>
      <div class="trade-grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">${mTeams.map(mCol).join('')}</div>
      <div class="panel">${mSum}</div>
      <div class="trade-foot"><details class="trade-tip"><summary>估值规则</summary><div class="trade-tip-body">每支 AI 球队独立评估得到/送出价值；你的球队不被 AI 拒绝。选秀权按年份/轮次/保护估值。</div></details><span class="spacer"></span>
        <button class="btn ghost" id="multiClear">清空</button><button class="btn" id="multiGo">提交多队交易</button></div></div>`;

    b += `<div class="two" style="margin-top:14px"><div class="card"><div class="card-h"><b>我的交易货架</b></div><div class="panel">`;
    mine.slice(0,12).forEach(p=>{
      const on = (S.tradeBlock.mine||[]).includes(p.n);
      b += `<div class="rowline"><span class="nm">${p.n}</span><span class="mini">${p.o}</span><button class="chip ${on?'sel':''}" data-block="${p.n}">${on?'撤下':'放上货架'}</button></div>`;
    });
    b += `</div></div><div class="card"><div class="card-h"><b>选秀权保护</b><span class="spacer"></span><span class="mini">保护签落在范围内归原队</span></div><div class="panel">`;
    myPicks.slice(0,8).forEach(p=>{
      b += `<div class="rowline"><span class="nm">${p.year} ${p.round===1?'首轮':'次轮'} <span class="mini">${p.orig}</span></span>
        <select class="sel" data-prot="${LG.pickKey(p)}">${Object.keys(LG.PICK_PROTECTIONS).map(k=>`<option value="${k}" ${ (p.protection||'none')===k?'selected':''}>${LG.PICK_PROTECTION_CN[k]}</option>`).join('')}</select></div>`;
    });
    b += `</div></div></div>`;
    if((S.tradeExceptions||[]).length){
      b += `<div class="card" style="margin-top:14px"><div class="card-h"><b>交易特例</b></div><div class="panel">${LG.expiringTradeExceptions(S).map(x=>`<div class="rowline"><span class="nm">${x.amount}M 交易特例</span><span class="mini">${LG.yearLabelFor(S, x.expires)} 前有效</span></div>`).join('')}</div></div>`;
    }
    const mlog = LG.multiTradeLog(S);
    if(mlog.length){
      b += `<div class="card" style="margin-top:14px"><div class="card-h"><b>多队交易记录</b><span class="spacer"></span><span class="mini">最近 ${mlog.length} 笔</span></div>
        <table class="st2"><thead><tr><th>赛季</th><th>日</th><th class="nm">球队</th><th class="nm">结果</th></tr></thead><tbody>`;
      mlog.forEach(x=>{ b += `<tr><td>${LG.yearLabelFor(S, x.season)}</td><td>${x.day}</td><td class="nm">${(x.teams||[]).join(' / ')}</td><td class="mini">${x.summary||''}<br>${(x.assets||[]).join('、')}</td></tr>`; });
      b += `</tbody></table></div>`;
    }
    b += `<div class="card" style="margin-top:14px"><div class="card-h"><b>交易记录</b><span class="spacer"></span><span class="mini">最近 40 条 · 含 AI 球队互相交易</span></div>`;
    if(!log.length) b += `<div class="empty">还没有交易。试试用替补换对方一个位置更合适的球员。</div>`;
    else {
      b += `<table class="st2"><thead><tr><th>赛季</th><th>日</th><th class="nm">球员</th><th>从</th><th>到</th></tr></thead><tbody>`;
      log.forEach(t=>{ b += `<tr><td>${LG.yearLabelFor(S, t.season)}</td><td>${t.day}</td><td class="nm">${t.pick||t.n}</td><td>${t.from}</td><td>${t.to}</td></tr>`; });
      b += `</tbody></table>`;
    }
    b += `</div>`;
    P.innerHTML = b;

    P.querySelector('#multiTeamB').onchange = e=>{
      multiTeamB = e.target.value;
      if(multiTeamC === multiTeamB) multiTeamC = others.find(a=>a!==multiTeamB) || others[0];
      if(multiTeamD === multiTeamB) multiTeamD = null;
      multiOut = {}; redraw();
    };
    P.querySelector('#multiTeamC').onchange = e=>{
      multiTeamC = e.target.value;
      if(multiTeamC === multiTeamB) multiTeamB = others.find(a=>a!==multiTeamC) || others[0];
      if(multiTeamD === multiTeamC) multiTeamD = null;
      multiOut = {}; redraw();
    };
    P.querySelector('#multiTeamD').onchange = e=>{
      multiTeamD = e.target.value || null;
      multiOut = {}; redraw();
    };
    P.querySelector('#multiClear').onclick = ()=>{ multiOut = {}; redraw(); };
    P.querySelector('#multiGo').onclick = ()=>{
      const teams = [S.user, multiTeamB, multiTeamC].concat(multiTeamD ? [multiTeamD] : []);
      const assets = [];
      teams.forEach(ab=>{
        (multiOut[ab]||[]).forEach(x=>{
          if(x.kind==='player') assets.push({kind:'player', name:x.key, from:ab, to:x.to});
          else {
            const pk = (S.picks||[]).find(p=>LG.pickKey(p)===x.key);
            if(pk) assets.push({kind:'pick', year:pk.year, round:pk.round, orig:pk.orig, from:ab, to:x.to});
          }
        });
      });
      const r = LG.multiTradeProposal(S, teams, assets);
      toast(r.msg);
      if(r.ok){ multiOut = {}; afterAction(r.msg); moneyTag(); }
    };
    P.querySelectorAll('[data-block]').forEach(b2=>{
      b2.onclick = ()=>{ const r = LG.toggleTradeBlock(S,b2.dataset.block); afterAction(r.msg); };
    });
    P.querySelectorAll('[data-prot]').forEach(sel=>{
      sel.onchange = ()=>{
        const pk = (S.picks||[]).find(p=>LG.pickKey(p)===sel.dataset.prot);
        if(!pk) return;
        const r = LG.setPickProtection(S, pk.year, pk.round, pk.orig, sel.value);
        afterAction(r.msg);
      };
    });
    P.querySelectorAll('[data-mcheck]').forEach(cb=>{
      cb.onchange = ()=>{
        const ab = cb.dataset.mteam, kind = cb.dataset.mkind, key = decodeURIComponent(cb.dataset.mkey);
        let arr = multiOut[ab] || [];
        const i = arr.findIndex(x=>x.kind===kind && x.key===key);
        if(cb.checked && i<0) arr.push({kind:kind, key:key, to:mTeams.find(x=>x!==ab)});
        if(!cb.checked && i>=0) arr.splice(i,1);
        multiOut[ab] = arr;
        redraw();
      };
    });
    P.querySelectorAll('[data-mto]').forEach(sel=>{
      sel.onchange = ()=>{
        const ab = sel.dataset.mteam, kind = sel.dataset.mkind, key = decodeURIComponent(sel.dataset.mkey);
        const arr = multiOut[ab] || [];
        const e = arr.find(x=>x.kind===kind && x.key===key);
        if(e) e.to = sel.value;
        redraw();
      };
    });
  }

  /* ================= 选秀 / 自由市场 ================= */
  function prospectRow(p, canPick){
    const sel = p.selectedBy ? `<span class="tag">${p.selectedBy}</span>` : '';
    const origin = p.real ? `现实 #${p.realPick == null ? p.rank : p.realPick}` : (p.dynamic ? '动态' : '');
    return `<div class="prospect-row">
      <span class="rk">${p.rank}</span>
      <span class="nm">${p.n}</span>
      <span class="pos">${p.p}</span>
      <span class="meta bio">${p.h} · ${p.age} 岁 · ${p.archLabel||''} · ${p.from||''}${origin ? ' · ' + origin : ''}</span>
      <span class="spacer"></span>
      <span class="meta stat">现在 ${p.o} / 潜力 ${potentialCell(p)}</span>
      <span class="grade">${p.grade||''}</span>
      ${canPick ? `<button class="btn" data-pick="${p.n}">选中</button>` : sel}
    </div>`;
  }

  function renderDraft(){
    if(!S.draft) LG.ensureDraftPreview(S);
    const sh = LG.capSheet(S), dp = S.draftPreview;
    let h = `<div class="mod-head"><h2>选秀</h2><p>${S.draft ? '第 ' + S.draft.year + ' 届 · ' + S.draft.prospects.length + ' 名新秀' + (S.draft.sourceLabel ? ' · ' + S.draft.sourceLabel : '') : '球探预览与选秀权'}</p></div>
      ${S.draft?'':`<div class="subnav">${[['board','选秀大榜'],['mock','模拟选秀'],['picks','选秀权'],['combine','联合试训']].map(x=>`<button data-dtab="${x[0]}" class="${draftTab===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>`}`;
    if(!S.draft && draftTab !== 'board'){
      if(draftTab === 'mock'){
        const rows = LG.standings(S).slice().sort((a,b)=>a.pct-b.pct).slice(0,30);
        const ps = (S.draftPreview&&S.draftPreview.prospects||[]).slice(0,30);
        h += `<div class="card"><div class="card-h"><b>模拟选秀</b><span class="spacer"></span><span class="mini">按当前战绩倒序，不含交易</span></div>
          <table class="st2"><thead><tr><th>签</th><th class="nm">球队</th><th class="nm">预测新秀</th><th>位置</th><th>学校</th></tr></thead><tbody>`;
        rows.forEach((r,i)=>{ const p=ps[i]; h += `<tr><td>${i+1}</td><td class="nm">${r.abbr}</td><td class="nm">${p?p.n:'—'}</td><td>${p?p.p:''}</td><td class="mini">${p?p.from:''}</td></tr>`; });
        h += `</tbody></table></div>`;
      } else if(draftTab === 'picks'){
        const picks = (S.picks||[]).filter(p=>p.year<=LG.eraOf(S).startYear+S.season+2).slice(0,90);
        const swaps = LG.pickSwapList(S).filter(s=>s.year>=LG.draftYearOf(S)).slice(0,30);
        h += `<div class="card"><div class="card-h"><b>选秀权资产</b><span class="spacer"></span><span class="mini">${picks.length} 个 · 保护链与互换权</span></div>
          <table class="st2"><thead><tr><th>年份</th><th>轮次</th><th>原队</th><th>现owner</th><th>保护 / 保护链</th><th></th></tr></thead><tbody>`;
        picks.forEach(p=>{ h += `<tr><td>${p.year}</td><td>${p.round===1?'首轮':'次轮'}</td><td>${p.orig}</td><td>${p.owner}</td><td class="mini">${LG.pickChainText(p)}</td>
          <td>${p.owner===S.user?`<button class="chip" data-chain="${p.year}|${p.round}|${p.orig}">设保护链</button>`:''}</td></tr>`; });
        h += `</tbody></table></div>`;
        h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>选秀权互换权</b><span class="spacer"></span><span class="mini">${swaps.length} 项 · 用户发起需 2M 现金补偿</span></div>
          <div class="panel" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <span class="mini">年份</span><select id="swapYear" class="sel">${[0,1,2].map(i=>{const y=LG.draftYearOf(S)+i;return `<option value="${y}">${y}</option>`;}).join('')}</select>
            <span class="mini">轮次</span><select id="swapRound" class="sel"><option value="1">首轮</option><option value="2">次轮</option></select>
            <span class="mini">对象</span><select id="swapTeam" class="sel">${Object.keys(S.teams).filter(a=>a!==S.user).map(a=>`<option value="${a}">${a} ${S.teams[a].cn}</option>`).join('')}</select>
            <button class="btn" id="swapGo">获得互换权</button>
          </div>`;
        if(swaps.length){
          h += `<table class="st2"><thead><tr><th>年份</th><th>轮次</th><th>持有者</th><th>双方原队</th><th>状态</th></tr></thead><tbody>`;
          swaps.forEach(s=>{ h += `<tr><td>${s.year}</td><td>${s.round===1?'首轮':'次轮'}</td><td>${s.holder}</td><td>${s.a} / ${s.b}</td><td class="mini">${s.used?'已结算'+(s.result?'：拿到 #'+s.result.got:''):'待执行'}</td></tr>`; });
          h += `</tbody></table>`;
        } else h += `<div class="empty">还没有选秀权互换权。互换权在选秀时自动比较两支原队签位，持有者拿较好的签。</div>`;
        h += `</div>`;
      } else if(draftTab === 'combine'){
        const list = LG.buildCombine(S).slice(0,30);
        h += `<div class="card"><div class="card-h"><b>联合试训名单</b></div><table class="st2"><thead><tr><th>#</th><th class="nm">新秀</th><th>位置</th><th>身高</th><th>体重</th><th>臂展</th></tr></thead><tbody>`;
        list.forEach(p=>{ h += `<tr><td>${p.rank}</td><td class="nm">${p.n}</td><td>${p.p}</td><td>${p.h}</td><td>${p.wt} kg</td><td>${Math.floor(p.ws/12)}'${p.ws%12}"</td></tr>`; });
        h += `</tbody></table></div>`;
      }
      $('draftBody').innerHTML = h;
      $('draftBody').querySelectorAll('[data-dtab]').forEach(b=>{ b.onclick=()=>{ draftTab=b.dataset.dtab; renderDraft(); }; });
      $('draftBody').querySelectorAll('[data-chain]').forEach(b=>{
        b.onclick = ()=>{
          const [y,r,orig] = b.dataset.chain.split('|');
          const yy = +y;
          const r2 = LG.setPickProtectionChain(S, yy, +r, orig, [
            { year: yy, round: +r, protection: 'top4' },
            { year: yy + 1, round: +r, protection: 'top10' },
            { year: yy + 2, round: 2, protection: 'none' }
          ]);
          toast(r2.msg);
          if(r2.ok){ saveGame(); renderDraft(); }
        };
      });
      if($('swapGo')) $('swapGo').onclick = ()=>{
        const y = +$('swapYear').value, r = +$('swapRound').value, other = $('swapTeam').value;
        const out = LG.createPickSwap(S, S.user, other, y, r);
        toast(out.msg);
        if(out.ok){ saveGame(); renderDraft(); moneyTag(); }
      };
      return;
    }
    if(S.draft){
      const cur = LG.currentDraftPick(S);
      const atUser = !!(cur && cur.team === S.user);
      const minePicks = S.draft.order.filter(p=>p.team===S.user);
      const logMap = {};
      (S.draft.log||[]).forEach(x=>{ logMap[x.pick] = x; });
      h += `<div class="card"><div class="card-h"><b>选秀进行中</b><span class="spacer"></span><span class="mini">第 ${Math.min(S.draft.idx+1,S.draft.order.length)} / ${S.draft.order.length} 签</span></div>
        <div class="draft-status">
          <span class="draft-label">当前签位</span><b>${cur ? '#' + cur.pick + ' ' + cur.team : '已结束'}</b>
          <span class="mini draft-turn">${!cur ? '选秀已结束' : atUser ? '轮到你了 · 请手动选择' : 'AI 正在挑选'}</span>
          <span class="spacer"></span>
          <span class="mini draft-mine">你的签：${minePicks.map(p=>'#'+p.pick).join('、')||'无'}</span>
        </div>
        ${atUser?`<div class="panel" style="padding:10px 14px;color:#ffcf5c;font-size:12px;line-height:1.65;background:rgba(255,207,92,.06);border-top:1px solid #3a3320;border-bottom:1px solid #3a3320">
          你的 <b>#${cur.pick}</b> 号签到了。想自己选，点下方候选的「选中」；想交给 AI，点「让 AI 选」。系统不会自动替你签，处理完才继续到下一次你的签。
        </div>`:''}
        <div class="btnrow" style="padding:10px 14px">
          ${S.draft.done
            ? `<button class="btn" id="draftToFA">去自由市场</button>`
            : atUser
              ? `<button class="btn" id="draftManualMode">手动选新秀</button>
                 <button class="btn ghost" id="draftAiPick">让 AI 选</button>
                 <button class="btn ghost" id="draftToFA" disabled>去自由市场</button>`
              : `<button class="btn ghost" id="draftStep">模拟到我的签</button>
                 <button class="btn ghost" id="draftAll">自动完成选秀</button>
                 <button class="btn ghost" id="draftToFA" disabled>去自由市场</button>`}
        </div></div>`;
      if(!S.draft.done){
        const avail = S.draft.prospects.filter(p=>!p.selectedBy);
        h += `<div class="card" id="draftProspectCard" style="margin-top:14px"><div class="card-h"><b>选秀名单</b><span class="spacer"></span><span class="mini">剩余 ${avail.length} 名 · 按综合排名</span></div><div style="max-height:420px;overflow:auto">`;
        avail.forEach(p=>{ h += prospectRow(p, cur && cur.team===S.user); });
        h += `</div></div>`;
      }
      h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>选秀结果</b><span class="spacer"></span><span class="mini">已选 ${S.draft.log.length} / ${S.draft.order.length}</span></div>
        <div style="max-height:360px;overflow:auto"><table class="st2"><thead><tr><th>签</th><th>轮</th><th>球队</th><th class="nm">新秀</th><th>位置</th><th>现在</th><th>潜力</th></tr></thead><tbody>`;
      S.draft.order.forEach(p=>{
        const x = logMap[p.pick];
        h += `<tr class="${p.team===S.user?'me':''}"><td>${p.pick}</td><td>${p.round}</td><td>${p.team}</td><td class="nm">${x?x.n:'—'}</td><td>${x?x.o:''}</td><td>${x?x.o:''}</td><td>${x?x.pot:''}</td></tr>`;
      });
      h += `</tbody></table></div></div>`;
      $('draftBody').innerHTML = h;
      if($('draftStep')) $('draftStep').onclick = ()=>{ LG.runDraft(S, true); saveGame(); renderDraft(); moneyTag(); };
      if($('draftAiPick')) $('draftAiPick').onclick = ()=>{
        const r = LG.draftAiUserPick(S); toast(r.msg); saveGame(); renderDraft(); moneyTag();
      };
      if($('draftManualMode')) $('draftManualMode').onclick = ()=>{
        const el = $('draftProspectCard');
        if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
      };
      if($('draftAll')) $('draftAll').onclick = ()=>{
        const old = S.auto.draft; S.auto.draft = true; LG.runDraft(S); S.auto.draft = old;
        saveGame(); renderDraft(); moneyTag(); toast('选秀完成');
      };
      if($('draftToFA')) $('draftToFA').onclick = ()=>view('vFA');
      $('draftBody').querySelectorAll('[data-pick]').forEach(b=>{
        b.onclick = ()=>{ const r = LG.draftUserPick(S, b.dataset.pick); toast(r.msg); saveGame(); renderDraft(); moneyTag(); };
      });
      return;
    }

    h += `<div class="card"><div class="card-h"><b>${S.phase==='offseason'?'选秀待开始':'下届选秀预览'}</b><span class="spacer"></span><span class="mini">${dp?dp.year+' 届 · '+dp.label+' · 现实 '+dp.realCount+' / 动态 '+dp.generatedCount:'—'}</span></div>
      <div class="panel" style="font-size:12px;color:#a9b6c9;line-height:1.8">
        你的选秀权：${sh.picks.map(p=>p.year+' '+p.round+'轮').join('、')||'—'}。${S.phase==='offseason'?'点击开始选秀，AI 会按战绩与乐透顺序选人。':'赛季结束后进入休赛期，才能正式开始选秀。'}
        ${dp ? `<br>名单来源：${dp.sourceLabel}${dp.source==='future' ? '；2027 年及以后按 1984–2026 真实选秀的逐顺位平均能力生成。' : '；现实球员优先使用现役名单评分，名单缺口按顺位动态补齐。'}` : ''}
      </div>
      <div class="btnrow" style="padding:0 14px 14px">
        <button class="btn" id="draftStart" ${S.phase==='offseason'?'':'disabled'}>手动选秀</button>
        <button class="btn ghost" id="draftAiFull" ${S.phase==='offseason'?'':'disabled'}>AI 全程选秀</button>
        <button class="btn ghost" id="draftGoFA" ${S.phase==='offseason'?'':'disabled'}>去自由市场</button>
      </div></div>`;
    if(S.draftPreview){
      h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>球探榜</b><span class="spacer"></span><span class="mini">前 30 · 预估潜力随考察进度收窄，3/3 才准确</span></div><div style="max-height:460px;overflow:auto">`;
      S.draftPreview.prospects.slice(0,30).forEach(p=>{ h += prospectRow(p,false); });
      h += `</div></div>`;
    }
    $('draftBody').innerHTML = h;
    $('draftBody').querySelectorAll('[data-dtab]').forEach(b=>{ b.onclick=()=>{ draftTab=b.dataset.dtab; renderDraft(); }; });
    if($('draftStart')) $('draftStart').onclick = ()=>{
      LG.startDraft(S);
      LG.runDraft(S, true);
      const atUser = !!(S.draft && !S.draft.done && LG.currentDraftPick(S) && LG.currentDraftPick(S).team === S.user);
      saveGame(); renderDraft(); moneyTag();
      toast(atUser ? '选秀大会开始 · 已到你的签位，请选择手动或 AI' : '选秀大会开始');
    };
    if($('draftAiFull')) $('draftAiFull').onclick = ()=>{
      LG.startDraft(S);
      const old = S.auto && S.auto.draft;
      if(S.auto) S.auto.draft = true;
      LG.runDraft(S);
      if(S.auto) S.auto.draft = old;
      saveGame(); renderDraft(); moneyTag();
      toast('AI 已完成选秀');
    };
    if($('draftGoFA')) $('draftGoFA').onclick = ()=>view('vFA');
  }

  function bindSalaryScrub(root) {
    if(!root) return;
    root.querySelectorAll('input[data-sal]').forEach(inp=>{
      const surface = inp.closest('.fa-sal-wrap') || inp;
      let active = false, moved = false, startX = 0, startVal = 0, pid = null;
      const end = ()=>{
        if(!active) return;
        active = false;
        inp.classList.remove('fa-scrubbing');
        if(pid != null){ try { surface.releasePointerCapture(pid); } catch(_) {} pid = null; }
        if(moved) inp.blur();
      };
      surface.addEventListener('pointerdown', e=>{
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        active = true; moved = false; startX = e.clientX; startVal = +inp.value || 0; pid = e.pointerId;
        try { surface.setPointerCapture(pid); } catch(_) {}
        inp.classList.add('fa-scrubbing');
      });
      surface.addEventListener('pointermove', e=>{
        if(!active) return;
        const dx = e.clientX - startX;
        if(Math.abs(dx) < 4 && !moved) return;
        moved = true;
        if(e.cancelable) e.preventDefault();
        const val = Math.max(0, Math.round((startVal + Math.round(dx / 8) * 0.1) * 10) / 10);
        inp.value = val.toFixed(1);
      });
      surface.addEventListener('pointerup', end);
      surface.addEventListener('pointercancel', end);
    });
  }

  let faUnsignedFilter = 'all', faUnsignedQuery = '', faUnsignedPos = 'ALL', faUnsignedSort = 'ovr';
  let faUnsignedData = [], faNegoName = null, faNegoP = null;

  function faInitials(name){
    const s = String(name || '').trim();
    if(/·/.test(s)) return s.split('·').map(x=>x[0] || '').join('').slice(0,2).toUpperCase();
    if(/[\u4e00-\u9fff]/.test(s)) return s.slice(0,2);
    const parts = s.split(/\s+/).filter(Boolean);
    if(parts.length === 1) return parts[0].slice(0,2).toUpperCase();
    return (parts[0][0] + parts[parts.length-1][0]).toUpperCase();
  }
  function faMoney(v){
    v = +v || 0;
    return (Math.abs(v*10 - Math.round(v*10)) < 1e-6 ? v.toFixed(1) : v.toFixed(2)) + 'M';
  }
  function faAvatarOf(p){
    if(p.avatar) return p.avatar;
    const key = (p && (p.en || p.n)) || '';
    if(window.PLAYER_PHOTOS && PLAYER_PHOTOS[key]) return PLAYER_PHOTOS[key];
    if(window.ERA_PLAYER_PHOTOS && ERA_PLAYER_PHOTOS[S.era] && ERA_PLAYER_PHOTOS[S.era][key]) return ERA_PLAYER_PHOTOS[S.era][key];
    return '';
  }
  function faAvatarHtml(p, cls='fa-ur-avatar'){
    const src = faAvatarOf(p);
    if(src && spriteForPhoto(src)) return spritePhotoHtml(src, cls, p.n, true);
    return src ? `<img class="${cls}" src="${esc(src)}" alt="${esc(p.n)}" loading="lazy" decoding="async">` : `<span class="${cls} fa-ur-fallback" aria-hidden="true">${esc(faInitials(p.n))}</span>`;
  }
  function faPosText(p){
    if(p.pz) return p.pz;
    if(p.p && p.p.length === 4) return p.p.slice(0,2) + '/' + p.p.slice(2);
    return p.p || '—';
  }
  function faHeightText(p){
    if(p.h == null || p.h === '') return p.cm ? Math.round(p.cm)+'cm' : '—';
    let inches = null;
    if(typeof p.h === 'number') inches = p.h;
    else {
      const s = String(p.h).trim();
      const m = s.match(/^(\d+)\s*[-'’]\s*(\d+)/);
      if(m) inches = (+m[1]) * 12 + (+m[2]);
      else if(/^\d+(\.\d+)?$/.test(s)) inches = +s;
      else return s;
    }
    if(!inches) return p.cm ? Math.round(p.cm)+'cm' : '—';
    const cm = p.cm ? Math.round(p.cm) : Math.round(inches * 2.54);
    return `${Math.floor(inches/12)}'${inches % 12}" · ${cm}cm`;
  }
  function faReasonText(p){
    const r = p.faReason || 'expired';
    return {intl:'国际球员', released:'被裁', expired:'到期未签', undrafted:'落选新秀'}[r] || '未签约';
  }
  function faReasonClass(p){
    const r = p.faReason || 'expired';
    return ['intl','released','expired','undrafted'].includes(r) ? r : 'expired';
  }
  function faFilteredUnsigned(){
    const q = faUnsignedQuery.trim().toLowerCase();
    let arr = faUnsignedData.filter(p=>{
      if(faUnsignedFilter !== 'all' && (p.faReason || 'expired') !== faUnsignedFilter) return false;
      if(faUnsignedPos !== 'ALL' && String(p.p || '').indexOf(faUnsignedPos) < 0) return false;
      if(q){
        const hay = [p.n,p.country,p.countryCn,p.formerTeam,p.pz,p.p].join(' ').toLowerCase();
        if(hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    const sorters = {
      ovr:(a,b)=>b.o-a.o || b.pot-a.pot,
      pot:(a,b)=>b.pot-a.pot || b.o-a.o,
      age:(a,b)=>a.age-b.age || b.o-a.o,
      ask:(a,b)=>b.ask-a.ask || b.o-a.o,
      name:(a,b)=>a.n.localeCompare(b.n)
    };
    return arr.sort(sorters[faUnsignedSort] || sorters.ovr);
  }
  function renderFaUnsignedList(){
    if(!$('faUnsignedTableBody')) return;
    const arr = faFilteredUnsigned();
    const all = faUnsignedData.length;
    if($('faUnsignedCount')) $('faUnsignedCount').textContent = `显示 ${arr.length} / ${all} 人`;
    const rows = arr.map(p=>`<tr data-fa-open="${esc(p.n)}" tabindex="0" aria-label="与 ${esc(p.n)} 谈判">
      <td><div class="fa-ur-person">${faAvatarHtml(p)}<div class="fa-ur-nm"><b>${esc(p.n)}</b><span>${esc(p.countryCn||p.country||'—')} · ${p.age||'—'} 岁${p.jersey?' · #'+esc(p.jersey):''}</span></div></div></td>
      <td><span class="fa-src ${faReasonClass(p)}">${esc(p.statusLabel||faReasonText(p))}</span></td>
      <td>${esc(faPosText(p))}</td>
      <td>${esc(faHeightText(p))}</td>
      <td>${p.age||'—'}</td>
      <td><span class="fa-ur-ovr">${p.o}</span></td>
      <td><span class="fa-ur-pot">${p.pot||p.o}</span></td>
      <td>${esc(p.countryCn||p.country||'—')}</td>
      <td>${esc(p.formerTeam||'—')}</td>
      <td><span class="fa-ur-ask">${faMoney(p.ask)}</span></td>
      <td class="fa-ur-act"><button class="btn ghost" type="button" data-fa-open="${esc(p.n)}">谈判</button></td>
    </tr>`).join('');
    $('faUnsignedTableBody').innerHTML = rows || `<tr><td colspan="11"><div class="empty" style="border:none;background:transparent">没有符合筛选条件的未签约球员。</div></td></tr>`;
    $('faUnsignedCards').innerHTML = arr.map(p=>`<article class="fa-ur-mcard" data-fa-open="${esc(p.n)}" tabindex="0" role="button" aria-label="与 ${esc(p.n)} 谈判">
      ${faAvatarHtml(p)}
      <div class="fa-ur-mmain">
        <div class="fa-ur-mtop">
          <div class="fa-ur-nm"><b>${esc(p.n)}</b><span>${esc(p.countryCn||p.country||'—')} · ${esc(faPosText(p))} · ${p.age||'—'} 岁</span></div>
          <div class="fa-ur-mrating"><b>${p.o}</b><span>OVR</span><b style="font-size:12px;color:#8fd8ff">${p.pot||p.o}</b><span>POT</span></div>
        </div>
        <div class="fa-ur-mmeta">
          <span><em>身份</em><b>${esc(p.statusLabel||faReasonText(p))}</b></span>
          <span><em>身高</em><b>${esc(faHeightText(p))}</b></span>
          <span><em>原队</em><b>${esc(p.formerTeam||'—')}</b></span>
          <span><em>要价</em><b style="color:#ffcf5c">${faMoney(p.ask)}</b></span>
        </div>
        <div class="fa-ur-mfoot"><span class="fa-src ${faReasonClass(p)}">${esc(p.statusLabel||faReasonText(p))}</span><span class="fa-ur-ask">${p.age||'—'} 岁 · ${esc(faPosText(p))}</span><button class="btn ghost" type="button" data-fa-open="${esc(p.n)}">谈判</button></div>
      </div>
    </article>`).join('') || `<div class="empty">没有符合筛选条件的未签约球员。</div>`;
  }
  function faUnsignedSectionHtml(){
    const all = faUnsignedData.length;
    const chips = [
      ['all','全部'],['intl','国际球员'],['released','被裁'],['expired','到期未签'],['undrafted','落选新秀']
    ].map(([k,v])=>`<button class="chip ${faUnsignedFilter===k?'sel':''}" type="button" data-fa-filter="${k}">${v}</button>`).join('');
    return `<div class="card fa-ur-card" id="faUnsignedCard">
      <div class="card-h"><b>自由球员（未签约球员）</b><span class="spacer"></span><span class="mini">国际队初始名单 + 被裁 + 到期未签 · 共 ${all} 人 · 点击任意球员进入谈判</span></div>
      <div class="fa-ur-tools">
        <div class="chips">${chips}</div>
        <input id="faUnsignedSearch" type="search" placeholder="搜索姓名 / 国籍 / 原队" value="${esc(faUnsignedQuery)}" aria-label="搜索未签约球员">
        <select class="sel" id="faUnsignedPos" aria-label="位置筛选">
          <option value="ALL"${faUnsignedPos==='ALL'?' selected':''}>全部位置</option>
          <option value="PG"${faUnsignedPos==='PG'?' selected':''}>PG 控卫</option>
          <option value="SG"${faUnsignedPos==='SG'?' selected':''}>SG 分卫</option>
          <option value="SF"${faUnsignedPos==='SF'?' selected':''}>SF 小前</option>
          <option value="PF"${faUnsignedPos==='PF'?' selected':''}>PF 大前</option>
          <option value="C"${faUnsignedPos==='C'?' selected':''}>C 中锋</option>
        </select>
        <select class="sel" id="faUnsignedSort" aria-label="排序">
          <option value="ovr"${faUnsignedSort==='ovr'?' selected':''}>综合评分</option>
          <option value="pot"${faUnsignedSort==='pot'?' selected':''}>潜力</option>
          <option value="age"${faUnsignedSort==='age'?' selected':''}>年龄从低到高</option>
          <option value="ask"${faUnsignedSort==='ask'?' selected':''}>要价从高到低</option>
          <option value="name"${faUnsignedSort==='name'?' selected':''}>姓名 A-Z</option>
        </select>
        <span class="fa-ur-count" id="faUnsignedCount"></span>
      </div>
      <div class="fa-ur-table-wrap"><table class="st2 fa-ur-table"><thead><tr>
        <th class="nm">球员</th><th>身份</th><th>位置</th><th>身高</th><th>年龄</th><th>评分</th><th>潜力</th><th>国籍</th><th>原队</th><th>要价</th><th></th>
      </tr></thead><tbody id="faUnsignedTableBody"></tbody></table></div>
      <div class="fa-ur-cards" id="faUnsignedCards"></div>
    </div>`;
  }
  function bindFaUnsigned(){
    faUnsignedData = LG.unsignedPlayers(S);
    const card = $('faUnsignedCard');
    if(!card) return;
    renderFaUnsignedList();
    card.addEventListener('click', e=>{
      const t = e.target.closest('[data-fa-open]');
      if(t) openFaNego(t.dataset.faOpen);
      const f = e.target.closest('[data-fa-filter]');
      if(f){ faUnsignedFilter = f.dataset.faFilter; card.querySelectorAll('[data-fa-filter]').forEach(b=>b.classList.toggle('sel', b.dataset.faFilter===faUnsignedFilter)); renderFaUnsignedList(); }
    });
    card.addEventListener('keydown', e=>{
      const t = e.target.closest('[data-fa-open]');
      if(t && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); openFaNego(t.dataset.faOpen); }
    });
    if($('faUnsignedSearch')) $('faUnsignedSearch').oninput = e=>{ faUnsignedQuery = e.target.value; renderFaUnsignedList(); };
    if($('faUnsignedPos')) $('faUnsignedPos').onchange = e=>{ faUnsignedPos = e.target.value; renderFaUnsignedList(); };
    if($('faUnsignedSort')) $('faUnsignedSort').onchange = e=>{ faUnsignedSort = e.target.value; renderFaUnsignedList(); };
  }

  function openFaNego(name){
    const p = LG.unsignedPlayers(S).find(x=>x.n===name);
    if(!p){ toast('该球员已经签约或离开市场'); return; }
    faNegoName = name; faNegoP = p;
    renderFaNego();
    $('faNegotiatePanel').classList.remove('hidden');
    setTimeout(()=>{ const el=$('faNegoSalary'); if(el){ el.focus({preventScroll:true}); el.select(); } }, 40);
  }
  function closeFaNego(){
    $('faNegotiatePanel').classList.add('hidden');
    faNegoName = null; faNegoP = null;
  }
  function renderFaNego(){
    const S0 = S, p = faNegoP;
    if(!p) return;
    const sh = LG.capSheet(S0);
    const ask = p.ask || LG.freeAgentAsk(S0,p);
    const fa = S0.freeAgency && !S0.freeAgency.done ? S0.freeAgency : null;
    const maxYears = LG.faMaxContractLength(S0,p,S0.user);
    const defaultYears = Math.min(2,maxYears);
    const rights = LG.faBirdRights(S0,p,S0.user);
    const room = LG.capRoomFor(S0,p,ask,S0.user);
    const maxSal = sh.era.maxSalary || 60;
    const minSal = sh.era.minSalary || 1;
    const attrs = [
      ['近距离',p.a.csh],['中距离',p.a.mid],['三分',p.a.tp],['罚球',p.a.ft],
      ['控球',p.a.bhd],['传球',p.a.pas],['速度',p.a.spd],['力量',p.a.str],
      ['内防',p.a.idf],['外防',p.a.pdf],['篮板',Math.max(p.a.drb||0,p.a.orb||0)],['盖帽',p.a.blk],
      ['抢断',p.a.stl],['弹跳',p.a.vrt],['体力',p.a.sta],['扣篮',p.a.dnk]
    ];
    const attrHtml = attrs.map(([k,v])=>`<div class="fa-nego-attr"><span><em>${k}</em><b>${v==null?'—':v}</b></span><div class="fa-nego-meter"><i style="width:${Math.max(0,Math.min(100,v||0))}%"></i></div></div>`).join('');
    const badge = p.statusLabel || faReasonText(p);
    const capLine = room.ok ? `可用 ${room.how}${room.maxSalary?`（上限 ${room.maxSalary.toFixed(1)}M）`:''}` : room.msg;
    const sourceNote = p.faReason==='intl' ? '国际队初始名单' : p.faReason==='released' ? `被 ${p.formerTeam||'原队'} 裁掉` : p.faReason==='undrafted' ? '选秀落选' : `上一份合同到期，母队 ${p.formerTeam||'—'}`;
    $('faNegoBody').innerHTML = `
      <div class="fa-nego-hero">
        ${faAvatarHtml(p,'fa-nego-portrait')}
        <div class="fa-nego-id">
          <h3>${esc(p.n)}</h3>
          <div class="fa-nego-sub">${esc(p.countryCn||p.country||'—')} · ${esc(faPosText(p))} · ${p.age||'—'} 岁 · ${esc(faHeightText(p))}${p.jersey?' · #'+esc(p.jersey):''}</div>
          <div class="fa-nego-tags"><span class="fa-src ${faReasonClass(p)}">${esc(badge)}</span><span class="tag">${esc(sourceNote)}</span><span class="tag">${rights?LG.faBirdLabel(rights.years):'无伯德权'}</span></div>
        </div>
        <div class="fa-nego-rating"><div><b>${p.o}</b><span>综合</span></div><div><b>${p.pot||p.o}</b><span>潜力</span></div></div>
      </div>
      <div class="fa-nego-grid">
        <div>
          <div class="fa-nego-sec">
            <h4>球员资料</h4>
            <div class="fa-nego-facts">
              <div><span>位置</span><b>${esc(faPosText(p))}</b></div>
              <div><span>身高</span><b>${esc(faHeightText(p))}</b></div>
              <div><span>体重</span><b>${p.lb?p.lb+' 磅':'—'}</b></div>
              <div><span>年龄</span><b>${p.age||'—'}</b></div>
              <div><span>国籍</span><b>${esc(p.countryCn||p.country||'—')}</b></div>
              <div><span>原队</span><b>${esc(p.formerTeam||'—')}</b></div>
              <div><span>身份</span><b>${esc(badge)}</b></div>
              <div><span>市场要价</span><b style="color:#ffcf5c">${faMoney(ask)}</b></div>
            </div>
          </div>
          <div class="fa-nego-sec" style="margin-top:10px">
            <h4>关键能力</h4>
            <div class="fa-nego-attrs">${attrHtml}</div>
          </div>
        </div>
        <div class="fa-nego-sec fa-nego-offer">
          <h4>合同报价</h4>
          <div class="field">
            <label><span>年薪（M）</span><b id="faNegoSalaryShow">${faMoney(ask)}</b></label>
            <input id="faNegoSalary" type="number" min="${minSal.toFixed(2)}" max="${maxSal.toFixed(2)}" step="0.01" value="${ask.toFixed(2)}" inputmode="decimal">
            <input id="faNegoRange" type="range" min="${minSal.toFixed(2)}" max="${maxSal.toFixed(2)}" step="0.01" value="${Math.min(maxSal,Math.max(minSal,ask)).toFixed(2)}">
          </div>
          <div class="two">
            <div><label><span>年限</span><b id="faNegoYearShow">${defaultYears} 年</b></label>
              <select class="sel" id="faNegoYears">${Array.from({length:maxYears},(_,i)=>i+1).map(y=>`<option value="${y}"${y===defaultYears?' selected':''}>${y} 年</option>`).join('')}</select></div>
            <div><label><span>球队角色</span></label>
              <select class="sel" id="faNegoRole"><option value="core">核心</option><option value="starter">首发</option><option value="rotation" selected>轮换</option><option value="bench">替补</option></select></div>
          </div>
          <div class="two" style="margin-top:8px">
            <div><label><span>签约选项</span></label>
              <select class="sel" id="faNegoOption"><option value="NO_OPTION">无选项</option><option value="TEAM_OPTION">球队选项</option><option value="PLAYER_OPTION">球员选项</option></select></div>
            <div><label class="fa-nego-ntc"><input id="faNegoNtc" type="checkbox"> 无交易条款</label></div>
          </div>
          <div class="fa-nego-status" id="faNegoStatus"></div>
          <div class="fa-nego-note">${fa?'报价即时生效；莫拉托里姆阶段会先进入口头协议。':'常规赛期间可签 1–'+maxYears+' 年合同；季后赛与休赛期关闭。'}<br>${esc(capLine)}<br>签约选项作用于合同最后一年；1 年合同不可选。</div>
        </div>
      </div>`;
    $('faNegoFoot').innerHTML = `<div class="fa-nego-actions">
      <button class="btn" id="faNegoSubmit" type="button">${fa?'提交报价':'赛季中签约'}</button>
      <button class="btn ghost" id="faNegoCancel" type="button">关闭</button>
    </div>`;
    const sync = ()=>{
      const sal = Math.max(minSal, Math.min(maxSal, +$('faNegoSalary').value || minSal));
      const yrs = Math.max(1, Math.min(maxYears, +$('faNegoYears').value || 1));
      const role = $('faNegoRole').value;
      const optEl = $('faNegoOption');
      if(yrs < 2){ optEl.value = 'NO_OPTION'; optEl.disabled = true; }
      else optEl.disabled = false;
      const optionType = optEl.value || 'NO_OPTION';
      const ntc = !!$('faNegoNtc')?.checked;
      $('faNegoSalaryShow').textContent = faMoney(sal);
      $('faNegoRange').value = String(sal);
      $('faNegoYearShow').textContent = yrs+' 年';
      const it = LG.freeAgentInterest(S0,p,sal,yrs,role,S0.user,rights);
      const rm = LG.capRoomFor(S0,p,sal,S0.user);
      const el = $('faNegoStatus');
      const ok = it.accepted && rm.ok;
      el.className = 'fa-nego-status '+(ok?'ok':(it.counter?'':'bad'));
      el.innerHTML = `态度：<b style="color:${ok?'#7ee2a8':it.counter?'#ffcf5c':'#ff9b82'}">${it.label}</b> · 要价 ${faMoney(it.ask)} · 报价/要价 ${(it.ratio*100).toFixed(0)}%<br>` +
        (rm.ok ? `薪资规则：<b>${rm.how}</b>${rm.maxSalary?`（上限 ${faMoney(rm.maxSalary)}）`:''}` : `<span style="color:#ff9b82">${rm.msg}</span>`) +
        (it.counter?`<br><button class="btn ghost" id="faNegoCounter" type="button" style="margin-top:6px;padding:5px 9px;font-size:10.5px">接受还价 ${faMoney(it.counterSalary)}</button>`:'');
      if($('faNegoCounter')) $('faNegoCounter').onclick = ()=>{ $('faNegoSalary').value = it.counterSalary.toFixed(2); sync(); };
      return {sal,yrs,role,optionType,ntc,it,rm};
    };
    $('faNegoSalary').oninput = sync;
    $('faNegoRange').oninput = e=>{ $('faNegoSalary').value = e.target.value; sync(); };
    $('faNegoYears').onchange = sync;
    $('faNegoRole').onchange = sync;
    $('faNegoOption').onchange = sync;
    $('faNegoNtc').onchange = sync;
    $('faNegoSubmit').onclick = ()=>{
      const cur = sync();
      const r = fa ? LG.offerFreeAgent(S0,faNegoName,cur.sal,cur.yrs,cur.role,cur.optionType,cur.ntc) : LG.signUnsigned(S0,faNegoName,cur.sal,cur.yrs,cur.role,cur.optionType,cur.ntc);
      if(r.ok){ toast(r.msg); closeFaNego(); saveGame(); renderFA(); moneyTag(); }
      else { toast(r.msg); if(r.interest && r.interest.counter){ $('faNegoSalary').value = r.interest.counterSalary.toFixed(2); sync(); } }
    };
    $('faNegoCancel').onclick = closeFaNego;
    sync();
  }

  function renderFA(){
    const sh = LG.capSheet(S);
    const roleCn = {starter:'首发', rotation:'轮换', bench:'替补'};
    const optionCn = {NO_OPTION:'无选项', TEAM_OPTION:'球队选项', PLAYER_OPTION:'球员选项'};
    let h = `<div class="mod-head"><h2>自由市场</h2><p>莫拉托里姆 → 口头协议 → 报价；伯德/早伯德/非伯德、中产、空间特例与硬帽</p></div>`;
    if(S.freeAgency && !S.freeAgency.done){
      const fa = S.freeAgency;
      const stage = fa.stage || 'offers';
      const pending = fa.pending || [];
      const counters = fa.counterOffers || {};
      const pool = fa.pool.map(n=>D.players.find(p=>p.n===n)).filter(Boolean)
        .sort((a,b)=>(b.o+b.pot*0.3)-(a.o+a.pot*0.3));
      const unsignedCount = LG.unsignedPlayers(S).length;
      const roomMle = sh.era.roomMle || Math.min((sh.era.mle||0)*0.65, sh.cap*0.06);
      const taxpayerMle = sh.era.taxpayerMle || Math.min(sh.era.mle||0, sh.cap*0.04);
      h += `<div class="kpis">
        <div class="kpi"><span>可用空间</span><b style="color:${sh.space>=0?'#7ee2a8':'#ff8b7b'}">${sh.space>=0?'+':''}${sh.space.toFixed(1)}M</b><small>薪资 ${sh.payroll.toFixed(1)}M / 帽 ${sh.cap.toFixed(1)}M</small></div>
        <div class="kpi"><span>阵容</span><b>${sh.roster} 人</b><small>上限 18 人</small></div>
        <div class="kpi"><span>特例</span><b>${(sh.era.mle||0).toFixed(1)}M</b><small>迷你 ${taxpayerMle.toFixed(1)}M · 空间 ${roomMle.toFixed(1)}M</small></div>
        <div class="kpi"><span>未签约</span><b>${unsignedCount}</b><small>${stage==='moratorium'?'口头协议阶段':'报价阶段'} · 国际队 + 被裁 + 到期</small></div>
      </div>`;

      h += `<div class="card"><div class="card-h"><b>${stage==='moratorium'?'莫拉托里姆':'自由市场报价'}</b><span class="spacer"></span>
        <span class="mini">${stage==='moratorium'?'口头协议先确认，再正式签约':'报价即时生效'}</span></div>
        <div class="panel" style="font-size:12px;color:#a9b6c9;line-height:1.8">
          ${stage==='moratorium'
            ? `当前是莫拉托里姆阶段。你已达成 <b style="color:var(--gold)">${pending.length}</b> 份口头协议；确认后统一转为正式合同，再进入公开报价。`
            : `莫拉托里姆已结束。现在可以继续报价，其他球队也会在“模拟其他球队签约”时行动。`}
          <br>伯德：<b>${sh.payroll>sh.cap?'可超帽续约':'空间签约优先'}</b> · 第一土豪线：${sh.first?sh.first.toFixed(1)+'M':'无'} · 第二土豪线：${sh.second?sh.second.toFixed(1)+'M':'无'}
        </div>
        <div class="btnrow" style="padding:0 14px 14px">
          ${stage==='moratorium'?`<button class="btn" id="faConfirm">${pending.length?'确认口头协议并进入自由市场':'直接进入自由市场'}</button>`:''}
          <button class="btn ghost" id="faAi" ${stage==='moratorium'?'disabled':''}>模拟其他球队签约</button>
          <button class="btn ghost" id="faDone">完成自由市场</button>
          <button class="btn ghost" id="faRulesBtn" type="button" aria-expanded="false">报价规则</button>
          <button class="btn ghost" id="faJump">查看 ${unsignedCount} 名未签约球员</button>
        </div>
        <div class="panel fa-rules-pop" id="faRulesPop" hidden>
          <div>· 阶段：莫拉托里姆报价 → 口头协议确认 → 自由市场报价 → 自由市场确认。</div>
          <div>· 续约：伯德（2 年以上）可超帽；早伯德（1 年）上限约前薪 175%；非伯德（0 年）上限约前薪 120%。</div>
          <div>· 特例：全额中产触发第一土豪线硬帽；超第一土豪线用迷你中产；超第二土豪线只能底薪。</div>
          <div>· 年龄/潜力/角色/球队吸引力/伯德权共同决定兴趣；接近要价但不够时会进入还价，最多两轮。</div>
        </div></div>`;

      if(pending.length){
        h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>口头协议 / 待确认</b><span class="spacer"></span><span class="mini">确认前不占正式合同，但已从市场移除</span></div>
          <table class="st2 fa-actions"><thead><tr><th class="nm">球员</th><th>年薪</th><th>年限</th><th>方式</th><th>角色</th><th></th></tr></thead><tbody>`;
        pending.forEach(x=>{
          h += `<tr><td class="nm">${x.n}</td><td>${x.salary.toFixed(1)}M</td><td>${x.years}</td><td>${x.how}${x.optionType && x.optionType!=='NO_OPTION'?' · '+optionCn[x.optionType]:''}</td><td>${roleCn[x.role]||x.role||'轮换'}</td>
            <td><button class="btn ghost" data-cancel="${x.n}">撤回</button></td></tr>`;
        });
        h += `</tbody></table></div>`;
      }

      if((fa.options||[]).length){
        h += `<div class="card"><div class="card-h"><b>球队选项</b><span class="spacer"></span><span class="mini">执行或放弃下赛季合同</span></div><table class="st2 fa-actions"><thead><tr><th class="nm">球员</th><th>年龄</th><th>评分</th><th>选项年薪</th><th></th></tr></thead><tbody>`;
        fa.options.forEach(o=>{
          h += `<tr><td class="nm">${o.n}</td><td>${o.age}</td><td>${o.o}</td><td>${o.salary.toFixed(1)}M</td>
            <td>${o.decision!=null?'<span class="mini">已决定</span>':`<button class="btn ghost" data-opt="${o.n}" data-acc="1">执行</button> <button class="btn ghost" data-opt="${o.n}" data-acc="0">放弃</button>`}</td></tr>`;
        });
        h += `</tbody></table></div>`;
      } else {
        h += `<div class="card"><div class="card-h"><b>球队选项</b><span class="spacer"></span><span class="mini">Team Options</span></div><div class="empty">本赛季没有到期且带球队选项的合同；新秀合同和部分老将合同会在到期年出现在这里。</div></div>`;
      }

      if((fa.qo||[]).length){
        h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>资质报价 / RFA</b><span class="spacer"></span><span class="mini">125% 前薪，年轻到期球员</span></div><table class="st2 fa-actions"><thead><tr><th class="nm">球员</th><th>报价</th><th>市场要价</th><th>状态</th><th></th></tr></thead><tbody>`;
        fa.qo.forEach(q=>{
          h += `<tr><td class="nm">${q.n}</td><td>${q.salary.toFixed(1)}M</td><td>${q.ask.toFixed(1)}M</td><td>${q.status}</td>
            <td>${q.status==='未报价'?`<button class="btn ghost" data-qo="${q.n}">开出资质报价</button>`:'<span class="mini">RFA</span>'}</td></tr>`;
        });
        h += `</tbody></table></div>`;
      } else {
        h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>资质报价 / RFA</b></div><div class="empty">没有 25 岁以下的到期球员；年轻球员到期时会进入 RFA 名单。</div></div>`;
      }

      if((sh.capHolds||0)>0) h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>薪资占位</b></div><div class="panel mini">自由球员薪资占位合计 <b style="color:var(--gold)">${sh.capHolds.toFixed(1)}M</b>，已从可用空间中扣除；签约或放弃后释放。</div></div>`;

      faUnsignedData = LG.unsignedPlayers(S);
      h += faUnsignedSectionHtml();
      $('faBody').innerHTML = h;
      bindFaUnsigned();
      if($('faConfirm')) $('faConfirm').onclick = ()=>{ const r=LG.confirmMoratorium(S); saveGame(); renderFA(); moneyTag(); toast(r.msg); };
      $('faAi').onclick = ()=>{ const n = LG.aiFreeAgency(S,false); saveGame(); renderFA(); toast('其他球队完成 '+n+' 笔签约'); };
      $('faDone').onclick = ()=>{ LG.finishFreeAgency(S); saveGame(); renderFA(); renderHub(); progressSel = null; progressPos = 'ALL'; progressTab = '球员名单'; progressTeam = null; view('vProgress'); toast('自由市场结束 · 球员进步已结算'); };
      if($('faJump')) $('faJump').onclick = ()=>{ const list=$('faUnsignedCard'); if(list) list.scrollIntoView({behavior:'smooth',block:'start'}); };
      if($('faRulesBtn')) $('faRulesBtn').onclick = ()=>{
        const pop = $('faRulesPop'); if(!pop) return;
        const open = pop.hidden;
        pop.hidden = !open;
        $('faRulesBtn').textContent = open ? '收起规则' : '报价规则';
        $('faRulesBtn').setAttribute('aria-expanded', String(open));
      };
      $('faBody').querySelectorAll('[data-opt]').forEach(b=>{
        b.onclick = ()=>{ const r = LG.resolveTeamOption(S,b.dataset.opt,b.dataset.acc==='1'); afterAction(r.msg); };
      });
      $('faBody').querySelectorAll('[data-qo]').forEach(b=>{
        b.onclick = ()=>{ const r = LG.makeQualifyingOffer(S,b.dataset.qo); afterAction(r.msg); };
      });
      $('faBody').querySelectorAll('[data-cancel]').forEach(b=>{
        b.onclick = ()=>{ const r = LG.cancelPendingSigning(S,b.dataset.cancel); toast(r.msg); saveGame(); renderFA(); moneyTag(); };
      });
      $('faBody').querySelectorAll('[data-counter]').forEach(b=>{
        b.onclick = ()=>{ const r = LG.acceptCounterOffer(S,b.dataset.counter); toast(r.msg); saveGame(); renderFA(); moneyTag(); };
      });
      $('faBody').querySelectorAll('[data-offer]').forEach(b=>{
        b.onclick = ()=>{
          const row = b.closest('[data-row]');
          const sal = +row.querySelector('[data-sal]').value;
          const yrs = +row.querySelector('[data-yrs]').value;
          const role = row.querySelector('[data-role]').value;
          const r = LG.offerFreeAgent(S, b.dataset.offer, sal, yrs, role);
          toast(r.msg); saveGame(); renderFA(); moneyTag();
        };
      });
      bindSalaryScrub($('faBody'));
      return;
    }

    // 未开启 / 已结束
    const expiring = LG.payrollTable(S).filter(r=>r.years<=1).slice(0,20);
    const stageCn = S.offseasonStage==='draft' ? '选秀大会' : S.offseasonStage==='freeAgency' ? '自由市场' : S.offseasonStage==='ready' ? '新赛季准备' : '常规赛';
    const draftDone = !!(S.draft && S.draft.done);
    h += `<div class="card"><div class="card-h"><b>${S.freeAgency&&S.freeAgency.done?'自由市场已结束':'自由市场待开启'}</b><span class="spacer"></span><span class="mini">${stageCn}</span></div>
      <div class="panel" style="font-size:12px;color:#a9b6c9;line-height:1.8">
        薪资空间 <b style="color:${sh.space>=0?'#7ee2a8':'#ff8b7b'}">${sh.space>=0?'+':''}${sh.space.toFixed(1)}M</b> · 阵容 ${sh.roster} 人 · 状态 ${sh.statusCn}<br>
        ${S.phase==='offseason'
          ? (S.freeAgency&&S.freeAgency.done ? '自由市场已结束，可以开启新赛季。' : draftDone ? '选秀已完成，可以开启自由市场。' : '请先完成选秀，再开启自由市场。')
          : '自由市场在赛季结束后的休赛期开启。'}
      </div>
      <div class="btnrow" style="padding:0 14px 14px">
        <button class="btn" id="faStart" ${S.phase==='offseason' && draftDone && !(S.freeAgency&&S.freeAgency.done)?'':'disabled'}>开始自由市场</button>
        ${S.phase==='offseason' && !draftDone ? '<button class="btn ghost" id="faGoDraft">前往选秀</button>' : ''}
        ${S.freeAgency && S.freeAgency.done ? '<button class="btn" id="faProgress">查看球员进步</button>' : ''}
        <button class="btn ghost" id="faNewSeason" ${S.offseasonStage==='ready'?'':'disabled'}>开启新赛季</button>
      </div></div>`;
    h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>我的到期合同</b><span class="spacer"></span><span class="mini">年限 ≤1</span></div>`;
    if(!expiring.length) h += `<div class="empty">没有即将到期的合同。</div>`;
    else {
      h += `<table class="st2"><thead><tr><th class="nm">球员</th><th>评分</th><th>年薪</th><th>年限</th><th>类型</th></tr></thead><tbody>`;
      expiring.forEach(r=>{ h += `<tr><td class="nm">${r.n}</td><td>${r.o}</td><td>${r.salary.toFixed(1)}M</td><td>${r.years}</td><td>${r.type}</td></tr>`; });
      h += `</tbody></table>`;
    }
    h += `</div>`;
    if(S.freeAgency && S.freeAgency.signings && S.freeAgency.signings.length){
      h += `<div class="card" style="margin-top:14px"><div class="card-h"><b>签约记录</b></div><table class="st2"><thead><tr><th class="nm">球员</th><th>球队</th><th>年薪</th><th>年限</th><th>方式</th></tr></thead><tbody>`;
      S.freeAgency.signings.slice(0,40).forEach(x=>{ h += `<tr><td class="nm">${x.n}</td><td>${x.team}</td><td>${x.salary.toFixed(1)}M</td><td>${x.years}</td><td>${x.how}${x.optionType && x.optionType!=='NO_OPTION'?' · '+optionCn[x.optionType]:''}</td></tr>`; });
      h += `</tbody></table></div>`;
    }
    faUnsignedData = LG.unsignedPlayers(S);
    h += faUnsignedSectionHtml();
    $('faBody').innerHTML = h;
    bindFaUnsigned();
    if($('faGoDraft')) $('faGoDraft').onclick = ()=>{ view('vDraft'); renderDraft(); };
    if($('faStart')) $('faStart').onclick = ()=>{
      if(S.draft && !S.draft.done){ toast('请先完成选秀'); return; }
      if(!S.freeAgency) LG.prepareFreeAgency(S);
      saveGame(); renderFA(); toast('自由市场开启');
    };
    if($('faProgress')) $('faProgress').onclick = ()=>{ progressSel = null; progressPos = 'ALL'; progressTab = '球员名单'; progressTeam = null; view('vProgress'); };
    if($('faNewSeason')) $('faNewSeason').onclick = ()=>{ LG.newSeason(S); saveGame(); view('vHub'); renderHub(); toast('第 '+S.season+' 赛季开始'); };
  }

  function renderHistory(){
    const hist = S.history || [];
    let titles = hist.filter(x=>x.champion===S.user).length;
    let h = `<div class="mod-head"><h2>历史</h2><p>历届冠军、你的战绩与目标达成</p></div>
      <div class="kpis"><div class="kpi"><span>已打赛季</span><b>${hist.length}</b><small>当前 ${LG.seasonLabel(S)} 赛季</small></div>
      <div class="kpi"><span>总冠军</span><b>${titles}</b><small>${titles?'王朝已立':'还在追第一冠'}</small></div>
      <div class="kpi"><span>队史季后赛</span><b>${hist.filter(x=>x.poMet).length}</b><small>完成季后赛目标次数</small></div></div>`;
    h += `<div class="card"><div class="card-h"><b>赛季记录</b><span class="spacer"></span><span class="mini">只保留结算过的赛季</span></div>`;
    if(!hist.length) h += `<div class="empty">还没有完成过赛季。打完这一季，这里会记录冠军、MVP 与你的战绩。</div>`;
    else {
      h += `<table class="st2"><thead><tr><th>赛季</th><th class="nm">总冠军</th><th class="nm">我的球队</th><th>战绩</th><th>MVP</th><th>目标</th><th>结果</th></tr></thead><tbody>`;
      hist.slice().reverse().forEach(x=>{
        h += `<tr><td>${LG.yearLabelFor(S, x.season)}</td><td class="nm">${x.champion||'—'}</td><td class="nm">${x.user}</td><td>${x.uw}-${x.ul}</td><td>${x.mvp||'—'}</td>
          <td>${x.goalWins} 胜</td><td>${x.winsMet?'<span style="color:#7ee2a8">达标</span>':'<span style="color:#ff8f6b">未达标</span>'}${x.poMet?' · 季后赛达标':' · 季后赛未达标'}</td></tr>`;
      });
      h += `</tbody></table>`;
    }
    h += `</div>`;
    $('historyBody').innerHTML = h;
  }

  $('nav').onclick = e => {
    const b = e.target.closest('[data-v]'); if(!b || !S) return;
    view(b.dataset.v);
  };

  /* ---------------- 存档入口 ---------------- */
  $('btnNewCareer').onclick = startNewCareer;
  $('btnLoadGame').onclick = openSavePanel;
  $('btnHupu').onclick = openHupuPanel;
  $('hupuClose').onclick = closeHupuPanel;
  $('hupuPanel').addEventListener('click', e=>{ if(e.target === $('hupuPanel')) closeHupuPanel(); });
  $('hupuPostBtn').onclick = hupuSharePost;
  $('hupuReplyBtn').onclick = hupuReplyPost;
  if($('ovShareHupu')){
    if(!hupuBbsApi()) $('ovShareHupu').style.display = 'none';
    else $('ovShareHupu').onclick = openHupuPanel;
  }
  document.addEventListener('click', e=>{
    const b = e.target.closest('[data-cloud-action]');
    if(!b || b.disabled) return;
    e.preventDefault();
    if(b.dataset.cloudAction === 'upload') cloudUploadCurrent();
    else if(b.dataset.cloudAction === 'restore') cloudRestoreToLocal();
  });
  $('btnNewFromSaves').onclick = startNewCareer;
  $('btnCloseSaves').onclick = closeSavePanel;
  $('savePanel').addEventListener('click', e=>{ if(e.target === $('savePanel')) closeSavePanel(); });
  $('confirmCancel').onclick = ()=>settleConfirm(false);
  $('confirmOk').onclick = ()=>settleConfirm(true);
  $('confirmPanel').addEventListener('click', e=>{ if(e.target === $('confirmPanel')) settleConfirm(false); });
  $('tradeAiPanel').addEventListener('click', e=>{ if(e.target === $('tradeAiPanel')) closeTradeAi(); });
  $('tradeAiClose').onclick = closeTradeAi;
  $('tradeFinderClose').onclick = closeTradeFinder;
  $('tradeFinderPanel').addEventListener('click', e=>{ if(e.target === $('tradeFinderPanel')) closeTradeFinder(); });
  $('faNegoClose').onclick = closeFaNego;
  $('faNegotiatePanel').addEventListener('click', e=>{ if(e.target === $('faNegotiatePanel')) closeFaNego(); });
  document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && !$('faNegotiatePanel').classList.contains('hidden')) closeFaNego(); });
  $('retireClose').onclick = closeRetirementPanel;
  $('retireFinish').onclick = finishRetirementFlow;
  $('retirePanel').addEventListener('click', e=>{ if(e.target === $('retirePanel')) closeRetirementPanel(); });
  $('tfMode').addEventListener('click', e=>{
    const b = e.target.closest('[data-tfmode]');
    if(!b || !S) return;
    tfMode = b.dataset.tfmode;
    tfResults = null;
    renderTradeFinder();
  });
  $('tfTeam').onchange = ()=>{ tfTeam = $('tfTeam').value; tfResults = null; fillTradeFinderTargets(); renderTradeFinderResults(); };
  $('tfPos').onchange = ()=>{ tfPos = $('tfPos').value; tfResults = null; fillTradeFinderTargets(); renderTradeFinderResults(); };
  $('tfMin').onchange = ()=>{ tfMin = +$('tfMin').value; tfResults = null; fillTradeFinderTargets(); renderTradeFinderResults(); };
  $('tfAge').onchange = ()=>{ tfAge = +$('tfAge').value; tfResults = null; fillTradeFinderTargets(); renderTradeFinderResults(); };
  $('tfQuery').addEventListener('input', ()=>{ tfQuery = $('tfQuery').value; tfResults = null; fillTradeFinderTargets(); renderTradeFinderResults(); });
  $('tfSearchBtn').onclick = runTradeFinder;
  $('tfResults').addEventListener('click', e=>{
    const b = e.target.closest('[data-tfapply]');
    if(b) applyTradeFinderOffer(+b.dataset.tfapply);
  });
  $('saveList').onclick = async e=>{
    const load = e.target.closest('[data-load-save]');
    if(load){ loadCareer(load.dataset.loadSave); return; }
    const del = e.target.closest('[data-del-save]');
    if(del){
      const id = del.dataset.delSave;
      const slotKey = 'nba_league_slot_v2_' + id;
      let rawSnap = null, idxSnap = null;
      try { rawSnap = localStorage.getItem(slotKey); idxSnap = localStorage.getItem('nba_league_slots_v2'); } catch(err){}
      const ok = await uiConfirm({
        title: '删除这个存档？',
        message: '删除后 8 秒内仍可撤销，超时后无法恢复。',
        okText: '删除存档'
      });
      if(!ok) return;
      if(LG.deleteSlot(id)){
        toast('存档已删除');
        renderSaveList(); renderStart();
        if(rawSnap && window.muUndo){
          window.muUndo('已删除存档 · 可撤销', ()=>{
            try{
              localStorage.setItem(slotKey, rawSnap);
              if(idxSnap) localStorage.setItem('nba_league_slots_v2', idxSnap);
            } catch(err){ toast('撤销失败：存储空间不足'); return; }
            renderSaveList(); renderStart();
            toast('已恢复存档');
          });
        }
      }
      else toast('删除失败');
    }
  };
  document.addEventListener('keydown', e=>{
    if(e.key !== 'Escape') return;
    if(!$('confirmPanel').classList.contains('hidden')){ e.preventDefault(); settleConfirm(false); return; }
    if(!$('savePanel').classList.contains('hidden')) closeSavePanel();
    else if(!$('saveSlotPanel').classList.contains('hidden')) closeSaveSlotPanel();
    else if(!$('hupuPanel').classList.contains('hidden')) closeHupuPanel();
    else if(!$('tradeFinderPanel').classList.contains('hidden')) closeTradeFinder();
    else if(!$('tradeAiPanel').classList.contains('hidden')) closeTradeAi();
    else if(!$('retirePanel').classList.contains('hidden')) closeRetirementPanel();
    else if(S && !$('vProgress').classList.contains('hidden')){ view('vHub'); renderHub(); }
  });
  $('btnSave').onclick = ()=>{ if(demoMode){ toast('演示模式不写存档'); return; } if(S) openSaveSlotPanel(); };
  $('btnQuit').onclick = goStartScreen;
  $('btnCloseSaveSlot').onclick = closeSaveSlotPanel;
  $('saveSlotPanel').addEventListener('click', e=>{ if(e.target === $('saveSlotPanel')) closeSaveSlotPanel(); });
  $('saveSlotList').onclick = async e=>{
    const save = e.target.closest('[data-save-slot]');
    if(save){ saveToSlot(save.dataset.saveSlot); return; }
    const del = e.target.closest('[data-save-slot-del]');
    if(del){
      const id = del.dataset.saveSlotDel;
      const wasActive = LG.getActiveSlot() === id;
      const ok = await uiConfirm({
        title: '删除这个存档槽？',
        message: wasActive ? '这是当前正在使用的存档槽，删除后当前进度不再自动保存，且无法恢复。' : '删除后无法恢复。',
        okText: '删除存档槽'
      });
      if(!ok) return;
      if(LG.deleteSlot(id)){
        if(wasActive) unsaved = true;
        toast(wasActive ? '存档槽已删除 · 当前进度不再自动保存' : '存档槽已删除');
        renderSaveSlotList(); renderStart();
      }
      else toast('删除失败');
    }
  };
  $('btnSaveCurrent').onclick = ()=>{
    const id = LG.getActiveSlot();
    if(!id){ toast('请先新建或选择一个存档槽'); return; }
    saveToSlot(id);
  };
  $('btnSaveNewSlot').onclick = saveToNewSlot;
  $('autoSaveOnClose').onchange = ()=>setAutoSaveClose($('autoSaveOnClose').checked);
  window.addEventListener('beforeunload', e=>{
    if(!S || demoMode) return;
    if(autoSaveCloseOn()){
      const ok = flushAutoSaveOnClose();
      if(!ok){
        unsaved = true;
        e.preventDefault();
        e.returnValue = '自动保存失败，确定离开？';
      }
      return;
    }
    if(unsaved){ e.preventDefault(); e.returnValue = ''; }
  });
  window.addEventListener('pagehide', ()=>{ flushAutoSaveOnClose(); });

  /* ---------------- 启动 ---------------- */
  renderSetup();
  $('btnSave').disabled = true;
  const params = new URLSearchParams(location.search);
  const demoOffice = params.get('demo') === 'office';
  const forceSetup = params.get('setup') === '1';
  if(forceSetup){
    S = null;
    renderSetup();
    view('vSetup');
  } else if(demoOffice){
    demoMode = true;
    S = LG.create('ATL', {seed: 20261128, era: 'modern2026', auto: autoPick, archive: false});
    pick = 'ATL'; conf = LG.CONF.ATL;
    $('btnSave').disabled = false;
    view('vOffice');
    moneyTag();
    toast('演示存档 · 行政办公室');
  } else {
    S = null;
    $('btnSave').disabled = true;
    view('vStart');
  }

  renderCloudUI();
  cloudInit().then(()=>{
    renderCloudUI();
    if(!LG.hasSave() && HupuCloud.meta) toast('检测到云存档，点「读取存档」恢复');
  });

  /* ---------- 竖屏手机 UI 初始化（测试版） ---------- */
  (function muBoot(){
    const pref = muPref(MU_PREF_KEY);
    const auto = pref == null ? window.innerWidth <= 820 : pref === '1';
    muSetOn(auto, false);
    muSetLefty(muPref(MU_LEFTY_KEY) === '1', false);
    const bar = $('muTabbar');
    if(bar){
      bar.addEventListener('click', e=>{
        const b = e.target.closest('button[data-mu]');
        if(!b) return;
        muGo(b.dataset.mu);
      });
    }
    const fireMu = (id)=>{ const el = id && $(id); if(el && !el.disabled) el.click(); else toast('当前没有可执行的比赛操作'); };
    const abWatch = $('muAbWatch'), abSim = $('muAbSim'), abMain = $('muAbMain');
    if(abWatch) abWatch.onclick = ()=>fireMu(abWatch.dataset.muTarget);
    if(abSim) abSim.onclick = ()=>fireMu(abSim.dataset.muTarget);
    if(abMain) abMain.onclick = ()=>fireMu(abMain.dataset.muTarget);
    const undoBtn = $('muUndoBtn');
    if(undoBtn) undoBtn.addEventListener('click', ()=>{});
    const sheet = $('muMore');
    if(sheet){
      sheet.addEventListener('click', e=>{ if(e.target.closest('[data-mu-close]')) muOpenMore(false); });
    }
    // 浮层打开 / 关闭（虚拟播报、交易搜索器、AI 报价、退役、存档面板）时，刷新主按钮显隐
    MU_OVERLAYS.forEach(id=>{
      const el=$(id); if(!el) return;
      new MutationObserver(()=>muSync()).observe(el,{attributes:true,attributeFilter:['class']});
    });
    const lefty = $('muLefty');
    if(lefty) lefty.onclick = ()=>muSetLefty(!document.body.classList.contains('mu-lefty'));
    const style = $('muStyle');
    if(style) style.onclick = ()=>muSetOn(!muIsOn());
    const muSave = $('muSave');
    if(muSave) muSave.onclick = ()=>{ muOpenMore(false); const b = $('btnSave'); if(b && !b.disabled) b.click(); else toast('当前无法保存'); };
    const muQuit = $('muQuit');
    if(muQuit) muQuit.onclick = ()=>{ muOpenMore(false); const b = $('btnQuit'); if(b) b.click(); };
    // 行政办公室侧栏切页时，同步底部 Tab 高亮
    document.addEventListener('click', e=>{
      const nav = e.target.closest && e.target.closest('[data-fo27-page]');
      if(!nav) return;
      window.__muOfficePage = nav.dataset.fo27Page;
      setTimeout(()=>{ if(document.body.classList.contains('mu-mobile')) muSync('vOffice'); }, 40);
    }, true);
    window.addEventListener('resize', ()=>{ if(muIsOn()) document.body.classList.toggle('mu-frame', window.innerWidth > 820); });
  })();
})();

;(function(){
  var splash=document.getElementById('boot-splash');
  if(!splash)return;
  function hide(){splash.classList.add('boot-hide');setTimeout(function(){if(splash.parentNode)splash.parentNode.removeChild(splash)},420)}
  requestAnimationFrame(function(){requestAnimationFrame(hide)});
  setTimeout(hide,8000);
})();
