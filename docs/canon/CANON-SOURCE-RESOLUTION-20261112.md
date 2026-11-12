# 《光》设定来源决议表｜最终版本一致性复审 2026-11-12

**状态：AUDITED / READY FOR PLAYER SIGN-OFF；不是已获得用户整套设定封版签字，也不是APP运行时正史已载入。**
**范围：** GitHub审阅分支 `fix/player-hikari-canon-contract-20261102`；2026-11-12审计。对11-11及更早历史文档保留版本证据，不覆写用户原119项Word/Markdown。

## 1. 读档和设定引用的强制顺序

1. **人物控制权与数据分层**：仓库根目录 [PLAYER_IDENTITY.md](../../PLAYER_IDENTITY.md)，玩家是白川光；AI仅扮演有身份的NPC与受限旁白。NPC事实、玩家私密、世界事实和作者秘密不可混用。
2. **具体字段近期玩家明确确认**（优先于任何旧草稿；按已发生的审批时间与字段范围）：[119增量旁侧覆盖](player/hikari/final/HIKARI-CANON-119-NOV12-DELTA-OVERLAY.md)、[最新公共总入口](HIKARI-CANON-SNAPSHOT-PLAYER-PUBLIC-20261112.md)所指向的逐题确认档。
3. **原始119项底稿**：[HIKARI-CANON-119-20261111.md](player/hikari/final/HIKARI-CANON-119-20261111.md)及同名DOCX。凡未被后续明确选择覆盖的具体个人文字，以**11-11最新版原稿**为准；不能拿11-09更保守的旧索引将其清空或改写。
4. **追加64项**：[2026-11-09原题/原选项索引](player/hikari/H-ORIGINAL-119-APPENDIX-64-LATEST-INDEX-20261109.md)只用作**题目/历史来源**；18–20章24项的答案从[11-12确认版](player/hikari/H-APPENDIX-CH18-20-24-PLAYER-CONFIRMED-20261112.md)读取；13.08/14.04/14.06/14.07的具体规则从[11-12四项确认](player/hikari/H-APPENDIX-13-14-FOUR-GAPS-PLAYER-CONFIRMED-20261112.md)读取。**14.04/14.06/14.07原题仍选D，本轮补充细则选A**，不能误写为三项原题也都选A。
5. **城市/异常/时间魔法世界新确认**：[七区十二校](world/SHENGZHI-CITY-EIGHT-DECISIONS-PLAYER-CONFIRMED-20261112.md)、[异常八项](world/SHENGZHI-ANOMALY-EIGHT-DECISIONS-PLAYER-CONFIRMED-20261112.md)、[六项核心机制](world/SHENGZHI-FINAL-CORE-MECHANICS-SIX-PLAYER-CONFIRMED-20261112.md)。旧V01和旧历史分支只能补充未与这些选项冲突的作者候选。
6. **128任务审计**：[最新逐项统计](HIKARI-SETTING-PROGRESS-REFRESH-20261112.md)；[9项作者稿核查](player/hikari/H-NINE-ASSISTANT-DRAFT-ITEMS-CONSOLIDATED-20261112.md)；[设定验收门槛V1](HIKARI-SETTING-CONSOLIDATION-GATE-V1-20261112.md)。128任务是恢复的**重构目录**，不得声称找回原始逐字128问卷。
7. **作者幕后草案**：[NPC权限及防剧透约定](player/hikari/H-NPC-SPOILER-BOUNDARY.md)要求不主动泄露NPC隐私；作者候选、未定个人技能与未来情节不进入当前玩家已知世界事实。即使文档存于GitHub，也不等于程序已有真正的访问隔离。

**当同一字段的两份“用户确认”看似冲突时：必须先核对具体用户原话、该条问题定义和批准时间，允许同时保留“已知概括”与“未知细节”；无法证实覆盖关系则标记CONFLICT-NEEDS-REVIEW，不静默选其一。**

## 2. 静态结构核对结果

使用GitHub当前审阅分支的UTF-8文档及树目录核验：
- 119项主档Markdown共有**119个`### NN.NN`正式编号小节**（12章），已确认条目数；没有通过本次检查重新验证DOCX文件的内部二进制字节。
- 64项附录索引包含**64个13.01～20.08表格题目行**（8章），只是原索引的状态文字尚停留在11-09。
- 128项恢复工作表包含**128个H-A01～H-K08任务行**（11模块），但旧状态计数不能覆盖新批次。
- 审查 `docs/canon/README.md` 中28个本地Markdown路径，**28/28指向当前树中存在的文件**；其旧首屏“最新入口”排序尚未更新为11-12，需要增加新版首要入口。
- `docs/canon/player/hikari/final/README.md` 原有6个链接中存在**一处真正的相对路径错误**：旧 `../../PROJECT-FINALIZATION-STATUS-20261111.md` 应为 `../../../PROJECT-FINALIZATION-STATUS-20261111.md`；另有 `../` 链接指向实际存在的目录，不是缺失文件。
- 世界最小测试数据 `src-tauri/canon/world.json` 实际只含**圣栀市、时钟观测点、验证组织**，`canonVersion=0.1.0`，时区Asia/Shanghai、`rate=1.0`，**并未加载2025-09-05开场锚点、七区十二校或五人NPC阵容**。这是一条明确的“设定与运行时未同步”工程依赖，不应误称文件审批后APP已经可游玩。

## 3. 历史状态需要被标记为“已被后续覆盖”，而非删除

| 较早资料 | 较早状态文字或潜在误读 | 当前权威处理 |
|---|---|---|
| `docs/canon/PROJECT-FINALIZATION-STATUS-20261111.md` | 附录18–20章24项未回答；提议尽快做可玩切片 | **历史快照**。24项已有明确USER-CONFIRMED，用户目前优先设定收口而非APP；读新版验收门槛 |
| `docs/canon/player/hikari/H-ORIGINAL-119-APPENDIX-64-LATEST-INDEX-20261109.md` | 40已选＋24 OPEN、4处规则不详 | 保留题目与原选项；**64选项已全部确认、4处规则已另补**；不能更改原始选项字母 |
| `docs/canon/player/hikari/H-ORIGINAL-CH01-0101-0110-STATUS-INDEX-20261109.md` | 01.08、01.10完全OPEN，01.07较保守UNKNOWN | **历史审批状态**。以11-11原119正文及11-12Delta为准；01.08概括/具体标签分层，01.10用户真正主线方向已有明确纠正 |
| `recovery/2026-11-06/HIKARI_128_TASKS_STATUS_V02.md` | 旧U/P/A/O/D/V分布、A06/B01/B11等OPEN | 以11-12刷新工作表的**79已确认主题＋32旧方向＋9作者稿＋2剧情保留＋3医疗后置＋3实机验收**替换旧统计，而非改写旧工作表 |
| `docs/canon/player/hikari/final/README.md` | 11-11称当前最新，不提11-12叠加层 | **原始119底稿仍是最新保留Word正文**；但“今日完整可使用Canon”必须先结合11-12Delta叠加层 |
| `docs/canon/player/hikari/H-B-FAMILY-NPC-AND-CALENDAR-BATCH-PROPOSAL-20261112.md` | 家庭8题候选未确认 | 玩家后续“全A”已明确确认；引用相应USER-CONFIRMED文件 |
| `docs/canon/world/SHENGZHI-CITY-EIGHT-DECISIONS-REVIEW-20261112.md` | 城市8题待审 | 后续8/8全部A正式确认 |
| `docs/canon/world/SHENGZHI-ANOMALY-EIGHT-DECISIONS-REVIEW-20261112.md` | 异常8题待审 | 后续8/8全部A正式确认 |
| `docs/canon/world/SHENGZHI-FINAL-CORE-MECHANICS-SIX-REVIEW-20261112.md` | 世界六项待审 | 后续6/6全部A正式确认：**2025-09-05 09:00**等 |
| `docs/canon/world/SHENGZHI-ANOMALY-SYSTEM-V01.md` 与旧 `canon_vnext` | 六分类/A0-A4/12校可能仍标ASSISTANT-DESIGNED | 仅与11-12已批准八项具体重合的内容升级，**旧稿所有其他细节不自动获准** |
| `docs/canon/teams/HIKARI-SQUAD-REMAKE-V04.md` | 详细四人技能名称、招式多属作者新设计 | 用户确认**岗位**及遥双身份/速度潜猎方向；个别技能细节仍是作者候选。光未觉醒能力/武器/正式服装继续STORY-DEFERRED |

## 4. 两类需要区分的“冲突”

### A. 已有后续选择，直接按来源消解
- 01.03出生年：2025年秋19岁＋7月22日 → **2006-07-22（DERIVED）**，不是“原119已写死生日年份”。
- 01.05/12.01/12.02：家乡**汐见市**、父母姓名/职业/2025秋季年龄、家人/光的信仰由后续玩家明确确认补充。
- 精确世界钟：从“2025年9月上旬”升级为**2025-09-05（星期五）09:00**，比旧家庭提案更精确。
- 剧情总纲：11-09玩家澄清的**渐进变化、后期四重融合及其后的生活**为主线核心；原119和旧候选中“可能是支线”的模糊写法不能降低该主线的地位。
- 开场可逆变化与后期四重融合：正式分开记账；后期是否完全可逆**未知**，禁止互相覆盖。

### B. 仍需按独立字段保留细节差异，而不是强行唯一答案
- **01.07与08.01～08.08**：11-11最新原稿有明确开场个体描述，较早索引写UNKNOWN；不以旧审计的UNKNOWN擦除新原文，也不从任意概括自动创造细节。
- **08.09、08.11、08.12**等原文明确“未确认/未知”，即使01.07含概括性表达也**不能替这些独立字段编造精确历史事实**；保留文稿中写出的UNKNOWN。
- **01.08**：文字已包含某些人物倾向，但仍未确定固定量化/角色光谱标签；不把“已有倾向”误判成“已确立具体标签”。
- 未核实的个体医疗指标/身体微参数、具体NPC最初相识过程、当下心理状态均保留UNKNOWN，不能套用真实用户生活细节或常识补造。
- 重要人格、宗教与关系等既定**人物基础事实**不允许NPC/叙述者推断光此刻已发表观点、做过行为或作出承诺。

## 5. 供后续创作/程序读取时使用的“状态层”

`USER-CONFIRMED` → `DERIVED`（可复算，明确推导输入） → `ASSISTANT-DESIGNED`（可修订、作者权限） → `HISTORICAL-TRACE`（不能当当前Canon）／`UNKNOWN` → `STORY-DEFERRED`（要等剧情发生） → `RUNTIME-UNVERIFIED`（不可宣称实机通过）。

特别说明：以上是一组**资料等级标签，不是绝对可信度分数排名**。`UNKNOWN`/ `STORY-DEFERRED` 的个人事实**不是默认值**，而 `RUNTIME-UNVERIFIED` 是程序验收状态。真实使用时要把**事实级、可见性级和审批级**三轴分开，不把程序实现状态当作人物事实。

## 6. 下一步门槛

- 本轮只要在审阅分支建立此决议表、更新 `docs/canon/README.md` 的首屏读取顺序、修正 `final/README.md` 链接并指向Delta，就可以把**创作设定一致性复审标为完成**（不等于玩家已经最终签收）。
- **用户最终签收仍未收到明确的“封版/认可整套设定”**。用户当前“好继续吧”授权继续整理，不应被解释为最终放行APP。
- 后续工程之前仍要确认：NPC秘密不是只靠文档标签隔离，K04玩家/AI权属、K05知识权限及K06旧存档/迁移兼容必须由真实程序/模型测试通过。不能因这里的文字检查宣称成功。

**只修改审阅分支文档/README导航；不改119原Word、用户原稿镜像、main、world.json、数据库、NPC运行时、实际存档及幕后NPC隐情。**
