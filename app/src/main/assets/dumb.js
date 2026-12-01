/*
 * DumbTube - script injetado no m.youtube.com.
 * Lê a configuração de window.__DUMB_CFG e pode ser injetado várias vezes:
 * da segunda vez em diante só reaplica a configuração.
 */
(function () {
  var NEW_CFG = window.__DUMB_CFG || {};
  if (window.__dumb) { window.__dumb.apply(NEW_CFG); return; }

  var cfg = { noalgo: true, thumbs: false, gray: false, nocomments: false, limit: 15 };
  var root = document.documentElement;

  /* ---------- segundo plano (Premium): a página sempre acha que está visível ---------- */
  try {
    Object.defineProperty(document, 'hidden', { get: function () { return false; }, configurable: true });
    Object.defineProperty(document, 'visibilityState', { get: function () { return 'visible'; }, configurable: true });
    window.addEventListener('visibilitychange', function (e) { e.stopImmediatePropagation(); }, true);
  } catch (e) {}

  /* ---------- CSS ---------- */
  var SHORTS_ITEM = 'a[href^="/shorts"]';
  var CSS = [
    /* Shorts: sempre fora */
    'ytm-pivot-bar-item-renderer:has(.pivot-shorts),',
    'ytm-reel-shelf-renderer, ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, ytm-reel-item-renderer,',
    'grid-shelf-view-model:has(ytm-shorts-lockup-view-model),',
    'ytm-rich-section-renderer:has(ytm-shorts-lockup-view-model), ytm-rich-section-renderer:has(ytm-reel-shelf-renderer),',
    'ytm-rich-item-renderer:has(' + SHORTS_ITEM + '), ytm-video-with-context-renderer:has(' + SHORTS_ITEM + '),',
    'ytm-compact-video-renderer:has(' + SHORTS_ITEM + '), yt-lockup-view-model:has(' + SHORTS_ITEM + ')',
    '{display:none!important}',

    /* Sem miniaturas */
    'html.dumb-nothumbs yt-thumbnail-view-model, html.dumb-nothumbs yt-collection-thumbnail-view-model,',
    'html.dumb-nothumbs .ytLockupViewModelContentImage, html.dumb-nothumbs ytm-thumbnail-cover,',
    'html.dumb-nothumbs .media-item-thumbnail-container, html.dumb-nothumbs .video-thumbnail-container-large,',
    'html.dumb-nothumbs .video-thumbnail-container-compact, html.dumb-nothumbs .compact-media-item-image,',
    'html.dumb-nothumbs .ytp-cued-thumbnail-overlay-image, html.dumb-nothumbs .ytp-videowall-still,',
    'html.dumb-nothumbs ytm-playlist-panel-video-renderer img, html.dumb-nothumbs ytm-playlist-video-renderer img,',
    'html.dumb-nothumbs ytm-compact-playlist-renderer img, html.dumb-nothumbs ytm-video-with-context-renderer img,',
    'html.dumb-nothumbs ytm-rich-item-renderer img, html.dumb-nothumbs yt-lockup-view-model img',
    '{display:none!important}',
    'html.dumb-nothumbs ytm-rich-item-renderer, html.dumb-nothumbs ytm-video-with-context-renderer,',
    'html.dumb-nothumbs ytm-compact-video-renderer {border-bottom:1px solid rgba(128,128,128,.25)!important}',

    /* Algoritmo desligado: sem Início, sem relacionados, sem tela final */
    'html.dumb-noalgo ytm-pivot-bar-item-renderer:has(.pivot-w2w),',
    'html.dumb-noalgo ytm-item-section-renderer[section-identifier="related-items"],',
    'html.dumb-noalgo ytm-watch-next-secondary-results-renderer,',
    'html.dumb-noalgo .ytp-autonav-endscreen-countdown-overlay, html.dumb-noalgo .ytp-endscreen-content,',
    'html.dumb-noalgo .ytp-ce-element, html.dumb-noalgo .ytm-autonav-bar, html.dumb-noalgo .ytp-videowall-still,',
    'html.dumb-noalgo ytm-feed-filter-chip-bar-renderer',
    '{display:none!important}',

    /* Comentários */
    'html.dumb-nocomments comments-entry-point-teaser-view-model, html.dumb-nocomments ytm-comment-section-renderer,',
    'html.dumb-nocomments ytm-comments-entry-point-header-renderer, html.dumb-nocomments yt-comment-teaser-carousel-item-view-model,',
    'html.dumb-nocomments ytm-item-section-renderer[section-identifier="comment-item-section"],',
    'html.dumb-nocomments ytm-engagement-panel-section-list-renderer[panel-target-id*="comment"]',
    '{display:none!important}',

    /* Tons de cinza */
    'html.dumb-gray {filter:grayscale(1)!important}',

    /* Limite de scroll */
    '.dumb-cut {display:none!important}',
    'html.dumb-noload ytm-continuation-item-renderer {display:none!important}',
    '#dumb-bar {position:fixed;left:50%;transform:translateX(-50%);bottom:72px;z-index:2147483647;',
    'background:#111;color:#fff;border:1px solid #555;border-radius:22px;padding:11px 18px;',
    'font:500 15px/1.3 Roboto,Arial,sans-serif;text-align:center;max-width:86vw;box-shadow:0 4px 16px rgba(0,0,0,.4)}',
    '#dumb-bar button {margin-left:10px;background:#fff;color:#000;border:0;border-radius:16px;padding:6px 12px;',
    'font:600 14px Roboto,Arial,sans-serif}',
    '#dumb-bar button:disabled {background:#555;color:#bbb}'
  ].join('\n');

  function ensureStyle() {
    var s = document.getElementById('dumb-style');
    if (!s) {
      s = document.createElement('style');
      s.id = 'dumb-style';
      s.textContent = CSS;
      (document.head || document.documentElement).appendChild(s);
    }
  }

  /* ---------- limite de vídeos por tela ---------- */
  var ITEM = 'ytm-rich-item-renderer,ytm-video-with-context-renderer,ytm-compact-video-renderer,ytm-media-item,' +
    'yt-lockup-view-model,ytm-compact-playlist-renderer,ytm-compact-radio-renderer,ytm-compact-channel-renderer';
  var MAX_EXTRA = 3;      // quantas vezes dá pra pedir "mais 5" na mesma tela
  var EXTRA_STEP = 5;
  var WAIT_SECONDS = 5;
  var allowed = 15, extra = 0, lastKey = '', bar = null, countdown = 0, timer = null;

  function items() {
    var all = document.querySelectorAll(ITEM), out = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var parent = el.parentElement;
      if (parent && parent.closest(ITEM)) continue;          // item dentro de outro item
      if (el.classList.contains('dumb-cut') || el.offsetParent !== null) out.push(el);
    }
    return out;
  }

  function exemptPage() {
    if (!cfg.limit || cfg.limit <= 0) return true;
    return /^\/(playlist|feed\/(library|playlists|history|you|downloads))/.test(location.pathname);
  }

  function hideBar() {
    if (bar) { bar.remove(); bar = null; }
    if (timer) { clearInterval(timer); timer = null; }
  }

  function showBar() {
    if (bar) return;
    bar = document.createElement('div');
    bar.id = 'dumb-bar';
    if (extra >= MAX_EXTRA) {
      bar.textContent = 'Limite desta tela atingido.';
      document.body.appendChild(bar);
      return;
    }
    var label = document.createElement('span');
    label.textContent = 'Você já viu ' + allowed + ' vídeos.';
    var btn = document.createElement('button');
    btn.disabled = true;
    countdown = WAIT_SECONDS;
    btn.textContent = 'Mais ' + EXTRA_STEP + ' (' + countdown + ')';
    btn.onclick = function () {
      extra++;
      allowed += EXTRA_STEP;
      hideBar();
      tick();
    };
    bar.appendChild(label);
    bar.appendChild(btn);
    document.body.appendChild(bar);
    timer = setInterval(function () {
      countdown--;
      if (countdown <= 0) {
        clearInterval(timer); timer = null;
        btn.disabled = false;
        btn.textContent = 'Mais ' + EXTRA_STEP;
      } else {
        btn.textContent = 'Mais ' + EXTRA_STEP + ' (' + countdown + ')';
      }
    }, 1000);
  }

  /* ---------- rotas ---------- */
  function checkRoute() {
    var p = location.pathname;
    var m = p.match(/^\/shorts\/([\w-]+)/);
    if (m) { location.replace('/watch?v=' + m[1]); return false; }
    if (cfg.noalgo && (p === '/' || p === '/index' || p === '/feed/trending' || p === '/feed/explore')) {
      location.replace('/feed/subscriptions');
      return false;
    }
    var key = p + location.search;
    if (key !== lastKey) {
      lastKey = key;
      allowed = cfg.limit > 0 ? cfg.limit : 1e9;
      extra = 0;
      hideBar();
    }
    return true;
  }

  function tick() {
    ensureStyle();
    if (!checkRoute()) return;
    var exempt = exemptPage();
    var list = items();
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('dumb-cut', !exempt && i >= allowed);
    }
    var full = !exempt && list.length >= allowed;
    root.classList.toggle('dumb-noload', full);
    var doc = document.documentElement;
    var nearBottom = (window.innerHeight + window.scrollY) >= doc.scrollHeight - 500;
    if (full && nearBottom && document.body) showBar(); else if (!full) hideBar();
  }

  /* ---------- player ---------- */
  function bridge(playing) {
    try { if (window.DumbBridge) window.DumbBridge.playing(playing); } catch (e) {}
  }
  document.addEventListener('play', function (e) { if (e.target.tagName === 'VIDEO') bridge(true); }, true);
  document.addEventListener('pause', function (e) { if (e.target.tagName === 'VIDEO') bridge(false); }, true);
  document.addEventListener('ended', function (e) { if (e.target.tagName === 'VIDEO') bridge(false); }, true);

  // Sem algoritmo: não deixa o autoplay puxar outro vídeo (playlists continuam normais)
  document.addEventListener('timeupdate', function (e) {
    var v = e.target;
    if (!cfg.noalgo || v.tagName !== 'VIDEO' || v.paused) return;
    if (/[?&]list=/.test(location.search)) return;
    if (document.querySelector('.ad-showing')) return;
    if (v.duration && isFinite(v.duration) && v.duration - v.currentTime < 0.4) v.pause();
  }, true);

  /* ---------- API ---------- */
  function apply(c) {
    for (var k in c) if (Object.prototype.hasOwnProperty.call(c, k)) cfg[k] = c[k];
    root.classList.toggle('dumb-nothumbs', !cfg.thumbs);
    root.classList.toggle('dumb-noalgo', !!cfg.noalgo);
    root.classList.toggle('dumb-nocomments', !!cfg.nocomments);
    root.classList.toggle('dumb-gray', !!cfg.gray);
    lastKey = '';
    hideBar();
    tick();
  }

  window.__dumb = { apply: apply, tick: tick };
  apply(NEW_CFG);
  setInterval(tick, 700);
  var scrollQueued = false;
  window.addEventListener('scroll', function () {
    if (scrollQueued) return;
    scrollQueued = true;
    setTimeout(function () { scrollQueued = false; tick(); }, 250);
  }, { passive: true });
})();
