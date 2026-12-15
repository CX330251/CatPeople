# catPeople 设计文档

| 文档 | 内容 |
|---|---|
| [01-interaction-items-decor.md](01-interaction-items-decor.md) | 交互区状态模型、商品消耗、装饰系统（含猫舍装饰区修正） |
| [02-art-asset-pipeline.md](02-art-asset-pipeline.md) | 美术资源独立化：目录结构、manifest、art.js、占位与替换流程 |
| [mockup-interaction-decor.png](mockup-interaction-decor.png) | 交互区 / 猫舍装饰页 视觉稿 |

## 一页速览

**现状**：玩法主干（棋盘 → 订单 → 金币/信用 → 商店/猫舍）已闭环；
但「养成」这一半是空壳——商品买完烂在背包、交互按钮只弹 toast、装饰 tab 逻辑错位。

**第一优先**：给金币造第二个出口，让 `inventory` 真正被消费。

```
订单产金币 → 买消耗品 → 喂猫/玩耍 → 猫状态好 → 产爱心
                                              ↓
    效率提升 ← 装饰加成 ← 猫舍购买装饰 ← ─ ─ ─ ┘
```

**三条新原则**
1. **爱心独立计价**：装饰用爱心买，不动金币和信用分的原有定位（金币已通胀）。
2. **消耗品无限供应，永久品限量**：消耗品是循环资源，售罄会让循环死掉。
3. **美术资源与逻辑解耦**：逻辑层只认 ID，路径/尺寸/格式全在 manifest。

**猫舍装饰页修正**：第二个 tab 从「展示已购」改为「**购买装饰**」，分地板/墙面/玩具三个凹槽，爱心计价，同凹槽只能装 1 件、可随时更换。

**美术占位策略**：`assets/` 目录与 manifest 现在就建，所有资源先指向 `icons.js` 的内联 SVG 做 fallback。
页面视觉零变化，但「上传真图」从此是零代码操作——丢文件 + 改 manifest 一行。

---

## 实施记录（已完成）

### 代码改动

| 文件 | 状态 | 说明 |
|---|---|---|
| `js/data.js` | 改写 | 新增养成参数、`decor_items` 装饰表、商品 `consumable/effects/hearts/bond` 字段 |
| `js/state.js` | 改写 | v3 存档：`hearts` / `pets` / `wardrobe` / `decorOwned` / `decorEquipped` / `cooldowns`，含 v2→v3 迁移 |
| `js/pet.js` | **新增** | 状态衰减、交互动作、爱心结算、疾病机制 |
| `js/decor.js` | **新增** | 装饰购买、装备、加成聚合 |
| `js/art.js` | **新增** | 资源解析与三层降级 |
| `js/shop.js` | 改写 | 消耗品/永久品分流，库存规则 |
| `js/collection.js` | 改写 | 新增 items / decor 聚合 |
| `js/app.js` | 改造 | 交互区、背包托盘、装饰购买页、图鉴新分类 |
| `js/icons.js` | 保留 | 降级为 fallback 图源 |
| `index.html` | 改造 | 爱心 HUD、立绘容器、交互卡结构、脚本挂载 |
| `styles.css` | 追加 | 状态条、动作按钮、托盘、装饰页样式 |
| `assets/` | **新增** | 21 图标 + 4 猫 × 4 表情 + 6 装饰 + manifest |

### 关键实现决策

1. **衰减用余数累加器**（`pet.decayAcc`）而不是 `floor(elapsed/decayMs)`。
   否则每秒 tick 时 `elapsed` 恒为 1s < 120s，衰减永远不生效。这是本次最重要的修复。

2. **挂机爱心用「累积达标时长」**（`pet.heartProgress`）。
   在线逐秒 tick 与离线一次性补算走同一条路径，实测 10min/1h 两种口径结果完全一致。

3. **离线不判定生病**（`SICK_ACTIVE_WINDOW_MS`）。
   避免「关掉页面 8 小时回来猫就病了」的惩罚感；活跃补算时才掷骰子。

4. **消耗品无限供应**，永久品保留库存。
   消耗品是循环资源，售罄会让循环死掉。

5. **manifest 用 `.js` 而非 `.json`**。
   `file://` 下 `fetch` 被 CORS 拦，`<script src>` 和 `<img src>` 正常。已实测 `file://` 直开可用。

### 验证结果

- 逻辑仿真：衰减、挂机爱心、疾病、装饰加成、存档往返、v2 迁移、词库导入全部通过
- 在线/离线一致性：10 分钟与 1 小时两种口径，饱食/心情/爱心完全一致
- 资源校验：21 图标 + 16 猫咪立绘 + 6 装饰的文件与 fallback 全部可解析
- 页面渲染：主页、猫舍、装饰页、图鉴四类、棋盘、弹窗均正常
