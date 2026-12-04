# NBA 2K27 行政办公室 · 等效复刻

这是一个已嵌入 `league.html` 的行政办公室（7 个核心页 + 第 02 项“经营”），使用 `data.js` 的 30 队 / 525 人名单，复刻王朝模式（MyNBA）行政办公室的页面结构和经营决策链路。`league.html` 现在是唯一入口，不再单独保留 `office.html`。

**重要说明：** 游戏 `.VCUIELEMENT` 里只有控件树、`stateList`、列表模板和资源引用，没有交易 AI 估值、成长曲线、自由球员要价、税常数、提案权重、老板阈值。下面是按 CBA 规则和页面行为做的**等效模型**，不是从 `NBA2K27.exe` 反编译出的精确公式。

## 已嵌入联盟模式

`league.html` 现在加载：

```text
front-office/office-model.js
front-office/office-league-bridge.js
front-office/player-photos.js
front-office/office-league-ui.js
front-office/office-league.css
```

进入联赛后点顶部“行政办公室”，默认就是 **2K27 七页**；左侧第 02 项“经营”和交易等页同一显示方式，在 2K27 外壳主区直接显示旧的 9 页经营内容，不再跳转独立模式，也没有“2K27 七页 / 经营”切换条。新页面直接读写当前 `NBALeague` 的 `S`：

- 球队、球员、合同、薪资、战绩、赛季、工资帽全部来自当前存档，不另建名单。
- 2K27 外壳的 7 个核心页和经营页里，交易、续约、成长、票价、搬迁、规则投票、GM 升级都会写回 `S`，并复用 `afterAction()` 保存和重绘。
- 新模型自己的持久字段放在 `S.office.fo27`，避免覆盖旧 `S.office.tasks/pricing/revenue/history/upgrades`。
- 经营页不是独立模式：它从左侧第 02 项进入，在同一主区渲染旧 9 页经营内容；新 GM 等级会同步到旧 `office.upgrades`，老板信任同步到旧 `S.approval`。

运行方式：直接打开 `league.html`，默认进入行政办公室；首次打开会自动建立 ATL 联盟并存档。

## 单入口

`league.html` 现在是唯一入口，原先的独立入口页已删除：

- 直接打开 `league.html`：有存档就读存档，没有存档就建一支 ATL 并存档，然后直接进入行政办公室
- `league.html?setup=1`：走选队/建联赛流程
- `league.html?demo=office`：ATL 演示联盟，不写存档，仅供调试
- 导航「首页」是唯一联盟主页入口（原顶部“MyNBA 首页”按钮已移除）；“重开”重新选队

如果浏览器限制本地文件，可在游戏根目录启动静态服务：

```powershell
python -m http.server 8000
```

然后打开：

```text
http://localhost:8000/league.html
```

## 9 页结构

| 页面 | 对应 2K27 资源 | 当前实现 |
|---|---|---|
| 阵容名单 | `myleagueteamdetails_main.iff` | 现代 30 队 / 历史按当时队数切换、位置筛选（左右箭头循环）、18 人名单、十项评级（内线/中投/三分/内外防/组织/篮板/运动/智商/潜力）、球员详情、36 项细项、三年成长投影 |
| 交易 | `myleaguelandingtradeinfo.iff`、`threeteamtradescreen.iff` | 对方球队列表、双方资产、选秀权登记、薪资/硬帽/奢侈税空间条、价值比、需求匹配、薪资配平；页头「全联盟交易搜索器」调用 `league.html` 的 `openTradeFinder()`，套用后经 `OfficeLeagueUI.applyTradeOffer()` 落到本页勾选 |
| 多队交易 | `threeteamtradescreen.iff` | 侧栏第 04 项，挂载 `league.html` 的 `renderMultiTradeInto()`：3–4 队工作台、逐队薪资/阵容校验、交易货架、选秀权保护、交易特例、多队交易记录与交易记录。原一级「交易」标签已删除 |
| 合约与我的员工 | `signcontract.iff`、`staffcarousel_main.iff` | 上半部分六类员工卡（总经理助理/CFO/主教练/助理主教练/首席球探/球队医生，排除老板与总经理）、评分/年限/薪资/当前效果/上限/续约/解雇 + 员工市场（每岗 2 名候选人、签约费 `3×ms`）；下半部分仅本队合同表（球员/评分/薪资/选项/合同/续约状态）与独立提前续约报价、伯德权、截止日、0.01M 年薪滑块、选项/NTC |
| 总经理 | `mynba_gmoverview.iff` | 老板信任、GM 属性、特长、XP、赛季目标；头部「增加经验 4 点」调用 `addGMXP(state,4)`，同步 `S.office.fo27.gm.xp` |
| 财务 | `teamfinancesbudget/pricing/history.iff` | 预算 / 定价 / 历史三个子页：预算行可改、票价与上座、税阶、工资帽、赛季收支历史 |
| 球队搬迁 | `myleagueteamrelocate.iff` | 城市/球馆、成本、收入提升、老板批准、报价预览 |
| 联盟变更 | `myleagueruleschangeslist.iff`、`mynba_rulechange.iff` | 加权提案、30 队投票、23 票通过、待投票/表决记录 |

菜单壳来自 `navigationmenu_mynbalanding.iff`；9 项菜单（8 个核心页 + `经营` 页）不是硬编码控件，而是 `mynba_generic_hub_select` 行模板按运行时菜单数据重复生成。`交易` 与 `多队交易` 两页都通过 `ctx.opts.mount...` 复用 `league.html` 的渲染函数，避免把交易逻辑复制两份。

## 版式

`office-league-ui.js` 现在的页面骨架按 2K27 页面控件层级重排，不再使用经典经营页的 `.card / .two / .kpis` 栅格：

- 左侧固定 `fo27-side`：球队徽标、七项核心页 + `经营` 页、资金/薪资/空间/老板信任、最近动态。
- 顶部 `fo27-top`：面包屑、赛季/战绩/薪资/空间状态条；经营页从左侧第 02 项进入，在同一主区直接渲染经典内容。
- 主区 `fo27-page`：单页标题 + 工作区；阵容页是“球队横幅 + 球队切换 + 球员大卡 + 位置筛选（左右箭头循环）+ 十项评级表 + 查看名单/详情/倾向/徽章/球员名单标签”，交易/合同是“列表 + 详情/报价”，财务是“预算/定价/历史”子页，规则是“权重 + 提案/记录”。联盟“球员进步”页右上角有球队下拉，可切换查看其他球队的跨赛季变化。
- 徽章页读取 `window.NBABadges.resolve(p)`：有 `p.badges` 时显示 2K 原始 id/等级，没有时按位置/身高/十项细项推导；卡片显示铜/银/金/名人堂，并标注“已参与模拟”。`league.js` 的 `agePlayers()` 会在赛季结算时对显式徽章做成长判定（年龄阶段、`training.seasonDev`、赛季表现），每季最多升降 1 级；`p.devHistory[].badges` 通过 bridge 的 `badgeHistory` 进入页面“徽章成长记录”。
- 年龄成长采用 2K27 风格的属性预算：每名球员带固定的 `peakMin / peakMax` 与 `potMin / potMax` 范围（巅峰下限不低于 25 岁，潜力下限不低于 65 分），新建存档按 seed 随机抽取 `peakAge / pot`；`age < peakAge` 成长，`age === peakAge` 停止成长，`peakAge + 1` 起衰退。年龄阶段、潜力字母档位、潜力缺口、出场时间和训练量共同决定预算；年轻高潜会集中加到少数主属性，单项可 `+3～+10`，老将可身体属性下降但技术/智商/`综评补偿` 上升。总评由 36 项属性按位置/原型权重、`综评补偿` 反推，`devHistory[].attrs` 会一次记录多项属性变化，`attrPoints` 通常大于总评涨幅；单项普通属性 +1 不会直接让总评 +1。
- 底部 `fo27-foot`：A/B/X 提示 + 可点击的 LB/RB 上一页/下一页；对应 2K 手柄提示，不再是纯装饰。
- 所有样式都以 `fo27-` 前缀限定，避免和旧 `style.css` 的 `.card`、`.kpi`、`.two` 互相覆盖。
- 表格、列表、面板都有独立滚动区；在 1440/1280/1024/800 宽度下不横向溢出。

## 等效公式

### 1. 交易 AI 估值

球员价值：

\[
talent = \left(\frac{rating-50}{49}\right)^{3.2}\times 100
\]

\[
value = talent \times ageF \times potF \times (1+surplus) \times posF \times healthF
\]

- `ageF`：≤21 `1.45`，≤23 `1.32`，≤25 `1.18`，≤28 `1.00`，≤31 `0.78`，≤34 `0.55`，否则 `0.32`
- `potF = 1 + clamp(pot-rating, 0, 12) × 0.025`
- `surplus = clamp((fairSalary - actualSalary) / 12, -0.20, 0.35)`
- `posF`：PG `1.04`、SG `1.00`、SF `1.03`、PF `1.05`、C `1.08`
- `healthF = 0.85 + health/100 × 0.15`
- `starF`：评分 ≥95 `1.65`，≥92 `1.45`，≥88 `1.20`，其余 `1.00`（门面/建队核心溢价）
- 选秀权：`round1 = 100 × exp(-0.075 × (pick-1))`，`round2 = 38 × exp(...)`

交易决策：

\[
ratio = \frac{inValue}{outValue}
\]

\[
score = \frac{ratio \times needFactor \times direction}{trustFactor}
\]

- `needFactor`：每个命中对方短板的球员 `+0.05`，限制在 `0.94–1.18`
- `direction`：争冠队偏爱即战力、对纯选秀权折价；重建队偏爱年轻/选秀权，限制在 `0.90–1.10`
- `trustFactor = 1 + max(0, 55 - agentsTrust) × 0.003`
- 接受门槛：`1.03 + 争冠队 0.04 - 重建队 0.02`
- 薪资配平：

\[
room = \max(0, cap - payroll)
\]

\[
allowed = outgoing + room + (payroll \ge cap ? outgoing \times 0.25 + 0.1 : 0)
\]

\[
capOK = incoming \le allowed
\]

- 阵容上限：`18` 人（2K 名单含双向/训练营合同，比 NBA 的 15 人宽）
- 只有 `capOK && rosterOK && score >= threshold` 才接受。

### 2. 球员成长 / 衰退

> 本节是行政办公室“三年成长投影”的简化 OVR 曲线；实际联盟跨赛季由 `league.js` 的 36 项属性预算 + 位置权重 + `综评补偿` 结算，投影只作经营参考。

按年龄的基础值：

| 年龄 | ≤21 | ≤24 | ≤27 | ≤30 | ≤33 | ≤36 | >36 |
|---|---:|---:|---:|---:|---:|---:|---:|
| base | +5.5 | +4.0 | +2.2 | +0.6 | -1.6 | -3.8 | -6.2 |

\[
delta = clamp(base + potentialBoost + minutesBoost + coachBoost + trainingBoost + moraleBoost + healthBoost + noise, -8, 9)
\]

- `potentialBoost = clamp((pot-rating) × 0.22, -1.5, 3.2) × (age<=25 ? 1 : 0.25)`
- `minutesBoost = (minutes - 24) / 24 × 0.9`
- `coachBoost = (coachDev - 70) / 30 × 0.7`
- `trainingBoost = trainingLevel × 0.12`
- `moraleBoost = (morale - 60) / 40 × 0.5`
- `healthBoost = (health - 85) / 30 × 0.5`
- `noise`：`[-0.8, 0.8]` 均匀分布
- `next = clamp(rating + delta, 25, 99)`；正增长时不超过 `pot + 3`

### 3. 自由球员要价

\[
fair = clamp(1.35 + 0.003 \times (rating-55)^{2.6} \times ageMod \times potMod,\ 1.35,\ 57.736)
\]

其中 `ageMod`：

| 年龄 | ≤23 | ≤27 | ≤31 | ≤34 | >34 |
|---|---:|---:|---:|---:|---:|
| ageMod | 0.92 | 1.00 | 1.05 | 0.92 | 0.78 |

`potMod = 1 + max(0, potential - rating) × 0.008`。

\[
ask = fair \times ageF \times marketF \times trustF \times fitF
\]

- `ageF`：≤24 `1.05`，≤29 `1.00`，≤33 `0.92`，否则 `0.80`
- `marketF = 1 + max(0, market - 5) × 0.012`
- `trustF = 1 + max(0, 55 - agentsTrust) × 0.002`
- `fitF`：命中球队短板 `1.04`，否则 `0.98`
- 年限：≤25 岁 `4` 年，≤29 岁 `3` 年，≤33 岁 `2` 年，否则 `1` 年
- 报价总额 `= salary × years + bonus`；达到要价 `99.5%` 接受，`90%–99.5%` 还价，低于 `90%` 拒绝。

### 4. 财务与税

**时代货币尺度（2026-11-30）**：以下公式里的美元常数都不是写死的现代数字，而是先乘一个时代系数再代入。以 2026-27 的 180M 工资帽为 1.0：

\[
ms = \frac{cap}{180},\qquad ps = \sqrt{ms}
\]

`ms` 走工资、运营成本、全国转播、差旅、员工薪资、部门预算、升级费、签约费、季后赛奖金；`ps` 走票价、人均餐饮/商品/停车、球馆造价与票价弹性基准。`moneyScale(state)` 优先读 `state.eraInfo.cap`（随赛季 `capScale` 增长），回退 `state.constants.cap`，所以同一存档跨赛季时经营数值会跟着工资帽一起涨；`priceScale(state)`、`finOf(state)` 同源导出，`FIN` 原始常量保持不变。

上座率：

\[
attendance = fin.capacity \times clamp(0.72 + (rating-75)\times0.006 + (fans-50)\times0.002 + (market-5)\times0.012,\ 0.35,\ 1)
\]

再乘票价弹性（基准票价 `85 \times ps`）：

\[
elasticity = 1 - \frac{\max(0, ticket-80 \times ps)}{120 \times ps}\times0.55
\]

单场收入：

\[
game = \frac{attendance \times (ticket + concessions + merch + 0.35 \times parking)}{10^6}
\]

其中 `concessions = 12 \times ps`、`merch = 6 \times ps`、`parking = 30 \times ps`。

赛季收入：

\[
revenue = game \times 41 + sponsorship + shared + 85 \times ms + playoffBonus
\]

- `sponsorship = (market × 8 + rating × 0.3) × ms`
- `shared = (55 + market × 2) × ms`
- 全国转播 `85 \times ms`
- 胜场 ≥45 时季后赛奖金 `10 \times ms`

支出：

\[
expenses = payroll + staff + ops + 8 \times ms + tax
\]

`ops` 与部门预算同样按 `ms` 缩放。

员工六类岗位：`assistantGM`、`cfo`、`coach`、`assistantCoach`、`chiefScout`、`doctor`。收入效率、球队实力、伤病恢复/受伤几率统一按：

\[
pct(r) = \operatorname{clamp}\left(\frac{r-60}{39}, 0, 1\right)
\]

\[
revenue = \min(0.20,\ 0.12 \times pct(AGM) + 0.08 \times pct(CFO))
\]

\[
team = \min(0.20,\ 0.12 \times pct(HC) + 0.08 \times pct(AC))
\]

\[
recovery = 0.50 \times pct(doctor),\quad injury = 0.20 \times pct(doctor)
\]

`staff` 支出按六类岗位的当前薪资合计。`fireStaff()` 会把岗位写成 `{ vacant: true, name: '空缺', rating: 0, salary: 0 }`，`staffEffects()`、`teamRating()`、`seasonFinance()` 和 `advanceSeason()` 都按空岗 0 处理，不再回退默认 70 分；`hireStaff()` 只允许从 `staff.market` 雇佣空岗，签约费 `3 \times ms`（1983 约 0.06M、1991 约 0.21M、2016 约 1.57M、2026 为 3M），合同 2–4 年，薪资按 `ms` 缩放；`renewStaff()` 每次涨薪 `0.4 \times ms`。`ensureStaffMarket()` 每个赛季为六个岗位各生成 2 名候选人，候选人薪资 `× ms`；员工市场随 `S.staff.market` 存档。球员提前续约走独立的 `extensionCheck()` / `extensionAsk()` / `extensionOfferResult()`：`BirdYears ≥ 1`、合同剩 1–2 年、无待处理选项、未过 `CONTRACT_EXTENSION_DEADLINE` 才可报价；伯德球员最长 4 年、非伯德最长 3 年。接受后只写入待生效的 `extensionLength / extensionSalary / extensionOption / extensionNoTradeClause`，当前合同结束后由 `advanceContractYear()` 接续，不再复用自由市场 `negotiateFA()`；联盟模式由 `league.js` 的 `prepareFreeAgency()` 同步消费这些字段，续约球员不会被放进自由市场，接续后的年薪计入 `payrollOf()` 的工资帽口径。合同表同时展示“续约 XM”和按合同/续约生效赛季估算的“下季薪资”；年薪数字框与 0.01M 精度滑块仍双向同步。默认值集中在 `office-model.js` 的 `CONTRACT_RULES`，属于按 IPA 字段做的等效实现，不是 IPA 原始数值。城市/球馆搬迁造价 `× ps`，老板支持度改用 `(city.cost + stadium.cost) / 520` 的相对口径，不再被绝对美元数带偏。

奢侈税阶梯：

| 区间 | 税率 |
|---|---:|
| 税线 → 第一土豪线 | 1.5× |
| 第一土豪线 → 第二土豪线 | 2.5× |
| 第二土豪线以上 | 3.5× |

重复缴税再乘 `1.25`。`CBA` 常数已更新到 2026-27 口径：工资帽 `180M`、税线 `204.9M`、第一土豪线 `213.6M`、第二土豪线 `226.1M`、底薪 `1.36M`、顶薪 `63M`、中产 `15.02M`、纳税人中产 `6.06M`、空间中产 `9.37M`。`initState(data, { cap })` 会按传入工资帽缩放整套常数、票价、人均消费、部门预算、员工薪资与初始资金；1983/1991 无奢侈税，`tax` 置 `null`，税项恒 0。

### 5. 规则提案权重

| 类别 | 权重 |
|---|---:|
| 劳资协议 | 20% |
| 选秀制度 | 18% |
| 季后赛格式 | 16% |
| 交易规则 | 14% |
| 工资帽 | 14% |
| 奖项评选 | 10% |
| 比赛规则 | 8% |

每次按权重抽类别，再在该类模板中等概率抽一条。30 队投票，`23` 票通过；每队赞成概率由类别偏置、老板信任和市场大小决定。

### 6. 老板 / 信任阈值

老板评价：

\[
score = ownerTrust + (winPct-0.5)\times30 + (net \ge target ? 4 : -5) + (morale-55)\times0.2
\]

| 分数 | 状态 |
|---|---|
| 0–19 | 下课边缘 |
| 20–39 | 岌岌可危 |
| 40–59 | 基本稳定 |
| 60–79 | 帅位稳固 |
| 80–100 | 完全信任 |

比赛事件：胜 `老板 +0.2 / 球员 +0.25 / 球迷 +0.3`；负 `-0.25 / -0.3 / -0.2`。交易 `经纪人 +1.2`；承诺兑现 `经纪人 +2 / 球员 +2`；承诺失信 `经纪人 -5 / 球员 -4`。

## 文件

- `office-model.js`：纯逻辑，浏览器挂 `window.FrontOffice`，Node 可 `require`；导出 `moneyScale` / `priceScale` / `finOf` 供 league.js 与 UI 共用同一时代系数
- `office-league-bridge.js`：当前 `NBALeague` 存档 `S` ↔ `FrontOffice` 状态的双向适配；`build()` 开头调用 `migrateMoneyScale()`，老存档按 `S.office.fo27.moneyScaleAt` 一次性迁移（缺省按现代基准，旧默认票价 50 换算到 85 刻度），随后按 `ms/at`、`ps/√at` 缩放员工薪资/合同/票价/预算
- `player-photos.js`：本地球员姓名 → NBA 中国站头像文件映射
- `era-player-photos.js`：按时代（1983/1991/2002/2010/2016）隔离的 2kAuction 球员头像映射
- `office-league-ui.js`：嵌在 `league.html` 里的 7 页交互 + `经营` 页，复用 `S` 和 `afterAction()`；保留 `rosterOnly` 嵌入模式供调试/局部复用
- `office-league.css`：内嵌版与独立渲染共用的 `fo27-` 样式，含 720px 手机断点
- `../assets/teams/*.svg`：30 队完整队徽，来自虎扑球队数据接口 `teamStandingList` 的 `logoLink`，已为规避版权统一替换
- `../assets/players/head/*.png`：524 张现代球员透明底头像；1 名无资源球员回退姓名缩写
- `../assets/players/era/*.webp`：771 张历史球员头像，来自 2kAuction MyNBA 各年代球队页，按 `photo-<id>` / `render-<id>` 命名

## 测试

正式搬运版未包含开发测试脚本；`league.html` 的行政办公室已在 1440/1280/1024/800/390 宽度做过页面和控制台检查。

## 边界

- 已对 `NBA2K27.exe`、`data`、大包做静态只读检查；没有读取运行中进程内存、没有注入、没有改 2K27 原版存档。文字联盟自己的 `localStorage` 存档由 `league.html` 正常读写。
- 精确公式若存在，最可能在编译代码、二进制数据表、存档当前值或在线服务端；当前没有从这些位置提取到。
- 因此本项目是**等效复刻**：页面结构、约束方向、结果区间和可玩链路对齐，不宣称逐字节还原 2K 内部数值。
