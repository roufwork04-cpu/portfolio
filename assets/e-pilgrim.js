/* =====================================================================
   E-Pilgrim One case study: page-only interactions.
   Every piece is manual (nothing moves by itself), works with a mouse,
   touch and the keyboard, and respects reduced motion / Calm motion.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var html = document.documentElement;
  var sysReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var calm = function () { return sysReduce.matches; };

  /* ---------- Shared: roving tabs (arrow keys, Home/End) ---------- */
  function rovingTabs(tabs, onSelect, vertical) {
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
      });
      if (focus) tabs[i].focus();
      onSelect(i);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = tabs.length, to = null;
        if (k === "ArrowRight" || (vertical && k === "ArrowDown")) to = (i + 1) % n;
        else if (k === "ArrowLeft" || (vertical && k === "ArrowUp")) to = (i - 1 + n) % n;
        else if (k === "Home") to = 0;
        else if (k === "End") to = n - 1;
        if (to !== null) { e.preventDefault(); select(to, true); }
      });
    });
    return select;
  }
  function panelsFor(tabs) {
    return tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
  }

  /* ---------- Zoomable images: reachable by keyboard ---------- */
  $$(".zoom").forEach(function (z) {
    var im = $("img", z); if (!im) return;
    z.tabIndex = 0; z.setAttribute("role", "button");
    z.setAttribute("aria-label", "Open larger image: " + (im.alt || "image"));
    z.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); im.click(); }
    });
  });
  // Keep focus inside the lightbox while it is open
  var lb = $("#lb");
  if (lb) lb.addEventListener("keydown", function (e) { if (e.key === "Tab") { e.preventDefault(); $(".lb-close", lb).focus(); } });

  /* ---------- Rings of the target group ---------- */
  $$("[data-ep-rings]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), panels = panelsFor(tabs);
    var sel = rovingTabs(tabs, function (i) {
      panels.forEach(function (p, j) { p.hidden = j !== i; });
      box.setAttribute("data-ring", tabs[i].dataset.ring);
    });
    sel(0);
  });

  /* ---------- Generic tab sets: voices, themes ---------- */
  $$("[data-ep-voices], [data-ep-themes]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), panels = panelsFor(tabs);
    rovingTabs(tabs, function (i) { panels.forEach(function (p, j) { p.hidden = j !== i; }); }, box.hasAttribute("data-ep-voices"));
  });

  /* ---------- Journey curve ---------- */
  $$("[data-ep-journey]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), dots = $$("circle", box);
    var dd = {}; $$("dd[data-k]", box).forEach(function (d) { dd[d.dataset.k] = d; });
    var sel = rovingTabs(tabs, function (i) {
      var t = tabs[i];
      dd.what.textContent = t.dataset.what; dd.feel.textContent = t.dataset.feel; dd.insight.textContent = t.dataset.insight;
      dots.forEach(function (c, j) { c.classList.toggle("on", j === i); });
    });
    sel(0);
  });

  /* ---------- Manual rail with buttons ---------- */
  $$("[data-ep-rail]").forEach(function (box) {
    var track = $(".ep-rail-track", box), cards = $$("figure", track), count = $(".ep-rail-count b", box);
    var btns = $$("[data-dir]", box), cur = 0;
    function left(k) { return cards[k].offsetLeft - cards[0].offsetLeft; }
    function go(k) {
      cur = Math.max(0, Math.min(cards.length - 1, k));
      track.scrollTo({ left: left(cur), behavior: calm() ? "auto" : "smooth" });
    }
    function sync() {
      var x = track.scrollLeft, best = 1e9, k = 0;
      cards.forEach(function (c, j) { var d = Math.abs(left(j) - x); if (d < best) { best = d; k = j; } });
      if (x + track.clientWidth >= track.scrollWidth - 4) k = cards.length - 1;
      cur = k; count.textContent = k + 1;
      btns[0].disabled = x <= 2; btns[1].disabled = x + track.clientWidth >= track.scrollWidth - 2;
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { go(cur + Number(b.dataset.dir)); }); });
    var raf; track.addEventListener("scroll", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); });
    addEventListener("resize", sync); sync();
  });

  /* ---------- Palette: contrast badges + copy ---------- */
  function lum(hex) {
    var c = hex.replace("#", "").match(/../g).map(function (h) {
      var v = parseInt(h, 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
    });
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  $$("[data-ep-id]").forEach(function (box) {
    var stage = $(".ep-id-stage", box), now = $(".ep-id-now", box), cols = $$(".ep-id-pal button", box);
    function label(b) {
      var fg = b.dataset.fg, r = ratio(b.dataset.hex, fg);
      var fgName = fg === "#FFFFFF" ? "White" : (cols.filter(function (x) { return x.dataset.hex === fg; })[0] || { dataset: { name: fg } }).dataset.name;
      return fgName + " on " + b.dataset.name + " · contrast " + r.toFixed(1) + ":1";
    }
    cols.forEach(function (b) {
      b.setAttribute("aria-label", b.dataset.name + ", " + b.dataset.hex + ". Show the name on it and copy the code.");
      b.addEventListener("click", function () {
        cols.forEach(function (x) { x.classList.toggle("on", x === b); x.classList.remove("copied"); });
        stage.style.setProperty("--bg", b.dataset.hex);
        stage.style.setProperty("--fg", b.dataset.fg);
        now.textContent = label(b);
        var done = function () { b.classList.add("copied"); setTimeout(function () { b.classList.remove("copied"); }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.dataset.hex).then(done, function () {}); else done();
      });
    });
    var first = cols.filter(function (x) { return x.classList.contains("on"); })[0];
    if (first) now.textContent = label(first);
  });

  /* ---------- Prototype: phone walkthrough ---------- */
  $$("[data-ep-phone]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), img = $(".ep-device img", box), note = $(".ep-phone-note", box), num = $(".ep-phone-n b", box);
    var back = $("[data-dir='-1']", box), next = $("[data-dir='1']", box), cur = 0;
    // warm the cache so steps swap instantly, once the visitor gets near
    var warm = function () { tabs.forEach(function (t) { var p = new Image(); p.src = "images/e-pilgrim/" + t.dataset.img + ".webp"; }); };
    if ("IntersectionObserver" in window) {
      var wio = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.isIntersecting; })) { wio.disconnect(); warm(); } }, { rootMargin: "1600px 0px" });
      wio.observe(box);
    } else warm();
    var sel = rovingTabs(tabs, function (i) {
      cur = i; var t = tabs[i];
      tabs.forEach(function (x, j) { x.classList.toggle("done", j < i); });
      img.src = "images/e-pilgrim/" + t.dataset.img + ".webp"; img.alt = t.dataset.alt;
      if (!calm()) { img.classList.remove("in"); void img.offsetWidth; img.classList.add("in"); }
      note.textContent = t.dataset.note;
      num.textContent = (i < 9 ? "0" : "") + (i + 1);
      back.disabled = i === 0; next.disabled = i === tabs.length - 1;
      next.textContent = i === tabs.length - 1 ? "You’re at the darshan" : "Next step";
      // keep the chosen step in view inside the step list on small screens
      var list = t.closest("ol");
      if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: t.offsetLeft - 16, behavior: calm() ? "auto" : "smooth" });
    }, true);
    back.addEventListener("click", function () { if (cur > 0) sel(cur - 1); });
    next.addEventListener("click", function () { if (cur < tabs.length - 1) sel(cur + 1); });
    sel(0);
  });

  /* ---------- VR: look around ---------- */
  function initLook(box) {
    var tabs = $$("[role=tab]", box), pan = $(".ep-look-pan", box), img = $("img", pan);
    var text = $(".ep-look-text", box), bars = $$(".ep-look-meter i", box), btns = $$("[data-pan]", box), hint = $(".ep-look-hint", box);
    function moment(t) {
      text.textContent = t.dataset.text;
      bars.forEach(function (b, j) { b.classList.toggle("on", j < Number(t.dataset.lvl)); });
    }
    /* The 3D sphere (assets/e-pilgrim-look.js). If WebGL is missing, the flat panner below is used. */
    var sphere = window.EPLook3D ? window.EPLook3D(box, { calm: calm }) : null;
    if (sphere) {
      tabs.forEach(function (t) { t.setAttribute("aria-controls", "ep-look-3d"); });
      rovingTabs(tabs, function (i) {
        var t = tabs[i];
        sphere.show(t.dataset.src, t.dataset.alt, $("b", t).textContent, t.dataset.place, t.hasAttribute("data-equirect"));
        moment(t);
      })(0);
      return;
    }
    var x = 0, max = 0, drag = null;
    function measure() {
      var w = img.naturalWidth ? pan.clientHeight * img.naturalWidth / img.naturalHeight : 0;
      max = Math.max(0, w - pan.clientWidth);
      pan.classList.toggle("fit", max < 8);
      if (max < 8) max = 0;
      set(max / 2, true);
    }
    function set(v, quiet) {
      x = Math.max(0, Math.min(max, v));
      img.style.transition = quiet || calm() || drag ? "none" : "transform .5s cubic-bezier(.2,.8,.2,1)";
      img.style.transform = "translateX(" + (-x) + "px)";
      btns[0].disabled = max === 0 || x <= 0; btns[1].disabled = max === 0 || x >= max;
      hint.textContent = max === 0 ? "A still frame from this moment" : "Drag to look around";
    }
    var sel = rovingTabs(tabs, function (i) {
      var t = tabs[i];
      img.src = "images/e-pilgrim/" + t.dataset.src + ".jpg";
      pan.setAttribute("aria-label", t.dataset.alt + ". Use the left and right arrow keys to look around.");
      moment(t);
      if (img.complete && img.naturalWidth) measure();
    });
    img.addEventListener("load", measure);
    btns.forEach(function (b) { b.addEventListener("click", function () { set(x + Number(b.dataset.pan) * pan.clientWidth * .4); }); });
    pan.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); set(x - pan.clientWidth * .2); }
      if (e.key === "ArrowRight") { e.preventDefault(); set(x + pan.clientWidth * .2); }
    });
    pan.addEventListener("pointerdown", function (e) {
      if (!max) return;
      drag = { sx: e.clientX, sx0: x, id: e.pointerId }; pan.classList.add("drag");
      pan.setPointerCapture(e.pointerId);
    });
    pan.addEventListener("pointermove", function (e) { if (drag) set(drag.sx0 - (e.clientX - drag.sx)); });
    var end = function () { if (drag) { drag = null; pan.classList.remove("drag"); } };
    pan.addEventListener("pointerup", end); pan.addEventListener("pointercancel", end);
    addEventListener("resize", measure);
    sel(0);
  }
  /* The 3D viewer is about 1 MB, so its script is fetched only when the visitor gets near this section.
     Opened straight from the folder (file://), it also needs the embedded photo copies. */
  function load(src, done) {
    var s = document.createElement("script");
    s.src = src; s.onload = s.onerror = done; document.body.appendChild(s);
  }
  function hasWebGL() {
    try { var c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
  }
  $$("[data-ep-look]").forEach(function (box) {
    if (!hasWebGL()) { initLook(box); return; }
    box.classList.add("is-3d"); // hold the 3D layout from the start, so nothing moves when it arrives
    var started = false;
    var start = function () {
      if (started) return; started = true;
      var go = function () { load("assets/e-pilgrim-look.js", function () { box.classList.remove("is-3d"); initLook(box); }); };
      if (location.protocol === "file:") load("assets/e-pilgrim-look-tex.js", go); else go();
    };
    if (!("IntersectionObserver" in window)) { start(); return; }
    var lio = new IntersectionObserver(function (en) {
      if (en.some(function (x) { return x.isIntersecting; })) { lio.disconnect(); start(); }
    }, { rootMargin: "1600px 0px" });
    lio.observe(box);
  });

  /* ---------- Build pipelines: arrow keys between steps ---------- */
  $$(".ep [data-build]").forEach(function (box) {
    var nodes = $$(".pj-build-node", box);
    nodes.forEach(function (n, i) {
      n.addEventListener("keydown", function (e) {
        var to = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") to = Math.min(nodes.length - 1, i + 1);
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = Math.max(0, i - 1);
        if (to !== null) { e.preventDefault(); nodes[to].focus(); }
      });
    });
  });
})();
