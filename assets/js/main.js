/* Colorado DBF site script. No libraries.
   - mobile menu
   - highlights the current page in the nav, and the current section in the
     "on this page" links
   - hides the home page notice after its date
   - fly-off countdown
   - scroll reveals and count-up numbers
   - airflow lines on the home hero
   - photo lightbox with next and previous
   - click-to-copy emails on the contact page
   - privacy notice on the first visit
   - footer year */
(function () {
  "use strict";

  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  document.documentElement.classList.add("js");

  // mobile menu. it's fixed to the screen, so it has to start wherever the
  // bottom of the nav bar is right now (lower down if the notice bar is showing)
  var toggle = document.querySelector(".menu-toggle");
  var mobile = document.getElementById("mobile-menu");
  if (toggle && mobile) {
    var setMenu = function (open) {
      if (open) mobile.style.setProperty("--menu-top", Math.max(0, document.querySelector(".nav").getBoundingClientRect().bottom) + "px");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Close" : "Menu";
      mobile.classList.toggle("is-open", open);
      document.documentElement.classList.toggle("menu-open", open);
      // the page behind the menu shouldn't get keyboard focus
      all("main, .footer, .notice, .privacy-pop").forEach(function (el) { el.inert = open; });
    };
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mobile.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
    });
    mobile.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    window.matchMedia("(min-width: 981px)").addEventListener("change", function (e) { if (e.matches) setMenu(false); });
  }

  // current page in the nav
  var page = location.pathname.split("/").pop() || "index.html";
  all(".menu a, .mobile-menu a").forEach(function (a) {
    if (a.getAttribute("href") === page) a.setAttribute("aria-current", "page");
  });

  // "on this page" links: mark the last section whose top has passed the bar
  var jump = document.querySelector(".jump");
  if (jump) {
    var links = all("a", jump), row = jump.querySelector(".wrap"), current = null, queued = false;
    var spots = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    var mark = function () {
      queued = false;
      var line = jump.getBoundingClientRect().bottom + 40, on = null;
      spots.forEach(function (el, i) { if (el && el.getBoundingClientRect().top <= line) on = links[i]; });
      if (on === current) return;
      if (current) current.removeAttribute("aria-current");
      current = on;
      if (!on) return;
      on.setAttribute("aria-current", "true");
      // on phones the row scrolls sideways, so keep the marked link in view
      row.scrollTo({ left: on.offsetLeft - row.offsetLeft - 40, behavior: calm ? "auto" : "smooth" });
    };
    var ask = function () { if (!queued) { queued = true; requestAnimationFrame(mark); } };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    mark();
  }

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

  // lightbox for any link with class "zoom". the arrow keys or the buttons go
  // through the other photos on the page
  var zooms = all("a.zoom");
  if (zooms.length && window.HTMLDialogElement) {
    var box = document.createElement("dialog"), at = 0, many = zooms.length > 1;
    box.className = "lightbox";
    box.setAttribute("aria-label", "Photo");
    box.innerHTML = '<button type="button" data-do="close">Close</button><img alt=""><p class="lightbox__caption"></p>' +
      (many ? '<p class="lightbox__count" aria-live="polite"></p><button type="button" class="lightbox__step lightbox__step--prev" data-do="-1">Previous</button><button type="button" class="lightbox__step lightbox__step--next" data-do="1">Next</button>' : "");
    document.body.appendChild(box);
    var big = box.querySelector("img"), cap = box.querySelector(".lightbox__caption"), count = box.querySelector(".lightbox__count");
    var showPhoto = function (i) {
      at = (i + zooms.length) % zooms.length;
      var a = zooms[at], img = a.querySelector("img"), fig = a.closest("figure");
      var text = fig && fig.querySelector("figcaption") ? fig.querySelector("figcaption").textContent : (img ? img.alt : "");
      big.src = a.getAttribute("href");
      big.alt = img ? img.alt : "";
      cap.textContent = text;
      if (count) count.textContent = (at + 1) + " of " + zooms.length;
    };
    box.addEventListener("click", function (e) {
      var what = e.target.getAttribute("data-do");
      if (e.target === box || what === "close") box.close();
      else if (what) showPhoto(at + Number(what));
    });
    box.addEventListener("keydown", function (e) {
      if (many && e.key === "ArrowRight") showPhoto(at + 1);
      if (many && e.key === "ArrowLeft") showPhoto(at - 1);
    });
    zooms.forEach(function (a, i) {
      a.addEventListener("click", function (e) { e.preventDefault(); showPhoto(i); box.showModal(); });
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

  // privacy notice, shown until someone closes it. it only tells people what
  // the site does, it isn't asking for consent. closing it saves one setting in
  // the browser so it stays closed, and privacy.html mentions that setting
  var policy = document.querySelector('.footer__bottom a[href$="privacy.html"]');
  var closed = false;
  try { closed = localStorage.getItem("privacy-notice") === "closed"; } catch (e) { /* storage is blocked */ }
  if (policy && !closed && page !== "privacy.html") {
    var tip = document.createElement("section");
    tip.className = "privacy-pop";
    tip.setAttribute("aria-label", "Privacy notice");
    tip.innerHTML = '<p>This website does not use cookies. Read our <a>Privacy Policy</a>.</p><button class="btn btn--small" type="button">OK</button>';
    tip.querySelector("a").href = policy.getAttribute("href");
    tip.querySelector("button").addEventListener("click", function () {
      try { localStorage.setItem("privacy-notice", "closed"); } catch (e) { /* it'll show again next page */ }
      tip.remove();
    });
    // near the top of the page so keyboard and screen reader users reach it first
    document.body.insertBefore(tip, document.querySelector(".nav"));
  }

  all("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
