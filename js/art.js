/**
 * 资源层：统一解析「美术资源从哪来、缺失怎么办」。
 * 逻辑层与数据层只认 ID（如 artKey:'001'、icon:'coin'），永不出现路径/尺寸/格式。
 *
 * 三层降级，永不白屏：
 *   ① manifest 有记录且文件加载成功 → 用图片
 *   ② 文件缺失/加载失败           → 用 fallback.key 查 icons.js 内联 SVG
 *   ③ manifest 无记录              → 内置「问号占位」+ 控制台告警
 *
 * 兼容 file:// 直接打开：manifest 用 <script> 加载（window.ArtManifest），
 * 图片用 <img src>，不使用 fetch / XHR。
 */
(function (global) {
  'use strict';

  let manifest = null;
  let base = 'assets/';
  const urlCache = {};
  const status = {};        // key -> 'ok' | 'fallback' | 'missing'
  let warned = false;

  function readManifest() {
    if (manifest) return manifest;
    const m = global.ArtManifest;
    manifest = m && typeof m === 'object' ? m : { version: 0, base: 'assets/', icons: {}, cats: {}, decor: {} };
    if (manifest.base) base = manifest.base;
    return manifest;
  }

  /** manifest 版本号：既是缓存破除参数，也是资源变化的信号 */
  function manifestVersion() {
    const n = Number(readManifest().version);
    return Number.isFinite(n) ? n : 0;
  }

  function section(name) {
    const m = readManifest();
    return (m && m[name]) || {};
  }

  /** 拼 URL，带版本号防缓存 */
  function url(file, version) {
    if (!file) return '';
    const key = file + '|' + (version || '');
    if (urlCache[key]) return urlCache[key];
    let out = file;
    if (!/^([a-z]+:)?\/\//i.test(file) && file.charAt(0) !== '/') out = base + file;
    if (version) out += (out.indexOf('?') === -1 ? '?' : '&') + 'v=' + version;
    urlCache[key] = out;
    return out;
  }

  function warn(msg) {
    if (warned) return;
    warned = true;
    if (global.console && global.console.warn) global.console.warn('[Art] ' + msg);
  }

  function inlineSvg(fallbackKey) {
    if (!fallbackKey || !global.Icons) return '';
    return global.Icons.get(fallbackKey);
  }

  /** 通用：产出图标的 HTML（<img> 优先，回落到内联 SVG） */
  function iconHTML(name, cls, extraAttr) {
    const row = section('icons')[name];
    const attr = (cls ? ' class="' + cls + '"' : '') + (extraAttr ? ' ' + extraAttr : '');
    const fallback = row && row.fallback ? row.fallback : name;

    if (row && row.file) {
      const src = url(row.file, row.v || manifestVersion());
      status[name] = 'ok';
      return '<img' + attr + ' src="' + src + '" alt="" aria-hidden="true"' +
        ' data-fallback="' + escapeAttr(fallback) + '"' +
        ' onerror="Art.handleError(this)">';
    }

    const svg = inlineSvg(fallback);
    if (svg) {
      status[name] = 'fallback';
      return svg.replace('<svg', '<svg' + attr);
    }

    status[name] = 'missing';
    warn('图标缺失：' + name);
    return placeholderSVG(attr);
  }

  /** <img> 加载失败时由 onerror 调用，替换成内联 SVG */
  function handleError(img) {
    if (!img || img.dataset.fallbackDone) return;
    img.dataset.fallbackDone = '1';

    // 背景图没有内联兜底：直接移除，让容器（.cat-card）的 CSS 渐变顶上来。
    // 否则会走进通用分支，把整张猫卡盖成一个问号占位方块。
    if (img.hasAttribute('data-bg')) {
      status['bg' + (img.getAttribute('data-bg') || '')] = 'fallback';
      const holder = img.parentNode;
      if (holder && holder.removeChild) holder.removeChild(img);
      if (holder && holder.classList) holder.classList.remove('has-art');
      return;
    }

    const key = img.getAttribute('data-fallback');
    const svg = inlineSvg(key);
    if (!svg) {
      img.outerHTML = placeholderSVG('');
      return;
    }
    const cls = img.getAttribute('class');
    const replaced = svg.replace('<svg', '<svg' + (cls ? ' class="' + cls + '"' : ''));
    img.outerHTML = replaced;
  }

  function placeholderSVG(attr) {
    return '<svg' + attr + ' viewBox="0 0 32 32" aria-hidden="true">' +
      '<rect x="2" y="2" width="28" height="28" rx="9" fill="#F3E7D8"/>' +
      '<text x="16" y="21" text-anchor="middle" font-size="13" fill="#B99C7F">?</text>' +
      '</svg>';
  }

  /* ------------------------------ 默认兜底用喵脸 ------------------------------ */

  function faceSVG(attr, opts) {
    return '<svg' + attr + ' viewBox="0 0 32 32" aria-hidden="true">' +
      '<circle cx="16" cy="17.4" r="9.6" fill="' + (opts.body || '#F8BE74') + '"/>' +
      '<path d="M7.6 11.8 6.4 5.2l5.6 3.4M24.4 11.8 25.6 5.2l-5.6 3.4" fill="' + (opts.body || '#F8BE74') + '"/>' +
      '<ellipse cx="12.8" cy="16.8" rx="1.2" ry="1.55" fill="#4B3527"/>' +
      '<ellipse cx="19.2" cy="16.8" rx="1.2" ry="1.55" fill="#4B3527"/>' +
      '<ellipse cx="16" cy="20.2" rx="3.4" ry="2.4" fill="#FFF7E9"/>' +
      '<path d="M15 19.4q1-.7 2 0-.6 1.3-1 1.3-.4 0-1-1.3Z" fill="#E98B8B"/>' +
      '</svg>';
  }

  /* ------------------------------ 猫咪立绘 ------------------------------ */

  function catRow(catID) {
    return section('cats')[catID] || null;
  }

  function expressionFile(catID, expr) {
    const row = catRow(catID);
    if (!row) return null;
    if (row.expressions && row.expressions[expr]) return row.expressions[expr];
    if (row.expressions && row.expressions[expr] === null) return null;
    return row.base || null;
  }

  /**
   * 产出猫咪立绘的完整 HTML。
   * 有 manifest 文件时用 <img>（铺满容器），否则回落到 icons.js 的小头像 SVG。
   */
  function catHTML(catID, expr, cls) {
    const row = catRow(catID);
    const className = cls || 'cat-art-svg';
    const file = expressionFile(catID, expr || 'idle');

    if (row && file) {
      const src = url((row.dir || '') + file, row.v || manifestVersion());
      const anchor = row.anchor || 'center';
      status['cat' + catID] = 'ok';
      return '<img class="' + className + ' cat-img" src="' + src + '" alt=""' +
        ' style="object-position:center ' + (anchor === 'bottom' ? 'bottom' : 'center') + '"' +
        ' data-cat="' + escapeAttr(catID) + '"' +
        ' data-fallback="' + escapeAttr(row.fallback && row.fallback.key ? row.fallback.key : 'catOrange') + '"' +
        ' onerror="Art.handleError(this)">';
    }

    const key = row && row.fallback && row.fallback.key ? row.fallback.key : 'catOrange';
    const svg = inlineSvg(key);
    status['cat' + catID] = svg ? 'fallback' : 'missing';
    if (svg) return svg.replace('<svg', '<svg class="' + className + '"');
    warn('立绘缺失：' + catID);
    return faceSVG(' class="' + className + '"', {});
  }

  /** 猫咪卡片的 32×32 小图标 */
  function catIconHTML(catID) {
    const row = catRow(catID);
    const key = row && row.fallback && row.fallback.key ? row.fallback.key : 'catOrange';
    const icon = catIconKey(catID);
    const svg = inlineSvg(icon) || inlineSvg(key);
    const attr = ' class="cat-icon-svg"';
    if (svg) return svg.replace('<svg', '<svg' + attr);
    return faceSVG(attr, {});
  }

  /** 数据表里的 icon 字段（catOrange 等），用于小头像 */
  function catIconKey(catID) {
    const row = catRow(catID);
    return row && row.icon ? row.icon : null;
  }

  function decorHTML(decorID, cls) {
    const row = section('decor')[decorID];
    const attr = cls ? ' class="' + cls + '"' : '';
    const fallback = row && row.fallback ? row.fallback : 'toyBall';
    if (row && row.file) {
      const src = url(row.file, row.v || manifestVersion());
      status['decor' + decorID] = 'ok';
      return '<img' + attr + ' src="' + src + '" alt="" aria-hidden="true"' +
        ' data-fallback="' + escapeAttr(fallback) + '" onerror="Art.handleError(this)">';
    }
    const svg = inlineSvg(fallback);
    status['decor' + decorID] = svg ? 'fallback' : 'missing';
    return svg ? svg.replace('<svg', '<svg' + attr) : placeholderSVG(attr);
  }

  /* ------------------------------ 房间背景 ------------------------------ */

  function bgRow(key) {
    const row = section('backgrounds')[key];
    return row || null;
  }

  /**
   * 背景层的完整 HTML。
   * 有文件时用 <img>（object-fit 由 CSS 控制），加载失败由 handleError 打上
   * fallbackDone 标记，app.js 据此显示 CSS 渐变兜底；manifest 无记录时返回空串，
   * 由 .cat-card 自带的渐变背景顶上，永不白屏。
   *
   * @param {string} key    背景 key（如 'home'）
   * @param {object} [opts] { cls, overlay }
   * @returns {string} 可直接塞进容器 innerHTML 的片段
   */
  function bgHTML(key, opts) {
    const row = bgRow(key);
    if (!row || !row.file) {
      if (key) warn('背景缺失：' + key);
      return '';
    }

    const o = opts || {};
    const className = o.cls || 'cat-bg-img';
    const src = url(row.file, row.v || manifestVersion());
    const fit = row.fit || 'cover';
    const overlay = Number.isFinite(Number(o.overlay)) ? Number(o.overlay) : Number(row.overlay);
    const overlayAttr = Number.isFinite(overlay) && overlay > 0
      ? ' data-overlay="' + Math.max(0, Math.min(1, overlay)) + '"'
      : '';

    status['bg' + key] = 'ok';
    return '<img class="' + className + '" src="' + src + '" alt="" aria-hidden="true"' +
      ' style="object-fit:' + escapeAttr(fit) + '"' +
      overlayAttr +
      ' data-bg="' + escapeAttr(key) + '"' +
      ' onerror="Art.handleError(this)">';
  }

  /** 背景文件 URL；没有资源或未加载成功时返回空串，调用方回落到 CSS 渐变 */
  function bgURL(key) {
    const row = bgRow(key);
    if (!row || !row.file) return '';
    return url(row.file, row.v || manifestVersion());
  }

  function bgOverlay(key) {
    const row = bgRow(key);
    const n = row ? Number(row.overlay) : 0;
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
  }

  /** 预热：让 <img> 提前进缓存，切换猫时不白闪 */
  function preload(catIDs) {
    if (!global.Image) return;
    (catIDs || []).forEach(function (catID) {
      const row = catRow(catID);
      if (!row) return;
      const files = row.expressions ? Object.keys(row.expressions) : ['base'];
      files.forEach(function (key) {
        const file = row.expressions ? row.expressions[key] : row.base;
        if (!file) return;
        const img = new global.Image();
        img.src = url((row.dir || '') + file, row.v || manifestVersion());
      });
    });
  }

  /** 预热背景图，避免首次进主页时闪一下 */
  function preloadBackgrounds(keys) {
    if (!global.Image) return;
    (keys || []).forEach(function (key) {
      const file = bgURL(key);
      if (!file) return;
      const img = new global.Image();
      img.src = file;
    });
  }

  function missing() {
    return Object.keys(status).filter(function (k) { return status[k] !== 'ok'; });
  }

  function report() {
    return { status: Object.assign({}, status), missing: missing(), manifest: readManifest().version || 0 };
  }

  function escapeAttr(value) {
    return String(value).replace(/[&<>"]/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
    });
  }

  global.Art = {
    readManifest: readManifest,
    url: url,
    iconHTML: iconHTML,
    catHTML: catHTML,
    catIconHTML: catIconHTML,
    catIconKey: catIconKey,
    decorHTML: decorHTML,
    bgHTML: bgHTML,
    bgURL: bgURL,
    bgOverlay: bgOverlay,
    handleError: handleError,
    placeholderSVG: placeholderSVG,
    preload: preload,
    preloadBackgrounds: preloadBackgrounds,
    missing: missing,
    report: report
  };
})(window);
