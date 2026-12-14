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
    ['Music', 'fa-solid fa-music', '#1db954'], ['Ghost', 'fa-solid fa-ghost', '#9aa0a6'], ['Diamond', 'fa-regular fa-gem', '#29b6f6'],
    ['Owner', 'fa-solid fa-key', '#f0b232'], ['Admin', 'fa-solid fa-user-shield', '#f23f43'], ['Moderator', 'fa-solid fa-gavel', '#5865f2'],
    ['Partner', 'fa-solid fa-handshake', '#5865f2'], ['Early supporter', 'fa-solid fa-seedling', '#3ba55d'], ['Supporter', 'fa-solid fa-hand-holding-heart', '#f47fff'],
    ['Creator', 'fa-solid fa-video', '#ff0033'], ['Streamer', 'fa-solid fa-tower-broadcast', '#9146ff'], ['Artist', 'fa-solid fa-palette', '#ff7aa8'],
    ['Designer', 'fa-solid fa-pen-nib', '#ff6ec4'], ['Coder', 'fa-solid fa-terminal', '#23a55a'], ['Bot', 'fa-solid fa-robot', '#5865f2'],
    ['Legend', 'fa-solid fa-trophy', '#f0b232'], ['Champion', 'fa-solid fa-medal', '#f5c542'], ['Number one', 'fa-solid fa-ranking-star', '#f0b232'],
    ['Rich', 'fa-solid fa-sack-dollar', '#23a55a'], ['Rocket', 'fa-solid fa-rocket', '#ff6b2c'], ['Lightning', 'fa-solid fa-bolt-lightning', '#facc15'],
    ['Sparkles', 'fa-solid fa-wand-magic-sparkles', '#c77dff'], ['Moon', 'fa-solid fa-moon', '#c3b8ff'], ['Sun', 'fa-solid fa-sun', '#facc15'],
    ['Snow', 'fa-solid fa-snowflake', '#7dd3fc'], ['Clover', 'fa-solid fa-clover', '#22c55e'], ['Infinity', 'fa-solid fa-infinity', '#a855f7'],
    ['Ninja', 'fa-solid fa-user-ninja', '#3a3a3a'], ['Astronaut', 'fa-solid fa-user-astronaut', '#94a3b8'], ['Dragon', 'fa-solid fa-dragon', '#ef4444'],
    ['Cat', 'fa-solid fa-cat', '#f59e0b'], ['Dog', 'fa-solid fa-dog', '#b45309'], ['Spider', 'fa-solid fa-spider', '#3a3a3a'],
    ['Headphones', 'fa-solid fa-headphones', '#1db954'], ['Camera', 'fa-solid fa-camera', '#64748b'], ['Book', 'fa-solid fa-book', '#8a5a2b'],
    ['Student', 'fa-solid fa-graduation-cap', '#0ea5e9'], ['Australia', 'fa-solid fa-earth-oceania', '#0ea5e9'], ['Anchor', 'fa-solid fa-anchor', '#0a2540'],
    ['Bomb', 'fa-solid fa-bomb', '#3a3a3a'], ['Eye', 'fa-solid fa-eye', '#a855f7'], ['Chess', 'fa-solid fa-chess-knight', '#64748b'],
    ['Pizza', 'fa-solid fa-pizza-slice', '#f59e0b'], ['Coffee', 'fa-solid fa-mug-hot', '#8a5a2b'], ['Gift', 'fa-solid fa-gift', '#ef4444'],
    ['Discord', 'fa-brands fa-discord', '#5865f2'], ['Nitro', 'fa-solid fa-circle-nodes', '#f47fff'], ['Roblox', 'svg:roblox', '#ffffff'],
    ['YouTube', 'fa-brands fa-youtube', '#ff0033'], ['TikTok', 'fa-brands fa-tiktok', '#ffffff'], ['Twitch', 'fa-brands fa-twitch', '#9146ff'],
    ['Spotify', 'fa-brands fa-spotify', '#1db954'], ['Steam', 'fa-brands fa-steam', '#66c0f4'], ['Xbox', 'fa-brands fa-xbox', '#107c10'],
    ['PlayStation', 'fa-brands fa-playstation', '#0070d1'], ['Minecraft', 'fa-solid fa-cubes', '#5d9b3a'], ['Apple', 'fa-brands fa-apple', '#a3a3a3']
  ];
  // ready-made looks: each one sets colours, fonts, effects, background and gradients in one go
  var TEMPLATES = [
    ['Void', 'Pure black, white text, falling snow', { preset: 'void', bg: '#000000', card: '#050505', ink: '#ffffff', soft: '#bdbdbd', mute: '#6b6b6b', line: '#1a1a1a', accent: '#ffffff',
      font: 'Montserrat', fontName: '', radius: 26, glass: false, effect: 'snow', wallpaper: 'none', grayscalePfp: true, grad: { a: '#0b0b0b', b: '#8a8a8a', c: '', angle: 135, animate: true }, gradButtons: false, gradBorder: false, gradBg: false }, 'chips'],
    ['Clean', 'Bright and simple', { preset: 'light', bg: '#ffffff', card: '#ffffff', ink: '#0b0b0b', soft: '#3a3a3a', mute: '#8a8a8a', line: '#e4e4e4', accent: '#0b0b0b',
      font: 'Inter', fontName: '', radius: 22, glass: false, effect: 'none', wallpaper: 'none', grayscalePfp: false, grad: { a: '#0b0b0b', b: '#8a8a8a', c: '', angle: 135, animate: false }, gradButtons: false, gradBorder: false, gradBg: false }, 'pills'],
    ['Neon', 'Cyber colours, matrix rain, moving grid', { preset: 'cyber', bg: '#05010d', card: '#0d0620', ink: '#f2f0ff', soft: '#c3b8ff', mute: '#6f63a8', line: '#22174a', accent: '#00f0ff',
      font: 'Rajdhani', fontName: 'Orbitron', radius: 14, glass: true, effect: 'matrix', wallpaper: 'grid', grayscalePfp: false, grad: { a: '#ff00cc', b: '#333399', c: '', angle: 135, animate: true }, gradButtons: true, gradBorder: true, gradBg: false }, 'pills'],
    ['Sakura', 'Soft pink with falling petals', { preset: 'sakura', bg: '#fff5f8', card: '#ffffff', ink: '#3a1a28', soft: '#6e4659', mute: '#b48ea0', line: '#fbdbe6', accent: '#ff7aa8',
      font: 'Quicksand', fontName: 'Pacifico', radius: 30, glass: false, effect: 'sakura', wallpaper: 'gradient', grayscalePfp: false, grad: { a: '#ffd1dc', b: '#ff8fb1', c: '#c86bfa', angle: 135, animate: true }, gradButtons: true, gradBorder: false, gradBg: false }, 'pills'],
    ['Blood moon', 'Deep red with rain', { preset: 'blood', bg: '#0d0405', card: '#170809', ink: '#ffe9ea', soft: '#d6a9ac', mute: '#8c5a5e', line: '#3a1518', accent: '#ff2e3c',
      font: 'Oswald', fontName: 'Bebas Neue', radius: 10, glass: false, effect: 'rain', wallpaper: 'spotlight', grayscalePfp: true, grad: { a: '#3a0006', b: '#ff2e3c', c: '', angle: 135, animate: true }, gradButtons: false, gradBorder: true, gradBg: false }, 'icons'],
    ['Deep sea', 'Midnight blue with bubbles and ripples', { preset: 'midnight', bg: '#070b14', card: '#0d1424', ink: '#e8eefc', soft: '#aeb9d6', mute: '#6b7899', line: '#1c2740', accent: '#7aa2ff',
      font: 'Outfit', fontName: '', radius: 24, glass: true, effect: 'bubbles', wallpaper: 'waves', grayscalePfp: false, grad: { a: '#00c6ff', b: '#0072ff', c: '', angle: 135, animate: true }, gradButtons: true, gradBorder: false, gradBg: false }, 'chips'],
    ['Arcade', 'Pixel fonts, sharp corners, stars', { preset: 'dark', bg: '#0a0a0a', card: '#121212', ink: '#f2f2f2', soft: '#c4c4c4', mute: '#7a7a7a', line: '#262626', accent: '#ffffff',
      font: 'Silkscreen', fontName: 'Press Start 2P', radius: 0, glass: false, effect: 'stars', wallpaper: 'dots', grayscalePfp: false, grad: { a: '#ff4d4d', b: '#ffd93d', c: '#4dff88', angle: 90, animate: true }, gradButtons: false, gradBorder: true, gradBg: false }, 'big'],
    ['Gold', 'Black and gold with fireflies', { preset: 'gold', bg: '#0c0a06', card: '#15120b', ink: '#fbf3df', soft: '#d9c79a', mute: '#8c7d55', line: '#2e2716', accent: '#f5c542',
      font: 'Cormorant Garamond', fontName: 'DM Serif Display', radius: 18, glass: false, effect: 'fireflies', wallpaper: 'none', grayscalePfp: false, grad: { a: '#f7971e', b: '#ffd200', c: '', angle: 135, animate: true }, gradButtons: true, gradBorder: true, gradBg: false }, 'chips'],
    ['Aurora', 'Glowing northern lights behind glass', { preset: 'nord', bg: '#0b1020', card: '#121a30', ink: '#eaf2ff', soft: '#b9c7e6', mute: '#7484a8', line: '#22304f', accent: '#00f5a0',
      font: 'Sora', fontName: '', radius: 28, glass: true, effect: 'stars', wallpaper: 'aurora', grayscalePfp: false, grad: { a: '#00f5a0', b: '#00d9f5', c: '#7f5cff', angle: 135, animate: true }, gradButtons: true, gradBorder: false, gradBg: false }, 'pills'],
    ['Paper', 'Warm paper and a classic serif', { preset: 'paper', bg: '#f4efe6', card: '#fbf8f2', ink: '#2b2621', soft: '#5a5148', mute: '#978b7d', line: '#e3d9c9', accent: '#8a5a2b',
      font: 'Libre Baskerville', fontName: 'Playfair Display', radius: 14, glass: false, effect: 'none', wallpaper: 'none', grayscalePfp: true, grad: { a: '#0b0b0b', b: '#8a8a8a', c: '', angle: 135, animate: false }, gradButtons: false, gradBorder: false, gradBg: false }, 'chips'],
    ['Terminal', 'Monospace and minimal', { preset: 'dark', bg: '#050805', card: '#0a100a', ink: '#d7ffd9', soft: '#9fd8a4', mute: '#5d8a62', line: '#1a2a1b', accent: '#4ade80',
      font: 'JetBrains Mono', fontName: 'VT323', radius: 6, glass: false, effect: 'none', wallpaper: 'none', grayscalePfp: true, grad: { a: '#11998e', b: '#38ef7d', c: '', angle: 135, animate: true }, gradButtons: false, gradBorder: false, gradBg: false }, 'icons'],
    ['Lavender', 'Pastel purple with hearts', { preset: 'lavender', bg: '#f7f3ff', card: '#ffffff', ink: '#24183d', soft: '#54487a', mute: '#9a8fbf', line: '#e6dcfb', accent: '#8b5cf6',
      font: 'Nunito', fontName: 'Fredoka', radius: 30, glass: false, effect: 'hearts', wallpaper: 'none', grayscalePfp: false, grad: { a: '#e0c3fc', b: '#8ec5fc', c: '', angle: 135, animate: true }, gradButtons: true, gradBorder: false, gradBg: false }, 'pills']
  ];
  // settings a saved profile leaves alone: your lock code, guestbook, contact and view counter
  var PROFILE_KEEP = ['profiles', 'lockHash', 'version', 'guestbook', 'contact', 'views'];
  var undoCfg = null, undoName = '', keepLay = true;
  function cloneCfg(o) { return JSON.parse(JSON.stringify(o)); }
  function remember(label) { undoCfg = cloneCfg(Site.cfg); undoName = label; }
  function snapProfile() { var c = cloneCfg(Site.cfg); PROFILE_KEEP.forEach(function (k) { delete c[k]; }); return c; }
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
    ['profile', 'Profile', 'fa-user'], ['presets', 'Presets', 'fa-layer-group'], ['style', 'Style', 'fa-palette'], ['fonts', 'Fonts', 'fa-font'], ['gradient', 'Gradients', 'fa-droplet'],
    ['background', 'Background', 'fa-mountain-sun'], ['links', 'Socials', 'fa-hashtag'], ['badges', 'Badges', 'fa-certificate'], ['music', 'Music', 'fa-music'],
    ['widgets', 'Widgets', 'fa-table-cells-large'], ['stickers', 'Stickers', 'fa-note-sticky'], ['guestbook', 'Guestbook & contact', 'fa-feather-pointed'], ['settings', 'Settings', 'fa-gear']
  ];

  function lanyardLine() {
    var s = Site.lanyard, u = Site.user;
    if (s === 'ok' && u) return 'Connected as @' + u.username + '. Your picture, decoration, status and Spotify are live.';
    if (s === 'not-monitored') return 'Discord isn\'t sharing this account yet. Stay in the Lanyard Discord server and check the ID.';
    if (s === 'connecting') return 'Connecting to Discord…';
    return 'Paste your Discord user ID to make the site follow your Discord.';
  }

  /* a font picker that shows every font in its own letters */
  var previews = false;
  function loadPreviews() {
    if (previews) return; previews = true;
    for (var i = 0; i < FONTS.length; i += 25) {
      document.head.appendChild(h('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?' +
        FONTS.slice(i, i + 25).map(function (f) { return 'family=' + f.replace(/ /g, '+'); }).join('&') + '&display=swap' }));
    }
  }
  function fontPick(path, label, empty) {
    var cur = get(path) || '', pop = null;
    var face = function (f) { return f ? '"' + f + '", Montserrat, sans-serif' : ''; };
    var shown = h('span', { class: 'ed-fp-v', text: cur || empty || 'Montserrat' }); shown.style.fontFamily = face(cur);
    var b = h('button', { type: 'button', class: 'ed-fp', onclick: function () { if (pop) shut(); else openList(); } }, [shown, h('i', { class: 'fa-solid fa-chevron-down' })]);
    var wrap = h('div', { class: 'ed-f' }, [h('span', { class: 'ed-l', text: label }), b]);
    function openList() {
      loadPreviews();
      var q = h('input', { type: 'text', placeholder: 'Search fonts', oninput: function () {
        var v = q.value.toLowerCase().trim();
        [].forEach.call(ul.children, function (o) { o.hidden = !!v && o.dataset.f.indexOf(v) < 0; });
      } });
      var ul = h('div', { class: 'ed-fl' }, (empty ? [''] : []).concat(FONTS).map(function (f) {
        var o = h('button', { type: 'button', class: 'ed-fo' + (f === cur ? ' on' : ''), 'data-f': (f || empty).toLowerCase(), onclick: function () {
          set(path, f); cur = f; changed(); shown.textContent = f || empty; shown.style.fontFamily = face(f); shut();
          if (wrap.onpick) wrap.onpick(f);
        } }, [h('span', { text: f || empty }), f ? h('small', { text: 'Aa 123' }) : null]);
        o.style.fontFamily = face(f);
        return o;
      }));
      pop = h('div', { class: 'ed-fpop' }, [q, ul]);
      wrap.appendChild(pop); b.classList.add('open');
      setTimeout(function () {
        var on = ul.querySelector('.on'); if (on) ul.scrollTop = on.offsetTop - ul.clientHeight / 2;
        if (window.matchMedia && matchMedia('(pointer: fine)').matches) q.focus();
      }, 0);
    }
    function shut() { if (pop) pop.remove(); pop = null; b.classList.remove('open'); }
    return wrap;
  }

  /* gradients */
  function swatches(path, after) {
    return h('div', { class: 'ed-presets ed-grads' + (path === 'theme.grad' ? '' : ' mini') }, GRADS.map(function (g) {
      return h('button', { type: 'button', title: g[0], style: 'background:linear-gradient(135deg,' + g.slice(1).filter(Boolean).join(',') + ');color:#fff', onclick: function () {
        var cur = get(path) || {}; cur.a = g[1]; cur.b = g[2]; cur.c = g[3] || ''; set(path, cur); changed(); if (after) after(); draw();
      } }, [path === 'theme.grad' ? g[0] : '']);
    }));
  }
  function partGrad(x) {
    var k = x[0], p = 'theme.tg.' + k, c = get(p) || {}, use = c.use === 'main' || c.use === 'own' ? c.use : '';
    var seg = h('div', { class: 'ed-seg' }, [['', 'Off'], ['main', 'Main'], ['own', 'Own']].map(function (o) {
      return h('button', { type: 'button', class: use === o[0] ? 'on' : '', onclick: function () {
        var cur = get(p) || {}; cur.use = o[0];
        if (o[0] === 'own' && !cur.a) { var g = get('theme.grad') || {}; cur.a = g.a; cur.b = g.b; cur.c = g.c || ''; cur.angle = g.angle == null ? 135 : g.angle; cur.move = !!g.animate; }
        set(p, cur); changed(); draw();
      } }, [o[1]]);
    }));
    var sw = h('span', { class: 'ed-pgs' });
    if (use) sw.style.background = Site.grad(use === 'own' ? c : get('theme.grad')).plain;
    var kids = [h('div', { class: 'ed-pg-h' }, [sw, h('b', { text: x[1] }), seg])];
    if (use === 'own') kids.push(h('div', { class: 'ed-pg-own' }, [swatches(p), col(p + '.a', 'First colour'), col(p + '.b', 'Second colour'), colOpt(p + '.c', 'Third colour'),
      rng(p + '.angle', 'Direction', 0, 360, 5, '°'), chk(p + '.move', 'Make it move')]));
    return h('div', { class: 'ed-pg' + (use === 'own' ? ' open' : '') }, kids);
  }

  var openSticker = -1;
  function addSticker(src) {
    var arr = get('stickers') || [];
    arr.push({ src: src, section: 'info', x: 50, y: 50, size: 130, rot: 0, opacity: 1, anim: 'float', back: false });
    set('stickers', arr); changed();
    place(arr.length - 1, true);
  }
  // hide the editor, let him point at the spot, then bring it back with that sticker open
  function place(i, isNew) {
    panel.classList.add('min', 'placing-now');
    Site.placeSticker(i, function (ok) {
      panel.classList.remove('min', 'placing-now');
      if (!ok && isNew) get('stickers').splice(i, 1);
      openSticker = ok ? i : openSticker;
      changed('stickers'); tab = 'stickers'; draw();
      status(ok ? 'sticker placed, change it below or drag it on the page' : 'placing cancelled', ok ? '' : 'warn');
      if (ok && dirty) setTimeout(function () { status('unpublished changes', 'warn'); }, 2500);
    });
  }

  var pages = {
    profile: function () {
      var ly = h('small', { class: 'ed-h', text: lanyardLine() });
      Site.onPresence = function () { ly.textContent = lanyardLine(); };
      return [
        group('Name', [txt('profile.name', 'Display name'),
          chk('profile.nameLock', 'Lock name', 'On: always shows the name above. Off: shows your Discord display name and changes with it.')]),
        group('About', [txt('profile.tagline', 'Description'), txt('profile.location', 'Location', { hint: 'Leave empty to hide it.' }),
          h('span', { class: 'ed-l', text: 'Bio paragraphs' }),
          list('profile.bio', function (p) { var i = h('textarea', { rows: 3, oninput: function () { set(p, i.value); changed(); } }); i.value = get(p) || ''; return [i]; }, [['Add paragraph', '']])]),
        group('Profile picture', [
          chk('profile.avatarLock', 'Lock picture', 'On: keeps the picture below even when you change it on Discord. Off: follows your Discord picture live.', null, draw),
          media('profile.avatarUrl', 'Locked picture', { lock: 'profile.avatarLock', hint: 'Pictures and GIFs work.' }),
          btn('Use my current Discord picture', function () { snapshot(Site.discordAvatar(512), 'profile.avatarUrl', 'profile.avatarLock'); }),
          chk('theme.grayscalePfp', 'Black and white until hovered'), chk('profile.statusDot', 'Show online status dot', 'Green, yellow, red or grey from Discord.')]),
        group('Decoration', [
          chk('profile.decoShow', 'Show decoration'),
          chk('profile.decoLock', 'Lock decoration', 'On: uses the picture below instead of your Discord decoration. Leave it empty to show none.'),
          media('profile.decoUrl', 'Locked decoration', { lock: 'profile.decoLock', hint: 'A transparent PNG or APNG frame, like Discord\'s.' }),
          btn('Use my current Discord decoration', function () {
            var d = Site.user && Site.user.avatar_decoration_data;
            if (!d) return status('you have no Discord decoration right now', 'bad');
            snapshot('https://cdn.discordapp.com/avatar-decoration-presets/' + d.asset + '.png?size=240&passthrough=true', 'profile.decoUrl', 'profile.decoLock');
          })]),
        group('Big name on the first screen', [area('hero.words', 'Typing words', { lines: true, hint: 'One per line. They type and delete in a loop.' }), txt('hero.cue', 'Scroll hint')]),
        group('Discord', [txt('discordId', 'Discord user ID', { part: 'discord' }), ly]),
        viewsGroup()
      ];
    },
    style: function () {
      var row = h('div', { class: 'ed-presets' }, Object.keys(PRESETS).map(function (k) {
        var p = PRESETS[k];
        return h('button', { type: 'button', title: k, class: get('theme.preset') === k ? 'on' : '', style: 'background:' + p.bg + ';color:' + p.ink + ';border-color:' + p.line, onclick: function () {
          Object.keys(p).forEach(function (c) { Site.cfg.theme[c] = p[c]; }); Site.cfg.theme.preset = k; changed(); draw();
        } }, [h('i', { style: 'background:' + p.accent }), k]);
      }));
      return [
        group('Layout', [sel('theme.layout', 'Layout', [['panel', 'Card with Discord status at the side'], ['long', 'One long card, widgets next to the music'], ['bubble', 'Card with your Discord status as a thought bubble']]),
          sel('theme.media', 'Video and music (long layout)', [['side', 'Side by side'], ['stack', 'Video across the whole width, music below it']]),
          sel('theme.flow', 'Scrolling after the banner', [['screens', 'Stop at the profile, then at the music and widgets'], ['one', 'One smooth scroll through the profile, video and music']]),
          note('Your profile, music player, widgets and the designed by button share the second screen when they fit. When they don\'t, the music and widgets get a third screen.')]),
        group('Theme', [row]),
        group('Colours', [col('theme.bg', 'Background'), col('theme.card', 'Cards'), col('theme.ink', 'Text'), col('theme.soft', 'Soft text'),
          col('theme.mute', 'Faded text'), col('theme.line', 'Lines'), col('theme.accent', 'Accent')]),
        group('Shape', [rng('theme.radius', 'Corner roundness', 0, 40, 1, 'px'), chk('theme.dots', 'Screen dots on the right')])
      ];
    },
    fonts: function () {
      return [
        group('Fonts', [note('Tap a box to see every font written in its own style. All are free Google Fonts and load for visitors by themselves.'),
          fontPick('theme.font', 'Whole page'), fontPick('theme.fontName', 'Your name and the big typing text', 'Same as the page'),
          fontPick('theme.fontMsg', 'Messages: description, bio, status and lyrics', 'Same as the page'),
          fontPick('theme.fontWidgets', 'Widgets and the music player', 'Same as the page'), fontPick('theme.fontSocials', 'Socials', 'Same as the page')])
      ];
    },
    gradient: function () {
      var g = get('theme.grad') || {};
      var prev = h('div', { class: 'ed-gprev' }); prev.style.background = Site.grad(g).plain;
      return [
        group('Main gradient', [swatches('theme.grad'), prev, col('theme.grad.a', 'First colour'), col('theme.grad.b', 'Second colour'), colOpt('theme.grad.c', 'Third colour (optional)'),
          rng('theme.grad.angle', 'Direction', 0, 360, 5, '°'), chk('theme.grad.animate', 'Make it move', 'The colours slowly shift back and forth.')]),
        group('Gradient on each text', [note('Off keeps the normal colour. Main uses the gradient above. Own gives that text its own colours.')].concat(Site.textParts.map(partGrad))),
        group('Gradient on other parts', [chk('theme.gradBg', 'Page background'), chk('theme.gradBorder', 'Card borders'), chk('theme.gradButtons', 'Play buttons and the credit button')])
      ];
    },
    background: function () {
      var walls = h('div', { class: 'ed-presets' }, WALLS.map(function (w) {
        return h('button', { type: 'button', class: (get('theme.wallpaper') || 'none') === w[0] ? 'on' : '', onclick: function () { set('theme.wallpaper', w[0]); changed(); draw(); } }, [h('i', { class: 'fa-solid ' + w[2] }), w[1]]);
      }));
      var fxs = h('div', { class: 'ed-presets' }, EFFECTS.map(function (w) {
        return h('button', { type: 'button', class: (get('theme.effect') || 'none') === w[0] ? 'on' : '', onclick: function () { set('theme.effect', w[0]); changed(); draw(); } }, [h('i', { class: 'fa-solid ' + w[2] }), w[1]]);
      }));
      return [
        group('Banner', [chk('hero.show', 'Show the first screen'),
          chk('hero.bannerLock', 'Lock banner', 'On: shows the banner below. Off: uses your profile picture and changes with it.'),
          media('hero.bannerUrl', 'Banner picture or video', { lock: 'hero.bannerLock', hint: 'Picture, GIF, or an MP4 or WebM video.' }),
          chk('hero.halftone', 'Halftone dots effect')]),
        group('Live wallpaper', [note('Moving backgrounds drawn on the page, in your main gradient\'s colours.'), walls,
          rng('theme.wallSpeed', 'Speed', 0.2, 3, 0.1, 'x')]),
        group('Picture or video wallpaper', [media('theme.bgImage', 'Picture, GIF or video', { ph: 'upload, or paste a picture, MP4 or YouTube link', hint: 'MP4 and WebM uploads play muted on a loop. A YouTube link plays muted behind the page. Leave empty for none.' }),
          rng('theme.bgDim', 'Darken', 0, 90, 1, '%'), rng('theme.bgBlur', 'Blur', 0, 40, 1, 'px'),
          chk('theme.glass', 'Glass cards', 'See-through blurred cards, looks best with a wallpaper.')]),
        group('Falling and floating effects', [fxs])
      ];
    },
    links: function () {
      var quick = ['youtube', 'tiktok', 'instagram', 'x', 'discord', 'roblox', 'twitch', 'spotify', 'github', 'steam', 'snapchat', 'guns'].map(function (k) {
        var n = LINKS.filter(function (l) { return l[0] === k; })[0];
        return ['+ ' + n[1], { type: k, label: n[1], url: '' }];
      });
      quick.push(['+ Other', { type: 'link', label: '', url: '' }]);
      return [
        group('Look', [sel('socials.style', 'Style', [['chips', 'Logo and name'], ['icons', 'Logos only'], ['pills', 'Logo and name in bubbles'], ['big', 'Big tiles']]),
          sel('socials.color', 'Logo colour', [['ink', 'Black (your text colour)'], ['brand', 'Each app\'s own colour'], ['custom', 'One colour I pick'], ['gradient', 'My main gradient']], null, draw),
          get('socials.color') === 'custom' ? col('socials.custom', 'Colour') : null,
          rng('socials.size', 'Logo size', 12, 40, 1, 'px'),
          note('A gradient on the social names is in Gradients. One social can also have its own colour or font below.')]),
        group('Your socials', [note('Add as many as you like, even several YouTube or TikTok accounts. Change the order with the arrows.'),
          list('links', function (p, it) {
            return [sel(p + '.type', 'App', LINKS, null, draw), txt(p + '.label', 'Name shown', { ph: 'like @vloxsins' }), txt(p + '.url', 'Link', { ph: 'https://…' }),
              it.type === 'custom' ? txt(p + '.icon', 'Icon', { ph: 'fa-brands fa-whatsapp', hint: 'Any Font Awesome icon name.' }) : null,
              colOpt(p + '.color', 'Own colour (optional)'), fontPick(p + '.font', 'Own font (optional)', 'Same as the other socials')];
          }, quick, 'No socials yet.')])
      ];
    },
    badges: function () {
      var gal = h('div', { class: 'ed-bgal' }, BADGES.map(function (b) {
        var n = h('button', { type: 'button', title: 'Add ' + b[0], style: 'color:' + b[2], onclick: function () {
          set('badges', (get('badges') || []).concat([{ label: b[0], icon: b[1], color: b[2], show: true }])); changed(); draw();
          status(b[0] + ' badge added', 'ok');
        } }, [Site.iconNode(b[1]), h('small', { text: b[0] })]);
        return n;
      }));
      return [
        group('Add a badge', [note('Tap one to put it next to your name. Visitors see its name when they hover it.'), gal,
          btn('+ Badge with my own picture', function () { set('badges', (get('badges') || []).concat([{ label: 'Badge', icon: '', color: '', show: true }])); changed(); draw(); })]),
        group('Your badges', [list('badges', function (p, it) {
          var isImg = it.icon != null && !/^(fa-|svg:)/.test(it.icon);
          return [chk(p + '.show', 'Show'), txt(p + '.label', 'Name (shows on hover)'),
            isImg ? media(p + '.icon', 'Badge picture') : sel(p + '.icon', 'Icon', BADGES.map(function (b) { return [b[1], b[0]]; }).concat([[it.icon, 'Current']]), null, draw),
            isImg ? null : col(p + '.color', 'Colour')];
        }, [], 'No badges yet. Tap one above.')])
      ];
    },
    music: function () {
      return [
        group('Player', [chk('music.show', 'Show the lyrics player'),
          sel('music.mode', 'What it plays', [['live', 'Follow my Spotify, play my songs when I\'m not listening'], ['locked', 'Lock to my songs, ignore Spotify']], 'mode'),
          chk('music.lyrics', 'Synced lyrics', null, 'lyrics'), chk('music.autoplay', 'Start my songs when someone enters'), chk('music.shuffle', 'Shuffle my songs'),
          rng('music.volume', 'Volume', 0, 1, 0.05, '')]),
        group('Spotify\'s own player', [sel('music.embedBar', 'Spotify\'s player with the cover and the green logo', [['auto', 'Show it for albums and playlists, or if a browser won\'t start the song'], ['hide', 'Never show it']], 'music'),
          note('Hidden, the song, the album or the playlist plays through your own music card with its lyrics, and visitors press your play button.')]),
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
        ['Picture', { type: 'image', src: '', url: '' }], ['YouTube video', { type: 'video', url: '', mode: 'cover', btnStyle: 'pill' }]];
      return [group('Widgets', [note('With the long layout, widgets sit next to the music player. With the other layouts they sit beside your profile card.'), list('widgets', function (p, w) {
        var head = h('b', { class: 'ed-wt', text: ({ discord: 'Discord status', clock: 'Clock', text: 'Text', link: 'Link button', image: 'Picture', video: 'YouTube video' })[w.type] || w.type });
        switch (w.type) {
          case 'discord': return [head, txt(p + '.title', 'Title when offline'), chk(p + '.showActivity', 'Show what I\'m playing')];
          case 'clock': return [head, txt(p + '.title', 'Title'), txt(p + '.tz', 'Time zone', { hint: 'Like Australia/Sydney or Europe/London. Empty uses the visitor\'s time.' }), chk(p + '.seconds', 'Show seconds')];
          case 'text': return [head, txt(p + '.title', 'Title'), area(p + '.text', 'Text')];
          case 'link': return [head, txt(p + '.title', 'Title'), txt(p + '.text', 'Small text'), txt(p + '.url', 'Link'), txt(p + '.icon', 'Icon', { hint: 'Font Awesome name, like fa-brands fa-discord.' })];
          case 'image': return [head, media(p + '.src', 'Picture or GIF'), txt(p + '.url', 'Link when clicked (optional)')];
          case 'video': return [head].concat(videoFields(p, w));
        }
        return [head];
      }, types.map(function (t) { return ['+ ' + t[0], t[1]]; }), 'No widgets.')])];
    },
    stickers: function () {
      var file = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function () {
        var f = file.files[0]; file.value = ''; if (!f) return;
        stage(f).then(addSticker, function () {});
      } });
      var link = h('input', { type: 'text', placeholder: 'or paste a picture or GIF link' });
      var arr = get('stickers') || [];
      return [
        group('Add a sticker', [note('Pick a picture, then move your mouse over the page and click where it goes. Before you click, the buttons at the bottom make it bigger, smaller or turn it.'),
          h('div', { class: 'ed-row' }, [btn('Upload a picture and place it', function () { file.click(); }, 'primary'), file]),
          h('div', { class: 'ed-media' }, [link, h('button', { type: 'button', class: 'ed-b wide', onclick: function () {
            var v = link.value.trim(); if (!Site.safeSrc(v)) return status('paste a picture link that starts with https://', 'bad'); addSticker(v);
          } }, ['Place'])])]),
        group('Your stickers', [arr.length ? note('Tap a sticker to change it. On the page you can also drag it, and clicking it opens it here.') : null,
          list('stickers', function (p, s, i) {
            var open = openSticker === i, a = s.anim || (s.spin ? 'spin' : s.float ? 'float' : 'none');
            var sum = h('button', { type: 'button', class: 'ed-sum' + (open ? ' on' : ''), onclick: function () { openSticker = open ? -1 : i; draw(); } }, [
              Site.safeSrc(s.src) ? h('img', { src: Site.safeSrc(s.src), alt: '' }) : h('i', { class: 'fa-regular fa-image' }),
              h('span', { text: ({ top: 'First screen', more: 'Music screen' })[s.section] || 'Profile screen' }), h('i', { class: 'fa-solid fa-chevron-' + (open ? 'up' : 'down') })]);
            if (!open) return [sum];
            return [sum, h('div', { class: 'ed-row' }, [btn('Move it with the mouse', function () { place(i, false); }), btn('Copy it', function () {
              var c = clone(s); c.x = Math.min(95, (+c.x || 50) + 6); c.y = Math.min(95, (+c.y || 50) + 6); arr.splice(i + 1, 0, c); openSticker = i + 1; changed(); draw();
            })]),
              media(p + '.src', 'Picture or GIF'),
              rng(p + '.size', 'Size', 20, 600, 1, 'px'), rng(p + '.rot', 'Turn', -180, 180, 1, '°'), rng(p + '.opacity', 'See-through', 0.1, 1, 0.05, ''),
              sel(p + '.anim', 'Movement', [['none', 'Still'], ['float', 'Float up and down'], ['spin', 'Spin slowly'], ['pulse', 'Pulse'], ['wiggle', 'Wiggle'], ['bounce', 'Bounce']]),
              rng(p + '.round', 'Round corners', 0, 50, 1, '%'), colOpt(p + '.glow', 'Glow colour'), s.glow ? rng(p + '.glowSize', 'Glow size', 2, 60, 1, 'px') : null,
              chk(p + '.flip', 'Flip it'), chk(p + '.gray', 'Black and white'), chk(p + '.back', 'Behind the cards'), chk(p + '.hide', 'Hide on phones')];
          }, [], 'No stickers yet.')])
      ];
    },
    presets: function () {
      loadPreviews();
      var grid = h('div', { class: 'ed-tpls' }, TEMPLATES.map(function (t) {
        var th = t[2], face = '"' + (th.fontName || th.font) + '", Montserrat, sans-serif';
        var bar = h('i', { class: 'ed-tpl-bar' }); bar.style.background = 'linear-gradient(90deg,' + [th.grad.a, th.grad.b, th.grad.c].filter(Boolean).join(',') + ')';
        var name = h('b', { text: t[0] }); name.style.fontFamily = face;
        var card = h('button', { type: 'button', class: 'ed-tpl' + (get('theme.preset') === th.preset && get('theme.font') === th.font ? ' on' : ''), title: t[1], onclick: function () {
          remember('the look before ' + t[0]);
          Object.keys(th).forEach(function (k) { Site.cfg.theme[k] = cloneCfg(th[k]); });
          Site.cfg.socials.style = t[3];
          if (!keep.checked) { Site.cfg.theme.layout = 'long'; Site.cfg.theme.media = 'stack'; Site.cfg.theme.flow = 'one'; }
          changed(); draw(); status(t[0] + ' loaded. Publish to keep it, or press Undo.', 'warn');
        } }, [name, h('small', { text: t[1] }), bar]);
        card.style.background = th.bg; card.style.color = th.ink; card.style.borderColor = th.line;
        card.querySelector('small').style.color = th.mute;
        return card;
      }));
      var keep = h('input', { type: 'checkbox', onchange: function () { keepLay = keep.checked; } }); keep.checked = keepLay;
      var keepRow = h('label', { class: 'ed-sw' }, [keep, h('i'), h('div', null, [h('b', { text: 'Keep my layout and scrolling' }),
        h('small', { class: 'ed-h', text: 'Off: the look also switches to one long scroll with the video above the music.' })])]);
      var undoRow = undoCfg ? h('div', { class: 'ed-row' }, [btn('Undo: go back to ' + undoName, function () {
        Site.cfg = undoCfg; undoCfg = null; changed('music'); Site.reconnect(); draw(); status('back to how it was', 'ok');
      })]) : null;

      var list = get('profiles') || [];
      var nameI = h('input', { type: 'text', maxlength: '40', placeholder: 'Name this profile, like Winter or Main' });
      var saveMsg = h('small', { class: 'ed-h' });
      function saveProfile() {
        var n = nameI.value.trim(); if (!n) { saveMsg.textContent = 'Give it a name first.'; return; }
        var all = (get('profiles') || []).filter(function (p) { return p.name.toLowerCase() !== n.toLowerCase(); });
        all.unshift({ id: Date.now().toString(36), name: n, t: Date.now(), data: snapProfile() });
        set('profiles', all.slice(0, 30)); changed();
        if (token()) { publish(); saveMsg.textContent = 'Saved "' + n + '". Publishing so it\'s on every device.'; }
        else saveMsg.textContent = 'Saved "' + n + '" on this device. Add your GitHub key in Settings and press Publish to keep it on every device.';
        draw();
      }
      var rows = list.map(function (p, i) {
        return h('div', { class: 'ed-prof' }, [
          h('div', null, [h('b', { text: p.name }), h('small', { text: 'saved ' + new Date(p.t).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }) })]),
          h('div', { class: 'ed-row' }, [
            btn('Load', function () {
              remember('the look before ' + p.name);
              var next = Site.merge(Site.defaults, Site.migrate(cloneCfg(p.data)));
              PROFILE_KEEP.forEach(function (k) { if (Site.cfg[k] !== undefined) next[k] = Site.cfg[k]; else delete next[k]; });
              Site.cfg = next; changed('music'); Site.reconnect(); draw();
              status('"' + p.name + '" loaded. Publish to show it to everyone, or press Undo.', 'warn');
            }, 'primary'),
            btn('Update', function () {
              var all = (get('profiles') || []).slice(); all[i] = { id: p.id, name: p.name, t: Date.now(), data: snapProfile() };
              set('profiles', all); changed(); if (token()) publish(); draw(); status('"' + p.name + '" now matches your current site', 'ok');
            }),
            btn('Delete', function () {
              if (!confirm('Delete the profile "' + p.name + '"?')) return;
              var all = (get('profiles') || []).slice(); all.splice(i, 1); set('profiles', all); changed(); if (token()) publish(); draw();
            }, 'danger')])]);
      });
      return [
        group('Ready-made looks', [note('Tap one to try it. It changes colours, fonts, effects, background and gradients. Your name, picture, socials, music and widgets stay.'), keepRow, grid, undoRow]),
        group('Your saved profiles', [note('Save the whole site as it looks now, then load it again any time. Profiles are kept in your site, so they show on every device you edit from once published. Your lock code, guestbook, contact and view counter stay as they are when you load one.'),
          field('Save what you have now', nameI), h('div', { class: 'ed-row' }, [btn('Save profile', saveProfile, 'primary')]), saveMsg]
          .concat(rows.length ? rows : [note('No saved profiles yet.')]))
      ];
    },
    guestbook: function () {
      var G = window.Guestbook;
      if (!G) return [note('The guestbook is still loading. Try this tab again in a moment.')];
      var q = G.queue(), book = get('guestbook.entries') || [], server = G.api();
      function preview(e, tools, extra) {
        return h('div', { class: 'ed-gbe' }, [G.sigSvg(e.s), h('div', { class: 'ed-gbm' }, [
          h('span', { text: (e.name ? e.name + '  ' : '') + (e.n ? '"' + e.n + '"  ' : '') + G.fmtDate(e.t) }),
          extra ? h('small', { class: 'ed-h', text: extra }) : null].concat(tools))]);
      }
      // signatures on the guestbook server, with each signer's private contact, read with your GitHub key
      var liveBox = h('div');
      function loadAdmin() {
        if (!server) return;
        if (!token()) { liveBox.replaceChildren(note('Save your GitHub key in Settings to see contacts and delete signatures here.')); return; }
        liveBox.replaceChildren(note('Loading signatures…'));
        fetch(server + '/admin', { headers: { Authorization: 'Bearer ' + token() } }).then(function (r) { return r.json().then(function (j) { j._s = r.status; return j; }); })
          .then(function (j) {
            if (!j.ok) { liveBox.replaceChildren(note(j._s === 401 ? 'The server didn\'t accept your GitHub key. Check it in Settings.' : 'Couldn\'t read the signatures right now.')); return; }
            var who = {}; (j.contacts || []).forEach(function (c) { who[c.id] = c.c; });
            var rows = (j.entries || []).map(G.clean).filter(Boolean).map(function (e) {
              return preview(e, [btn('Delete', function () {
                fetch(server + '/entries/' + e.id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token() } })
                  .then(function (r) { if (!r.ok) throw 0; status('signature deleted', 'ok'); loadAdmin(); }).catch(function () { status('couldn\'t delete that one', 'bad'); });
              })], who[e.id] ? 'contact: ' + who[e.id] : '');
            });
            liveBox.replaceChildren.apply(liveBox, rows.length ? rows : [note('No signatures yet.')]);
          }).catch(function () { liveBox.replaceChildren(note('Couldn\'t reach the guestbook server. Check the address above.')); });
      }
      var waiting = q.map(function (e) {
        return preview(e, [btn('Approve', function () {
          set('guestbook.entries', [e].concat((get('guestbook.entries') || []).filter(function (x) { return x.id !== e.id; })));
          G.saveQueue(G.queue().filter(function (x) { return x.id !== e.id; })); changed(); draw();
          status('approved, press Publish so everyone sees it', 'warn');
        }, 'primary'), btn('Delete', function () { G.saveQueue(G.queue().filter(function (x) { return x.id !== e.id; })); draw(); })]);
      });
      var paste = h('input', { type: 'text', placeholder: 'Paste an approve link from the email' });
      var pasteMsg = h('small', { class: 'ed-h' });
      var inBook = book.map(function (e, i) {
        return preview(e, [btn('Delete', function () { var a = get('guestbook.entries').slice(); a.splice(i, 1); set('guestbook.entries', a); changed(); draw(); })]);
      });
      var test = h('small', { class: 'ed-h' });
      var out = [
        group('Guestbook', [chk('guestbook.show', 'Show the guestbook', 'Visitors sign with their name and a drawn signature, add a contact only you see, and can leave a short note.'),
          sel('guestbook.place', 'Where the button goes', [['corner', 'Bottom left, next to the views'], ['socials', 'In your socials row']]),
          txt('guestbook.label', 'Button word', { ph: 'guestbook' }), txt('guestbook.title', 'Title', { ph: 'Guestbook' }),
          area('guestbook.intro', 'Line under the title', { rows: 2 }),
          chk('guestbook.keep', 'Keep the button showing when scrolling', 'Only for the bottom left spot. Otherwise it fades away with the view counter.')]),
        group('Contact', [chk('contact.show', 'Show the contact button', 'Visitors send you a message with their name and email. It comes to the inbox of the Web3Forms key in Email below.'),
          sel('contact.place', 'Where the button goes', [['corner', 'Bottom left, next to the guestbook'], ['socials', 'In your socials row']]),
          txt('contact.label', 'Button word', { ph: 'contact' }), txt('contact.title', 'Title', { ph: 'Contact' }),
          area('contact.intro', 'Line under the title', { rows: 2 }),
          chk('contact.keep', 'Keep the button showing when scrolling', 'Only for the bottom left spot. Otherwise it fades away with the view counter.')]),
        group('Show signatures to everyone', [
          note('With a guestbook server, each signature shows for everyone as soon as it passes the word check. It runs free on your Cloudflare account.'),
          h('div', { class: 'ed-row' }, [h('a', { class: 'ed-btn primary', href: 'https://deploy.workers.cloudflare.com/?url=https://github.com/vloxsins/vloxsins.github.io/tree/main/guestbook-api', target: '_blank', rel: 'noopener' }, ['Set up on Cloudflare'])]),
          txt('guestbook.api', 'Guestbook server', { ph: 'https://fear-guestbook.yourname.workers.dev', hint: 'After Cloudflare deploys it, paste the address it shows here (it ends in .workers.dev), then press Publish.' }),
          h('div', { class: 'ed-row' }, [btn('Test it', function () {
            var u = String(get('guestbook.api') || '').trim().replace(/\/+$/, '');
            if (!u) { test.textContent = 'Paste the address first.'; return; }
            test.textContent = 'Checking…';
            fetch(u + '/').then(function (r) { return r.json(); }).then(function (j) { test.textContent = j && j.guestbook ? 'It works. Press Publish to turn it on for everyone.' : 'That address answered, but it isn\'t the guestbook server.'; })
              .catch(function () { test.textContent = 'Couldn\'t reach that address.'; });
          })]), test]),
        group('Email', [txt('guestbook.key', 'Web3Forms access key', { ph: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
          hint: 'Each signature, with its contact, is emailed to the inbox this key belongs to. Get a free key at web3forms.com with alezztix@gmail.com, then paste it here and press Publish. The key is safe to be public: it can only send email to you.' })])
      ];
      if (server) {
        var msgBox = h('div');
        var loadMsgs = function () {
          if (!token()) { msgBox.replaceChildren(note('Save your GitHub key in Settings to read messages here.')); return; }
          msgBox.replaceChildren(note('Loading messages…'));
          fetch(server + '/messages', { headers: { Authorization: 'Bearer ' + token() } }).then(function (r) { return r.json().then(function (j) { j._s = r.status; return j; }); })
            .then(function (j) {
              if (!j.ok) { msgBox.replaceChildren(note(j._s === 401 ? 'The server didn\'t accept your GitHub key. Check it in Settings.' : j._s === 404 ? 'Your guestbook server hasn\'t picked up the update yet. Try again in a few minutes.' : 'Couldn\'t read messages right now.')); return; }
              var rows = (j.messages || []).map(function (m) {
                return h('div', { class: 'ed-msg' }, [
                  h('div', { class: 'ed-msg-h' }, [h('b', { text: String(m.name || '') }), h('span', { text: String(m.back || '') }), h('small', { text: G.fmtDate(m.t) })]),
                  h('p', { text: String(m.text || '') }),
                  m.mail ? h('small', { class: 'ed-h', text: m.mail === 'emailed' ? 'Email sent to your Web3Forms inbox' : 'Email didn\'t go: ' + m.mail.replace(/^email failed: /, '') }) : null,
                  h('div', { class: 'ed-row' }, [btn('Delete', function () {
                    fetch(server + '/messages/' + m.id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token() } })
                      .then(function (r) { if (!r.ok) throw 0; status('message deleted', 'ok'); loadMsgs(); }).catch(function () { status('couldn\'t delete that one', 'bad'); });
                  })])]);
              });
              msgBox.replaceChildren.apply(msgBox, rows.length ? rows : [note('No messages yet.')]);
            }).catch(function () { msgBox.replaceChildren(note('Couldn\'t reach the guestbook server.')); });
        };
        out.push(group('Contact messages', [note('Every message from the contact form is kept here, even if its email never arrives.'), h('div', { class: 'ed-row' }, [btn('Refresh', loadMsgs)]), msgBox]));
        out.push(group('Signatures', [h('div', { class: 'ed-row' }, [btn('Refresh', loadAdmin)]), liveBox]));
        if (!query) { loadAdmin(); loadMsgs(); }
      } else {
        out.push(group('Waiting for you (' + q.length + ')', [q.length ? null : note('Without a guestbook server, signatures come by email and wait here. Open the approve link from a signature email on this device, or paste it below.')]
          .concat(waiting).concat([field('Add from an email', paste), h('div', { class: 'ed-row' }, [btn('Add', function () {
            var e = G.readLink(paste.value);
            if (!e) { pasteMsg.textContent = 'That doesn\'t look like an approve link from the guestbook email.'; return; }
            G.addToQueue(e); draw();
          })]), pasteMsg])));
      }
      if (book.length || !server) {
        out.push(group('Approved by hand (' + book.length + ')', inBook.length ? inBook : [note('None yet.')]));
        out.push(note('Approving or deleting these changes the book on your screen. Press Publish to update it for everyone.'));
      }
      return out;
    },
    settings: function () {
      var nc = h('input', { type: 'password', placeholder: 'new code', autocomplete: 'new-password' });
      var imp = h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none', onchange: function () {
        var f = imp.files[0]; if (!f) return;
        f.text().then(function (t) { Site.cfg = Site.merge(Site.defaults, Site.migrate(JSON.parse(t))); changed('music'); Site.reconnect(); draw(); status('imported, publish to keep it', 'warn'); })
          .catch(function () { status('that file isn\'t a site file', 'bad'); });
      } });
      var t = h('input', { type: 'password', value: token(), placeholder: 'github_pat_…', autocomplete: 'off', oninput: function () { localStorage.setItem(LS.token, t.value.trim()); } });
      var r = h('input', { type: 'text', value: repo(), oninput: function () { localStorage.setItem(LS.repo, r.value.trim()); } });
      var b = h('input', { type: 'text', value: branch(), oninput: function () { localStorage.setItem(LS.branch, b.value.trim()); } });
      var check = h('small', { class: 'ed-h' });
      return [
        group('Publish', [note('Your edits show on this device straight away. Publishing saves them to your site\'s GitHub, so every visitor sees them about a minute later.'),
          btn('Publish now', publish, 'primary')]),
        group('Browser tab', [txt('tab.title', 'Tab title'), chk('tab.typing', 'Typing animation in the tab'),
          chk('tab.iconLock', 'Lock tab icon', 'On: uses the icon below. Off: uses your Discord picture, rounded, and changes with it.'),
          media('tab.iconUrl', 'Tab icon', { lock: 'tab.iconLock', hint: 'A small square picture works best.' })]),
        group('Enter screen', [chk('enter.show', 'Show "click to enter"', 'Clicking it also starts the music.'), txt('enter.text', 'Enter text')]),
        group('Credit button', [txt('credit.text', 'Small text'), txt('credit.name', 'Name')]),
        group('Lock code', [field('Change the code', nc, 'Takes effect for everyone after you publish.'),
          btn('Set new code', function () {
            var v = nc.value.trim(); if (v.length < 4) return status('use at least 4 characters', 'bad');
            Site.sha256(v).then(function (x) { Site.cfg.lockHash = x; nc.value = ''; changed(); status('new code set, publish to keep it', 'warn'); });
          })]),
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
        group('Backup', [btn('Download settings file', function () {
          var a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(Site.cfg, null, 2)], { type: 'application/json' })), download: 'site-config.json' });
          document.body.appendChild(a); a.click(); a.remove();
        }), btn('Load settings file', function () { imp.click(); }), imp,
          btn('Undo all unpublished changes', function () {
            Site.cfg = clone(published); localStorage.removeItem(LS.draft); changed('music'); Site.reconnect(); draw();
          }, 'danger')]),
        group('Leave editing', [btn('Lock the editor again', function () { sessionStorage.removeItem('vlox.unlocked'); close(); })])
      ];
    }
  };

  function viewsGroup() {
    var r = Site.views && Site.views.real;
    var line = r == null ? 'Getting the real count…' : r < 0 ? 'The counter service didn\'t answer just now, so the counter is hidden until it does.' :
      'Real views so far: ' + r.toLocaleString('en') + '. With your extra views, visitors see ' + (r + Math.max(0, Math.round(+get('views.extra') || 0))).toLocaleString('en') + '.';
    return group('Profile views', [chk('views.show', 'Show the view counter', 'Bottom left of the first screen. It fades away when someone scrolls down.'),
      h('small', { class: 'ed-h ed-real', text: line }),
      txt('views.extra', 'Extra views to add', { type: 'number', num: true, ph: '0', hint: 'Added on top of the real count. The real count keeps going up by itself.' }),
      txt('views.label', 'Word after the number', { ph: 'views' }), chk('views.icon', 'Eye icon'), chk('views.compact', 'Short numbers, like 12.4K'),
      rng('views.size', 'Size', 10, 24, 1, 'px'),
      sel('views.count', 'What counts as a view', [['daily', 'Each person once a day'], ['every', 'Every time the page opens']]),
      chk('views.keep', 'Keep it showing when scrolling'),
      note('Opening the site on a device where your GitHub key is saved doesn\'t add views, so your own visits don\'t count.')]);
  }

  function videoFields(p, w) {
    var mode = w.mode || 'cover', out = [txt(p + '.url', 'YouTube link'),
      sel(p + '.mode', 'How it looks', [['cover', 'My own cover and play button'], ['loop', 'Plays by itself on a loop, muted'], ['plain', 'YouTube\'s normal player']], null, draw)];
    if (mode === 'cover') out.push(
      sel(p + '.btnStyle', 'Play button', [['pill', 'Rounded, like YouTube'], ['round', 'Circle'], ['square', 'Square'], ['glass', 'Glass circle'], ['outline', 'Outline circle'], ['none', 'No button']]),
      colOpt(p + '.btnColor', 'Button colour'), colOpt(p + '.iconColor', 'Triangle colour'), rng(p + '.btnSize', 'Button size', 30, 110, 1, 'px'),
      chk(p + '.showTitle', 'Show a title on the cover', null, null, draw), w.showTitle ? txt(p + '.title', 'Title') : null,
      chk(p + '.dim', 'Darken the cover'), media(p + '.coverUrl', 'Own cover picture (optional)', { hint: 'Empty uses the video\'s own thumbnail.' }),
      chk(p + '.hideControls', 'Hide YouTube\'s controls while it plays'),
      note('Before it plays, visitors only see your cover and button. Once it plays, YouTube adds its own title, logo and buttons when someone pauses or hovers it. YouTube doesn\'t let sites remove those.'));
    if (mode === 'loop') out.push(sel(p + '.crop', 'YouTube\'s title and logo', [['', 'Zoom in a little to hide them'], ['off', 'Show the whole video']]),
      note('It plays muted, can\'t be paused, and loops forever, like a moving picture.'));
    if (mode === 'plain') out.push(note('YouTube\'s own player, with its title, channel and red button. Those can\'t be changed in this mode.'));
    return out;
  }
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
  var raf = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function (f) { return setTimeout(f, 16); };
  var nav, ind, navX = 0, navT = 0, navRun = 0, navAnim = false, navDragged = false, shownTab = null, query = '';
  function navMax() { return Math.max(0, nav.scrollWidth - nav.clientWidth); }
  // the tab row glides to a spot instead of jumping
  function navTo(x) {
    navT = Math.max(0, Math.min(navMax(), x));
    if (navAnim) return; navAnim = true; navX = nav.scrollLeft;
    var run = ++navRun;  // only one glide runs at a time, so a drag or a new tab can't start a second one
    (function step() {
      if (run !== navRun || !navAnim) return;
      navX += (navT - navX) * .16;
      if (Math.abs(navT - navX) < .5) navX = navT;
      nav.scrollLeft = navX; arrows();
      if (navX !== navT) raf(step); else navAnim = false;
    })();
  }
  function arrows() {
    if (!panel) return; var w = panel.querySelector('.ed-tabwrap');
    w.classList.toggle('can-l', nav.scrollLeft > 4); w.classList.toggle('can-r', nav.scrollLeft < navMax() - 4);
  }
  function moveInd() {
    var on = nav.querySelector('button.on');
    ind.style.opacity = on ? '' : '0';  // while searching no tab is picked, so the pill hides instead of sitting on the last tab
    if (!on) return;
    ind.style.width = on.offsetWidth + 'px'; ind.style.transform = 'translateX(' + on.offsetLeft + 'px)';
  }
  function centre(on) { if (on) navTo(on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2); }
  function pick(k) {
    if (navDragged) return;
    if (query) { query = ''; panel.querySelector('.ed-search input').value = ''; }
    tab = k; draw();
  }

  var out;  // the page being drawn; the scroll box itself never moves, only the page inside it
  function draw() {
    if (!panel) return;
    [].forEach.call(nav.querySelectorAll('button'), function (b) { b.classList.toggle('on', b.dataset.t === tab && !query); });
    var fresh = shownTab !== (query ? '?' : tab), from = TABS.map(function (t) { return t[0]; });
    var back = fresh && shownTab && from.indexOf(tab) < from.indexOf(shownTab);
    if (fresh) centre(nav.querySelector('button.on'));
    moveInd();
    var y = body.scrollTop;
    Site.onPresence = null;
    out = h('div', { class: 'ed-page' + (fresh && shownTab ? ' ed-in' + (back ? ' ed-back' : '') : '') });
    if (query) search(); else pages[tab]().forEach(function (n) { if (n) out.appendChild(n); });
    body.replaceChildren(out);
    body.scrollTop = fresh ? 0 : y;
    shownTab = query ? '?' : tab;
  }
  // search every tab for a setting
  function search() {
    var q = query.toLowerCase(), found = 0;
    TABS.forEach(function (t) {
      pages[t[0]]().forEach(function (g) {
        if (!g || !g.classList || !g.classList.contains('ed-g')) return;
        if (g.textContent.toLowerCase().indexOf(q) < 0 && !t[1].toLowerCase().startsWith(q)) return;
        var h4 = g.querySelector('h4');
        var tag = h('button', { type: 'button', class: 'ed-where', onclick: function () { pick(t[0]); } }, [h('i', { class: 'fa-solid ' + t[2] }), t[1]]);
        if (h4) h4.appendChild(tag); else g.insertBefore(tag, g.firstChild);
        out.appendChild(g); found++;
      });
    });
    if (!found) out.appendChild(note('Nothing called "' + query + '". Try another word, like colour, font, song or sticker.'));
  }

  function build() {
    document.head.appendChild(h('link', { rel: 'stylesheet', href: 'assets/editor.css?v=12' }));
    statusEl = h('span', { class: 'ed-st' });
    body = h('div', { class: 'ed-body', 'data-lenis-prevent': '' });
    ind = h('span', { class: 'ed-ind' });
    nav = h('nav', { class: 'ed-tabs', 'data-lenis-prevent': '' }, [ind].concat(TABS.map(function (t) {
      return h('button', { type: 'button', 'data-t': t[0], onclick: function () { pick(t[0]); } }, [h('i', { class: 'fa-solid ' + t[2] }), h('span', { text: t[1] })]);
    })));
    var sq = h('input', { type: 'search', placeholder: 'Search settings', 'aria-label': 'Search settings', oninput: function () { query = sq.value.trim(); draw(); } });
    panel = h('aside', { class: 'ed', 'aria-label': 'Site editor' }, [
      h('header', null, [h('div', null, [h('b', null, [h('i', { class: 'fa-solid fa-lock-open' }), ' Edit site']), statusEl]),
        h('div', { class: 'ed-hb' }, [btn('Publish', publish, 'primary'),
          h('button', { type: 'button', class: 'ed-x', title: 'Hide editor', onclick: function () { panel.classList.toggle('min'); } }, [h('i', { class: 'fa-solid fa-eye' })]),
          h('button', { type: 'button', class: 'ed-x', title: 'Close', onclick: close }, [h('i', { class: 'fa-solid fa-xmark' })])])]),
      h('label', { class: 'ed-search' }, [h('i', { class: 'fa-solid fa-magnifying-glass' }), sq]),
      h('div', { class: 'ed-tabwrap' }, [
        h('button', { type: 'button', class: 'ed-arr l', title: 'Earlier tabs', onclick: function () { navTo(navT - nav.clientWidth * .6); } }, [h('i', { class: 'fa-solid fa-chevron-left' })]),
        nav,
        h('button', { type: 'button', class: 'ed-arr r', title: 'More tabs', onclick: function () { navTo(navT + nav.clientWidth * .6); } }, [h('i', { class: 'fa-solid fa-chevron-right' })])]),
      body
    ]);
    document.body.appendChild(panel);
    // the tab row: wheel and arrows glide, a mouse drag carries on a little after you let go, fingers swipe natively
    nav.addEventListener('scroll', function () { if (!navAnim) navT = navX = nav.scrollLeft; arrows(); }, { passive: true });
    nav.addEventListener('wheel', function (e) {
      var d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (!d) return;
      e.preventDefault(); navTo((navAnim ? navT : nav.scrollLeft) + d * (e.deltaMode === 1 ? 32 : 1.1));
    }, { passive: false });
    var down = false, sx = 0, sl = 0, lx = 0, lt = 0, v = 0;
    nav.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button) return;
      down = true; navDragged = false; sx = lx = e.clientX; sl = nav.scrollLeft; lt = performance.now(); v = 0; navAnim = false;
    });
    addEventListener('pointermove', function (e) {
      if (!down) return; var d = e.clientX - sx;
      if (Math.abs(d) > 5 && !navDragged) { navDragged = true; nav.classList.add('drag'); }
      if (!navDragged) return;
      var t = performance.now(); v = (lx - e.clientX) / Math.max(1, t - lt) * 16; lx = e.clientX; lt = t;
      nav.scrollLeft = sl - d; navT = navX = nav.scrollLeft; arrows();
    });
    addEventListener('pointerup', function () {
      if (!down) return; down = false; nav.classList.remove('drag');
      if (navDragged && Math.abs(v) > 1) navTo(nav.scrollLeft + v * 14);
      setTimeout(function () { navDragged = false; }, 0);
    });
    addEventListener('resize', function () { if (panel && panel.classList.contains('open')) { moveInd(); arrows(); } });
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
    Site.onSticker = function (i) { openSticker = i; tab = 'stickers'; query = ''; panel.classList.remove('min'); draw(); };
    if (Site.lenis) Site.lenis.start();
    dirty = JSON.stringify(Site.cfg) !== JSON.stringify(published);
    status(dirty ? 'unpublished changes from last time' : 'everything is published', dirty ? 'warn' : '');
    if (Site.editorTab) { tab = Site.editorTab; Site.editorTab = null; query = ''; }
    shownTab = null; draw();
    setTimeout(function () { moveInd(); arrows(); }, 60);
  }
  function close() {
    panel.classList.remove('open'); Site.editing = false; document.body.classList.remove('editing'); Site.onPresence = null; Site.onSticker = null;
    if (dirty) status('unpublished changes', 'warn');
  }
  window.SiteEditor = { open: open, close: close };
})();
