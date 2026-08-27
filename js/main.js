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
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return { opens: [] };
      var s = JSON.parse(raw);
      if (!Array.isArray(s.opens)) s.opens = [];
      return s;
    } catch (e) {
      return { opens: [] };
    }
  }

  function saveState(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  function fmtDate(ts) {
    var d = new Date(ts);
    var p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日 " +
           p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function renderFooter() {
    var el = document.getElementById("foot-version");
    if (el && window.ONCE_A_YEAR_VERSION) el.textContent = "v" + window.ONCE_A_YEAR_VERSION;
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
    function tick() {
      var diff = unlockAt - Date.now();
      if (diff <= 0) {
        clearInterval(cdTimer);
        location.reload();
        return;
      }
      var sec = Math.floor(diff / 1000);
      els.d.textContent = Math.floor(sec / 86400);
      els.h.textContent = String(Math.floor(sec % 86400 / 3600)).padStart(2, "0");
      els.m.textContent = String(Math.floor(sec % 3600 / 60)).padStart(2, "0");
      els.s.textContent = String(sec % 60).padStart(2, "0");
    }
    tick();
    cdTimer = setInterval(tick, 1000);
  }

  // ---- 開門後の表示 ----
  function renderReveal(state) {
    var now = new Date();
    var year = now.getFullYear();
    var letter = window.pickLetterForYear(year);

    document.getElementById("year-badge").textContent = year + " の封書";
    document.getElementById("reveal-title").textContent = letter.title;
    document.getElementById("reveal-message").textContent = letter.body;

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
    btn.disabled = true;
    door.classList.add("door--opening");

    setTimeout(function () {
      state.opens.push(Date.now());
      state.lastOpen = Date.now();
      saveState(state);
      renderReveal(state);
    }, 1500);
  }

  // ---- 起動 ----
  function boot() {
    renderFooter();

    var params = new URLSearchParams(location.search);
    if (params.has("reset")) {
      try { localStorage.removeItem(KEY); } catch (e) {}
      location.replace(location.pathname);
      return;
    }

    var state = loadState();
    var last = state.lastOpen || 0;
    var unlockAt = last + YEAR_MS;

    // 少しだけ「読み込み」の間を持たせる
    setTimeout(function () {
      if (last && Date.now() < unlockAt) {
        document.getElementById("locked-last").textContent = fmtDate(last);
        startCountdown(unlockAt);
        show("locked");
      } else {
        show("available");
        document.getElementById("btn-open").addEventListener("click", function () {
          openDoor(state);
        });
        document.getElementById("door-openable").addEventListener("click", function () {
          if (!document.getElementById("btn-open").disabled) openDoor(state);
        });
      }
    }, 900);
  }

  boot();
})();
