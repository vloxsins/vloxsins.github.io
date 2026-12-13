/* site editor: opens after the code is entered from the "designed by" button */
(function () {
  'use strict';
  var Site = window.Site;
  var LS = { draft: 'vlox.draft', token: 'vlox.gh', repo: 'vlox.repo', branch: 'vlox.branch' };
  var published = JSON.parse(JSON.stringify(Site.cfg));
  var pending = {};      // files picked but not uploaded yet: path -> File
  var tab = 'profile', panel, body, statusEl, dirty = false, musicT = 0;

  /* ---------- small helpers ---------- */
  function h(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k]; if (v == null || v === false) return;
      if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
      else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, Site.cfg); }
  function set(path, v) {
    var ks = path.split('.'), o = Site.cfg;
    for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = v;
  }
  function token() { return localStorage.getItem(LS.token) || ''; }
  function repo() { return localStorage.getItem(LS.repo) || 'vloxsins/vloxsins.github.io'; }
  function branch() { return localStorage.getItem(LS.branch) || 'main'; }

  function changed(part) {
    dirty = JSON.stringify(Site.cfg) !== JSON.stringify(published);
    try { localStorage.setItem(LS.draft, JSON.stringify(Site.cfg)); } catch (e) {}
    Site.render();
    if (part === 'discord') Site.reconnect();
    if (part === 'music') { clearTimeout(musicT); musicT = setTimeout(function () { Site.music.reload(); }, 700); }
    if (part === 'lyrics') Site.music.relyric();
    if (part === 'mode') Site.music.decide(true);
    status(dirty ? 'unpublished changes' : 'everything is published', dirty ? 'warn' : '');
  }
  function status(t, kind) { if (statusEl) { statusEl.textContent = t; statusEl.className = 'ed-st ' + (kind || ''); } }

  /* ---------- fields ---------- */
  function field(label, input, hint) {
    return h('label', { class: 'ed-f' }, [h('span', { class: 'ed-l', text: label }), input, hint ? h('small', { class: 'ed-h', text: hint }) : null]);
  }
  function txt(path, label, o) {
    o = o || {};
    var i = h('input', { type: o.type || 'text', value: get(path) == null ? '' : get(path), placeholder: o.ph || '', oninput: function () { set(path, o.num ? +i.value : i.value); changed(o.part); } });
    return field(label, i, o.hint);
  }
  function area(path, label, o) {
    o = o || {};
    var v = get(path), i = h('textarea', { rows: o.rows || 3, placeholder: o.ph || '', oninput: function () {
      set(path, o.lines ? i.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) : i.value); changed(o.part);
    } });
    i.value = o.lines ? (v || []).join('\n') : (v || '');
    return field(label, i, o.hint);
  }
  function chk(path, label, hint, part, onflip) {
    var i = h('input', { type: 'checkbox', checked: !!get(path), onchange: function () { set(path, i.checked); changed(part); if (onflip) onflip(); } });
    return h('label', { class: 'ed-sw' }, [i, h('i'), h('div', null, [h('b', { text: label }), hint ? h('small', { class: 'ed-h', text: hint }) : null])]);
  }
  function sel(path, label, opts, part, onflip) {
    var i = h('select', { onchange: function () { set(path, i.value); changed(part); if (onflip) onflip(); } },
      opts.map(function (x) { return h('option', { value: x[0], text: x[1] }); }));
    i.value = get(path) == null ? opts[0][0] : get(path);
    return field(label, i);
  }
  function rng(path, label, min, max, step, unit, part) {
    var out = h('em'), i = h('input', { type: 'range', min: min, max: max, step: step, value: get(path) || 0, oninput: function () { set(path, +i.value); out.textContent = i.value + (unit || ''); changed(part); } });
    out.textContent = (get(path) || 0) + (unit || '');
    return h('label', { class: 'ed-f' }, [h('span', { class: 'ed-l' }, [label + ' ', out]), i]);
  }
  function col(path, label) {
    var t = h('input', { type: 'text', value: get(path) || '', class: 'ed-hex', oninput: function () { if (/^#[0-9a-f]{3,8}$/i.test(t.value)) { set(path, t.value); c.value = t.value.slice(0, 7); changed(); } } });
    var c = h('input', { type: 'color', value: String(get(path) || '#000000').slice(0, 7), oninput: function () { set(path, c.value); t.value = c.value; changed(); } });
    return h('div', { class: 'ed-col' }, [c, h('span', { text: label }), t]);
  }
  // a colour that can be left empty
  function colOpt(path, label) {
    var v = get(path) || '';
    var t = h('input', { type: 'text', value: v, placeholder: 'none', class: 'ed-hex', oninput: function () {
      if (!t.value.trim()) { set(path, ''); changed(); } else if (/^#[0-9a-f]{3,8}$/i.test(t.value)) { set(path, t.value); c.value = t.value.slice(0, 7); changed(); } } });
    var c = h('input', { type: 'color', value: String(v || '#000000').slice(0, 7), oninput: function () { set(path, c.value); t.value = c.value; changed(); } });
    return h('div', { class: 'ed-col' }, [c, h('span', { text: label }), t]);
  }
  // a picture, gif, video or song: paste a link or upload a file
  function media(path, label, o) {
    o = o || {};
    var prev = h('div', { class: 'ed-prev' });
    function show() {
      prev.innerHTML = ''; var v = Site.safeSrc(get(path));
      if (!v || o.audio) { prev.style.display = 'none'; return; }
      prev.style.display = '';
      prev.appendChild(/\.(mp4|webm|mov)(\?|$)/i.test(v) ? h('video', { src: v, muted: true, autoplay: true, loop: true, playsinline: true }) : h('img', { src: v, alt: '' }));
    }
    // picking a picture turns its lock on, so it shows instead of the live Discord one
    function lockOn() { if (o.lock && get(path) && !get(o.lock)) { set(o.lock, true); return true; } }
    var i = h('input', { type: 'text', value: get(path) || '', placeholder: o.ph || 'paste a link, or upload',
      oninput: function () { set(path, i.value.trim()); var l = lockOn(); show(); changed(o.lockPart && l ? o.lockPart : o.part); },
      onchange: function () { if (o.lock) draw(); } });
    var file = h('input', { type: 'file', accept: o.accept || 'image/*,video/mp4,video/webm', style: 'display:none', onchange: function () {
      var f = file.files[0]; if (!f) return;
      stage(f).then(function (p) { i.value = p; set(path, p); var l = lockOn(); show(); changed(o.lockPart && l ? o.lockPart : o.part); if (o.after) o.after(f); if (l) draw(); }, function () {});
      file.value = '';
    } });
    show();
    return h('div', { class: 'ed-f' }, [h('span', { class: 'ed-l', text: label }),
      h('div', { class: 'ed-media' }, [i, h('button', { type: 'button', class: 'ed-b', onclick: function () { file.click(); } }, [h('i', { class: 'fa-solid fa-upload' })]), file]),
      prev, o.hint ? h('small', { class: 'ed-h', text: o.hint }) : null]);
  }
  function btn(label, fn, cls) { return h('button', { type: 'button', class: 'ed-btn ' + (cls || ''), onclick: fn }, [label]); }
  function note(t) { return h('p', { class: 'ed-note', text: t }); }
  function group(title, kids) { return h('div', { class: 'ed-g' }, [title ? h('h4', { text: title }) : null].concat(kids)); }

  // a list of items with move up, move down and remove
  function list(path, item, adders, emptyText) {
    var arr = get(path) || [], wrap = h('div', { class: 'ed-list' });
    if (!arr.length && emptyText) wrap.appendChild(note(emptyText));
    arr.forEach(function (it, i) {
      var tools = h('div', { class: 'ed-tools' }, [
        h('span', { text: '#' + (i + 1) }),
        h('button', { type: 'button', title: 'Move up', disabled: i === 0, onclick: function () { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); changed(path.split('.')[0] === 'music' ? 'music' : ''); draw(); } }, [h('i', { class: 'fa-solid fa-arrow-up' })]),
        h('button', { type: 'button', title: 'Move down', disabled: i === arr.length - 1, onclick: function () { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); changed(path.split('.')[0] === 'music' ? 'music' : ''); draw(); } }, [h('i', { class: 'fa-solid fa-arrow-down' })]),
        h('button', { type: 'button', title: 'Remove', onclick: function () { arr.splice(i, 1); changed(path.split('.')[0] === 'music' ? 'music' : ''); draw(); } }, [h('i', { class: 'fa-solid fa-trash' })])
      ]);
      wrap.appendChild(h('div', { class: 'ed-item' }, [tools].concat(item(path + '.' + i, it, i))));
    });
    var add = h('div', { class: 'ed-add' }, adders.map(function (a) {
      return btn(a[0], function () { set(path, (get(path) || []).concat([clone(a[1])])); changed(path.split('.')[0] === 'music' ? 'music' : ''); draw(); });
    }));
    wrap.appendChild(add);
    return wrap;
  }

  /* ---------- uploads to the site's GitHub repo ---------- */
  function slug(n) { return String(n).toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(-60) || 'file'; }
  function stage(f) {
    var max = /^audio\//.test(f.type) ? 40 : 25;
    if (f.size > max * 1024 * 1024) { alert('That file is over ' + max + ' MB. Pick a smaller one.'); return Promise.reject(); }
    var p = 'assets/u/' + Date.now().toString(36) + '-' + slug(f.name);
    Site.localFiles[p] = URL.createObjectURL(f);
    pending[p] = f;
    status('file added, it uploads when you publish', 'warn');
    return Promise.resolve(p);
  }
  function b64file(f) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = rej; r.readAsDataURL(f); });
  }
  function b64text(s) { var b = new TextEncoder().encode(s), out = ''; for (var i = 0; i < b.length; i += 0x8000) out += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(out); }
  function gh(method, path, payload) {
    // no-store: the browser otherwise reuses GitHub's answer for a minute, which hands back an old version id
    return fetch('https://api.github.com/repos/' + repo() + '/contents/' + path, {
      method: method, cache: 'no-store',
      headers: { Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: payload ? JSON.stringify(payload) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.message || ('GitHub answered ' + r.status)); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  function sha(path) {
    return gh('GET', path + '?ref=' + encodeURIComponent(branch()) + '&t=' + Date.now()).then(function (j) { return j.sha; }, function (e) { if (e.status === 404) return null; throw e; });
  }
  var lastSha = null;
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // save config.json against the newest version on GitHub, trying again if GitHub says it changed meanwhile
  function saveConfig(text, tries) {
    return sha('config.json').then(function (s) {
      var payload = { message: 'Update the site from the editor', content: b64text(text), branch: branch() };
      if (s) payload.sha = s;
      return gh('PUT', 'config.json', payload);
    }).then(function (j) { lastSha = j && j.content && j.content.sha; return j; }, function (e) {
      if ((e.status === 409 || e.status === 422) && tries < 4) return wait(1200 * (tries + 1)).then(function () { return saveConfig(text, tries + 1); });
      throw e;
    });
  }

  function usedPaths() { var s = JSON.stringify(Site.cfg); return Object.keys(pending).filter(function (p) { return s.indexOf(p) >= 0; }); }

  var busy = null;
  function publish() {
    if (busy) return busy;   // one publish at a time
    if (!token()) { tab = 'publish'; draw(); status('add your GitHub key below first', 'bad'); return; }
    var files = usedPaths(), done = 0;
    status('publishing…', 'warn');
    document.querySelectorAll('.ed .ed-btn.primary').forEach(function (b) { b.disabled = true; });
    var chain = Promise.resolve();
    files.forEach(function (p) {
      chain = chain.then(function () { return b64file(pending[p]); }).then(function (c) {
        status('uploading files ' + (++done) + '/' + files.length + '…', 'warn');
        return gh('PUT', p, { message: 'Upload ' + p.split('/').pop() + ' from the site editor', content: c, branch: branch() })
          .catch(function (e) { if (e.status === 422) return null; throw e; });   // already uploaded by an earlier try
      }).then(function () { delete pending[p]; });
    });
    var out = JSON.parse(JSON.stringify(Site.cfg));
    busy = chain.then(function () { status('saving…', 'warn'); return saveConfig(JSON.stringify(out, null, 2) + '\n', 0); }).then(function () {
      published = out; dirty = JSON.stringify(Site.cfg) !== JSON.stringify(published);
      try { localStorage.setItem('vlox.cfg', JSON.stringify(out)); if (!dirty) localStorage.removeItem(LS.draft); } catch (e) {}
      status('published, everyone sees it in about a minute', 'ok');
    }).catch(function (e) {
      if (!e) return;
      var m = e.status === 401 ? 'GitHub turned the key down. Check it in the Publish tab.'
        : e.status === 403 || e.status === 404 ? 'This key can\'t write to ' + repo() + '. Give it Contents: Read and write on that repository.'
        : e.status === 409 || e.status === 422 ? 'GitHub was still busy with your last save. Press Publish again in a few seconds.'
        : (e.message || 'publishing failed');
      status(m, 'bad');
    }).then(function () {
      busy = null;
      document.querySelectorAll('.ed .ed-btn.primary').forEach(function (b) { b.disabled = false; });
    });
    return busy;
  }

  /* ---------- tabs ---------- */
  var BADGES = [
    ['Verified', 'fa-solid fa-circle-check', '#1d9bf0'], ['Premium', 'fa-solid fa-gem', '#a855f7'], ['Developer', 'fa-solid fa-code', '#23a55a'],
    ['Booster', 'fa-solid fa-bolt', '#f47fff'], ['OG', 'fa-solid fa-crown', '#f0b232'], ['Staff', 'fa-solid fa-shield-halved', '#5865f2'],
    ['Bug hunter', 'fa-solid fa-bug', '#3ba55d'], ['Gamer', 'fa-solid fa-gamepad', '#ff6b2c'], ['Love', 'fa-solid fa-heart', '#f23f43'],
    ['Star', 'fa-solid fa-star', '#f0b232'], ['Fire', 'fa-solid fa-fire', '#ff6b2c'], ['Skull', 'fa-solid fa-skull', '#8a8a8a'],
    ['Music', 'fa-solid fa-music', '#1db954'], ['Ghost', 'fa-solid fa-ghost', '#9aa0a6'], ['Diamond', 'fa-regular fa-gem', '#29b6f6']
  ];
  var PRESETS = {
    light: { bg: '#ffffff', card: '#ffffff', ink: '#0b0b0b', soft: '#3a3a3a', mute: '#8a8a8a', line: '#e4e4e4', accent: '#0b0b0b' },
    dark: { bg: '#0a0a0a', card: '#121212', ink: '#f2f2f2', soft: '#c4c4c4', mute: '#7a7a7a', line: '#262626', accent: '#ffffff' },
    midnight: { bg: '#070b14', card: '#0d1424', ink: '#e8eefc', soft: '#aeb9d6', mute: '#6b7899', line: '#1c2740', accent: '#7aa2ff' },
    rose: { bg: '#fff6f8', card: '#ffffff', ink: '#2a0f17', soft: '#5c3a44', mute: '#a07c87', line: '#f3d9df', accent: '#e0457b' },
    blood: { bg: '#0d0405', card: '#170809', ink: '#ffe9ea', soft: '#d6a9ac', mute: '#8c5a5e', line: '#3a1518', accent: '#ff2e3c' },
    mint: { bg: '#f3fbf7', card: '#ffffff', ink: '#0d2a1f', soft: '#3c5d50', mute: '#7f9c90', line: '#d4ece1', accent: '#16a36b' },
    paper: { bg: '#f4efe6', card: '#fbf8f2', ink: '#2b2621', soft: '#5a5148', mute: '#978b7d', line: '#e3d9c9', accent: '#8a5a2b' },
    ocean: { bg: '#eef7ff', card: '#ffffff', ink: '#0a2540', soft: '#3a5a7a', mute: '#7d98b3', line: '#d3e6f7', accent: '#0072ff' },
    forest: { bg: '#0d1a12', card: '#13241a', ink: '#e6f2ea', soft: '#a9c7b4', mute: '#6b8a76', line: '#22392b', accent: '#4ade80' },
    lavender: { bg: '#f7f3ff', card: '#ffffff', ink: '#24183d', soft: '#54487a', mute: '#9a8fbf', line: '#e6dcfb', accent: '#8b5cf6' },
    mocha: { bg: '#1e1611', card: '#2a1f18', ink: '#f3e7dc', soft: '#cdb6a3', mute: '#8f7663', line: '#3d2e24', accent: '#d4a373' },
    dracula: { bg: '#1e1f29', card: '#282a36', ink: '#f8f8f2', soft: '#c9c9d6', mute: '#6272a4', line: '#383a4a', accent: '#ff79c6' },
    nord: { bg: '#2e3440', card: '#3b4252', ink: '#eceff4', soft: '#d8dee9', mute: '#8891a5', line: '#4c566a', accent: '#88c0d0' },
    cyber: { bg: '#05010d', card: '#0d0620', ink: '#f2f0ff', soft: '#c3b8ff', mute: '#6f63a8', line: '#22174a', accent: '#00f0ff' },
    gold: { bg: '#0c0a06', card: '#15120b', ink: '#fbf3df', soft: '#d9c79a', mute: '#8c7d55', line: '#2e2716', accent: '#f5c542' },
    sakura: { bg: '#fff5f8', card: '#ffffff', ink: '#3a1a28', soft: '#6e4659', mute: '#b48ea0', line: '#fbdbe6', accent: '#ff7aa8' },
    slate: { bg: '#e9ecef', card: '#f8f9fa', ink: '#212529', soft: '#495057', mute: '#868e96', line: '#dee2e6', accent: '#343a40' },
    sunset: { bg: '#1a0f1f', card: '#241529', ink: '#ffeede', soft: '#f3c3a8', mute: '#a17d86', line: '#3a2238', accent: '#ff7b54' },
    ice: { bg: '#f2fbff', card: '#ffffff', ink: '#0c2733', soft: '#3d6373', mute: '#86a9b8', line: '#d6eef7', accent: '#38bdf8' },
    void: { bg: '#000000', card: '#050505', ink: '#ffffff', soft: '#bdbdbd', mute: '#6b6b6b', line: '#1a1a1a', accent: '#ffffff' }
  };
  var GRADS = [['Candy', '#ff6ec4', '#7873f5'], ['Sunset', '#ff512f', '#f09819', '#ffd200'], ['Ocean', '#00c6ff', '#0072ff'], ['Aurora', '#00f5a0', '#00d9f5', '#7f5cff'],
    ['Fire', '#f12711', '#f5af19'], ['Lime', '#a8ff78', '#78ffd6'], ['Vapor', '#ff00cc', '#333399'], ['Peach', '#ffecd2', '#fcb69f'], ['Mono', '#0b0b0b', '#8a8a8a'],
    ['Silver', '#e0e0e0', '#ffffff', '#9e9e9e'], ['Blood', '#3a0006', '#ff2e3c'], ['Sakura', '#ffd1dc', '#ff8fb1', '#c86bfa'], ['Night', '#0f2027', '#203a43', '#2c5364'],
    ['Gold', '#f7971e', '#ffd200'], ['Mint', '#11998e', '#38ef7d'], ['Lavender', '#e0c3fc', '#8ec5fc'], ['Rainbow', '#ff4d4d', '#ffd93d', '#4dff88', '#4dc3ff']];
  var WALLS = [['none', 'None', 'fa-ban'], ['gradient', 'Moving gradient', 'fa-droplet'], ['aurora', 'Aurora glow', 'fa-wand-magic-sparkles'], ['grid', 'Moving grid', 'fa-border-all'],
    ['dots', 'Drifting dots', 'fa-braille'], ['waves', 'Ripples', 'fa-water'], ['spotlight', 'Follows the mouse', 'fa-lightbulb']];
  var EFFECTS = [['none', 'None', 'fa-ban'], ['snow', 'Snow', 'fa-snowflake'], ['stars', 'Stars', 'fa-star'], ['rain', 'Rain', 'fa-cloud-rain'], ['bubbles', 'Bubbles', 'fa-circle'],
    ['sakura', 'Petals', 'fa-spa'], ['fireflies', 'Fireflies', 'fa-fire-flame-simple'], ['matrix', 'Matrix', 'fa-terminal'], ['confetti', 'Confetti', 'fa-gift'], ['hearts', 'Hearts', 'fa-heart']];
  var FONTS = ['Montserrat', 'Inter', 'Poppins', 'Space Grotesk', 'DM Sans', 'Outfit', 'Sora', 'Manrope', 'Syne', 'Unbounded', 'JetBrains Mono', 'Space Mono', 'Playfair Display', 'Instrument Serif', 'Pixelify Sans', 'VT323',
    'Figtree', 'Lexend', 'Nunito', 'Quicksand', 'Rubik', 'Raleway', 'Lato', 'Open Sans', 'Roboto', 'Work Sans', 'Josefin Sans', 'Oswald', 'Kanit', 'Exo 2',
    'Bricolage Grotesque', 'Archivo', 'Bebas Neue', 'Anton', 'Righteous', 'Orbitron', 'Audiowide', 'Rajdhani', 'Teko', 'Chakra Petch', 'Bungee', 'Monoton',
    'Press Start 2P', 'Silkscreen', 'Major Mono Display', 'IBM Plex Mono', 'Fira Code', 'Comfortaa', 'Fredoka', 'Baloo 2',
    'Cormorant Garamond', 'DM Serif Display', 'Libre Baskerville', 'Abril Fatface', 'Lobster', 'Pacifico', 'Dancing Script', 'Caveat', 'Permanent Marker', 'Shadows Into Light', 'Gloria Hallelujah'];
  var LINKS = [['discord', 'Discord'], ['tiktok', 'TikTok'], ['roblox', 'Roblox'], ['youtube', 'YouTube'], ['x', 'X / Twitter'], ['instagram', 'Instagram'], ['github', 'GitHub'],
    ['spotify', 'Spotify'], ['steam', 'Steam'], ['twitch', 'Twitch'], ['kick', 'Kick'], ['snapchat', 'Snapchat'], ['telegram', 'Telegram'], ['soundcloud', 'SoundCloud'], ['reddit', 'Reddit'],
    ['pinterest', 'Pinterest'], ['guns', 'Guns.lol'], ['facebook', 'Facebook'], ['threads', 'Threads'], ['bluesky', 'Bluesky'], ['linkedin', 'LinkedIn'],
    ['whatsapp', 'WhatsApp'], ['paypal', 'PayPal'], ['cashapp', 'Cash App'], ['kofi', 'Ko-fi'], ['patreon', 'Patreon'], ['tumblr', 'Tumblr'], ['mastodon', 'Mastodon'],
    ['medium', 'Medium'], ['behance', 'Behance'], ['dribbble', 'Dribbble'], ['figma', 'Figma'], ['itch', 'itch.io'], ['xbox', 'Xbox'], ['playstation', 'PlayStation'],
    ['battlenet', 'Battle.net'], ['minecraft', 'Minecraft'], ['namemc', 'NameMC'], ['lastfm', 'Last.fm'], ['applemusic', 'Apple Music'], ['vk', 'VK'], ['linktree', 'Linktree'],
    ['phone', 'Phone'], ['email', 'Email'], ['website', 'Website'], ['link', 'Link'], ['custom', 'Custom icon']];

  var TABS = [
    ['profile', 'Profile', 'fa-user'], ['picture', 'Picture', 'fa-circle-user'], ['banner', 'Banner', 'fa-image'], ['theme', 'Theme', 'fa-palette'],
    ['gradient', 'Gradient', 'fa-droplet'], ['fonts', 'Fonts', 'fa-font'], ['wallpaper', 'Wallpaper', 'fa-mountain-sun'],
    ['tab', 'Tab', 'fa-window-maximize'], ['links', 'Socials', 'fa-hashtag'], ['badges', 'Badges', 'fa-certificate'], ['music', 'Music', 'fa-music'],
    ['widgets', 'Widgets', 'fa-table-cells-large'], ['stickers', 'Stickers', 'fa-note-sticky'], ['more', 'More', 'fa-sliders'], ['publish', 'Publish', 'fa-cloud-arrow-up']
  ];

  function lanyardLine() {
    var s = Site.lanyard, u = Site.user;
    if (s === 'ok' && u) return 'Connected as @' + u.username + '. Your picture, decoration, status and Spotify are live.';
    if (s === 'not-monitored') return 'Discord isn\'t sharing this account yet. Stay in the Lanyard Discord server and check the ID.';
    if (s === 'connecting') return 'Connecting to Discord…';
    return 'Paste your Discord user ID to make the site follow your Discord.';
  }

  var pages = {
    profile: function () {
      var ly = h('small', { class: 'ed-h', text: lanyardLine() });
      Site.onPresence = function () { ly.textContent = lanyardLine(); };
      return [
        group('Layout', [sel('theme.layout', 'Layout', [['panel', 'Card with Discord status at the side'], ['long', 'One long card'], ['bubble', 'Card with your Discord status as a thought bubble']]),
          note('Long card hides the Discord status panel and puts other widgets under the card.')]),
        group('Name', [txt('profile.name', 'Display name'),
          chk('profile.nameLock', 'Lock name', 'On: always shows the name above. Off: shows your Discord display name and changes with it.')]),
        group('About', [txt('profile.tagline', 'Description'), txt('profile.location', 'Location', { hint: 'Leave empty to hide it.' }),
          h('span', { class: 'ed-l', text: 'Bio paragraphs' }),
          list('profile.bio', function (p) { var i = h('textarea', { rows: 3, oninput: function () { set(p, i.value); changed(); } }); i.value = get(p) || ''; return [i]; }, [['Add paragraph', '']])]),
        group('Big name on the first screen', [area('hero.words', 'Typing words', { lines: true, hint: 'One per line. They type and delete in a loop.' }), txt('hero.cue', 'Scroll hint')]),
        group('Discord', [txt('discordId', 'Discord user ID', { part: 'discord' }), ly])
      ];
    },
    picture: function () {
      return [
        group('Profile picture', [
          chk('profile.avatarLock', 'Lock picture', 'On: keeps the picture below even when you change it on Discord. Off: follows your Discord picture live.', null, draw),
          media('profile.avatarUrl', 'Locked picture', { lock: 'profile.avatarLock', hint: 'Pictures and GIFs work.' }),
          btn('Use my current Discord picture', function () { snapshot(Site.discordAvatar(512), 'profile.avatarUrl', 'profile.avatarLock'); }),
          chk('theme.grayscalePfp', 'Black and white until hovered')]),
        group('Decoration', [
          chk('profile.decoShow', 'Show decoration'),
          chk('profile.decoLock', 'Lock decoration', 'On: uses the picture below instead of your Discord decoration. Leave it empty to show none.'),
          media('profile.decoUrl', 'Locked decoration', { lock: 'profile.decoLock', hint: 'A transparent PNG or APNG frame, like Discord\'s.' }),
          btn('Use my current Discord decoration', function () {
            var d = Site.user && Site.user.avatar_decoration_data;
            if (!d) return status('you have no Discord decoration right now', 'bad');
            snapshot('https://cdn.discordapp.com/avatar-decoration-presets/' + d.asset + '.png?size=240&passthrough=true', 'profile.decoUrl', 'profile.decoLock');
          })]),
        group('Status', [chk('profile.statusDot', 'Show online status dot', 'Green, yellow, red or grey from Discord.')])
      ];
    },
    banner: function () {
      return [
        group('Banner', [chk('hero.show', 'Show the first screen'),
          chk('hero.bannerLock', 'Lock banner', 'On: shows the banner below. Off: uses your profile picture and changes with it.'),
          media('hero.bannerUrl', 'Banner picture or video', { lock: 'hero.bannerLock', hint: 'Picture, GIF, or an MP4 or WebM video.' }),
          chk('hero.halftone', 'Halftone dots effect')]),
        note('The page background, live wallpapers and video wallpapers are in the Wallpaper tab.')
      ];
    },
    wallpaper: function () {
      var walls = h('div', { class: 'ed-presets' }, WALLS.map(function (w) {
        return h('button', { type: 'button', class: (get('theme.wallpaper') || 'none') === w[0] ? 'on' : '', onclick: function () { set('theme.wallpaper', w[0]); changed(); draw(); } }, [h('i', { class: 'fa-solid ' + w[2] }), w[1]]);
      }));
      var fxs = h('div', { class: 'ed-presets' }, EFFECTS.map(function (w) {
        return h('button', { type: 'button', class: (get('theme.effect') || 'none') === w[0] ? 'on' : '', onclick: function () { set('theme.effect', w[0]); changed(); draw(); } }, [h('i', { class: 'fa-solid ' + w[2] }), w[1]]);
      }));
      return [
        group('Live wallpaper', [note('Moving backgrounds drawn on the page. They use your gradient colours from the Gradient tab.'), walls,
          rng('theme.wallSpeed', 'Speed', 0.2, 3, 0.1, 'x')]),
        group('Picture or video wallpaper', [media('theme.bgImage', 'Picture, GIF or video', { ph: 'upload, or paste a picture, MP4 or YouTube link', hint: 'MP4 and WebM uploads play muted on a loop. A YouTube link plays muted behind the page. Leave empty for none.' }),
          rng('theme.bgDim', 'Darken', 0, 90, 1, '%'), rng('theme.bgBlur', 'Blur', 0, 40, 1, 'px'),
          chk('theme.glass', 'Glass cards', 'See-through blurred cards, looks best with a wallpaper.')]),
        group('Falling and floating effects', [fxs])
      ];
    },
    gradient: function () {
      var row = h('div', { class: 'ed-presets ed-grads' }, GRADS.map(function (g) {
        return h('button', { type: 'button', title: g[0], style: 'background:linear-gradient(135deg,' + g.slice(1).filter(Boolean).join(',') + ');color:#fff', onclick: function () {
          set('theme.grad.a', g[1]); set('theme.grad.b', g[2]); set('theme.grad.c', g[3] || ''); changed(); draw();
        } }, [g[0]]);
      }));
      var g = get('theme.grad') || {};
      var prev = h('div', { class: 'ed-gprev', style: 'background:linear-gradient(' + (+g.angle || 0) + 'deg,' + [g.a, g.b, g.c].filter(Boolean).join(',') + ')' });
      return [
        group('Pick a gradient', [row, prev]),
        group('Your colours', [col('theme.grad.a', 'First colour'), col('theme.grad.b', 'Second colour'), colOpt('theme.grad.c', 'Third colour (optional)'),
          rng('theme.grad.angle', 'Direction', 0, 360, 5, '°'), chk('theme.grad.animate', 'Make it move', 'The colours slowly shift back and forth.')]),
        group('Use the gradient on', [chk('theme.gradBg', 'Page background'), chk('theme.gradName', 'Your name and the big typing text'),
          chk('theme.gradSocials', 'Social icons'), chk('theme.gradBadges', 'Badges'), chk('theme.gradBorder', 'Card borders'), chk('theme.gradButtons', 'Play and credit buttons')])
      ];
    },
    fonts: function () {
      var all = FONTS.map(function (f) { return [f, f]; }), opt = [['', 'Same as the page']].concat(all);
      return [
        group('Fonts', [note('Every font is free from Google Fonts and loads for visitors automatically.'),
          sel('theme.font', 'Whole page', all), sel('theme.fontName', 'Your name and the big typing text', opt), sel('theme.fontMsg', 'Messages: description, bio, status and lyrics', opt),
          sel('theme.fontWidgets', 'Widgets and the music player', opt), sel('theme.fontSocials', 'Socials', opt)]),
        group('Preview', [h('div', { class: 'ed-fprev', style: 'font-family:"' + (get('theme.fontName') || get('theme.font')) + '"' }, ['Vloxsin']),
          h('p', { class: 'ed-fprev2', style: 'font-family:"' + (get('theme.fontMsg') || get('theme.font')) + '"', text: 'If I die unknown and a virgin atleast I tried' })])
      ];
    },
    theme: function () {
      var row = h('div', { class: 'ed-presets' }, Object.keys(PRESETS).map(function (k) {
        var p = PRESETS[k];
        return h('button', { type: 'button', title: k, style: 'background:' + p.bg + ';color:' + p.ink + ';border-color:' + p.line, onclick: function () {
          Object.keys(p).forEach(function (c) { Site.cfg.theme[c] = p[c]; }); Site.cfg.theme.preset = k; changed(); draw();
        } }, [h('i', { style: 'background:' + p.accent }), k]);
      }));
      return [
        group('Presets', [row]),
        group('Colours', [col('theme.bg', 'Background'), col('theme.card', 'Cards'), col('theme.ink', 'Text'), col('theme.soft', 'Soft text'),
          col('theme.mute', 'Faded text'), col('theme.line', 'Lines'), col('theme.accent', 'Accent')]),
        group('Style', [sel('theme.layout', 'Layout', [['panel', 'Card with Discord status at the side'], ['long', 'One long card'], ['bubble', 'Card with your Discord status as a thought bubble']]),
          note('Long card hides the Discord status panel and puts other widgets under the card.'), rng('theme.radius', 'Corner roundness', 0, 40, 1, 'px'),
          chk('theme.dots', 'Section dots on the right')]),
        group('Enter screen', [chk('enter.show', 'Show "click to enter"', 'Clicking it also starts the music.'), txt('enter.text', 'Enter text')])
      ];
    },
    tab: function () {
      return [group('Browser tab', [txt('tab.title', 'Tab title'), chk('tab.typing', 'Typing animation in the tab'),
        chk('tab.iconLock', 'Lock tab icon', 'On: uses the icon below. Off: uses your Discord picture, rounded, and changes with it.'),
        media('tab.iconUrl', 'Tab icon', { lock: 'tab.iconLock', hint: 'A small square picture works best.' })])];
    },
    links: function () {
      var quick = ['youtube', 'tiktok', 'instagram', 'x', 'discord', 'roblox', 'twitch', 'spotify', 'github', 'steam', 'snapchat', 'guns'].map(function (k) {
        var n = LINKS.filter(function (l) { return l[0] === k; })[0];
        return ['+ ' + n[1], { type: k, label: n[1], url: '' }];
      });
      quick.push(['+ Other', { type: 'link', label: '', url: '' }]);
      return [
        group('Look', [sel('socials.style', 'Style', [['chips', 'Logo and name'], ['icons', 'Logos only'], ['pills', 'Logo and name in bubbles'], ['big', 'Big tiles']]),
          sel('socials.color', 'Logo colour', [['ink', 'Black (your text colour)'], ['brand', 'Each app\'s own colour'], ['custom', 'One colour I pick'], ['gradient', 'My gradient']], null, draw),
          get('socials.color') === 'custom' ? col('socials.custom', 'Colour') : null,
          rng('socials.size', 'Logo size', 12, 40, 1, 'px'),
          note('Fonts for socials are in the Fonts tab. You can also give one social its own colour or font below.')]),
        group('Your socials', [note('Add as many as you like, even several YouTube or TikTok accounts. Drag order with the arrows.'),
          list('links', function (p, it) {
            return [sel(p + '.type', 'App', LINKS, null, draw), txt(p + '.label', 'Name shown', { ph: 'like @vloxsins' }), txt(p + '.url', 'Link', { ph: 'https://…' }),
              it.type === 'custom' ? txt(p + '.icon', 'Icon', { ph: 'fa-brands fa-whatsapp', hint: 'Any Font Awesome icon name.' }) : null,
              colOpt(p + '.color', 'Own colour (optional)'),
              sel(p + '.font', 'Own font (optional)', [['', 'Same as the other socials']].concat(FONTS.map(function (f) { return [f, f]; })))];
          }, quick, 'No socials yet.')])
      ];
    },
    badges: function () {
      var adders = BADGES.map(function (b) { return ['+ ' + b[0], { label: b[0], icon: b[1], color: b[2], show: true }]; });
      adders.push(['+ Picture badge', { label: 'Badge', icon: '', color: '', show: true }]);
      return [group('Badges next to your name', [list('badges', function (p, it) {
        var isImg = it.icon != null && !/^fa-/.test(it.icon);
        return [chk(p + '.show', 'Show'), txt(p + '.label', 'Name (shows on hover)'),
          isImg ? media(p + '.icon', 'Badge picture') : sel(p + '.icon', 'Icon', BADGES.map(function (b) { return [b[1], b[0]]; }).concat([[it.icon, 'Current']])),
          isImg ? null : col(p + '.color', 'Colour')];
      }, adders, 'No badges.')])];
    },
    music: function () {
      return [
        group('Player', [chk('music.show', 'Show the lyrics player'),
          sel('music.mode', 'What it plays', [['live', 'Follow my Spotify, play my songs when I\'m not listening'], ['locked', 'Lock to my songs, ignore Spotify']], 'mode'),
          chk('music.lyrics', 'Synced lyrics', null, 'lyrics'), chk('music.autoplay', 'Start my songs when someone enters'), chk('music.shuffle', 'Shuffle my songs'),
          rng('music.volume', 'Volume', 0, 1, 0.05, '')]),
        group('My songs', [note('Paste Spotify song links, a playlist or album, or upload an MP3. Spotify plays full songs only for visitors signed in to Spotify, everyone else gets a 30 second preview. MP3s always play in full.'),
          list('music.queue', function (p, it) {
            return [media(p + '.url', 'Spotify link or song file', { audio: true, accept: 'audio/*', part: 'music', ph: 'https://open.spotify.com/track/…',
              after: function (f) { if (!get(p + '.title')) { set(p + '.title', f.name.replace(/\.[a-z0-9]+$/i, '')); changed('music'); draw(); } } }),
              txt(p + '.title', 'Song name', { part: 'music' }), txt(p + '.artist', 'Artist', { part: 'music', hint: 'Needed for the lyrics to match.' }),
              media(p + '.cover', 'Cover', { part: 'music' }),
              /spotify/.test(it.url || '') ? btn('Fill name and cover from Spotify', function () {
                Site.oembed(it.url).then(function (o) {
                  if (!o) return status('Spotify didn\'t answer, type them in', 'bad');
                  set(p + '.title', o.title); set(p + '.cover', o.thumbnail_url); changed('music'); draw();
                });
              }) : null];
          }, [['Add song', { url: '', title: '', artist: '', cover: '' }]], 'No songs yet. When you\'re not on Spotify the player shows "nothing playing".')])
      ];
    },
    widgets: function () {
      var types = [['Discord status', { type: 'discord', showActivity: true }], ['Clock', { type: 'clock', title: 'local time', tz: 'Australia/Sydney' }],
        ['Text', { type: 'text', title: 'Title', text: '' }], ['Link button', { type: 'link', title: 'My game', text: '', url: '', icon: 'fa-solid fa-gamepad' }],
        ['Picture', { type: 'image', src: '', url: '' }], ['YouTube video', { type: 'video', url: '' }]];
      return [group('Side widgets', [note('Widgets sit beside your profile card on big screens and under it on phones.'), list('widgets', function (p, w) {
        var head = h('b', { class: 'ed-wt', text: ({ discord: 'Discord status', clock: 'Clock', text: 'Text', link: 'Link button', image: 'Picture', video: 'YouTube video' })[w.type] || w.type });
        switch (w.type) {
          case 'discord': return [head, txt(p + '.title', 'Title when offline'), chk(p + '.showActivity', 'Show what I\'m playing')];
          case 'clock': return [head, txt(p + '.title', 'Title'), txt(p + '.tz', 'Time zone', { hint: 'Like Australia/Sydney or Europe/London. Empty uses the visitor\'s time.' }), chk(p + '.seconds', 'Show seconds')];
          case 'text': return [head, txt(p + '.title', 'Title'), area(p + '.text', 'Text')];
          case 'link': return [head, txt(p + '.title', 'Title'), txt(p + '.text', 'Small text'), txt(p + '.url', 'Link'), txt(p + '.icon', 'Icon', { hint: 'Font Awesome name, like fa-brands fa-discord.' })];
          case 'image': return [head, media(p + '.src', 'Picture or GIF'), txt(p + '.url', 'Link when clicked (optional)')];
          case 'video': return [head, txt(p + '.url', 'YouTube link')];
        }
        return [head];
      }, types.map(function (t) { return ['+ ' + t[0], t[1]]; }), 'No widgets.')])];
    },
    stickers: function () {
      function rand() { return { section: Math.random() < .5 ? 'top' : 'info', x: +(5 + Math.random() * 90).toFixed(1), y: +(8 + Math.random() * 84).toFixed(1), rot: Math.round(Math.random() * 50 - 25) }; }
      return [group('Stickers', [note('Stickers are pictures or GIFs you can place anywhere on the page. While the editor is open, drag them around on the page.'),
        h('div', { class: 'ed-row' }, [btn('Add one at a random spot', function () {
          set('stickers', (get('stickers') || []).concat([Object.assign({ src: '', size: 110, opacity: 1, back: false, float: true }, rand())])); changed(); draw();
        }), btn('Scatter all randomly', function () { (get('stickers') || []).forEach(function (st) { Object.assign(st, rand()); }); changed(); draw(); })]),
        list('stickers', function (p) {
          return [media(p + '.src', 'Sticker picture or GIF'), sel(p + '.section', 'On', [['info', 'Profile screen'], ['top', 'First screen']]),
            rng(p + '.size', 'Size', 20, 500, 1, 'px'), rng(p + '.rot', 'Rotation', -180, 180, 1, '°'), rng(p + '.opacity', 'Opacity', 0.1, 1, 0.05, ''),
            rng(p + '.x', 'Left to right', 0, 100, 0.5, '%'), rng(p + '.y', 'Top to bottom', 0, 100, 0.5, '%'),
            chk(p + '.back', 'Behind the cards'), chk(p + '.float', 'Float up and down'), chk(p + '.spin', 'Spin slowly'), chk(p + '.hide', 'Hide on phones')];
        }, [['Add sticker', { src: '', section: 'info', x: 15, y: 20, size: 120, rot: -8, opacity: 1, back: false, float: true }]], 'No stickers yet.')])];
    },
    more: function () {
      var nc = h('input', { type: 'password', placeholder: 'new code', autocomplete: 'new-password' });
      var imp = h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none', onchange: function () {
        var f = imp.files[0]; if (!f) return;
        f.text().then(function (t) { Site.cfg = Site.merge(Site.defaults, Site.migrate(JSON.parse(t))); changed('music'); Site.reconnect(); draw(); status('imported, publish to keep it', 'warn'); })
          .catch(function () { status('that file isn\'t a site file', 'bad'); });
      } });
      return [
        group('Credit button', [txt('credit.text', 'Small text'), txt('credit.name', 'Name')]),
        group('Lock code', [field('Change the code', nc, 'Takes effect for everyone after you publish.'),
          btn('Set new code', function () {
            var v = nc.value.trim(); if (v.length < 4) return status('use at least 4 characters', 'bad');
            Site.sha256(v).then(function (x) { Site.cfg.lockHash = x; nc.value = ''; changed(); status('new code set, publish to keep it', 'warn'); });
          })]),
        group('Backup', [btn('Download settings file', function () {
          var a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(Site.cfg, null, 2)], { type: 'application/json' })), download: 'site-config.json' });
          document.body.appendChild(a); a.click(); a.remove();
        }), btn('Load settings file', function () { imp.click(); }), imp,
          btn('Undo all unpublished changes', function () {
            Site.cfg = clone(published); localStorage.removeItem(LS.draft); changed('music'); Site.reconnect(); draw();
          }, 'danger')])
      ];
    },
    publish: function () {
      var t = h('input', { type: 'password', value: token(), placeholder: 'github_pat_…', autocomplete: 'off', oninput: function () { localStorage.setItem(LS.token, t.value.trim()); } });
      var r = h('input', { type: 'text', value: repo(), oninput: function () { localStorage.setItem(LS.repo, r.value.trim()); } });
      var b = h('input', { type: 'text', value: branch(), oninput: function () { localStorage.setItem(LS.branch, b.value.trim()); } });
      var check = h('small', { class: 'ed-h' });
      return [
        group('Publish', [note('Your edits show on this device straight away. Publishing saves them to your site\'s GitHub, so every visitor sees them about a minute later.'),
          btn('Publish now', publish, 'primary')]),
        group('GitHub key', [field('Key', t, 'Stays only in this browser. It never goes on the site.'),
          btn('Test key', function () {
            check.textContent = 'checking…';
            fetch('https://api.github.com/repos/' + repo(), { headers: { Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github+json' } })
              .then(function (x) { return x.json().then(function (j) { return [x.status, j]; }); })
              .then(function (a) { check.textContent = a[0] === 200 ? (a[1].permissions && a[1].permissions.push ? 'Works. This key can publish.' : 'This key can read but not write. Give it Contents: Read and write.') : 'GitHub said: ' + (a[1].message || a[0]); })
              .catch(function () { check.textContent = 'Couldn\'t reach GitHub.'; });
          }), check,
          h('ol', { class: 'ed-steps' }, [
            h('li', { text: 'On GitHub open Settings, Developer settings, Fine-grained tokens, Generate new token.' }),
            h('li', { text: 'Repository access: Only select repositories, pick vloxsins.github.io.' }),
            h('li', { text: 'Permissions: Contents, Read and write. Nothing else.' }),
            h('li', { text: 'Generate it, copy it, paste it above.' })
          ]),
          btn('Forget key on this device', function () { localStorage.removeItem(LS.token); t.value = ''; }, 'danger')]),
        group('Where it saves', [field('Repository', r), field('Branch', b)]),
        group('Leave editing', [btn('Lock the editor again', function () { sessionStorage.removeItem('vlox.unlocked'); close(); })])
      ];
    }
  };

  // copy a Discord picture so it stays even after you change it on Discord
  function snapshot(url, path, lockPath) {
    if (!url) return status('Discord isn\'t connected yet', 'bad');
    fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
      var ext = /gif/.test(b.type) ? 'gif' : 'png';
      return stage(new File([b], 'discord.' + ext, { type: b.type }));
    }).then(function (p) { set(path, p); set(lockPath, true); changed(); draw(); })
      .catch(function () { set(path, url); set(lockPath, true); changed(); draw(); });
  }

  /* ---------- panel ---------- */
  var navDragged = false;
  function slide(dir) { var nav = panel.querySelector('.ed-tabs'); nav.scrollBy({ left: dir * nav.clientWidth * .7, behavior: 'smooth' }); }
  function arrows() {
    if (!panel) return; var nav = panel.querySelector('.ed-tabs'), w = panel.querySelector('.ed-tabwrap');
    w.classList.toggle('can-l', nav.scrollLeft > 4); w.classList.toggle('can-r', nav.scrollLeft < nav.scrollWidth - nav.clientWidth - 4);
  }
  function draw() {
    if (!panel) return;
    var nav = panel.querySelector('.ed-tabs'); nav.innerHTML = '';
    var keep = nav.scrollLeft;
    TABS.forEach(function (t) {
      nav.appendChild(h('button', { type: 'button', class: t[0] === tab ? 'on' : '', onclick: function () { if (navDragged) return; tab = t[0]; draw(); } }, [h('i', { class: 'fa-solid ' + t[2] }), t[1]]));
    });
    nav.scrollLeft = keep;
    var on = nav.querySelector('.on');
    if (on) { var l = on.offsetLeft - nav.offsetLeft, r = l + on.offsetWidth; if (l < nav.scrollLeft + 30 || r > nav.scrollLeft + nav.clientWidth - 30) nav.scrollTo({ left: l - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' }); }
    arrows();
    var y = body.scrollTop; body.innerHTML = '';
    Site.onPresence = null;
    pages[tab]().forEach(function (n) { if (n) body.appendChild(n); });
    body.scrollTop = y;
  }
  function build() {
    document.head.appendChild(h('link', { rel: 'stylesheet', href: 'assets/editor.css?v=7' }));
    statusEl = h('span', { class: 'ed-st' });
    body = h('div', { class: 'ed-body', 'data-lenis-prevent': '' });
    panel = h('aside', { class: 'ed', 'aria-label': 'Site editor' }, [
      h('header', null, [h('div', null, [h('b', null, [h('i', { class: 'fa-solid fa-lock-open' }), ' Edit site']), statusEl]),
        h('div', { class: 'ed-hb' }, [btn('Publish', publish, 'primary'),
          h('button', { type: 'button', class: 'ed-x', title: 'Hide editor', onclick: function () { panel.classList.toggle('min'); } }, [h('i', { class: 'fa-solid fa-eye' })]),
          h('button', { type: 'button', class: 'ed-x', title: 'Close', onclick: close }, [h('i', { class: 'fa-solid fa-xmark' })])])]),
      h('div', { class: 'ed-tabwrap' }, [
        h('button', { type: 'button', class: 'ed-arr l', title: 'Earlier tabs', onclick: function () { slide(-1); } }, [h('i', { class: 'fa-solid fa-chevron-left' })]),
        h('nav', { class: 'ed-tabs', 'data-lenis-prevent': '' }),
        h('button', { type: 'button', class: 'ed-arr r', title: 'More tabs', onclick: function () { slide(1); } }, [h('i', { class: 'fa-solid fa-chevron-right' })])]),
      body
    ]);
    document.body.appendChild(panel);
    // the tab row slides: arrows, drag with mouse or finger, or the mouse wheel
    var nav = panel.querySelector('.ed-tabs'), sx = 0, sl = 0, down = false;
    nav.addEventListener('scroll', arrows, { passive: true });
    nav.addEventListener('wheel', function (e) { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { nav.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    nav.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; navDragged = false; sx = e.clientX; sl = nav.scrollLeft; });
    addEventListener('pointermove', function (e) { if (!down) return; var d = e.clientX - sx; if (Math.abs(d) > 5) { navDragged = true; nav.classList.add('drag'); } if (navDragged) nav.scrollLeft = sl - d; });
    addEventListener('pointerup', function () { if (!down) return; down = false; nav.classList.remove('drag'); setTimeout(function () { navDragged = false; }, 0); });
    addEventListener('beforeunload', function (e) { if (usedPaths().length) { e.preventDefault(); e.returnValue = ''; } });
  }
  function open() {
    if (!panel) build();
    // pick up where you left off on this device
    var d = null; try { d = JSON.parse(localStorage.getItem(LS.draft) || 'null'); } catch (e) {}
    if (d && JSON.stringify(d) !== JSON.stringify(Site.cfg) && !Site.editing) {
      Site.cfg = Site.merge(Site.defaults, Site.migrate(d)); Site.render(); Site.reconnect(); Site.music.reload();
    }
    Site.editing = true; document.body.classList.add('editing'); panel.classList.add('open'); panel.classList.remove('min');
    Site.onEdit = function (part) { changed(part); if (tab === 'stickers') draw(); };
    if (Site.lenis) Site.lenis.start();
    dirty = JSON.stringify(Site.cfg) !== JSON.stringify(published);
    status(dirty ? 'unpublished changes from last time' : 'everything is published', dirty ? 'warn' : '');
    draw();
  }
  function close() {
    panel.classList.remove('open'); Site.editing = false; document.body.classList.remove('editing'); Site.onPresence = null;
    if (dirty) status('unpublished changes', 'warn');
  }
  window.SiteEditor = { open: open, close: close };
})();
