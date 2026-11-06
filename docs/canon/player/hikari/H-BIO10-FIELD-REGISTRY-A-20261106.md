# BIO10 参数字典 A｜外生殖器主要结构（MJ–MP）

> **重要更正｜2026-11-06｜USER REVIEW REQUIRED：** 用户明确指出未授权助手自行决定模块内容、分类、参数项、选项或角色个人数据。本文是助手提出的**未审核候选草案**；此前“已登记367项”“REFERENCE”仅指草稿中列过的字段及待查证知识类别，**不是玩家批准的目录、医学核证结果或已完成设定**。原有玩家逐项明确批准的P01“软组织体量稍多、轮廓更加圆润”及“有周期性生理功能”的基础方向继续有效；其余任何分类、字段、具体数值与个人特征均不因本文存在而确立。之后先给玩家充分的选择方案并取得决定，再更新正式目录。用户暂不填写的旧P02–P11继续暂停。


2026-11-06｜L5 FIELD REGISTRY｜**登记不代表定稿**。医学参考M可按来源校核；角色独有P未经玩家确定均为OPEN。

来源：ACOG Vulvovaginal Health、NCBI Bookshelf Female External Genitalia、V03参数协议。对应正常成年人个体差异；**不设标准美观排名，也不由结构推断性史或欲望**。

## BIO10.MJ｜大阴唇：外形与软组织（15字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.05.01-P01` | 软组织相对丰满度、外轮廓 | enum+text | P | **CONFIRMED：稍丰满、轮廓更圆润** |
| `BIO10.MJ.002` | 左右外观对称程度 | enum | P | OPEN |
| `BIO10.MJ.003` | 左侧纵向跨度与测量定义 | range+condition | P | OPEN |
| `BIO10.MJ.004` | 右侧纵向跨度与测量定义 | range+condition | P | OPEN |
| `BIO10.MJ.005` | 左侧横向可见宽度与测量定义 | range+condition | P | OPEN |
| `BIO10.MJ.006` | 右侧横向可见宽度与测量定义 | range+condition | P | OPEN |
| `BIO10.MJ.007` | 厚度/突起的定义是否可测 | conditional | M | REFERENCE |
| `BIO10.MJ.008` | 上中下段的丰满度分布 | multi | P | OPEN |
| `BIO10.MJ.009` | 前端向阴阜连接轮廓 | enum+text | P | OPEN |
| `BIO10.MJ.010` | 后端向会阴连接轮廓 | enum+text | P | OPEN |
| `BIO10.MJ.011` | 外侧皮肤和内侧皮肤的组织差别 | reference | M | REFERENCE |
| `BIO10.MJ.012` | 皮下脂肪、结缔组织一般构成 | reference | M | REFERENCE |
| `BIO10.MJ.013` | 坐姿/站姿测量条件差异 | reference | M | REFERENCE |
| `BIO10.MJ.014` | 个体软组织状态变化范围 | conditional | P | OPEN |
| `BIO10.MJ.015` | 精确尺寸是否有足够测量依据 | conditional | P | OPEN |

## BIO10.MI｜小阴唇：轮廓与结构差异（14字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.MI.001` | 小阴唇相对于大阴唇可见关系 | enum+condition | P | OPEN |
| `BIO10.MI.002` | 左右长度关系 | enum | P | OPEN |
| `BIO10.MI.003` | 左侧边缘轮廓特征 | multi | P | OPEN |
| `BIO10.MI.004` | 右侧边缘轮廓特征 | multi | P | OPEN |
| `BIO10.MI.005` | 左右宽度若需定量的测量定义 | reference | M | REFERENCE |
| `BIO10.MI.006` | 左侧可见宽度/范围 | range+condition | P | OPEN |
| `BIO10.MI.007` | 右侧可见宽度/范围 | range+condition | P | OPEN |
| `BIO10.MI.008` | 上段向阴蒂包皮的连接 | reference | M | REFERENCE |
| `BIO10.MI.009` | 后段向前庭及会阴过渡 | reference | M | REFERENCE |
| `BIO10.MI.010` | 边缘自然褶皱与折叠 | multi | P | OPEN |
| `BIO10.MI.011` | 左右自然不对称是否具体锁定 | enum | P | OPEN |
| `BIO10.MI.012` | 不同体位下可见性变化 | conditional | P | OPEN |
| `BIO10.MI.013` | 局部表面组织与皮肤差异 | reference | M | REFERENCE |
| `BIO10.MI.014` | 外观差异与性史无关的知识限制 | reference | M | REFERENCE |

## BIO10.CL｜阴蒂：可见/深部解剖与功能（12字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.CL.001` | 阴蒂头与包皮的基本解剖关系 | reference | M | REFERENCE |
| `BIO10.CL.002` | 阴蒂体与脚等深部结构 | reference | M | REFERENCE |
| `BIO10.CL.003` | 阴蒂头外观个体差异是否具体化 | enum+text | P | OPEN |
| `BIO10.CL.004` | 包皮外形的自然差异方向 | multi | P | OPEN |
| `BIO10.CL.005` | 包皮与可见部分相对位置 | enum+condition | P | OPEN |
| `BIO10.CL.006` | 左右连接的自然差异 | enum | P | OPEN |
| `BIO10.CL.007` | 阴蒂海绵体组织基本构成 | reference | M | REFERENCE |
| `BIO10.CL.008` | 神经分布与敏感性个体差异 | reference | M | REFERENCE |
| `BIO10.CL.009` | 血流与神经调节的一般生理 | reference | M | REFERENCE |
| `BIO10.CL.010` | 结构相关测量定义的局限 | reference | M | REFERENCE |
| `BIO10.CL.011` | 是否设定任何经医学证实的个体结构变异 | conditional | P | OPEN |
| `BIO10.CL.012` | 个体触觉/私人主观反应保持未知 | conditional | P | OPEN |

## BIO10.VT｜外阴前庭、尿道口与阴道口（12字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.VT.001` | 外阴前庭解剖边界 | reference | M | REFERENCE |
| `BIO10.VT.002` | 尿道外口与阴道口的解剖区分 | reference | M | REFERENCE |
| `BIO10.VT.003` | 尿道外口常见位置关系 | reference | M | REFERENCE |
| `BIO10.VT.004` | 阴道口与前庭相邻组织关系 | reference | M | REFERENCE |
| `BIO10.VT.005` | 前庭黏膜组织与普通皮肤区别 | reference | M | REFERENCE |
| `BIO10.VT.006` | 前庭自然色泽个体差异是否锁定 | enum+text | P | OPEN |
| `BIO10.VT.007` | 前庭相对可见区域的体位依赖 | conditional | P | OPEN |
| `BIO10.VT.008` | 阴道入口周围处女膜组织自然变异 | reference | M | REFERENCE |
| `BIO10.VT.009` | 不凭处女膜推断性经历 | reference | M | REFERENCE |
| `BIO10.VT.010` | 是否指定个人开口形态与相对位置 | enum+text | P | OPEN |
| `BIO10.VT.011` | 局部异常及疼痛不默认病理 | reference | M | REFERENCE |
| `BIO10.VT.012` | 生殖与泌尿通道地图一致性 | reference | M | REFERENCE |

## BIO10.GL｜前庭相关腺体与腺口（10字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.GL.001` | 前庭大腺的医学位置与功能 | reference | M | REFERENCE |
| `BIO10.GL.002` | 尿道旁腺的医学位置与功能 | reference | M | REFERENCE |
| `BIO10.GL.003` | 前庭球的基本解剖 | reference | M | REFERENCE |
| `BIO10.GL.004` | 腺口是否能肉眼辨认的限制 | reference | M | REFERENCE |
| `BIO10.GL.005` | 一般腺体分泌与组织微环境 | reference | M | REFERENCE |
| `BIO10.GL.006` | 局部腺体疾病不能由外形断定 | reference | M | REFERENCE |
| `BIO10.GL.007` | 角色是否有经证实腺体解剖变异 | conditional | P | OPEN |
| `BIO10.GL.008` | 角色个人腺体功能异常是否设定 | conditional | P | OPEN |
| `BIO10.GL.009` | 个体腺体相关医疗信息可见性 | conditional | P | OPEN |
| `BIO10.GL.010` | 与尿道和阴道结构避免混同 | reference | M | REFERENCE |

## BIO10.MP｜阴阜与骨盆表面组织（10字段）

| 稳定字段ID | 参数 | 输入类型 | 权属 | 当前状态 |
|---|---|---|---|---|
| `BIO10.MP.001` | 耻骨联合与阴阜的位置关系 | reference | M | REFERENCE |
| `BIO10.MP.002` | 阴阜皮下软组织丰满度方向 | enum+text | P | OPEN |
| `BIO10.MP.003` | 阴阜体表轮廓 | multi | P | OPEN |
| `BIO10.MP.004` | 阴阜与下腹连接线条 | enum+text | P | OPEN |
| `BIO10.MP.005` | 阴阜与大阴唇前端过渡 | enum+text | P | OPEN |
| `BIO10.MP.006` | 阴阜局部脂肪量不从体重反推 | reference | M | REFERENCE |
| `BIO10.MP.007` | 阴阜毛发通常分布区域 | reference | M | REFERENCE |
| `BIO10.MP.008` | 个体自然毛发覆盖边界 | multi | P | OPEN |
| `BIO10.MP.009` | 不同姿势下体表外形观察差异 | reference | M | REFERENCE |
| `BIO10.MP.010` | 与既定纤细X略偏A外形一致性 | conditional | P | OPEN |


## 审核门槛
1. **MJ第一项为用户原话方向，仅相对软组织轮廓**；无任何厘米参数被同意。
2. 若个人量化字段没有测量地标/体位/范围，不得补虚构数字；输入列表示能力，不是数据本身。
3. CL、VT、GL含医学上普遍的组织与功能知识，不能要求用户虚构每一条组织学特征。
4. 全部P=OPEN字段都可由玩家按组多项提交、部分提交或暂缓。
5. 文档仅医学中性设定，不引入色情情节、自动主角行为或可被NPC无条件读取的私密资料。

参考：https://www.acog.org/womens-health/faqs/vulvovaginal-health ; https://www.ncbi.nlm.nih.gov/books/NBK547703/
