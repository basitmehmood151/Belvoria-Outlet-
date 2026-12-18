/* Belvoria returning-visitor helpers (phase13).
   Saved/recent tools live only in this browser's localStorage.
   Nothing is sent to any server. */
(function () {
  var SAVED = 'belvoria-saved-tools';
  var RECENT = 'belvoria-recent-tools';
  function read(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(v) ? v.filter(function (x) {
        return x && typeof x.slug === 'string' && typeof x.name === 'string';
      }) : [];
    } catch (e) { return []; }
  }
  function write(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list.slice(0, 24))); } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }

  /* --- tool page: save/bookmark bar + remember this visit --- */
  var bar = document.querySelector('[data-phase13="return-bar"]');
  if (bar) {
    var slug = bar.getAttribute('data-slug');
    var name = bar.getAttribute('data-name');
    var recent = read(RECENT).filter(function (x) { return x.slug !== slug; });
    recent.unshift({slug: slug, name: name});
    write(RECENT, recent.slice(0, 8));

    var saveBtn = bar.querySelector('[data-bv-save]');
    var hint = bar.querySelector('.bv-hint');
    function paint() {
      var saved = read(SAVED).some(function (x) { return x.slug === slug; });
      saveBtn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      saveBtn.textContent = saved ? '\u2605 Saved \u2014 on your homepage' : '\u2606 Save this tool';
    }
    saveBtn.addEventListener('click', function () {
      var list = read(SAVED);
      if (list.some(function (x) { return x.slug === slug; })) {
        write(SAVED, list.filter(function (x) { return x.slug !== slug; }));
        hint.textContent = 'Removed from your saved tools.';
      } else {
        list.unshift({slug: slug, name: name});
        write(SAVED, list);
        hint.textContent = 'Saved on this device. It will be waiting on the Belvoria homepage.';
      }
      paint();
    });
    bar.querySelector('[data-bv-bookmark]').addEventListener('click', function () {
      var mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
      hint.textContent = mac
        ? 'Press Cmd+D to bookmark, or use Share \u2192 Add Bookmark on mobile.'
        : 'Press Ctrl+D to bookmark, or tap \u22ee \u2192 Bookmark on mobile.';
    });
    paint();
  }

  /* --- homepage: your saved + recently used tools --- */
  var yours = document.querySelector('[data-phase13="your-tools"]');
  if (yours) {
    var saved = read(SAVED);
    var recentTools = read(RECENT).filter(function (x) {
      return !saved.some(function (s) { return s.slug === x.slug; });
    });
    if (saved.length || recentTools.length) {
      var out = '<h2>Your Tools</h2>' +
        '<p>Kept on this device only \u2014 pick up where you left off.</p>';
      if (saved.length) {
        out += '<h3>Saved</h3><div class="bv-row">' + saved.map(function (x) {
          return '<a href="/' + esc(x.slug) + '/">\u2605 ' + esc(x.name) + '</a>';
        }).join('') + '</div>';
      }
      if (recentTools.length) {
        out += '<h3>Recently used</h3><div class="bv-row">' + recentTools.map(function (x) {
          return '<a href="/' + esc(x.slug) + '/">' + esc(x.name) + '</a>';
        }).join('') + '</div>';
      }
      yours.innerHTML = out;
      yours.hidden = false;
    }
  }
})();
