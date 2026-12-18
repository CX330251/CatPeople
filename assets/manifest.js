/**
 * 资源索引：全项目唯一知道「资源叫什么、在哪、多大、怎么对齐」的地方。
 * 换图只需改这里，逻辑层与数据层零改动。
 *
 * 注意：用 .js 而非 .json，因为 file:// 直接打开时 fetch/XHR 会被 CORS 拦截，
 * 而 <script src> 与 <img src> 都正常。手动改完文件后把 v 加 1 可破缓存。
 *
 * 占位状态说明：file 指向的文件现在都是真实存在的占位图，
 * 将来替换成设计稿时保持同名同尺寸即可，fallback 用于文件缺失时兜底。
 */
window.ArtManifest = {
  version: 2,
  base: 'assets/',

  /* ---------------- UI 图标 32×32 ---------------- */
  icons: {
    coin:       { file: 'icons/coin.svg',       fallback: 'coin' },
    credit:     { file: 'icons/credit.svg',     fallback: 'credit' },
    stamina:    { file: 'icons/stamina.svg',    fallback: 'stamina' },
    work:       { file: 'icons/work.svg',       fallback: 'work' },
    shop:       { file: 'icons/shop.svg',       fallback: 'shop' },
    cattery:    { file: 'icons/cattery.svg',    fallback: 'cattery' },
    collection: { file: 'icons/collection.svg', fallback: 'collection' },
    import:     { file: 'icons/import.svg',     fallback: 'import' },
    help:       { file: 'icons/help.svg',       fallback: 'help' },
    foodBowl:   { file: 'icons/foodBowl.svg',   fallback: 'foodBowl' },
    medicine:   { file: 'icons/medicine.svg',   fallback: 'medicine' },
    toyBall:    { file: 'icons/toyBall.svg',    fallback: 'toyBall' },
    dress:      { file: 'icons/dress.svg',      fallback: 'dress' },
    fish:       { file: 'icons/fish.svg',       fallback: 'fish' },
    yarn:       { file: 'icons/yarn.svg',       fallback: 'yarn' },
    scratcher:  { file: 'icons/scratcher.svg',  fallback: 'scratcher' },
    bed:        { file: 'icons/bed.svg',        fallback: 'bed' },
    catOrange:  { file: 'icons/catOrange.svg',  fallback: 'catOrange' },
    catBlack:   { file: 'icons/catBlack.svg',   fallback: 'catBlack' },
    catCream:   { file: 'icons/catCream.svg',   fallback: 'catCream' },
    catGold:    { file: 'icons/catGold.svg',    fallback: 'catGold' }
  },

  /* ---------------- 猫咪立绘 ---------------- */
  /* 规格：512×512 逻辑画布（当前占位为 240×230 viewBox），透明背景，
     主体居中，脚底落在 y≈88%（anchor: bottom），多猫同框时脚在同一水平线。
     四张表情构图必须完全一致，只改眼睛/嘴/腮红。 */
  cats: {
    '001': {
      name: '小橘',
      dir: 'cats/001/',
      base: 'full.svg',
      w: 512, h: 512,
      anchor: 'bottom',
      icon: 'catOrange',
      expressions: { idle: 'full.svg', happy: 'happy.svg', hungry: 'hungry.svg', sick: 'sick.svg' },
      fallback: { type: 'inline', key: 'catOrange' }
    },
    '002': {
      name: '煤球',
      dir: 'cats/002/',
      base: 'full.svg',
      w: 512, h: 512,
      anchor: 'bottom',
      icon: 'catBlack',
      expressions: { idle: 'full.svg', happy: 'happy.svg', hungry: 'hungry.svg', sick: 'sick.svg' },
      fallback: { type: 'inline', key: 'catBlack' }
    },
    '003': {
      name: '奶盖',
      dir: 'cats/003/',
      base: 'full.svg',
      w: 512, h: 512,
      anchor: 'bottom',
      icon: 'catCream',
      expressions: { idle: 'full.svg', happy: 'happy.svg', hungry: 'hungry.svg', sick: 'sick.svg' },
      fallback: { type: 'inline', key: 'catCream' }
    },
    '004': {
      name: '布丁',
      dir: 'cats/004/',
      base: 'full.svg',
      w: 512, h: 512,
      anchor: 'bottom',
      icon: 'catGold',
      expressions: { idle: 'full.svg', happy: 'happy.svg', hungry: 'hungry.svg', sick: 'sick.svg' },
      fallback: { type: 'inline', key: 'catGold' }
    }
  },

  /* ---------------- 装饰 256×256 ---------------- */
  decor: {
    b01: { file: 'bg/home-room.svg', w: 1024, h: 1280, fallback: 'bed' },
    d01: { file: 'decor/d01.svg', w: 256, h: 256, fallback: 'scratcher' },
    d02: { file: 'decor/d02.svg', w: 256, h: 256, fallback: 'bed' },
    d03: { file: 'decor/d03.svg', w: 256, h: 256, fallback: 'yarn' },
    d04: { file: 'decor/d04.svg', w: 256, h: 256, fallback: 'toyBall' },
    d05: { file: 'decor/d05.svg', w: 256, h: 256, fallback: 'fish' },
    d06: { file: 'decor/d06.svg', w: 256, h: 256, fallback: 'fish' }
  },

  /* ---------------- 猫咪房间背景 ---------------- */
  /* 规格：4:5 竖版（猫卡实际渲染约 340×420），导出 1024×1280，
     四边留 6% 安全边距；地面线落在 y≈78%，猫脚在此处。
     背景不参与摆件定位，floor/wall/toy 三个凹槽仍按百分比叠在图上。 */
  backgrounds: {
    home: {
      name: '暖阳小屋',
      file: 'bg/home-room.svg',
      w: 1024, h: 1280,
      fit: 'cover',
      // 压在背景上的柔和蒙层强度，0~1，保证前景文字与猫立绘可读
      overlay: 0.16,
      fallback: { type: 'css', key: 'home' }
    }
  }
};
