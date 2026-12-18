/**
 * 棋盘层：7 列 × 9 行（竖版 63 格）棋盘、加权生成与保底机制、中英文配对判定。
 * 纯逻辑，不直接操作 DOM。
 */
(function (global) {
  'use strict';

  const D = global.CatGameData;
  const CFG = D.config;
  const COLS = CFG.BOARD_COLS;
  const ROWS = CFG.BOARD_ROWS;
  const SIZE = COLS * ROWS;

  function create() {
    return new Array(SIZE).fill(null);
  }

  function wordById(state, id) {
    for (let i = 0; i < state.wordlist.length; i++) {
      if (state.wordlist[i].id === id) return state.wordlist[i];
    }
    return null;
  }

  function emptyIndices(board) {
    const list = [];
    for (let i = 0; i < board.length; i++) {
      if (!board[i]) list.push(i);
    }
    return list;
  }

  /** 场上是否已经存在「同词的中英文」可合成对 */
  function hasMergeable(board) {
    const seen = new Map();
    for (let i = 0; i < board.length; i++) {
      const piece = board[i];
      if (!piece) continue;
      let flags = seen.get(piece.wordId);
      if (!flags) {
        flags = { zh: false, en: false };
        seen.set(piece.wordId, flags);
      }
      flags[piece.lang] = true;
    }
    let mergeable = false;
    seen.forEach(function (flags) {
      if (flags.zh && flags.en) mergeable = true;
    });
    return mergeable;
  }

  function pickWeighted(items, weights, rng) {
    let total = 0;
    for (let i = 0; i < weights.length; i++) total += weights[i];
    if (total <= 0) return items[Math.floor(rng() * items.length)] || null;

    let r = rng() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function pick(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }

  /**
   * 生成一枚棋子（调用方负责扣除体力）。
   * 保底规则：
   *  - 空位低于阈值：已有词提权、全新词降权（概率倾斜）；
   *  - 空位 === 1 或 场上无任何可合成对：强制从场上已有棋子取词，
   *    并生成其「反语言」版本，保证立即多出一对。
   * @returns {number|null} 落子格索引
   */
  function spawn(state, rng) {
    rng = rng || Math.random;
    const empties = emptyIndices(state.board);
    if (!empties.length) return null;
    if (!state.wordlist.length) return null;

    const pieces = state.board.filter(Boolean);
    const mergeable = hasMergeable(state.board);
    const forcePair = !mergeable || empties.length <= 1;

    let piece;
    if (forcePair && pieces.length) {
      // 从场上已有棋子里挑一枚，生成它的反语言版本 → 必然配对
      const anchor = pick(pieces, rng);
      piece = {
        wordId: anchor.wordId,
        lang: anchor.lang === 'zh' ? 'en' : 'zh'
      };
    } else {
      const onBoard = new Set();
      for (let i = 0; i < pieces.length; i++) onBoard.add(pieces[i].wordId);

      const tilt = empties.length < CFG.EMPTY_THRESHOLD && mergeable;
      const candidates = state.wordlist.filter(function (w) { return Number(w.weight) > 0; });
      const pool = candidates.length ? candidates : state.wordlist;
      const weights = pool.map(function (w) {
        let weight = Number(w.weight);
        if (!Number.isFinite(weight) || weight <= 0) weight = 1;
        if (tilt) {
          weight *= onBoard.has(w.id) ? CFG.TILT_EXISTING_FACTOR : CFG.TILT_NEW_FACTOR;
        }
        return Math.max(0.0001, weight);
      });

      const word = pickWeighted(pool, weights, rng);
      if (!word) return null;
      piece = {
        wordId: word.id,
        lang: rng() < 0.5 ? 'zh' : 'en'
      };
    }

    const index = pick(empties, rng);
    state.board[index] = {
      wordId: piece.wordId,
      lang: piece.lang,
      uid: global.GameState.nextUid('p')
    };
    return index;
  }

  /**
   * 棋子配色槽位（0 … paletteSize-1）。
   * 按棋子 uid 派生，而不是按词条：同一词条的中英文棋子 uid 不同，
   * 因此两者不会同色，玩家无法靠颜色配对。
   *
   * uid 由 nextUid('p') 生成形如 p_1a、p_1b，属于很短的连号字符串，
   * 直接用 FNV 取模会塌成少数几个桶（实测只落 4 个），所以最后再做一次
   * 32 位雪崩混合（Murmur 风格的移位 + 乘法），把低位打散开。
   * 整个过程是确定性的：同一 uid 永远得到同一槽位，读档 / 重绘都不跳色。
   */
  function paletteIndex(uid, paletteSize) {
    const size = Math.max(1, Math.floor(Number(paletteSize)) || 8);
    const seed = uid == null ? '' : String(uid);

    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = (hash * 16777619) >>> 0;
    }
    hash ^= hash >>> 16;
    hash = (hash * 0x7feb352d) >>> 0;
    hash ^= hash >>> 15;
    hash = (hash * 0x846ca68b) >>> 0;
    hash ^= hash >>> 16;

    return (hash >>> 0) % size;
  }

  /** 两枚棋子是否为同一词条的中英文配对 */
  function canMerge(state, a, b) {    if (a == null || b == null || a === b) return false;
    const left = state.board[a];
    const right = state.board[b];
    if (!left || !right) return false;
    return left.wordId === right.wordId && left.lang !== right.lang;
  }

  /** 消除一对棋子（无额外产物） */
  function merge(state, a, b) {
    if (!canMerge(state, a, b)) return false;
    state.board[a] = null;
    state.board[b] = null;
    return true;
  }

  global.Board = {
    COLS: COLS,
    ROWS: ROWS,
    SIZE: SIZE,
    create: create,
    emptyIndices: emptyIndices,
    hasMergeable: hasMergeable,
    spawn: spawn,
    canMerge: canMerge,
    merge: merge,
    paletteIndex: paletteIndex,
    wordById: wordById
  };
})(window);
