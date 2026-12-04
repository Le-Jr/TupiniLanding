/* ==========================================================================
   Tupinicode · Landing "Simulações Web"
   JS puro, sem dependências. Tudo escopado em .tc-landing e acionado por
   atributos data-tc-*, para funcionar igual num tema/bloco WordPress.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.querySelector(".tc-landing");
  if (!root) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (sel, ctx) { return (ctx || root).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || root).querySelectorAll(sel)); };

  var C = {
    green: "#00FF6A", green2: "#00C653", forest: "#0D3B2E",
    bg: "#031510", orange: "#FFB347", ivory: "#F5F7EF", dim: "rgba(0,255,106,0.18)"
  };

  /* Observa visibilidade: chama cb(true/false) ao entrar/sair da tela */
  function onVisible(el, cb, opts) {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { cb(e.isIntersecting, e); });
    }, opts || { threshold: 0.15 }).observe(el);
  }

  /* ------------------------------------------------------------------ NAV */
  var nav = $("[data-tc-nav]");
  var toggle = $("[data-tc-toggle]");
  function onScroll() { nav && nav.classList.toggle("is-scrolled", window.scrollY > 20); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$(".tc-nav__links a").forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); });
    });
  }

  /* --------------------------------------------------------------- REVEAL */
  if (reduceMotion || !("IntersectionObserver" in window)) {
    $$(".tc-reveal").forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".tc-reveal").forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------- CONTADORES */
  $$("[data-tc-count]").forEach(function (el) {
    var target = +el.getAttribute("data-tc-count");
    if (reduceMotion) return;
    var done = false;
    onVisible(el, function (v) {
      if (!v || done) return;
      done = true;
      var t0 = performance.now();
      (function tick(now) {
        var p = Math.min(1, (now - t0) / 1200);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
  });

  /* ------------------------------------------------------------- TABS (trilha) */
  var tabs = $("[data-tc-tabs]");
  if (tabs) {
    var tabBtns = $$("[data-tc-tab]", tabs);
    tabBtns.forEach(function (btn, i) {
      btn.addEventListener("click", function () { selectTab(btn); });
      btn.addEventListener("keydown", function (e) {
        var k = e.key, n = null;
        if (k === "ArrowDown" || k === "ArrowRight") n = tabBtns[(i + 1) % tabBtns.length];
        if (k === "ArrowUp" || k === "ArrowLeft") n = tabBtns[(i - 1 + tabBtns.length) % tabBtns.length];
        if (n) { e.preventDefault(); n.focus(); selectTab(n); }
      });
    });
    function selectTab(btn) {
      var id = btn.getAttribute("data-tc-tab");
      tabBtns.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
      });
      $$("[data-tc-panel]", tabs).forEach(function (p) {
        p.classList.toggle("is-active", p.getAttribute("data-tc-panel") === id);
      });
    }
  }

  /* ------------------------------------------------------------- CICLO */
  var cycle = $("[data-tc-cycle]");
  if (cycle && !reduceMotion) {
    var steps = $$(".tc-step", cycle), ci = 0, ctimer = null;
    function tickCycle() {
      if (ci === 0) {
        // volta ao início: some com a linha, sem "rebobinar" visivelmente
        cycle.classList.add("is-wrap");
        steps.forEach(function (s) { s.classList.remove("is-done"); });
        setTimeout(function () { cycle.style.setProperty("--tc-p", 0); }, 500);
        setTimeout(function () { cycle.classList.remove("is-wrap"); }, 560);
      }
      steps.forEach(function (s, i) {
        s.classList.toggle("is-active", i === ci);
        s.classList.toggle("is-done", i < ci);
      });
      if (ci > 0) cycle.style.setProperty("--tc-p", ci / (steps.length - 1));
      ci = (ci + 1) % steps.length;
      ctimer = setTimeout(tickCycle, ci === 0 ? 2200 : 1000);
    }
    onVisible(cycle, function (v) {
      if (v && !ctimer) tickCycle();
      else if (!v && ctimer) { clearTimeout(ctimer); ctimer = null; }
    });
  }

  /* ------------------------------------------------------------- TYPER */
  /* Cada linha: [texto, classe]. Escreve caractere a caractere em loop. */
  function typer(el, lines, opts) {
    opts = opts || {};
    var speed = opts.speed || 28, li = 0, ch = 0, running = false, timer = null, html = "";
    function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
    function render(partial) { el.innerHTML = html + partial + '<span class="tc-cursor"></span>'; }
    function step() {
      if (!running) return;
      if (li >= lines.length) {
        if (opts.loop === false) { render(""); running = false; return; }
        timer = setTimeout(function () {
          el.classList.add("is-fading");
          opts.onLine && opts.onLine(-1);
          timer = setTimeout(function () {
            li = 0; ch = 0; html = ""; render("");
            el.classList.remove("is-fading");
            timer = setTimeout(step, 450);
          }, 480);
        }, opts.hold || 2600);
        return;
      }
      var line = lines[li], txt = line[0], cls = line[1];
      if (ch === 0 && opts.onLine) opts.onLine(li, line);
      ch++;
      var part = esc(txt.slice(0, ch));
      render(cls ? '<span class="' + cls + '">' + part + "</span>" : part);
      if (ch >= txt.length) {
        html += (cls ? '<span class="' + cls + '">' + esc(txt) + "</span>" : esc(txt)) + "\n";
        li++; ch = 0;
        timer = setTimeout(step, line[2] || opts.lineDelay || 380);
      } else {
        timer = setTimeout(step, line[1] === "c-o" ? speed * 0.6 : speed);
      }
    }
    if (reduceMotion) {
      el.innerHTML = lines.map(function (l) { return l[1] ? '<span class="' + l[1] + '">' + esc(l[0]) + "</span>" : esc(l[0]); }).join("\n");
      return;
    }
    onVisible(el, function (v) {
      if (v && !running) { running = true; step(); }
      else if (!v && running) { running = false; clearTimeout(timer); }
    });
  }

  var heroTyper = $("[data-tc-typer]");
  if (heroTyper) {
    typer(heroTyper, [
      ["$ opencode", "c-p"],
      ["> plan: bouncing ball from spec.md", null, 700],
      ["✓ plano revisado → build", "c-o"],
      ["$ npm run test", "c-p"],
      ["✓ 4 passed (fall.test.ts)", "c-o"],
      ['$ git commit -m "feat: add ball"', "c-p"],
      ["$ git push   # → vercel: no ar ✿", "c-p"]
    ], { speed: 34 });
  }

  var promptEl = $("[data-tc-prompt]");
  if (promptEl) {
    var parts = $$("[data-tc-parts] .tc-part");
    var partOf = [0, 0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 3];
    typer(promptEl, [
      ["## Context", "c-p"],
      ["Next.js project. Read AGENTS.md and", null, 120],
      ["specs/particles.md first.", null, 500],
      ["## Goal", "c-p"],
      ["Add a temperature slider to /particles.", null, 500],
      ["## Constraints", "c-p"],
      ["Do not change the rules in lib/.", null, 120],
      ["Screen text in Brazilian Portuguese.", null, 500],
      ["## Done when", "c-p"],
      ["- [ ] slider goes from 0 to 100", "c-k", 120],
      ["- [ ] at 0 the particles freeze", "c-k", 120],
      ["- [ ] npm run test passes", "c-k", 600]
    ], {
      speed: 22, hold: 3200,
      onLine: function (i) {
        parts.forEach(function (p, k) { p.classList.toggle("is-on", i >= 0 && partOf[i] === k); });
      }
    });
  }

  /* =====================================================================
     CANVAS · utilitários
     ===================================================================== */
  function fit(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return null;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  /* Roda um "mundo" só quando o canvas está visível. world = {step(dt), draw(ctx,w,h)} */
  function run(canvas, world) {
    var active = false, last = 0, raf = 0, acc = 0;
    // passo fixo: o mesmo "Δt pequeno" que as fichas explicam. O acumulador
    // desacopla a física da taxa de quadros, então o movimento fica liso em 60, 120 ou 144 Hz.
    var H = 1 / (60 * (world.substeps || 4));
    function frame(now) {
      if (!active) return;
      acc += Math.min(0.05, (now - last) / 1000);
      last = now;
      var f = fit(canvas);
      if (f) {
        var n = 0;
        while (acc >= H && n < 400) { world.step(H, f.w, f.h); acc -= H; n++; }
        world.draw(f.ctx, f.w, f.h);
      }
      raf = requestAnimationFrame(frame);
    }
    if (reduceMotion) {
      // um quadro estático, já "assentado"
      requestAnimationFrame(function () {
        var f = fit(canvas); if (!f) return;
        for (var i = 0; i < 240; i++) world.step(0.016 / (world.substeps || 4), f.w, f.h);
        world.draw(f.ctx, f.w, f.h);
      });
      return;
    }
    onVisible(canvas, function (v) {
      if (v && !active) { active = true; acc = 0; last = performance.now(); raf = requestAnimationFrame(frame); }
      else if (!v && active) { active = false; cancelAnimationFrame(raf); }
    }, { threshold: 0 });
  }

  function px(ctx, x, y, s, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function label(ctx, txt, x, y, color, size, align) {
    ctx.font = (size || 11) + 'px "JetBrains Mono", monospace';
    ctx.fillStyle = color || C.green; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic";
    ctx.fillText(txt, x, y);
  }
  function lerpColor(t) { // verde-escuro → verde → laranja (frio → quente)
    t = Math.max(0, Math.min(1, t));
    var a = t < 0.5 ? [0, 198, 83] : [0, 255, 106], b = t < 0.5 ? [0, 255, 106] : [255, 179, 71];
    var k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * k) + "," + Math.round(a[1] + (b[1] - a[1]) * k) + "," + Math.round(a[2] + (b[2] - a[2]) * k) + ")";
  }

  /* ------------------------------------------------------------- SEMENTES (hero) */
  var seedsCanvas = $("[data-tc-seeds]");
  if (seedsCanvas) {
    var seeds = [], acc = 0;
    run(seedsCanvas, {
      substeps: 1,
      step: function (dt, w, h) {
        acc += dt;
        while (acc > 0.09) {
          acc -= 0.09;
          // bico do regador ≈ (54%, 29%) da arte
          seeds.push({ x: w * 0.54 + rand(-3, 3), y: h * 0.295, vx: rand(-34, -6), vy: rand(0, 25), s: Math.random() < 0.3 ? 7 : 5, life: 0 });
        }
        for (var i = seeds.length - 1; i >= 0; i--) {
          var p = seeds[i];
          p.vy += 220 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life += dt;
          if (p.y > h * 0.47) seeds.splice(i, 1);
        }
      },
      draw: function (ctx, w, h) {
        ctx.clearRect(0, 0, w, h);
        seeds.forEach(function (p) {
          var fadeIn = Math.min(1, p.life / 0.15);
          var fadeOut = 1 - Math.max(0, (p.y - h * 0.39) / (h * 0.08));
          ctx.globalAlpha = Math.max(0, Math.min(fadeIn, fadeOut));
          ctx.shadowColor = C.green; ctx.shadowBlur = 8;
          px(ctx, p.x, p.y, p.s, p.s > 5 ? C.green : "#9CFFB9");
        });
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      }
    });
  }

  /* ------------------------------------------------------------- BOLA QUICANDO (demo) */
  var bounceCanvas = $("[data-tc-bounce]");
  if (bounceCanvas) {
    var hud = $("[data-tc-hud]");
    var gIn = $('[data-tc-in="g"]'), lossIn = $('[data-tc-in="loss"]');
    var gOut = $('[data-tc-out="g"]'), lossOut = $('[data-tc-out="loss"]');
    var H = 10; // altura da janela em metros
    var ball, trail, peaks, simT, rest;
    function drop(h0, fromTop) {
      if (!trail) { trail = []; simT = 0; }
      ball = { y: fromTop ? H + 1.2 : (h0 == null ? 8.5 : h0), v: 0 };
      peaks = [fromTop ? H : ball.y]; rest = 0; wasRising = false;
    }
    var wasRising = false;
    drop();
    function fmt(n, d) { return n.toFixed(d).replace(".", ","); }
    function syncLabels() {
      gOut.textContent = gIn.value + " m/s²";
      lossOut.textContent = lossIn.value + "%";
    }
    gIn.addEventListener("input", function () { syncLabels(); drop(); });
    lossIn.addEventListener("input", function () { syncLabels(); drop(); });
    $("[data-tc-drop]").addEventListener("click", function () { drop(); });
    bounceCanvas.addEventListener("click", function (e) {
      var r = bounceCanvas.getBoundingClientRect();
      var ground = r.height - 26, top = 34;
      var y = (ground - (e.clientY - r.top)) / (ground - top) * H;
      drop(Math.max(0.5, Math.min(H, y)));
    });
    bounceCanvas.style.cursor = "crosshair";
    bounceCanvas.title = "Clique para soltar a bola dessa altura";

    var trailAcc = 0;
    run(bounceCanvas, {
      substeps: 8,
      step: function (dt) {
        var g = +gIn.value, keep = 1 - lossIn.value / 100;
        // as duas linhas de todas as simulações
        ball.v -= g * dt;
        ball.y += ball.v * dt;
        if (ball.y <= 0) {
          ball.y = 0;
          ball.v = -ball.v * Math.sqrt(keep); // perde energia: altura × keep
          if (ball.v < 0.25) { ball.v = 0; rest += dt; }
        }
        var rising = ball.v > 0;
        if (wasRising && !rising && ball.y > 0.05) peaks.push(ball.y);
        wasRising = rising;
        simT += dt;
        trailAcc += dt;
        if (trailAcc > 0.03) { trailAcc = 0; trail.push({ t: simT, y: ball.y }); if (trail.length > 160) trail.shift(); }
        if (rest > 1.2) drop(null, true); // entra caindo do topo, sem corte
      },
      draw: function (ctx, w, h) {
        var ground = h - 26, top = 34, sx = (ground - top) / H;
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);
        // grade de metros
        ctx.strokeStyle = "rgba(0,255,106,0.08)"; ctx.lineWidth = 1;
        for (var m = 0; m <= H; m += 2) {
          var yy = Math.round(ground - m * sx) + 0.5;
          ctx.beginPath(); ctx.moveTo(40, yy); ctx.lineTo(w - 14, yy); ctx.stroke();
          label(ctx, m + " m", 34, yy + 4, "rgba(0,255,106,0.45)", 10, "right");
        }
        // chão
        ctx.fillStyle = C.green2; ctx.fillRect(40, ground, w - 54, 3);
        for (var gx = 44; gx < w - 14; gx += 12) ctx.fillRect(gx, ground + 6, 6, 3);

        var bx = w * 0.62;
        // rastro: altura × tempo, correndo para a esquerda
        var span = 4.8, x0 = 48, x1 = bx;
        trail.forEach(function (p) {
          var age = simT - p.t; if (age > span) return;
          var x = x1 - (age / span) * (x1 - x0);
          ctx.globalAlpha = 1 - age / span;
          px(ctx, x, ground - p.y * sx, 3, C.green);
        });
        ctx.globalAlpha = 1;
        // marcas dos picos
        peaks.slice(-6).forEach(function (pk, i, arr) {
          var y = ground - pk * sx;
          ctx.strokeStyle = "rgba(255,179,71,0.55)"; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(bx + 18, y + 0.5); ctx.lineTo(bx + 70, y + 0.5); ctx.stroke(); ctx.setLineDash([]);
          if (i === arr.length - 1 || i === 0) label(ctx, fmt(pk, 2) + " m", bx + 74, y + 4, C.orange, 10);
        });
        // bola (pixel art)
        var by = ground - ball.y * sx - 9;
        ctx.shadowColor = C.green; ctx.shadowBlur = 18;
        ctx.fillStyle = C.green;
        ctx.fillRect(bx - 6, by - 9, 12, 18); ctx.fillRect(bx - 9, by - 6, 18, 12);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#CFFFE0"; ctx.fillRect(bx - 4, by - 6, 4, 4);
        // vetor velocidade
        if (Math.abs(ball.v) > 0.3) {
          var len = Math.max(-60, Math.min(60, -ball.v * 4));
          ctx.strokeStyle = C.orange; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(bx - 26, by); ctx.lineTo(bx - 26, by + len); ctx.stroke();
          ctx.fillStyle = C.orange;
          ctx.beginPath(); ctx.moveTo(bx - 31, by + len); ctx.lineTo(bx - 21, by + len); ctx.lineTo(bx - 26, by + len + (len > 0 ? 7 : -7)); ctx.fill();
          ctx.lineWidth = 1;
        }
        if (hud) hud.textContent = "y = " + fmt(Math.max(0, Math.min(H, ball.y)), 1) + " m · v = " + fmt(Math.abs(ball.v), 1) + " m/s";
      }
    });
  }

  /* =====================================================================
     SIMULAÇÕES · mundos em coordenadas lógicas (L × 0.5625L)
     ===================================================================== */
  var L = 320, LH = 180;

  function makeParticles(mini) {
    var n = mini ? 46 : 80, ps = [], t = 0;
    var cols = Math.ceil(Math.sqrt(n * 1.8));
    for (var i = 0; i < n; i++) ps.push({ x: 110 + (i % cols) * 9, y: 150 - Math.floor(i / cols) * 9, vx: rand(-5, 5), vy: rand(-5, 5) });
    var temp = 0.1;
    return {
      substeps: 3,
      step: function (dt) {
        t += dt;
        // temperatura sobe e desce num ciclo de ~18 s: sólido → líquido → gás → ...
        temp = 0.5 - 0.5 * Math.cos(t * (Math.PI * 2 / 18));
        var R = 16, R0 = 7.5, i, j, a, b, dx, dy, d2, d, f;
        for (i = 0; i < n; i++) {
          a = ps[i];
          for (j = i + 1; j < n; j++) {
            b = ps[j]; dx = b.x - a.x; dy = b.y - a.y; d2 = dx * dx + dy * dy;
            if (d2 > R * R || d2 < 0.01) continue;
            d = Math.sqrt(d2);
            // perto demais empurra; um pouco longe puxa
            f = d < R0 ? (R0 - d) * 90 : -(d - R0) * 6 * (1 - (d - R0) / (R - R0));
            f /= d;
            a.vx -= dx * f * dt; a.vy -= dy * f * dt; b.vx += dx * f * dt; b.vy += dy * f * dt;
          }
        }
        var target = 4 + temp * 95;
        for (i = 0; i < n; i++) {
          a = ps[i];
          a.vy += 40 * dt; // um pouco de gravidade: o líquido assenta
          var sp = Math.hypot(a.vx, a.vy) + 0.001;
          var k = 1 + (target / sp - 1) * Math.min(1, dt * 2.2); // termostato
          a.vx *= k; a.vy *= k;
          a.vx += rand(-1, 1) * temp * 30 * dt; a.vy += rand(-1, 1) * temp * 30 * dt;
          a.x += a.vx * dt; a.y += a.vy * dt;
          if (a.x < 6) { a.x = 6; a.vx = Math.abs(a.vx); }
          if (a.x > L - 6) { a.x = L - 6; a.vx = -Math.abs(a.vx); }
          if (a.y < 6) { a.y = 6; a.vy = Math.abs(a.vy); }
          if (a.y > LH - 6) { a.y = LH - 6; a.vy = -Math.abs(a.vy); }
        }
      },
      draw: function (ctx, w, h) {
        var s = w / L;
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);
        var size = Math.max(3, Math.round(5 * s));
        ps.forEach(function (p) {
          var sp = Math.hypot(p.vx, p.vy);
          px(ctx, p.x * s, p.y * s, size, lerpColor(sp / 110));
        });
        if (!mini) {
          var st = temp < 0.22 ? "SÓLIDO" : temp < 0.62 ? "LÍQUIDO" : "GÁS";
          var bw = 90 * s;
          ctx.fillStyle = "rgba(0,255,106,0.15)"; ctx.fillRect(w - bw - 14, 16, bw, 6);
          ctx.fillStyle = lerpColor(temp); ctx.fillRect(w - bw - 14, 16, bw * temp, 6);
          label(ctx, "T · " + st, w - 14, 38, lerpColor(temp), 11, "right");
        }
      }
    };
  }

  function makeGas(mini) {
    var n = mini ? 30 : 46, ps = [], t = 0, hits = [], pressure = 0;
    for (var i = 0; i < n; i++) { var ang = rand(0, Math.PI * 2), sp = rand(60, 110); ps.push({ x: rand(20, 180), y: rand(20, 160), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp }); }
    var wallX = 240;
    return {
      substeps: 3,
      step: function (dt) {
        t += dt;
        var prev = wallX;
        wallX = 200 + 90 * (0.5 + 0.5 * Math.sin(t * 0.55)); // pistão
        var wallV = (wallX - prev) / dt, count = 0;
        ps.forEach(function (p) {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < 14) { p.x = 14; p.vx = Math.abs(p.vx); count++; }
          if (p.y < 14) { p.y = 14; p.vy = Math.abs(p.vy); count++; }
          if (p.y > LH - 14) { p.y = LH - 14; p.vy = -Math.abs(p.vy); count++; }
          if (p.x > wallX - 4) { p.x = wallX - 4; p.vx = -Math.abs(p.vx) + Math.min(0, wallV) * 0.5; count++; }
          var sp = Math.hypot(p.vx, p.vy);
          if (sp > 160) { p.vx *= 160 / sp; p.vy *= 160 / sp; }
          if (sp < 50) { p.vx *= 50 / sp; p.vy *= 50 / sp; }
        });
        hits.push([t, count]);
        while (hits.length && hits[0][0] < t - 1) hits.shift();
        var total = 0; hits.forEach(function (h) { total += h[1]; });
        var perimeter = 2 * ((wallX - 14) + (LH - 28));
        pressure += ((total / perimeter) * 1200 - pressure) * Math.min(1, dt * 3);
      },
      draw: function (ctx, w, h) {
        var s = w / L;
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);
        // caixa
        ctx.strokeStyle = C.green2; ctx.lineWidth = 2;
        ctx.strokeRect(10 * s, 10 * s, (wallX - 6) * s, (LH - 20) * s);
        // pistão
        ctx.fillStyle = "#6E7A73"; ctx.fillRect(wallX * s, 10 * s, 8 * s, (LH - 20) * s);
        ctx.fillStyle = "#4A5550"; ctx.fillRect((wallX + 8) * s, (LH / 2 - 4) * s, Math.max(0, (L - 34 - wallX)) * s, 8 * s);
        var size = Math.max(3, Math.round(5 * s));
        ps.forEach(function (p) { px(ctx, p.x * s, p.y * s, size, C.green); });
        if (!mini) {
          var P = Math.round(pressure);
          label(ctx, "P = " + P, w - 14, 32, C.orange, 12, "right");
          var bh = Math.min(1, pressure / 160) * (h - 70);
          ctx.fillStyle = "rgba(255,179,71,0.15)"; ctx.fillRect(w - 26, 42, 10, h - 70);
          ctx.fillStyle = C.orange; ctx.fillRect(w - 26, 42 + (h - 70) - bh, 10, bh);
          label(ctx, "V = " + Math.round((wallX - 14) / 2.76) + "%", 18 * s, h - 16 * s, C.green, 11);
        }
      }
    };
  }

  function makeFall(mini) {
    var ball, trail = [], ghost = [], ghostA = 0, pause = 0, launches = 0;
    var G = 60;
    function launch() {
      var ang = [35, 52, 68, 45][launches % 4] * Math.PI / 180, v0 = [125, 118, 110, 126][launches % 4];
      ball = { x: 22, y: LH - 22, vx: Math.cos(ang) * v0, vy: -Math.sin(ang) * v0, ang: ang, v0: v0 };
      ghost = trail; ghostA = 1; trail = []; launches++;
    }
    launch();
    var acc = 0;
    return {
      substeps: 4,
      step: function (dt) {
        ghostA = Math.max(0, ghostA - dt * 0.9);
        if (pause > 0) { pause -= dt; if (pause <= 0) launch(); return; }
        ball.vy += G * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        acc += dt;
        if (acc > 0.05) { acc = 0; trail.push({ x: ball.x, y: ball.y }); }
        if (ball.y >= LH - 22) { ball.y = LH - 22; pause = 1.1; trail.push({ x: ball.x, y: ball.y }); }
        if (ball.x > L - 8) { pause = 0.6; }
      },
      draw: function (ctx, w, h) {
        var s = w / L;
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);
        // chão
        ctx.fillStyle = C.green2; ctx.fillRect(0, (LH - 16) * s, w, 2);
        for (var gx = 0; gx < w; gx += 12) ctx.fillRect(gx, (LH - 11) * s, 6, 2);
        // trajetória prevista (parábola exata)
        if (!mini) {
          ctx.strokeStyle = "rgba(255,179,71,0.35)"; ctx.setLineDash([3, 5]); ctx.beginPath();
          var vx = Math.cos(ball.ang) * ball.v0, vy = -Math.sin(ball.ang) * ball.v0;
          for (var tt = 0; tt < 6; tt += 0.05) {
            var x = 22 + vx * tt, y = LH - 22 + vy * tt + 0.5 * G * tt * tt;
            if (y > LH - 22) break;
            if (tt === 0) ctx.moveTo(x * s, y * s); else ctx.lineTo(x * s, y * s);
          }
          ctx.stroke(); ctx.setLineDash([]);
        }
        // canhão
        ctx.save(); ctx.translate(22 * s, (LH - 22) * s); ctx.rotate(-ball.ang);
        ctx.fillStyle = "#6E7A73"; ctx.fillRect(-4 * s, -5 * s, 24 * s, 10 * s); ctx.restore();
        // rastro (simulado, passo a passo)
        var dsz = Math.max(2, Math.round(3 * s));
        if (ghostA > 0) ghost.forEach(function (p) { px(ctx, p.x * s, p.y * s, dsz, "rgba(0,255,106," + (0.6 * ghostA).toFixed(3) + ")"); });
        trail.forEach(function (p) { px(ctx, p.x * s, p.y * s, dsz, "rgba(0,255,106,0.6)"); });
        // bola
        ctx.shadowColor = C.green; ctx.shadowBlur = 14;
        px(ctx, ball.x * s, ball.y * s, Math.max(6, Math.round(9 * s)), C.green);
        ctx.shadowBlur = 0;
        if (!mini) {
          label(ctx, "θ = " + Math.round(ball.ang * 180 / Math.PI) + "°", w - 14, 26, C.green, 11, "right");
          label(ctx, "simulado ● vs exato ┄", w - 14, 42, "rgba(255,179,71,0.85)", 10, "right");
        }
      }
    };
  }

  function makeWaves(mini) {
    var N = mini ? 40 : 60, xs = [], vs = [], t = 0;
    var gap = (L - 40) / (N - 1);
    for (var i = 0; i < N; i++) { xs.push(0); vs.push(0); }
    var K = 900, damp = 0.4;
    return {
      substeps: 10,
      step: function (dt) {
        t += dt;
        // só a bolinha 0 vibra (Math.sin); as outras só sentem as vizinhas
        xs[0] = 7 * Math.sin(t * 7);
        for (var i = 1; i < N; i++) {
          var left = xs[i - 1] - xs[i];
          var right = i < N - 1 ? xs[i + 1] - xs[i] : 0;
          var a = K * (left + right) - damp * vs[i];
          if (i > N - 8) a -= (i - (N - 8)) * 3 * vs[i]; // ponta absorve a onda
          vs[i] += a * dt;
        }
        for (var j = 1; j < N; j++) xs[j] += vs[j] * dt;
      },
      draw: function (ctx, w, h) {
        var s = w / L;
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);
        var rowY = mini ? LH * 0.42 : LH * 0.36, graphY = LH * 0.74;
        // molas + bolinhas (deslocamento longitudinal)
        ctx.strokeStyle = "rgba(0,198,83,0.45)"; ctx.lineWidth = 1;
        ctx.beginPath();
        for (var i = 0; i < N; i++) {
          var x = (20 + i * gap + xs[i]) * s;
          if (i === 0) ctx.moveTo(x, rowY * s); else ctx.lineTo(x, rowY * s);
        }
        ctx.stroke();
        var size = Math.max(3, Math.round((mini ? 4 : 5) * s));
        for (var k = 0; k < N; k++) {
          var xk = (20 + k * gap + xs[k]) * s;
          var comp = Math.min(1, Math.abs(xs[k]) / 7);
          px(ctx, xk, rowY * s, size, k === 0 ? C.orange : lerpColor(0.35 + comp * 0.4));
        }
        // gráfico do deslocamento
        ctx.strokeStyle = "rgba(0,255,106,0.12)";
        ctx.beginPath(); ctx.moveTo(20 * s, graphY * s + 0.5); ctx.lineTo((L - 20) * s, graphY * s + 0.5); ctx.stroke();
        ctx.strokeStyle = C.green; ctx.lineWidth = 2; ctx.beginPath();
        for (var g = 0; g < N; g++) {
          var gx = (20 + g * gap) * s, gy = (graphY - xs[g] * 3) * s;
          if (g === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
        }
        ctx.stroke(); ctx.lineWidth = 1;
        if (!mini) {
          label(ctx, "fonte: Math.sin", 20 * s, (rowY - 14) * s, C.orange, 10);
          label(ctx, "deslocamento × posição", (L - 20) * s, (LH - 10) * s, "rgba(0,255,106,0.55)", 10, "right");
        }
      }
    };
  }

  var factories = { particles: makeParticles, gas: makeGas, fall: makeFall, waves: makeWaves };
  $$("[data-tc-sim]").forEach(function (cv) {
    var make = factories[cv.getAttribute("data-tc-sim")];
    if (make) run(cv, make(cv.hasAttribute("data-tc-mini")));
  });
})();
