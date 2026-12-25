(function () {
  var C = window.COURSE || { lessons: [], videos: {} };
  var app = document.getElementById('app');
  var byId = {};
  C.lessons.forEach(function (l) { byId[l.id] = l; });

  var KIND = { home: 'Дом', gym: 'Зал', complex: 'Комплексы', short: 'Короткие' };
  var MONTH = { oct: 'Октябрь', nov: 'Ноябрь', dec: 'Декабрь' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isDone(id) { return localStorage.getItem('done:' + id) === '1'; }
  function setDone(id, v) { v ? localStorage.setItem('done:' + id, '1') : localStorage.removeItem('done:' + id); }
  function link(id, part) { return '#/lesson/' + encodeURIComponent(id) + (part != null ? '/' + part : ''); }
  function fmtDur(s) { if (!s) return ''; var m = Math.round(s / 60); return m < 1 ? '<1 мин' : m + ' мин'; }
  function fmtSize(b) { if (!b) return ''; return b > 1048576 ? (b / 1048576).toFixed(1) + ' МБ' : Math.max(1, Math.round(b / 1024)) + ' КБ'; }
  function query() {
    var q = {}, s = location.hash.split('?')[1] || '';
    s.split('&').forEach(function (p) { if (p) { var kv = p.split('='); q[kv[0]] = decodeURIComponent(kv[1] || ''); } });
    return q;
  }
  function checkbox(id) {
    return '<label class="done"><input type="checkbox" data-done="' + esc(id) + '"' + (isDone(id) ? ' checked' : '') + '> сделано</label>';
  }
  function lessonRow(l, showParts) {
    var parts = showParts ? l.parts.map(function (p, i) {
      return p.title ? '<a class="pill" href="' + link(l.id, i) + '">' + esc(p.title) + '</a>' : '';
    }).join('') : '';
    return '<div class="row">' + checkbox(l.id) +
      '<a class="row-title" href="' + link(l.id) + '">' + esc(l.title) + '</a>' +
      '<span class="pills">' + parts + '</span></div>';
  }
  function clipOf(l) {
    var c = null;
    l.parts.forEach(function (p) { p.units.forEach(function (u) { if (u.clip && !c) c = u.clip; }); });
    return c;
  }
  function bioRow(l) {
    var c = clipOf(l);
    return '<div class="row">' + checkbox(l.id) + '<a class="row-title" href="' + link(l.id) + '">' + esc(l.title) + '</a>' +
      '<span class="pills">' + (c ? '<a class="pill" href="' + link(l.id) + '">▶&#xFE0E; ' + fmtDur(c.dur) + '</a>' : '') + '</span></div>';
  }
  function grouped(sec, row) {
    var groups = {}, names = [];
    C.lessons.filter(function (l) { return l.sec === sec; }).forEach(function (l) {
      if (!groups[l.group]) { groups[l.group] = []; names.push(l.group); }
      groups[l.group].push(l);
    });
    return names.map(function (n) {
      return '<section class="group"><h2>' + esc(n) + '</h2>' + groups[n].map(row || function (l) { return lessonRow(l, false); }).join('') + '</section>';
    }).join('');
  }

  function todayKey() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  function home() {
    var tr = C.lessons.filter(function (l) { return l.sec === 'training'; });
    var done = tr.filter(function (l) { return isDone(l.id); }).length;
    var tiles = [
      ['#/training', 'Тренировки', 'Дом, зал, комплексы'],
      ['#/nutrition', 'Питание', 'Меню, рецепты, лекции'],
      ['#/lectures', 'Лекции', 'Живот, ягодицы, восстановление'],
      ['#/sos', 'SOS-протоколы', 'Быстрая помощь'],
      ['#/bm', 'Biomachine', 'Рутины, фокус, тренинг, сон, питание']
    ];
    var gifts = '<div class="tiles">' + tiles.map(function (t) {
      return '<a class="tile" href="' + t[0] + '"><i class="bow"></i><b>' + t[1] + '</b><span>' + t[2] + '</span></a>';
    }).join('') + '</div>';
    var T = C.tracker, day = todayKey();
    var habits = T ? T.habits.map(function (h, i) {
      var key = 'track:' + day + ':' + i;
      return '<label class="habit"><input type="checkbox" data-track="' + key + '"' + (localStorage.getItem(key) === '1' ? ' checked' : '') + '> ' + esc(h) + '</label>';
    }).join('') : '';
    var dateText = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    return '<div class="home-grid">' +
      '<section class="panel"><h2 class="ptitle">Разделы</h2>' + gifts + '</section>' +
      '<section class="panel today"><h2 class="ptitle">Сегодня, ' + esc(dateText) + '</h2>' + habits +
      '<p style="margin:16px 0 0"><span class="stat">' + done + '</span> <span class="muted">из ' + tr.length + ' тренировок сделано</span></p>' +
      '<div class="links"><a href="#/tracker">Трекер привычек за месяц</a><a href="#/files">Все PDF и файлы</a></div></section>' +
      '</div>';
  }

  function training() {
    var q = query();
    var k = KIND[q.k] ? q.k : (localStorage.getItem('last:k') || 'home');
    var m = q.m || localStorage.getItem('last:m') || 'oct';
    if (k === 'short') { if (m !== 'home' && m !== 'gym') m = 'home'; }
    else if (!MONTH[m]) m = 'oct';
    localStorage.setItem('last:k', k); localStorage.setItem('last:m', m);
    var chips1 = Object.keys(KIND).map(function (key) {
      return '<a class="chip' + (key === k ? ' on' : '') + '" href="#/training?k=' + key + '">' + KIND[key] + '</a>';
    }).join('');
    var second = k === 'short' ? { home: 'Дом', gym: 'Зал' } : MONTH;
    var chips2 = Object.keys(second).map(function (key) {
      return '<a class="chip' + (key === m ? ' on' : '') + '" href="#/training?k=' + k + '&m=' + key + '">' + second[key] + '</a>';
    }).join('');
    var list = C.lessons.filter(function (l) {
      if (l.sec !== 'training') return false;
      if (k === 'short') return l.month === 'short' && l.kind === m;
      return l.month === m && l.kind === k;
    });
    var note = (m === 'dec' && k !== 'short') ? '<p class="muted">В декабре на Kwiga пока открыта только часть тренировок.</p>' : '';
    return '<h1>Тренировки</h1><div class="chips">' + chips1 + '</div><div class="chips">' + chips2 + '</div>' + note +
      (list.length ? list.map(function (l) { return lessonRow(l, true); }).join('') : '<p class="muted">Здесь пока пусто.</p>');
  }

  function sos() {
    return '<h1>SOS-протоколы</h1>' + C.lessons.filter(function (l) { return l.sec === 'sos'; }).map(function (l) { return lessonRow(l, false); }).join('') +
      '<p class="muted">Остальные SOS-протоколы закрыты в твоём доступе на Kwiga.</p>';
  }

  function files() {
    var out = '';
    C.lessons.forEach(function (l) {
      var fs = [];
      l.parts.forEach(function (p) { p.units.forEach(function (u) { (u.files || []).forEach(function (f) { fs.push(f); }); }); });
      if (fs.length) out += '<section class="group"><h2><a href="' + link(l.id) + '">' + esc(l.title) + '</a></h2>' + fileList(fs) + '</section>';
    });
    return '<h1>Все PDF и файлы</h1>' + out;
  }

  var WEBFILES = [];
  function fileList(fs) {
    if (C.web) {
      return '<ul class="files">' + fs.map(function (f) {
        if (f.pcOnly || !f.enc) {
          return '<li>' + esc(f.name) + ' <span class="muted">— есть только на компьютере</span></li>';
        }
        WEBFILES.push(f);
        return '<li><a href="#" data-fi="' + (WEBFILES.length - 1) + '">' + esc(f.name) + '</a> <span class="muted">' + fmtSize(f.size) + '</span></li>';
      }).join('') + '</ul>';
    }
    var vids = fs.filter(function (f) { return /\.mp4$/i.test(f.name) && f.path; });
    var player = vids.map(function (f) {
      return '<div class="video"><video controls preload="metadata" src="' + esc(encodeURI(f.path)) + '"></video></div>';
    }).join('');
    return player + '<ul class="files">' + fs.map(function (f) {
      var href = f.path ? encodeURI(f.path) : f.url;
      return '<li><a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(f.name) + '</a> <span class="muted">' + fmtSize(f.size) + '</span></li>';
    }).join('') + '</ul>';
  }

  // Уроки Biomachine: на компьютере играет файл из папки, онлайн видео сначала загружается и расшифровывается.
  var CLIPS = [], clipUrl = null, clipRun = 0;
  function clipBlock(c) {
    var info = '<div class="muted small">' + fmtDur(c.dur) + '</div>';
    if (!C.web) {
      return '<div class="video"><video controls preload="none" poster="' + esc(encodeURI(c.poster)) + '" src="' + esc(encodeURI(c.path)) + '"></video>' + info + '</div>';
    }
    if (!c.enc) return '<div class="missing">Это видео есть только на компьютере.</div>';
    CLIPS.push(c);
    return '<div class="video"><button type="button" class="yt-play clip-play" data-clip="' + (CLIPS.length - 1) + '" aria-label="Смотреть видео">' +
      '<img alt="" data-enc="' + esc(c.poster.enc) + '" data-n="' + c.poster.n + '" data-mime="image/jpeg" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">' +
      '<span>▶&#xFE0E;</span></button><div class="muted small clip-info">' + fmtDur(c.dur) + ' · перед просмотром загрузится ' + fmtSize(c.size) + '</div></div>';
  }
  function playClip(btn) {
    var c = CLIPS[+btn.getAttribute('data-clip')], box = btn.parentNode, info = box.querySelector('.clip-info'), run = ++clipRun;
    var badge = btn.querySelector('span');
    function progress(p) { badge.textContent = Math.round(p * 100) + '%'; }
    btn.disabled = true; progress(0);
    info.textContent = 'Загружаю видео, ' + fmtSize(c.size) + '. Не закрывайте страницу.';
    window.WEB.loadBlob(c, progress, function () { return run !== clipRun; }).then(function (blob) {
      if (run !== clipRun) return;
      clipUrl = URL.createObjectURL(blob);
      var v = document.createElement('video');
      v.controls = true; v.setAttribute('playsinline', ''); v.src = clipUrl;
      box.replaceChild(v, btn);
      info.textContent = fmtDur(c.dur);
      var pr = v.play(); // iPad может попросить нажать ▶ ещё раз
      if (pr && pr.catch) pr.catch(function () {});
    }).catch(function () {
      if (run !== clipRun) return;
      btn.disabled = false; badge.innerHTML = '▶&#xFE0E;';
      info.textContent = 'Видео не загрузилось. Проверьте интернет и нажмите ещё раз.';
    });
  }
  function dropClip() {
    clipRun++; CLIPS = [];
    if (clipUrl) { URL.revokeObjectURL(clipUrl); clipUrl = null; }
  }

  function videoBlock(id) {
    var v = C.videos[id] || {};
    if (C.web) {
      return '<div class="video"><button type="button" class="yt-play" data-yt-id="' + esc(id) + '" aria-label="Смотреть видео"' +
        ' style="background-image:url(https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/hqdefault.jpg)"><span>▶&#xFE0E;</span></button>' +
        (v.dur ? '<div class="muted small">' + fmtDur(v.dur) + '</div>' : '') + '</div>';
    }
    var yt = 'https://www.youtube.com/watch?v=' + id;
    return '<div class="video" data-yt="' + esc(yt) + '"><video controls preload="metadata" src="' + encodeURI('видео/' + id + '.mp4') + '"></video>' +
      (v.dur ? '<div class="muted small">' + fmtDur(v.dur) + '</div>' : '') + '</div>';
  }

  function quizBlock(qz) {
    return '<div class="quiz"><h3>' + esc(qz.name) + '</h3><p class="muted small">' + esc(qz.note || '') + '</p>' +
      qz.questions.map(function (q, i) {
        var key = 'quiz:' + qz.name + ':' + i;
        return '<div class="q"><p><b>' + (i + 1) + '. ' + esc(q.q) + '</b></p>' + q.a.map(function (a, j) {
          return '<label class="opt"><input type="radio" name="' + esc(key) + '" data-quiz="' + esc(key) + '" value="' + j + '"' +
            (localStorage.getItem(key) === String(j) ? ' checked' : '') + '> ' + esc(a) + '</label>';
        }).join('') + '</div>';
      }).join('') + '</div>';
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function tracker() {
    var T = C.tracker;
    if (!T) return '<p>Трекера нет.</p>';
    var q = query(), now = new Date();
    var y = parseInt(q.y, 10) || now.getFullYear(), m = q.m ? parseInt(q.m, 10) - 1 : now.getMonth();
    var first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
    var prev = new Date(y, m - 1, 1), next = new Date(y, m + 1, 1);
    var title = first.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
    var head = '<tr><th>День</th>' + T.habits.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr>';
    var rows = '';
    for (var d = 1; d <= days; d++) {
      var date = y + '-' + pad(m + 1) + '-' + pad(d);
      rows += '<tr' + (date === todayKey() ? ' class="today"' : '') + '><td>' + pad(d) + '.' + pad(m + 1) + '</td>' + T.habits.map(function (h, i) {
        var key = 'track:' + date + ':' + i;
        return '<td><input type="checkbox" data-track="' + key + '"' + (localStorage.getItem(key) === '1' ? ' checked' : '') + ' aria-label="' + esc(h) + ' ' + date + '"></td>';
      }).join('') + '</tr>';
    }
    return '<h1>' + esc(T.name) + '</h1>' +
      '<p class="chips"><a class="chip" href="#/tracker?y=' + prev.getFullYear() + '&m=' + (prev.getMonth() + 1) + '">←</a>' +
      '<span class="chip on">' + esc(title) + '</span>' +
      '<a class="chip" href="#/tracker?y=' + next.getFullYear() + '&m=' + (next.getMonth() + 1) + '">→</a></p>' +
      '<div class="table-wrap"><table class="tracker">' + head + rows + '</table></div>';
  }

  function lesson(id, partIdx) {
    var l = byId[id];
    if (!l) return '<p>Урок не найден. <a href="#/">На главную</a></p>';
    var back = l.sec === 'training' ? '#/training?k=' + (l.month === 'short' ? 'short&m=' + l.kind : l.kind + '&m=' + l.month) : '#/' + l.sec;
    var body = l.parts.map(function (p, i) {
      var units = p.units.map(function (u) {
        return '<div class="unit">' + (u.title ? '<h3>' + esc(u.title) + '</h3>' : '') +
          (u.html ? '<div class="text' + (l.sec === 'bm' ? ' notes' : '') + '">' + u.html + '</div>' : '') +
          (u.video ? videoBlock(u.video) : '') +
          (u.clip ? clipBlock(u.clip) : '') +
          (u.quiz ? quizBlock(u.quiz) : '') +
          (u.files ? fileList(u.files) : '') + '</div>';
      }).join('');
      return '<section class="part" id="part-' + i + '">' + (p.title ? '<h2>' + esc(p.title) + '</h2>' : '') + units + '</section>';
    }).join('');
    setTimeout(function () {
      if (partIdx != null) { var el = document.getElementById('part-' + partIdx); if (el) el.scrollIntoView(); }
      else window.scrollTo(0, 0);
    }, 0);
    return '<p><a href="' + back + '">← Назад</a></p><h1>' + esc(l.title) + '</h1>' + checkbox(l.id) + body;
  }

  function render() {
    var h = location.hash.replace(/^#\/?/, '').split('?')[0];
    var parts = h.split('/');
    var html;
    WEBFILES = []; dropClip();
    if (parts[0] === 'lesson') html = lesson(decodeURIComponent(parts[1] || ''), parts[2]);
    else if (parts[0] === 'training') html = training();
    else if (parts[0] === 'nutrition') html = '<h1>Питание</h1>' + grouped('nutrition');
    else if (parts[0] === 'lectures') html = '<h1>Лекции</h1>' + grouped('lectures');
    else if (parts[0] === 'sos') html = sos();
    else if (parts[0] === 'bm') html = '<h1>Biomachine</h1>' + grouped('bm', bioRow);
    else if (parts[0] === 'files') html = files();
    else if (parts[0] === 'tracker') html = tracker();
    else html = home();
    var isHome = !parts[0] || ['lesson', 'training', 'nutrition', 'lectures', 'sos', 'bm', 'files', 'tracker'].indexOf(parts[0]) < 0;
    document.body.className = isHome ? 'home' : 'inner';
    var navKey = parts[0] === 'lesson' ? ((byId[decodeURIComponent(parts[1] || '')] || {}).sec || '') : parts[0];
    document.querySelectorAll('.side nav a').forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('data-nav') === navKey);
    });
    app.innerHTML = isHome ? html : '<div class="panel">' + html + '</div>';
    if (parts[0] !== 'lesson') window.scrollTo(0, 0);
    if (C.web && window.WEB) window.WEB.loadImages(app);
    app.querySelectorAll('.video video').forEach(function (v) {
      v.addEventListener('error', function () {
        var box = v.parentNode, yt = box.getAttribute('data-yt');
        box.innerHTML = yt
          ? '<div class="missing">Видео ещё не скачано на компьютер. <a href="' + yt + '" target="_blank" rel="noopener">Смотреть на YouTube</a></div>'
          : '<div class="missing">Видео не открылось. Проверьте, что файл лежит в папке курса.</div>';
      });
    });
  }

  app.addEventListener('change', function (e) {
    var t = e.target, id = t.getAttribute && t.getAttribute('data-done');
    if (id) setDone(id, t.checked);
    var tk = t.getAttribute && t.getAttribute('data-track');
    if (tk) { t.checked ? localStorage.setItem(tk, '1') : localStorage.removeItem(tk); }
    var qk = t.getAttribute && t.getAttribute('data-quiz');
    if (qk) localStorage.setItem(qk, t.value);
  });
  app.addEventListener('click', function (e) {
    var to = e.target.closest && e.target.closest('[data-to]');
    if (to) {
      e.preventDefault();
      var head = document.getElementById(to.getAttribute('data-to'));
      if (head) head.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    var clip = e.target.closest && e.target.closest('[data-clip]');
    if (clip && window.WEB) { playClip(clip); return; }
    var yt = e.target.closest && e.target.closest('[data-yt-id]');
    if (yt) {
      var id = encodeURIComponent(yt.getAttribute('data-yt-id'));
      var box = yt.parentNode;
      box.innerHTML = '<div class="yt-frame"><iframe src="https://www.youtube-nocookie.com/embed/' + id +
        '?autoplay=1&rel=0&playsinline=1" title="Видео" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>';
      return;
    }
    var fl = e.target.closest && e.target.closest('[data-fi]');
    if (fl && window.WEB) {
      e.preventDefault();
      var f = WEBFILES[+fl.getAttribute('data-fi')];
      if (!f || fl.classList.contains('loading')) return;
      var win = null;
      try { win = window.open('', '_blank'); } catch (err) { win = null; }
      if (win) win.document.title = 'Открываю…';
      var label = fl.textContent;
      fl.classList.add('loading'); fl.textContent = 'Открываю… ' + label;
      window.WEB.openFile(f, win).catch(function () {
        if (win) win.close();
        alert('Не получилось открыть файл. Проверьте интернет и попробуйте ещё раз.');
      }).then(function () { fl.classList.remove('loading'); fl.textContent = label; });
    }
  });
  window.addEventListener('hashchange', render);
  render();

  // Падающий снег. Кнопка ❄ включает и выключает его, выбор запоминается.
  (function snow() {
    var cv = document.getElementById('snow'), btn = document.getElementById('snow-toggle');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), flakes = [], raf = null, w = 0, h = 0;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saved = localStorage.getItem('snow');
    var on = saved ? saved === 'on' : !reduce;
    function size() {
      var r = window.devicePixelRatio || 1;
      w = window.innerWidth; h = window.innerHeight;
      cv.width = w * r; cv.height = h * r; ctx.setTransform(r, 0, 0, r, 0, 0);
    }
    function make(top) {
      return { x: Math.random() * w, y: top ? -10 : Math.random() * h, r: 1 + Math.random() * 2.6,
        s: 0.35 + Math.random() * 0.9, d: Math.random() * Math.PI * 2, o: 0.45 + Math.random() * 0.5 };
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.4;
        if (f.y > h + 10) flakes[i] = make(true);
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + f.o + ')'; ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    function start() {
      size(); flakes = [];
      var n = Math.min(140, Math.round(w * h / 11000));
      for (var i = 0; i < n; i++) flakes.push(make(false));
      if (!raf) frame();
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; ctx.clearRect(0, 0, w, h); }
    function apply() { btn.classList.toggle('off', !on); on ? start() : stop(); }
    btn.addEventListener('click', function () { on = !on; localStorage.setItem('snow', on ? 'on' : 'off'); apply(); });
    window.addEventListener('resize', function () { if (on) start(); });
    apply();
  })();
})();
