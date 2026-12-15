# 02 · 美术资源独立化方案（猫咪 / 图标 / 装饰）

> 目标：把「画」和「逻辑」彻底解耦。现在美术资源硬编码在 `icons.js` 的 SVG 字符串里，
> 换一张猫图要改代码。改造后：**换图 = 丢文件进目录，不改一行 JS**。
> 状态：方案稿，未实现。第二阶段才需要真实美术资源，第一阶段用现有 SVG 静态占位。

---

## 0. 现状

| 现状 | 位置 | 问题 |
|---|---|---|
| 所有图标是 JS 字符串常量 | icons.js:9–289，21 个图标约 280 行 | 美术改不了，改了要重启手测 |
| 猫咪图标 `catOrange/catBlack/catCream/catGold` 只有 32×32 头像 | icons.js:174–242 | 主页需要的是 240×230 全身立绘，两张完全不同的资源被混为「图标」 |
| 主页大猫是写死在 HTML 里的内联 SVG | index.html:78–118，41 行 | 换猫 = 改 HTML，且无法按 `catID` 动态切换 |
| 数据表用字符串绑定图标名 | data.js `icon: 'catOrange'` | 资源与数据耦合 |
| 无图片资源，全 SVG | — | 想要插画风、手绘风、动态图时无法承载 |

**判断**：图标（UI 小图形）与立绘（猫咪形象）是两种完全不同的资源，生命周期、尺寸、格式、产出人都不同，必须分开管。

---

## 1. 三层资源模型

```
资源层（纯文件，可整体替换）
├── ① UI 图标 icons/          32×32   SVG   货币/菜单/商品/装饰
├── ② 猫咪立绘 cats/          512×512 PNG/SVG/WebP  全身立绘 + 多表情
└── ③ 场景装饰 decor/         256×256 PNG/WebP     猫窝/猫抓板等
        ↓ 通过 manifest 索引
映射层（唯一知道「资源叫什么、在哪、怎么裁」的地方）
    js/art.js  +  assets/manifest.json
        ↓
逻辑层（只认 ID，不认文件）
    data.js 里写 art: 'cat_orange'，不写路径
        ↓
渲染层
    <img src> / CSS background / inline svg
```

**铁律**：逻辑层与数据层**永不出现文件扩展名、路径、尺寸**。所有这类信息只存在于 manifest。

---

## 2. 目录结构

```
catPeople/
├── index.html
├── styles.css
├── js/
│   ├── data.js
│   ├── state.js
│   ├── ...
│   ├── art.js           ← 新增：资源解析与降级
│   └── icons.js         ← 保留，但降级为「占位图源」之一
└── assets/
    ├── manifest.json    ← 唯一资源索引
    ├── icons/           ← UI 图标（32×32）
    │   ├── coin.svg
    │   ├── credit.svg
    │   ├── stamina.svg
    │   ├── work.svg
    │   ├── shop.svg
    │   ├── cattery.svg
    │   ├── collection.svg
    │   ├── import.svg
    │   ├── help.svg
    │   ├── foodBowl.svg
    │   ├── medicine.svg
    │   ├── toyBall.svg
    │   ├── dress.svg
    │   ├── fish.svg
    │   ├── yarn.svg
    │   ├── scratcher.svg
    │   └── bed.svg
    ├── cats/            ← 猫咪立绘（每只一套）
    │   ├── orange/
    │   │   ├── full.svg     或 full.png   全身立绘 512×512
    │   │   ├── happy.svg                 开心
    │   │   ├── hungry.svg                饿
    │   │   ├── sick.svg                  生病
    │   │   └── sleep.svg                 睡觉（预留）
    │   ├── black/
    │   ├── cream/
    │   └── gold/
    └── decor/
        ├── scratcher.svg
        ├── bed.svg
        ├── yarn.svg
        └── fish.svg
```

**为什么猫咪用「目录 + 多表情」而不是「单图」**：交互区上线后猫要会表现出饿、开心、生病。如果一开始就按单图设计，加表情时必然要改代码。现在按目录设计，将来新增表情只是丢一个文件 + manifest 加一行。

---

## 3. manifest.json 设计

```json
{
  "version": 1,
  "base": "assets/",
  "icons": {
    "coin":      { "file": "icons/coin.svg", "w": 32, "h": 32, "fallback": "coin" },
    "bed":       { "file": "icons/bed.svg",  "w": 32, "h": 32, "fallback": "bed" }
  },
  "cats": {
    "001": {
      "name": "小橘",
      "dir": "cats/orange/",
      "base": "full.svg",
      "w": 512, "h": 512,
      "anchor": "center",
      "expressions": {
        "idle":   "full.svg",
        "happy":  "happy.svg",
        "hungry": "hungry.svg",
        "sick":   "sick.svg"
      },
      "fallback": { "type": "inline", "key": "catOrange" }
    }
  },
  "decor": {
    "d01": { "file": "decor/scratcher.svg", "w": 256, "h": 256, "fallback": "scratcher" }
  }
}
```

字段说明：

| 字段 | 用途 |
|---|---|
| `file` / `dir` | 相对 `base` 的路径 |
| `w` / `h` | 原始尺寸，用于 `aspect-ratio` 占位、避免布局跳动（CLS） |
| `anchor` | 立绘对齐方式（`center` / `bottom`），决定 CSS `object-position` |
| `expressions` | 表情 → 文件名映射，缺省用 `base` |
| `fallback` | 资源缺失时的兜底：`inline` 指向 icons.js 里的 key，或 `sprite` 指向 CSS 类 |

**关键设计：`fallback` 让「没有美术资源」成为合法状态。** 现在完全没有真实资源，manifest 里所有 `file` 都写成不存在也没关系——`art.js` 加载失败自动回落到内联 SVG。等你上传真图，只改 manifest，代码零改动。

---

## 4. art.js 对外 API

```js
Art.load(manifestUrl)                    // Promise，boot 时调用；失败则全走 fallback
Art.iconURL(name)        → string         // 'assets/icons/coin.svg'
Art.iconHTML(name, cls)  → string         // <img> 或内联 svg，自动降级
Art.catInline(catID, expr) → string       // 主页立绘的完整 HTML（img 或 svg）
Art.catStyle(catID, expr) → {src, w, h, anchor}
Art.decorURL(decorID)    → string
Art.preload(catIDs)      // 预热，避免切换猫时白闪
Art.missing()            → string[]       // 哪些资源没加载成功（调试用）
```

**降级链路（三层，永不白屏）**
```
manifest 有记录 & 文件加载成功  → 用 manifest 的图片
        ↓ 失败
manifest 有记录 & 文件 404      → 用 fallback.key 查 icons.js 内联 SVG
        ↓ 失败
manifest 无记录                 → 用内置「问号猫」占位 + 控制台告警
```

**技术选型**：用 `<img src>` 而不是 `fetch + inline`。理由：`file://` 协议下 `fetch` 会被 CORS 拦，而你现在正是直接双击打开 HTML 的用法（icons.js 头部注释也明确提到这层考虑）。`<img>` 在 `file://` 下正常显示。

> 注意：`<img src="...">` 在 `file://` 下可用，但 `XMLHttpRequest` / `fetch` 读 manifest 不行。所以 **manifest 用 `<script src="assets/manifest.js">` 加载**（内容是 `window.ArtManifest = {...}`），而不是 JSON + fetch。这是 `file://` 场景的关键取舍。

---

## 5. 与现有代码的对接点

### 5.1 数据表现状 → 目标

```js
// 现在
{ catID:'001', type:'common', name:'小橘', price:0, num:1, icon:'catOrange' }

// 目标（icon 保留作兼容，新增 art 指向 manifest 的 catID）
{ catID:'001', type:'common', name:'小橘', price:0, num:1,
  icon:'catOrange',        // 旧字段：小图标兜底
  artKey:'001' }           // 新字段：立绘资源（manifest.cats 的 key）
```

`artKey` 缺省等于 `catID`，所以**现有 4 条数据一行都不用改**就能工作。

### 5.2 需要改的三处渲染

| 位置 | 现在 | 改成 |
|---|---|---|
| index.html:78–118（主页立绘 41 行内联 SVG） | 写死 | `<div class="cat-figure" data-cat-art="001">` + `Art.render()` 注入 |
| app.js:501（猫舍卡片的 `iconSvg(cat.icon)`） | 内联 | `Art.iconHTML(cat.icon)` |
| app.js:245–262（棋盘棋子文本） | 纯文字 | 保留纯文字（棋子是词条，不该有图） |

### 5.3 icons.js 的定位调整

不删除，改造为**两用**：
1. `ICONS` 对象继续作为 fallback 图源（`fallback: {type:'inline', key:'coin'}`）
2. 新增一个导出：`Icons.exportAll()` 产出 `assets/icons/*.svg` 的文本（一次性迁移脚本，跑一次生成文件，之后 icons.js 退居兜底）

这样迁移是渐进的：**先接 art.js，资源仍走 icons.js fallback → 上传真图 → 逐个替换 → 最后可删 icons.js**。

---

## 6. 猫咪立绘规格要求（给你或画师）

| 项 | 要求 |
|---|---|
| 画布 | 512×512，透明背景，主体居中，四周留 8% 安全边距 |
| 格式 | 优先 SVG（可无损缩放）；位图用 PNG-24 或 WebP，不带 EXIF |
| 对齐 | 脚底落在 y=88% 处（`anchor: bottom`），这样多只猫同框时脚在同一水平线 |
| 表情 | 至少 idle + happy + hungry + sick 四张，**构图、比例、脚底位置必须完全一致**，只改脸 |
| 配色 | 主色落在 `#F8BE74 / #635C6E / #EDE3D2 / #F6C453` 这一族，与现有 UI 暖色调一致 |
| 文件命名 | 全小写，无空格，无中文，用 `-` 连接 |
| 体积 | 单张 SVG < 60KB，单张 PNG < 200KB（4 猫 × 4 表情 ≈ 最多 3.2MB） |

**验收方法**：把新图丢进 `assets/cats/orange/`，改 manifest 一个字段，刷新页面——猫变了，代码没动，这就是成功标准。

---

## 7. 占位资源策略（第一阶段）

现在没有任何资源，用「静态占位」，但要**占位得有结构**，不能让将来返工：

| 层 | 占位做法 | 将来替换成本 |
|---|---|---|
| 图标 | 直接复用 icons.js 现有 21 个 SVG | 0（本就是最终形态） |
| 猫咪立绘 | 主页现有 240×230 内联 SVG **原样搬进** `assets/cats/orange/full.svg` | 0（只换文件） |
| 猫咪小图标 | icons.js 的 32×32 四个头像 | 0 |
| 表情 | 四张表情全部指同一个 `full.svg` | 0（manifest 改路径） |
| 装饰 | 复用已画未用的 fish/yarn/scratcher/bed | 0 |

**关键**：占位阶段就要把 `assets/` 目录和 manifest 建起来，哪怕所有文件都是复制品。这样「上传真图」这个动作才是真正的零代码改动。反之，如果继续硬编码在 icons.js 里，将来换图必然要动 JS。

---

## 8. 进阶（可选，非必须）

| 能力 | 做法 | 何时需要 |
|---|---|---|
| 主题皮肤 | manifest 加 `themes: {spring: {...}}`，`Art.setTheme()` 切换整组 | 想做节日皮肤时 |
| 精灵图 | manifest 加 `sprite: {file, frame, cols}`，`Art.spriteURL(id, frame)` | 图标数量 > 60 时减少请求 |
| 立绘动画 | 表情图做 CSS `@keyframes` 呼吸/摇尾，或在 manifest 里指定 `lottie` 文件 | 想加动效时 |
| 用户上传猫图 | 复用现有 CSV 导入那套 `FileReader`，`URL.createObjectURL` 写入 IndexedDB | 想做成开放平台时 |
| 资源版本号 | manifest 加 `v`，URL 拼 `?v=3` 防缓存 | 上线后频繁换图时 |

---

## 9. 实施顺序

| 步 | 内容 | 验收 |
|---|---|---|
| 1 | 建 `assets/` 目录 + manifest.js + `js/art.js`，所有资源先指向 fallback | 页面和现在**完全一致** |
| 2 | 主页立绘改为 `data-cat-art` + Art 渲染 | 同上 |
| 3 | 猫舍/图鉴图标走 `Art.iconHTML` | 同上 |
| 4 | 跑迁移脚本，把 icons.js 的 21 个 SVG 导出成 `assets/icons/*.svg` | 文件存在，页面不变 |
| 5 | 你上传真图，只改 manifest | 图变，代码不变 |

**第 1–4 步做完，项目功能零变化**——这是安全的准备期。第 5 步才真正换皮。

---

## 10. 风险与规避

| 风险 | 规避 |
|---|---|
| `file://` 下读不到 manifest | 用 `manifest.js`（`window.ArtManifest`）而非 `.json` |
| 图片 404 导致白块 | 三层降级 + `onerror` 兜底 |
| 立绘尺寸不一致导致布局跳动 | manifest 提供 `w/h`，容器写 `aspect-ratio` |
| 多猫同框脚不齐 | 强制 `anchor: bottom` + 脚底 88% 规范 |
| SVG 里的 `id` 冲突（渐变/裁剪） | 沿用 icons.js 现有约定：**不带渐变 ID**，或用 `Art.uid()` 加前缀 |
| 换图后缓存不更新 | manifest 加版本号，URL 拼 query |
| 4 猫 × 4 表情资源膨胀 | SVG 优先；位图走 WebP，总量控制 3MB 内 |
