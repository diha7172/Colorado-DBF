/* Colorado DBF home page motion. Only index.html loads this.
   Uses GSAP, ScrollTrigger and SplitText from assets/js/vendor.
   - the hero headline comes in letter by letter
   - the hero photo drifts a little as you scroll away
   - the subteam section locks in place and the 3D plane turns to show
     which part each subteam works on

   The plane is drawn by hand on a 2D canvas, there's no 3D library. It's a
   generic DBF style plane, NOT the real design for this season.

   On phones the section doesn't lock, the plane just turns as you scroll.
   With reduced motion on, the plane is a still drawing and nothing moves. */
(function () {
  "use strict";

  /* ---------- the plane ----------
     x points out the nose, y out the wing, z up. Units are roughly inches. */
  function makePlane(canvas) {
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, unit = 1, fit = 64;
    var GOLD = [207, 184, 124], LINE = [176, 173, 164], DARK = [17, 17, 19], LIT = [46, 46, 51];

    // everything the scroll timeline is allowed to change
    var state = {
      yaw: -38, pitch: 24, roll: 0, zoom: 1, cx: -4, cz: 0,
      wing: 0, tail: 0, prop: 0, body: 0, bay: 0, guts: 0,   // 0 grey, 1 gold
      skin: 1,      // how solid the covering is
      explode: 0,   // parts pulled apart
      drop: 0,      // payload lowered out of the belly
      air: 0,       // airflow lines
      banner: 0
    };

    var items = [];
    // where each part goes when the plane comes apart
    var apart = {
      wingL: [0, -7, 9], wingR: [0, 7, 9], tailH: [-9, 0, 0], tailV: [-9, 0, 7],
      prop: [9, 0, 0], gear: [8, 0, -10], bay: [-3, 0, -7], body: [0, 0, 0], guts: [0, 0, 0]
    };

    // edges says which sides of the face get a line drawn on them
    // inside is a point inside the part, used to work out which way the face points
    function face(group, tone, pts, edges, skin, inside) {
      var out = 0;
      if (inside) {
        var a = pts[0], b = pts[1], c = pts[2], d = pts[3];
        var u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
        var n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        for (var i = 0; i < 3; i++) out += n[i] * ((a[i] + b[i] + c[i] + d[i]) / 4 - inside[i]);
        out = out > 0 ? 1 : -1;
      }
      items.push({ g: group, t: tone, p: pts, e: edges, skin: !!skin, out: out });
    }
    function box(group, tone, x0, x1, y0, y1, z0, z1) {
      var a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y1, z0], d = [x0, y1, z0];
      var e = [x0, y0, z1], f = [x1, y0, z1], g = [x1, y1, z1], h = [x0, y1, z1], all4 = [1, 1, 1, 1];
      [[a, b, c, d], [e, f, g, h], [a, b, f, e], [d, c, g, h], [a, d, h, e], [b, c, g, f]].forEach(function (q) { face(group, tone, q, all4); });
    }

    // flat bottomed airfoil, [distance back, height] as a fraction of the chord
    var FOIL = [[1, 0], [0.5, 0], [0.06, 0], [0, 0.025], [0.05, 0.065], [0.15, 0.1], [0.3, 0.118], [0.5, 0.102], [0.75, 0.058], [1, 0.006]];
    function surface(group, tone, le, chord, z, stations, thick, upright) {
      function at(k, s) {
        var x = le(s) - FOIL[k][0] * chord(s), h = FOIL[k][1] * chord(s) * thick;
        return upright ? [x, h - 0.05 * chord(s) * thick, z + s] : [x, s, z + h];
      }
      // lines on the ribs, leading edge, spar and trailing edge
      function line(k) { return k === 0 || k === 3 || k === 6 || k === 9 ? 1 : 0; }
      for (var i = 0; i < stations.length - 1; i++) {
        var m = (stations[i] + stations[i + 1]) / 2, mid = 0.055 * chord(m) * thick, mx = le(m) - 0.35 * chord(m);
        var inside = upright ? [mx, mid - 0.05 * chord(m) * thick, z + m] : [mx, m, z + mid];
        for (var k = 0; k < FOIL.length - 1; k++) {
          face(group, tone, [at(k, stations[i]), at(k + 1, stations[i]), at(k + 1, stations[i + 1]), at(k, stations[i + 1])], [1, line(k + 1), 1, line(k)], true, inside);
        }
      }
      // close off both ends
      [stations[0], stations[stations.length - 1]].forEach(function (s) {
        face(group, tone, FOIL.map(function (f, k) { return at(k, s); }), FOIL.map(function () { return 1; }), true);
      });
    }
    function chordIs(root, tip, span, from) { return function (s) { var a = Math.abs(s); return a <= from ? root : root + (tip - root) * (a - from) / (span - from); }; }

    var ribs = [0, 3.5, 7, 10.5, 14, 17.5, 21, 24.5, 28, 30.5];
    var wingChord = chordIs(10, 7.6, 30.5, 21), wingLE = function (s) { return 5.2 - (10 - wingChord(s)) * 0.35; };
    surface("wingR", "wing", wingLE, wingChord, 3.1, ribs, 1, false);
    surface("wingL", "wing", wingLE, wingChord, 3.1, ribs.map(function (r) { return -r; }), 1, false);
    var tailChord = chordIs(6, 4.4, 11, 0), tailLE = function (s) { return -21 - (6 - tailChord(s)) * 0.7; };
    surface("tailH", "tail", tailLE, tailChord, 0.7, [-11, -7.4, -3.7, 0, 3.7, 7.4, 11], 0.5, false);
    surface("tailV", "tail", function (s) { return -20 - s * 0.42; }, function (s) { return 7 - s * 0.24; }, 1, [0, 3, 6, 9.4], 0.5, true);

    // fuselage: chamfered box sections joined up. [x, half width, half height, centre height]
    var sections = [[14.5, 1.5, 1.6, 0.2], [12, 2.3, 2.5, 0.2], [6, 2.8, 3.1, 0], [0, 2.8, 3.1, 0], [-7, 2.7, 3, 0.1], [-13, 1.9, 2.1, 0.5], [-20, 1.1, 1.2, 0.8], [-27, 0.6, 0.8, 1]];
    function ring(s) {
      var w = s[1], h = s[2], c = Math.min(w, h) * 0.42;
      return [[w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c], [-w + c, -h], [w - c, -h]].map(function (q) { return [s[0], q[0], q[1] + s[3]]; });
    }
    for (var s = 0; s < sections.length - 1; s++) {
      var r0 = ring(sections[s]), r1 = ring(sections[s + 1]);
      for (var k = 0; k < 8; k++) { var n = (k + 1) % 8; face("body", "body", [r0[k], r0[n], r1[n], r1[k]], [1, 1, 1, 1], true, [(sections[s][0] + sections[s + 1][0]) / 2, 0, (sections[s][3] + sections[s + 1][3]) / 2]); }
    }
    [sections[0], sections[sections.length - 1]].forEach(function (end) { face("body", "body", ring(end), [1, 1, 1, 1, 1, 1, 1, 1], true); });

    // landing gear
    [-1, 1].forEach(function (side) {
      face("gear", "gear", [[3.4, side * 2.4, -2.8], [2, side * 2.4, -2.8], [3.4, side * 8, -8.4], [4.4, side * 8, -8.4]], [1, 1, 1, 1]);
      var rim = [];
      for (var i = 0; i < 16; i++) rim.push([3.9 + Math.cos(i / 8 * Math.PI) * 1.9, side * 8.4, -8.6 + Math.sin(i / 8 * Math.PI) * 1.9]);
      face("gear", "gear", rim, rim.map(function () { return 1; }));
    });

    box("bay", "bay", -4.4, 4.2, -1.9, 1.9, -2.7, 0.2);          // payload
    box("guts", "guts", 6.4, 11.6, -1.4, 1.4, -1.5, 0.5);        // battery
    box("guts", "guts", 12.2, 13.6, -0.9, 0.9, -0.5, 0.6);       // speed controller
    box("guts", "guts", -1.4, 1.6, -1.1, 1.1, 1, 1.9);           // receiver
    box("guts", "guts", -9.4, -6.4, -1, 1, -0.6, 0.4);           // data logger
    [-1, 1].forEach(function (side) { box("guts", "guts", -1.6, 0.2, side * 17.5 - 0.7, side * 17.5 + 0.7, 3.3, 3.95); }); // aileron servos
    var wires = [
      [[12.2, 0, 0], [11.6, 0, 0]], [[6.4, 0, 0], [4, 0, 1.4], [1.6, 0, 1.4]], [[-1.4, 0, 1.4], [-5, 0, 0.8], [-6.4, 0, 0.2]],
      [[-9.4, 0, 0], [-15, 0, 0.6], [-22, 0, 1]], [[0, 1.1, 1.6], [-0.6, 4, 3.5], [-0.6, 16.8, 3.6]], [[0, -1.1, 1.6], [-0.6, -4, 3.5], [-0.6, -16.8, 3.6]]
    ];
    // centre of each part, for the dashed lines in the exploded view
    var middles = { wingL: [0, -12, 3.6], wingR: [0, 12, 3.6], tailH: [-24, 0, 0.7], tailV: [-24, 0, 4], prop: [15, 0, 0.2], bay: [0, 0, -1.2], gear: [2.7, 0, -2.8] };

    /* ---------- drawing ---------- */
    var cam = {};
    function aim() {
      var d = Math.PI / 180;
      cam.cr = Math.cos(state.roll * d); cam.sr = Math.sin(state.roll * d);
      cam.cy = Math.cos(state.yaw * d); cam.sy = Math.sin(state.yaw * d);
      cam.cp = Math.cos(state.pitch * d); cam.sp = Math.sin(state.pitch * d);
      cam.k = unit * state.zoom;
    }
    // 3D point to [screen x, screen y, depth]. bigger depth is closer
    function project(p, o) {
      var x = p[0] + (o ? o[0] : 0), y = p[1] + (o ? o[1] : 0), z = p[2] + (o ? o[2] : 0);
      var y1 = y * cam.cr - z * cam.sr, z1 = y * cam.sr + z * cam.cr;
      x -= state.cx; z1 -= state.cz;
      var X = x * cam.cy - y1 * cam.sy, Y = x * cam.sy + y1 * cam.cy;
      var near = -Y * cam.cp + z1 * cam.sp, f = 190 / (190 - near) * cam.k;
      return [W / 2 + X * f, H / 2 - (z1 * cam.cp + Y * cam.sp) * f, near];
    }
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function rgba(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + a.toFixed(3) + ")"; }
    function offset(group) {
      var a = apart[group], e = state.explode, o = [a[0] * e, a[1] * e, a[2] * e];
      if (group === "bay") o[2] -= state.drop * 6.5;
      return o;
    }

    function drawFace(q) {
      var it = q.it, tone = state[it.t] || 0, p = q.p, i;
      // cheap light: which way the face points on screen
      var ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], bx = p[p.length - 1][0] - p[0][0], by = p[p.length - 1][1] - p[0][1];
      var area = Math.abs(ax * by - ay * bx), size = Math.sqrt((ax * ax + ay * ay) * (bx * bx + by * by)) || 1;
      var solid = it.skin ? state.skin : (it.t === "guts" ? Math.max(state.guts, 1 - state.skin) : 1);
      if (solid < 0.02 && it.t === "guts") return;
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      for (i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath();
      ctx.fillStyle = rgba(mix(mix(DARK, LIT, area / size), GOLD, tone * 0.22), solid * 0.96);
      ctx.fill();
      ctx.strokeStyle = rgba(mix(LINE, GOLD, tone), (0.34 + tone * 0.56) * (it.skin ? 0.35 + 0.65 * solid : solid));
      ctx.lineWidth = 0.9 + tone * 0.35;
      ctx.beginPath();
      for (i = 0; i < p.length; i++) if (it.e[i]) { var b = p[(i + 1) % p.length]; ctx.moveTo(p[i][0], p[i][1]); ctx.lineTo(b[0], b[1]); }
      ctx.stroke();
    }

    function path(pts, o) {
      ctx.beginPath();
      pts.forEach(function (p, i) { var q = project(p, o); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.stroke();
    }

    var WORDS = "COLORADO DBF";
    function bannerAt(u, v, time) { return [-86 + u * 46, Math.sin(u * 7 + time * 2.4) * 1.3 * (1 - u * 0.7), -4.6 + v * 10]; }
    function drawBanner(time) {
      var a = state.banner, i, q;
      ctx.strokeStyle = rgba(LINE, 0.6 * a); ctx.lineWidth = 1;
      path([[-27, 0, 1], bannerAt(1, 0.5, time)]);
      ctx.beginPath();
      for (i = 0; i <= 24; i++) { q = project(bannerAt(i / 24, 1, time)); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
      for (i = 24; i >= 0; i--) { q = project(bannerAt(i / 24, 0, time)); ctx.lineTo(q[0], q[1]); }
      ctx.closePath();
      ctx.fillStyle = rgba(GOLD, a); ctx.fill();
      // each letter gets tilted to match the bit of banner it sits on
      ctx.save();
      ctx.fillStyle = rgba([20, 20, 20], a);
      ctx.font = "800 7px Archivo, 'Arial Narrow', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var dpr = canvas.width / W, full = ctx.measureText(WORDS).width, squash = 46 * 0.88 / full, done = 0;
      for (i = 0; i < WORDS.length; i++) {
        var wide = ctx.measureText(WORDS.charAt(i)).width, u = 0.06 + (done + wide / 2) / full * 0.88;
        done += wide;
        var c = project(bannerAt(u, 0.48, time)), r = project(bannerAt(u + 0.02, 0.48, time)), t = project(bannerAt(u, 0.58, time));
        ctx.setTransform((r[0] - c[0]) / 0.92 * squash * dpr, (r[1] - c[1]) / 0.92 * squash * dpr, (c[0] - t[0]) * dpr, (c[1] - t[1]) * dpr, c[0] * dpr, c[1] * dpr);
        ctx.fillText(WORDS.charAt(i), 0, 0);
      }
      ctx.restore();
    }

    var streams = [];
    [-26, -19, -12, -5, 5, 12, 19, 26].forEach(function (y, i) { streams.push([y, 5.4, i * 1.7]); streams.push([y, 1.2, i * 2.3 + 1]); });

    function draw(time) {
      if (!W) return;
      aim();
      ctx.clearRect(0, 0, W, H);
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      var queue = [], off = {};
      Object.keys(apart).forEach(function (g) { off[g] = offset(g); });

      items.forEach(function (it) {
        var o = off[it.g], p = it.p.map(function (v) { return project(v, o); }), z = 0;
        if (it.out && state.skin > 0.9) {
          // facing away from us and the covering is solid, so skip it
          var turn = (p[2][0] - p[0][0]) * (p[3][1] - p[1][1]) - (p[2][1] - p[0][1]) * (p[3][0] - p[1][0]);
          if (turn * it.out > 0) return;
        }
        p.forEach(function (v) { z += v[2]; });
        queue.push({ z: z / p.length, it: it, p: p });
      });

      // the prop, two twisted blades and a spinner
      var spin = time * (3 + state.prop * 5 + state.air * 12);
      [0, Math.PI].forEach(function (half) {
        var c = Math.cos(spin + half), s = Math.sin(spin + half);
        var pts = [[0.35, 0.5, 0], [0.5, 3.4, 0.75], [0.15, 7.2, 0.3], [-0.15, 7.2, -0.3], [-0.5, 3.4, -0.75], [-0.35, 0.5, 0]].map(function (v) {
          return project([16 + v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c + 0.2], off.prop);
        });
        queue.push({ z: pts[1][2], it: { t: "prop", e: [1, 1, 1, 1, 1, 0] }, p: pts });
      });
      for (var i = 0; i < 8; i++) {
        var a0 = i / 4 * Math.PI, a1 = (i + 1) / 4 * Math.PI;
        var cone = [[14.6, Math.cos(a0) * 1.2, Math.sin(a0) * 1.2 + 0.2], [14.6, Math.cos(a1) * 1.2, Math.sin(a1) * 1.2 + 0.2], [17.6, 0, 0.2]].map(function (v) { return project(v, off.prop); });
        queue.push({ z: (cone[0][2] + cone[1][2] + cone[2][2]) / 3, it: { t: "prop", e: [1, 1, 1] }, p: cone });
      }

      // airflow: bends up over the wing and gets pushed down behind it
      if (state.air > 0.02) streams.forEach(function (st) {
        var last = null;
        for (var x = 28; x >= -38; x -= 2) {
          var top = st[1] > 3, lift = Math.exp(-Math.pow((x - 1) / 8, 2)) * (top ? 2.4 : -0.8), wash = x < -4 ? (x + 4) * 0.07 : 0;
          var now = project([x, st[0], st[1] + lift + wash]);
          if (last) queue.push({ z: (now[2] + last[2]) / 2, seg: [last, now], a: (0.12 + 0.75 * Math.pow(Math.max(0, Math.sin(x * 0.16 + time * 5 + st[2])), 3)) * Math.min(1, (28 - x) / 12, (x + 38) / 14) });
          last = now;
        }
      });

      if (state.explode > 0.02) {
        ctx.save(); ctx.setLineDash([3, 5]); ctx.lineWidth = 1; ctx.strokeStyle = rgba(GOLD, 0.6 * state.explode);
        Object.keys(middles).forEach(function (g) { var m = middles[g], o = off[g]; path([m, [m[0] + o[0], m[1] + o[1], m[2] + o[2]]]); });
        ctx.restore();
      }

      queue.sort(function (a, b) { return a.z - b.z; });
      queue.forEach(function (q) {
        if (q.it) { drawFace(q); return; }
        ctx.strokeStyle = rgba(GOLD, q.a * state.air); ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(q.seg[0][0], q.seg[0][1]); ctx.lineTo(q.seg[1][0], q.seg[1][1]); ctx.stroke();
      });

      if (state.guts > 0.02) { ctx.strokeStyle = rgba(GOLD, 0.9 * state.guts); ctx.lineWidth = 1.4; wires.forEach(function (w) { path(w); }); }
      if (state.banner > 0.02) drawBanner(time);
    }

    function resize() {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      unit = Math.min(W / fit, H / 42);
    }
    // fit is how many inches of plane go across the canvas
    return { state: state, draw: draw, resize: function (n) { if (n) fit = n; resize(); } };
  }

  var canvas = document.querySelector(".rig canvas");
  var plane = canvas && canvas.getContext ? makePlane(canvas) : null;
  if (plane) {
    canvas.closest(".hangar").classList.add("has-rig");
    plane.state.wing = plane.state.tail = plane.state.prop = 1;
    plane.resize(); plane.draw(0.4);
    new ResizeObserver(function () { plane.resize(); plane.draw(0.4); }).observe(canvas);
  }

  // no GSAP (blocked, or didn't load)? the page still works, it just doesn't move
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  var mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", function () {
    // headline, letter by letter. the CSS shows it after 1.6s no matter what,
    // so if we got here late just leave it alone
    var h1 = document.querySelector(".hero h1");
    if (h1 && !h1.dataset.done && performance.now() < 1500) {
      h1.dataset.done = "1";
      h1.classList.add("is-split");
      var split = SplitText.create(h1, { type: "words,chars" });
      gsap.from(split.chars, {
        yPercent: 115, rotation: 6, transformOrigin: "0% 100%", duration: 0.85, ease: "power4.out", stagger: 0.032,
        onComplete: function () { split.revert(); }
      });
    }
    gsap.to(".hero__photo", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  });

  if (!plane) return;

  // keeps the prop turning, only while the plane is on screen. while the
  // plane is moving it redraws every frame; when it's just sitting there with
  // the prop turning, 30 frames a second is plenty and leaves the browser
  // more room for scrolling
  var KEYS = Object.keys(plane.state);
  function poseKey() { var s = plane.state, out = ""; for (var i = 0; i < KEYS.length; i++) out += s[KEYS[i]] + ","; return out; }
  function spinWhileVisible() {
    var lastPose = "", lastTime = -1;
    var tick = function (time) {
      var now = poseKey();
      if (now === lastPose && time - lastTime < 1 / 30 - 0.002) return;
      lastPose = now; lastTime = time;
      plane.draw(time);
    };
    var on = false;
    var watch = new IntersectionObserver(function (e) {
      var show = e[e.length - 1].isIntersecting;
      if (show === on) return;
      on = show;
      if (on) gsap.ticker.add(tick); else gsap.ticker.remove(tick);
    });
    watch.observe(canvas);
    return function () { watch.disconnect(); gsap.ticker.remove(tick); };
  }

  // what the plane looks like for each subteam, same order as the list
  var none = { wing: 0, tail: 0, prop: 0, body: 0, bay: 0, guts: 0, skin: 1, explode: 0, drop: 0, air: 0, banner: 0, roll: 0, zoom: 1, cx: -4, cz: 0 };
  function pose(p) { return Object.assign({}, none, p); }
  var poses = [
    pose({ yaw: -38, pitch: 24, wing: 1, tail: 1, prop: 1 }),                                  // aerodynamics
    pose({ yaw: 28, pitch: 12, body: 1, bay: 1, drop: 1, skin: 0.55, cz: -2 }),                // structures and mission
    pose({ yaw: 24, pitch: 38, guts: 1, skin: 0.1 }),                              // avionics
    pose({ yaw: -32, pitch: 26, explode: 1, body: 0.25, wing: 0.25, tail: 0.25, prop: 0.25, bay: 0.25, zoom: 0.8 }), // manufacturing
    pose({ yaw: -24, pitch: 16, roll: 14, air: 1, zoom: 0.88 }),                               // testing
    pose({ yaw: -14, pitch: 12, banner: 1, zoom: 0.49, cx: -34 })                              // finance
  ];

  // big screens: lock the section and step through the subteams
  mm.add("(min-width: 1000px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)", function () {
    var hangar = document.querySelector(".hangar"), nav = document.querySelector(".nav");
    var rows = Array.prototype.slice.call(hangar.querySelectorAll(".subteams a"));
    var current = -1;
    function show(i) {
      if (i === current) return;
      current = i;
      rows.forEach(function (r, n) { r.classList.toggle("is-on", n === i); });
    }
    hangar.classList.add("is-locked");
    Object.assign(plane.state, poses[0]);
    plane.resize(54);
    show(0);

    // one unit of timeline per subteam: hold for a bit, then move to the next
    var tl = gsap.timeline({
      defaults: { duration: 0.6, ease: "power2.inOut" },
      scrollTrigger: {
        trigger: hangar, pin: true, scrub: 0.6, end: "+=2300", invalidateOnRefresh: true,
        start: function () { return "top " + nav.offsetHeight; }
      },
      onUpdate: function () { show(Math.min(poses.length - 1, Math.floor(tl.time() + 0.3))); }
    });
    for (var i = 1; i < poses.length; i++) tl.fromTo(plane.state, poses[i - 1], Object.assign({ immediateRender: false }, poses[i]), i - 0.6);
    tl.to({}, { duration: 0.4 });

    // tabbing through the links lights up the right part too
    var onFocus = function (e) { show(rows.indexOf(e.currentTarget)); };
    rows.forEach(function (r) { r.addEventListener("focus", onFocus); });
    var stop = spinWhileVisible();
    return function () {
      stop();
      rows.forEach(function (r) { r.removeEventListener("focus", onFocus); r.classList.remove("is-on"); });
      hangar.classList.remove("is-locked");
    };
  });

  // phones and small windows: no locking, the plane turns as it scrolls by
  mm.add("((max-width: 999px) or (max-height: 639px)) and (prefers-reduced-motion: no-preference)", function () {
    Object.assign(plane.state, poses[0]);
    plane.resize(64);
    gsap.fromTo(plane.state, { yaw: -80, pitch: 14 }, { yaw: 20, pitch: 34, ease: "none", scrollTrigger: { trigger: canvas, start: "top bottom", end: "bottom top", scrub: 0.4 } });
    return spinWhileVisible();
  });
})();
