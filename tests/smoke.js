/**
 * 逻辑冒烟测试：不起浏览器，直接在 Node 里跑纯逻辑层。
 * 覆盖本轮改动：批量购买、背景凹槽、存档 v4 迁移、棋子配色分布。
 *
 * 用法：node tests/smoke.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

/* ------------------------------ 最小运行环境 ------------------------------ */

function makeStorage() {
  const map = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem: function (k, v) { map[k] = String(v); },
    removeItem: function (k) { delete map[k]; },
    _dump: function () { return Object.assign({}, map); }
  };
}

function loadContext(seed) {
  const window = {};
  const sandbox = {
    window: window,
    console: console,
    localStorage: makeStorage(),
    Date: Date,
    Number: Number,
    Math: Math,
    JSON: JSON,
    Object: Object,
    Array: Array,
    Image: function () { this.src = ''; }
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  [
    'assets/manifest.js',
    'js/data.js',
    'js/state.js',
    'js/stamina.js',
    'js/orders.js',
    'js/board.js',
    'js/pet.js',
    'js/decor.js',
    'js/shop.js',
    'js/cattery.js',
    'js/collection.js',
    'js/icons.js',
    'js/art.js'
  ].forEach(function (rel) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
  });

  if (seed) sandbox.localStorage.setItem(window.GameState.KEY, JSON.stringify(seed));
  return sandbox;
}

/* ------------------------------ 断言工具 ------------------------------ */

let pass = 0;
const failures = [];

function ok(name, condition, detail) {
  if (condition) {
    pass++;
  } else {
    failures.push(name + (detail ? ' — ' + detail : ''));
  }
}

function eq(name, actual, expected) {
  ok(name, actual === expected, 'actual=' + actual + ' expected=' + expected);
}

/* ------------------------------ 1. 批量购买 ------------------------------ */

function testShop() {
  const ctx = loadContext();
  const W = ctx.window;
  const state = W.GameState.defaultState();
  state.coins = 500;

  // 单价 30 的猫粮，买 5 个
  const r = W.Shop.buy(state, '001', 5);
  ok('buy 成功', r.ok === true);
  eq('扣除金币', state.coins, 350);
  eq('入包数量', W.Shop.owned(state, '001'), 5);
  eq('返回数量', r.qty, 5);
  eq('返回总价', r.total, 150);

  // 金币不足整单失败，不做部分购买
  const poor = W.GameState.defaultState();
  poor.coins = 50;
  const r2 = W.Shop.buy(poor, '001', 5);
  ok('金币不足整单失败', r2.ok === false && r2.reason === 'partial', JSON.stringify(r2));
  eq('失败不扣金币', poor.coins, 50);
  eq('失败不入包', W.Shop.owned(poor, '001'), 0);

  // 数量超过单次上限 99：显式失败，不静默截断
  const rich = W.GameState.defaultState();
  rich.coins = 100000;
  const r3 = W.Shop.buy(rich, '001', 500);
  ok('超上限整单失败', r3.ok === false && r3.reason === 'partial', JSON.stringify(r3));
  eq('可买上限为 99', W.Shop.maxBuyable(rich, '001'), 99);
  eq('失败不扣金币', rich.coins, 100000);

  const r4 = W.Shop.buy(rich, '001', 99);
  ok('买 99 个成功', r4.ok === true, JSON.stringify(r4));
  eq('买满 99', W.Shop.owned(rich, '001'), 99);
  eq('99 个总价', rich.coins, 100000 - 30 * 99);

  // 永久品受库存限制：num:1 的衣服只能买 1 件
  const cloth = W.GameState.defaultState();
  cloth.coins = 10000;
  eq('衣服可买上限', W.Shop.maxBuyable(cloth, '007'), 1);
  const r5 = W.Shop.buy(cloth, '007', 1);
  ok('衣服买 1 件成功', r5.ok === true);
  eq('衣服进衣柜', W.Shop.inWardrobe(cloth, '007'), 1);
  eq('衣服售罄', W.Shop.soldOut(cloth, '007'), true);
  ok('再次购买售罄', W.Shop.buy(cloth, '007', 1).reason === 'soldout');

  // 数量归一化：0 / 负数 / NaN 都当 1
  const norm = W.GameState.defaultState();
  norm.coins = 500;
  eq('qty=0 归一为 1', W.Shop.buy(norm, '001', 0).qty, 1);
  eq('qty=-3 归一为 1', W.Shop.buy(norm, '001', -3).qty, 1);
  eq('qty=NaN 归一为 1', W.Shop.buy(norm, '001', NaN).qty, 1);
  eq('qty=小数取整', W.Shop.buy(norm, '001', 2.7).qty, 2);

  // blockReason 文案分支
  const empty = W.GameState.defaultState();
  empty.coins = 0;
  eq('无钱原因', W.Shop.blockReason(empty, '001'), 'coins');
  eq('不存在商品', W.Shop.blockReason(empty, 'zzz'), 'missing');
}

/* ------------------------------ 2. 背景凹槽与存档 ------------------------------ */

function testBackground() {
  const ctx = loadContext();
  const W = ctx.window;
  const state = W.GameState.defaultState();

  eq('默认凹槽含 bg', Object.prototype.hasOwnProperty.call(state.decorEquipped, 'bg'), true);
  eq('默认无背景', state.decorEquipped.bg, null);
  eq('未装备时回落默认 key', W.Decor.backgroundKey(state), 'home');

  // 购买背景装饰
  state.hearts = 500;
  const buy = W.Decor.buy(state, 'b01');
  ok('买背景成功', buy.ok === true);
  eq('扣爱心', state.hearts, 380);
  ok('背景已拥有', W.Decor.owned(state, 'b01'));

  const eqp = W.Decor.equip(state, 'b01');
  ok('装备背景成功', eqp.ok === true);
  eq('bg 凹槽写入', state.decorEquipped.bg, 'b01');
  eq('background() 返回装饰', W.Decor.background(state).decorID, 'b01');
  eq('backgroundKey 用 artKey', W.Decor.backgroundKey(state), 'home');

  // 背景不产生数值加成
  const eff = W.Decor.effects(state);
  eq('背景不影响爱心倍率', eff.heartRateMul, 1);
  eq('背景不影响心情上限', eff.moodMaxAdd, 0);

  // 卸下后回到 null
  const off = W.Decor.equip(state, 'b01');
  ok('再点一次卸下', off.ok === true && off.unequipped === true);
  eq('卸下后 bg 为 null', state.decorEquipped.bg, null);

  // 保存 / 读取往返
  W.Decor.equip(state, 'b01');
  const raw = JSON.parse(JSON.stringify(state));
  const round = W.GameState.normalize(raw);
  eq('存档往返保留 bg', round.decorEquipped.bg, 'b01');
  ok('存档往返背景仍拥有', round.decorOwned.indexOf('b01') !== -1);
  eq('存档版本', round.version, 4);

  // v3 旧存档（没有 bg 槽）迁移
  const v3 = W.GameState.defaultState();
  delete v3.decorEquipped.bg;
  v3.version = 3;
  v3.decorEquipped.floor = 'd01';
  v3.decorOwned = ['d01'];
  const migrated = W.GameState.normalize(v3);
  eq('v3 迁移后补出 bg 槽', migrated.decorEquipped.bg, null);
  eq('v3 迁移保留 floor', migrated.decorEquipped.floor, 'd01');
  eq('v3 迁移升版', migrated.version, 4);

  // 脏数据：bg 指向不存在或槽位不符的装饰要丢弃
  const dirty = W.GameState.defaultState();
  dirty.decorEquipped.bg = 'd01';   // d01 是 floor 槽
  const cleaned = W.GameState.normalize(dirty);
  eq('槽位不符的 bg 被清掉', cleaned.decorEquipped.bg, null);
}

/* ------------------------------ 3. v2 迁移不被重跑 ------------------------------ */

function testMigration() {
  const ctx = loadContext();
  const W = ctx.window;

  // v2 存档：衣服混在 inventory 里
  const v2 = W.GameState.defaultState();
  v2.version = 2;
  v2.inventory = { '007': 2, '001': 3 };
  const out = W.GameState.normalize(v2);
  eq('v2 衣服迁到衣柜', W.Shop.inWardrobe(out, '007'), 2);
  eq('v2 衣服从背包移除', W.Shop.owned(out, '007'), 0);
  eq('v2 消耗品留在背包', W.Shop.owned(out, '001'), 3);

  // v3 存档：已经在 wardrobe 里，重跑会双计，必须不重跑
  const v3 = W.GameState.defaultState();
  v3.version = 3;
  v3.wardrobe = { '007': 1 };
  const out3 = W.GameState.normalize(v3);
  eq('v3 不重跑 v2 迁移', W.Shop.inWardrobe(out3, '007'), 1);
}

/* ------------------------------ 4. 棋子配色 ------------------------------ */

function testTilePalette() {
  const ctx = loadContext();
  const W = ctx.window;
  const state = W.GameState.defaultState();

  const size = W.CatGameData.config.TILE_PALETTE;
  eq('色板 8 套', size, 8);

  // 用真实的 uid 生成方式（nextUid 产出 p_1a 这类短连号串）
  const paletteOf = function (uid) { return W.Board.paletteIndex(uid, size); };

  let sameColor = 0;
  const trials = 2000;
  for (let i = 0; i < trials; i++) {
    const a = paletteOf('p_' + (i * 2 + 1).toString(36));
    const b = paletteOf('p_' + (i * 2 + 2).toString(36));
    if (a === b) sameColor++;
  }
  const rate = sameColor / trials;
  // 期望 1/8 = 0.125，允许 ±3%
  ok('同色概率接近 1/8', Math.abs(rate - 0.125) < 0.03, 'rate=' + rate.toFixed(3));

  // 8 套都要被抽到，且分布不能明显偏斜
  const bucket = new Array(size).fill(0);
  for (let i = 0; i < 4000; i++) bucket[paletteOf('p_' + i.toString(36))]++;
  eq('8 套都被抽到', bucket.filter(function (n) { return n > 0; }).length, 8);
  const min = Math.min.apply(null, bucket);
  const max = Math.max.apply(null, bucket);
  ok('分布无明显偏斜', max < min * 1.6, 'min=' + min + ' max=' + max);

  // 同一 uid 必须稳定（读档不跳色）
  eq('uid 配色稳定', paletteOf('p_abc'), paletteOf('p_abc'));

  // 同一词条的中英文两颗棋子，用真实 spawn 出来的 uid 校验
  const only = ['w01'];
  state.wordlist = only.map(function () { return { id: 'w01', zh: '猫', en: 'cat', weight: 1 }; });
  const sameWordDiffColor = [];
  const rng = (function () {
    let s = 7;
    return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  })();
  for (let i = 0; i < 200; i++) {
    state.board = W.Board.create();
    W.Board.spawn(state, rng);
    W.Board.spawn(state, rng);
    const pieces = state.board.filter(Boolean);
    if (pieces.length === 2 && pieces[0].wordId === pieces[1].wordId) {
      sameWordDiffColor.push(paletteOf(pieces[0].uid) !== paletteOf(pieces[1].uid));
    }
  }
  ok('同词条两颗棋子有样本', sameWordDiffColor.length > 20, 'n=' + sameWordDiffColor.length);
  const diffRate = sameWordDiffColor.filter(Boolean).length / sameWordDiffColor.length;
  ok('同词条两颗棋子多数不同色', diffRate > 0.75, 'diffRate=' + diffRate.toFixed(3));
}

/* ------------------------------ 5. 用药判定 ------------------------------ */

function testHealLogic() {
  const ctx = loadContext();
  const W = ctx.window;
  const state = W.GameState.defaultState();
  const now = Date.now();

  const pet = W.Pet.petOf(state, state.activeCat);
  pet.health = 100;
  pet.sickUntil = 0;
  // 健康满 + 没生病 → 属于需要二次确认的情形
  const healthy = !W.Pet.isSick(pet, now) && pet.health >= W.Pet.maxOf(state, 'health');
  eq('健康满且没病需确认', healthy, true);

  pet.sickUntil = now + 60000;
  const healthy2 = !W.Pet.isSick(pet, now) && pet.health >= W.Pet.maxOf(state, 'health');
  eq('生病时无需确认', healthy2, false);

  pet.sickUntil = 0;
  pet.health = 60;
  const healthy3 = !W.Pet.isSick(pet, now) && pet.health >= W.Pet.maxOf(state, 'health');
  eq('健康未满无需确认', healthy3, false);

  // 用药能解除生病
  state.inventory = { '003': 2 };
  pet.sickUntil = now + 60000;
  const act = W.Pet.act(state, 'heal', '003', now);
  ok('用药成功', act.ok === true, JSON.stringify(act));
  eq('生病解除', pet.sickUntil, 0);
  eq('药品减一', W.Shop.owned(state, '003'), 1);
  eq('健康提升', Math.round(pet.health), 100);
}

/* ------------------------------ 6. 切猫不重置冷却 ------------------------------ */

function testSwitchCat() {
  const ctx = loadContext();
  const W = ctx.window;
  const state = W.GameState.defaultState();
  const now = Date.now();

  // 让第二只猫也入住
  state.unlockedCats.push('002');
  state.pets['002'] = W.GameState.defaultPet(now);
  state.activeCat = '001';

  W.Pet.act(state, 'pet', null, now);
  const before = state.cooldowns.pet;
  state.activeCat = '002';

  eq('冷却时间戳未被切换猫改写', W.Pet.cooldownLeft(state, 'pet', now) > 0, true);

  const blocked = W.Pet.act(state, 'pet', null, now + 1000);
  ok('换猫后仍受冷却限制', blocked.ok === false && blocked.reason === 'cooldown');

  // 两只猫的状态互相独立
  state.pets['001'].mood = 20;
  state.pets['002'].mood = 90;
  eq('状态互相独立', state.pets['001'].mood, 20);
  eq('切换不影响另一只', state.pets['002'].mood, 90);
  ok('冷却锚点存在', typeof before === 'number');
}

/* ------------------------------ 7. 美术资源解析 ------------------------------ */

function testArt() {
  const ctx = loadContext();
  const W = ctx.window;

  eq('manifest 版本', W.ArtManifest.version, 2);
  eq('背景解析出 URL', W.Art.bgURL('home'), 'assets/bg/home-room.svg?v=2');

  const html = W.Art.bgHTML('home');
  ok('bgHTML 产出 img', html.indexOf('<img') === 0 && html.indexOf('home-room.svg') !== -1, html);
  ok('bgHTML 带 object-fit', html.indexOf('object-fit:cover') !== -1);
  eq('背景蒙层强度', W.Art.bgOverlay('home'), 0.16);
  eq('未知背景返回空串', W.Art.bgHTML('nope'), '');
  eq('未知背景 URL 为空', W.Art.bgURL('nope'), '');

  // 图标仍走原有链路，版本号参数生效
  eq('图标 URL 带版本', W.Art.url('icons/coin.svg', 2), 'assets/icons/coin.svg?v=2');
}

/* ------------------------------ 8. 棋盘规格 ------------------------------ */

function testBoardShape() {
  const ctx = loadContext();
  const W = ctx.window;
  const CFG = W.CatGameData.config;

  eq('列数 7', CFG.BOARD_COLS, 7);
  eq('行数 9', CFG.BOARD_ROWS, 9);
  eq('总格数 63', W.Board.SIZE, 63);
  eq('列 7', W.Board.COLS, 7);
  eq('行 9', W.Board.ROWS, 9);

  // 存档棋盘尺寸跟 config 一致
  const state = W.GameState.defaultState();
  eq('默认棋盘长度', state.board.length, 63);
  ok('默认棋盘全空', state.board.every(function (x) { return x === null; }));

  // 满盘时 63 格都能塞满，第 64 次生成返回 null
  const full = W.GameState.defaultState();
  let count = 0;
  for (let i = 0; i < 70; i++) {
    if (W.Board.spawn(full) === null) break;
    count++;
  }
  eq('最多生成 63 枚', count, 63);
  eq('第 64 次返回 null', W.Board.emptyIndices(full.board).length, 0);
  eq('满盘后再生成仍为 null', W.Board.spawn(full), null);

  // 索引仍是行优先：7 列 × 9 行
  eq('第 0 行第 0 列', full.board[0] !== null, true);
  eq('第 0 行第 6 列', full.board[6] !== null, true);
  eq('第 1 行第 0 列', full.board[7] !== null, true);
  eq('最后一格', full.board[62] !== null, true);

  // 旧存档（9 列布局）读进来：格子总数同为 63，棋子不能丢
  const legacy = W.GameState.defaultState();
  legacy.version = 3;
  legacy.wordlist = [{ id: 'w01', zh: '猫', en: 'cat', weight: 1 }];
  legacy.board = new Array(63).fill(null);
  for (let i = 0; i < 63; i++) {
    legacy.board[i] = { wordId: 'w01', lang: i % 2 ? 'en' : 'zh', uid: 'p_' + i };
  }
  const loaded = W.GameState.normalize(legacy);
  const kept = loaded.board.filter(Boolean).length;
  eq('旧存档棋子全部保留', kept, 63);
  eq('读档后棋盘长度', loaded.board.length, 63);
}

/* ------------------------------ 执行 ------------------------------ */

const suites = [
  ['批量购买', testShop],
  ['背景凹槽与存档', testBackground],
  ['存档迁移', testMigration],
  ['棋子配色', testTilePalette],
  ['用药判定', testHealLogic],
  ['切换小猫', testSwitchCat],
  ['美术资源', testArt],
  ['棋盘规格', testBoardShape]
];

suites.forEach(function (pair) {
  try {
    pair[1]();
    console.log('✓ ' + pair[0]);
  } catch (err) {
    failures.push(pair[0] + ' 抛错：' + (err && err.message));
    console.log('✗ ' + pair[0] + ' 抛错：' + (err && err.message));
  }
});

console.log('');
console.log('通过 ' + pass + ' 项断言，失败 ' + failures.length + ' 项');
if (failures.length) {
  failures.forEach(function (f) { console.log('  ✗ ' + f); });
  process.exit(1);
}
