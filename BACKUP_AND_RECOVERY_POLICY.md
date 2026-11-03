# Hikari Resonance · 备份与断点恢复规则（2026-11-04）

**用户要求：持续保留项目进度，避免聊天记录不可见时被迫从零开始。**
本规则应用于本项目的后续对话和 GitHub 修改。**不能后台自动读取新聊天，也不能保证每条未归档的消息不丢失。** 每轮确认后立即在当轮操作可追溯存档；生成/提交失败必须明示，绝不说“已备份”而未验证。

## 备份触发点（人机共同执行）
1. **每次用户确认/修改/撤销人物设定**：写入对应文件并记录任务ID、日期、状态（CONFIRMED / PROPOSED / LEGACY / UNRESOLVED）、变更前后差异、用户明确授权范围。发型、面孔、身高、体型、人物身份等都要分开确认与追踪。
2. **每次推进任务**：更新主任务清单（状态/完成证据/下一步），必要时标注依赖和被阻塞原因。已确认的事实不再重复问。
3. **每次形成新的设计阶段或长篇讨论**：更新 `RECOVERY_MASTER_INDEX_2026-11-04.md` 的断点、最新成果及文档链接，并建立新日期的 checkpoint 文件；不要仅依赖聊天窗口的历史。
4. **代码改动**：在独立分支小步提交，PR 审核后合并；数据库迁移不得覆写已应用的文件，应用本地存档前必须做独立、可验证备份；私钥/隐私不能写入 GitHub。
5. **每次宣布已备份前**：从目标分支重新 fetch 新文件，验证路径、关键内容和可访问性；最后给用户真实的 GitHub 文件地址及未覆盖项目。
6. **会话结束或切到别的任务时**：在最后一条有用消息中给“当前任务ID｜已确认｜仍未确认｜下次从哪里继续｜备份路径”。只限当轮可完成的操作，**不承诺无人交互时持续备份**。

## 三层存储设计
- **工作账**（可编辑）：`PROJECT_BACKLOG_LATEST_FIRST.md`、各分支版本化的Canon/审议记录和 `RECOVERY_MASTER_INDEX_2026-11-04.md`。
- **带日期的快照**（尽量不覆盖）：`backups/YYYY-MM-DD/`，保存阶段性关键文档原文副本和清单。新快照新路径，避免单一最新文件覆盖历史。
- **Git 版本历史**：每次确认后的 commit/PR，保留旧版本；不随意 squash/force push/删除留存分支。

以上是**GitHub 文档/代码备份**，并不是 ChatGPT 对话全量记录备份，也不是用户本地 D 盘的 SQLite、图片、私钥或未提交 Codex 工作区的备份。任何本地数据需在有权限的本机 Codex 中用原始文件校验、冷备份或 SQLite backup API 处理。此处不得假装已经执行本机备份。

## 已知恢复入口
- [2026-11-04 恢复总索引](RECOVERY_MASTER_INDEX_2026-11-04.md)
- [项目总任务账](PROJECT_BACKLOG_LATEST_FIRST.md) — 71 项底账 + T-01..T-08，概念覆盖 79 条；状态应随 PR 更新。
- [128 项人物任务索引（历史分支）](https://github.com/lixuanjiang0722-eng/hikari-resonance/blob/canon/vnext-university-city-and-character-20261103/canon_vnext/09_HIKARI_HISTORY_AND_128_TASK_INDEX.md)
- [2026-11-04 文件快照清单](backups/2026-11-04/MANIFEST.md)

## 隐私/正史防护
- 不保存真实聊天全文或未授权私密资料到项目仓库。
- 玩家控制白川光；AI 只扮演已批准的 NPC/受约束的旁白；不用创作提案替代用户决定。
- 用户明确确认 > 审批后 Canon > 有来源的旧稿 > 助手提议；不把候选数字标为确认。
- 文档备份不代表运行时代码、人物库或世界存档自动改变。

## 恢复清单模板
```text
Date:
Current task ID:
User-confirmed decisions:
Candidate/open questions:
Source files and commit/PR:
Runtime/save modified? (yes/no + tested evidence)
Next exact task:
Backup verified? (refetched exact path + key checks)
```
