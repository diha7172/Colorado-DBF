/* Colorado DBF site script. No libraries.
   - mobile menu
   - highlights the current page in the nav
   - hides the home page notice after its date
   - fly-off countdown
   - scroll reveals and count-up numbers
   - airflow lines on the home hero
   - photo lightbox
   - click-to-copy emails on the contact page
   - footer year */
(function () {
  "use strict";

  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  document.documentElement.classList.add("js");

  // mobile menu
  var toggle = document.querySelector(".menu-toggle");
  var mobile = document.getElementById("mobile-menu");
  if (toggle && mobile) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Close" : "Menu";
      mobile.classList.toggle("is-open", open);
    });
  }

  // current page in the nav
  var page = location.pathname.split("/").pop() || "index.html";
  all(".menu a, .mobile-menu a").forEach(function (a) {
    if (a.getAttribute("href") === page) a.setAttribute("aria-current", "page");
  });

  // anything with data-until disappears once that date has passed
  all("[data-until]").forEach(function (el) {
    if (new Date() >= new Date(el.getAttribute("data-until"))) el.hidden = true;
  });

  // fly-off countdown
  all("[data-countdown]").forEach(function (el) {
    var start = new Date(el.getAttribute("data-countdown"));
    var end = new Date(el.getAttribute("data-countdown-end") || start);
    var units = el.querySelector(".countdown__units");
    var label = el.querySelector(".countdown__label");
    var cell = {};
    ["d", "h", "m", "s"].forEach(function (k) { cell[k] = el.querySelector('[data-cd="' + k + '"]'); });
    function two(n) { return n < 10 ? "0" + n : String(n); }
    function tick() {
      var now = new Date();
      var left = start - now;
      if (left <= 0) {
        if (now <= end) { label.textContent = "Fly-off happening now in Tucson"; units.innerHTML = "<span><b>Live</b>Follow along on Instagram</span>"; }
        else { label.textContent = "2027 fly-off"; units.innerHTML = "<span><b>Done</b>See you next season</span>"; }
        return;
      }
      var d = Math.floor(left / 864e5); left -= d * 864e5;
      var h = Math.floor(left / 36e5); left -= h * 36e5;
      var m = Math.floor(left / 6e4); left -= m * 6e4;
      cell.d.textContent = d; cell.h.textContent = two(h); cell.m.textContent = two(m); cell.s.textContent = two(Math.floor(left / 1e3));
      setTimeout(tick, 1000 - (Date.now() % 1000));
    }
    tick();
  });

  // count up numbers when they scroll into view
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (calm) { el.textContent = target; return; }
    var t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 1200);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // scroll reveals
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("seen");
        if (e.target.hasAttribute("data-count")) countUp(e.target);
        else all("[data-count]", e.target).forEach(countUp);
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    all("[data-anim], [data-count]").forEach(function (el) {
      // numbers inside an animated block get counted when the block shows up
      if (el.hasAttribute("data-count") && el.parentElement.closest("[data-anim]")) return;
      io.observe(el);
    });
  } else {
    all("[data-anim]").forEach(function (el) { el.classList.add("seen"); });
  }

  // airflow over the home hero. it's a potential flow doublet plus a bit of
  // circulation, so the lines bend round an invisible wing like a lifting airfoil
  var flow = document.querySelector(".hero__flow");
  if (flow && !calm && flow.getContext) {
    var ctx = flow.getContext("2d");
    var W = 0, H = 0, parts = [], raf = 0, last = 0, inView = true;
    // the lines are faint, so 30 frames a second looks the same as 60 and
    // costs half as much. each frame moves them two steps to keep the speed
    var STEP = 1000 / 30, FADE = 1 - Math.pow(1 - 0.08, 2), SHADES = 12;
    var resize = function () {
      var r = flow.parentElement.getBoundingClientRect();
      W = flow.width = Math.floor(r.width);
      H = flow.height = Math.floor(r.height);
    };
    var field = function (x, y, now) {
      var cx = W * 0.68, cy = H * 0.42, rad = Math.min(W, H) * 0.2;
      var dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy, d = Math.sqrt(d2) || 1;
      var vx = 1, vy = 0;
      if (d < rad * 3) {
        var k = (rad * rad) / d2;
        vx += -k * (dx * dx - dy * dy) / d2;
        vy += -k * (2 * dx * dy) / d2;
        var g = (rad * 0.9) / d;
        vx += -g * dy / d * 0.35;
        vy += g * dx / d * 0.35;
      }
      vy += Math.sin(y * 0.01 + now / 4000) * 0.1;
      return [vx, vy];
    };
    var spawn = function (p, anywhere) {
      p.x = anywhere ? Math.random() * W : -10;
      p.y = Math.random() * H;
      p.life = 0; p.max = 160 + Math.random() * 220; p.speed = 1.1 + Math.random() * 1.4;
    };
    var start = function () {
      resize();
      parts = [];
      for (var i = 0; i < 120; i++) { var p = {}; spawn(p, true); parts.push(p); }
    };
    // one path per shade instead of one per line, so a frame is a dozen
    // strokes rather than 120
    var paths = [], styles = [];
    for (var s = 0; s < SHADES; s++) styles.push("rgba(226,211,164," + ((s + 0.5) / SHADES * 0.5).toFixed(3) + ")");
    var draw = function (now) {
      raf = requestAnimationFrame(draw);
      if (now - last < STEP - 2) return;
      last = now;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0," + FADE.toFixed(3) + ")";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.lineWidth = 1;
      for (var s = 0; s < SHADES; s++) paths[s] = [];
      parts.forEach(function (p) {
        for (var n = 0; n < 2; n++) {
          var v = field(p.x, p.y, now), px = p.x, py = p.y;
          p.x += v[0] * p.speed; p.y += v[1] * p.speed; p.life++;
          var shade = Math.floor(Math.sin(Math.min(1, p.life / p.max) * Math.PI) * SHADES);
          if (shade > 0) paths[Math.min(SHADES - 1, shade)].push(px, py, p.x, p.y);
          if (p.x > W + 10 || p.y < -10 || p.y > H + 10 || p.life > p.max) { spawn(p, false); break; }
        }
      });
      for (s = 1; s < SHADES; s++) {
        var q = paths[s];
        if (!q.length) continue;
        ctx.strokeStyle = styles[s];
        ctx.beginPath();
        for (var i = 0; i < q.length; i += 4) { ctx.moveTo(q[i], q[i + 1]); ctx.lineTo(q[i + 2], q[i + 3]); }
        ctx.stroke();
      }
    };
    var stop = function () { cancelAnimationFrame(raf); raf = 0; };
    var go = function () { if (!raf && inView && !document.hidden) raf = requestAnimationFrame(draw); };
    start(); go();
    // phones fire resize when the address bar slides in and out while
    // scrolling, so only start over when the width really changes
    var t, wide = W;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var r = flow.parentElement.getBoundingClientRect();
        if (Math.floor(r.width) === wide && Math.abs(Math.floor(r.height) - H) < 120) return;
        stop(); start(); wide = W; go();
      }, 200);
    });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else go(); });
    // stop drawing once the hero is off screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { inView = e[e.length - 1].isIntersecting; if (inView) go(); else stop(); }).observe(flow);
    }
  }

  // lightbox for any link with class "zoom"
  var zooms = all("a.zoom");
  if (zooms.length && window.HTMLDialogElement) {
    var box = document.createElement("dialog");
    box.className = "lightbox";
    box.innerHTML = '<button type="button">Close</button><img alt=""><p></p>';
    document.body.appendChild(box);
    var big = box.querySelector("img"), cap = box.querySelector("p");
    box.querySelector("button").addEventListener("click", function () { box.close(); });
    box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
    zooms.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var img = a.querySelector("img");
        var fig = a.closest("figure");
        var text = fig && fig.querySelector("figcaption") ? fig.querySelector("figcaption").textContent : (img ? img.alt : "");
        big.src = a.getAttribute("href");
        big.alt = img ? img.alt : "";
        cap.textContent = text;
        box.showModal();
      });
    });
  }

  // click an address on the contact page to copy it
  all("[data-copy]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      if (!navigator.clipboard) return;
      e.preventDefault();
      navigator.clipboard.writeText(el.getAttribute("data-copy")).then(function () {
        var t = document.querySelector(".toast");
        if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
        t.textContent = "Copied " + el.getAttribute("data-copy");
        t.classList.add("is-on");
        clearTimeout(t.timer);
        t.timer = setTimeout(function () { t.classList.remove("is-on"); }, 1800);
      });
    });
  });

  all("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
