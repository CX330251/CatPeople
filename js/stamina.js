/**
 * 体力层：每 1 分钟 +1，只有不满时自然恢复。
 * 采用「锚点时间戳」计算，刷新页面后按真实时间差补算。
 */
(function (global) {
  'use strict';

  const MAX = global.CatGameData.config.STAMINA_MAX;
  const REGEN_MS = global.CatGameData.config.STAMINA_REGEN_MS;

  /**
   * 把状态中的体力按真实时间补齐到当前时刻。
   * @returns {number} 本次补算恢复的点数
   */
  function sync(state, now) {
    now = now || Date.now();
    if (state.stamina >= MAX) {
      state.stamina = MAX;
      state.staminaLastTick = now;
      return 0;
    }
    if (!Number.isFinite(state.staminaLastTick) || state.staminaLastTick > now) {
      state.staminaLastTick = now;
      return 0;
    }

    const elapsed = now - state.staminaLastTick;
    const gain = Math.floor(elapsed / REGEN_MS);
    if (gain <= 0) return 0;

    state.stamina = Math.min(MAX, state.stamina + gain);
    if (state.stamina >= MAX) {
      state.stamina = MAX;
      state.staminaLastTick = now;
    } else {
      state.staminaLastTick += gain * REGEN_MS;
    }
    return gain;
  }

  /**
   * 消耗体力。返回是否成功；体力不足时不扣费。
   */
  function spend(state, amount, now) {
    now = now || Date.now();
    amount = amount == null ? 1 : amount;
    sync(state, now);
    if (state.stamina < amount) return false;
    // 从满体力开始消耗时，恢复倒计时从此刻重新开始
    if (state.stamina >= MAX && amount > 0) state.staminaLastTick = now;
    state.stamina -= amount;
    return true;
  }

  /**
   * 距离下一点体力恢复的毫秒数；满体力返回 0。
   */
  function nextIn(state, now) {
    now = now || Date.now();
    if (state.stamina >= MAX) return 0;
    const elapsed = Math.max(0, now - state.staminaLastTick);
    const remain = REGEN_MS - (elapsed % REGEN_MS);
    return remain <= 0 ? REGEN_MS : remain;
  }

  global.Stamina = {
    MAX: MAX,
    REGEN_MS: REGEN_MS,
    sync: sync,
    spend: spend,
    nextIn: nextIn
  };
})(window);
