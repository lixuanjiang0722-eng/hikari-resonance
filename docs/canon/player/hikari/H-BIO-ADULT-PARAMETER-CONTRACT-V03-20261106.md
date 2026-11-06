# 《光》BIO/AD 参数工作协议 V03 — 可执行的数据字典规则

> **重要更正｜2026-11-06｜USER REVIEW REQUIRED：** 用户明确指出未授权助手自行决定模块内容、分类、参数项、选项或角色个人数据。本文是助手提出的**未审核候选草案**；此前“已登记367项”“REFERENCE”仅指草稿中列过的字段及待查证知识类别，**不是玩家批准的目录、医学核证结果或已完成设定**。原有玩家逐项明确批准的P01“软组织体量稍多、轮廓更加圆润”及“有周期性生理功能”的基础方向继续有效；其余任何分类、字段、具体数值与个人特征均不因本文存在而确立。之后先给玩家充分的选择方案并取得决定，再更新正式目录。用户暂不填写的旧P02–P11继续暂停。


2026-11-06｜WORKING SPEC｜**不修改游戏运行时**

## 与既有设定的关系
- 原始128项主表保留。700项V01只是父级工作分解，V02允许无限下钻。
- 本协议用于把V02落成真实、稳定编号的L5参数。参数登记 **≠ 玩家已批准参数数值**。
- 19岁成年主角白川光，生殖系统基线为正常人体形态差异；P01大阴唇“软组织体量稍多，轮廓更加圆润”已经由玩家选定，其他项目继续未知。
- 人格/关系原型映射C；真人参考不会自动导入光的个人性生理、性心理或医疗资料。
- 世界和NPC仍保有独立性；不生成任何运行时生图、立绘、配音或既成性行为事件。

## 六层结构与身份
L1 领域 BIO/AD → L2 系统 → L3 器官/机制 → L4 一致的维度组 → **L5可独立确认的字段** → L6来源/测量/审批元数据。

统一记录形状：
`id | group | field | input_type | owner | approval_state | value | dependencies | notes | reference`

- `id`：稳定不复用，例如 `BIO10.MJ.001`（大阴唇），后续可插入子编号，但旧编号不改。
- `input_type`：`enum(N)`、`multi`、`bool`、`number`、`range`、`free_text`、`conditional`、`reference`。枚举仅列真实可辨的选项；如需十几种可列十几种，不凑数。
- `owner`：`M`医学通用知识、`P`白川光个人由玩家唯一批准、`W`NPC与世界作者构建、`V`验证。
- `approval_state`：`CONFIRMED`、`PROPOSED`、`OPEN`、`DEFERRED`、`N/A`、`REFERENCE`。默认P字段OPEN；医学M字段REFERENCE。不得用“建议值”替用户选择。
- `value`：只有玩家明确选定才写P的值；复合值要标明子部分，不能未经许可补全。
- `dependencies`：记录器官存在与否、先决条件、与C模块体型/周期的关联。不强制所有参数有数值。

### 连续数值规则
可测量值至少包含`measurement_definition`、`unit`、`position_or_condition`、`value_or_interval`、`uncertainty`、`source`。若没有可信定义，不虚构“标准毫米区间”。形态一般用可观察描述，组织学必须区分通用教材知识与实际个体检查结果。

### 选择工作流
1. 助手批量研究20～60个有意义的字段，编写结构、医学事实、依赖和候选 **只做OPEN/REFERENCE**。
2. 每次提交可按主题组合12～25个真正需要个人判断的字段；医学通用知识可在后台直接完成参考库，不让玩家反复回答基础常识。
3. 玩家逐条选择单选、多选、数值、范围、自定义、或者暂缓；**可以部分提交**。
4. 只将有明确用户答案的字段变为CONFIRMED；其余无默认，设定可以版本覆盖。
5. 对确认项做结构逻辑、场景连续性、隐私权限核验，保留来源和更新日期；程序验收另列。
6. **每批不要求全部做完才能推进**，可以按优先级穿插BIO10→BIO11→AD02→其他模块。
7. 发现新有效参数即加新ID，不更改原700个索引，不把已提案误算成已确认。

### 敏感数据治理
公开或共享的GitHub审阅分支不应成为现实个人的医疗/性隐私资料仓库。只写**架空角色的、用户批准的创作信息**与抽象参考类别；绝不复制现实私密问卷原始结果或可识别的现实个人资料。详细人物私有档与NPC知情/可见事实须隔离。此项目提供医学和心理学的非情色创作参考、亲密界限及关系后果；不作为露骨色情剧情脚本。

## 医学与知识参考
- 美国妇产科医师学会 ACOG：Vulvovaginal Health，https://www.acog.org/womens-health/faqs/vulvovaginal-health
- ACOG：Vaginal Rejuvenation, Labiaplasty, and Other Female Genital Cosmetic Surgery，https://www.acog.org/womens-health/faqs/vaginal-rejuvenation-labiaplasty-and-other-female-genital-cosmetic-surgery
- NCBI Bookshelf：Anatomy, Abdomen and Pelvis: Female External Genitalia（2025-02-15更新），https://www.ncbi.nlm.nih.gov/books/NBK547703/
- Cleveland Clinic：Menstrual Cycle，https://my.clevelandclinic.org/health/articles/10132-menstrual-cycle

这些说明个体形态存在广泛自然变化；不据外形推断性史/性格/欲望，也不能凭外形给临床诊断。引用是知识来源，不代表用户已选择任何私人参数。
