// Вход по паролю и расшифровка курса прямо в браузере (онлайн-версия на GitHub).
// Пароль никуда не отправляется: из него в браузере получается ключ, которым открываются файлы.
(function () {
  var META = null, KEY = null;
  var form = document.getElementById('login-form'), msg = document.getElementById('login-msg');
  var btn = document.getElementById('login-btn');

  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function toB64(u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }

  function fetchBin(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.arrayBuffer();
    });
  }
  function open(buf) {
    var u = new Uint8Array(buf);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, KEY, u.slice(12));
  }
  function derive(pw) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (base) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: b64(META.salt), iterations: META.iter, hash: 'SHA-256' }, base, 256);
    }).then(function (bits) { return new Uint8Array(bits); });
  }
  function unlock(raw) {
    return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']).then(function (k) {
      KEY = k;
      return fetchBin('data.bin');
    }).then(open).then(function (plain) {
      return JSON.parse(new TextDecoder().decode(plain));
    });
  }
  // Части загружаются по три сразу; сбой сети повторяется один раз.
  function decryptBlob(id, n, mime, onProgress, cancelled) {
    var parts = new Array(n), next = 0, done = 0;
    function part(i) { return fetchBin('f/' + id + '.' + i).then(open); }
    function worker() {
      if (next >= n) return Promise.resolve();
      if (cancelled && cancelled()) return Promise.reject(new Error('cancelled'));
      var i = next++;
      return part(i).catch(function () { return part(i); }).then(function (p) {
        parts[i] = new Blob([p]); done++;
        if (onProgress) onProgress(done / n);
        return worker();
      });
    }
    return Promise.all([worker(), worker(), worker()]).then(function () { return new Blob(parts, { type: mime }); });
  }

  var imgCache = {};
  window.WEB = {
    loadBlob: function (f, onProgress, cancelled) { return decryptBlob(f.enc, f.n, f.mime, onProgress, cancelled); },
    openFile: function (f, win) {
      return decryptBlob(f.enc, f.n, f.mime).then(function (blob) {
        var url = URL.createObjectURL(blob);
        if (win && !win.closed) win.location.href = url; else window.location.href = url;
      });
    },
    loadImages: function (root) {
      root.querySelectorAll('img[data-enc]').forEach(function (img) {
        var id = img.getAttribute('data-enc');
        var p = imgCache[id] || (imgCache[id] = decryptBlob(id, +img.getAttribute('data-n') || 1, img.getAttribute('data-mime') || 'image/jpeg')
          .then(function (b) { return URL.createObjectURL(b); }));
        p.then(function (url) { img.src = url; }).catch(function () { delete imgCache[id]; });
      });
    }
  };

  function start(course) {
    window.COURSE = course;
    document.getElementById('login').hidden = true;
    document.getElementById('site').hidden = false;
    document.getElementById('logout').addEventListener('click', function (e) {
      e.preventDefault();
      localStorage.removeItem('kw-key');
      location.hash = '';
      location.reload();
    });
    var s = document.createElement('script');
    s.src = 'assets/app.js';
    document.body.appendChild(s);
  }

  function showForm(text) {
    document.getElementById('login').hidden = false;
    msg.textContent = text || '';
    btn.disabled = false; btn.textContent = 'Войти';
  }

  if (!window.crypto || !crypto.subtle) {
    showForm('Этот браузер не умеет открывать зашифрованный сайт. Откройте ссылку в Safari или Chrome.');
    btn.disabled = true;
    return;
  }

  fetch('meta.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (m) {
    META = m;
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('kw-key') || 'null'); } catch (e) { saved = null; }
    if (saved && saved.salt === META.salt) {
      return unlock(b64(saved.key)).then(start).catch(function () {
        localStorage.removeItem('kw-key');
        showForm('');
      });
    }
    showForm('');
  }).catch(function () { showForm('Не удалось загрузить сайт. Проверьте интернет.'); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!META) return;
    var pw = document.getElementById('pw').value;
    btn.disabled = true; btn.textContent = 'Открываю…'; msg.textContent = '';
    var raw;
    derive(pw).then(function (r) { raw = r; return unlock(raw); }).then(function (course) {
      if (document.getElementById('remember').checked) {
        localStorage.setItem('kw-key', JSON.stringify({ salt: META.salt, key: toB64(raw) }));
      }
      document.getElementById('pw').value = '';
      start(course);
    }).catch(function () {
      showForm('Неверный пароль. Попробуйте ещё раз.');
    });
  });
})();
