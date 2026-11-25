# 《光》Hikari Resonance｜创作正史与开发进度导航

**最新有效资料导航更新：2026-11-25｜审阅分支｜不改变游戏运行时。**


## 2026-11-25｜继续推进：成年主题连续性设计收口

- [成年主题、关系与奇幻状态连续性设计 V1](HIKARI-MATURE-THEMES-CONTINUITY-SPEC-20261125.md)：DESIGN-READY，既有规则整合及作者实施建议，含10项待开发验证用例。未新增玩家个人事实，非露骨叙事规格，未实装或通过测试。
- 下一批优先完善NPC具体档案与开场地点/日程，按模块交付；不再重复已确认的问卷。整套设定最终签收与程序验收仍未完成。


### 2026-11-25｜NPC人物库V1交付（无剧透）

- 首批20位NPC作者人物卡已建立并回读核验：6位核心人物、4位家人、10位校园/城市人物；20个唯一ID，身份、人格、语言、目标、常态日程、社交关系和知情范围齐备。原有核心设定不变，新细节为作者设计而非用户逐条批准。幕后文件位于 `docs/canon/people/SHENGZHI-NPC-ROSTER-V1-AUTHOR-ONLY-20261125.md`，玩家公共入口不展开人物内容。
- 本轮未导入运行时，也未做实际日程冲突测试；具体位置、教室课表、交通耗时及开场场景待下一批世界空间设计完成后核对。NPC文档的AUTHOR-ONLY标签不代表已经实现程序访问控制。
- 下一批：七区十二校空间结构、公共设施、音乐学院与207宿舍、交通连接、初始场景的可追踪地点ID。继续按完整模块交付，避免重复问卷。


### 2026-11-25｜圣栀空间建设V1交付

- [空间与生活场景说明](world/SHENGZHI-SPATIAL-PACK-V1-20261125.md) ＋ [结构化空间图](world/SHENGZHI-SPATIAL-PACK-V1-20261125.json)：7区12校、71个唯一节点、67条双向交通/步行边、18个音乐学院场景，以及汐见市家乡连接。20位NPC活动锚点全部可达；此为作者设计与静态检查，不等于完整课表或运行时验收。具体交通价格留经济模块。
- 用户说明个人成年主题设定仍有待补充，拟稍后提供新资料；暂记PENDING-USER-SOURCE，不重复问卷，不假定已完成，也不阻塞其他世界模块。收到后按来源及适用范围核对，保留原件。
- 下一批：游戏系统联动规格（时间/课程/出行/经济/物品/健康/记忆/关系/魔法/异常）与NPC周日程调度；之后继续动态剧情和最终签收。未修改APP或实际存档。

## 最新正式读取顺序（优先于下方历史进度段落）

1. **[设定来源决议与冲突审计（2026-11-12）](CANON-SOURCE-RESOLUTION-20261112.md)**：字段来源优先级、旧状态过期表、119/64/128结构核对、运行时尚未同步的证据；今后判断“哪个版本最新”请先看这里。
2. **[玩家可见无剧透正史概览](HIKARI-CANON-SNAPSHOT-PLAYER-PUBLIC-20261112.md)**：主角、家庭、大学城、魔法和主线的现阶段公开设定。
3. [119项最新原始Word/Markdown入口](player/hikari/final/README.md) ＋ [2026-11-12的字段更新叠加层](player/hikari/final/HIKARI-CANON-119-NOV12-DELTA-OVERLAY.md)：原119正文不覆写，后续用户确认高优先。
4. [设定整合验收门槛V1](HIKARI-SETTING-CONSOLIDATION-GATE-V1-20261112.md)：已核对资料与有意留白；**尚待玩家最终签收**，不代表APP已实现。
5. [128项重构任务最新证据对账](HIKARI-SETTING-PROGRESS-REFRESH-20261112.md)：79项已有明确确认的主要事实/规则、32项方向、9项作者稿、2项剧情留白、3项医学后置、3项程序实测；不要把数字误读为119项逐字完成率。

**重要：下文从“2026-11-11｜历史导航”开始，是按时间保留的旧记录。其“待玩家确认／OPEN／只做可玩切片”等状态可能已经被上方新文档覆盖。请不要再把历史段落当作当前待办。NPC幕后人物档不在公共入口展开。**

---

## 2026-11-11｜历史导航（仅供版本追溯）

**更新：2026-11-11｜GitHub审阅分支文档，不直接更改游戏运行时。**

## 最新入口（按阅读顺序）

1. [设定进度、收尾路线与运行时关口](PROJECT-FINALIZATION-STATUS-20261111.md) — 判断哪些已确认、哪些为设计稿、哪些仍阻塞开局。
2. [白川光正式基础设定集（12章119项，Word/Markdown）](player/hikari/final/README.md) — **玩家提供正文优先**，不以历史草案覆盖。
3. [白川光专业正式服＋礼服六套设计方向](player/hikari/final/HIKARI-WARDROBE-FORMAL-SIX-20261111.md) — 三套专业/舞台裤装、三套礼服，方向认可，具体当天穿着和所有权未预设。
4. [通用标志性项圈](player/hikari/final/HIKARI-ACCESSORY-UNIVERSAL-CHOKER-20261111.md) — 只保留统一通用款，按角色自主选择使用。
5. [首个可玩校园场景样例（尚未落地）](STORY-OPENING-SLICE-CANDIDATE-20261111.md) — 栞奈/琴音与持续校园日常，玩家扮演光。
6. [圣栀魔法世界规则草案](world/SHENGZHI-MAGIC-WORLD-RULES-V01.md)及[异常系统草案](world/SHENGZHI-ANOMALY-SYSTEM-V01.md) — **助手提案，非全部正史**。
7. [五人魔法少女小队重制设计](teams/HIKARI-SQUAD-REMAKE-V04.md) — 其他四人职责部分有用户明确决定；光的觉醒能力与服装留白。
8. [玩家当前主线方向](story/HIKARI-MAINLINE-PLAYER-CORRECTION-20261109.md) — 仅方向，故事实际事件和角色行为交由玩家及世界因果。

## 核心原则

- 用户扮演白川光，AI扮演NPC与有限旁白；具体言行、想法、重大决定由玩家控制。见仓库根目录 `PLAYER_IDENTITY.md`。
- 用户明确确认 > 最新119项原始正文 > 早期批准的局部资料 > 助手设计 > 历史候选。**不从设计图随机生成的比例/文案创造新个人事实。**
- 魔法少女初次觉醒与能力未定、未来特殊形态图不属于开局外观正史。
- 原始119项文档、旧草稿和PR历史均保留，必要时可回溯。
- main目前没有把上述审核资料全部导入运行时；工程优先核对 PR #19 → PR #21，不能直接宣称正式可玩。

## 本次不处理的范围

不删除/搬运历史记录，不修改原始Word或现有Markdown正文，不修改main、SQLite、NPC数据库、world.json、应用代码、实际玩家存档。

## 2026-11-12｜设定审核最新进度（用户要求先完成全部设定再开发）

- [扩展设定第18–20章24项已确认选择](player/hikari/H-APPENDIX-CH18-20-24-PLAYER-CONFIRMED-20261112.md)。加上先前13–17章40项，**64/64都有选项记录**；其中个别“待定/自定义”仍须补正文，不能当作全部细节定稿。
- [2026-11-11版128项＋183项对账](HIKARI-LISTS-STATUS-RECONCILED-20261111.md)是当时的历史快照，其中“18–20章24项OPEN”的表述**已被上述后续确认覆盖**。
- 本阶段首先完成全部设定清单与剩余规则审阅，**暂不转入APP合并和运行测试**。先前“优先可玩切片”的建议不是用户当前要求。

## 2026-11-12｜J/K规则与家庭NPC待审批次

- [J/K模块8组规则已获用户明确同意](player/hikari/H-J-K-EIGHT-RULE-GROUPS-PLAYER-CONFIRMED-20261112.md)：事实来源、现实隐私权限、NPC知识隔离、人格推论、外观连续性、2025时间追赶和GitHub版本记录；此为设定规则确认，**不是实机K04-K06测试通过**。
- [家庭NPC＋2025开场日历的8组下一批提案](player/hikari/H-B-FAMILY-NPC-AND-CALENDAR-BATCH-PROPOSAL-20261112.md)：年龄、职业、弟妹性格、家庭基督教生活、光个人初始信仰、家庭联系、世界开场日期与加速安排；**全部仍为ASSISTANT-DESIGNED待用户选择**。

## 2026-11-12｜家庭NPC确认与四项附录待定规则

- [家庭NPC年龄/职业/性格/信仰/联络、2025开场日历8项用户确认](player/hikari/H-B-FAMILY-NPC-AND-CALENDAR-EIGHT-PLAYER-CONFIRMED-20261112.md)。此前8项候选提案已由用户“全A”正式确认；前述候选内具体2x/4x/8x倍率仍**只作示例**。
- [扩展附录13.08、14.04、14.06、14.07四项遗留细则候选](player/hikari/H-APPENDIX-13-14-FOUR-GAPS-REVIEW-PROPOSAL-20261112.md)。此前13～20章64项已经有原选项，但这四处具体规则尚待用户审批；不得由原选项字母推定本次细则已确认。

## 2026-11-12｜附录遗留规则确认与大学城下一批审核

- [第13/14章4项遗留细则确认](player/hikari/H-APPENDIX-13-14-FOUR-GAPS-PLAYER-CONFIRMED-20261112.md)：保留原附录13.08=A、14.04=D、14.06=D、14.07=D，新增玩家明确认可的细化A方案（暂停/撤回、权力差、魔法影响、资料更新），已存并核验。
- [圣栀大学城7区12校等8项待审选择](world/SHENGZHI-CITY-EIGHT-DECISIONS-REVIEW-20261112.md)：**尚为候选**，不随文档生成自动视为玩家确认。

## 2026-11-12｜大学城8项已确认，异常系统下一批待审

- [圣栀市七区、十二高校、气候交通与生活/魔法节奏8项用户正式确认](world/SHENGZHI-CITY-EIGHT-DECISIONS-PLAYER-CONFIRMED-20261112.md) — 用户答复“全部A”，已经保存回读。此前 `SHENGZHI-CITY-EIGHT-DECISIONS-REVIEW-20261112.md` 的“尚为候选”仅适用于历史审批时点。
- [异常/黯潮/隐秘势力8项下一批提案](world/SHENGZHI-ANOMALY-EIGHT-DECISIONS-REVIEW-20261112.md) — 当前**等待玩家审批**，不得自动当成USER-CONFIRMED。

## 2026-11-12｜最新设定List对账及最后一批核心机制

- [新版128项人物细化＋183项设定表进度/差异对账](HIKARI-SETTING-PROGRESS-REFRESH-20261112.md)：旧U28＋本轮批次新增UC51＝**79个ID已有玩家明确确认的主要事实或主题规则**；另P32、A9、剧情留白O2、可自愿后置D3、程序实测V3。确认主题不等于所有个人精确值或代码已完成。
- [异常六大类及黯潮等8组USER-CONFIRMED](world/SHENGZHI-ANOMALY-EIGHT-DECISIONS-PLAYER-CONFIRMED-20261112.md)：此前待审提案已经获得用户“ A ”确认，不能仍称全部未定。
- [最后6项高影响世界机制待审草案](world/SHENGZHI-FINAL-CORE-MECHANICS-SIX-REVIEW-20261112.md)：时间锚点/阶段加速/魔法代价/组织协调/觉醒定稿时机/未来四重融合关系。**仅候选，待玩家答复**。

## 2026-11-12｜最终六项世界机制已获确认与119主档对账入口

- [玩家可见、无NPC秘密剧透的最新设定整合入口](HIKARI-CANON-SNAPSHOT-PLAYER-PUBLIC-20261112.md) — 推荐从此页进入各项USER-CONFIRMED正史方向、来源与合法留白。
- [世界六项核心机制USER-CONFIRMED](world/SHENGZHI-FINAL-CORE-MECHANICS-SIX-PLAYER-CONFIRMED-20261112.md) — 用户回复“全A”，锁定2025-09-05 09:00、阶段性加速、个人魔法代价、松散组织、剧情触发生成光的能力、未来四重融合另立规则；原6项提案中的“尚待审批”现为历史状态。
- [119人物主档2026-11-12增量旁侧覆盖与差异核对](player/hikari/final/HIKARI-CANON-119-NOV12-DELTA-OVERLAY.md) — 保留用户原Word/Markdown，不自动改写或擦除较新个人文字；明确哪些是更晚确认、派生值、冲突和剧情留白。

## 2026-11-12｜设定最后一轮整理（现在的优先入口）

- **[创作设定整合验收门槛V1](HIKARI-SETTING-CONSOLIDATION-GATE-V1-20261112.md)**：说明哪些已由玩家确认、哪些是作者候选、哪些属于合理UNKNOWN/剧情留白、哪些只能在未来APP实测；**REVIEW-READY，尚未取得用户最终封版签收**。
- [128任务中旧标A的9项工作稿统一收口](player/hikari/H-NINE-ASSISTANT-DRAFT-ITEMS-CONSOLIDATED-20261112.md)：原有H-H02～H-H10日常社交设计不再重复问用户；不升级为逐项USER-CONFIRMED。
- [七区十二校的日常世界与时钟连续性作者稿](world/SHENGZHI-DAILY-WORLD-CONTINUITY-AUTHOR-WORKING-20261112.md)：保护2025-09-05 09:00开场、真实通勤、NPC独立日程和玩家光的自主操作权；**细化规则属ASSISTANT-DESIGNED而非用户审批**。
- **NPC幕后社交档**已在 `docs/canon/people/` 单独标注 `AUTHOR-ONLY`；常规玩家入口不展示内部人物隐情与未揭示剧情，勿把候选人物自动当作正式已相遇NPC。
- 上文2026-11-11的“先做可玩切片/工程PR”属于历史建议，已由用户“先完成全部创作设定”的明确指示覆盖；**本阶段没有改APP或测试K04–K06**。
