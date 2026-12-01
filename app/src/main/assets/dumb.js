/*
 * DumbTube - script injetado no m.youtube.com.
 * Lê a configuração de window.__DUMB_CFG e pode ser injetado várias vezes:
 * da segunda vez em diante só reaplica a configuração.
 */
(function () {
  var NEW_CFG = window.__DUMB_CFG || {};
  if (window.__dumb) { window.__dumb.apply(NEW_CFG); return; }

  var cfg = { noalgo: true, thumbs: false, gray: false, nocomments: false, retro: true, limit: 15 };
  var root = document.documentElement;

  /* ---------- segundo plano (Premium): a página sempre acha que está visível ---------- */
  try {
    Object.defineProperty(document, 'hidden', { get: function () { return false; }, configurable: true });
    Object.defineProperty(document, 'visibilityState', { get: function () { return 'visible'; }, configurable: true });
    window.addEventListener('visibilitychange', function (e) { e.stopImmediatePropagation(); }, true);
  } catch (e) {}

  /* ---------- CSS ---------- */
  // Links que entregam um Short ou um post de comunidade, em qualquer formato de URL
  var BAD_LINK = 'a[href*="/shorts/"], a[href*="/post/"], a[href*="/community?"]';
  var POST_TAGS = 'ytm-backstage-post-thread-renderer, ytm-backstage-post-renderer, ytm-post-renderer,' +
    'ytm-shared-post-renderer, ytm-post-thread-renderer, ytm-backstage-image-renderer, ytm-poll-renderer,' +
    'ytm-backstage-quiz-renderer, ytm-post-multi-image-renderer';
  // Só contêineres de UM item ou de UMA prateleira (nunca a lista inteira de resultados)
  var CONTAINERS = ['ytm-rich-item-renderer', 'ytm-video-with-context-renderer', 'ytm-compact-video-renderer',
    'yt-lockup-view-model', 'ytm-rich-section-renderer'];
  function hasAny(sel) {
    return CONTAINERS.map(function (c) { return c + ':has(' + sel + ')'; }).join(',');
  }
  var CSS = [
    /* Shorts e posts de comunidade: sempre fora */
    'ytm-pivot-bar-item-renderer:has(.pivot-shorts),',
    'ytm-reel-shelf-renderer, ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, ytm-reel-item-renderer,',
    'grid-shelf-view-model:has(ytm-shorts-lockup-view-model), grid-shelf-view-model:has(ytm-shorts-lockup-view-model-v2),',
    hasAny('ytm-shorts-lockup-view-model') + ',',
    hasAny('ytm-reel-shelf-renderer') + ',',
    POST_TAGS + ',',
    hasAny('ytm-backstage-post-thread-renderer') + ',' + hasAny('ytm-post-renderer') + ',',
    hasAny('ytm-backstage-post-renderer') + ',' + hasAny('ytm-shared-post-renderer') + ',',
    'ytm-rich-item-renderer:has(a[href*="/shorts/"]), ytm-video-with-context-renderer:has(a[href*="/shorts/"]),',
    'ytm-compact-video-renderer:has(a[href*="/shorts/"]), yt-lockup-view-model:has(a[href*="/shorts/"]),',
    'ytm-rich-item-renderer:has(a[href*="/post/"]),',
    'yt-tab-shape[tab-title="Shorts"], yt-tab-shape[tab-title="Posts"], yt-tab-shape[tab-title="Comunidade"],',
    'yt-tab-shape[tab-title="Community"], yt-tab-shape[tab-title="Postagens"],',
    '.dumb-hide',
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

    /* ===== Visual dumbphone: tela monocromática, fonte mono, lista numerada ===== */
    'html.dumb-retro.dumb-retro {color-scheme:dark;',
    '--yt-spec-base-background:#000!important; --yt-spec-raised-background:#000!important;',
    '--yt-spec-menu-background:#0d0d0d!important; --yt-spec-general-background-a:#000!important;',
    '--yt-spec-general-background-b:#000!important; --yt-spec-general-background-c:#0d0d0d!important;',
    '--yt-spec-text-primary:#e8e8e8!important; --yt-spec-text-secondary:#8c8c8c!important;',
    '--yt-spec-text-disabled:#555!important; --yt-spec-icon-active-other:#e8e8e8!important;',
    '--yt-spec-icon-inactive:#8c8c8c!important; --yt-spec-10-percent-layer:#262626!important;',
    '--yt-spec-badge-chip-background:#1a1a1a!important; --yt-spec-call-to-action:#e8e8e8!important;',
    '--yt-spec-brand-icon-active:#e8e8e8!important; --yt-spec-static-brand-red:#e8e8e8!important;',
    '--yt-spec-brand-background-solid:#000!important; --yt-spec-brand-background-primary:#000!important;',
    '--yt-spec-wordmark-text:#e8e8e8!important; --yt-spec-suggested-action:#1a1a1a!important}',
    'html.dumb-retro, html.dumb-retro body, html.dumb-retro ytm-app, html.dumb-retro ytm-mobile-topbar-renderer,',
    'html.dumb-retro ytm-pivot-bar-renderer, html.dumb-retro .mobile-topbar-header, html.dumb-retro ytm-browse,',
    'html.dumb-retro ytm-search, html.dumb-retro ytm-watch, html.dumb-retro ytm-single-column-watch-next-results-renderer',
    '{background:#000!important}',
    /* fonte de celular antigo em tudo, menos no player */
    'html.dumb-retro body *:not(#player *):not(.html5-video-player *)',
    '{font-family:"Droid Sans Mono","Roboto Mono","DejaVu Sans Mono",monospace!important;letter-spacing:0!important}',
    'html.dumb-retro ytm-app *:not(#player *):not(.html5-video-player *):not(img) {border-radius:0!important}',
    /* sem logo, sem avatares, sem enfeites */
    'html.dumb-retro ytm-home-logo, html.dumb-retro yt-decorated-avatar-view-model,',
    'html.dumb-retro .ytLockupMetadataViewModelAvatar, html.dumb-retro ytm-video-with-context-renderer ytm-profile-icon,',
    'html.dumb-retro ytm-compact-video-renderer ytm-profile-icon, html.dumb-retro ytm-media-item ytm-profile-icon,',
    'html.dumb-retro ytm-rich-item-renderer yt-avatar-shape, html.dumb-retro ytm-video-with-context-renderer yt-avatar-shape,',
    'html.dumb-retro yt-thumbnail-badge-view-model, html.dumb-retro yt-thumbnail-overlay-badge-view-model,',
    'html.dumb-retro .ytLockupMetadataViewModelMenuButton, html.dumb-retro ytm-menu-renderer.media-item-menu',
    '{display:none!important}',
    /* cada vídeo vira uma linha de menu */
    'html.dumb-retro body {counter-reset:dumb}',
    'html.dumb-retro ytm-rich-item-renderer, html.dumb-retro ytm-video-with-context-renderer,',
    'html.dumb-retro ytm-compact-video-renderer, html.dumb-retro ytm-playlist-video-renderer,',
    'html.dumb-retro ytm-compact-playlist-renderer {margin:0!important;padding:10px 14px!important;',
    'border-bottom:1px dashed #333!important;background:#000!important}',
    'html.dumb-retro ytm-rich-item-renderer:active, html.dumb-retro ytm-video-with-context-renderer:active,',
    'html.dumb-retro ytm-compact-video-renderer:active {background:#e8e8e8!important}',
    'html.dumb-retro ytm-rich-item-renderer:active *, html.dumb-retro ytm-video-with-context-renderer:active *,',
    'html.dumb-retro ytm-compact-video-renderer:active * {color:#000!important}',
    'html.dumb-retro .ytLockupMetadataViewModelTitle, html.dumb-retro .media-item-headline {counter-increment:dumb;',
    'font-size:15px!important;line-height:1.35!important;font-weight:600!important;color:#e8e8e8!important}',
    'html.dumb-retro .ytLockupMetadataViewModelTitle::before, html.dumb-retro .media-item-headline::before',
    '{content:counter(dumb, decimal-leading-zero) " ";color:#8c8c8c;font-weight:400}',
    'html.dumb-retro yt-content-metadata-view-model, html.dumb-retro .media-item-byline,',
    'html.dumb-retro ytm-badge-and-byline-renderer {font-size:12px!important;color:#8c8c8c!important}',
    'html.dumb-retro .ytLockupViewModelHost, html.dumb-retro yt-lockup-view-model > div {padding:0!important;margin:0!important}',
    /* barra de baixo: só texto, como as teclas de função */
    'html.dumb-retro ytm-pivot-bar-renderer {border-top:1px solid #333!important;box-shadow:none!important}',
    'html.dumb-retro ytm-pivot-bar-item-renderer svg, html.dumb-retro ytm-pivot-bar-item-renderer c3-icon,',
    'html.dumb-retro ytm-pivot-bar-item-renderer yt-icon-shape, html.dumb-retro ytm-pivot-bar-item-renderer img {display:none!important}',
    'html.dumb-retro ytm-pivot-bar-item-renderer, html.dumb-retro ytm-pivot-bar-item-renderer * {text-transform:uppercase!important;',
    'font-size:13px!important;font-weight:600!important;color:#8c8c8c!important}',
    'html.dumb-retro ytm-pivot-bar-item-renderer [aria-selected="true"], html.dumb-retro ytm-pivot-bar-item-renderer [aria-selected="true"] *',
    '{color:#e8e8e8!important;text-decoration:underline!important}',
    /* topo, botões e chips em preto e branco */
    'html.dumb-retro ytm-mobile-topbar-renderer {border-bottom:1px solid #333!important;box-shadow:none!important}',
    'html.dumb-retro ytm-mobile-topbar-renderer svg, html.dumb-retro ytm-pivot-bar-renderer svg {filter:grayscale(1)!important}',
    'html.dumb-retro ytm-chip-cloud-chip-renderer, html.dumb-retro ytm-app .yt-spec-button-shape-next:not(.html5-video-player *)',
    '{background:#000!important;color:#e8e8e8!important;border:1px solid #444!important;box-shadow:none!important}',
    'html.dumb-retro yt-badge-view-model, html.dumb-retro .badge-style-type-live-now, html.dumb-retro ytm-badge',
    '{filter:grayscale(1)!important}',
    /* títulos de seção no estilo cabeçalho de menu */
    'html.dumb-retro h2, html.dumb-retro yt-section-header-view-model, html.dumb-retro .shelf-header-layout-wiz__title',
    '{text-transform:uppercase!important;font-size:12px!important;color:#8c8c8c!important;letter-spacing:.08em!important}',

    /* Limite de scroll */
    '.dumb-cut {display:none!important}',
    'html.dumb-noload ytm-continuation-item-renderer {display:none!important}',
    '#dumb-bar {position:fixed!important;left:50%!important;transform:translateX(-50%)!important;bottom:72px!important;',
    'z-index:2147483647!important;background:#000!important;color:#e8e8e8!important;border:1px solid #e8e8e8!important;',
    'padding:10px 14px!important;white-space:nowrap!important;text-align:center!important;max-width:92vw!important;',
    'font:500 14px/1.3 "Droid Sans Mono","Roboto Mono",monospace!important;border-radius:0!important}',
    '#dumb-bar button {margin-left:12px!important;background:#e8e8e8!important;color:#000!important;border:0!important;',
    'padding:6px 10px!important;border-radius:0!important;text-transform:uppercase!important;',
    'font:700 13px "Droid Sans Mono","Roboto Mono",monospace!important}',
    '#dumb-bar button:disabled {background:#333!important;color:#888!important}'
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

  /* ---------- varredura extra: pega Shorts e posts que escaparem do CSS ---------- */
  var SHELVES = 'ytm-rich-section-renderer, ytm-shelf-renderer, ytm-reel-shelf-renderer, grid-shelf-view-model,' +
    'ytm-horizontal-card-list-renderer';
  var BAD_TITLE = /^\s*(shorts|posts?|postagens|últimas postagens|comunidade|community|publicações)\b/i;
  function purge() {
    // itens que levam a um Short ou post
    var links = document.querySelectorAll(BAD_LINK);
    for (var i = 0; i < links.length; i++) {
      var box = links[i].closest(ITEM + ',' + POST_TAGS);
      if (box) {
        var outer = box.parentElement && box.parentElement.closest('ytm-rich-item-renderer');
        (outer || box).classList.add('dumb-hide');
      }
    }
    // prateleiras com título "Shorts", "Posts", "Comunidade"...
    var shelves = document.querySelectorAll(SHELVES);
    for (var j = 0; j < shelves.length; j++) {
      var sh = shelves[j];
      if (sh.classList.contains('dumb-hide')) continue;
      var head = sh.querySelector('h2, h3, yt-section-header-view-model, .shelf-title, .reel-shelf-title');
      if (!head) continue;
      // o título precisa estar no topo da prateleira, não num item lá dentro
      if (head.closest(ITEM)) continue;
      if (BAD_TITLE.test(head.textContent || '')) sh.classList.add('dumb-hide');
    }
    // chips e abas com Shorts / Posts
    var chips = document.querySelectorAll('ytm-chip-cloud-chip-renderer, yt-tab-shape, .single-column-browse-results-tabs a');
    for (var k = 0; k < chips.length; k++) {
      if (BAD_TITLE.test(chips[k].textContent || '')) chips[k].classList.add('dumb-hide');
    }
  }

  // Toque num link de Short: abre como vídeo normal, sem passar pelo player de Shorts
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href*="/shorts/"]');
    if (!a) return;
    var m = a.getAttribute('href').match(/\/shorts\/([\w-]+)/);
    if (!m) return;
    e.preventDefault();
    e.stopPropagation();
    location.href = '/watch?v=' + m[1];
  }, true);

  function tick() {
    ensureStyle();
    if (!checkRoute()) return;
    purge();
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
    root.classList.toggle('dumb-retro', cfg.retro !== false);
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
