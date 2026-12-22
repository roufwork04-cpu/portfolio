/* =====================================================================
   Feniário: page-only interactions. The cover shutters open once by
   themselves; everything else waits for the visitor. Works with a mouse,
   touch and the keyboard, and respects reduced motion.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function press(list, on) { list.forEach(function (b) { b.setAttribute("aria-pressed", b === on ? "true" : "false"); }); }

  /* ---------- Tabs: click, arrow keys, Home and End ---------- */
  $$("[data-fn-tabs], [data-fn-win]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), opts = $(".fn-win-opts", box);
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = j !== i;
      });
      if (opts) opts.hidden = i !== 0;
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = tabs.length, to = null;
        if (k === "ArrowRight" || k === "ArrowDown") to = (i + 1) % n;
        else if (k === "ArrowLeft" || k === "ArrowUp") to = (i - 1 + n) % n;
        else if (k === "Home") to = 0;
        else if (k === "End") to = n - 1;
        if (to !== null) { e.preventDefault(); select(to, true); }
      });
    });
  });

  /* ---------- Zoomable images: reachable by keyboard ---------- */
  $$(".zoom").forEach(function (z) {
    var im = $("img", z); if (!im) return;
    z.tabIndex = 0; z.setAttribute("role", "button");
    z.setAttribute("aria-label", "Open larger image: " + im.alt);
    z.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); im.click(); }
    });
  });

  /* ---------- Cover: the shutters ---------- */
  var shut = $(".fn-shut");
  if (shut) {
    var setOpen = function (on) { shut.classList.toggle("is-open", on); shut.setAttribute("aria-pressed", on ? "true" : "false"); };
    shut.addEventListener("click", function () { setOpen(!shut.classList.contains("is-open")); });
    if (reduce) setOpen(true); else setTimeout(function () { setOpen(true); }, 700);
  }

  /* ---------- Identity: pick a flavour ---------- */
  var flav = $("[data-fn-flav]");
  if (flav) {
    var bots = $$(".fn-bot", flav), says = $$("[data-f]", flav);
    bots.forEach(function (b) {
      b.addEventListener("click", function () {
        press(bots, b);
        flav.style.setProperty("--c", b.style.getPropertyValue("--c"));
        says.forEach(function (s) { s.hidden = s.dataset.f !== b.dataset.k; });
      });
    });
  }

  /* ---------- Window: planogram. A size is feet, [from, to] feet, or two ready strings ---------- */
  var win = $("[data-fn-win]");
  if (win) {
    var PARTS = {
      window: ["The window", [["Width", 8], ["Height", 10], ["Depth", 3.5]], "Deep enough to layer canvas, bottles and props, and to hang lights in front of the backdrop."],
      canvas: ["Canvas backdrop", [["Width", [6.5, 7]], ["Height", [7, 8]]], "Plain, creased cloth in a natural tone. It keeps the window calm and unhurried, like the beach."],
      logo: ["Palm and wordmark", [["Width", 3.5], ["Height", 2.5]], "Printed straight on the canvas. The palm brings in the easy, breezy side of Goa."],
      lamps: ["Pendant lamps", [["Diameter", "10 to 12 in", "25 to 30 cm"], ["Drop", 5]], "Woven shades with warm light, for the feel of sunset. They hang low enough to light the bottles without a shadow on the logo."],
      plinths: ["Plinths", [["Centre height", 2], ["Side height", [2.5, 3]], ["Top", "1.2 × 1.2 ft", "36 × 36 cm"]], "Each bottle gets its own block and its own space, so people look at one thing at a time."],
      props: ["Props", [["Floor depth", [2.5, 3]], ["Tallest", 2.5]], "Clay pots, dried grass, a mat and a string of red chillies. They stay to the right and low down, so they support the product."]
    };
    var art = $(".fn-win-art", win), bar = $(".fn-parts", win), head = $(".fn-part-h", win), dl = $(".fn-part dl", win), txt = $(".fn-part-t", win);
    var cm = false, cur = "lamps", btns = [];
    var len = function (v) {
      var u = cm ? " cm" : " ft", n = function (x) { return cm ? Math.round(x * 30.48) : x; };
      return (Array.isArray(v) ? n(v[0]) + " to " + n(v[1]) : n(v)) + u;
    };
    var show = function (k) {
      var p = PARTS[k];
      cur = k;
      head.textContent = p[0]; txt.textContent = p[2]; dl.textContent = "";
      p[1].forEach(function (r) {
        var d = document.createElement("div"), a = document.createElement("dt"), b = document.createElement("dd");
        a.textContent = r[0]; b.textContent = r.length === 3 ? r[cm ? 2 : 1] : len(r[1]);
        d.appendChild(a); d.appendChild(b); dl.appendChild(d);
      });
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.p === k ? "true" : "false"); });
      $$(".p", art).forEach(function (g) { g.classList.toggle("on", g.dataset.p === k); });
      art.classList.toggle("has-on", k !== "window");
    };
    Object.keys(PARTS).forEach(function (k) {
      var b = document.createElement("button");
      b.type = "button"; b.dataset.p = k; b.textContent = PARTS[k][0];
      b.addEventListener("click", function () { show(k); });
      bar.appendChild(b); btns.push(b);
    });
    $$(".p", art).forEach(function (g) { g.addEventListener("click", function () { show(g.dataset.p); }); });
    var lamps = $("[data-lamps]", win), unit = $("[data-unit]", win);
    lamps.addEventListener("click", function () { lamps.setAttribute("aria-pressed", art.classList.toggle("is-lit") ? "true" : "false"); });
    unit.addEventListener("click", function () {
      cm = !cm; unit.setAttribute("aria-pressed", cm ? "true" : "false");
      $$("[data-ft]", art).forEach(function (t) { t.textContent = len(Number(t.dataset.ft)); });
      show(cur);
    });
    show(cur);
  }

  /* ---------- Photo shoot: gallery ---------- */
  var gal = $("[data-fn-gal]");
  if (gal) {
    var figs = $$(".fn-gal-stage figure", gal), thumbs = $$(".fn-thumbs button", gal), cap = $(".fn-cap", gal);
    thumbs.forEach(function (t, i) {
      t.addEventListener("click", function () {
        press(thumbs, t); cap.textContent = t.dataset.say;
        figs.forEach(function (f, j) { f.hidden = j !== i; });
      });
    });
  }

  /* ---------- The set: points on the photo ---------- */
  var spots = $("[data-fn-spots]");
  if (spots) {
    var pins = $$(".fn-pin", spots), say = $$(".fn-spots-say p", spots);
    pins.forEach(function (p) {
      p.addEventListener("click", function () { press(pins, p); say[0].textContent = p.dataset.t; say[1].textContent = p.dataset.say; });
    });
  }
})();
