/* ANTES · micro-onda líquida táctil.
   Se dispara con cualquier toque o pulsación en la página. Capa <canvas> fija,
   sin eventos de puntero, que no afecta al scroll. Solo anima mientras hay ondas. */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var canvas = document.querySelector('canvas.touch-ripple-layer');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var MAX = 12, DUR = 560, LAG = 90, LIFE = DUR + LAG;
  var ripples = [], raf = 0, dpr = 1, W = 0, H = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  var easeOut = function (t) { var u = 1 - t; return 1 - u * u * u * u; };
  var clamp01 = function (t) { return t < 0 ? 0 : t > 1 ? 1 : t; };
  // Aparece rápido y se disuelve hacia el final.
  function fade(t) {
    if (t <= 0) return 0;
    var a = Math.min(1, t / 0.12);
    var b = 1 - Math.pow(clamp01((t - 0.25) / 0.75), 1.6);
    return a * b;
  }

  function ring(x, y, r, dark, light, alpha, lw) {
    if (alpha <= 0.003 || r <= 0) return;
    ctx.lineWidth = lw;
    ctx.strokeStyle = 'rgba(17,17,16,' + (dark * alpha).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,' + (light * alpha).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.5, r - 1.5), 0, 6.2832); ctx.stroke();
  }

  function draw(now) {
    raf = 0;
    ctx.clearRect(0, 0, W, H);
    var alive = [];
    for (var i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      var age = now - rp.t0;
      if (age >= LIFE) continue;
      alive.push(rp);
      var m = rp.mode;

      // Destello central muy tenue (primeros ~200 ms).
      if (age < 200) {
        var ft = age / 200;
        var fa = 0.05 * (1 - ft);
        var fr = 6 + 16 * easeOut(ft);
        var g = ctx.createRadialGradient(rp.x, rp.y, 0, rp.x, rp.y, fr);
        g.addColorStop(0, 'rgba(' + m.flash + ',' + fa.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + m.flash + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, fr, 0, 6.2832); ctx.fill();
      }

      // Onda principal.
      var t1 = clamp01(age / DUR);
      var r1 = 4 + (rp.rMax - 4) * easeOut(t1);
      var lw1 = 1.1 - 0.45 * t1;
      ring(rp.x, rp.y, r1, 0.22 * m.dk, 0.42 * m.lt, fade(t1), lw1);

      // Segunda onda rezagada.
      if (age > LAG) {
        var t2 = clamp01((age - LAG) / DUR);
        var r2 = 3 + (rp.r2Max - 3) * easeOut(t2);
        ring(rp.x, rp.y, r2, 0.12 * m.dk, 0.24 * m.lt, fade(t2), 0.85 - 0.3 * t2);
      }
    }
    ripples = alive;
    if (ripples.length) raf = requestAnimationFrame(draw);
  }

  var MODES = {
    paper:  { dk: 1,   lt: 1,   flash: '17,17,16' },
    photo:  { dk: 1,   lt: 1.3, flash: '255,255,255' },
    footer: { dk: 0.5, lt: 1.1, flash: '255,255,255' }
  };

  function spawn(x, y, target) {
    var big = false, mode = MODES.paper;
    if (target && target.closest) {
      big = !!target.closest('a, button');
      if (target.closest('footer')) mode = MODES.footer;
      else if (target.tagName === 'IMG' || target.closest('img, picture, video, canvas:not(.touch-ripple-layer)')) mode = MODES.photo;
    }
    if (ripples.length >= MAX) ripples.shift();
    ripples.push({ x: x, y: y, t0: performance.now(), rMax: big ? 61 : 49, r2Max: big ? 40 : 36, mode: mode });
    if (!raf) raf = requestAnimationFrame(draw);
  }

  if (window.PointerEvent) {
    window.addEventListener('pointerdown', function (e) {
      if (e.isPrimary === false) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      spawn(e.clientX, e.clientY, e.target);
    }, { passive: true });
  } else {
    window.addEventListener('touchstart', function (e) {
      var t = e.changedTouches && e.changedTouches[0];
      if (t) spawn(t.clientX, t.clientY, e.target);
    }, { passive: true });
    window.addEventListener('mousedown', function (e) {
      if (e.button === 0) spawn(e.clientX, e.clientY, e.target);
    }, { passive: true });
  }
})();
