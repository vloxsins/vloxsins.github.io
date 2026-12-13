/* guestbook: visitors sign with their name and a drawn signature, and leave a contact only the owner sees.
   With a guestbook server (guestbook.api) signatures show for everyone right away; with only an email key (guestbook.key)
   each one is emailed to the owner, who approves it in the editor. Emails go through Web3Forms, whose key is public by design. */
(function () {
  'use strict';
  var Site = window.Site;
  if (!Site) return;
  var $ = function (id) { return document.getElementById(id); };
  function h(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  var NS = 'http://www.w3.org/2000/svg', W = 600, H = 200, QUEUE = 'vlox.gbq';
  function cfg() { return (Site.cfg && Site.cfg.guestbook) || {}; }

  /* ---------- keeping it clean ---------- */
  // a plain word list, checked after undoing common letter swaps (like 4 for a or $ for s)
  var BAD = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'penis', 'vagina', 'porn', 'nude', 'nudes', 'sex', 'sexy', 'boob', 'tits', 'titty',
    'whore', 'slut', 'rape', 'rapist', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'tranny', 'kike', 'spic', 'chink', 'wetback', 'coon', 'dyke',
    'kys', 'killyourself', 'hitler', 'nazi', 'cum', 'jizz', 'anal', 'asshole', 'bastard', 'wank', 'twat', 'onlyfans', 'horny', 'milf', 'hentai', 'pedo', 'molest'];
  // words also caught when hidden inside other letters; only ones that never sit inside ordinary words
  var LONG = ['nigger', 'nigga', 'faggot', 'killyourself', 'onlyfans', 'hentai', 'molest', 'rapist', 'tranny', 'wetback'];
  function squash(s) {
    return String(s || '').toLowerCase().replace(/[0@4]/g, function (c) { return c === '0' ? 'o' : 'a'; }).replace(/[1!|]/g, 'i').replace(/3/g, 'e')
      .replace(/[5$]/g, 's').replace(/7/g, 't').replace(/8/g, 'b');
  }
  function rude(s) {
    var t = squash(s), words = t.split(/[^a-z]+/), joined = t.replace(/[^a-z]/g, '');
    if (words.some(function (w) { return w && BAD.indexOf(w) >= 0; })) return true;
    if (words.some(function (w) { return BAD.some(function (b) { return w === b + 's' || w === b + 'es' || (b.length >= 5 && w.indexOf(b) === 0 && w.length <= b.length + 3); }); })) return true;
    return LONG.some(function (b) { return joined.indexOf(b) >= 0; });
  }
  function hasLink(s) { return /(https?:\/\/|www\.|\.(com|net|xyz|ru|io|gg|ly)\b)/i.test(s); }

  /* ---------- signatures as small drawings ---------- */
  function okPath(d) { return typeof d === 'string' && d.length > 6 && d.length <= 7000 && /^[ML0-9 ]+$/.test(d); }
  function strokes(d) {
    var out = [], cur = null, nums = d.trim().split(/\s+/), cmd = '';
    for (var i = 0; i < nums.length; i++) {
      var t = nums[i];
      if (t === 'M' || t === 'L') { cmd = t; continue; }
      if (t[0] === 'M' || t[0] === 'L') { cmd = t[0]; t = t.slice(1); }
      var x = +t, y = +nums[++i]; if (isNaN(x) || isNaN(y)) continue;
      if (cmd === 'M' || !cur) { cur = []; out.push(cur); }
      cur.push([x, y]); cmd = 'L';
    }
    return out;
  }
  // smooth curves through the points when showing them
  function smooth(d) {
    return strokes(d).map(function (p) {
      if (p.length === 1) return 'M' + p[0][0] + ' ' + p[0][1] + 'l.1 0';
      var s = 'M' + p[0][0] + ' ' + p[0][1];
      for (var i = 1; i < p.length - 1; i++) s += 'Q' + p[i][0] + ' ' + p[i][1] + ' ' + (p[i][0] + p[i + 1][0]) / 2 + ' ' + (p[i][1] + p[i + 1][1]) / 2;
      var l = p[p.length - 1]; return s + 'L' + l[0] + ' ' + l[1];
    }).join('');
  }
  function sigSvg(d) {
    var svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'gb-sig'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Signature');
    if (okPath(d)) path.setAttribute('d', smooth(d));
    svg.appendChild(path); return svg;
  }
  function encode(list, tol) {
    function q(v, max) { return Math.round(Math.max(0, Math.min(max, v))); }
    return list.filter(function (p) { return p.length; }).map(function (p) {
      var kept = [p[0]];
      for (var i = 1; i < p.length; i++) {
        var a = kept[kept.length - 1], b = p[i];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= tol || i === p.length - 1) kept.push(b);
      }
      return 'M ' + kept.map(function (pt, k) { return (k ? 'L ' : '') + q(pt[0], W) + ' ' + q(pt[1], H); }).join(' ');
    }).join(' ');
  }
  function compact(list) {
    var tol = 3, d = encode(list, tol);
    while (d.length > 6000 && tol < 40) { tol *= 1.5; d = encode(list, tol); }
    return d.length <= 6000 ? d : '';
  }

  /* ---------- approve links ---------- */
  function b64u(s) { var b = new TextEncoder().encode(s), o = ''; b.forEach(function (x) { o += String.fromCharCode(x); }); return btoa(o).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return new TextDecoder().decode(a);
  }
  function clean(e) {
    if (!e || typeof e !== 'object' || !okPath(e.s)) return null;
    return { id: String(e.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 16) || Date.now().toString(36), s: e.s,
      name: String(e.name || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, 24),
      n: String(e.n || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, 120), t: +e.t || Date.now() };
  }
  // reads the code at the end of an approve link (or the whole link)
  function readLink(text) {
    var m = String(text || '').match(/gb=([A-Za-z0-9_-]+)/); if (!m) return null;
    try { return clean(JSON.parse(unb64u(m[1]))); } catch (e) { return null; }
  }
  function queue() { try { return (JSON.parse(localStorage.getItem(QUEUE) || '[]') || []).map(clean).filter(Boolean); } catch (e) { return []; } }
  function saveQueue(q) { try { localStorage.setItem(QUEUE, JSON.stringify(q)); } catch (e) {} }
  function addToQueue(e) {
    if (!e) return false;
    var q = queue(), inBook = (cfg().entries || []).some(function (x) { return x.id === e.id; });
    if (inBook || q.some(function (x) { return x.id === e.id; })) return true;
    q.unshift(e); saveQueue(q); return true;
  }

  /* ---------- the book ---------- */
  function fmtDate(t) { try { return new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } }
  function entryCard(e) {
    return h('article', { class: 'gb-e' }, [sigSvg(e.s), e.n ? h('p', { text: e.n }) : null,
      h('div', { class: 'gb-m' }, [h('span', null, e.name ? ['signed by ', h('b', { text: e.name })] : ['signed']), h('time', { text: fmtDate(e.t) })])]);
  }
  var box, form, list, pad, sig = [], drawing = null, sending = false;
  function build() {
    if (box) return;
    var c = h('canvas', { class: 'gb-pad', 'aria-label': 'Signature pad' });
    pad = c;
    var nameI = h('input', { type: 'text', id: 'gbName', maxlength: '24', autocomplete: 'nickname', placeholder: 'What should we call you?' });
    var contact = h('input', { type: 'text', id: 'gbContact', maxlength: '80', autocomplete: 'off', placeholder: 'Discord, Instagram, email…' });
    var noteI = h('textarea', { id: 'gbNote', maxlength: '120', rows: '2', placeholder: 'Say hi.' });
    var count = h('span', { class: 'gb-c', text: '0/120' });
    var hp = h('input', { type: 'text', name: 'company', tabindex: '-1', autocomplete: 'off', class: 'gb-hp', 'aria-hidden': 'true' });
    var msg = h('small', { class: 'gb-msg', id: 'gbMsg' });
    var post = h('button', { type: 'submit', class: 'gb-post', disabled: true, text: 'post' });
    function ready() { post.disabled = sending || !sig.length || !nameI.value.trim() || contact.value.trim().length < 3; }
    contact.addEventListener('input', ready); nameI.addEventListener('input', ready);
    noteI.addEventListener('input', function () { count.textContent = noteI.value.length + '/120'; });
    form = h('form', { class: 'gb-form', novalidate: true }, [
      h('div', { class: 'gb-fh' }, [h('b', { text: 'Sign the book' }),
        h('button', { type: 'button', class: 'gb-x', title: 'Close the form', 'aria-label': 'Close the form', onclick: function () { form.classList.remove('open'); } }, [h('i', { class: 'fa-solid fa-xmark' })])]),
      h('div', { class: 'gb-padw' }, [c, h('span', { class: 'gb-ph', text: 'draw your signature here' }),
        h('button', { type: 'button', class: 'gb-clear', onclick: function () { sig = []; paint(); ready(); } }, ['clear'])]),
      h('label', { class: 'gb-f' }, [h('span', null, ['name ', h('em', { text: '(shown with your signature)' })]), nameI]),
      h('label', { class: 'gb-f' }, [h('span', null, ['contact ', h('em', { text: '(only Codax sees this)' })]), contact]),
      h('label', { class: 'gb-f' }, [h('span', null, ['note ', h('em', { text: '(optional)' }), count]), noteI]),
      hp,
      h('div', { class: 'gb-ff' }, [msg, post])
    ]);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault(); if (post.disabled) return;
      send(nameI.value.trim(), contact.value.trim(), noteI.value.trim(), hp.value, function (ok) {
        if (ok) { sig = []; paint(); nameI.value = ''; contact.value = ''; noteI.value = ''; count.textContent = '0/120'; }
        ready();
      });
      ready();
    });
    function pos(e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
    c.addEventListener('pointerdown', function (e) { e.preventDefault(); c.setPointerCapture(e.pointerId); drawing = [pos(e)]; sig.push(drawing); paint(); });
    c.addEventListener('pointermove', function (e) { if (!drawing) return; drawing.push(pos(e)); paint(); });
    function stop() { if (!drawing) return; drawing = null; ready(); }
    c.addEventListener('pointerup', stop); c.addEventListener('pointercancel', stop); c.addEventListener('lostpointercapture', stop);

    list = h('div', { class: 'gb-list' });
    var head = h('div', { class: 'gb-h' }, [
      h('div', null, [h('h2', { id: 'gbTitle' }), h('p', { id: 'gbIntro' })]),
      h('div', { class: 'gb-hb' }, [
        h('button', { type: 'button', class: 'gb-sign', onclick: function () { form.classList.add('open'); requestAnimationFrame(size); } }, ['sign the book']),
        h('button', { type: 'button', class: 'gb-x', title: 'Close', 'aria-label': 'Close', onclick: close }, [h('i', { class: 'fa-solid fa-xmark' })])])
    ]);
    box = h('div', { class: 'gb', id: 'gb', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'gbTitle' }, [
      h('div', { class: 'gb-box', 'data-lenis-prevent': '' }, [head, form, list])]);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.body.appendChild(box);
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('open')) close(); });
    addEventListener('resize', function () { if (form.classList.contains('open')) size(); });
  }
  function size() {
    var r = pad.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width) return;
    pad.width = Math.round(r.width * dpr); pad.height = Math.round(r.height * dpr); paint();
  }
  function paint() {
    var ctx = pad.getContext('2d'), k = pad.width / W;
    ctx.clearRect(0, 0, pad.width, pad.height);
    ctx.strokeStyle = getComputedStyle(pad).color; ctx.lineWidth = 2.4 * k; ctx.lineCap = ctx.lineJoin = 'round';
    sig.forEach(function (p) {
      ctx.beginPath(); ctx.moveTo(p[0][0] * k, p[0][1] * k);
      if (p.length === 1) ctx.lineTo(p[0][0] * k + .1, p[0][1] * k);
      for (var i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0] * k, p[i][1] * k, (p[i][0] + p[i + 1][0]) / 2 * k, (p[i][1] + p[i + 1][1]) / 2 * k);
      if (p.length > 1) ctx.lineTo(p[p.length - 1][0] * k, p[p.length - 1][1] * k);
      ctx.stroke();
    });
    form.classList.toggle('has-sig', sig.length > 0);
  }
  function say(t, kind) { var m = $('gbMsg'); m.textContent = t; m.className = 'gb-msg ' + (kind || ''); }
  function api() { var u = String(cfg().api || '').trim().replace(/\/+$/, ''); return /^https:\/\/[^\s"'<>]+$/.test(u) ? u : ''; }
  function emailKey() { var k = String(cfg().key || '').trim(); return /^[A-Za-z0-9-]{20,64}$/.test(k) ? k : ''; }
  function post(url, body, ms) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 25000);
    return fetch(url, { method: 'POST', signal: ctl ? ctl.signal : undefined, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { clearTimeout(timer); j = j || {}; j._status = r.status; return j; }); },
        function (er) { clearTimeout(timer); throw er; });
  }
  // the email to the owner, with the contact; when there's no server it also carries the approve link
  function mail(e, contact, link) {
    var key = emailKey(); if (!key) return Promise.resolve(false);
    var body = { access_key: key, subject: 'New guestbook signature from ' + e.name, from_name: 'Guestbook on ' + location.hostname,
      name: e.name, contact: contact, note: e.n || '(none)', signed: new Date(e.t).toUTCString(), botcheck: '' };
    if (link) body['to approve'] = 'Open this link on the device you edit from, unlock the editor, then press Approve and Publish: ' + link;
    else body['already on the site'] = 'It shows in the guestbook now. To remove it, open the editor, Guestbook tab, and press Delete.';
    if (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(contact)) body.replyto = contact;
    return post('https://api.web3forms.com/submit', body, 20000).then(function (j) { return j.success === true || j.success === 'true'; }, function () { return false; });
  }
  function send(name, contact, note, honey, done) {
    if (honey) { say('Thanks for signing!', 'ok'); return done(true); }
    var len = sig.reduce(function (n, p) { return n + p.length; }, 0);
    if (len < 12) { say('That looks too short for a signature. Try signing again.', 'bad'); return done(false); }
    if (rude(name) || rude(contact) || rude(note)) { say('Please keep it friendly. Try different words.', 'bad'); return done(false); }
    if (hasLink(name) || hasLink(note)) { say('Links can\'t go in your name or note.', 'bad'); return done(false); }
    var last = 0; try { last = +localStorage.getItem('vlox.gbsent') || 0; } catch (e) {}
    if (Date.now() - last < 6e5) { say('You signed a moment ago. Try again in a few minutes.', 'ok'); return done(false); }
    var server = api(), key = emailKey();
    if (!server && !key) { say('The guestbook isn\'t taking signatures right now.', 'bad'); return done(false); }
    var d = compact(sig); if (!d) { say('That signature is too detailed. Try a simpler one.', 'bad'); return done(false); }
    var e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name, s: d, n: note, t: Date.now() };
    function signed(text) { try { localStorage.setItem('vlox.gbsent', String(Date.now())); } catch (er) {} sending = false; say(text, 'ok'); done(true); }
    function failed(er, text) {
      sending = false;
      say(er && er.name === 'AbortError' ? 'That\'s taking a while. Please try again in a minute.' : (text || 'That didn\'t send. Check your connection and try again.'), 'bad');
      done(false);
    }
    sending = true; say('Signing…');
    if (server) {
      post(server + '/sign', { name: name, s: d, n: note, c: contact, hp: '' }).then(function (j) {
        if (!j.ok) return failed(null, j.error || 'That didn\'t send. Please try again.');
        var got = clean(j.entry) || e;
        live = [got].concat((live || []).filter(function (x) { return x.id !== got.id; }));
        mail(got, contact, '');
        signed('Signed! You\'re in the book.'); fill();
      }, failed);
    } else {
      var link = location.origin + location.pathname + '#gb=' + b64u(JSON.stringify(e));
      mail(e, contact, link).then(function (ok) {
        if (ok) signed('Signed! It shows here once Codax approves it.'); else failed(null, 'That didn\'t send. Please try again.');
      });
    }
  }
  // signatures from the guestbook server, read fresh each time the book opens
  var live = null, loading = false;
  function loadLive() {
    var server = api(); if (!server || loading) return;
    loading = true;
    fetch(server + '/entries', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (j) {
      loading = false;
      if (j && Array.isArray(j.entries)) {
        var mine = (live || []).filter(function (x) { return !j.entries.some(function (y) { return y.id === x.id; }) && Date.now() - x.t < 3e5; });
        live = mine.concat(j.entries.map(clean).filter(Boolean)); if (box && box.classList.contains('open')) fill();
      }
    }, function () { loading = false; });
  }
  function fill() {
    var g = cfg();
    $('gbTitle').textContent = g.title || 'Guestbook';
    $('gbIntro').textContent = g.intro || '';
    list.innerHTML = '';
    var seen = {}, es = (live || []).concat((g.entries || []).map(clean).filter(Boolean)).filter(function (e) {
      if (!e || seen[e.id]) return false; seen[e.id] = 1; return true; }).sort(function (a, b) { return b.t - a.t; });
    if (!es.length) list.appendChild(h('p', { class: 'gb-empty', text: 'No signatures yet. Be the first.' }));
    es.forEach(function (e) { list.appendChild(entryCard(e)); });
  }
  var openedFrom = null;
  function open() {
    build(); fill(); loadLive(); openedFrom = document.activeElement;
    box.classList.add('open'); document.body.classList.add('gb-open');
    if (Site.lenis) Site.lenis.stop();
    setTimeout(function () { var b = box.querySelector('.gb-sign'); if (b) b.focus(); }, 60);
  }
  function close() {
    box.classList.remove('open'); document.body.classList.remove('gb-open');
    if (Site.lenis && Site.entered && !Site.editing) Site.lenis.start();
    if (openedFrom && openedFrom.focus) try { openedFrom.focus(); } catch (e) {}
  }

  /* ---------- contact: a short message saved for the owner and emailed to them ---------- */
  function ccfg() { return (Site.cfg && Site.cfg.contact) || {}; }
  var cbox, cmsg, cSending = false, cFrom = null;
  function csay(t, kind) { cmsg.textContent = t; cmsg.className = 'gb-msg ' + (kind || ''); }
  function cbuild() {
    if (cbox) return;
    var nameI = h('input', { type: 'text', maxlength: '24', autocomplete: 'nickname', placeholder: 'Your name' });
    var back = h('input', { type: 'email', maxlength: '80', autocomplete: 'email', inputmode: 'email', placeholder: 'you@example.com' });
    var body = h('textarea', { maxlength: '1000', rows: '5', placeholder: 'What do you want to say?' });
    var count = h('span', { class: 'gb-c', text: '0/1000' });
    // a box people never see; only bots fill it. Its name is one browsers won't autofill.
    var hp = h('input', { type: 'text', name: 'ct_' + Math.random().toString(36).slice(2, 8), tabindex: '-1', autocomplete: 'off', class: 'gb-hp', 'aria-hidden': 'true' });
    cmsg = h('small', { class: 'gb-msg', 'aria-live': 'polite' });
    var go = h('button', { type: 'submit', class: 'gb-post', text: 'send' });
    body.addEventListener('input', function () { count.textContent = body.value.length + '/1000'; });
    var f = h('form', { class: 'gb-form open ct-form', novalidate: true }, [
      h('label', { class: 'gb-f' }, [h('span', null, ['name']), nameI]),
      h('label', { class: 'gb-f' }, [h('span', null, ['your email ', h('em', { text: '(only Codax sees this)' })]), back]),
      h('label', { class: 'gb-f' }, [h('span', null, ['message', count]), body]),
      hp, h('div', { class: 'gb-ff' }, [cmsg, go])]);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); if (cSending) return;
      var n = nameI.value.trim(), r = back.value.trim(), t = body.value.trim();
      if (!n) { csay('Add your name first.', 'bad'); return nameI.focus(); }
      if (!EMAIL.test(r)) { csay('Add your email so Codax can reply.', 'bad'); return back.focus(); }
      if (t.length < 2) { csay('Write a message first.', 'bad'); return body.focus(); }
      go.disabled = true;
      csend(n, r, t, hp.value, function (ok) {
        if (ok) { nameI.value = ''; back.value = ''; body.value = ''; count.textContent = '0/1000'; }
        go.disabled = false;
      });
    });
    var head = h('div', { class: 'gb-h' }, [
      h('div', null, [h('h2', { id: 'ctTitle' }), h('p', { id: 'ctIntro' })]),
      h('div', { class: 'gb-hb' }, [h('button', { type: 'button', class: 'gb-x', title: 'Close', 'aria-label': 'Close', onclick: cclose }, [h('i', { class: 'fa-solid fa-xmark' })])])]);
    cbox = h('div', { class: 'gb ct', id: 'ct', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ctTitle' }, [
      h('div', { class: 'gb-box', 'data-lenis-prevent': '' }, [head, f])]);
    cbox.addEventListener('click', function (e) { if (e.target === cbox) cclose(); });
    document.body.appendChild(cbox);
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && cbox.classList.contains('open')) cclose(); });
  }
  var EMAIL = /^[^@\s<>]+@[^@\s<>]+\.[a-z]{2,}$/i;
  function cmail(name, back, text) {
    var key = emailKey(); if (!key) return Promise.resolve({ ok: false, why: 'no key' });
    var body = { access_key: key, subject: 'New message from ' + name + ' on ' + location.hostname, from_name: location.hostname + ' contact form',
      name: name, email: back, replyto: back, message: text, botcheck: '' };
    return post('https://api.web3forms.com/submit', body, 20000).then(function (j) {
      return { ok: j.success === true || j.success === 'true', why: String(j.message || ('status ' + j._status)).slice(0, 120) };
    }, function (er) { return { ok: false, why: er && er.name === 'AbortError' ? 'timed out' : 'blocked or offline' }; });
  }
  function csend(name, back, text, honey, done) {
    if (honey) { csay('Sent! Codax will get back to you.', 'ok'); return done(true); }
    if (rude(name) || rude(back) || rude(text)) { csay('Please keep it friendly. Try different words.', 'bad'); return done(false); }
    if (hasLink(name) || /(https?:\/\/|www\.)/i.test(text)) { csay('Links can\'t go in your name or message.', 'bad'); return done(false); }
    var server = api(), key = emailKey();
    if (!server && !key) { csay('Messages aren\'t open right now.', 'bad'); return done(false); }
    cSending = true; csay('Sending…');
    var debug = /ctdebug/.test(location.hash);
    function finish(ok, text, kind) { cSending = false; csay(text, kind || (ok ? 'ok' : 'bad')); done(ok); }
    cmail(name, back, text).then(function (m) {
      // also kept on the guestbook server, with whether the email went, so a message is never lost
      var saved = server ? post(server + '/contact', { name: name, back: back, text: text, hp: '', mail: m.ok ? 'emailed' : 'email failed: ' + m.why }).then(function (j) { return j; },
        function (er) { return { ok: false, offline: true }; }) : Promise.resolve(null);
      return saved.then(function (j) {
        var info = debug ? ' [email: ' + (m.ok ? 'ok' : 'no') + ', ' + m.why + '; saved: ' + (j ? (j.ok ? 'ok' : j.error || j._status) : 'no server') + ']' : '';
        if (j && !j.ok && !j.offline && j._status && j._status < 500 && !m.ok) return finish(false, (j.error || 'That didn\'t send. Please try again.') + info);
        if (m.ok || (j && j.ok)) return finish(true, 'Sent! Codax will get back to you.' + info);
        if (window.console) console.warn('contact: email', m, 'server', j);
        finish(false, (m.why === 'blocked or offline'
          ? 'That didn\'t send. Your connection or an ad blocker may be stopping it. Try again, or turn the blocker off here.'
          : 'That didn\'t send (' + m.why + '). Please try again in a minute.') + info);
      });
    });
  }
  function copen() {
    cbuild(); var c = ccfg(); cFrom = document.activeElement;
    $('ctTitle').textContent = c.title || 'Contact'; $('ctIntro').textContent = c.intro || '';
    cbox.classList.add('open'); document.body.classList.add('gb-open');
    if (Site.lenis) Site.lenis.stop();
    setTimeout(function () { var i = cbox.querySelector('input'); if (i) i.focus(); }, 60);
  }
  function cclose() {
    cbox.classList.remove('open'); document.body.classList.remove('gb-open');
    if (Site.lenis && Site.entered && !Site.editing) Site.lenis.start();
    if (cFrom && cFrom.focus) try { cFrom.focus(); } catch (e) {}
  }
  function crender() {
    var c = ccfg(), on = c.show !== false, corner = $('corner'), label = c.label || 'contact';
    var b = $('ctBtn');
    if (!b) {
      b = h('button', { type: 'button', id: 'ctBtn', class: 'gbb', onclick: copen }, [h('i', { class: 'fa-solid fa-envelope' }), h('span')]);
      corner.appendChild(b);
    }
    b.querySelector('span').textContent = label;
    b.hidden = !on || c.place === 'socials';
    b.classList.toggle('keep', !!c.keep);
    var m = $('meta');
    if (m && on && c.place === 'socials' && !m.querySelector('.ct-soc')) {
      m.appendChild(h('a', { href: '#contact', class: 'gb-soc ct-soc', title: label, 'aria-label': label,
        onclick: function (e) { e.preventDefault(); copen(); } }, [h('i', { class: 'fa-solid fa-envelope' }), h('span', { class: 'lb', text: label })]));
    }
  }

  /* ---------- the button: bottom left, or in the socials row ---------- */
  function render() {
    var g = cfg(), on = g.show !== false, corner = $('corner');
    var b = $('gbBtn');
    if (!b) {
      b = h('button', { type: 'button', id: 'gbBtn', class: 'gbb', onclick: open }, [h('i', { class: 'fa-solid fa-feather-pointed' }), h('span')]);
      corner.appendChild(b);
    }
    b.querySelector('span').textContent = g.label || 'guestbook';
    b.hidden = !on || g.place === 'socials';
    b.classList.toggle('keep', !!g.keep);
    var m = $('meta');
    if (m && on && g.place === 'socials' && !m.querySelector('.gb-soc')) {
      m.appendChild(h('a', { href: '#guestbook', class: 'gb-soc', title: g.label || 'guestbook', 'aria-label': g.label || 'guestbook',
        onclick: function (e) { e.preventDefault(); open(); } }, [h('i', { class: 'fa-solid fa-feather-pointed' }), h('span', { class: 'lb', text: g.label || 'guestbook' })]));
    }
    if (box && box.classList.contains('open')) fill();
    crender();
  }

  // an approve link from the email: keep the signature on this device and open the editor at the guestbook
  function fromLink() {
    var m = location.hash.match(/gb=([A-Za-z0-9_-]+)/); if (!m) return;
    var e = readLink(location.hash);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (er) {}
    if (!addToQueue(e)) return;
    Site.editorTab = 'guestbook';
    var go = function () { if (Site.openLock) Site.openLock(); };
    if (Site.entered) go(); else { var t = setInterval(function () { if (Site.entered) { clearInterval(t); setTimeout(go, 500); } }, 300); }
  }

  window.Guestbook = { api: api, render: render, open: open, contact: copen, sigSvg: sigSvg, readLink: readLink, queue: queue, saveQueue: saveQueue, addToQueue: addToQueue, clean: clean, fmtDate: fmtDate };
  if (Site.cfg) render();
  fromLink();
  addEventListener('hashchange', fromLink);
})();
