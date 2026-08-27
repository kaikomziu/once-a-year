(function () {
  "use strict";

  var KEY = "once-a-year:v1";
  var YEAR_MS = 365 * 24 * 60 * 60 * 1000;

  var views = {
    loading: document.getElementById("view-loading"),
    locked: document.getElementById("view-locked"),
    available: document.getElementById("view-available"),
    revealed: document.getElementById("view-revealed")
  };

  function show(name) {
    Object.keys(views).forEach(function (k) {
      views[k].classList.toggle("is-active", k === name);
    });
    if (window.FX) window.FX.setMode(name);
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return { opens: [] };
      var s = JSON.parse(raw);
      if (!Array.isArray(s.opens)) s.opens = [];
      return s;
    } catch (e) { return { opens: [] }; }
  }
  function saveState(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  function pad2(n) { return String(n).padStart(2, "0"); }
  function fmtDate(ts) {
    var d = new Date(ts);
    return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日 " +
           pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function renderFooter() {
    var el = document.getElementById("foot-version");
    if (el && window.ONCE_A_YEAR_VERSION) el.textContent = "v" + window.ONCE_A_YEAR_VERSION;
  }

  // ---- サウンドトグル ----
  function wireSound() {
    var btn = document.getElementById("btn-sound");
    if (!btn || !window.OAY_AUDIO) return;
    function paint() {
      btn.textContent = window.OAY_AUDIO.enabled ? "♪ on" : "♪ off";
      btn.classList.toggle("on", window.OAY_AUDIO.enabled);
    }
    paint();
    window.OAY_AUDIO.start();
    btn.addEventListener("click", function () {
      window.OAY_AUDIO.toggle();
      paint();
    });
  }

  // ---- カウントダウン ----
  var cdTimer = null;
  function startCountdown(unlockAt) {
    var els = {
      d: document.getElementById("cd-days"),
      h: document.getElementById("cd-hours"),
      m: document.getElementById("cd-mins"),
      s: document.getElementById("cd-secs")
    };
    var prev = {};
    function set(el, val) {
      if (prev[el.id] === val) return;
      prev[el.id] = val;
      el.textContent = val;
      el.classList.remove("roll");
      void el.offsetWidth;
      el.classList.add("roll");
    }
    function tick() {
      var diff = unlockAt - Date.now();
      if (diff <= 0) { clearInterval(cdTimer); location.reload(); return; }
      var sec = Math.floor(diff / 1000);
      set(els.d, String(Math.floor(sec / 86400)));
      set(els.h, pad2(Math.floor(sec % 86400 / 3600)));
      set(els.m, pad2(Math.floor(sec % 3600 / 60)));
      set(els.s, pad2(sec % 60));
    }
    tick();
    cdTimer = setInterval(tick, 1000);
  }

  // ---- 開門後 ----
  function renderReveal(state) {
    var year = new Date().getFullYear();
    var letter = window.pickLetterForYear(year);

    document.getElementById("year-badge").textContent = year + " の封書";
    document.getElementById("reveal-title").textContent = letter.title;

    var msg = document.getElementById("reveal-message");
    msg.innerHTML = "";
    letter.body.split("\n").forEach(function (line, i) {
      var span = document.createElement("span");
      span.className = "line";
      span.textContent = line;
      span.style.animationDelay = (0.5 + i * 0.5) + "s";
      msg.appendChild(span);
      setTimeout(function () { span.classList.add("in"); }, 30);
    });

    var n = state.opens.length;
    document.getElementById("visit-count").textContent =
      "あなたはこの扉を " + n + " 回開けました。";

    var ul = document.getElementById("visit-history");
    ul.innerHTML = "";
    state.opens.slice().reverse().forEach(function (ts, i) {
      var li = document.createElement("li");
      li.textContent = "第" + (n - i) + "回  " + fmtDate(ts);
      ul.appendChild(li);
    });

    show("revealed");
  }

  function openDoor(state) {
    var btn = document.getElementById("btn-open");
    var door = document.getElementById("door-openable");
    if (btn.disabled) return;
    btn.disabled = true;

    if (window.OAY_AUDIO) window.OAY_AUDIO.chime();

    door.classList.add("door--opening");

    setTimeout(function () {
      var bloom = document.getElementById("bloom");
      bloom.classList.remove("fire");
      void bloom.offsetWidth;
      bloom.classList.add("fire");
      if (window.FX) window.FX.burst();
    }, 850);

    setTimeout(function () {
      state.opens.push(Date.now());
      state.lastOpen = Date.now();
      saveState(state);
      renderReveal(state);
    }, 1700);
  }

  // ---- 起動 ----
  function boot() {
    renderFooter();
    wireSound();

    var params = new URLSearchParams(location.search);
    if (params.has("reset")) {
      try { localStorage.removeItem(KEY); } catch (e) {}
      location.replace(location.pathname);
      return;
    }

    var state = loadState();
    var last = state.lastOpen || 0;
    var unlockAt = last + YEAR_MS;

    if (window.FX) window.FX.setMode("loading");

    setTimeout(function () {
      if (last && Date.now() < unlockAt) {
        document.getElementById("locked-last").textContent = fmtDate(last);
        show("locked");
        startCountdown(unlockAt);
      } else {
        show("available");
        var btn = document.getElementById("btn-open");
        var door = document.getElementById("door-openable");
        btn.addEventListener("click", function () { openDoor(state); });
        door.addEventListener("click", function () { openDoor(state); });
      }
    }, 1400);
  }

  boot();
})();
