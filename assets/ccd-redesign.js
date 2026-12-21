/* =====================================================================
   Café Coffee Day store redesign: page-only interactions.
   Nothing moves by itself apart from the cover sign, which flickers on
   once. Everything works with a mouse, touch and the keyboard, and
   respects reduced motion.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Shared: roving tabs (arrow keys, Home/End) ---------- */
  function tabsIn(box, after) {
    var list = $("[role=tablist]", box);
    if (!list) return null;
    var tabs = $$("[role=tab]", list);
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
      });
      panels.forEach(function (p, j) { if (p) p.hidden = j !== i; });
      if (focus) tabs[i].focus();
      if (after) after(i, panels[i]);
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
    return select;
  }
  function press(buttons, on) {
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b === on ? "true" : "false"); });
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

  /* ---------- Cover: the neon sign flickers on once ---------- */
  var neon = $("[data-cc-neon]");
  if (neon && !reduce && "IntersectionObserver" in window) {
    neon.classList.add("is-off");
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      setTimeout(function () { neon.classList.remove("is-off"); neon.classList.add("is-on"); }, 500);
    }, { threshold: .4 });
    io.observe(neon);
  }

  /* ---------- Plain tab groups ---------- */
  $$("[data-cc-tabs], [data-cc-words]").forEach(function (box) { tabsIn(box); });

  /* ---------- The brand: timeline with outlet count ---------- */
  var time = $("[data-cc-time]");
  if (time) {
    var count = $("[data-cc-count]", time), bar = $("[data-cc-bar]", time), shown = 1, raf = 0;
    var unit = count.nextElementSibling;
    var fmt = function (n) { return Math.round(n).toLocaleString("en-IN"); };
    var setCount = function (to) {
      cancelAnimationFrame(raf);
      bar.style.setProperty("--w", Math.max(1, to / 1700 * 100) + "%");
      unit.textContent = to === 1 ? "outlet" : "outlets";
      var from = shown; shown = to;
      if (reduce || from === to) { count.textContent = fmt(to) + (to === 1700 ? "+" : ""); return; }
      var t0 = null;
      var step = function (t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3);
        count.textContent = fmt(from + (to - from) * e) + (p === 1 && to === 1700 ? "+" : "");
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    tabsIn(time, function (i, panel) { setCount(Number(panel.dataset.n)); });
    setCount(1);
  }

  /* ---------- Store visit: hotspots on the photos ---------- */
  var spots = $("[data-cc-spots]");
  if (spots) {
    var say = $("[data-cc-spot-say]", spots), tag = $("[data-cc-spot-tag]", spots);
    var allPins = $$(".cc-pin", spots);
    var pick = function (pin) {
      press(allPins, pin);
      say.textContent = pin.dataset.say;
      tag.textContent = pin.classList.contains("is-good") ? "Works" : "Needs work";
    };
    allPins.forEach(function (p) {
      p.setAttribute("aria-label", "Point " + p.textContent.trim());
      p.addEventListener("click", function () { pick(p); });
    });
    tabsIn(spots, function (i, panel) { var first = $(".cc-pin", panel); if (first) pick(first); });
  }

  /* ---------- Inside the store: filter ---------- */
  var obs = $("[data-cc-obs]");
  if (obs) {
    var chips = $$(".cc-chips button", obs), items = $$(".cc-obs-list li", obs);
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        press(chips, c);
        items.forEach(function (li) { li.hidden = c.dataset.f !== "all" && li.dataset.f !== c.dataset.f; });
      });
    });
  }

  /* ---------- New layout: compare slider and zone map ---------- */
  var plan = $("[data-cc-plan]");
  if (plan) {
    tabsIn(plan);
    var cmp = $(".cc-compare", plan), range = $("input", cmp);
    var setAt = function () {
      var v = Number(range.value);
      cmp.style.setProperty("--at", v + "%");
      range.setAttribute("aria-valuetext", v <= 5 ? "New plan" : v >= 95 ? "Current plan" : v + "% current plan, the rest new");
    };
    range.addEventListener("input", setAt);
    setAt();

    var map = $("[data-cc-zonemap]", plan);
    var pins = $$(".cc-pin", map), rows = $$(".cc-zonemap-list button", map);
    rows.forEach(function (r) {
      var z = r.dataset.z, pin = pins.filter(function (p) { return p.dataset.z === z; })[0];
      if (pin) pin.setAttribute("aria-label", "Zone " + z + ": " + r.childNodes[1].textContent.trim());
    });
    var light = function (z) {
      pins.forEach(function (p) { p.classList.toggle("on", p.dataset.z === z); });
      rows.forEach(function (r) { r.classList.toggle("on", r.dataset.z === z); });
    };
    pins.concat(rows).forEach(function (el) {
      el.addEventListener("click", function () { light(el.dataset.z); });
      el.addEventListener("mouseenter", function () { light(el.dataset.z); });
      el.addEventListener("focus", function () { light(el.dataset.z); });
    });
    light("1");
  }

  /* ---------- Materials: laminated glass layers ---------- */
  var glass = $("[data-cc-glass]");
  if (glass) {
    var layers = $$("button", glass), gsay = $(".cc-glass-say", glass);
    layers.forEach(function (b) {
      var go = function () { press(layers, b); gsay.textContent = b.dataset.say; };
      b.addEventListener("click", go);
      b.addEventListener("mouseenter", go);
    });
  }

  /* ---------- Materials: the expandable table ---------- */
  var table = $("[data-cc-table]");
  if (table) {
    var top = $(".cc-table-top", table), seatBox = $(".cc-table-seats", table), input = $("input", table);
    var outP = $("[data-cc-panels]", table), outS = $("[data-cc-seats]", table), outZ = $("[data-cc-size]", table);
    var leaves = $$("i", top);
    var MAX = 10, seats = [];
    for (var s = 0; s < MAX; s++) { var el = document.createElement("span"); seatBox.appendChild(el); seats.push(el); }
    var draw = function () {
      var p = Number(input.value), n = 4 + 2 * p, len = 45 + 20 * p;
      top.style.setProperty("--p", p);
      leaves.forEach(function (l, j) { l.style.opacity = j > 0 && j <= p ? 1 : 0; });
      var w = Math.min(top.parentNode.clientWidth - 110, 110 + p * 49);
      var perSide = 1 + p, gap = w / perSide;
      seats.forEach(function (st, j) {
        var x = 0, y = 0, on = j < n;
        if (j < perSide) { x = -w / 2 + gap * (j + .5); y = -76; }
        else if (j < perSide * 2) { x = -w / 2 + gap * (j - perSide + .5); y = 76; }
        else if (j === perSide * 2) { x = -w / 2 - 36; }
        else if (j === perSide * 2 + 1) { x = w / 2 + 36; }
        st.style.opacity = on ? 1 : 0;
        st.style.transform = "translate(" + x.toFixed(1) + "px," + y + "px)" + (on ? "" : " scale(.4)");
      });
      top.style.width = w + "px";
      outP.textContent = p; outS.textContent = n;
      outZ.textContent = len + "″ × 45″ × 30″";
      input.setAttribute("aria-valuetext", (p === 0 ? "No extra panels" : p + (p === 1 ? " extra panel" : " extra panels")) + ", seats up to " + n);
    };
    input.addEventListener("input", draw);
    addEventListener("resize", draw);
    draw();
  }

  /* ---------- The redesign: gallery ---------- */
  var gal = $("[data-cc-gal]");
  if (gal) {
    var figs = $$(".cc-gal-stage figure", gal), thumbs = $$(".cc-gal-thumbs button", gal), gsay2 = $("[data-cc-gal-say]", gal);
    var notes = [
      "The bar along the glass: solo seats with power, and a view of the street.",
      "The nostalgia wall: board games, a jukebox, an iPod listening station and a paper roll for signatures.",
      "The curved glass in bottle green, with plants and copper pendants over the tables.",
      "The doodle corner: “Doodle, write, share!”, next to the jukebox and iPods.",
      "The counter: exposed brick, a wooden top, brass pendants and products on lit shelves.",
      "Ordering: warm light over the brick counter, with coffee on show behind it."
    ];
    thumbs.forEach(function (t, i) {
      t.setAttribute("aria-label", "Show " + t.textContent.trim());
      t.addEventListener("click", function () {
        press(thumbs, t);
        figs.forEach(function (f, j) { f.hidden = j !== i; });
        gsay2.textContent = notes[i];
      });
    });
  }

})();
