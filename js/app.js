/**
 * 视图与交互层：页面渲染、事件绑定、词库 CSV 导入、弹窗与提示。
 * 具体规则全部委托给 state / stamina / orders / board 模块。
 */
(function (global) {
  'use strict';

  const D = global.CatGameData;
  const CFG = D.config;
  const S = global.GameState;
  const Stamina = global.Stamina;
  const Orders = global.Orders;
  const Board = global.Board;
  const Shop = global.Shop;
  const Cattery = global.Cattery;
  const Collection = global.Collection;
  const Pet = global.Pet;
  const Decor = global.Decor;
  const Art = global.Art;

  const RARITY_LABEL = { common: '常见', rare: '稀有', epic: '史诗' };
  const TYPE_LABEL = { food: '食品', medicine: '药品', toy: '玩具', clothes: '衣服' };

  const FEATURES = {
    shop: {
      title: '商店',
      tabs: [
        { key: 'food', label: '食品' },
        { key: 'medicine', label: '药品' },
        { key: 'toy', label: '玩具' },
        { key: 'clothes', label: '衣服' }
      ]
    },
    cattery: {
      title: '猫舍',
      tabs: [
        { key: 'cats', label: '小猫' },
        { key: 'decor', label: '小猫装饰' }
      ]
    },
    collection: {
      title: '图鉴',
      tabs: [
        { key: 'cats', label: '猫咪' },
        { key: 'clothes', label: '服装' },
        { key: 'items', label: '物品' },
        { key: 'decor', label: '装饰' }
      ]
    }
  };

  let state = null;
  let toastTimer = 0;
  let resizeTimer = 0;
  let mergeLock = false;
  const feature = { name: null, tab: null, selected: null, qty: 1 };
  const el = {};

  document.addEventListener('DOMContentLoaded', boot);

  function boot() {
    state = S.load();
    Stamina.sync(state);
    Orders.ensure(state);
    Cattery.ensureUnlocked(state);
    Pet.sync(state);

    cacheElements();
    if (global.Icons) global.Icons.mount(document);
    if (Art) {
      Art.preload(state.unlockedCats);
      Art.preloadBackgrounds(['home']);
    }
    bindEvents();

    renderHud();
    updateStaminaUI();
    renderOrders();
    renderBoard();
    updateBoardMeta();
    renderCatHome();
    S.save();

    window.setInterval(tick, 1000);
  }

  function cacheElements() {
    el.screenHome = document.getElementById('screen-home');
    el.screenBoard = document.getElementById('screen-board');
    el.screenFeature = document.getElementById('screen-feature');
    el.featureTitle = document.getElementById('feature-title');
    el.featureTabs = document.getElementById('feature-tabs');
    el.featureBody = document.getElementById('feature-body');
    el.featureConfirm = document.getElementById('feature-confirm');
    el.btnFeatureBack = document.getElementById('btn-feature-back');
    el.hudCoins = document.getElementById('hud-coins');
    el.hudCredit = document.getElementById('hud-credit');
    el.hudStamina = document.getElementById('hud-stamina');
    el.staminaFill = document.getElementById('stamina-fill');
    el.staminaTimer = document.getElementById('stamina-timer');
    el.boardMeta = document.getElementById('board-meta');
    el.orders = document.getElementById('orders');
    el.grid = document.getElementById('board-grid');
    el.gridWrap = document.getElementById('board-grid-wrap');
    el.btnSpawn = document.getElementById('btn-spawn');
    el.btnBack = document.getElementById('btn-back');
    el.modal = document.getElementById('modal');
    el.modalContent = document.getElementById('modal-content');
    el.toast = document.getElementById('toast');
    el.hudHearts = document.getElementById('hud-hearts');
    el.catFigure = document.getElementById('cat-figure');
    el.catName = document.getElementById('cat-name');
    el.catSub = document.getElementById('cat-sub');
    el.catStatus = document.getElementById('cat-status');
    el.catStats = document.getElementById('cat-stats');
    el.interactionActions = document.getElementById('interaction-actions');
    el.itemTray = document.getElementById('item-tray');
    el.trayTitle = document.getElementById('tray-title');
    el.trayList = document.getElementById('tray-list');
    el.trayClose = document.getElementById('tray-close');
    el.decorStage = document.getElementById('decor-stage');
    el.catBg = document.getElementById('cat-bg');
    el.btnSwitchCat = document.getElementById('btn-switch-cat');
    el.catPicker = document.getElementById('cat-picker');
    el.catPickerList = document.getElementById('cat-picker-list');
    el.catPickerClose = document.getElementById('cat-picker-close');
  }

  function bindEvents() {
    document.addEventListener('click', onDocumentClick);
    el.screenBoard.addEventListener('click', onBoardScreenClick);
    el.grid.addEventListener('click', onGridClick);
    el.btnSpawn.addEventListener('click', onSpawn);
    el.btnBack.addEventListener('click', openHome);
    el.btnFeatureBack.addEventListener('click', openHome);
    el.featureTabs.addEventListener('click', onFeatureTabsClick);
    el.featureBody.addEventListener('click', onFeatureBodyClick);
    el.featureConfirm.addEventListener('click', onFeatureConfirmClick);
    el.featureConfirm.addEventListener('change', onQtyInput);
    el.modalContent.addEventListener('change', onModalChange);
    el.modalContent.addEventListener('click', onModalClick);
    el.interactionActions.addEventListener('click', onInteractionClick);
    el.trayList.addEventListener('click', onTrayClick);
    el.trayClose.addEventListener('click', closeTray);
    if (el.btnSwitchCat) el.btnSwitchCat.addEventListener('click', toggleCatPicker);
    if (el.catPickerClose) el.catPickerClose.addEventListener('click', closeCatPicker);
    if (el.catPickerList) el.catPickerList.addEventListener('click', onCatPickerClick);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
  }

  /** 尺寸变化时重算棋盘格子边长（含键盘弹出、横竖屏切换） */
  function onResize() {
    if (!el.gridWrap) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      fitBoardTiles();
    }, 120);
  }

  /**
   * 计算棋盘格子边长，写入容器上的 --tile-size。
   *
   * 格子必须正方形，且「摆得下即可」：同时受可用宽度和可用高度约束，取较小值。
   *   widthLimit  = (容器宽 - 列间隙) / 列数
   *   heightLimit = (容器高 - 行间隙) / 行数
   *   边长 = min(widthLimit, heightLimit)
   *
   * 正常竖屏手机（可用高度 ≥ 250px）算出来约 25–40px，7×9 整块正好铺满。
   * 只有极端矮屏（横屏 360px 高、或可用高不足 250px）会把格子压到看不清，
   * 这时保一个 24px 的可读下限，并给容器加 scroll 让棋盘可滚动查看：
   * 宁可滑动，也不要把字缩成 6px 的噪点。
   */
  function fitBoardTiles() {
    if (!el.grid || !el.gridWrap) return;

    const wrapRect = el.gridWrap.getBoundingClientRect();
    if (!wrapRect.width || !wrapRect.height) return;

    const gap = parseFloat(getComputedStyle(el.gridWrap).getPropertyValue('--board-gap')) || 3;
    const cols = Board.COLS;
    const rows = Board.ROWS;

    const widthLimit = (wrapRect.width - gap * (cols - 1)) / cols;
    const heightLimit = (wrapRect.height - gap * (rows - 1)) / rows;
    const fit = Math.floor(Math.min(widthLimit, heightLimit));

    const MIN_READABLE = 24;
    let size = fit;
    let scrollable = false;
    if (fit < MIN_READABLE && widthLimit >= MIN_READABLE) {
      // 高度是短板且已压到不可读：锁到可读下限，交给滚动
      size = MIN_READABLE;
      scrollable = true;
    } else if (fit < MIN_READABLE) {
      // 宽度也不够（极窄屏）：按宽度铺满，不溢出
      size = Math.max(6, Math.floor(widthLimit));
    }

    el.gridWrap.style.setProperty('--tile-size', size + 'px');
    el.gridWrap.classList.toggle('scroll', scrollable);
  }

  /* ------------------------------ 页面切换 ------------------------------ */

  function showScreen(name) {
    el.screenHome.classList.toggle('hidden', name !== 'home');
    el.screenBoard.classList.toggle('hidden', name !== 'board');
    el.screenFeature.classList.toggle('hidden', name !== 'feature');
  }

  function openHome() {
    state.selectedIndex = null;
    feature.name = null;
    feature.tab = null;
    feature.selected = null;
    feature.qty = 1;
    el.featureConfirm.classList.add('hidden');
    el.featureConfirm.innerHTML = '';
    closeCatPicker();
    showScreen('home');
    renderHud();
    renderCatHome();
  }

  function openFeature(name, tabKey) {
    const def = FEATURES[name];
    if (!def) return;
    state.selectedIndex = null;
    closeCatPicker();
    feature.name = name;
    const hasTab = tabKey && def.tabs.some(function (t) { return t.key === tabKey; });
    feature.tab = hasTab ? tabKey : def.tabs[0].key;
    feature.selected = null;
    feature.qty = 1;
    showScreen('feature');
    renderHud();
    renderFeature();
  }

  function openBoard() {
    state.selectedIndex = null;
    showScreen('board');
    renderHud();
    updateStaminaUI();
    renderOrders();
    // 先按当前可用空间定好格子边长，再渲染棋子，避免首帧尺寸跳变
    fitBoardTiles();
    renderBoard();
    updateBoardMeta();
  }

  /* ------------------------------ 顶栏 / 体力 ------------------------------ */

  function renderHud() {
    el.hudCoins.textContent = state.coins;
    el.hudCredit.textContent = state.credit;
    if (el.hudHearts) el.hudHearts.textContent = state.hearts || 0;
  }

  function updateStaminaUI() {
    const max = CFG.STAMINA_MAX;
    const stamina = state.stamina;
    el.hudStamina.textContent = stamina + '/' + max;

    let width = (stamina / max) * 100;
    let timerText = '体力已满';
    if (stamina < max) {
      const remain = Stamina.nextIn(state);
      width = ((stamina + (1 - remain / Stamina.REGEN_MS)) / max) * 100;
      timerText = formatTime(remain) + ' 后 +1';
    }
    el.staminaFill.style.width = Math.max(0, Math.min(100, width)).toFixed(2) + '%';
    el.staminaTimer.textContent = timerText;

    const noStamina = stamina <= 0;
    const noRoom = Board.emptyIndices(state.board).length === 0;
    el.btnSpawn.classList.toggle('dim', noStamina || noRoom);
  }

  function tick() {
    if (!state) return;
    const gain = Stamina.sync(state);
    const petResult = Pet.sync(state);
    if (gain > 0 || petResult.changed || petResult.hearts > 0) S.save();
    updateStaminaUI();
    if (petResult.hearts > 0) renderHud();
    updateCatStatsUI();
    updateInteractionUI();
    if (petResult.sick) {
      renderCatHome();
      toast('猫猫好像不太舒服…喂点药吧');
    }
  }

  function updateBoardMeta() {
    const empty = Board.emptyIndices(state.board).length;
    el.boardMeta.textContent = '剩余空位 ' + empty;
  }

  function formatTime(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
  }

  /* ------------------------------ 订单 ------------------------------ */

  function renderOrders() {
    const frag = document.createDocumentFragment();

    state.orders.forEach(function (order, index) {
      const card = document.createElement('div');
      card.className = 'order-card' + (index === 0 ? ' active' : '');
      const percent = Math.min(100, Math.round((order.progress / order.mergeNeeded) * 100));
      card.innerHTML =
        '<div class="order-top">' +
          '<span class="order-id">订单 ' + escapeHtml(order.orderID) + '</span>' +
          '<span class="order-count">' + order.progress + '/' + order.mergeNeeded + '</span>' +
        '</div>' +
        '<div class="order-progress"><i style="width:' + percent + '%"></i></div>' +
        '<div class="order-rewards">' +
          '<span>金币 +' + order.coinsReward + '</span>' +
          '<span>信用 +' + order.creditReward + '</span>' +
        '</div>';
      frag.appendChild(card);
    });

    el.orders.replaceChildren(frag);
  }

  /* ------------------------------ 棋盘 ------------------------------ */

  /**
   * 棋子配色：按棋子 uid 派生，而不是按词条。
   * 同一词条的中英文棋子是不同的 uid，因此不会同色，玩家无法靠颜色配对。
   * uid 会写进存档，所以刷新页面、重绘、读档都不会跳色。
   */
  function tilePalette(piece, fallbackSeed) {
    const palette = Math.max(1, Number(CFG.TILE_PALETTE) || 8);
    const uid = piece && piece.uid ? piece.uid : 'i' + fallbackSeed;
    return 'p' + Board.paletteIndex(uid, palette);
  }

  function renderBoard(spawnIndex) {
    const frag = document.createDocumentFragment();

    for (let i = 0; i < Board.SIZE; i++) {
      const piece = state.board[i];
      if (!piece) {
        const cell = document.createElement('div');
        cell.className = 'tile empty';
        cell.dataset.index = String(i);
        cell.setAttribute('aria-hidden', 'true');
        frag.appendChild(cell);
        continue;
      }

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.index = String(i);

      const word = Board.wordById(state, piece.wordId);
      const text = piece.lang === 'zh' ? (word ? word.zh : '?') : (word ? word.en : '?');

      tile.classList.add('filled', tilePalette(piece, i), piece.lang);
      tile.textContent = text;
      // 语言小圆点：中文暖橙 / 英文蓝灰，只提示语言，不提示配对
      const dot = document.createElement('span');
      dot.className = 'tile-lang-dot';
      dot.setAttribute('aria-hidden', 'true');
      tile.appendChild(dot);
      if (piece.lang === 'en' && text.length > 6) tile.classList.add('long');
      if (piece.lang === 'zh' && text.length > 3) tile.classList.add('long');
      tile.setAttribute('aria-label',
        '棋子：' + (word ? word.zh + ' / ' + word.en : '未知词条'));

      if (state.selectedIndex === i) {
        tile.classList.add('selected');
        tile.setAttribute('aria-pressed', 'true');
      }
      if (i === spawnIndex) tile.classList.add('pop');

      frag.appendChild(tile);
    }

    el.grid.replaceChildren(frag);
  }

  function tileAt(index) {
    return el.grid.querySelector('.tile[data-index="' + index + '"]');
  }

  function onGridClick(event) {
    const tile = event.target.closest('.tile');
    if (!tile || tile.classList.contains('empty')) return;
    handleCellClick(Number(tile.dataset.index));
  }

  /** 点击棋盘页面背景（订单卡和按钮除外）取消当前选中 */
  function onBoardScreenClick(event) {
    if (mergeLock) return;
    if (event.target.closest('button') || event.target.closest('.order-card')) return;
    cancelSelection();
  }

  function handleCellClick(index) {
    if (mergeLock) return;
    const piece = state.board[index];
    if (!piece) return;

    const selected = state.selectedIndex;

    if (selected === index) {
      state.selectedIndex = null;
      applySelection();
      return;
    }

    if (selected == null || !state.board[selected]) {
      state.selectedIndex = index;
      applySelection();
      return;
    }

    if (Board.canMerge(state, selected, index)) {
      performMerge(selected, index);
    } else {
      shakeTile(selected);
      shakeTile(index);
      state.selectedIndex = index;
      applySelection();
    }
  }

  function performMerge(a, b) {
    mergeLock = true;
    state.selectedIndex = null;
    clearSelection();

    const tileA = tileAt(a);
    const tileB = tileAt(b);
    if (tileA) tileA.classList.add('vanish');
    if (tileB) tileB.classList.add('vanish');

    window.setTimeout(function () {
      Board.merge(state, a, b);
      const completed = Orders.applyMerge(state);
      S.save();

      mergeLock = false;
      renderBoard();
      renderOrders();
      renderHud();
      updateStaminaUI();
      updateBoardMeta();

      if (completed.length) {
        const order = completed[0];
        toast('订单 ' + order.orderID + ' 完成！金币 +' + order.coinsReward +
          '，信用 +' + order.creditReward);
      } else {
        toast('配对成功，订单进度 +1');
      }
    }, 230);
  }

  function applySelection() {
    const tiles = el.grid.querySelectorAll('.tile.selected');
    for (let i = 0; i < tiles.length; i++) tiles[i].classList.remove('selected');

    if (state.selectedIndex != null) {
      const tile = tileAt(state.selectedIndex);
      if (tile) tile.classList.add('selected');
    }
  }

  function clearSelection() {
    const tiles = el.grid.querySelectorAll('.tile.selected');
    for (let i = 0; i < tiles.length; i++) tiles[i].classList.remove('selected');
  }

  function cancelSelection() {
    if (mergeLock || state.selectedIndex == null) return;
    state.selectedIndex = null;
    applySelection();
  }

  function shakeTile(index) {
    const tile = tileAt(index);
    if (!tile) return;
    tile.classList.remove('shake');
    void tile.offsetWidth;
    tile.classList.add('shake');
  }

  function onSpawn() {
    if (mergeLock) return;

    if (!Board.emptyIndices(state.board).length) {
      toast('棋盘满了，先合成一些棋子吧');
      return;
    }
    if (!Stamina.spend(state, 1)) {
      toast('体力不足，休息一下再来');
      return;
    }

    const index = Board.spawn(state);
    state.selectedIndex = null;
    S.save();

    renderBoard(index);
    renderHud();
    updateStaminaUI();
    updateBoardMeta();
  }


  /* ------------------------------ 交互区 / 养成 ------------------------------ */

  const RARITY_TEXT = RARITY_LABEL;
  let trayAction = null;
  let healConfirmItems = null;

  function activeCat() {
    const id = state.activeCat;
    return Pet.catById(id) || null;
  }

  /** 主页：立绘、名字、状态气泡、背景、装饰 */
  function renderCatHome() {
    const cat = activeCat();
    if (!cat || !el.catFigure) return;

    renderCatBackground();

    const expr = Pet.expression(state);
    el.catFigure.innerHTML = Art
      ? Art.catHTML(cat.artKey || cat.catID, expr, 'cat-art-svg')
      : '';

    const pet = Pet.petOf(state, cat.catID);
    const level = Pet.bondLevel(pet);
    el.catName.textContent = cat.name;
    el.catSub.textContent = (RARITY_LABEL[cat.type] || '常见') + ' · Lv.' + level +
      ' 亲密度 ' + pet.bond;

    const bubble = document.querySelector('.cat-bubble');
    if (bubble) bubble.textContent = Pet.statusText(state);

    updateCatSwitchUI();
    updateCatStatsUI();
    updateInteractionUI();
    renderDecorStage();
  }

  /**
   * 猫咪房间背景：铺在猫卡最底层。
   * 有背景图就用 <img>；文件加载失败（onerror 打了 fallbackDone）或 manifest 没记录时，
   * 回落到 .cat-card 自带的 CSS 渐变，视觉不炸。
   */
  function renderCatBackground() {
    if (!el.catBg || !Art) return;

    const key = Decor.backgroundKey(state);
    const html = key ? Art.bgHTML(key, { cls: 'cat-bg-img' }) : '';

    el.catBg.innerHTML = html;
    el.catBg.classList.toggle('has-art', !!html);

    // 背景自带的蒙层强度交给 CSS 变量，方便按主题调
    if (key) {
      const overlay = Art.bgOverlay(key);
      el.catBg.style.setProperty('--bg-overlay', String(overlay));
    }

    const img = el.catBg.querySelector('.cat-bg-img');
    if (img) {
      img.addEventListener('error', function () {
        el.catBg.innerHTML = '';
        el.catBg.classList.remove('has-art');
      }, { once: true });
    }
  }

  /** 切换猫入口：只有 1 只猫时藏起来，避免空点 */
  function updateCatSwitchUI() {
    if (!el.btnSwitchCat) return;
    const count = Cattery.unlockedCount(state);
    el.btnSwitchCat.classList.toggle('hidden', count <= 1);
  }

  /** 切猫抽屉：列出已领养的猫 + 各自的饱食/心情/生病状态 */
  function renderCatPicker() {
    if (!el.catPickerList) return;
    const now = Date.now();
    const cats = Cattery.unlockedCats(state);

    el.catPickerList.innerHTML = cats.map(function (cat) {
      const pet = Pet.petOf(state, cat.catID);
      const active = cat.catID === state.activeCat;
      const sick = Pet.isSick(pet, now);
      const satiety = Math.round(pet.satiety);
      const mood = Math.round(pet.mood);
      const satPct = Math.max(0, Math.min(100, (satiety / Pet.maxOf(state, 'satiety')) * 100));
      const moodPct = Math.max(0, Math.min(100, (mood / Pet.maxOf(state, 'mood')) * 100));
      const icon = Art && Art.catIconKey(cat.catID)
        ? iconSvg(Art.catIconKey(cat.catID))
        : iconSvg(cat.icon);

      return '<button type="button" class="cat-pick-row' + (active ? ' active' : '') +
        '" data-cat-pick="' + escapeHtml(cat.catID) + '">' +
        '<span class="cat-pick-art">' + icon + (sick ? '<i class="cat-pick-sick">!</i>' : '') + '</span>' +
        '<span class="cat-pick-main">' +
          '<span class="cat-pick-name">' + escapeHtml(cat.name) +
            (active ? '<em>使用中</em>' : '') + '</span>' +
          '<span class="cat-pick-bars">' +
            '<span class="mini-bar sat"><i style="width:' + satPct.toFixed(0) + '%"></i></span>' +
            '<span class="mini-bar mood"><i style="width:' + moodPct.toFixed(0) + '%"></i></span>' +
          '</span>' +
        '</span>' +
        '<span class="cat-pick-nums">' + satiety + ' / ' + mood +
          (sick ? '<em class="sick">生病</em>' : '') +
        '</span>' +
      '</button>';
    }).join('');
  }

  function toggleCatPicker() {
    if (!el.catPicker) return;
    const willOpen = el.catPicker.classList.contains('hidden');
    if (willOpen) {
      closeTray();
      renderCatPicker();
    }
    el.catPicker.classList.toggle('hidden', !willOpen);
    if (el.btnSwitchCat) el.btnSwitchCat.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  }

  function closeCatPicker() {
    if (!el.catPicker) return;
    el.catPicker.classList.add('hidden');
    if (el.btnSwitchCat) el.btnSwitchCat.setAttribute('aria-expanded', 'false');
  }

  function onCatPickerClick(event) {
    const row = event.target.closest('[data-cat-pick]');
    if (!row) return;
    switchCat(row.dataset.catPick);
  }

  /**
   * 切换当前猫咪。
   * 冷却（state.cooldowns）是全局的，换猫不会重置，避免靠换猫反复刷爱心。
   */
  function switchCat(catID) {
    if (!catID || catID === state.activeCat) {
      closeCatPicker();
      return;
    }
    if (!Cattery.isUnlocked(state, catID)) {
      toast('这只猫猫还没入住，去猫舍看看吧');
      return;
    }

    state.activeCat = catID;
    Pet.sync(state);
    S.save();

    closeCatPicker();
    renderCatHome();
    toast('切换到「' + Pet.nameOf(catID) + '」');
  }

  function renderDecorStage() {
    if (!el.decorStage) return;
    const list = Decor.equippedList(state);
    if (!list.length) {
      el.decorStage.innerHTML = '';
      el.decorStage.classList.add('empty');
      return;
    }
    el.decorStage.classList.remove('empty');
    el.decorStage.innerHTML = list.map(function (entry) {
      const html = Art ? Art.decorHTML(entry.decor.decorID, 'decor-art-svg') : '';
      return '<span class="decor-piece ' + entry.slot + '" title="' +
        escapeHtml(entry.decor.name) + '">' + html + '</span>';
    }).join('');
  }

  /** 三条状态条 */
  function updateCatStatsUI() {
    if (!el.catStats) return;
    const pet = Pet.petOf(state, state.activeCat);
    if (!pet) {
      el.catStats.innerHTML = '';
      return;
    }

    const rows = [
      { key: 'satiety', label: '饱食', cls: 'sat' },
      { key: 'mood', label: '心情', cls: 'mood' },
      { key: 'health', label: '健康', cls: 'hea' }
    ];

    el.catStats.innerHTML = rows.map(function (row) {
      const max = Pet.maxOf(state, row.key);
      const value = Math.round(pet[row.key]);
      const percent = Math.max(0, Math.min(100, (value / max) * 100));
      return '<div class="stat-row">' +
        '<span class="stat-label">' + row.label + '</span>' +
        '<span class="stat-bar ' + row.cls + '"><i style="width:' + percent.toFixed(1) + '%"></i></span>' +
        '<span class="stat-num">' + value + '</span>' +
      '</div>';
    }).join('');

    const now = Date.now();
    if (Pet.isSick(pet, now)) {
      el.catStatus.textContent = '需要治疗';
    } else if (pet.satiety >= CFG.HEART_TICK_MIN_SATIETY && pet.mood >= CFG.HEART_TICK_MIN_MOOD) {
      el.catStatus.textContent = '挂机 +' + CFG.HEART_TICK_AMOUNT + '❤/3分';
    } else {
      el.catStatus.textContent = '状态达标才挂机产❤';
    }
  }

  /** 动作按钮：五个固定位 + 冷却/缺物品状态 */
  function updateInteractionUI() {
    if (!el.interactionActions) return;
    const now = Date.now();
    const pet = Pet.petOf(state, state.activeCat);
    const sick = Pet.isSick(pet, now);

    const defs = [
      { id: 'pet', label: '摸摸', emoji: '🤚', type: 'free' },
      { id: 'brush', label: '梳毛', emoji: '🪮', type: 'free' },
      { id: 'feed', label: '喂食', emoji: '🥣', type: 'food' },
      { id: 'play', label: '玩耍', emoji: '🧶', type: 'toy' },
      { id: 'heal', label: '用药', emoji: '💊', type: 'medicine' }
    ];

    el.interactionActions.innerHTML = defs.map(function (def) {
      const action = Pet.actionById(def.id);
      let disabled = false;
      let sub = '';
      let urgent = false;

      if (def.type === 'free') {
        const left = Pet.cooldownLeft(state, def.id, now);
        if (left > 0) {
          disabled = true;
          sub = Math.ceil(left / 1000) + 's';
        } else {
          sub = '+' + (action ? action.hearts : 0) + ' ❤';
        }
      } else {
        const items = Pet.usableItems(state, def.id);
        const total = items.reduce(function (sum, item) {
          return sum + Pet.ownedCount(state, item.itemID);
        }, 0);
        if (!total) {
          disabled = true;
          sub = def.id === 'heal' ? '去买药' : '缺物品';
        } else {
          sub = '×' + total;
        }
        // 生病时用药按钮高亮，提示这才是当前该点的键
        urgent = def.id === 'heal' && sick && total > 0;
      }

      return '<button type="button" class="act-btn' + (disabled ? ' dis' : '') +
        (urgent ? ' urgent' : '') + '"' +
        ' data-act="' + def.id + '"' + (disabled ? ' aria-disabled="true"' : '') + '>' +
        '<span class="act-emoji">' + def.emoji + '</span>' +
        '<span class="act-label">' + def.label + '</span>' +
        '<span class="act-sub">' + sub + '</span>' +
      '</button>';
    }).join('');
  }

  function onInteractionClick(event) {
    const button = event.target.closest('[data-act]');
    if (!button) return;
    const actionId = button.dataset.act;
    const action = Pet.actionById(actionId);
    if (!action) return;

    // 缺物品的按钮不再是 disabled，而是可点：用药缺货就带去商店
    if (button.classList.contains('dis')) {
      if (actionId === 'heal') openFeature('shop', 'medicine');
      else toast('背包里没有可用的' + action.label + '物品，去商店补给吧');
      return;
    }

    if (action.kind === 'free') {
      runAction(actionId, null);
      return;
    }

    // 物品动作：只有一种可选时直接执行，否则展开背包
    const items = Pet.usableItems(state, actionId);
    if (!items.length) {
      if (actionId === 'heal') openFeature('shop', 'medicine');
      else toast('背包里没有可用的' + action.label + '物品，去商店补给吧');
      return;
    }

    if (actionId === 'heal') {
      confirmHeal(items);
      return;
    }
    if (items.length === 1) {
      runAction(actionId, items[0].itemID);
      return;
    }
    openTray(actionId, items);
  }

  /**
   * 用药前的二次确认：只有「没生病且健康已满」时才拦一道，
   * 避免手滑花掉 50 金币的药。真生病或健康没满就照常直接喂。
   */
  function confirmHeal(items) {
    const pet = Pet.petOf(state, state.activeCat);
    const now = Date.now();
    if (!pet) return;

    const healthy = !Pet.isSick(pet, now) && pet.health >= Pet.maxOf(state, 'health');
    if (!healthy) {
      if (items.length > 1) openTray('heal', items);
      else runAction('heal', items[0].itemID);
      return;
    }

    const name = Pet.nameOf(state.activeCat);
    openModal(
      featureHead('medicine', '猫猫很健康',
        name + ' 现在没生病，健康也是满的') +
      '<p class="muted">用药会消耗一份药品，健康已经满了不会再增加。确定要用吗？</p>' +
      '<div class="modal-actions">' +
        '<button class="btn ghost" data-close>先不用</button>' +
        '<button class="btn primary" id="btn-heal-confirm">还是用药</button>' +
      '</div>'
    );
    healConfirmItems = items;
  }

  function onHealConfirm() {
    const items = healConfirmItems || [];
    healConfirmItems = null;
    closeModal();
    if (!items.length) return;
    if (items.length > 1) openTray('heal', items);
    else runAction('heal', items[0].itemID);
  }

  function openTray(actionId, items) {
    trayAction = actionId;
    const action = Pet.actionById(actionId);
    el.trayTitle.textContent = '选择' + (action ? action.label : '') + '物品';
    el.trayList.innerHTML = items.map(function (item) {
      const effectText = (item.effects || []).map(function (effect) {
        const label = { satiety: '饱食', mood: '心情', health: '健康' }[effect.stat] || effect.stat;
        return label + ' +' + effect.add;
      }).join(' · ');
      return '<button type="button" class="tray-item" data-item="' + escapeHtml(item.itemID) + '">' +
        '<span class="tray-art">' + iconSvg(item.icon) + '</span>' +
        '<span class="tray-name">' + escapeHtml(item.name) + '</span>' +
        '<span class="tray-eff">' + escapeHtml(effectText) + '</span>' +
        '<span class="tray-count">×' + Pet.ownedCount(state, item.itemID) + '</span>' +
      '</button>';
    }).join('');
    el.itemTray.classList.remove('hidden');
  }

  function closeTray() {
    trayAction = null;
    if (el.itemTray) el.itemTray.classList.add('hidden');
  }

  function onTrayClick(event) {
    const button = event.target.closest('[data-item]');
    if (!button) return;
    const itemID = button.dataset.item;
    const actionId = trayAction;
    closeTray();
    runAction(actionId, itemID);
  }

  function runAction(actionId, itemID) {
    const result = Pet.act(state, actionId, itemID);
    if (!result.ok) {
      const messages = {
        cooldown: '还在冷却中，等一下吧',
        empty: '这个物品用完了',
        stamina: '体力不足，休息一下再来',
        noitem: '没有可用的物品',
        wrongtype: '物品类型不匹配'
      };
      toast(messages[result.reason] || '现在不能这么做');
      return;
    }

    S.save();
    renderHud();
    renderCatHome();
    updateStaminaUI();

    if (result.text) toast(result.text + '，爱心 +' + result.hearts);
    else toast('爱心 +' + result.hearts);
  }

  /* ------------------------------ 弹窗 / Toast ------------------------------ */

  function openModal(html) {
    el.modalContent.innerHTML = html;
    if (global.Icons) global.Icons.mount(el.modalContent);
    el.modal.classList.remove('hidden');
  }

  function closeModal() {
    el.modal.classList.add('hidden');
    el.modalContent.innerHTML = '';
  }

  function toast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.toast.classList.remove('show');
    }, 2200);
  }

  function iconSvg(name) {
    return global.Icons ? global.Icons.get(name) : '';
  }

  function featureHead(icon, title, desc) {
    return '<div class="feature-head">' +
      '<div class="modal-icon">' + iconSvg(icon) + '</div>' +
      '<div class="feature-title">' +
        '<h3>' + escapeHtml(title) + '</h3>' +
        '<p>' + escapeHtml(desc) + '</p>' +
      '</div>' +
    '</div>';
  }

  /* ------------------------------ 商店 / 猫舍 / 图鉴 ------------------------------ */

  function renderFeature() {
    const def = FEATURES[feature.name];
    if (!def) return;

    el.featureTitle.textContent = def.title;
    el.featureTabs.innerHTML = def.tabs.map(function (tab) {
      return '<button type="button" class="feature-tab' +
        (tab.key === feature.tab ? ' active' : '') +
        '" data-feature-tab="' + tab.key + '">' + escapeHtml(tab.label) + '</button>';
    }).join('');

    const scroll = el.featureBody.scrollTop;
    el.featureBody.innerHTML = featureBodyHtml();
    el.featureBody.scrollTop = scroll;
    renderFeatureConfirm();
  }

  function featureBodyHtml() {
    if (feature.name === 'shop') return shopBodyHtml();
    if (feature.name === 'cattery') {
      return feature.tab === 'decor' ? decorBodyHtml() : catteryBodyHtml();
    }
    if (feature.tab === 'clothes') return clothesBodyHtml();
    if (feature.tab === 'items') return collectionItemsBodyHtml();
    if (feature.tab === 'decor') return collectionDecorBodyHtml();
    return collectionCatsBodyHtml();
  }

  function featureRows(cards, emptyText) {
    if (!cards.length) return '<p class="empty-tip">' + emptyText + '</p>';

    let html = '';
    for (let i = 0; i < cards.length; i += 3) {
      html += '<div class="product-row">' + cards.slice(i, i + 3).join('') + '</div>' +
        '<div class="row-divider"></div>';
    }
    return html;
  }

  function shopBodyHtml() {
    const cards = D.store_items
      .filter(function (item) { return item.type === feature.tab; })
      .map(function (item) {
        const stock = Shop.stock(state, item.itemID);
        const selected = feature.selected === item.itemID;
        const soldOut = Shop.soldOut(state, item.itemID);
        const consumable = Shop.isConsumable(item);
        const stockText = consumable ? '无限' : (soldOut ? '售罄' : '余 ' + stock);
        const owned = consumable ? Pet.ownedCount(state, item.itemID) : Shop.inWardrobe(state, item.itemID);

        return '<button type="button" class="product-card' +
          (selected ? ' selected' : '') + (soldOut ? ' sold' : '') +
          '" data-pick="' + escapeHtml(item.itemID) + '"' + (soldOut ? ' disabled' : '') + '>' +
          '<span class="product-art">' + iconSvg(item.icon) + '</span>' +
          '<span class="product-name">' + escapeHtml(item.name) + '</span>' +
          '<span class="product-meta">' + item.price + ' 金币 · ' + stockText + '</span>' +
          (owned > 0 ? '<span class="product-count">×' + owned + '</span>' : '') +
        '</button>';
      });

    return featureRows(cards, '这个分类暂时没有商品。');
  }

  function catteryBodyHtml() {
    const cards = D.cats_home.map(function (cat) {
      const unlocked = Cattery.isUnlocked(state, cat.catID);
      const selected = feature.selected === cat.catID;
      const rarity = RARITY_LABEL[cat.type] || cat.type || '常见';

      return '<button type="button" class="product-card cat-card' +
        (selected ? ' selected' : '') + (unlocked ? ' owned' : '') +
        '" data-pick="' + escapeHtml(cat.catID) + '"' + (unlocked ? ' disabled' : '') + '>' +
        '<span class="product-art cat-art">' + iconSvg(cat.icon) + '</span>' +
        '<span class="product-name">' + escapeHtml(cat.name) + '</span>' +
        '<span class="product-meta">' + escapeHtml(rarity) + ' · ' +
          (unlocked ? '已领养' : cat.price + ' 信用') + '</span>' +
      '</button>';
    });

    return featureRows(cards, '猫舍暂时没有猫咪。');
  }

  const SLOT_LABEL = { bg: '房间背景', floor: '地板 · 家具', wall: '墙面 · 挂饰', toy: '玩具' };

  /** 猫舍「小猫装饰」：购买装饰，爱心计价，同凹槽只能装 1 件 */
  function decorBodyHtml() {
    const equippedList = Decor.equippedList(state);
    const equippedSummary = equippedList.length
      ? equippedList.map(function (entry) {
          return SLOT_LABEL[entry.slot].split(' · ')[0] + ' · ' + entry.decor.name;
        }).join('　')
      : '还没有装备装饰';

    const eff = Decor.effects(state);
    const bonusBits = [];
    if (eff.heartRateMul !== 1) bonusBits.push('爱心 ×' + eff.heartRateMul.toFixed(2).replace(/0$/, ''));
    if (eff.moodMaxAdd) bonusBits.push('心情上限 +' + eff.moodMaxAdd);
    if (eff.playMoodAdd) bonusBits.push('玩耍心情 +' + eff.playMoodAdd);
    if (eff.feedSatietyMul !== 1) bonusBits.push('喂食 ×' + eff.feedSatietyMul.toFixed(2).replace(/0$/, ''));
    if (eff.bondGainAdd) bonusBits.push('亲密度 +' + eff.bondGainAdd);

    const head = '<div class="decor-summary">' +
      '<div class="decor-summary-top">' +
        '<span class="decor-summary-label">已装备</span>' +
        (bonusBits.length ? '<span class="decor-bonus">' + escapeHtml(bonusBits.join(' · ')) + '</span>' : '') +
      '</div>' +
      '<p class="decor-summary-text">' + escapeHtml(equippedSummary) + '</p>' +
    '</div>';

    let body = '';
    Decor.SLOTS.forEach(function (slot) {
      const items = Decor.bySlot(slot);
      if (!items.length) return;

      const cards = items.map(function (decor) {
        const owned = Decor.owned(state, decor.decorID);
        const equipped = Decor.isEquipped(state, decor.decorID);
        const selected = feature.selected === decor.decorID;
        const affordable = (state.hearts || 0) >= decor.price;
        const isBg = decor.slot === Decor.BACKGROUND_SLOT;

        return '<button type="button" class="product-card decor-card' +
          (isBg ? ' is-bg' : '') +
          (selected ? ' selected' : '') + (equipped ? ' equipped' : '') +
          '" data-pick="' + escapeHtml(decor.decorID) + '">' +
          '<span class="product-art decor-art">' + decorIcon(decor.decorID) + '</span>' +
          '<span class="product-name">' + escapeHtml(decor.name) + '</span>' +
          '<span class="product-meta' + (owned ? '' : (affordable ? '' : ' dim')) + '">' +
            (owned ? (equipped ? '使用中' : '已拥有') : decor.price + ' 爱心') + '</span>' +
          '<span class="product-desc">' + escapeHtml(decor.desc) + '</span>' +
        '</button>';
      });

      body += '<div class="decor-group-title">' + escapeHtml(SLOT_LABEL[slot]) + '</div>' +
        featureRows(cards, '这个凹槽还没有装饰。');
    });

    return head + body;
  }

  function decorIcon(decorID) {
    const decor = Decor.decorById(decorID);
    // 背景是竖版大图，缩略图用横幅裁切，和 34×34 的摆件图标区分开
    if (decor && decor.slot === Decor.BACKGROUND_SLOT && Art) {
      const key = decor.artKey || decor.decorID;
      const html = Art.bgHTML(key, { cls: 'decor-bg-preview' });
      if (html) return html;
    }
    return Art ? Art.decorHTML(decorID, 'decor-thumb-svg') : '';
  }

  function collectionItemsBodyHtml() {
    const cards = Collection.items(state).map(function (item) {
      return '<div class="product-card static">' +
        '<span class="product-art">' + iconSvg(item.icon) + '</span>' +
        '<span class="product-name">' + escapeHtml(item.name) + '</span>' +
        '<span class="product-meta">' + escapeHtml(TYPE_LABEL[item.type] || item.type) + '</span>' +
        '<span class="product-count">×' + item.count + '</span>' +
      '</div>';
    });

    return featureRows(cards, '背包是空的，去商店买点吃的玩的吧。');
  }

  function collectionDecorBodyHtml() {
    const cards = Collection.decor(state).map(function (item) {
      return '<div class="product-card static' + (item.equipped ? ' equipped' : '') + '">' +
        '<span class="product-art decor-art">' + decorIcon(item.decorID) + '</span>' +
        '<span class="product-name">' + escapeHtml(item.name) + '</span>' +
        '<span class="product-meta">' + escapeHtml(SLOT_LABEL[item.slot] || item.slot) + '</span>' +
        '<span class="product-desc">' + escapeHtml(item.equipped ? '使用中' : item.desc) + '</span>' +
      '</div>';
    });

    return featureRows(cards, '还没有装饰，去猫舍的「小猫装饰」看看吧。');
  }

  function collectionCatsBodyHtml() {
    const cards = Collection.cats(state).map(function (cat) {
      const rarity = RARITY_LABEL[cat.type] || cat.type || '常见';
      return '<div class="product-card static">' +
        '<span class="product-art cat-art">' + iconSvg(cat.icon) + '</span>' +
        '<span class="product-name">' + escapeHtml(cat.name) + '</span>' +
        '<span class="product-meta">' + escapeHtml(rarity) + '</span>' +
      '</div>';
    });

    return featureRows(cards, '还没有领养猫咪，去猫舍看看吧。');
  }

  function clothesBodyHtml() {
    const cards = Collection.clothes(state).map(function (item) {
      return '<div class="product-card static">' +
        '<span class="product-art">' + iconSvg(item.icon) + '</span>' +
        '<span class="product-name">' + escapeHtml(item.name) + '</span>' +
        '<span class="product-meta">服装</span>' +
        '<span class="product-count">×' + item.count + '</span>' +
      '</div>';
    });

    return featureRows(cards, '还没有服装，去商店的衣服分类看看吧。');
  }

  function renderFeatureConfirm() {
    let selected = null;
    let action = '';
    let label = '';
    let meta = '';

    if (feature.name === 'shop' && feature.selected) {
      const item = Shop.itemById(feature.selected);
      if (item && Shop.stock(state, item.itemID) > 0) {
        renderShopConfirm(item);
        return;
      }
    } else if (feature.name === 'cattery' && feature.tab === 'cats' && feature.selected) {
      const cat = Cattery.catById(feature.selected);
      if (cat && !Cattery.isUnlocked(state, cat.catID)) {
        selected = cat;
        action = 'adopt';
        label = '确认领养';
        meta = cat.price + ' 信用';
      }
    } else if (feature.name === 'cattery' && feature.tab === 'decor' && feature.selected) {
      const decor = Decor.decorById(feature.selected);
      if (decor) {
        selected = decor;
        meta = decor.price + ' 爱心';
        if (!Decor.owned(state, decor.decorID)) {
          action = 'buydecor';
          label = '确认购买';
        } else if (Decor.isEquipped(state, decor.decorID)) {
          action = 'unequipdecor';
          label = '卸下装饰';
          meta = '当前使用中';
        } else {
          action = 'equipdecor';
          label = '使用装饰';
          meta = '已拥有';
        }
      }
    }

    if (!selected) {
      hideConfirm();
      return;
    }

    el.featureConfirm.classList.remove('hidden');
    el.featureConfirm.classList.remove('qty-mode');
    el.featureConfirm.innerHTML =
      '<div class="confirm-info">' +
        '<strong>' + escapeHtml(selected.name) + '</strong>' +
        '<span>' + escapeHtml(meta) + '</span>' +
      '</div>' +
      '<button type="button" class="confirm-btn" data-confirm="' + action + '">' +
        escapeHtml(label) + '</button>';
  }

  function hideConfirm() {
    el.featureConfirm.classList.add('hidden');
    el.featureConfirm.classList.remove('qty-mode');
    el.featureConfirm.innerHTML = '';
  }

  /**
   * 商店确认条：数量步进器 + 合计金额。
   * 数量只在内存里（feature.qty），换商品 / 换 tab 时回到 1。
   * 金币不足或超库存时按钮置灰并改文案，不做部分购买。
   */
  function renderShopConfirm(item) {
    const max = Shop.maxBuyable(state, item.itemID);
    const qty = Math.max(1, Math.min(max > 0 ? max : 1, feature.qty));
    feature.qty = qty;

    const price = Math.max(0, Number(item.price) || 0);
    const total = price * qty;
    const block = max > 0 ? null : Shop.blockReason(state, item.itemID);

    let btnLabel = '确认购买';
    if (block === 'coins') btnLabel = '金币不足';
    else if (block === 'soldout') btnLabel = '已售罄';
    else if (block === 'full') btnLabel = '背包已满';

    const disabled = block !== null;
    const atMax = max > 0 && qty >= max;

    el.featureConfirm.classList.remove('hidden');
    el.featureConfirm.classList.add('qty-mode');
    el.featureConfirm.innerHTML =
      '<div class="confirm-info">' +
        '<strong>' + escapeHtml(item.name) + '</strong>' +
        '<span>' + price + ' 金币/个 · 合计 <b>' + total + '</b> 金币' +
          (max > 0 && max < (CFG.SHOP_MAX_QTY || 99) ? ' · 最多 ' + max + ' 个' : '') +
        '</span>' +
      '</div>' +
      '<div class="qty-stepper">' +
        '<button type="button" class="qty-btn" data-qty="dec"' +
          (qty <= 1 ? ' disabled' : '') + ' aria-label="减少">−</button>' +
        '<input class="qty-input" id="qty-input" type="number" inputmode="numeric"' +
          ' min="1" max="' + Math.max(1, max) + '" value="' + qty + '" aria-label="购买数量">' +
        '<button type="button" class="qty-btn" data-qty="inc"' +
          (atMax || max <= 0 ? ' disabled' : '') + ' aria-label="增加">+</button>' +
        '<button type="button" class="qty-max" data-qty="max"' +
          (max <= qty || max <= 0 ? ' disabled' : '') + '>最大</button>' +
      '</div>' +
      '<button type="button" class="confirm-btn" data-confirm="buy"' +
        (disabled ? ' disabled' : '') + '>' + escapeHtml(btnLabel) + '</button>';
  }

  function onFeatureTabsClick(event) {
    const tab = event.target.closest('[data-feature-tab]');
    if (!tab) return;
    feature.tab = tab.dataset.featureTab;
    feature.selected = null;
    feature.qty = 1;
    renderFeature();
  }

  /** 兼容旧入口：点主页「猫咪交互区域」直接落到交互卡 */
  function openInteraction() {
    if (!el.interactionActions) return;
    const first = el.interactionActions.querySelector('.act-btn:not(.dis)');
    if (first) {
      first.classList.add('pulse');
      window.setTimeout(function () { first.classList.remove('pulse'); }, 700);
      toast('试试摸摸它，或喂点东西');
    } else {
      toast('猫猫现在很满足，等一会儿再来吧');
    }
  }

  function onFeatureBodyClick(event) {
    const card = event.target.closest('[data-pick]');
    if (!card || card.disabled) return;
    const id = card.dataset.pick;
    const next = feature.selected === id ? null : id;
    if (next !== feature.selected) feature.qty = 1;
    feature.selected = next;
    renderFeature();
  }

  function onFeatureConfirmClick(event) {
    const qtyBtn = event.target.closest('[data-qty]');
    if (qtyBtn && !qtyBtn.disabled) {
      stepQty(qtyBtn.dataset.qty);
      return;
    }
    const button = event.target.closest('[data-confirm]');
    if (!button || button.disabled) return;
    const kind = button.dataset.confirm;
    if (kind === 'buy') confirmBuy();
    else if (kind === 'adopt') confirmAdopt();
    else if (kind === 'buydecor') confirmBuyDecor();
    else if (kind === 'equipdecor') confirmEquipDecor();
    else if (kind === 'unequipdecor') confirmUnequipDecor();
  }

  /**
   * 数量调整：dec / inc / max 三种意图，clamp 到 1…maxBuyable。
   * 只重绘确认条，不动商品列表，避免滚动位置跳动和整页闪。
   */
  function stepQty(mode) {
    if (!feature.selected) return;
    const max = Shop.maxBuyable(state, feature.selected);
    if (max <= 0) {
      renderFeatureConfirm();
      return;
    }

    if (mode === 'max') feature.qty = max;
    else if (mode === 'inc') feature.qty = Math.min(max, feature.qty + 1);
    else feature.qty = Math.max(1, feature.qty - 1);

    renderShopConfirm(Shop.itemById(feature.selected));
  }

  /** 输入框手输数量：blur / 回车时纠正到合法区间 */
  function onQtyInput(event) {
    const input = event.target.closest('#qty-input');
    if (!input || !feature.selected) return;
    const max = Shop.maxBuyable(state, feature.selected);
    const raw = Math.floor(Number(input.value));
    const qty = Number.isFinite(raw) && raw >= 1 ? Math.min(Math.max(1, max), raw) : 1;
    feature.qty = Math.max(1, qty);
    renderShopConfirm(Shop.itemById(feature.selected));
  }

  function confirmBuy() {
    const itemID = feature.selected;
    const result = Shop.buy(state, itemID, feature.qty);

    if (!result.ok) {
      if (result.reason === 'coins') toast('金币不够，先完成几个订单吧');
      else if (result.reason === 'soldout') toast('这件商品已经售罄了');
      else if (result.reason === 'full') toast('背包里这种物品已经满了');
      else if (result.reason === 'partial') toast('这一单最多只能买 ' + result.max + ' 个');
      else toast('商品不存在');
      return;
    }

    // 买完保持数量不超新的可买上限：连买时不用每次都重调
    const max = Shop.maxBuyable(state, itemID);
    feature.qty = Math.max(1, Math.min(max > 0 ? max : 1, feature.qty));

    S.save();
    renderHud();
    toast('已购买「' + result.item.name + '」×' + result.qty + '，共 ' + result.total + ' 金币' +
      (result.consumable ? '，可在交互区使用' : '，已放入衣橱'));
    renderFeature();
  }

  function confirmAdopt() {
    const result = Cattery.unlock(state, feature.selected);
    if (!result.ok) {
      if (result.reason === 'credit') toast('信用分不够，完成订单可以攒信用分');
      else if (result.reason === 'owned') toast('这只猫猫已经入住啦');
      else toast('猫咪不存在');
      return;
    }

    feature.selected = null;
    S.save();
    renderHud();
    toast('「' + result.cat.name + '」已入住猫舍');
    renderFeature();
  }

  function confirmBuyDecor() {
    const result = Decor.buy(state, feature.selected);
    if (!result.ok) {
      if (result.reason === 'hearts') toast('爱心不够，多陪陪猫猫就能攒❤');
      else if (result.reason === 'owned') toast('这个装饰已经买过了');
      else toast('装饰不存在');
      return;
    }

    // 买完立刻装上，减少一次点击；同凹槽自动替换
    const equipped = Decor.equip(state, feature.selected);
    feature.selected = null;
    S.save();
    renderHud();
    renderCatHome();
    toast('「' + result.decor.name + '」已购买并装备' +
      (result.decor.slot === Decor.BACKGROUND_SLOT ? '，猫卡背景已更新' : ''));
    renderFeature();
  }

  function confirmEquipDecor() {
    const result = Decor.equip(state, feature.selected);
    if (!result.ok) {
      toast('先买下这个装饰才能使用');
      return;
    }
    feature.selected = null;
    S.save();
    renderCatHome();
    toast('「' + result.decor.name + '」已装备');
    renderFeature();
  }

  function confirmUnequipDecor() {
    const result = Decor.equip(state, feature.selected);
    if (!result.ok) {
      toast('操作失败');
      return;
    }
    feature.selected = null;
    S.save();
    renderCatHome();
    toast('「' + result.decor.name + '」已卸下');
    renderFeature();
  }

  /* ------------------------------ 玩法说明 ------------------------------ */

  function openHelpModal() {
    const blocks = [
      ['体力', '上限 100 点，每分钟自动恢复 1 点，只有未满时才会恢复；刷新页面会按真实时间补算。每次生成棋子消耗 1 点体力。'],
      ['生成棋子', '在棋盘点击「生成棋子」，随机落下一枚中文或英文棋子，词条来自当前词库。'],
      ['合成', '先点一枚棋子选中，再点同一词条的另一语言棋子（中文 + English）即可消除，并推进订单。点棋盘空白处或再点一次可取消选中。'],
      ['订单', '订单栏始终展示 3 个订单，合成会推进第一个订单；完成后立刻结算金币与信用分，并补入下一个订单。'],
      ['保底', '空位不足或场上没有可合成对时，系统会优先补出能与你场上棋子配对的词条，不会卡死。'],
      ['商店', '金币购买食品、药品、玩具和服装。食品、药品、玩具是消耗品，无限供应、买进背包；服装是永久品，限量出售、买进衣橱。'],
      ['猫舍', '两个分区：「小猫」用信用分领养猫咪，「小猫装饰」用爱心购买装饰。装饰按地板 / 墙面 / 玩具三个凹槽分类，同一个凹槽只能装 1 件，可随时更换、不回收。'],
      ['图鉴', '分「猫咪」「服装」「物品」「装饰」四类，展示你实际拥有的内容与数量。'],
      ['词库导入', '在主页点击「词库导入」上传 CSV（中文,英文,weight），导入后会覆盖当前词库并清空棋盘。'],
      ['交互区', '摸摸、梳毛免费但有冷却；喂食、玩耍要消耗背包里对应的物品。每次互动都会产出爱心，猫猫饿了或没精神时产出会打折。'],
      ['猫咪状态', '饱食、心情会随时间下降，饱食过低还会掉健康并可能生病。喂食、玩耍、治疗都能改善，生病时喂药能立刻解除。'],
      ['爱心与装饰', '爱心来自互动与挂机产出（饱食、心情都达标时每 3 分钟自动 +2）。在猫舍「小猫装饰」里用爱心购买，装备后可提升心情上限、爱心速率、玩耍效果等。']
    ].map(function (item) {
      return '<div class="help-block">' +
        '<h4><span class="help-dot"></span>' + item[0] + '</h4>' +
        '<p>' + item[1] + '</p>' +
      '</div>';
    }).join('');

    openModal(
      featureHead('help', '玩法说明', '三步上手：生成 → 配对 → 交订单') +
      '<div class="help-list">' + blocks + '</div>' +
      '<button class="btn primary block" data-close>知道了</button>'
    );
  }

  /* ------------------------------ 词库导入 ------------------------------ */

  function openImportModal() {
    const source = state.wordlistSource === 'custom' ? '自定义词库' : '默认词库';
    const previewWords = state.wordlist.slice(0, 10).map(function (word) {
      return '<li>' +
        '<span class="wp-zh">' + escapeHtml(word.zh) + '</span>' +
        '<span class="wp-en">' + escapeHtml(word.en) + '</span>' +
        '<span class="wp-w">x' + escapeHtml(String(word.weight)) + '</span>' +
        '</li>';
    }).join('');

    openModal(
      '<div class="modal-icon">' + (global.Icons ? global.Icons.get('import') : '') + '</div>' +
      '<h3>词库导入</h3>' +
      '<p class="muted">当前：' + source + '，共 ' + state.wordlist.length + ' 个词条' +
        (state.wordlist.length > 10 ? '（预览前 10 条）' : '') + '</p>' +
      '<ul class="word-preview">' + previewWords + '</ul>' +
      '<label class="file-drop">' +
        '<input type="file" id="csv-input" accept=".csv,text/csv,text/plain">' +
        '<span>选择 wordlist.csv 导入</span>' +
      '</label>' +
      '<p class="muted small">CSV 三列：中文,英文,weight（weight 可选，缺省为 1）。' +
        '导入后会覆盖当前词库，并清空棋盘上的棋子。</p>' +
      '<button class="btn ghost block" id="btn-restore-words">恢复默认词库</button>'
    );
  }

  function onModalChange(event) {
    if (event.target && event.target.id === 'csv-input') {
      const file = event.target.files && event.target.files[0];
      handleCsvFile(file);
    }
  }

  function onModalClick(event) {
    if (event.target.closest('#btn-restore-words')) {
      restoreDefaultWords();
      return;
    }
    if (event.target.closest('#btn-heal-confirm')) {
      onHealConfirm();
    }
  }

  function handleCsvFile(file) {
    if (!file) return;
    if (file.size === 0) {
      toast('文件是空的，请检查后再试');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('文件过大，请控制在 2MB 以内');
      return;
    }

    const reader = new FileReader();
    reader.onload = function () {
      try {
        importWordlist(String(reader.result || ''));
        closeModal();
        toast('词库导入成功，共 ' + state.wordlist.length + ' 个词条');
      } catch (err) {
        toast(err && err.message ? err.message : '导入失败，请检查 CSV 格式');
      }
    };
    reader.onerror = function () {
      toast('读取文件失败');
    };
    reader.readAsText(file, 'utf-8');
  }

  function isHeaderRow(row) {
    const first = String(row[0] == null ? '' : row[0]).trim().toLowerCase();
    const second = String(row[1] == null ? '' : row[1]).trim().toLowerCase();
    const third = String(row[2] == null ? '' : row[2]).trim().toLowerCase();
    return first === '中文' || first === 'chinese' || first === 'zh' ||
      second === '英文' || second === 'english' || second === 'translation' ||
      third === 'weight' || third === '权重';
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            quoted = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        quoted = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else if (ch !== '\r') {
        field += ch;
      }
    }

    row.push(field);
    rows.push(row);

    return rows.filter(function (cells) {
      return cells.some(function (cell) { return String(cell).trim() !== ''; });
    });
  }

  function importWordlist(text) {
    const rows = parseCsv(String(text || '').replace(/^\uFEFF/, ''));
    if (!rows.length) throw new Error('文件是空的');

    let start = isHeaderRow(rows[0]) ? 1 : 0;
    const words = [];

    for (let i = start; i < rows.length; i++) {
      const cells = rows[i];
      if (!cells || cells.length < 2) continue;
      const zh = String(cells[0] == null ? '' : cells[0]).trim();
      const en = String(cells[1] == null ? '' : cells[1]).trim();
      if (!zh || !en || zh === en) continue;

      let weight = parseFloat(String(cells[2] == null ? '' : cells[2]).trim());
      if (!Number.isFinite(weight) || weight <= 0) weight = 1;

      words.push({
        id: 'w' + (words.length + 1),
        zh: zh,
        en: en,
        weight: Math.min(weight, 999)
      });

      if (words.length >= 500) break;
    }

    if (!words.length) throw new Error('没有找到有效的「中文,英文」词条');

    state.wordlist = words;
    state.wordlistSource = 'custom';
    state.board = Board.create();
    state.selectedIndex = null;
    S.save();

    renderBoard();
    updateStaminaUI();
    updateBoardMeta();
  }

  function restoreDefaultWords() {
    state.wordlist = S.clone(D.wordlist);
    state.wordlistSource = 'default';
    state.board = Board.create();
    state.selectedIndex = null;
    S.save();

    renderBoard();
    updateStaminaUI();
    updateBoardMeta();
    closeModal();
    toast('已恢复默认词库，棋盘已清空');
  }

  /* ------------------------------ 全局点击 ------------------------------ */

  function onDocumentClick(event) {
    const actionButton = event.target.closest('[data-action]');
    if (actionButton) {
      handleAction(actionButton.dataset.action);
      return;
    }
    if (event.target.closest('[data-close]')) {
      closeModal();
    }
  }

  function handleAction(action) {
    switch (action) {
      case 'board':
        openBoard();
        break;
      case 'import':
        openImportModal();
        break;
      case 'shop':
      case 'cattery':
      case 'collection':
        openFeature(action);
        break;
      case 'help':
        openHelpModal();
        break;
      case 'interact':
        openInteraction();
        break;
      default:
        break;
    }
  }

  /* ------------------------------ 工具 ------------------------------ */

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[ch];
    });
  }
})(window);
