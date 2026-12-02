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
    'html body ytm-pivot-bar-item-renderer:has(.pivot-shorts),',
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
    'html.dumb-noalgo body ytm-pivot-bar-item-renderer:has(.pivot-w2w),',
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

    /* ===== Visual minimalista: flat, preto, sem divisórias, sem enfeites ===== */
    'html.dumb-retro.dumb-retro {color-scheme:dark;',
    '--yt-spec-base-background:#000!important; --yt-spec-raised-background:#000!important;',
    '--yt-spec-menu-background:#111!important; --yt-spec-general-background-a:#000!important;',
    '--yt-spec-general-background-b:#000!important; --yt-spec-general-background-c:#111!important;',
    '--yt-spec-text-primary:#f2f2f2!important; --yt-spec-text-secondary:#8a8a8a!important;',
    '--yt-spec-text-disabled:#555!important; --yt-spec-icon-active-other:#f2f2f2!important;',
    '--yt-spec-icon-inactive:#8a8a8a!important; --yt-spec-10-percent-layer:transparent!important;',
    '--yt-spec-badge-chip-background:#151515!important; --yt-spec-call-to-action:#f2f2f2!important;',
    '--yt-spec-brand-icon-active:#f2f2f2!important; --yt-spec-static-brand-red:#f2f2f2!important;',
    '--yt-spec-brand-background-solid:#000!important; --yt-spec-brand-background-primary:#000!important;',
    '--yt-spec-wordmark-text:#f2f2f2!important; --yt-spec-suggested-action:#151515!important}',
    'html.dumb-retro, html.dumb-retro body, html.dumb-retro ytm-app, html.dumb-retro ytm-pivot-bar-renderer,',
    'html.dumb-retro ytm-browse, html.dumb-retro ytm-search, html.dumb-retro ytm-watch,',
    'html.dumb-retro ytm-single-column-watch-next-results-renderer {background:#000!important}',
    /* a barra de cima do YouTube sai: o app já tem a dele, com busca */
    'html.dumb-retro ytm-mobile-topbar-renderer, html.dumb-retro .mobile-topbar-header {display:none!important}',
    /* sem avatares, selos, menus de três pontos e filtros do Início */
    'html.dumb-retro yt-decorated-avatar-view-model, html.dumb-retro .ytLockupMetadataViewModelAvatar,',
    'html.dumb-retro ytm-video-with-context-renderer ytm-profile-icon, html.dumb-retro ytm-compact-video-renderer ytm-profile-icon,',
    'html.dumb-retro ytm-media-item ytm-profile-icon, html.dumb-retro ytm-rich-item-renderer yt-avatar-shape,',
    'html.dumb-retro ytm-video-with-context-renderer yt-avatar-shape, html.dumb-retro yt-thumbnail-badge-view-model,',
    'html.dumb-retro yt-thumbnail-overlay-badge-view-model, html.dumb-retro .ytLockupMetadataViewModelMenuButton,',
    'html.dumb-retro ytm-menu-renderer.media-item-menu, html.dumb-retro ytm-feed-filter-chip-bar-renderer',
    '{display:none!important}',
    /* cada vídeo é só texto, com respiro e sem linha separando */
    'html.dumb-retro ytm-rich-item-renderer, html.dumb-retro ytm-video-with-context-renderer, html.dumb-retro ytm-compact-video-renderer, html.dumb-retro ytm-playlist-video-renderer, html.dumb-retro ytm-compact-playlist-renderer {margin:0!important;padding:14px 22px!important;border:0!important;',
    'background:transparent!important;box-shadow:none!important;min-height:0!important}',
    /* tudo dentro de um vídeo: sem recuo, sem altura travada, sem espaço reservado pra miniatura */
    'html.dumb-retro:not(.dumb-safe) :is(ytm-media-item, ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-playlist-video-renderer) * {margin:0!important;padding:0!important;min-height:0!important;max-height:none!important;',
    'max-width:100%!important;box-sizing:border-box!important;aspect-ratio:auto!important;border:0!important}',
    'html.dumb-retro:not(.dumb-safe) :is(ytm-rich-item-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-playlist-video-renderer, ytm-compact-playlist-renderer, ytm-compact-radio-renderer) {box-sizing:border-box!important;width:100%!important;max-width:100%!important}',
    'html.dumb-retro ytm-rich-grid-renderer [class*="row"], html.dumb-retro .rich-grid-row,',
    'html.dumb-retro ytm-rich-grid-renderer > div {margin-left:0!important;margin-right:0!important;padding-left:0!important;padding-right:0!important}',
    'html.dumb-retro:not(.dumb-safe) ytm-rich-item-renderer [class*="ytLockup"]:not(.ytLockupMetadataViewModelTitle),',
    'html.dumb-retro:not(.dumb-safe) yt-lockup-view-model, html.dumb-retro:not(.dumb-safe) yt-lockup-metadata-view-model {padding:0!important;margin-left:0!important;margin-right:0!important;',
    'margin-top:0!important;margin-bottom:0!important;min-height:0!important;border:0!important}',
    /* sem avatar do canal, sem três pontinhos e sem botões dentro da lista */
    'html.dumb-retro:not(.dumb-safe) :is(ytm-rich-item-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-playlist-video-renderer, ytm-compact-playlist-renderer, ytm-compact-radio-renderer) :is(ytm-menu-renderer, ytm-menu, ytm-channel-thumbnail-with-link-renderer,',
    '[class*="ChannelThumbnailWithLink"], .media-channel, .media-item-avatar, yt-avatar-shape, ytm-profile-icon,',
    '[class*="MenuButton"], .media-item-menu) {display:none!important}',
    'html.dumb-retro:not(.dumb-safe) :is(ytm-media-item, ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-playlist-video-renderer) button {display:none!important}',
    /* faixa de avatares das Inscrições */
    'html.dumb-retro :is(ytm-channel-list-sub-menu-renderer, ytm-channel-list-sub-menu-avatar-renderer,',
    '[class*="channel-list-sub-menu"], [class*="ChannelListSubMenu"]) {display:none!important}',
    'html.dumb-retro ytm-rich-item-renderer:active, html.dumb-retro ytm-video-with-context-renderer:active,',
    'html.dumb-retro ytm-compact-video-renderer:active {background:#111!important}',
    /* título: até 2 linhas, sem cortar letra no meio */
    'html.dumb-retro:not(.dumb-safe) :is(ytm-rich-item-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer)',
    ' :is([class*="Title"], [class*="title"], [class*="Heading"], [class*="heading"], [class*="headline"], h3, h4)',
    ' {max-height:none!important;height:auto!important}',
    'html.dumb-retro:not(.dumb-safe) :is(ytm-rich-item-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-playlist-video-renderer, ytm-compact-playlist-renderer, ytm-compact-radio-renderer) :is(h3, h4, .media-item-headline, .ytLockupMetadataViewModelTitle) {display:-webkit-box!important;',
    '-webkit-box-orient:vertical!important;-webkit-line-clamp:2!important;overflow:hidden!important;',
    'font-size:17px!important;line-height:23px!important;font-weight:400!important;color:#f2f2f2!important;height:auto!important;max-height:none!important;text-decoration:none!important}',
    'html.dumb-retro:not(.dumb-safe) :is(ytm-rich-item-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-playlist-video-renderer, ytm-compact-playlist-renderer, ytm-compact-radio-renderer) :is(h3, h4, .media-item-headline, .ytLockupMetadataViewModelTitle) * {font-size:inherit!important;',
    'line-height:inherit!important;font-weight:inherit!important;color:inherit!important;height:auto!important;max-height:none!important}',
    'html.dumb-retro:not(.dumb-safe) :is(ytm-rich-item-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-playlist-video-renderer, ytm-compact-playlist-renderer, ytm-compact-radio-renderer) :is(yt-content-metadata-view-model, .media-item-byline, ytm-badge-and-byline-renderer) {',
    'display:block!important;font-size:13px!important;line-height:18px!important;color:#7a7a7a!important;margin-top:4px!important}',
    'html.dumb-retro:not(.dumb-safe) :is(ytm-rich-item-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-playlist-video-renderer, ytm-compact-playlist-renderer, ytm-compact-radio-renderer) :is(yt-content-metadata-view-model, .media-item-byline, ytm-badge-and-byline-renderer) * {',
    'font-size:inherit!important;color:inherit!important}',
    /* barra de baixo: só as palavras, centralizadas */
    'html.dumb-retro ytm-pivot-bar-renderer {border:0!important;box-shadow:none!important}',
    'html.dumb-retro ytm-pivot-bar-item-renderer :is(svg, c3-icon, yt-icon, yt-icon-shape, img, yt-avatar-shape,',
    'ytm-profile-icon, [class*="icon"], [class*="Icon"], [class*="avatar"], [class*="Avatar"]) {display:none!important}',
    'html.dumb-retro ytm-pivot-bar-item-renderer .pivot-bar-item-tab {display:flex!important;flex-direction:column!important;',
    'align-items:center!important;justify-content:center!important;height:100%!important;padding:0!important}',
    'html.dumb-retro ytm-pivot-bar-item-renderer, html.dumb-retro ytm-pivot-bar-item-renderer * {font-size:14px!important;',
    'font-weight:400!important;color:#6f6f6f!important;text-transform:none!important;margin:0!important;line-height:1!important}',
    'html.dumb-retro ytm-pivot-bar-item-renderer [aria-selected="true"], html.dumb-retro ytm-pivot-bar-item-renderer [aria-selected="true"] *',
    '{color:#f2f2f2!important;font-weight:500!important}',
    /* botões da página do vídeo: pílulas lisas, sem borda */
    'html.dumb-retro ytm-app .yt-spec-button-shape-next:not(.html5-video-player *) {background:#151515!important;',
    'border:0!important;box-shadow:none!important;color:#f2f2f2!important}',
    'html.dumb-retro yt-badge-view-model, html.dumb-retro .badge-style-type-live-now, html.dumb-retro ytm-badge',
    '{filter:grayscale(1)!important}',
    'html.dumb-retro h2, html.dumb-retro yt-section-header-view-model {font-size:14px!important;font-weight:500!important;',
    'color:#8a8a8a!important}',

    /* Limite de scroll */
    '.dumb-cut {display:none!important}',
    'html.dumb-noload ytm-continuation-item-renderer {display:none!important}',
    '#dumb-bar {position:fixed!important;left:16px!important;right:16px!important;bottom:72px!important;',
    'z-index:2147483647!important;background:#151515!important;color:#9a9a9a!important;border:0!important;',
    'border-radius:16px!important;padding:12px 8px 12px 18px!important;display:flex!important;align-items:center!important;',
    'justify-content:space-between!important;font:400 14px/1.3 Roboto,Arial,sans-serif!important}',
    '#dumb-bar button {background:transparent!important;color:#f2f2f2!important;border:0!important;border-radius:10px!important;',
    'padding:6px 12px!important;font:500 14px Roboto,Arial,sans-serif!important}',
    '#dumb-bar button:disabled {color:#555!important}',
    '#dumb-wl {display:inline-block!important;margin:6px 16px 10px!important;padding:9px 16px!important;border:0!important;',
    'border-radius:18px!important;background:#1a1a1a!important;color:#f2f2f2!important;font:500 14px Roboto,Arial,sans-serif!important}',
    '#dumb-wl:active {background:#2a2a2a!important}',
    /* toque longo nos vídeos não seleciona texto nem abre menu do sistema */
    'ytm-rich-item-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer, yt-lockup-view-model',
    '{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}'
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

  /* Sem a barra do YouTube, tira o espaço que a página reservava pra ela (≈48px no topo). */
  var TOP_FIX = 'ytm-app, .page-container, #app, ytm-browse, ytm-search, ytm-watch, ytm-single-column-browse-results-renderer,' +
    'ytm-feed-filter-chip-bar-renderer, .player-container, #player-container-id, .sticky-player, ytm-header-bar,' +
    'ytm-chip-cloud-renderer, ytm-search-header-renderer, .single-column-browse-results-tabs';
  function fixTop() {
    if (!root.classList.contains('dumb-retro')) return;
    var els = [document.body];
    var list = document.querySelectorAll(TOP_FIX);
    for (var i = 0; i < list.length; i++) els.push(list[i]);
    for (var j = 0; j < els.length; j++) {
      var e = els[j];
      if (!e || e.dataset.dumbTop === '1') continue;
      var cs = getComputedStyle(e);
      var changed = false;
      if (parseFloat(cs.paddingTop) >= 40 && parseFloat(cs.paddingTop) <= 64) { e.style.setProperty('padding-top', '0px', 'important'); changed = true; }
      if (parseFloat(cs.marginTop) >= 40 && parseFloat(cs.marginTop) <= 64) { e.style.setProperty('margin-top', '0px', 'important'); changed = true; }
      if ((cs.position === 'sticky' || cs.position === 'fixed') && parseFloat(cs.top) >= 40 && parseFloat(cs.top) <= 64) {
        e.style.setProperty('top', '0px', 'important'); changed = true;
      }
      if (changed) e.dataset.dumbTop = '1';
    }
  }

  /* Faixas de avatares (canais das Inscrições etc.): qualquer bloco com 4+ imagens e nenhum vídeo */
  function hideAvatarStrips() {
    if (!root.classList.contains('dumb-retro')) return;
    var imgs = document.querySelectorAll('ytm-browse img, ytm-browse yt-avatar-shape');
    var boxes = [], counts = [];
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].closest(ITEM)) continue;
      // sobe até o maior bloco que ainda não tem nenhum vídeo dentro
      var box = imgs[i], p = box.parentElement;
      while (p && p !== document.body && !/^YTM-(APP|BROWSE)$/.test(p.tagName) && !p.querySelector(ITEM)) {
        box = p; p = p.parentElement;
      }
      if (box === imgs[i]) continue;
      var k = boxes.indexOf(box);
      if (k < 0) { boxes.push(box); counts.push(1); } else counts[k]++;
    }
    for (var j = 0; j < boxes.length; j++) {
      if (counts[j] >= 4 && (boxes[j].innerText || '').trim().length < 300) boxes[j].classList.add('dumb-hide');
    }
  }

  /* Vão no topo das listas: zera o espaço que sobra acima do primeiro vídeo */
  function fixGap() {
    if (!root.classList.contains('dumb-retro') || location.pathname === '/watch') return;
    var all = document.querySelectorAll(ITEM), first = null;
    for (var i = 0; i < all.length; i++) {
      if (all[i].offsetParent !== null && !(all[i].parentElement && all[i].parentElement.closest(ITEM))) { first = all[i]; break; }
    }
    if (!first) return;
    if (first.getBoundingClientRect().top + window.scrollY < 24) return;
    for (var e = first.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      var cs = getComputedStyle(e);
      if (parseFloat(cs.paddingTop) > 12) e.style.setProperty('padding-top', '0px', 'important');
      if (parseFloat(cs.marginTop) > 12) e.style.setProperty('margin-top', '0px', 'important');
      for (var sib = e.previousElementSibling; sib; sib = sib.previousElementSibling) {
        if (sib.offsetHeight > 12 && !(sib.innerText || '').trim() && !sib.querySelector('img, video, input, svg')) {
          sib.style.setProperty('display', 'none', 'important');
        }
      }
    }
  }

  /* Diagnóstico: esqueleto da página (só nomes de elementos e classes, nenhum texto ou link) */
  function skeleton() {
    var out = [], n = 0;
    (function walk(el, depth) {
      if (n > 2500 || depth > 40) return;
      if (el.offsetParent === null && el !== document.body && getComputedStyle(el).position !== 'fixed') return;
      n++;
      var cls = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).slice(0, 4).join('.');
      var r = el.getBoundingClientRect();
      out.push(new Array(depth + 1).join(' ') + el.tagName.toLowerCase() + (cls ? '.' + cls : '') +
        ' [' + Math.round(r.left) + ',' + Math.round(r.top + window.scrollY) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ']');
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) walk(c, depth + 1);
    })(document.body, 0);
    return location.pathname + '\n' + out.join('\n');
  }

  var TITLE_SEL = '.ytLockupMetadataViewModelTitle, .media-item-headline, h3, h4';
  function unclipTitles(list) {
    if (!root.classList.contains('dumb-retro') || root.classList.contains('dumb-safe')) return;
    var done = 0;
    for (var i = 0; i < list.length && done < 40; i++) {
      var item = list[i];
      if (item.classList.contains('dumb-cut') || item.classList.contains('dumb-hide')) continue;
      var t = item.querySelector(TITLE_SEL);
      if (!t || !(t.textContent || '').trim()) continue;
      if (item.dataset.dumbUnclip === t.textContent.length + '') continue;   // já tratado
      item.dataset.dumbUnclip = t.textContent.length + '';
      done++;
      // desce até o elemento de texto mais fundo e sobe destravando quem corta
      var deep = t;
      while (deep.firstElementChild) deep = deep.firstElementChild;
      for (var e = deep; e && e !== item; e = e.parentElement) {
        var cs = getComputedStyle(e);
        var clips = cs.overflow !== 'visible' || cs.overflowY !== 'visible';
        var fixed = cs.maxHeight !== 'none' || (e.style.height && e.style.height !== 'auto');
        if ((clips || fixed) && e.scrollHeight > e.clientHeight + 1) {
          e.style.setProperty('max-height', 'none', 'important');
          e.style.setProperty('height', 'auto', 'important');
          if (!/box|flow-root/.test(cs.display) && e !== t) e.style.setProperty('overflow', 'visible', 'important');
        }
      }
    }
  }

  var safeChecks = 0;
  function safetyCheck(list) {
    if (!root.classList.contains('dumb-retro') || root.classList.contains('dumb-safe')) return;
    var shown = 0, flat = 0;
    for (var i = 0; i < list.length && shown < 12; i++) {
      if (list[i].classList.contains('dumb-cut') || list[i].classList.contains('dumb-hide')) continue;
      shown++;
      // um vídeo de verdade tem pelo menos título + linha do canal; menos que 40px = conteúdo esmagado
      if (list[i].offsetHeight < 40 || !(list[i].innerText || '').trim()) flat++;
    }
    // espera o conteúdo carregar (algumas voltas) antes de julgar
    if (shown >= 3 && flat * 2 >= shown) {
      if (++safeChecks >= 3) root.classList.add('dumb-safe');
    } else {
      safeChecks = 0;
    }
  }

  function tick() {
    ensureStyle();
    if (!checkRoute()) return;
    purge();
    hideAvatarStrips();
    fixTop();
    fixGap();
    var exempt = exemptPage();
    var list = items();
    safetyCheck(list);
    unclipTitles(list);
    watchButton();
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

  /* ---------- Assistir mais tarde ---------- */
  function toast(msg) { try { window.DumbBridge.toast(msg); } catch (e) {} }
  function haptic() { try { window.DumbBridge.haptic(); } catch (e) {} }
  function readCookie(name) {
    var m = document.cookie.match('(?:^|; )' + name.replace(/[.$?*|{}()[\]\\/+^]/g, '\\$&') + '=([^;]*)');
    return m ? decodeURIComponent(m[1]) : null;
  }
  function sha1hex(text) {
    return crypto.subtle.digest('SHA-1', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }
  function videoIdFrom(el) {
    var a = el && el.querySelector('a[href*="watch?v="], a[href*="/watch?"]');
    if (!a) return null;
    var m = a.getAttribute('href').match(/[?&]v=([\w-]{6,})/);
    return m ? m[1] : null;
  }

  // Mesmo pedido que o próprio site faz ao tocar em "Salvar em Assistir mais tarde"
  function saveWatchLater(id) {
    var Y = window.ytcfg;
    var key = Y && Y.get && Y.get('INNERTUBE_API_KEY');
    var ctx = Y && Y.get && Y.get('INNERTUBE_CONTEXT');
    var sid = readCookie('SAPISID') || readCookie('__Secure-3PAPISID');
    if (!sid) return Promise.reject('login');
    if (!key || !ctx) return Promise.reject('cfg');
    var ts = Math.floor(Date.now() / 1000), origin = location.origin;
    return sha1hex(ts + ' ' + sid + ' ' + origin).then(function (hash) {
      return fetch('/youtubei/v1/browse/edit_playlist?key=' + key + '&prettyPrint=false', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'SAPISIDHASH ' + ts + '_' + hash,
          'X-Origin': origin,
          'X-Goog-AuthUser': String(Y.get('SESSION_INDEX') || 0),
          'X-Youtube-Client-Name': String(Y.get('INNERTUBE_CONTEXT_CLIENT_NAME') || 2),
          'X-Youtube-Client-Version': String(Y.get('INNERTUBE_CLIENT_VERSION') || '')
        },
        body: JSON.stringify({ context: ctx, playlistId: 'WL',
          actions: [{ addedVideoId: id, action: 'ACTION_ADD_VIDEO' }] })
      });
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) throw 'login';
      if (!r.ok) throw 'http' + r.status;
      return r.json();
    }).then(function (j) {
      if (j && j.status && j.status !== 'STATUS_SUCCEEDED') throw j.status;
      return j;
    });
  }

  // Plano B: abre o menu escondido do vídeo e toca na opção certa
  var WL_TEXT = /assistir mais tarde|watch later/i;
  function saveViaMenu(item) {
    return new Promise(function (resolve, reject) {
      var btn = item.querySelector('ytm-menu-renderer button, [class*="MenuButton"] button, button[class*="MenuButton"], .media-item-menu button');
      if (!btn) return reject('nomenu');
      btn.click();
      var tries = 0;
      var t = setInterval(function () {
        var opts = document.querySelectorAll('ytm-menu-service-item-renderer, ytm-menu-item, [role="menuitem"], yt-list-item-view-model, .menu-item');
        for (var i = 0; i < opts.length; i++) {
          if (WL_TEXT.test(opts[i].textContent || '')) {
            clearInterval(t);
            (opts[i].querySelector('button') || opts[i]).click();
            return resolve();
          }
        }
        if (++tries > 15) { clearInterval(t); reject('noopt'); }
      }, 100);
    });
  }

  function doSave(id, item) {
    if (!id) return;
    haptic();
    saveWatchLater(id).then(function () {
      toast('Salvo em Assistir mais tarde');
    }).catch(function (err) {
      if (err === 'login') { toast('Entre na sua conta pra salvar'); return; }
      if (!item) { toast('Não consegui salvar agora'); return; }
      saveViaMenu(item).then(function () { toast('Salvo em Assistir mais tarde'); })
        .catch(function () { toast('Não consegui salvar agora'); });
    });
  }

  // Segurar o dedo num vídeo da lista = salvar
  var lp = { timer: null, x: 0, y: 0, fired: false };
  document.addEventListener('touchstart', function (e) {
    var it = e.target.closest && e.target.closest(ITEM);
    if (!it) return;
    var outer = it.closest('ytm-rich-item-renderer') || it;
    var t = e.touches[0];
    lp.x = t.clientX; lp.y = t.clientY; lp.fired = false;
    clearTimeout(lp.timer);
    lp.timer = setTimeout(function () {
      lp.fired = true;
      outer.style.transition = 'background .2s';
      outer.style.background = '#1c1c1c';
      setTimeout(function () { outer.style.background = ''; }, 350);
      doSave(videoIdFrom(outer), outer);
    }, 550);
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', function (e) {
    var t = e.touches[0];
    if (Math.abs(t.clientX - lp.x) > 10 || Math.abs(t.clientY - lp.y) > 10) clearTimeout(lp.timer);
  }, { passive: true, capture: true });
  ['touchend', 'touchcancel'].forEach(function (ev) {
    document.addEventListener(ev, function () { clearTimeout(lp.timer); }, { passive: true, capture: true });
  });
  // depois do toque longo, o "clique" que vem junto não abre o vídeo
  document.addEventListener('click', function (e) {
    if (lp.fired) { lp.fired = false; e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('contextmenu', function (e) {
    if (e.target.closest && e.target.closest(ITEM)) e.preventDefault();
  }, true);

  // Botão na tela do vídeo
  function watchButton() {
    if (location.pathname !== '/watch') return;
    var id = (location.search.match(/[?&]v=([\w-]{6,})/) || [])[1];
    var btn = document.getElementById('dumb-wl');
    if (btn && btn.dataset.vid === id && document.body.contains(btn)) return;
    if (btn) btn.remove();
    var anchor = document.querySelector('ytm-slim-video-metadata-section-renderer, ytm-slim-video-information-renderer, ytm-video-description-header-renderer');
    if (!anchor || !id) return;
    btn = document.createElement('button');
    btn.id = 'dumb-wl';
    btn.dataset.vid = id;
    btn.textContent = '+  Assistir mais tarde';
    btn.onclick = function (e) { e.preventDefault(); e.stopPropagation(); doSave(id, null); };
    anchor.insertAdjacentElement('afterend', btn);
  }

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

  window.__dumb = { apply: apply, tick: tick, skeleton: skeleton };
  apply(NEW_CFG);
  setInterval(tick, 700);
  var scrollQueued = false;
  window.addEventListener('scroll', function () {
    if (scrollQueued) return;
    scrollQueued = true;
    setTimeout(function () { scrollQueued = false; tick(); }, 250);
  }, { passive: true });
})();
