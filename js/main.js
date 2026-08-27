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
      if (!raw) return { opens: [], noteHistory: [] };
      var s = JSON.parse(raw);
      if (!Array.isArray(s.opens)) s.opens = [];
      if (!Array.isArray(s.noteHistory)) s.noteHistory = [];
      if (!s.note || typeof s.note.text !== "string") s.note = null;
      return s;
    } catch (e) { return { opens: [], noteHistory: [] }; }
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
  function fmtDay(ts) {
    var d = new Date(ts);
    return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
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

  // ---- 自分への手紙の入力欄 ----
  function wireCompose(state) {
    var form = document.getElementById("note-form");
    var input = document.getElementById("note-input");
    var count = document.getElementById("note-count");
    var done = document.getElementById("note-done");
    var max = parseInt(input.getAttribute("maxlength"), 10) || 500;

    function paintCount() { count.textContent = input.value.length + " / " + max; }
    input.value = "";
    paintCount();
    input.addEventListener("input", paintCount);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) { input.focus(); return; }
      var entry = { at: Date.now(), text: text };
      state.note = entry;
      state.noteHistory.push(entry);
      saveState(state);
      document.getElementById("visit-count").textContent =
        "あなたはこの扉を " + state.opens.length + " 回開け、" +
        state.noteHistory.length + " 通の手紙を残しました。";
      form.hidden = true;
      done.textContent = "封をしました。次にこの扉を開けたとき、いちばん最初にこの言葉が待っています。";
      done.hidden = false;
      if (window.FX) window.FX.burst();
    });
  }

  // ---- 開門後 ----
  function renderReveal(state, prevNote) {
    var year = new Date().getFullYear();
    var letter = window.pickLetterForYear(year);

    var pn = document.getElementById("prev-note");
    if (prevNote && prevNote.text) {
      document.getElementById("prev-note-text").textContent = prevNote.text;
      document.getElementById("prev-note-date").textContent =
        fmtDay(prevNote.at) + " に、あなたが残した言葉";
      pn.hidden = false;
    } else {
      pn.hidden = true;
    }

    document.getElementById("note-form").hidden = false;
    document.getElementById("note-done").hidden = true;
    wireCompose(state);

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
    var notes = state.noteHistory.length;
    document.getElementById("visit-count").textContent =
      "あなたはこの扉を " + n + " 回開け、" + notes + " 通の手紙を残しました。";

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
      var prevNote = state.note;   // 前回の自分からの手紙(あれば)
      state.note = null;           // 受け取ったので消印
      state.opens.push(Date.now());
      state.lastOpen = Date.now();
      saveState(state);
      renderReveal(state, prevNote);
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
        var ln = document.getElementById("locked-note");
        if (state.note && state.note.text) {
          document.getElementById("locked-note-text").textContent = state.note.text;
          ln.hidden = false;
        } else {
          ln.hidden = true;
        }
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
