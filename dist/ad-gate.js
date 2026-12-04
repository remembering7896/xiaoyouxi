/* ============================================================
 * TapTap 激励视频广告解锁网关 (ad-gate.js)
 *
 * 作用：把「修改球员 / 强制交易 / 增加经验 / 获得资金 / 增加训练点数
 *       / 强制获得本场胜利 / 不同意（留队）」等 GM 作弊类功能，
 *       改成「完整看一次激励视频广告 → 才执行」。
 *
 * 依赖：宿主注入的全局 tap 对象（TapTap 小游戏 / H5 容器）。
 *       window.tap.createRewardedVideoAd({ adUnitId })
 *
 * 广告位 ID 由 TapTap 服务端下发，需先在开发者后台开通广告变现，
 * 再用 MCP 的 get_ad_integration_guide 回填到下面的 CONFIG。
 *
 * 调试：在浏览器里直接打开本文件时自动走 mock（跳过广告），
 *      真机宿主里只要 window.tap 存在就一定走真广告，无法绕过。
 * ============================================================ */
(function (global) {
  'use strict';

  var CONFIG = {
    /* ---- 服务端下发的广告位 ID（开通后回填）---- */
    adUnitId: '',
    adUnitIdPortrait: '',
    adUnitIdLandscape: '',

    /* 游戏窗口方向：'landscape' | 'portrait'，按后台设置填 */
    orientation: 'landscape',

    /* 总开关：false = 所有功能都不拦广告 */
    requireAd: true,

    /* 调试用 localStorage 键：设为 '1' 可在任意环境 mock */
    mockStorageKey: 'mynba_ad_mock',

    /* 逐功能开关：改成 false 即取消该功能的广告门槛 */
    gated: {
      editPlayer: true,   // 修改球员
      forceTrade: true,   // 强制交易
      gmXp: true,         // 增加经验 4 点
      cash: true,         // 获得资金 +3M
      trainPoints: true,  // 增加训练点数 6 点
      forceWin: true,     // 强制获得本场胜利
      retireKeep: true    // 不同意（留队）
    },

    /* 提示文案 */
    messages: {
      needTap: '请在 TapTap App 内打开后再使用该功能',
      noUnit: '广告位尚未配置，请先在开发者后台开通广告变现',
      busy: '广告正在播放，请稍候',
      notEnded: '需要完整观看广告才能使用该功能',
      loadFail: '广告加载失败，请检查网络后重试',
      showFail: '广告拉起失败，请稍后重试',
      missing: '广告组件未加载，请更新游戏后重试'
    }
  };

  var adInstance = null;
  var adUnit = '';
  var busy = false;

  function log(msg) {
    if (global.console && console.log) console.log('[AD_GATE] ' + msg);
  }

  function notify(msg) {
    if (typeof global.toast === 'function') {
      try { global.toast(msg); return; } catch (e) { /* fallthrough */ }
    }
    log(msg);
  }

  function errText(err) {
    if (!err) return '';
    if (typeof err === 'string') return err;
    return err.message || err.errMsg || String(err);
  }

  function tapApi() {
    var t = global.tap;
    if (t && typeof t.createRewardedVideoAd === 'function') return t;
    return null;
  }

  /* 真机宿主里 tap 存在 → 一律真广告，不给 mock 留口子 */
  function mockAllowed() {
    if (tapApi()) return false;
    try {
      if (global.localStorage &&
          global.localStorage.getItem(CONFIG.mockStorageKey) === '1') return true;
    } catch (e) { /* ignore */ }
    try {
      if (global.location && global.location.protocol === 'file:') return true;
    } catch (e) { /* ignore */ }
    /* 本机开发服务器（localhost/127.0.0.1）也按测试环境放行，便于浏览器调试 */
    try {
      var h = global.location && global.location.hostname;
      if (h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0') return true;
    } catch (e) { /* ignore */ }
    return false;
  }

  function currentUnitId() {
    if (CONFIG.orientation === 'portrait' && CONFIG.adUnitIdPortrait) return CONFIG.adUnitIdPortrait;
    if (CONFIG.orientation === 'landscape' && CONFIG.adUnitIdLandscape) return CONFIG.adUnitIdLandscape;
    return CONFIG.adUnitId || CONFIG.adUnitIdLandscape || CONFIG.adUnitIdPortrait || '';
  }

  function createAd(t, unit) {
    if (adInstance && adUnit === unit) return adInstance;
    adInstance = t.createRewardedVideoAd({ adUnitId: unit });
    adUnit = unit;
    return adInstance;
  }

  function showAd(onReward, onFail) {
    var t = tapApi();
    if (!t) { busy = false; onFail(CONFIG.messages.needTap); return; }
    var unit = currentUnitId();
    if (!unit) { busy = false; onFail(CONFIG.messages.noUnit); return; }

    var inst;
    try {
      inst = createAd(t, unit);
    } catch (e) {
      busy = false;
      onFail(CONFIG.messages.loadFail + '（' + errText(e) + '）');
      return;
    }

    var settled = false;
    var retried = false;

    var watchdog = null;

    function finish(ok, msg) {
      if (settled) return;
      settled = true;
      if (watchdog) { try { clearTimeout(watchdog); } catch (e) { /* ignore */ } watchdog = null; }
      try { if (typeof inst.offClose === 'function') inst.offClose(onClose); } catch (e) { /* ignore */ }
      try { if (typeof inst.offError === 'function') inst.offError(onError); } catch (e) { /* ignore */ }
      busy = false;
      if (ok) onReward();
      else onFail(msg);
    }

    /* 只有完整看完（isEnded）才算解锁 */
    function onClose(res) {
      var ended = !!(res && res.isEnded);
      if (ended) finish(true);
      else finish(false, CONFIG.messages.notEnded);
    }

    function onError(err) {
      finish(false, CONFIG.messages.loadFail + '（' + errText(err) + '）');
    }

    try {
      if (typeof inst.onClose === 'function') inst.onClose(onClose);
      if (typeof inst.onError === 'function') inst.onError(onError);
    } catch (e) { /* ignore */ }

    /* 兜底看门狗：SDK 异常时既不回调 onClose 也不回调 onError 时释放锁 */
    watchdog = setTimeout(function () {
      finish(false, '广告响应超时，请重试');
    }, 180000);

    function attemptShow() {
      var p;
      try { p = inst.show(); } catch (e) { p = Promise.reject(e); }
      return Promise.resolve(p).catch(function (err) {
        if (retried) throw err;
        retried = true;                       /* 文档允许的一次性恢复重试 */
        return attemptShow();
      });
    }

    var loadP;
    try { loadP = inst.load(); } catch (e) { loadP = Promise.reject(e); }

    Promise.resolve(loadP).then(attemptShow).catch(function (err) {
      if (retried) { finish(false, CONFIG.messages.showFail + '（' + errText(err) + '）'); return; }
      retried = true;
      attemptShow().catch(function (e2) {
        finish(false, CONFIG.messages.showFail + '（' + errText(e2) + '）');
      });
    });
  }

  /**
   * 解锁入口：先看广告，完整看完才执行 onReward
   * @param {string} key     CONFIG.gated 里的功能键
   * @param {string} label   功能名（用于日志）
   * @param {function} onReward 广告完成后要执行的动作
   */
  function unlock(key, label, onReward) {
    if (typeof onReward !== 'function') return;
    if (!CONFIG.requireAd) { onReward(); return; }
    if (key && CONFIG.gated && CONFIG.gated[key] === false) { onReward(); return; }
    if (mockAllowed()) {
      log('mock 模式，跳过广告：' + (label || key));
      onReward();
      return;
    }
    if (busy) { notify(CONFIG.messages.busy); return; }
    busy = true;
    showAd(function () {
      log('广告完成，解锁：' + (label || key));
      onReward();
    }, function (msg) {
      notify(msg || CONFIG.messages.notEnded);
    });
  }

  global.AD_GATE = {
    config: CONFIG,
    unlock: unlock,
    notify: notify,
    isMock: mockAllowed,
    hasTap: !!tapApi(),
    setAdUnitId: function (id) {
      CONFIG.adUnitId = id || '';
      adInstance = null;
      adUnit = '';
    },
    version: '20261204-ads2'
  };
})(typeof window !== 'undefined' ? window : this);
