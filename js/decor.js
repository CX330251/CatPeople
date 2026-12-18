/**
 * 装饰层：购买、装备、加成聚合。
 * 纯逻辑，不直接操作 DOM。装饰用爱心购买，同凹槽同时只能装备 1 件。
 */
(function (global) {
  'use strict';

  const D = global.CatGameData;

  /** 加成聚合结果的中性值 */
  function neutralEffects() {
    return {
      moodMaxAdd: 0,       // 心情上限加成
      heartRateMul: 1,     // 爱心产出倍率
      satietyDecayMul: 1,  // 饱食衰减倍率（<1 更耐饿）
      playMoodAdd: 0,      // 玩耍额外心情
      feedSatietyMul: 1,   // 喂食饱食倍率
      bondGainAdd: 0       // 每次互动额外亲密度
    };
  }

  const KEY_MAP = {
    moodMax: 'moodMaxAdd',
    heartRate: 'heartRateMul',
    satietyDecay: 'satietyDecayMul',
    playMood: 'playMoodAdd',
    feedSatiety: 'feedSatietyMul',
    bondGain: 'bondGainAdd'
  };

  function decorById(decorID) {
    for (let i = 0; i < D.decor_items.length; i++) {
      if (D.decor_items[i].decorID === decorID) return D.decor_items[i];
    }
    return null;
  }

  function bySlot(slot) {
    return D.decor_items.filter(function (d) { return d.slot === slot; });
  }

  function owned(state, decorID) {
    return Array.isArray(state.decorOwned) && state.decorOwned.indexOf(decorID) !== -1;
  }

  function isEquipped(state, decorID) {
    const slots = state.decorEquipped || {};
    return D.config.DECOR_SLOTS.some(function (slot) { return slots[slot] === decorID; });
  }

  /** 把已装备装饰的 effects 聚合成一个系数对象 */
  function effects(state) {
    const out = neutralEffects();
    const slots = state.decorEquipped || {};
    D.config.DECOR_SLOTS.forEach(function (slot) {
      const id = slots[slot];
      if (!id) return;
      const decor = decorById(id);
      if (!decor || !Array.isArray(decor.effects)) return;
      decor.effects.forEach(function (effect) {
        const key = KEY_MAP[effect.stat];
        if (!key) return;
        if (effect.mul != null) out[key] *= Number(effect.mul);
        if (effect.add != null) out[key] += Number(effect.add);
      });
    });
    return out;
  }

  /**
   * 购买装饰（爱心）。
   * @returns {{ok:boolean, reason?:string, decor?:object}}
   *   reason: missing / owned / hearts
   */
  function buy(state, decorID) {
    const decor = decorById(decorID);
    if (!decor) return { ok: false, reason: 'missing' };
    if (owned(state, decorID)) return { ok: false, reason: 'owned', decor: decor };

    const price = Math.max(0, Number(decor.price) || 0);
    if ((state.hearts || 0) < price) return { ok: false, reason: 'hearts', decor: decor };

    state.hearts -= price;
    if (!Array.isArray(state.decorOwned)) state.decorOwned = [];
    state.decorOwned.push(decorID);
    // 买到手先放回仓库，玩家点「使用」才装上——避免误点覆盖已装备的
    return { ok: true, decor: decor };
  }

  /**
   * 装备 / 卸下。同凹槽自动替换。
   * @returns {{ok:boolean, reason?:string, decor?:object}}
   */
  function equip(state, decorID) {
    const decor = decorById(decorID);
    if (!decor) return { ok: false, reason: 'missing' };
    if (!owned(state, decorID)) return { ok: false, reason: 'notowned', decor: decor };

    if (!state.decorEquipped) state.decorEquipped = { floor: null, wall: null, toy: null };

    if (state.decorEquipped[decor.slot] === decorID) {
      state.decorEquipped[decor.slot] = null;
      return { ok: true, decor: decor, unequipped: true };
    }

    state.decorEquipped[decor.slot] = decorID;
    return { ok: true, decor: decor, unequipped: false };
  }

  /** 已装备列表（带凹槽信息） */
  function equippedList(state) {
    const list = [];
    const slots = state.decorEquipped || {};
    D.config.DECOR_SLOTS.forEach(function (slot) {
      const id = slots[slot];
      if (!id) return;
      const decor = decorById(id);
      if (decor) list.push({ slot: slot, decor: decor });
    });
    return list;
  }

  function equippedIn(state, slot) {
    const id = (state.decorEquipped || {})[slot];
    return id ? decorById(id) : null;
  }

  /**
   * 当前装备的背景（没有则返回 null）。
   * 背景不是摆件，app.js 拿它单独渲染成猫卡底下的一张图。
   */
  function background(state) {
    const slot = D.config.BACKGROUND_SLOT || 'bg';
    return equippedIn(state, slot);
  }

  /** 背景资源 key：优先用装饰自带的 artKey，缺省等于 decorID */
  function backgroundKey(state) {
    const decor = background(state);
    if (!decor) return D.config.BACKGROUND_DEFAULT || null;
    return decor.artKey || decor.decorID;
  }

  global.Decor = {
    SLOTS: D.config.DECOR_SLOTS,
    BACKGROUND_SLOT: D.config.BACKGROUND_SLOT || 'bg',
    decorById: decorById,
    bySlot: bySlot,
    owned: owned,
    isEquipped: isEquipped,
    effects: effects,
    neutralEffects: neutralEffects,
    buy: buy,
    equip: equip,
    equippedList: equippedList,
    equippedIn: equippedIn,
    background: background,
    backgroundKey: backgroundKey
  };
})(window);
