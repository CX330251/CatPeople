/**
 * 商店层：按 store_items 表校验库存与金币，购买后分流写入。
 * 纯逻辑，不直接操作 DOM。
 *
 * 分流规则：
 *  - consumable:true  → state.inventory（用一次减一，无限供应）
 *  - consumable:false → state.wardrobe（永久持有，limited 库存）
 */
(function (global) {
  'use strict';

  const D = global.CatGameData;

  function itemById(itemID) {
    for (let i = 0; i < D.store_items.length; i++) {
      if (D.store_items[i].itemID === itemID) return D.store_items[i];
    }
    return null;
  }

  function isConsumable(item) {
    return !!(item && item.consumable);
  }

  /** 背包数量（消耗品） */
  function owned(state, itemID) {
    if (!state.inventory) return 0;
    const n = Number(state.inventory[itemID]);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  /** 衣柜数量（永久品） */
  function inWardrobe(state, itemID) {
    if (!state.wardrobe) return 0;
    const n = Number(state.wardrobe[itemID]);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  /**
   * 剩余库存。
   * 消耗品无限供应，永远返回 Infinity；永久品 = 表里的 num - 已购数量。
   */
  function stock(state, itemID) {
    const item = itemById(itemID);
    if (!item) return 0;
    if (isConsumable(item)) return Infinity;
    const total = Math.max(0, Number(item.num) || 0);
    return Math.max(0, total - inWardrobe(state, itemID));
  }

  function soldOut(state, itemID) {
    return stock(state, itemID) <= 0;
  }

  /**
   * 购买商品。
   * @returns {{ok:boolean, reason?:string, item?:object}}
   *   reason: missing / soldout / coins
   */
  function buy(state, itemID) {
    const item = itemById(itemID);
    if (!item) return { ok: false, reason: 'missing' };
    if (soldOut(state, itemID)) return { ok: false, reason: 'soldout', item: item };

    const price = Math.max(0, Number(item.price) || 0);
    if (state.coins < price) return { ok: false, reason: 'coins', item: item };

    state.coins -= price;

    if (isConsumable(item)) {
      if (!state.inventory) state.inventory = {};
      state.inventory[itemID] = owned(state, itemID) + 1;
    } else {
      if (!state.wardrobe) state.wardrobe = {};
      state.wardrobe[itemID] = inWardrobe(state, itemID) + 1;
    }

    return { ok: true, item: item, consumable: isConsumable(item) };
  }

  /** 消耗一个（由 pet.js 调用），返回是否成功 */
  function consume(state, itemID) {
    if (owned(state, itemID) <= 0) return false;
    state.inventory[itemID] = owned(state, itemID) - 1;
    if (state.inventory[itemID] <= 0) delete state.inventory[itemID];
    return true;
  }

  global.Shop = {
    itemById: itemById,
    isConsumable: isConsumable,
    owned: owned,
    inWardrobe: inWardrobe,
    stock: stock,
    soldOut: soldOut,
    buy: buy,
    consume: consume
  };
})(window);
