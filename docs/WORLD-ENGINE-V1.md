# World Engine V1

## 可玩流程

在「游戏存档」创建或继续游戏。开场是 2025-09-05 09:00、Asia/Shanghai 的学院正门。每次移动只沿一条相邻边，采用 11 月 25 日空间包允许区间的中间分钟数。校园切片包含报到大厅、教学楼、图书馆、琴房、食堂、学生活动中心和宿舍。移动按抵达时的开放时间检查。「规划校园路线」可查看当前可徒步到达的目的地、沿途站点和总用时。路线按每段预计抵达时刻检查开放、门禁及待决事件。选择目的地只用于预览，点击下一段才会执行一次移动。宿舍楼节点兼作公区办事入口，入住后才可进入居住区。

玩家可查看环境、等待、移动、报到、入住、休息、用餐和练琴。报到是入住的前置条件，其他校园探索可以先进行。入住事务才发放 207 钥匙。用餐按开局价格范围内的 V1 默认价 15 SGY 结算。练琴使用 45 分钟的免费登记练习，需要报到、携带圆号并处于开放时段。独立订房、身体状态和技能成长属于后续功能。「圆号练习」从当前存档已提交的练习事件读取累计次数、总时长和最近 30 次记录，按存档当地时间显示。

游戏时间由各档的已持久化时刻推进，年龄按该档当地生日计算。现实时间只用于保存元数据和单独展示。待决事件阻拦任何越界的计时行动，玩家可选择等待 30 分钟、2 小时或 24 小时。等待会精确停在更早的待决定时刻，界面显示实际耗时。到达待决定时刻后，查看环境仍可用。V1 提供持久化队列和暂停规则，尚无自动排程或通用选择结算器，也未启用动态追赶。「学业计划」按存档当地日期显示下一节拟定课程和每周课表。常规教学期取自 11 月 25 日开局配置，旧档从自身已保存的课程读取。查看课表不会产生选课、出勤或推进时间。生活费按下文规则结算。世界不会替玩家执行行动、对话或安排见面。

## 迁移与事务

`hikari-game-saves.sqlite3` 追加 `0002_world_actions.sql`。原 `0001_game_saves.sql` 校验和保留。

| 表 | 变更 |
| --- | --- |
| game_saves | 识别公开人物 V2 的受支持旧档从格式 1 升为 2 |
| game_state | 追加状态修订号，保留原时刻、位置、余额 |
| game_plans | 追加实际完成时刻 |
| game_pending_events | 按档保存待决定事件及到期时间 |
| game_events | 追加请求内容、开始时刻、事件标签与费用 |

Rust 在同一写事务中验证活动档、版本、修订号、前置条件、费用和时间边界，再保存时钟、位置、余额、待办、库存及事件。相同存档与请求 ID 重放返回既有成功。同键不同请求和不同键的陈旧修订被拒绝。任何写入失败都会回滚。事件日志显示最新 40 条，数据库保留全部事件。

## 工程整合

PR #23 的人物资料基于 main，PR #24 以 #23 为基底。两者的 Frontend Contracts CI 均通过。World Engine PR 以 #24 分支为基底。

Calendar 导航、命令和数据层在独立分支 `test/world-engine-calendar-integration` 演练。Calendar 副本采用追加的 `0008_reality_calendar.sql`，发布过的 Settings 0004 和此前 SQL 文件逐字保留。新游戏库与现实 Calendar 的迁移链各自独立。已应用实验 Calendar 0004 的库遇到校验和冲突会安全拒绝，测试确认其迁移历史保持原样。若未来需接收该谱系，应先做只读检查和一致性备份，再从原库副本向新库作显式导入验证。正式发布 Calendar 前还需核对届时的迁移编号。

## 验证

- 功能分支 48 项前端测试、TypeScript 检查、生产构建、37 项 Rust 测试通过。
- Calendar 合练分支 55 项前端测试、TypeScript 检查、生产构建、47 项 Rust 测试通过。
- Rust 覆盖地点与开放时段约束、并发去重、扣款、入住前钥匙保护、事务回滚、跨午夜与月界、生日、边界暂停、档间隔离及从 V1 升级。
- Windows Tauri 隔离预览从正门 09:00 出发，09:21 完成报到，09:40 到宿舍楼。入住前楼梯锁定，09:50 入住后取得一把钥匙，09:55 抵达 207。完整退出再启动后仍在 207，持有原钥匙和事件日志。点击等待后推进到 10:25。

## 月度生活费

存档中的开局计划从 2025 年 10 月 1 日起，每月 1 日发放 1800 SGY。玩家行动推进游戏时间跨过该日零点时，Rust 按该存档的时区结算。开局余额仍为 2400 SGY。浏览页面、重启和现实时间流逝均不触发到账。已有存档从下一次未来跨月开始结算，先前已经走过的日期不补发。

新档库追加迁移 0003，为事件日志增加入账金额。每档每月使用独立的到账事件 ID。到账事件、余额和触发行动一起提交。行动失败会回滚整笔事务。游戏界面在「最近事件」显示到账时间与金额。

## 207 宿舍探索

完成报到与入住后，进入宿舍二层可用方向键或 WASD 操控光。走近楼梯、公告栏、207 房门或人物后按 F 互动，也可使用屏幕上的方向和互动按钮。房间内的格子移动用于可视探索。过门换场和相遇沿用世界引擎的移动及事件事务。

栞奈是光已分配的舍友。首次相遇为本切片编写的可选校园场景，原型把场景开放时间定为游戏当地 09:00 至 21:00。玩家选定一句回应后，存档才记录实际见面和所选对白。该记录可回看，重试或重载不会重复触发。

## 校园步行测试版

校园正门连到报到大厅、主教学楼、琴房楼、食堂和学生活动中心。图书馆经主教学楼进入，宿舍经食堂前往，入住后可上二层进入 207。各场景可用方向键或 WASD 移动，靠近门、柜台或告示后按 F。行动菜单与路线仍可展开。返程时从来路对应的门口进入地图，重新打开存档时从该地点的默认格出发。

场景布置是测试用视觉布局。跨地点、报到、入住、用餐和练琴使用原有 Rust 行动报价与存档事务。格内移动和阅读现场说明不耗游戏时间。没有新增迁移或持久化字段。

### 开学指引和行走像素图

开学指引从存档未完成的报到、入住待办读取下一步。跨地点指引用 Rust 返回的开放路线，场景内用地面点标出绕过障碍的步行线路。可关闭指引。指引与行走动画只改变展示，按 F 才提交行动。

白川光四方向像素图由内置 ImageGen 生成，原稿以透明图集保存。运行版使用 256×256 的缩放图集，服装是本次测试的视觉选择。

<details>
<summary>像素图生成提示词</summary>

Asset type: original top-down 2D JRPG controllable player sprite sheet for Hikari Resonance, stylized concept. Generate one square image on genuinely TRANSPARENT background (true alpha). Exact uniform 4 columns by 4 rows, equal square cells, strictly centered per cell at x,y of 12.5%,37.5%,62.5%,87.5%. Every cell depicts the same full-body original 18-year-old college music student Shirakawa Hikari with very dark violet long hair and purple-gray eyes. Relaxed ivory cardigan, muted lavender skirt over dark leggings, sensible brown shoes, everyday campus outfit for this playtest. Chibi 16-bit pixel art with neat clustered pixels, strong silhouette legible at 36x36 display, slight overhead camera, no equipment. Row 1 front facing downscreen, row 2 facing left, row 3 facing right, row 4 back facing upscreen. Each row, column 1 resting, column 2 left foot forward, column 3 passing, column 4 right foot forward. Maintain registration, head height, sizes and matching grounding per cell. Use about two thirds of each cell height and never touch or overlap cell edges. No floor shadows, outlines outside characters, grids, labels, borders, extra sprites, watermarks or backgrounds. Render directly as a clean production sprite sheet, preserve transparency between every frame.

</details>

### 正门广场美术

正门广场使用内置 ImageGen 生成的透明场景图集。喷泉、花坛、建筑入口和校门按可走动地图摆放，原有门口及碰撞规则沿用。喷泉旁可按 F 查看环境，查看不会写入存档。运行版使用 256×256 的缩放图集。

<details>
<summary>广场素材生成提示词</summary>

Create an original transparent RGBA PNG game props atlas for Hikari Resonance, a 2D pixel-art JRPG about a music college. EXACT 2 BY 2 equal-cell grid on a SQUARE canvas. True alpha, no background of any kind. One isolated prop per quadrant, large enough to fill about 82 percent of its cell and visually centered strictly inside its own quadrant, clear gaps between quadrants. Slight overhead oblique camera matching a top-down portable-console JRPG with relaxed early autumn campus atmosphere. Top-left: broad oval stone plaza fountain, pale warm stone masonry basin, muted turquoise water, small central tier with pixel glints and a modest rising jet, isolated. Top-right: a compact rectangular ornamental landscaped bed with two lush dark sage-green shade trees and a patch of cream and dusty mauve flowers framed by a clean low stone border, isolated. Bottom-left: an isolated two-column university building entrance porch facing the viewer, with shallow bronze awning and timber double doors in a limestone arch, understated Georgian music college design, no signs or surroundings. Bottom-right: an isolated formal wrought-iron campus gate with two limestone pillars and graceful bronze accents, front view from the same slightly elevated angle, no lettering. Muted sage, dusty violet, slate teal, and warm ivory stone. Carefully placed crisp pixel clusters, rich shadows, small readable silhouettes, consistent lighting and perspective. No scene floor beyond the subject footprints, no characters, no text, no watermark, no frame lines, no grid marks. Do not mix or overlap quadrants.

</details>

### 报到与入住柜台

靠近报到大厅或宿舍服务台按 F，步行地图切换到柜台场景。行动菜单也打开同一场景。柜台显示后端当前报价或受限原因，只有确认按钮才提交行动。成功反馈来自存档待办和物品列表，关闭场景回到原本所在地图格。无需数据库迁移。

两处背景使用内置 ImageGen 生成，运行版为缩放后的双场景图集。

<details>
<summary>柜台背景生成提示词</summary>

Create one SQUARE color illustration atlas arranged as EXACT TWO stacked panoramic panels, upper half precisely rows 0%–50%, lower half 50%–100%. No frames, no borders, no gutters, no characters, no text, no legible lettering. Original 2D JRPG / visual novel environment art for Hikari Resonance, muted dusk-lavender shadows, slate teal highlights, aged warm ivory, subtle crisp pixel-painted texture like detailed original indie pixel scene art, soft September morning window light. TOP HALF: facing the welcoming freshman registration counter of a collegiate conservatory, aged brass rail, high arched windows and light cream wall, two open ledger books and blank card stand on counter, glimpses of a columned hall. BOTTOM HALF: facing a smaller intimate second location, student residence service counter, wood and plum tones, tidy grid of wood key cubbies in the background, small softly glowing lamp, papers and simple leafy pot. Both eye-level viewpoints with the counter occupying lower third of each panel, beautiful depth, material texture, atmospheric shadows, clearly distinct settings. Each half stands alone as a full-bleed wide game backdrop. Keep every detail strictly within its own half, no objects crossing the exact center dividing line.

</details>

### 207 初遇场景画面

玩家走进 207 后仍先自由探索。靠近栞奈按 F 才从步行地图切换到寝室背景和对话选项。选择回应前可以离开画面，返回时保留角色在地图上的位置。选项提交和回看沿用已有的初遇事件，未新增存档字段。

寝室背景使用内置 ImageGen 生成，运行版为缩放后的 960×540 场景图。

<details>
<summary>207 背景生成提示词</summary>

Create an original full-bleed wide 16:9 background for the Room 207 first meeting in Hikari Resonance, a 2D JRPG and visual novel about starting at a music conservatory. One coherent game background rather than a collage. Eye-level view from just inside a modest two-person student dorm, facing a large window with pale soft September overcast afternoon light. Simple beds and desks, wooden wardrobes, clean warm wood, gently worn cream walls, subdued lavender fabric and a small plum-colored luggage case safely set beside the window. An open walking aisle leads towards the window. Faint campus trees outside, without any readable details. Same original carefully pixel-painted illustrated style as a warm indie JRPG, rich shadow and visual depth, lavender, walnut, warm ivory, sage accents. Soft light, quiet welcoming everyday atmosphere. The scene is meant to sit above a separate readable dialogue panel. Include no people, no portraits, no text, no writing, no character-specific personal details, no magical objects, no watermark, no frame or interface elements.

</details>

### 宿舍的分层地图

[宿舍二层](../src/data/dorm-maps/floor2.tmj)和 [207 宿舍](../src/data/dorm-maps/room207.tmj)是可用 Tiled 编辑的地图源文件。地面、家具、前景、碰撞、出生点、交互点和灯光分别编辑。出生点可以按来路指定，退出 207 后留在房门口附近。桌椅、衣柜和角色按脚底位置决定遮挡，前景门框和局部光照独立绘制。栞奈地图小人的配色是试玩美术。

地图的数据只决定位置和视觉。按 F 后由现有所在地点和后端行动报价来决定能否换场或触发初遇。角色对白、世界时间、钥匙和 SQLite 存档沿用现有规则。
