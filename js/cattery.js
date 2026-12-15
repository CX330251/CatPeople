/**
 * 猫舍层：按 cats_home 表用信用分领养猫咪。
 * price 为 0 的猫自动入住，其余扣除信用分后写入 state.unlockedCats。
 */
(function (global) {
  'use strict';

  const D = global.CatGameData;

  function catById(catID) {
    for (let i = 0; i < D.cats_home.length; i++) {
      if (D.cats_home[i].catID === catID) return D.cats_home[i];
    }
    return null;
  }

  function isUnlocked(state, catID) {
    const cat = catById(catID);
    if (!cat) return false;
    if (!cat.price) return true;
    return Array.isArray(state.unlockedCats) && state.unlockedCats.indexOf(catID) !== -1;
  }

  /** 把免费猫补进存档（读档 / 首次进入时调用） */
  function ensureUnlocked(state) {
    if (!Array.isArray(state.unlockedCats)) state.unlockedCats = [];
    D.cats_home.forEach(function (cat) {
      if (!cat.price && state.unlockedCats.indexOf(cat.catID) === -1) {
        state.unlockedCats.push(cat.catID);
      }
    });
    return state.unlockedCats;
  }

  /**
   * 领养猫咪。
   * @returns {{ok:boolean, reason?:string, cat?:object}}
   *   reason: missing / owned / credit
   */
  function unlock(state, catID) {
    const cat = catById(catID);
    if (!cat) return { ok: false, reason: 'missing' };
    if (isUnlocked(state, catID)) return { ok: false, reason: 'owned', cat: cat };

    const price = Math.max(0, Number(cat.price) || 0);
    if (state.credit < price) return { ok: false, reason: 'credit', cat: cat };

    state.credit -= price;
    state.unlockedCats.push(catID);
    return { ok: true, cat: cat };
  }

  function unlockedCats(state) {
    return D.cats_home.filter(function (cat) {
      return isUnlocked(state, cat.catID);
    });
  }

  function unlockedCount(state) {
    return unlockedCats(state).length;
  }

  global.Cattery = {
    catById: catById,
    isUnlocked: isUnlocked,
    ensureUnlocked: ensureUnlocked,
    unlock: unlock,
    unlockedCats: unlockedCats,
    unlockedCount: unlockedCount
  };
})(window);
