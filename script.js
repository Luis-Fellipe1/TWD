// ============================================================
// The Walking Dead — interações e horda de zumbis no fundo
// ============================================================
(function () {
  "use strict";

  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // -----------------------------------------------------------
  // 1) Revelação de elementos ao rolar (cascata suave)
  // -----------------------------------------------------------
  (function reveal() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) {
        el.classList.add("visible");
      });
      return;
    }
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    els.forEach(function (el, i) {
      el.style.transitionDelay = (i % 6) * 60 + "ms";
      observer.observe(el);
    });
  })();

  // -----------------------------------------------------------
  // 2) Menu que encolhe ao rolar
  // -----------------------------------------------------------
  (function topbar() {
    var bar = document.querySelector(".topbar");
    if (!bar) return;
    var onScroll = function () {
      bar.classList.toggle("scrolled", window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  })();

  // -----------------------------------------------------------
  // 3) Brilho que segue o cursor + spotlight em cards/fichas
  // -----------------------------------------------------------
  (function pointerFx() {
    var glow = document.querySelector(".cursor-glow");
    var spotlightEls = document.querySelectorAll(".card, .spec");
    var tiltCards = document.querySelectorAll(".card");
    var magnets = document.querySelectorAll(".btn");

    if (glow) {
      window.addEventListener(
        "mousemove",
        function (e) {
          glow.style.transform =
            "translate3d(" + e.clientX + "px," + e.clientY + "px,0)";
        },
        { passive: true }
      );
    }

    // Spotlight interno (posição relativa do mouse dentro do elemento)
    spotlightEls.forEach(function (el) {
      el.addEventListener(
        "mousemove",
        function (e) {
          var r = el.getBoundingClientRect();
          el.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
          el.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
        },
        { passive: true }
      );
    });

    // Tilt 3D nos cards do elenco
    if (!reduceMotion) {
      tiltCards.forEach(function (card) {
        card.addEventListener(
          "mousemove",
          function (e) {
            var r = card.getBoundingClientRect();
            var px = (e.clientX - r.left) / r.width - 0.5;
            var py = (e.clientY - r.top) / r.height - 0.5;
            card.style.transform =
              "translateY(-8px) rotateX(" +
              (-py * 9).toFixed(2) +
              "deg) rotateY(" +
              (px * 11).toFixed(2) +
              "deg)";
          },
          { passive: true }
        );
        card.addEventListener("mouseleave", function () {
          card.style.transform = "";
        });
      });

      // Tilt 3D na capa oficial
      var poster = document.querySelector(".hero-poster");
      if (poster) {
        poster.addEventListener(
          "mousemove",
          function (e) {
            var r = poster.getBoundingClientRect();
            var px = (e.clientX - r.left) / r.width - 0.5;
            var py = (e.clientY - r.top) / r.height - 0.5;
            poster.style.transform =
              "perspective(1000px) rotateX(" +
              (-py * 8).toFixed(2) +
              "deg) rotateY(" +
              (px * 10).toFixed(2) +
              "deg) translateY(-6px)";
          },
          { passive: true }
        );
        poster.addEventListener("mouseleave", function () {
          poster.style.transform = "";
        });
      }

      // Efeito magnético nos botões
      magnets.forEach(function (btn) {
        btn.addEventListener(
          "mousemove",
          function (e) {
            var r = btn.getBoundingClientRect();
            var mx = e.clientX - r.left - r.width / 2;
            var my = e.clientY - r.top - r.height / 2;
            btn.style.transform =
              "translate(" + mx * 0.25 + "px," + (my * 0.25 - 2) + "px)";
          },
          { passive: true }
        );
        btn.addEventListener("mouseleave", function () {
          btn.style.transform = "";
        });
      });
    }
  })();

  // -----------------------------------------------------------
  // 4) Horda de zumbis arrastando os pés pelo fundo (canvas)
  // -----------------------------------------------------------
  (function horde() {
    var canvas = document.querySelector(".horde");
    if (!canvas || reduceMotion) return;

    var ctx = canvas.getContext("2d");
    var W = 0,
      H = 0,
      dpr = Math.min(window.devicePixelRatio || 1, 2);
    var walkers = [];
    var mouse = { x: -9999, active: false };

    function rand(a, b) {
      return a + Math.random() * (b - a);
    }

    function makeWalker() {
      var y = rand(H * 0.32, H * 0.94);
      // mais para baixo = mais perto = maior e mais opaco
      var depth = (y - H * 0.32) / (H * 0.62 || 1); // 0 (longe) -> 1 (perto)
      var scale = 0.55 + depth * 1.15;
      return {
        x: rand(-80, W + 80),
        y: y,
        scale: scale,
        vx: rand(-0.25, 0.25),
        baseDir: Math.random() < 0.5 ? -1 : 1,
        maxv: 0.5 + depth * 0.5,
        dir: 1,
        phase: rand(0, Math.PI * 2),
        cycleSpeed: rand(0.7, 1.3),
        alpha: 0.05 + depth * 0.12,
      };
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(9, Math.min(20, Math.round(W / 130)));
      walkers = [];
      for (var i = 0; i < count; i++) walkers.push(makeWalker());
    }

    function drawWalker(wk, t) {
      var cycle = t * 0.005 * wk.cycleSpeed + wk.phase;
      var sway = Math.sin(cycle) * 0.09;
      var legSwing = Math.sin(cycle);
      var armReach = 0.5 + Math.sin(cycle * 0.5) * 0.12;

      ctx.save();
      ctx.translate(wk.x, wk.y);
      ctx.scale(wk.dir * wk.scale, wk.scale);
      ctx.rotate(sway);

      ctx.strokeStyle = "rgba(150, 170, 90, " + wk.alpha + ")";
      ctx.fillStyle = "rgba(150, 170, 90, " + wk.alpha + ")";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Pernas (arrastando os pés)
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-5 + legSwing * 9, 26);
      ctx.lineTo(-7 + legSwing * 13, 50);
      ctx.moveTo(0, 0);
      ctx.lineTo(6 - legSwing * 9, 26);
      ctx.lineTo(8 - legSwing * 13, 50);
      ctx.stroke();

      // Tronco curvado para frente
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(4, -30);
      ctx.stroke();

      // Braços erguidos para frente (clássico do zumbi)
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(4, -28);
      ctx.lineTo(20, -26 + armReach * 8);
      ctx.lineTo(35, -22 + armReach * 14);
      ctx.moveTo(4, -25);
      ctx.lineTo(18, -20 + armReach * 10);
      ctx.lineTo(33, -14 + armReach * 16);
      ctx.stroke();

      // Cabeça pendendo
      ctx.beginPath();
      ctx.arc(6, -39, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    var infl = 320;
    function frame(t) {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < walkers.length; i++) {
        var wk = walkers[i];

        // deriva base contínua
        wk.vx += wk.baseDir * 0.004;

        // atração: zumbis próximos arrastam-se em direção ao cursor
        if (mouse.active) {
          var d = mouse.x - wk.x;
          var ad = Math.abs(d);
          if (ad < infl) {
            wk.vx += (d < 0 ? -1 : 1) * 0.06 * (1 - ad / infl);
          }
        }

        wk.vx *= 0.95; // atrito
        if (wk.vx > wk.maxv) wk.vx = wk.maxv;
        if (wk.vx < -wk.maxv) wk.vx = -wk.maxv;

        wk.x += wk.vx;
        wk.dir = wk.vx >= 0 ? 1 : -1;

        // envolve as bordas
        if (wk.x < -80) wk.x = W + 80;
        else if (wk.x > W + 80) wk.x = -80;

        drawWalker(wk, t);
      }
      requestAnimationFrame(frame);
    }

    window.addEventListener(
      "mousemove",
      function (e) {
        mouse.x = e.clientX;
        mouse.active = true;
      },
      { passive: true }
    );
    window.addEventListener("mouseout", function () {
      mouse.active = false;
    });

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 200);
    });

    resize();
    requestAnimationFrame(frame);
  })();
})();
