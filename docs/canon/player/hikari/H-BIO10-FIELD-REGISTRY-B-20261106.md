# BIO10 参数字典 B｜体表、支持组织、状态与医学一致性（SK–HX）

> **重要更正｜2026-11-06｜USER REVIEW REQUIRED：** 用户明确指出未授权助手自行决定模块内容、分类、参数项、选项或角色个人数据。本文是助手提出的**未审核候选草案**；此前“已登记367项”“REFERENCE”仅指草稿中列过的字段及待查证知识类别，**不是玩家批准的目录、医学核证结果或已完成设定**。原有玩家逐项明确批准的P01“软组织体量稍多、轮廓更加圆润”及“有周期性生理功能”的基础方向继续有效；其余任何分类、字段、具体数值与个人特征均不因本文存在而确立。之后先给玩家充分的选择方案并取得决定，再更新正式目录。用户暂不填写的旧P02–P11继续暂停。


2026-11-06｜L5 FIELD REGISTRY｜**医学参考和白川光专属参数严格分离**。除另有确认资料外，全部P=OPEN；M=REFERENCE。来自ACOG/NCBI等医学解剖知识；不把普通人类组织特征当独立个人癖好。

## BIO10.SK｜皮肤、黏膜、色素与表面状态（12字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.SK.001` | 外侧皮肤层次与屏障功能 | reference | M | REFERENCE |
| `BIO10.SK.002` | 内侧皮肤/黏膜区域区别 | reference | M | REFERENCE |
| `BIO10.SK.003` | 正常表皮褶皱与纹理存在性 | reference | M | REFERENCE |
| `BIO10.SK.004` | 个人皮肤整体色泽与附近肤色关系 | multi | P | OPEN |
| `BIO10.SK.005` | 左右色素差异是否设定 | enum | P | OPEN |
| `BIO10.SK.006` | 上中下区域色泽分布 | multi | P | OPEN |
| `BIO10.SK.007` | 温度和摩擦导致暂时变化的机制 | reference | M | REFERENCE |
| `BIO10.SK.008` | 皮脂与汗腺常见分布 | reference | M | REFERENCE |
| `BIO10.SK.009` | 个体皮肤干燥/易刺激特质是否设定 | conditional | P | OPEN |
| `BIO10.SK.010` | 皮肤病症不由色泽推断 | reference | M | REFERENCE |
| `BIO10.SK.011` | 具体肤纹不可凭示意图编毫米值 | reference | M | REFERENCE |
| `BIO10.SK.012` | 角色个人色素变化时间线 | conditional | P | OPEN |

## BIO10.HR｜体毛、毛囊与日常护理（10字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.HR.001` | 阴阜/大阴唇外侧毛发基本分布 | reference | M | REFERENCE |
| `BIO10.HR.002` | 体毛总体密度的个体方向 | enum+text | P | OPEN |
| `BIO10.HR.003` | 左右毛发密度差异 | enum | P | OPEN |
| `BIO10.HR.004` | 体毛自然颜色与头发色差 | enum+text | P | OPEN |
| `BIO10.HR.005` | 体毛粗细和弯曲程度 | multi | P | OPEN |
| `BIO10.HR.006` | 覆盖范围的正常个体差异 | multi | P | OPEN |
| `BIO10.HR.007` | 毛囊和皮肤摩擦关系 | reference | M | REFERENCE |
| `BIO10.HR.008` | 修剪行为与天然毛发基线分开 | reference | M | REFERENCE |
| `BIO10.HR.009` | 具体护理行为须玩家实际选择 | conditional | P | OPEN |
| `BIO10.HR.010` | 不强加去毛或护理行为习惯 | reference | M | REFERENCE |

## BIO10.PN｜会阴与盆底相邻关系（10字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.PN.001` | 会阴解剖边界和邻近组织 | reference | M | REFERENCE |
| `BIO10.PN.002` | 会阴体与盆底软组织基础 | reference | M | REFERENCE |
| `BIO10.PN.003` | 肌群与支持组织功能 | reference | M | REFERENCE |
| `BIO10.PN.004` | 会阴体表轮廓的个人化是否需要 | conditional | P | OPEN |
| `BIO10.PN.005` | 外阴后端到会阴的连接形态 | enum+text | P | OPEN |
| `BIO10.PN.006` | 正常左右自然对称及偏差 | enum | P | OPEN |
| `BIO10.PN.007` | 盆底支持与排尿排便独立 | reference | M | REFERENCE |
| `BIO10.PN.008` | 局部伤病或瘢痕不自动设定 | reference | M | REFERENCE |
| `BIO10.PN.009` | 日常坐姿对局部压力分布影响 | reference | M | REFERENCE |
| `BIO10.PN.010` | 盆底肌功能临床数据默认未知 | conditional | P | OPEN |

## BIO10.NV｜神经血管与生理功能（10字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.NV.001` | 阴部神经及分支的一般解剖 | reference | M | REFERENCE |
| `BIO10.NV.002` | 一般体表触觉和温度感觉传入 | reference | M | REFERENCE |
| `BIO10.NV.003` | 局部动脉与静脉循环原理 | reference | M | REFERENCE |
| `BIO10.NV.004` | 组织血流受自主神经调节 | reference | M | REFERENCE |
| `BIO10.NV.005` | 体表保护与组织缓冲功能 | reference | M | REFERENCE |
| `BIO10.NV.006` | 摩擦与压力造成暂时变化的正常机制 | reference | M | REFERENCE |
| `BIO10.NV.007` | 不能由解剖外观推断敏感度 | reference | M | REFERENCE |
| `BIO10.NV.008` | 主角个体感觉偏好不可自动赋值 | conditional | P | OPEN |
| `BIO10.NV.009` | 疼痛/不适叙事需要客观前提 | conditional | P | OPEN |
| `BIO10.NV.010` | 医学检查与隐私同意单独管理 | reference | M | REFERENCE |

## BIO10.DY｜体位、日常连续性和相邻结构关系（12字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.DY.001` | 站立/坐姿下软组织外观可变性 | reference | M | REFERENCE |
| `BIO10.DY.002` | 衣物接触下外部组织形态差异 | reference | M | REFERENCE |
| `BIO10.DY.003` | 个体体位相关外形差异是否写档 | conditional | P | OPEN |
| `BIO10.DY.004` | 左右变化的动态连续性 | conditional | P | OPEN |
| `BIO10.DY.005` | 环境温度与皮肤反应一般机制 | reference | M | REFERENCE |
| `BIO10.DY.006` | 身体年龄变化与组织状态一般联系 | reference | M | REFERENCE |
| `BIO10.DY.007` | 周期对局部组织状态影响的非决定性 | reference | M | REFERENCE |
| `BIO10.DY.008` | 不把生理变化自动映射情绪 | reference | M | REFERENCE |
| `BIO10.DY.009` | 已有MJ/MI/CL/VT个人选择交叉核验 | conditional | P | OPEN |
| `BIO10.DY.010` | 不将暂时姿态误记成固定尺寸 | reference | M | REFERENCE |
| `BIO10.DY.011` | 时间、体位、温湿度元数据方案 | reference | M | REFERENCE |
| `BIO10.DY.012` | 私密信息对NPC可见性隔离 | reference | M | REFERENCE |

## BIO10.HX｜医学正常变异、权限与资料质量（12字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.HX.001` | 一般正常形态变异参考证据 | reference | M | REFERENCE |
| `BIO10.HX.002` | 无单一理想外形/尺寸的证据 | reference | M | REFERENCE |
| `BIO10.HX.003` | 相邻结构名称一致性检查 | reference | M | REFERENCE |
| `BIO10.HX.004` | 异常疼痛瘙痒肿胀的医学区别 | reference | M | REFERENCE |
| `BIO10.HX.005` | 不以外貌判定性经历/处女状态 | reference | M | REFERENCE |
| `BIO10.HX.006` | 不以组织形态推断性倾向或人格 | reference | M | REFERENCE |
| `BIO10.HX.007` | 个人医疗诊断是否设定需玩家审 | conditional | P | OPEN |
| `BIO10.HX.008` | 医疗记录来源/时间标记 | conditional | P | OPEN |
| `BIO10.HX.009` | 既有照片和角色信息隔离 | reference | M | REFERENCE |
| `BIO10.HX.010` | 用户撤回或调整个体参数规则 | reference | M | REFERENCE |
| `BIO10.HX.011` | NPC只能基于真实已知事实交流 | reference | M | REFERENCE |
| `BIO10.HX.012` | 与BIO11生殖周期的相互引用 | reference | M | REFERENCE |


## 与BIO10 A册和旧P02–P11的兼容
- A/B册不重置已确认的BIO10.05.01-P01。
- 旧十题候选处于SUPERSEDED DRAFT，相关概念已经分散为更细、稳定ID的参数。旧题目没有自动填入新表。
- M字段用于科学资料汇编，不是玩家每项必须选择的内容；P字段在用户未给出具体值前始终OPEN。
- 医学来源：https://www.acog.org/womens-health/faqs/vulvovaginal-health ; https://www.ncbi.nlm.nih.gov/books/NBK547703/ 。研究性、非情色、非诊断。
