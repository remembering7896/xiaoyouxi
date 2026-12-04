/* ============================================================
 * 虎扑 App 激励广告适配层 (vatask.js)
 *
 * 封装底座 ColorboxAI 任务能力（window.ColorboxAI.vatask.*）：
 *   - getActivityTaskState()  查询剩余次数与任务状态（只读）
 *   - completeRewardVideo()   拉起激励视频，完播后由服务端到账次数
 *   - consumeActivityChance() 消耗一次次数并返回抽奖结果
 *
 * 约束（按接入规范）：
 *   - 活动 id 由底座自动注入，调用时不传参；
 *   - 只能由用户主动点击触发，页面加载/循环/轮询/自动重试中不调用；
 *   - 同一时间只允许一个激励视频流程，进行中禁用触发按钮；
 *   - 完播后页面只刷新状态，禁止自行累加次数；
 *   - 失败一律按返回 message 提示，禁止自行补发奖励；
 *   - 仅虎扑 App 内生效：站外 code 403(APP_REQUIRED)，不可用 code 422(UNAVAILABLE)；
 *     页面不自行判断系统/版本，兼容性由 SDK 内部判断。
 * ============================================================ */
(function (global) {
  'use strict';

  var busy = false;
  var cache = { available: false, chances: 0, tasks: [], raw: null };

  function bridge() {
    var c = global.ColorboxAI;
    if (c && c.vatask &&
        typeof c.vatask.completeRewardVideo === 'function' &&
        typeof c.vatask.getActivityTaskState === 'function') {
      return c.vatask;
    }
    return null;
  }

  function isAvailable() { return !!bridge(); }

  /* 播放中给 body 打标：CSS 据此禁用所有“广告使用”按钮，满足同一时间仅一个流程 */
  function setBusy(v) {
    busy = !!v;
    try {
      if (global.document && global.document.body) {
        global.document.body.classList.toggle('vatask-busy', busy);
      }
    } catch (e) {}
  }

  function normErr(res) {
    if (!res) return '广告服务不可用，请稍后重试';
    var reason = res.reason || (res.data && res.data.reason) || '';
    var msg = res.message || (res.data && res.data.message) || '';
    if (res.code === 403 || reason === 'APP_REQUIRED') return '请在虎扑 App 内打开后再使用该功能';
    if (res.code === 422 || reason === 'UNAVAILABLE') return '当前环境暂不支持广告，请稍后再试';
    return msg || '需要完整观看广告后才能领取奖励';
  }

  /* 只读：查询剩余次数与任务状态；taskCode 为 "reward" 即激励视频任务 */
  function getState() {
    var v = bridge();
    if (!v) return Promise.resolve({ available: false, chances: 0, tasks: [], raw: null });
    return Promise.resolve(v.getActivityTaskState()).then(function (res) {
      var data = (res && res.data) || res || {};
      var chances = Number(data.chances != null ? data.chances
                    : data.leftChance != null ? data.leftChance
                    : data.left != null ? data.left : 0) || 0;
      var tasks = Array.isArray(data.tasks) ? data.tasks : [];
      cache = { available: true, chances: chances, tasks: tasks, raw: res };
      return cache;
    }).catch(function () {
      return { available: false, chances: 0, tasks: [], raw: null };
    });
  }

  /* 拉起激励视频；完播回调 onReward，失败回调 onFail(msg)。防重入。 */
  function rewardVideo(onReward, onFail) {
    var v = bridge();
    if (!v) { if (onFail) onFail('请在虎扑 App 内打开后再使用该功能'); return; }
    if (busy) { if (onFail) onFail('广告正在播放，请稍候'); return; }

    busy = true;
    setBusy(true);
    var settled = false;
    var timer = null;
    var release = function () {
      if (timer) { clearTimeout(timer); timer = null; }
      setBusy(false);
    };
    /* 兜底：原生流程异常挂起时最多锁 5 分钟，只解除按钮锁，不发奖 */
    try { timer = setTimeout(function () { timer = null; setBusy(false); }, 300000); } catch (e) {}

    Promise.resolve().then(function () { return v.completeRewardVideo(); })
      .then(function (res) {
        if (settled) return; settled = true; release();
        var ok = res && res.code === 200 && res.data && res.data.rewarded;
        if (ok) {
          /* 服务端已自动到账次数；这里只刷新状态，不自行加次数 */
          getState().then(function () {
            if (typeof onReward === 'function') onReward();
          });
        } else if (onFail) {
          onFail(normErr(res));
        }
      })
      .catch(function (err) {
        if (settled) return; settled = true; release();
        if (onFail) onFail(normErr(err && err.response ? err.response : err));
      });
  }

  /* 消耗一次次数抽奖；data.prize 为 null 表示未中奖（不是失败） */
  function consumeChance() {
    var v = bridge();
    if (!v) return Promise.resolve({ ok: false, prize: null, raw: null });
    return Promise.resolve(v.consumeActivityChance()).then(function (res) {
      var data = (res && res.data) || {};
      return { ok: !!(res && res.code === 200), prize: data.prize != null ? data.prize : null, raw: res };
    });
  }

  global.VATASK = {
    isAvailable: isAvailable,
    getState: getState,
    rewardVideo: rewardVideo,
    consumeChance: consumeChance,
    get busy() { return busy; },
    version: '20261204-vt2'
  };
})(typeof window !== 'undefined' ? window : this);
