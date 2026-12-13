/* vloxsin site: live Discord + Spotify profile, synced lyrics, code-locked editor */
(function () {
  'use strict';

  var LOCK_HASH = '8b3f326cff9eee66589a066a667f8d522ee6668b1ae92d4387a35b67dca3863c';

  var DEFAULTS = {
    version: 2, lockHash: LOCK_HASH, discordId: '920553087696011285',
    tab: { title: 'Vloxsin', typing: false, iconLock: true, iconUrl: 'assets/sparkle.png' },
    enter: { show: true, text: 'click to enter' },
    theme: { preset: 'light', bg: '#ffffff', card: '#ffffff', ink: '#0b0b0b', soft: '#3a3a3a', mute: '#8a8a8a', line: '#e4e4e4', accent: '#0b0b0b',
      font: 'Montserrat', radius: 26, grayscalePfp: true, bgImage: '', bgDim: 0, bgBlur: 0, glass: false, effect: 'none', dots: true, layout: 'panel',
      wallpaper: 'none', wallSpeed: 1, fontName: '', fontMsg: '', fontWidgets: '', fontSocials: '',
      grad: { a: '#ff6ec4', b: '#7873f5', c: '', angle: 135, animate: true }, gradBg: false, gradName: false, gradSocials: false, gradBadges: false, gradButtons: false, gradBorder: false },
    hero: { show: true, words: ['vloxsin', 'caulculas', 'fear.moe.page'], cue: 'scroll for information', bannerLock: false, bannerUrl: '', halftone: true },
    profile: { name: 'Vloxsin', nameLock: true, avatarLock: false, avatarUrl: 'assets/avatar.png', decoShow: true, decoLock: false, decoUrl: '',
      statusDot: true, tagline: 'If I die unknown and a virgin atleast I tried', location: 'Earth', bio: [] },
    badges: [],
    links: [],
    socials: { style: 'chips', color: 'ink', custom: '#0b0b0b', size: 16 },
    music: { show: true, mode: 'live', lyrics: true, autoplay: true, volume: 0.3, shuffle: false, queue: [] },
    widgets: [],
    stickers: [],
    credit: { text: 'designed by', name: 'hail codax!' }
  };

  var ICONS = {
    discord: 'fa-brands fa-discord', tiktok: 'fa-brands fa-tiktok', roblox: 'svg:roblox', youtube: 'fa-brands fa-youtube',
    x: 'fa-brands fa-x-twitter', instagram: 'fa-brands fa-instagram', github: 'fa-brands fa-github', spotify: 'fa-brands fa-spotify',
    steam: 'fa-brands fa-steam', twitch: 'fa-brands fa-twitch', snapchat: 'fa-brands fa-snapchat', telegram: 'fa-brands fa-telegram',
    soundcloud: 'fa-brands fa-soundcloud', reddit: 'fa-brands fa-reddit', pinterest: 'fa-brands fa-pinterest', kick: 'fa-solid fa-k',
    guns: 'fa-solid fa-gun', email: 'fa-solid fa-envelope', website: 'fa-solid fa-globe', link: 'fa-solid fa-link',
    facebook: 'fa-brands fa-facebook', threads: 'fa-brands fa-threads', bluesky: 'fa-brands fa-bluesky', linkedin: 'fa-brands fa-linkedin',
    whatsapp: 'fa-brands fa-whatsapp', paypal: 'fa-brands fa-paypal', patreon: 'fa-brands fa-patreon', tumblr: 'fa-brands fa-tumblr',
    mastodon: 'fa-brands fa-mastodon', medium: 'fa-brands fa-medium', behance: 'fa-brands fa-behance', dribbble: 'fa-brands fa-dribbble',
    figma: 'fa-brands fa-figma', itch: 'fa-brands fa-itch-io', xbox: 'fa-brands fa-xbox', playstation: 'fa-brands fa-playstation',
    battlenet: 'fa-brands fa-battle-net', lastfm: 'fa-brands fa-lastfm', applemusic: 'fa-brands fa-apple', vk: 'fa-brands fa-vk',
    snap: 'fa-brands fa-snapchat', namemc: 'fa-solid fa-cube', minecraft: 'fa-solid fa-cubes', linktree: 'fa-solid fa-tree', cashapp: 'fa-solid fa-dollar-sign',
    kofi: 'fa-solid fa-mug-hot', phone: 'fa-solid fa-phone'
  };
  // brand colours for "Brand colours" mode
  var BRAND = { discord: '#5865f2', tiktok: '#000000', roblox: '#000000', youtube: '#ff0000', x: '#000000', instagram: '#e1306c', github: '#181717',
    spotify: '#1db954', steam: '#171a21', twitch: '#9146ff', kick: '#53fc18', snapchat: '#f7c600', snap: '#f7c600', telegram: '#26a5e4', soundcloud: '#ff5500',
    reddit: '#ff4500', pinterest: '#e60023', guns: '#8b5cf6', facebook: '#1877f2', threads: '#000000', bluesky: '#1185fe', linkedin: '#0a66c2',
    whatsapp: '#25d366', paypal: '#003087', patreon: '#ff424d', tumblr: '#36465d', mastodon: '#6364ff', medium: '#000000', behance: '#1769ff',
    dribbble: '#ea4c89', figma: '#f24e1e', itch: '#fa5c5c', xbox: '#107c10', playstation: '#003791', battlenet: '#148eff', lastfm: '#d51007',
    applemusic: '#fa243c', vk: '#0077ff', cashapp: '#00d632', kofi: '#ff5e5b', linktree: '#43e660' };
  // logos Font Awesome doesn't have, drawn in the text colour
  var SVGS = {
    roblox: '<path fill-rule="evenodd" transform="rotate(15 12 12)" d="M2.6 2.6h18.8v18.8H2.6zM8.85 8.85h6.3v6.3h-6.3z"/>'
  };
  function iconNode(cls) {
    cls = String(cls || 'fa-solid fa-link');
    if (cls.indexOf('svg:') === 0 && SVGS[cls.slice(4)]) {
      var sp = document.createElement('span'); sp.className = 'ico-svg';
      sp.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + SVGS[cls.slice(4)] + '</svg>';
      return sp;
    }
    var i = document.createElement('i'); i.className = cls; return i;
  }

  var $ = function (id) { return document.getElementById(id); };
  function h(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(base, over) {
    if (Array.isArray(base) || Array.isArray(over) || typeof base !== 'object' || base === null || typeof over !== 'object' || over === null)
      return over === undefined ? clone(base) : clone(over);
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = merge(base[k], over[k]); });
    Object.keys(over).forEach(function (k) { if (!(k in out)) out[k] = clone(over[k]); });
    return out;
  }
  // links go only to web, mail or discord addresses; pictures only from the web or this site
  function safeHref(u) { u = String(u || '').trim(); return /^(https?:|mailto:)/i.test(u) ? u : (u && !/^[a-z]+:/i.test(u) ? 'https://' + u : ''); }
  function safeSrc(u) {
    u = String(u || '').trim(); if (!u) return '';
    if (Site.localFiles[u]) return Site.localFiles[u];
    if (/^(https?:|blob:|data:image\/|data:audio\/)/i.test(u)) return u;
    if (/^[a-z]+:/i.test(u)) return '';
    return u.replace(/^\/+/, '');
  }
  function isVideo(u) { return /\.(mp4|webm|mov)(\?|#|$)/i.test(u || ''); }
  function fmt(ms) { var t = Math.max(0, Math.floor((ms || 0) / 1000)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var Site = window.Site = {
    cfg: null, presence: null, user: null, editing: false, entered: false, localFiles: {},
    icons: ICONS, brand: BRAND, iconNode: iconNode, defaults: DEFAULTS, merge: merge, safeSrc: safeSrc,
    onEdit: null
  };

  /* ---------------- data from Discord (Lanyard) ---------------- */
  var ws = null, wsId = null, hb = null, retry = 1000;
  function connect(retrying) {
    var id = String(Site.cfg.discordId || '').trim();
    if (id === wsId && ws) return;
    if (ws) { try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; }
    clearInterval(hb);
    if (id !== wsId) { wsId = id; Site.presence = null; Site.user = null; Site.lanyard = 'off'; }
    if (!/^\d{15,22}$/.test(id)) { onPresence(null); return; }
    if (!retrying) Site.lanyard = 'connecting';
    fetch('https://api.lanyard.rest/v1/users/' + id).then(function (r) { return r.json(); }).then(function (j) {
      if (wsId !== id) return;
      if (j && j.success) onPresence(j.data);
      else { Site.lanyard = 'not-monitored'; notify(); }
    }).catch(function () {});
    try { ws = new WebSocket('wss://api.lanyard.rest/socket'); } catch (e) { return; }
    ws.onmessage = function (e) {
      var m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.op === 1) {
        clearInterval(hb);
        hb = setInterval(function () { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ op: 3 })); }, m.d.heartbeat_interval);
        ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: id } }));
        retry = 1000;
      } else if (m.op === 0 && (m.t === 'INIT_STATE' || m.t === 'PRESENCE_UPDATE') && m.d && m.d.discord_user) {
        onPresence(m.d);
      }
    };
    ws.onclose = function () {
      clearInterval(hb); ws = null;
      if (wsId === id) setTimeout(function () { if (wsId === id && !ws) connect(true); }, retry = Math.min(retry * 2, 30000));
    };
  }
  function onPresence(p) {
    Site.presence = p; Site.user = p ? p.discord_user : null;
    if (p) Site.lanyard = 'ok';
    renderProfile(); renderHero(); renderTab(); renderWidgets(); music.decide();
    notify();
  }
  function notify() { if (Site.onPresence) try { Site.onPresence(); } catch (e) {} }

  function discordAvatar(size) {
    var u = Site.user; if (!u || !u.avatar) return '';
    var anim = u.avatar.indexOf('a_') === 0;
    return 'https://cdn.discordapp.com/avatars/' + u.id + '/' + u.avatar + '.' + (anim ? 'gif' : 'png') + '?size=' + (size || 512);
  }
  function avatarSrc() {
    var p = Site.cfg.profile;
    if (p.avatarLock && p.avatarUrl) return safeSrc(p.avatarUrl);
    return discordAvatar(512) || safeSrc(p.avatarUrl) || 'assets/avatar.png';
  }
  function decoSrc() {
    var p = Site.cfg.profile; if (!p.decoShow) return '';
    if (p.decoLock) return safeSrc(p.decoUrl);
    var d = Site.user && Site.user.avatar_decoration_data;
    return d && d.asset ? 'https://cdn.discordapp.com/avatar-decoration-presets/' + d.asset + '.png?size=240&passthrough=true' : (p.decoUrl ? safeSrc(p.decoUrl) : '');
  }
  Site.avatarSrc = avatarSrc; Site.discordAvatar = discordAvatar;

  /* ---------------- rendering ---------------- */
  var fontsLoaded = { Montserrat: 1 };
  function loadFont(name) {
    var f = String(name || '').replace(/[^a-zA-Z0-9 ]/g, '').trim();
    if (!f) return '';
    if (!fontsLoaded[f]) {
      fontsLoaded[f] = 1;
      document.head.appendChild(h('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=' + f.replace(/ /g, '+') + ':wght@400;500;600;700;800&display=swap' }));
    }
    return f;
  }
  function renderTheme() {
    var t = Site.cfg.theme, r = document.documentElement.style;
    ['bg', 'card', 'ink', 'soft', 'mute', 'line', 'accent'].forEach(function (k) { if (t[k]) r.setProperty('--' + k, t[k]); });
    r.setProperty('--radius', (+t.radius || 0) + 'px');
    var f = loadFont(t.font) || 'Montserrat';
    r.setProperty('--font', '"' + f + '"');
    [['fontName', '--font-name'], ['fontMsg', '--font-msg'], ['fontWidgets', '--font-w'], ['fontSocials', '--font-soc']].forEach(function (x) {
      var g = loadFont(t[x[0]]);
      if (g) r.setProperty(x[1], '"' + g + '"'); else r.removeProperty(x[1]);
    });
    // gradient
    var gr = t.grad || {}, cols = [gr.a, gr.b, gr.c].filter(function (c) { return /^#[0-9a-f]{3,8}$/i.test(c || ''); });
    if (cols.length === 1) cols.push(cols[0]);
    if (!cols.length) cols = ['#ff6ec4', '#7873f5'];
    var ang = (+gr.angle || 0) + 'deg';
    r.setProperty('--grad', 'linear-gradient(' + ang + ', ' + cols.join(', ') + ')');
    r.setProperty('--grad-loop', 'linear-gradient(' + ang + ', ' + cols.concat(cols.slice(0, -1).reverse()).join(', ') + ')');
    r.setProperty('--grad-a', cols[0]);
    var bc = document.body.classList;
    [['gradBg', 'g-bg'], ['gradName', 'g-name'], ['gradSocials', 'g-soc'], ['gradBadges', 'g-badge'], ['gradButtons', 'g-btn'], ['gradBorder', 'g-border']].forEach(function (x) { bc.toggle(x[1], !!t[x[0]]); });
    bc.toggle('g-anim', !!gr.animate && !reduce);
    // live wallpaper
    var wall = $('wall');
    if (wall) { wall.className = 'wall w-' + (t.wallpaper || 'none'); wall.style.setProperty('--ws', String(Math.max(.2, +t.wallSpeed || 1))); }
    document.querySelector('meta[name=theme-color]').setAttribute('content', t.bg || '#ffffff');
    document.body.classList.toggle('gray', !!t.grayscalePfp);
    document.body.classList.toggle('glass', !!t.glass);
    $('dots').style.display = t.dots === false ? 'none' : '';
    var bi = safeSrc(t.bgImage), bg = $('bgimg');
    bg.innerHTML = ''; bg.style.backgroundImage = '';
    var yt = String(t.bgImage || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/);
    if (yt) { bi = 'yt'; bg.appendChild(h('iframe', { class: 'yt', src: 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?autoplay=1&mute=1&loop=1&playlist=' + yt[1] + '&controls=0&showinfo=0&modestbranding=1&playsinline=1&rel=0', allow: 'autoplay; encrypted-media', tabindex: '-1', title: 'background' })); }
    else if (bi && isVideo(bi)) bg.appendChild(h('video', { src: bi, autoplay: true, muted: true, loop: true, playsinline: true }));
    else if (bi) bg.style.backgroundImage = 'url("' + bi.replace(/"/g, '%22') + '")';
    bg.style.filter = t.bgBlur ? 'blur(' + (+t.bgBlur) + 'px)' : '';
    bg.style.inset = t.bgBlur ? -(+t.bgBlur * 2) + 'px' : '0';
    $('bgfx').style.setProperty('--dim', (+t.bgDim || 0) / 100);
    $('bgfx').classList.toggle('on', !!bi);
    fx.set(t.effect);
  }

  var typeRun = 0;
  function renderHero() {
    var c = Site.cfg.hero;
    $('top').style.display = c.show === false ? 'none' : '';
    $('cue').textContent = c.cue || '';
    $('banner').classList.toggle('halftone', !!c.halftone);
    var src = c.bannerLock && c.bannerUrl ? safeSrc(c.bannerUrl) : avatarSrc();
    var art = $('art');
    if (art.dataset.src !== src) {
      art.dataset.src = src; art.innerHTML = ''; art.style.backgroundImage = '';
      if (isVideo(src)) art.appendChild(h('video', { src: src, autoplay: true, muted: true, loop: true, playsinline: true }));
      else if (src) art.style.backgroundImage = 'url("' + src.replace(/"/g, '%22') + '")';
    }
    var w = JSON.stringify(c.words || []);
    if (w !== $('type').dataset.words) { $('type').dataset.words = w; if (Site.entered) startTyping(); }
  }
  function startTyping() {
    var words = (Site.cfg.hero.words || []).filter(Boolean), el = $('type'), run = ++typeRun;
    if (!words.length) { el.textContent = ''; return; }
    var w = 0, i = 0, dir = 1;
    (function step() {
      if (run !== typeRun) return;
      var word = words[w % words.length];
      i += dir; el.textContent = word.slice(0, i);
      if (dir > 0 && i >= word.length) { dir = -1; return setTimeout(step, words.length > 1 ? 2400 : 1e9); }
      if (dir < 0 && i <= 0) { dir = 1; w++; return setTimeout(step, 450); }
      setTimeout(step, dir > 0 ? 130 : 60);
    })();
  }

  function renderProfile() {
    var p = Site.cfg.profile, u = Site.user;
    var name = (!p.nameLock && u && (u.global_name || u.display_name || u.username)) || p.name || '';
    $('name').textContent = name;
    var pfp = $('pfp'), src = avatarSrc();
    if (pfp.getAttribute('src') !== src) pfp.src = src;
    pfp.alt = name;
    var d = decoSrc(), deco = $('deco');
    deco.hidden = !d; if (d && deco.getAttribute('src') !== d) deco.src = d;
    var st = $('status'), s = Site.presence && Site.presence.discord_status;
    st.hidden = !(p.statusDot && s);
    st.className = 'status st-' + (s || 'offline');
    $('tagline').textContent = p.tagline || '';
    $('tagline').style.display = p.tagline ? '' : 'none';

    var b = $('badges'); b.innerHTML = '';
    (Site.cfg.badges || []).forEach(function (x) {
      if (!x.show) return;
      var icon = /^(https?:|assets\/|blob:|data:image)/.test(x.icon || '') ? h('img', { src: safeSrc(x.icon), alt: '' }) : h('i', { class: x.icon || 'fa-solid fa-star' });
      b.appendChild(h('span', { class: 'badge', 'data-tip': x.label || '', 'aria-label': x.label || '', style: 'color:' + (x.color || 'inherit') }, [icon]));
    });

    var m = $('meta'); m.innerHTML = '';
    var so = Site.cfg.socials || {};
    m.className = 'meta soc-' + (so.style || 'chips') + ' socc-' + (so.color || 'ink');
    m.style.setProperty('--soc-size', (+so.size || 16) + 'px');
    if (so.color === 'custom' && so.custom) m.style.setProperty('--soc-col', so.custom); else m.style.removeProperty('--soc-col');
    if (p.location) m.appendChild(h('span', null, [h('i', { class: 'fa-solid fa-location-dot' }), p.location]));
    (Site.cfg.links || []).forEach(function (l) {
      var href = safeHref(l.url); if (!href) return;
      var icon = l.type === 'custom' ? (l.icon || 'fa-solid fa-link') : (ICONS[l.type] || ICONS.link);
      var a = h('a', { href: href, target: '_blank', rel: 'noopener', title: l.label || l.type, 'aria-label': l.label || l.type }, [iconNode(icon), h('span', { class: 'lb', text: l.label || '' })]);
      var c = l.color || (so.color === 'brand' ? BRAND[l.type] : '');
      if (c) a.style.setProperty('--c', c);
      if (l.font) a.style.fontFamily = '"' + loadFont(l.font) + '", var(--font-soc, var(--font))';
      m.appendChild(a);
    });

    var bio = $('bio'); bio.innerHTML = '';
    var paras = (p.bio || []).filter(function (x) { return String(x).trim(); });
    paras.forEach(function (t) { bio.appendChild(h('p', { text: t })); });
    bio.classList.toggle('one', paras.length < 2);
    bio.style.display = paras.length ? '' : 'none';
  }

  /* side widgets */
  var clockTimer = null;
  function renderWidgets() {
    var side = $('side'); side.innerHTML = '';
    var list = (Site.cfg.widgets || []);
    // layouts: panel = card with the Discord status at the side, long = one long card,
    // bubble = your Discord status as a thought bubble inside the card
    var lay = ({ panel: 1, long: 1, bubble: 1 })[Site.cfg.theme.layout] ? Site.cfg.theme.layout : 'panel';
    $('grid').setAttribute('data-layout', lay);
    renderThought(lay);
    list.forEach(function (w, i) {
      if (lay !== 'panel' && w.type === 'discord') return;
      var node = widget(w);
      if (node) { node.setAttribute('data-reveal', ''); node.style.setProperty('--i', i + 1); if (Site.revealed) node.classList.add('in'); side.appendChild(node); }
    });
    $('grid').classList.toggle('has-side', side.children.length > 0 && lay !== 'long');
    clearInterval(clockTimer);
    if (side.querySelector('[data-tz]')) { tickClocks(); clockTimer = setInterval(tickClocks, 1000); }
  }
  function renderThought(lay) {
    var th = $('thought'); if (!th) return;
    var u = Site.user, pr = Site.presence || {}, txt = '';
    if (lay === 'bubble' && u) {
      var acts = pr.activities || [], custom = acts.filter(function (a) { return a.type === 4; })[0];
      if (custom && (custom.state || custom.emoji)) txt = ((custom.emoji && !custom.emoji.id ? custom.emoji.name + ' ' : '') + (custom.state || '')).trim();
    }
    th.innerHTML = '';
    if (!txt) { th.hidden = true; return; }
    var st = pr.discord_status || 'offline';
    th.appendChild(h('span', { class: 'status st-' + st }));
    th.appendChild(h('span', { class: 'tt', text: txt }));
    th.hidden = false;
  }
  function tickClocks() {
    document.querySelectorAll('[data-tz]').forEach(function (n) {
      try { n.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: n.dataset.sec ? '2-digit' : undefined, timeZone: n.dataset.tz || undefined }); }
      catch (e) { n.textContent = new Date().toLocaleTimeString(); }
    });
  }
  function widget(w) {
    var card = function (cls, kids) { return h('div', { class: 'card w ' + cls }, kids); };
    switch (w.type) {
      case 'discord': {
        var u = Site.user, pr = Site.presence;
        if (!u) return card('w-dc-empty', [h('h3', { text: w.title || 'Discord' }), h('p', { text: 'Status shows up once Discord is connected.' })]);
        var status = pr.discord_status || 'offline';
        var acts = pr.activities || [], custom = acts.filter(function (a) { return a.type === 4; })[0];
        var main = acts.filter(function (a) { return a.type !== 4 && a.type !== 2; })[0];
        var kids = [h('div', { class: 'w-dc' }, [
          h('div', { class: 'av' }, [h('img', { src: discordAvatar(128) || avatarSrc(), alt: '' }), h('span', { class: 'status st-' + status })]),
          h('div', null, [h('b', { text: u.global_name || u.username }), h('small', { text: '@' + u.username + ' · ' + ({ online: 'online', idle: 'idle', dnd: 'do not disturb', offline: 'offline' }[status] || status) }),
            custom && (custom.state || custom.emoji) ? h('div', { class: 'cs', text: ((custom.emoji && !custom.emoji.id ? custom.emoji.name + ' ' : '') + (custom.state || '')).trim() }) : null])
        ])];
        if (w.showActivity !== false && main) {
          var img = null, ai = main.assets && main.assets.large_image;
          if (ai) {
            if (ai.indexOf('mp:external/') === 0) img = 'https://media.discordapp.net/external/' + ai.slice(12);
            else if (main.application_id && !/:/.test(ai)) img = 'https://cdn.discordapp.com/app-assets/' + main.application_id + '/' + ai + '.png';
          }
          kids.push(h('div', { class: 'w-act' }, [img ? h('img', { src: img, alt: '' }) : h('div', { class: 'ai' }, [h('i', { class: 'fa-solid fa-gamepad' })]),
            h('div', null, [h('b', { text: (main.type === 3 ? 'Watching ' : main.type === 1 ? 'Streaming ' : 'Playing ') + main.name }),
              main.details ? h('span', { text: main.details }) : null, main.state ? h('span', { text: main.state }) : null])]));
        }
        return card('', kids);
      }
      case 'clock':
        return card('w-clock', [h('h3', { text: w.title || 'local time' }), h('div', { class: 't', 'data-tz': w.tz || '', 'data-sec': w.seconds ? '1' : null })]);
      case 'text':
        return card('', [w.title ? h('h3', { text: w.title }) : null, h('p', { text: w.text || '' })]);
      case 'link': {
        var href = safeHref(w.url); if (!href) return null;
        var n = h('a', { class: 'card w w-link', href: href, target: '_blank', rel: 'noopener' }, [iconNode(w.icon || 'fa-solid fa-arrow-up-right-from-square'),
          h('div', null, [h('b', { text: w.title || href }), w.text ? h('span', { text: w.text }) : null])]);
        return n;
      }
      case 'image': {
        var s = safeSrc(w.src); if (!s) return null;
        var im = h('img', { src: s, alt: w.title || '' }), href2 = safeHref(w.url);
        return href2 ? h('a', { class: 'card w w-img', href: href2, target: '_blank', rel: 'noopener' }, [im]) : card('w-img', [im]);
      }
      case 'video': {
        var m = String(w.url || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
        if (!m) return null;
        return card('w-vid', [h('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + m[1], title: w.title || 'video', allow: 'encrypted-media; picture-in-picture', allowfullscreen: true, loading: 'lazy' })]);
      }
    }
    return null;
  }

  /* stickers, which can be dragged around while editing */
  function renderStickers() {
    document.querySelectorAll('.sticker').forEach(function (n) { n.remove(); });
    (Site.cfg.stickers || []).forEach(function (s, i) {
      var src = safeSrc(s.src); if (!src) return;
      var sec = $(s.section === 'top' ? 'top' : 'info');
      var n = h('div', { class: 'sticker' + (s.back ? ' back' : '') + (s.hide ? ' nophone' : ''), 'data-i': i,
        style: 'left:' + (+s.x || 50) + '%;top:' + (+s.y || 50) + '%;width:' + (+s.size || 120) + 'px;rotate:' + (+s.rot || 0) + 'deg;opacity:' + (s.opacity == null ? 1 : s.opacity) },
        [h('img', { src: src, alt: '', draggable: 'false', class: s.spin ? 'spin' : null })]);
      if (s.float) n.style.animation = 'nudge ' + (3 + i % 3) + 's ease-in-out infinite';
      n.addEventListener('pointerdown', dragSticker);
      sec.appendChild(n);
    });
  }
  function dragSticker(e) {
    if (!Site.editing) return;
    e.preventDefault();
    var n = e.currentTarget, i = +n.dataset.i, s = Site.cfg.stickers[i], sec = n.parentNode;
    n.classList.add('drag'); n.setPointerCapture(e.pointerId);
    function move(ev) {
      var r = sec.getBoundingClientRect();
      s.x = Math.round(Math.min(100, Math.max(0, (ev.clientX - r.left) / r.width * 100)) * 10) / 10;
      s.y = Math.round(Math.min(100, Math.max(0, (ev.clientY - r.top) / r.height * 100)) * 10) / 10;
      n.style.left = s.x + '%'; n.style.top = s.y + '%';
    }
    function up() { n.classList.remove('drag'); n.removeEventListener('pointermove', move); n.removeEventListener('pointerup', up); if (Site.onEdit) Site.onEdit('stickers'); }
    n.addEventListener('pointermove', move); n.addEventListener('pointerup', up);
  }

  /* browser tab: title and icon */
  var tabRun = 0, favFor = '';
  function renderTab() {
    var t = Site.cfg.tab, title = t.title || 'Vloxsin', run = ++tabRun;
    if (t.typing && !reduce) {
      var i = 0, dir = 1;
      (function step() {
        if (run !== tabRun) return;
        i += dir; document.title = title.slice(0, Math.max(1, i)) + (dir > 0 && i < title.length ? '_' : '');
        if (i >= title.length) { dir = -1; return setTimeout(step, 2200); }
        if (i <= 1) { dir = 1; return setTimeout(step, 400); }
        setTimeout(step, dir > 0 ? 220 : 90);
      })();
    } else document.title = title;
    var want = t.iconLock ? safeSrc(t.iconUrl) : (discordAvatar(64) || safeSrc(t.iconUrl) || 'assets/favicon.png');
    if (want === favFor) return; favFor = want;
    var link = $('favicon');
    if (t.iconLock) { link.href = want; return; }
    // round the avatar off so it looks like a Discord icon in the tab
    var img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = function () {
      if (favFor !== want) return;
      try {
        var c = document.createElement('canvas'); c.width = c.height = 64;
        var x = c.getContext('2d'); x.beginPath(); x.arc(32, 32, 32, 0, Math.PI * 2); x.clip(); x.drawImage(img, 0, 0, 64, 64);
        link.href = c.toDataURL('image/png');
      } catch (e) { link.href = want; }
    };
    img.onerror = function () { link.href = want; };
    img.src = want;
  }

  function renderRest() {
    var e = Site.cfg.enter;
    $('enterText').textContent = e.text || 'click to enter';
    if (e.show === false && !Site.entered) enter(true);
    var c = Site.cfg.credit;
    $('creditText').textContent = c.text == null ? 'designed by' : c.text;
    $('creditName').textContent = c.name || 'hail codax!';
    $('player').style.display = Site.cfg.music.show === false ? 'none' : '';
  }

  function render() {
    renderTheme(); renderTab(); renderHero(); renderProfile(); renderWidgets(); renderStickers(); renderRest();
    music.applyVolume();
  }
  Site.render = render;
  Site.reconnect = connect;

  // the spotlight wallpaper follows the pointer
  addEventListener('pointermove', function (e) {
    var w = $('wall'); if (!w || w.className.indexOf('w-spotlight') < 0) return;
    w.style.setProperty('--mx', e.clientX + 'px'); w.style.setProperty('--my', e.clientY + 'px');
  }, { passive: true });

  /* ---------------- background effects ---------------- */
  var fx = (function () {
    var cv = $('fx'), ctx = cv.getContext('2d'), kind = 'none', parts = [], raf = 0, W = 0, H = 0;
    function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
    function seed() {
      parts = []; var n = kind === 'stars' ? 120 : kind === 'rain' ? 140 : kind === 'matrix' ? Math.ceil(W / 16) : kind === 'fireflies' ? 45 : 80;
      for (var i = 0; i < n; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random(), s: Math.random(), p: Math.random() * 6.28 });
    }
    function frame() {
      raf = requestAnimationFrame(frame);
      ctx.clearRect(0, 0, W, H);
      var ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#000';
      ctx.fillStyle = ink; ctx.strokeStyle = ink;
      parts.forEach(function (q) {
        if (kind === 'snow') { q.y += .4 + q.s * 1.1; q.x += Math.sin((q.p += .01)) * .4; ctx.globalAlpha = .25 + q.r * .4; ctx.beginPath(); ctx.arc(q.x, q.y, 1 + q.r * 2.2, 0, 6.28); ctx.fill(); }
        else if (kind === 'stars') { ctx.globalAlpha = .15 + Math.abs(Math.sin((q.p += .015 + q.s * .02))) * .6; ctx.fillRect(q.x, q.y, 1 + q.r * 1.5, 1 + q.r * 1.5); }
        else if (kind === 'rain') { q.y += 8 + q.s * 8; ctx.globalAlpha = .12 + q.r * .2; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 1, q.y + 10 + q.r * 10); ctx.stroke(); }
        else if (kind === 'sakura') { q.y += .5 + q.s * .9; q.x += Math.sin((q.p += .012)) * .9 + .3; ctx.globalAlpha = .35 + q.r * .4; ctx.fillStyle = '#f7a8c4';
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.p); ctx.beginPath(); ctx.ellipse(0, 0, 3 + q.r * 4, 1.6 + q.r * 2, 0, 0, 6.28); ctx.fill(); ctx.restore(); ctx.fillStyle = ink; }
        else if (kind === 'fireflies') { q.x += Math.cos((q.p += .01)) * .5; q.y += Math.sin(q.p * 1.3) * .4; ctx.globalAlpha = .2 + Math.abs(Math.sin(q.p * 2 + q.s * 6)) * .7;
          ctx.fillStyle = '#ffd86b'; ctx.shadowColor = '#ffd86b'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(q.x, q.y, 1.5 + q.r * 1.8, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = ink;
          if (q.x < -10) q.x = W + 5; if (q.x > W + 10) q.x = -5; }
        else if (kind === 'matrix') { var col = parts.indexOf(q); q.x = col * 16 + 8; q.y += 2 + q.s * 4; ctx.globalAlpha = .18 + q.r * .35; ctx.font = '14px monospace';
          ctx.fillText(String.fromCharCode(0x30a0 + ((Math.random() * 96) | 0)), q.x, q.y); }
        else if (kind === 'confetti') { q.y += 1 + q.s * 1.6; q.x += Math.sin((q.p += .03)) * .8; ctx.globalAlpha = .7;
          ctx.fillStyle = ['#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff'][(q.r * 5) | 0]; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.p * 3); ctx.fillRect(-3, -1.5, 6, 3); ctx.restore(); ctx.fillStyle = ink; }
        else if (kind === 'hearts') { q.y -= .4 + q.s * .7; q.x += Math.sin((q.p += .01)) * .4; ctx.globalAlpha = .15 + q.r * .35; ctx.font = (10 + q.r * 16) + 'px sans-serif'; ctx.fillText('\u2665', q.x, q.y); }
        else if (kind === 'bubbles') { q.y -= .3 + q.s * .6; q.x += Math.sin((q.p += .008)) * .3; ctx.globalAlpha = .08 + q.r * .12; ctx.beginPath(); ctx.arc(q.x, q.y, 6 + q.r * 18, 0, 6.28); ctx.stroke(); }
        if (q.y > H + 30) { q.y = -20; q.x = Math.random() * W; }
        if (q.y < -40) { q.y = H + 20; q.x = Math.random() * W; }
      });
      ctx.globalAlpha = 1;
    }
    addEventListener('resize', function () { if (kind !== 'none') { size(); seed(); } });
    return { set: function (k) {
      k = k || 'none'; if (k === kind) return; kind = k; cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H);
      if (k === 'none' || reduce) return; size(); seed(); frame();
    } };
  })();

  /* ---------------- music + synced lyrics ---------------- */
  var music = (function () {
    var cur = null;          // what the card shows
    var qi = 0, wantPlay = false, audio = new Audio(), sp = null, spState = { pos: 0, at: 0, dur: 0, paused: true }, spRevealed = false, spTimer = 0;
    var lyr = { key: '', data: null, idx: -2, nodes: [] }, cache = {};
    audio.preload = 'metadata';

    function spInfo(u) {
      var m = String(u || '').match(/(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?|spotify:)(track|album|playlist|artist|episode|show)[\/:]([A-Za-z0-9]+)/);
      return m ? { type: m[1], id: m[2], uri: 'spotify:' + m[1] + ':' + m[2] } : null;
    }
    function queue() { return (Site.cfg.music.queue || []).filter(function (q) { return q && q.url; }); }

    function ui(t) {
      var live = t.kind === 'live', idle = t.kind === 'idle', embed = t.kind === 'embed';
      $('song').textContent = t.title || 'Untitled';
      $('artist').textContent = t.artist || ' ';
      var cov = safeSrc(t.cover) || avatarSrc();
      if ($('cover').getAttribute('src') !== cov) $('cover').src = cov;
      $('live').hidden = !live;
      $('player').classList.toggle('idle', idle);
      $('pp').hidden = live || idle || embed;
      $('skip').hidden = live || idle || queue().length < 2;
      $('splink').hidden = !live;
      if (live) $('splink').href = 'https://open.spotify.com/track/' + t.trackId;
      $('seek').classList.toggle('ro', live || idle || embed);
      var e = $('embed');
      e.classList.toggle('ghost', !(embed || (t.kind === 'spotify' && spRevealed)));
      icon();
    }
    function icon() {
      var playing = isPlaying();
      $('pp').innerHTML = playing ? '<i class="fa-solid fa-pause"></i>' : '<i class="fa-solid fa-play"></i>';
      $('pp').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }
    function isPlaying() {
      if (!cur) return false;
      if (cur.kind === 'audio') return !audio.paused;
      if (cur.kind === 'spotify') return !spState.paused;
      return false;
    }
    function pos() {
      if (!cur) return 0;
      if (cur.kind === 'live') return Math.min(Date.now() - cur.start, cur.end - cur.start);
      if (cur.kind === 'audio') return audio.currentTime * 1000;
      if (cur.kind === 'spotify') return spState.paused ? spState.pos : spState.pos + (Date.now() - spState.at);
      return 0;
    }
    function dur() {
      if (!cur) return 0;
      if (cur.kind === 'live') return cur.end - cur.start;
      if (cur.kind === 'audio') return (audio.duration || 0) * 1000;
      if (cur.kind === 'spotify') return spState.dur;
      return 0;
    }

    /* pick what to show: his live Spotify, else his picks, else nothing */
    function decide(force) {
      if (!Site.cfg) return;
      var m = Site.cfg.music, p = Site.presence, s = p && p.listening_to_spotify && p.spotify;
      if (m.mode !== 'locked' && s && s.track_id) {
        if (!force && cur && cur.kind === 'live' && cur.trackId === s.track_id) { cur.start = s.timestamps.start; cur.end = s.timestamps.end; return; }
        if (cur && cur.kind !== 'live') { wantPlay = wantPlay || isPlaying(); stopLocal(); }
        cur = { kind: 'live', trackId: s.track_id, title: s.song, artist: (s.artist || '').replace(/; /g, ', '), album: s.album, cover: s.album_art_url,
          start: s.timestamps.start, end: s.timestamps.end };
        ui(cur); loadLyrics(cur);
        return;
      }
      var q = queue();
      if (q.length) {
        if (qi >= q.length) qi = 0;
        if (!force && cur && cur.queueIndex === qi && cur.kind !== 'live' && cur.url === q[qi].url) return;
        load(qi, wantPlay || (Site.entered && m.autoplay && !Site.playedOnce));
        return;
      }
      stopLocal();
      cur = { kind: 'idle', title: 'Nothing playing', artist: 'not listening to anything right now' };
      ui(cur); loadLyrics(cur);
    }

    function stopLocal() {
      try { audio.pause(); } catch (e) {}
      if (sp) try { sp.pause(); } catch (e) {}
      spState.paused = true;
    }

    function load(i, play) {
      stopLocal();
      var it = queue()[i]; if (!it) return;
      var info = spInfo(it.url);
      cur = { queueIndex: i, url: it.url, title: it.title || '', artist: it.artist || '', cover: it.cover || '' };
      if (info && info.type === 'track') cur.kind = 'spotify';
      else if (info) cur.kind = 'embed';
      else cur.kind = 'audio';
      if (!cur.title) cur.title = info ? (info.type === 'track' ? 'Loading…' : 'My ' + info.type) : decodeURIComponent(String(it.url).split('/').pop().replace(/\.[a-z0-9]+$/i, ''));
      ui(cur);
      if (info && (!it.title || !it.cover)) oembed(it.url).then(function (o) {
        if (!o || cur.url !== it.url) return;
        if (!it.title) cur.title = o.title; if (!it.cover) cur.cover = o.thumbnail_url;
        ui(cur); if (cur.kind === 'spotify') loadLyrics(cur);
      });
      if (cur.kind === 'audio') {
        audio.src = safeSrc(it.url); applyVolume();
        if (play) audio.play().then(function () { Site.playedOnce = true; }).catch(function () {});
        loadLyrics(cur);
      } else {
        spState = { pos: 0, at: Date.now(), dur: 0, paused: true };
        withSpotify(function () {
          if (cur.url !== it.url) return;
          var holder = $('embed');
          var go = function () {
            sizeEmbed(cur.kind === 'embed' ? 152 : 80);
            if (play || wantPlay) { sp.play(); watchPlay(); }
          };
          if (!sp) {
            Site._spApi.createController($('embedTarget'), { uri: info.uri, width: '100%', height: cur.kind === 'embed' ? 152 : 80 }, function (c) {
              sp = c;
              c.addListener('playback_update', onSp);
              c.addListener('ready', go);
            });
          } else { sp.loadUri(info.uri); setTimeout(go, 600); }
          holder.dataset.uri = info.uri;
        });
        if (cur.kind === 'spotify') loadLyrics(cur); else loadLyrics({ kind: 'embed' });
      }
    }
    function sizeEmbed(px) { var f = $('embed').querySelector('iframe'); if (f) { f.setAttribute('height', px); f.style.height = px + 'px'; } }
    function onSp(e) {
      var d = e.data || {};
      spState = { pos: d.position || 0, at: Date.now(), dur: d.duration || 0, paused: !!d.isPaused };
      if (!d.isPaused) { Site.playedOnce = true; clearTimeout(spTimer); }
      if (cur && cur.kind === 'spotify') {
        var preview = d.duration && d.duration <= 31000;
        if (preview !== cur.preview) { cur.preview = preview; renderLyrics(); }
        if (!d.isPaused && d.duration && d.position >= d.duration - 600 && !cur.ending) { cur.ending = true; setTimeout(next, 700); }
      }
      icon();
    }
    // if the hidden player won't start (some browsers block it), show Spotify's own player so the visitor can press play there
    function watchPlay() {
      clearTimeout(spTimer);
      spTimer = setTimeout(function () { if (cur && cur.kind === 'spotify' && spState.paused) { spRevealed = true; ui(cur); } }, 2500);
    }
    function withSpotify(cb) {
      if (Site._spApi) return cb();
      (Site._spWait = Site._spWait || []).push(cb);
      if (Site._spWait.length > 1) return;
      window.onSpotifyIframeApiReady = function (api) { Site._spApi = api; Site._spWait.splice(0).forEach(function (f) { f(); }); };
      document.body.appendChild(h('script', { src: 'https://open.spotify.com/embed/iframe-api/v1', async: true }));
    }
    var oeCache = {};
    function oembed(u) {
      if (oeCache[u]) return oeCache[u];
      return (oeCache[u] = fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(u)).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }));
    }
    Site.oembed = oembed;

    function toggle() {
      if (!cur) return;
      var was = isPlaying();
      if (cur.kind === 'audio') { if (audio.paused) audio.play().then(function () { Site.playedOnce = true; }).catch(function () {}); else audio.pause(); }
      else if (cur.kind === 'spotify' && sp) { if (spState.paused) { sp.resume(); watchPlay(); } else sp.pause(); }
      wantPlay = !was;
    }
    function next() {
      var q = queue(); if (!q.length || (cur && cur.kind === 'live')) return;
      if (Site.cfg.music.shuffle && q.length > 2) { var n = qi; while (n === qi) n = (Math.random() * q.length) | 0; qi = n; }
      else qi = (qi + 1) % q.length;
      load(qi, true);
    }
    function seek(e) {
      if (!cur || (cur.kind !== 'audio' && cur.kind !== 'spotify')) return;
      var r = $('seek').getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      if (cur.kind === 'audio' && audio.duration) audio.currentTime = f * audio.duration;
      else if (sp && spState.dur) { sp.seek(f * spState.dur / 1000); spState.pos = f * spState.dur; spState.at = Date.now(); }
      lyr.idx = -2;
    }
    function applyVolume() { var v = Site.cfg ? +Site.cfg.music.volume : .3; audio.volume = isNaN(v) ? .3 : Math.min(1, Math.max(0, v)); }

    audio.addEventListener('play', icon); audio.addEventListener('pause', icon);
    audio.addEventListener('ended', next);
    $('pp').addEventListener('click', toggle);
    $('skip').addEventListener('click', next);
    $('seek').addEventListener('click', seek);

    /* lyrics from LRCLIB */
    function parseLrc(s) {
      var out = [];
      String(s).split(/\r?\n/).forEach(function (line) {
        var tags = line.match(/\[\d+:\d+(?:[.:]\d+)?\]/g); if (!tags) return;
        var text = line.replace(/\[[^\]]*\]/g, '').trim();
        tags.forEach(function (t) {
          var m = t.match(/\[(\d+):(\d+)(?:[.:](\d+))?\]/);
          out.push({ t: (+m[1] * 60 + +m[2]) * 1000 + (m[3] ? +('0.' + m[3]) * 1000 : 0), text: text || '♪' });
        });
      });
      return out.sort(function (a, b) { return a.t - b.t; });
    }
    function search(title, artist, durMs) {
      var first = String(artist || '').split(/;|,| & | feat\.? | ft\.? | x /i)[0].trim();
      var url = 'https://lrclib.net/api/search?' + (first ? 'track_name=' + encodeURIComponent(title) + '&artist_name=' + encodeURIComponent(first) : 'q=' + encodeURIComponent(title));
      return fetch(url).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }).then(function (list) {
        list = Array.isArray(list) ? list : [];
        var d = durMs ? durMs / 1000 : 0, best = null, score = function (x) { return (x.syncedLyrics ? 0 : 1000) + (d && x.duration ? Math.abs(x.duration - d) : 0); };
        list.forEach(function (x) { if (!best || score(x) < score(best)) best = x; });
        if (!best && first) return search(title, '', durMs);
        return best;
      });
    }
    function loadLyrics(t) {
      var key = t.kind === 'idle' || t.kind === 'embed' ? t.kind : (t.title + '|' + t.artist).toLowerCase();
      if (key === lyr.key) return;
      lyr = { key: key, data: null, idx: -2, nodes: [] };
      if (t.kind === 'idle') { lyr.data = { note: '♪' }; return renderLyrics(); }
      if (t.kind === 'embed') { lyr.data = { note: 'press play in the player below' }; return renderLyrics(); }
      if (!Site.cfg.music.lyrics) { lyr.data = { off: true }; return renderLyrics(); }
      if (!t.title || t.title === 'Loading…') { lyr.data = { note: '' }; return renderLyrics(); }
      lyr.data = { note: 'finding lyrics…' }; renderLyrics();
      var p = cache[key] || (cache[key] = search(t.title, t.artist, t.kind === 'live' ? t.end - t.start : 0).then(function (j) {
        if (!j) return { note: 'no lyrics found' };
        if (j.instrumental) return { note: '♪ instrumental ♪' };
        if (j.syncedLyrics) return { lines: parseLrc(j.syncedLyrics) };
        if (j.plainLyrics) return { lines: String(j.plainLyrics).split(/\r?\n/).filter(Boolean).map(function (x) { return { t: -1, text: x }; }), plain: true, dur: (j.duration || 0) * 1000 };
        return { note: 'no lyrics found' };
      }));
      p.then(function (d) { if (lyr.key === key) { lyr.data = d; renderLyrics(); } });
    }
    function renderLyrics() {
      var box = $('lyrics'), lines = $('lines');
      var d = lyr.data || {};
      box.hidden = !!d.off || (cur && cur.kind === 'embed');
      box.querySelectorAll('.note').forEach(function (n) { n.remove(); });
      lines.innerHTML = ''; lines.style.transform = ''; lyr.nodes = []; lyr.idx = -2;
      if (cur && cur.kind === 'spotify' && cur.preview) d = { note: 'this is a 30 second preview, sign in to Spotify here for the full song' };
      if (d.note != null || !d.lines) { box.appendChild(h('div', { class: 'note', text: d.note || '' })); return; }
      d.lines.forEach(function (l) { var n = h('div', { class: 'line', text: l.text }); lines.appendChild(n); lyr.nodes.push(n); });
    }
    function placeLyrics(i) {
      var n = lyr.nodes, box = $('lyrics');
      if (!n.length) return;
      var c = Math.max(0, i);
      n.forEach(function (node, k) {
        var dd = Math.abs(k - i);
        node.className = 'line' + (k === i ? ' on' : dd === 1 ? ' d1' : dd === 2 ? ' d2' : '');
      });
      var a = n[c];
      $('lines').style.transform = 'translateY(' + Math.round(box.clientHeight / 2 - (a.offsetTop + a.offsetHeight / 2)) + 'px)';
    }

    /* animation loop: progress bar, times and the lyric line */
    var lastSec = -1;
    (function frame() {
      requestAnimationFrame(frame);
      if (!cur || document.hidden) return;
      var p = pos(), d = dur();
      $('bar').style.width = (d ? Math.min(100, p / d * 100) : 0) + '%';
      var sec = Math.floor(p / 1000) * 100000 + Math.floor(d / 1000);
      if (sec !== lastSec) { lastSec = sec; $('cur').textContent = fmt(p); $('dur').textContent = fmt(d); }
      var data = lyr.data;
      if (data && data.lines && lyr.nodes.length) {
        var i;
        if (data.plain) { var D = d || data.dur; i = D ? Math.min(data.lines.length - 1, Math.floor(p / D * data.lines.length)) : 0; }
        else { var t = p + 250; i = -1; for (var k = 0; k < data.lines.length; k++) { if (data.lines[k].t <= t) i = k; else break; } }
        if (i !== lyr.idx) { lyr.idx = i; placeLyrics(i); }
      }
    })();
    addEventListener('resize', function () { lyr.idx = -2; });

    return {
      decide: decide, applyVolume: applyVolume,
      reload: function () { stopLocal(); qi = 0; lyr.key = ''; decide(true); },
      relyric: function () { lyr.key = ''; if (cur) loadLyrics(cur); },
      start: function () { wantPlay = true; if (cur && cur.kind !== 'live' && !isPlaying() && Site.cfg.music.autoplay) toggle(); else decide(); }
    };
  })();
  Site.music = music;

  /* ---------------- smooth scrolling, reveal, snapping ---------------- */
  var lenis = null;
  function scrollY() { return lenis ? lenis.scroll : window.scrollY; }
  function scrollTo(y, dur) {
    if (lenis) lenis.scrollTo(y, { duration: dur || 1.4, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  }
  Site.scrollTo = scrollTo;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    lenis.stop();
  }
  Site.lenis = lenis;

  document.querySelectorAll('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () { var s = $(b.dataset.go); scrollTo(s.offsetTop); });
  });

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); Site.revealed = true; } });
  }, { threshold: 0.12 });
  function observe() { document.querySelectorAll('[data-reveal]:not(.in)').forEach(function (n) { io.observe(n); }); }
  new MutationObserver(observe).observe($('side'), { childList: true });
  observe();

  var lastY = 0, dir = 1, snapT = 0, dots = document.querySelectorAll('#dots button');
  function onScroll() {
    var y = scrollY(), vh = innerHeight, info = $('info').offsetTop;
    dir = y > lastY ? 1 : y < lastY ? -1 : dir; lastY = y;
    // the hero sinks, shrinks and blurs away as you scroll, like pray.rip
    var p = info ? Math.min(1, Math.max(0, y / info)) : 0;
    if (!reduce) {
      $('hero').style.transform = 'translateY(' + (p * 90) + 'px) scale(' + (1 - p * .08) + ')';
      $('hero').style.opacity = String(1 - p * 1.1);
      $('hero').style.filter = p > .02 ? 'blur(' + (p * 8).toFixed(1) + 'px)' : '';
      $('down').style.opacity = String(1 - p * 3);
    }
    var on = y + vh / 2 >= info ? 1 : 0;
    dots.forEach(function (d, n) { d.classList.toggle('on', n === on); });
    clearTimeout(snapT);
    // settle onto a section when you stop between the two
    if (Site.cfg && Site.cfg.hero.show !== false && !Site.editing && !moving) snapT = setTimeout(function () {
      if (moving) return;
      var yy = scrollY(), top = $('info').offsetTop;
      if (yy > 4 && yy < top - 4) scrollTo(dir > 0 ? (yy > top * .12 ? top : 0) : (yy < top * .88 ? 0 : top), 1.1);
    }, 180);
  }
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });

  /* one wheel turn, swipe or key press moves a whole screen between the banner and the info, like pray.rip */
  var moving = false, moveT = 0;
  function paging() { return Site.entered && !Site.editing && Site.cfg && Site.cfg.hero.show !== false && !$('lock').classList.contains('open'); }
  function skip(t) { return t && t.closest && t.closest('.ed, .lock, [data-lenis-prevent], input, textarea, select, [contenteditable], iframe'); }
  function page(down) {
    moving = true; clearTimeout(moveT); clearTimeout(snapT);
    scrollTo(down ? $('info').offsetTop : 0, 1.15);
    moveT = setTimeout(function () { moving = false; }, 1200);
  }
  // which way a gesture should page, or 0 to let the page scroll normally
  function want(dy) {
    var y = scrollY(), top = $('info').offsetTop;
    if (y < top - 2) return dy > 0 ? 1 : -1;
    if (dy < 0 && y <= top + 2) return -1;
    return 0;
  }
  addEventListener('wheel', function (e) {
    if (!paging() || e.ctrlKey || skip(e.target)) return;
    if (moving) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    var w = want(e.deltaY); if (!w) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (Math.abs(e.deltaY) < 3) return;
    var y = scrollY();
    if (w > 0 || y > 1) page(w > 0);
  }, { passive: false, capture: true });
  var ty = null;
  addEventListener('touchstart', function (e) { ty = paging() && !skip(e.target) && e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', function (e) {
    if (ty === null) return;
    var dy = ty - e.touches[0].clientY;
    if (moving || want(dy)) e.preventDefault();
  }, { passive: false });
  addEventListener('touchend', function (e) {
    if (ty === null || moving) return;
    var dy = ty - e.changedTouches[0].clientY; ty = null;
    if (Math.abs(dy) < 40) return;
    var w = want(dy);
    if (w && (w > 0 || scrollY() > 1)) page(w > 0);
  }, { passive: true });
  addEventListener('keydown', function (e) {
    if (!paging() || skip(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key, dy = (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) ? 1 : (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) ? -1 : 0;
    if (!dy) return;
    if (/^(BUTTON|A)$/.test((e.target && e.target.tagName) || '') && k === ' ') return;
    var w = want(dy); if (!w) return;
    e.preventDefault();
    if (!moving && (w > 0 || scrollY() > 1)) page(w > 0);
  });

  /* ---------------- enter ---------------- */
  function enter(silent) {
    if (Site.entered) return;
    Site.entered = true;
    $('enter').classList.add('gone');
    document.body.classList.remove('locked');
    if (lenis) lenis.start();
    startTyping();
    if (!silent) music.start();
  }
  $('enter').addEventListener('click', function () { enter(false); });
  // with the enter screen turned off, the first click anywhere starts the music
  addEventListener('pointerdown', function first() {
    removeEventListener('pointerdown', first);
    if (Site.entered && !Site.playedOnce && Site.cfg && Site.cfg.music.autoplay) music.start();
  });

  /* ---------------- lock + editor ---------------- */
  function sha256(s) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  Site.sha256 = sha256;
  function openLock() {
    if (sessionStorage.getItem('vlox.unlocked') === '1') return openEditor();
    $('lock').classList.add('open'); $('err').textContent = ''; $('code').value = '';
    $('lockbox').classList.remove('ok'); $('lockIcon').className = 'fa-solid fa-lock';
    if (lenis) lenis.stop();
    setTimeout(function () { $('code').focus(); }, 150);
  }
  function closeLock() { $('lock').classList.remove('open'); if (lenis && Site.entered && !Site.editing) lenis.start(); }
  $('credit').addEventListener('click', openLock);
  $('lock').addEventListener('click', function (e) { if (e.target === $('lock')) closeLock(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('lock').classList.contains('open')) closeLock(); });
  $('lockbox').addEventListener('submit', function (e) {
    e.preventDefault();
    var box = $('lockbox');
    if (!window.crypto || !crypto.subtle) { $('err').textContent = 'open the site over https to unlock'; return; }
    sha256($('code').value.trim()).then(function (hash) {
      if (hash === (Site.cfg.lockHash || LOCK_HASH)) {
        box.classList.add('ok'); $('lockIcon').className = 'fa-solid fa-lock-open';
        sessionStorage.setItem('vlox.unlocked', '1');
        setTimeout(function () { closeLock(); openEditor(); }, 650);
      } else {
        $('err').textContent = 'wrong code';
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      }
    });
  });
  var editorLoading = false;
  function openEditor() {
    if (window.SiteEditor) return window.SiteEditor.open();
    if (editorLoading) return; editorLoading = true;
    var s = h('script', { src: 'assets/editor.js?v=7' });
    s.onload = function () { window.SiteEditor.open(); };
    s.onerror = function () { editorLoading = false; alert('Could not load the editor. Check your connection and try again.'); };
    document.body.appendChild(s);
  }
  Site.openLock = openLock;

  /* ---------------- start ---------------- */
  // older saved settings get the new defaults they didn't have yet
  function migrate(c) {
    c = c || {};
    if ((+c.version || 1) < 2) { c.tab = c.tab || {}; c.tab.iconLock = true; c.tab.iconUrl = 'assets/sparkle.png'; c.version = 2; }
    return c;
  }
  Site.migrate = migrate;
  function boot(cfg) {
    Site.cfg = merge(DEFAULTS, migrate(cfg));
    render(); connect(); music.decide();
  }
  var cached = null;
  try { cached = JSON.parse(localStorage.getItem('vlox.cfg') || 'null'); } catch (e) {}
  boot(cached);
  fetch('config.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || Site.editing) return;
    try { localStorage.setItem('vlox.cfg', JSON.stringify(j)); } catch (e) {}
    var prevId = Site.cfg.discordId, prevQ = JSON.stringify(Site.cfg.music);
    Site.cfg = merge(DEFAULTS, migrate(j));
    render();
    if (prevId !== Site.cfg.discordId) connect();
    if (prevQ !== JSON.stringify(Site.cfg.music)) music.reload(); else music.decide();
  }).catch(function () {});
})();
