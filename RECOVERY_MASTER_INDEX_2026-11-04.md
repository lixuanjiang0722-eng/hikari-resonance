# Hikari Resonance · 2026-11-04 恢复总索引 / Recovery Checkpoint

> **状态：恢复对账文件，不是自动生效的 Canon，也不修改代码、数据库、世界状态或人物。**
>
> 目的：2026-11-02（周一）傍晚至 11-04 的部分聊天不可见之后，基于仍可核验的 GitHub PR/用户当前指示建立**可持续恢复的导航首页**。不能声称还原了缺失聊天的原文。

## 一、首先区分三个不同的计划

1. **全项目待办账**：本分支的 [PROJECT_BACKLOG_LATEST_FIRST.md](PROJECT_BACKLOG_LATEST_FIRST.md)，2026-11-03 原 71 项，后来添加 T-01~08 共 8 项 AI 调校门槛，当前合计**79 项**（11 P0 + 8 H + 9 W + 10 N + 10 M + 12 E + 8 T + 11 R）。各类别的完成状态以明细为准；有些旧状态已被新的 PR 进度超越，**不得直接将其旧 OPEN/DOC 当作今天最新状态**。
2. **白川光 128 项细化任务**：PR #22 的 [canon_vnext/09_HIKARI_HISTORY_AND_128_TASK_INDEX.md](https://github.com/lixuanjiang0722-eng/hikari-resonance/blob/canon/vnext-university-city-and-character-20261103/canon_vnext/09_HIKARI_HISTORY_AND_128_TASK_INDEX.md)，11 个模块 A~K：A8、B12、C18、D14、E16、F10、G10、H10、I10、J12、K8，合计 128，P0=11、P1=91、P2=26。**GitHub 此文件只保留模块+任务ID范围及恢复说明，未保留当时导出的 128 条逐项完整文字**；需要从历史定稿、索引及用户审批结果进一步恢复，不能把新编条目称作原文。
3. **工程/安全路线**：main 及 PR #14–22，和人物创作细化不是同一张清单。开发任务有备份、迁移、运行时 AI 等硬依赖。

这两层待办有交叉，不能直接把79+128当作207个独立不重复任务。

## 二、用户已确认或有明确最新记录的产品方向

- **人类玩家扮演白川光**。AI 可扮演经过批准的 NPC 和有限的世界旁白；不能代写光的想法、决定、台词、同意。角色身份不能倒置。
- Hikari Resonance 是 **GAL-first 的本地优先、持续生活的世界与人物模拟**，不是一个聊天机器人或有好感值的待办软件。
- 世界从早期单校改为**与城市相融合的多院校学园都市**，日常城市生活可与魔法少女体系并存；不能将旧「只有圣栀女子大学」「固定星纱守护系」当作最新定稿。
- 先建白川光人格，再由 AI **提出个性化能力候选**，经过校验/审批/封存；后续发现机制可待定。
- NPC 有独立安排、过去、社会关系、信息局限与记忆；对白要自然、具体、短场景后交还玩家操控权，不能变成机械的抒情格言或替玩家连续行动。
- AI 参数调优作为**上线前内部工作**，普通玩家 UI 不显示 SillyTavern 式调参墙；冻结测试通过的模型/Prompt/世界书版本。
- 私人现实资料、Growth 分析与 NPC 可知事实严格分离；现实练琴/任务不会直接变成关系或成人内容奖励。

## 三、白川光细化进度：不是从零开始

### 确认（用户明确确认／有文档记录）

- 玩家角色：白川光 / Shirakawa Hikari；开局 **19 岁、大学一年级、法国圆号专业**。现实玩家可以提供创作灵感，但光的虚构身体、经历与现实用户并非一一对应。
- 2026-11-03 的 H-C01：**身高 163cm，开局体重 51kg，立绘约7.2头身**。参照 PR #22 [10_HIKARI_HC01_CONFIRMED_HC02_PROPOSED.md](https://github.com/lixuanjiang0722-eng/hikari-resonance/blob/canon/vnext-university-city-and-character-20261103/canon_vnext/10_HIKARI_HC01_CONFIRMED_HC02_PROPOSED.md)。
- H-C02 视觉方向：自然纤细、X 型轮廓略偏 A 型、腰线明显而腹部有轻微自然定义、臀髋相对圆润；**B+B2 中等丰满大腿+相对纤细小腿**；自然腿线。见 [H-C02-body.md](docs/canon/player/hikari/H-C02-body.md)。
- H-C02-C 足部方向：**A／埃及型脚趾顺序（第一趾最长，后续渐短）**。足弓、脚长、鞋码和精确尺寸**未确认**。见 [H-C02-C-foot.md](docs/canon/player/hikari/H-C02-C-foot.md)。
- H-C03 脸部设计：用户选择 **B 平衡女性化改编**，此前脸型方向「C偏B」——柔和椭圆略带心形收束；保留现实参考脸的一部分可辨性，但不按照片机械复刻。**日常不戴眼镜**，特殊造型可选眼镜。见 [design/HIKARI_FACE_DESIGN_B.md](design/HIKARI_FACE_DESIGN_B.md)。
- 近期聊天进一步认可的外观方向：深紫近黑长发、自然层次刘海、标志性呆毛、喜欢白/米白蝴蝶结丝带；默认组合款、自然 C 弧披发、半扎、马尾、轻「进气口」款可自由选；**琴房不必固定扎发**，体育课活动大时才可能更倾向扎起，仍由玩家决定。
- 当前审美反馈：**活泼可爱优先，适量软糯和轻微成年魅力**，不要永久脸红/半眯眼/过度卖萌。两次图片之间取中间值；这仍是 **持续校准中的气质方向**，不是已经锁好的最终脸。

### 提案／未核定，切忌升级成正史

- H-C02 内的肩宽、腰围、臀围、腿长、腿围以及脚部精确数值是建模参考，不是逐个批准的个人身体事实。
- H-C03 的具体眼眉、瞳色（历史报告深棕近黑与近期图例偏紫色不一致）、鼻唇、正侧脸分解及所有五官尺寸，尚未逐项确认。
- H-D 成年生理系统、个人健康/周期等细节没有完成个体创作；不得从现实用户推断。
- 家庭、生日（旧提案7月22日）、宿舍207、旧栞奈/月岛栞奈/琴音、旧魔法少女五人队等均需要新版/历史版本对账；别自动植入起始存档。
- PR #22 候选的7个城市区、12类大学角色、首位 NPC **鹿岛千帆**、具体能力均为 CANDIDATE，并未获用户最终批准。

### 真实断点与下次起点

- 128 项任务工作流当前推进在 **H-C 外观与身体细化**：H-C01 已确认；H-C02 视觉/腿型/脚型部分确认但数字及上半身等仍未锁；H-C03 的面部 B 方向与眼镜已确认，但眼/鼻/唇等提案未审完。**不是所有外观已完成**。
- 下次依 H-C03 未决五官（或按用户选择返回 H-C02 的未决）继续；讨论视觉时提供可辨认的图例，避免一次生成带大量自动填写假设的“设定图”。
- 同时独立维护项目 79 项总账，不把人物设计误当作全项目唯一当前任务。

## 四、工程恢复进度（GitHub 可核实，不能代替本地验证）

- Main: Task001–004.5 foundation and PR #14–18 的角色权属/调校基础、本地存档只读审计相关安全补丁已合并。
- **PR #13**（本分支）：主角权属与历史对账文档、71+8 项总账、H-C02/03 记录，**尚未合并**。
- **PR #19**：基于 PR11 字节一致的旧 0005 + 新增 0006 玩家/NPC 安全持久化，**未合并**。PR 描述称已审计5个真实数据库及完成备份；此处不能亲自验证用户本地环境。
- **PR #21**：基于 #19 的玩家/NPC 预览、DeepSeek Pro 流式回复、权威世界时间和 0007；**未合并**。PR 明确真实模型完整流式测试仍不成功，不可标记为可正式游玩。
- **PR #22**：大学城、NPC、个性化能力、身体、人格与 128 项索引**创作草稿**；**未合并且未导入正式 world.json/NPC数据库**。
- 旧 PR #11/#12 将 AI 视作光以及 0005 分叉；保留历史供兼容审计，**不能直接合并**。
- 原本的真实对话消息暂无法凭 GitHub 反推；GitHub 留存的是部分结果，**不是聊天原文**。

## 五、恢复后执行规则

1. **每完成一次讨论**：记录任务 ID、先前来源/本轮用户确认、日期、状态、确认细节、未决条件；保留撤销/更改历史。
2. **只将用户明确批准的细节标为 CONFIRMED**，候选值明确 CANDIDATE，旧支线标 LEGACY/BRANCH。
3. **设定与实现分开**：未批准内容不进入 `src-tauri/canon/world.json`、SQLite、`approved_npcs.json`、NPC 提示词。
4. **两条工作线并行但不混淆**：人物/世界审定和 Codex 安全修复（PR19→PR21），绝不为推进设定而绕过存档迁移或真实模型测试。
5. **不反复询问确认过的基础事实**。先查本索引、上述文档与 PR 记录，再进入下一条。

## 六、固定导航

- [全项目79项分组总账](PROJECT_BACKLOG_LATEST_FIRST.md)
- [128项人物任务索引（PR22）](https://github.com/lixuanjiang0722-eng/hikari-resonance/blob/canon/vnext-university-city-and-character-20261103/canon_vnext/09_HIKARI_HISTORY_AND_128_TASK_INDEX.md)
- [H-C01定稿/H-C02初版候选（PR22）](https://github.com/lixuanjiang0722-eng/hikari-resonance/blob/canon/vnext-university-city-and-character-20261103/canon_vnext/10_HIKARI_HC01_CONFIRMED_HC02_PROPOSED.md)
- [H-C02方向与腿部](docs/canon/player/hikari/H-C02-body.md)
- [H-C02脚部](docs/canon/player/hikari/H-C02-C-foot.md)
- [H-C03脸型/眼镜/鼻唇候选](design/HIKARI_FACE_DESIGN_B.md)
- [PR22 审核队列](https://github.com/lixuanjiang0722-eng/hikari-resonance/blob/canon/vnext-university-city-and-character-20261103/canon_vnext/05_REVIEW_AND_APPROVAL_QUEUE.md)
- [PR19 SQLite安全层](https://github.com/lixuanjiang0722-eng/hikari-resonance/pull/19)
- [PR21 DeepSeek运行时预览](https://github.com/lixuanjiang0722-eng/hikari-resonance/pull/21)

**唯一关键缺口：**原聊天完整逐字消息、128 项逐项长版文本，以及任何从未保存到版本库/文件的临时决定。不能假装它们已经恢复。


## 七、2026-11-04 新会话接续（已核验）

用户要求：尽可能恢复失联工程聊天并从 H-C03 断点继续，今后每次确定设定时在当轮实时写入 GitHub 并重新读取核验。此流程授权不等于对任何新增五官、能力、NPC设定的批准。

- [重新核验后的会话接续断点](recovery/2026-11-04/CONVERSATION_REJOIN_CHECKPOINT.md)：确认值与候选值、PR19/21的测试关口、恢复缺口与保存政策。
- [128 项逐条任务重构版](recovery/2026-11-04/HIKARI_128_TASKS_RECONSTRUCTED_V01.md)：沿用原 11 模块/128 编号，**标题由现存资料重构，非遗失聊天原文**；不得作为额外用户批准。
- 原79项账本、2026-11-04六份快照及以上已有源文档保持原样；此处仅新增导航，不覆盖历史。

**继续位置：H-C03-B眼眉 → H-C03-C鼻唇 → H-C03-D侧脸；除非用户另选，已确认的 H-C01、H-C02主要方向、H-C03总体B方向均无需重问。**


## 八、H-C03-E 呆毛自然变化型确认（2026-11-04）

用户本轮明确选择上轮选项 **A**：白川光的呆毛采用**自然变化型**——有时自然翘起、有时服帖，会随着发型与动作变化；不固定成永远竖起的同一撮。状态 `CONFIRMED`，仅对这一局部选择生效，不锁定其他未审的头发角度、面部细节或情绪表现。

- [已确认的 H-C03-E 呆毛设定](docs/canon/player/hikari/H-C03-E-hair-ahoge.md)
- 本轮提交只更新设计文档与恢复导航；**不修改运行时代码、SQLite 或 NPC/正史数据库**。
- **继续设计：H-C03-B 眼睛与眉毛。** 已确认部分不再重问。
