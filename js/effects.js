/* ONCE A YEAR — 背景 & パーティクル演出
   派手だけど、激しい点滅はしない。動きはゆっくり、光はなめらか。 */
(function () {
  "use strict";

  var bg = document.getElementById("bg");
  var fx = document.getElementById("fx");
  if (!bg || !fx) return;
  var bctx = bg.getContext("2d");
  var fctx = fx.getContext("2d");

  var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var stars = [], dust = [], shooters = [];
  var orbiters = [];   // 扉のまわりを回る光(available)
  var embers = [];     // 立ちのぼる火の粉(revealed)
  var sparks = [];     // 開門バースト
  var rings = [];      // 衝撃波リング
  var mode = "idle";
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  var t0 = performance.now();

  function resize() {
    W = window.innerWidth || document.documentElement.clientWidth || 1280;
    H = window.innerHeight || document.documentElement.clientHeight || 720;
    [bg, fx].forEach(function (c) {
      c.width = W * DPR; c.height = H * DPR;
      c.getContext("2d").setTransform(DPR, 0, 0, DPR, 0, 0);
    });
    buildStars();
  }

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function buildStars() {
    stars = [];
    var n = Math.round(W * H / 6500);
    for (var i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W, y: Math.random() * H,
        r: rnd(.4, 1.7), base: rnd(.25, .9),
        tw: rnd(.4, 1.6), ph: rnd(0, 6.28),
        depth: rnd(.2, 1)
      });
    }
    dust = [];
    var m = Math.round(W * H / 26000);
    for (var j = 0; j < m; j++) {
      dust.push({
        x: Math.random() * W, y: Math.random() * H,
        r: rnd(.6, 2.2), vx: rnd(-.12, .12), vy: rnd(-.18, -.03),
        a: rnd(.05, .28), hue: Math.random() < .5 ? 45 : 210
      });
    }
  }

  function spawnShooter() {
    var edge = Math.random();
    shooters.push({
      x: rnd(W * .1, W * .9), y: rnd(0, H * .35),
      vx: rnd(3.5, 6) * (edge < .5 ? 1 : -1), vy: rnd(2, 3.5),
      life: 1, len: rnd(80, 160)
    });
  }

  var center = { x: 0, y: 0 };
  function updateCenter() {
    var stage = document.querySelector(".view.is-active .door-stage");
    if (stage) {
      var r = stage.getBoundingClientRect();
      center.x = r.left + r.width / 2;
      center.y = r.top + r.height / 2;
    } else {
      center.x = W / 2; center.y = H * .42;
    }
  }

  // ---------- モード ----------
  function setMode(m) {
    mode = m;
    orbiters = [];
    embers = [];
    updateCenter();
    if (m === "available") {
      for (var i = 0; i < 46; i++) {
        orbiters.push({
          ang: rnd(0, 6.28), rad: rnd(90, 170), spd: rnd(.002, .006) * (Math.random() < .5 ? 1 : -1),
          r: rnd(.8, 2.4), a: rnd(.2, .7), yoff: rnd(-30, 30), hue: Math.random() < .7 ? 45 : 35
        });
      }
    }
  }

  function burst(x, y) {
    updateCenter();
    var cx = x != null ? x : center.x;
    var cy = y != null ? y : center.y;
    for (var i = 0; i < 220; i++) {
      var a = Math.random() * 6.28;
      var sp = rnd(2, 13) * (Math.random() < .3 ? 1.8 : 1);
      sparks.push({
        x: cx, y: cy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rnd(0, 2),
        life: 1, decay: rnd(.006, 0.018),
        r: rnd(1, 3.4), hue: rnd(38, 52), spin: rnd(-.2, .2)
      });
    }
    for (var k = 0; k < 60; k++) {
      var a2 = Math.random() * 6.28, sp2 = rnd(1, 5);
      sparks.push({
        x: cx, y: cy, vx: Math.cos(a2) * sp2, vy: Math.sin(a2) * sp2,
        life: 1, decay: rnd(.004, .01), r: rnd(.6, 1.6), hue: 210, spin: 0
      });
    }
    rings.push({ x: cx, y: cy, r: 10, life: 1 });
    rings.push({ x: cx, y: cy, r: 10, life: 1, delay: 8 });
  }

  // ---------- 描画 ----------
  function draw(now) {
    var dt = Math.min(2, (now - (draw._last || now)) / 16.67);
    draw._last = now;

    // ペインが表示されて実サイズが得られたら組み直す
    var iw = window.innerWidth, ih = window.innerHeight;
    if (iw && ih && (Math.abs(iw - W) > 2 || Math.abs(ih - H) > 2)) resize();
    var time = (now - t0) / 1000;

    mouse.x += (mouse.tx - mouse.x) * .05;
    mouse.y += (mouse.ty - mouse.y) * .05;
    var px = (mouse.x - W / 2), py = (mouse.y - H / 2);

    // --- BG ---
    bctx.clearRect(0, 0, W, H);

    // 星
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = s.base + Math.sin(time * s.tw + s.ph) * .28;
      if (tw < 0) tw = 0;
      var ox = -px * s.depth * .01, oy = -py * s.depth * .01;
      bctx.globalAlpha = tw;
      bctx.fillStyle = i % 7 === 0 ? "#cfe0ff" : "#ffffff";
      bctx.beginPath();
      bctx.arc(s.x + ox, s.y + oy, s.r, 0, 6.2832);
      bctx.fill();
    }

    // 塵
    for (var d = 0; d < dust.length; d++) {
      var p = dust[d];
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
      if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
      bctx.globalAlpha = p.a;
      bctx.fillStyle = p.hue === 45 ? "#ffdf9e" : "#9ec7ff";
      bctx.beginPath();
      bctx.arc(p.x - px * .02, p.y - py * .02, p.r, 0, 6.2832);
      bctx.fill();
    }

    // 流れ星
    if (!reduced && Math.random() < .004) spawnShooter();
    for (var sh = shooters.length - 1; sh >= 0; sh--) {
      var o = shooters[sh];
      o.x += o.vx * dt; o.y += o.vy * dt; o.life -= .012 * dt;
      if (o.life <= 0) { shooters.splice(sh, 1); continue; }
      var g = bctx.createLinearGradient(o.x, o.y, o.x - o.vx * o.len / 6, o.y - o.vy * o.len / 6);
      g.addColorStop(0, "rgba(255,245,220," + o.life + ")");
      g.addColorStop(1, "rgba(255,245,220,0)");
      bctx.globalAlpha = 1; bctx.strokeStyle = g; bctx.lineWidth = 2;
      bctx.beginPath(); bctx.moveTo(o.x, o.y);
      bctx.lineTo(o.x - o.vx * o.len / 6, o.y - o.vy * o.len / 6); bctx.stroke();
    }
    bctx.globalAlpha = 1;

    // --- FX ---
    fctx.clearRect(0, 0, W, H);

    if (mode === "available" && orbiters.length) {
      updateCenter();
      fctx.globalCompositeOperation = "lighter";
      for (var q = 0; q < orbiters.length; q++) {
        var b = orbiters[q];
        b.ang += b.spd * dt * (reduced ? 0 : 1);
        var x = center.x + Math.cos(b.ang) * b.rad;
        var y = center.y + Math.sin(b.ang) * b.rad * .5 + b.yoff;
        var fl = .6 + Math.sin(time * 2 + b.ang * 3) * .4;
        fctx.globalAlpha = b.a * fl;
        fctx.fillStyle = b.hue === 45 ? "#ffe6a8" : "#f0cd77";
        fctx.beginPath(); fctx.arc(x, y, b.r, 0, 6.2832); fctx.fill();
      }
      fctx.globalCompositeOperation = "source-over";
      fctx.globalAlpha = 1;
    }

    if (mode === "revealed") {
      if (embers.length < 90 && Math.random() < .5) {
        embers.push({
          x: rnd(0, W), y: H + 10, vy: rnd(-1.4, -.4), vx: rnd(-.4, .4),
          r: rnd(.8, 2.6), life: 1, decay: rnd(.003, .008), sway: rnd(0, 6.28)
        });
      }
      fctx.globalCompositeOperation = "lighter";
      for (var e = embers.length - 1; e >= 0; e--) {
        var em = embers[e];
        em.sway += .03 * dt;
        em.x += (em.vx + Math.sin(em.sway) * .5) * dt;
        em.y += em.vy * dt; em.life -= em.decay * dt;
        if (em.life <= 0 || em.y < -20) { embers.splice(e, 1); continue; }
        fctx.globalAlpha = em.life * .8;
        fctx.fillStyle = "#ffcf7a";
        fctx.beginPath(); fctx.arc(em.x, em.y, em.r, 0, 6.2832); fctx.fill();
      }
      fctx.globalCompositeOperation = "source-over";
      fctx.globalAlpha = 1;
    }

    // 衝撃波リング
    for (var rr = rings.length - 1; rr >= 0; rr--) {
      var ring = rings[rr];
      if (ring.delay && ring.delay > 0) { ring.delay -= dt; continue; }
      ring.r += 9 * dt; ring.life -= .02 * dt;
      if (ring.life <= 0) { rings.splice(rr, 1); continue; }
      fctx.globalAlpha = ring.life * .5;
      fctx.strokeStyle = "#ffe6a8"; fctx.lineWidth = 2;
      fctx.beginPath(); fctx.arc(ring.x, ring.y, ring.r, 0, 6.2832); fctx.stroke();
    }
    fctx.globalAlpha = 1;

    // バーストの火花
    if (sparks.length) {
      fctx.globalCompositeOperation = "lighter";
      for (var sp = sparks.length - 1; sp >= 0; sp--) {
        var f = sparks[sp];
        f.vy += .12 * dt; f.vx *= .985; f.vy *= .985;
        f.x += f.vx * dt; f.y += f.vy * dt;
        f.life -= f.decay * dt;
        if (f.life <= 0) { sparks.splice(sp, 1); continue; }
        fctx.globalAlpha = Math.max(0, f.life);
        fctx.fillStyle = f.hue === 210 ? "#bfe0ff"
          : "hsl(" + f.hue + ",100%," + (60 + f.life * 20) + "%)";
        fctx.beginPath(); fctx.arc(f.x, f.y, f.r * (.4 + f.life * .6), 0, 6.2832); fctx.fill();
      }
      fctx.globalCompositeOperation = "source-over";
      fctx.globalAlpha = 1;
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("mousemove", function (ev) {
    mouse.tx = ev.clientX; mouse.ty = ev.clientY;
  }, { passive: true });
  window.addEventListener("deviceorientation", function (ev) {
    if (ev.gamma == null) return;
    mouse.tx = W / 2 + Math.max(-40, Math.min(40, ev.gamma)) / 40 * W * .35;
    mouse.ty = H / 2 + Math.max(-40, Math.min(40, ev.beta - 40)) / 40 * H * .3;
  }, { passive: true });

  resize();
  mouse.x = mouse.tx = W / 2; mouse.y = mouse.ty = H / 2;
  requestAnimationFrame(draw);

  window.FX = { setMode: setMode, burst: burst };
})();
