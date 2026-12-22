/* =====================================================================
   Backpack redesign case study: page-only interactions.
   Everything is manual, works with a mouse, touch and the keyboard,
   and respects reduced motion (handled in the CSS).
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Tabs (arrow keys, Home/End) ---------- */
  $$("[data-bp-tabs]").forEach(function (box) {
    var tabs = $$("[role=tab]", box);
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    var select = function (i, focus) {
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
        panels[j].hidden = j !== i;
      });
      if (focus) tabs[i].focus();
      var ele = box.closest("[data-bp-ele]");
      if (ele) ele.dataset.on = tabs[i].dataset.k;
    };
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

  /* Pressed-button groups: one on at a time */
  function pressGroup(btns, onPick) {
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () {
        btns.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        onPick(b, i);
      });
    });
  }

  /* ---------- Zoomable images: reachable by keyboard ---------- */
  $$(".zoom").forEach(function (z) {
    var im = $("img", z); if (!im) return;
    z.tabIndex = 0; z.setAttribute("role", "button");
    z.setAttribute("aria-label", "Open larger image: " + im.alt);
    z.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); im.click(); }
    });
  });

  /* ---------- Fit test ----------
     Everything is in centimetres; the SVG uses 1 unit = 1 cm. */
  var BAGS = [
    { n: "Half Pint", h: 29, w: 25, d: 11, l: 10, s: 0 },
    { n: "Cross Town", h: 42.5, w: 32, d: 14.5, l: 26, s: 0 },
    { n: "SuperBreak", h: 42, w: 32, d: 14, l: 26, s: 0 },
    { n: "Hatchet", h: 46, w: 28, d: 18.5, l: 28, s: 1 },
    { n: "Right Pack", h: 44.5, w: 32, d: 14, l: 31, s: 1 },
    { n: "Big Student", h: 43.5, w: 32.5, d: 19, l: 34, s: 1 },
    { n: "Cool Student", h: 43.5, w: 31, d: 20.5, l: 34, s: 1 },
    { n: "Main Campus", h: 43, w: 32, d: 17, l: 32, s: 1 },
    { n: "Proposed bag", h: 48, w: 34, me: 1 }
  ];
  /* a = long side, b = short side; draw(w, h) returns the shape standing upright */
  var rect = function (r) { return function (w, h) { return '<rect class="item" width="' + w + '" height="' + h + '" rx="' + r + '"/>'; }; };
  var TOOLS = [
    { n: "A3 sketchbook", a: 42, b: 29.7, draw: rect(0.6) },
    { n: "Laptop", a: 34.93, b: 24.07, draw: rect(1.4) },
    { n: "Grid scale", a: 46, b: 5, draw: rect(0.2) },
    { n: "Mini drafter", a: 51, b: 20, draw: function (w, h) { return '<path class="item" d="M4 0h16v3H8.500v' + (h - 11) + 'l3 4-3.500 4h-5l-3-4 3-4V4z"/>'; } },
    { n: "Curved ruler", a: 61, b: 13, draw: function (w, h) { return '<path class="item" d="M0 0h4c0 22 1 42 9 ' + (h - 1) + 'l-4 1C2 44 0 24 0 0z"/>'; } },
    { n: "L-square", a: 62, b: 32, draw: function (w, h) { return '<path class="item" d="M0 0h4v' + (h - 5) + 'h24c3 0 4 2 4 5H0z"/>'; } },
    { n: "Chart tube", a: 62, b: 9, draw: rect(2), label: "62 cm (24.5 in)" }
  ];
  var cm = function (v) { return String(Math.round(v * 10) / 10); };
  var fits = function (b, t) { return (t.a <= b.h && t.b <= b.w) || (t.b <= b.h && t.a <= b.w); };

  $$("[data-bp-fit]").forEach(function (box) {
    var svg = $("[data-fit-svg]", box), sel = $("[data-fit-bag]", box), specs = $("[data-fit-specs]", box);
    var items = $("[data-fit-items]", box), say = $("[data-fit-say]", box), sum = $("[data-fit-sum]", box);
    var tool = 0, FLOOR = 71, CX = 46, grid = "";
    for (var g = 1; g < 84; g += 5) grid += '<path class="grid" d="M' + g + ' 0V' + FLOOR + '"/>';
    for (g = 1; g <= FLOOR; g += 5) grid += '<path class="grid" d="M0 ' + g + 'H84"/>';

    BAGS.forEach(function (b, i) {
      var o = document.createElement("option");
      o.value = i; o.textContent = b.me ? "Proposed bag" : "JanSport " + b.n;
      sel.appendChild(o);
    });
    sel.value = 1;

    var vdim = function (x, y1, y2, label) {
      var m = (y1 + y2) / 2;
      return '<path class="dim" d="M' + x + ' ' + y1 + 'V' + y2 + '"/><circle class="dot" cx="' + x + '" cy="' + y1 + '" r=".8"/><circle class="dot" cx="' + x + '" cy="' + y2 + '" r=".8"/>' +
        '<text transform="translate(' + (x - 1.6) + ' ' + m + ') rotate(-90)" text-anchor="middle">' + label + "</text>";
    };
    var draw = function () {
      var b = BAGS[sel.value], t = TOOLS[tool], ok = fits(b, t);
      var up = t.a <= b.h || !ok, x = CX - b.w / 2, y = FLOOR - b.h;
      var w = up ? t.b : t.a, h = up ? t.a : t.b, ix = CX - w / 2, iy = FLOOR - 0.6 - h;
      var shape = up ? t.draw(w, h) : '<g transform="translate(0 ' + h + ') rotate(-90)">' + t.draw(h, w) + "</g>";
      svg.innerHTML = grid + '<path class="floor" d="M0 ' + FLOOR + 'H84"/>' +
        '<path class="bag' + (b.me ? " is-new" : "") + '" d="M' + x + " " + FLOOR + "V" + (y + 7) + "q0-7 7-7h" + (b.w - 14) + "q7 0 7 7V" + FLOOR + 'z"/>' +
        '<path class="handle" d="M' + (CX - 4) + " " + y + "v-1.500q0-2.500 2.500-2.500h3q2.500 0 2.500 2.500V" + y + '"/>' +
        '<rect class="seam" x="' + (x + 1.6) + '" y="' + (y + 1.6) + '" width="' + (b.w - 3.2) + '" height="' + (b.h - 3.2) + '" rx="5.400"/>' +
        '<g class="move"><g transform="translate(' + ix + " " + iy + ')">' + shape + "</g></g>" +
        vdim(x - 5, y, FLOOR, cm(b.h) + " cm") + vdim(Math.max(CX + b.w / 2, CX + w / 2) + 7, iy, iy + h, up ? (t.label || cm(t.a) + " cm") : cm(t.b) + " cm");

      specs.textContent = b.me
        ? "48 × 34 cm, from the concept sketch"
        : cm(b.h) + " × " + cm(b.w) + " × " + cm(b.d) + " cm, " + b.l + " litres, " + (b.s ? "with" : "no") + " laptop sleeve";
      var over = t.a - b.h, wide = t.b - b.w, why = [];
      if (over > 0) why.push(cm(over) + " cm too tall");
      if (wide > 0) why.push(cm(wide) + " cm too wide");
      say.textContent = ok ? "It fits." : "It doesn’t fit: " + why.join(" and ") + ".";
      var n = TOOLS.filter(function (q) { return fits(b, q); }).length;
      sum.textContent = "This bag holds " + n + " of the " + TOOLS.length + " tools.";
    };
    TOOLS.forEach(function (t, i) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = t.n; b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      items.appendChild(b);
    });
    pressGroup($$("button", items), function (b, i) { tool = i; draw(); });
    sel.addEventListener("change", draw);
    draw();
  });

  /* ---------- Torso length to backpack size ---------- */
  var SIZES = [[40, "Extra small", "55 cm or less"], [44, "Small", "55–69 cm"], [49, "Medium", "70–87 cm"], [52, "Large", "88–100 cm"], [99, "Extra large", "101 cm or more"]];
  $$("[data-bp-torso]").forEach(function (box) {
    var r = $("input", box), top = 98;
    var draw = function () {
      var v = +r.value, k = v / 47, end = top + 130 * k;
      var s = SIZES.filter(function (x) { return v <= x[0]; })[0];
      $("[data-torso-v]", box).textContent = v;
      $("[data-torso-size]", box).textContent = s[1];
      $("[data-torso-hip]", box).textContent = s[2];
      $("[data-torso-bag]", box).style.transform = "scale(" + k.toFixed(3) + ")";
      $("[data-torso-rule]", box).setAttribute("d", "M40 " + top + "V" + end);
      $("[data-torso-b]", box).setAttribute("d", "M32 " + end + "h16");
    };
    r.addEventListener("input", draw);
    draw();
  });

  /* ---------- Survey: 86 students, one bag each ---------- */
  $$("[data-bp-survey]").forEach(function (box) {
    var N = 86, dots = $("[data-dots]", box), html = "";
    for (var i = 0; i < N; i++) html += '<svg style="--i:' + i + '"><use href="#bp-ic"/></svg>';
    dots.innerHTML = html;
    var all = $$("svg", dots);
    var show = function (b) {
      var n = Math.round(b.dataset.p / 100 * N);
      all.forEach(function (d, j) { d.classList.toggle("on", j < n); });
      $("[data-say-n]", box).textContent = "About " + n + " of " + N + " students.";
      $("[data-say-t]", box).textContent = b.dataset.t;
    };
    var btns = $$("button", box);
    pressGroup(btns, show);
    show(btns[0]);
  });

  /* ---------- Pain and gain cards ---------- */
  $$(".bp-flips button").forEach(function (b) {
    var f = $(".f", b), k = $(".k", b);
    k.setAttribute("aria-hidden", "true");
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", on ? "true" : "false");
      f.setAttribute("aria-hidden", on ? "true" : "false");
      k.setAttribute("aria-hidden", on ? "false" : "true");
    });
  });

  /* ---------- Sketch to render ---------- */
  $$("[data-bp-cmp]").forEach(function (box) {
    $("input", box).addEventListener("input", function (e) { box.style.setProperty("--x", e.target.value + "%"); });
  });

  /* ---------- Features on the final bag ---------- */
  $$("[data-bp-hot]").forEach(function (box) {
    var img = $(".bp-hot-img", box), btns = $$("button", box);
    var pts = btns.map(function (b, i) {
      var p = document.createElement("i");
      p.className = "bp-hot-pt" + (i === 0 ? " on" : "");
      p.style.setProperty("--x", b.dataset.x + "%"); p.style.setProperty("--y", b.dataset.y + "%");
      img.appendChild(p);
      return p;
    });
    pressGroup(btns, function (b, i) { pts.forEach(function (p, j) { p.classList.toggle("on", j === i); }); });
  });

  /* ---------- Colourways ---------- */
  $$("[data-bp-col]").forEach(function (box) {
    pressGroup($$("button", box), function (b) { box.dataset.c = b.dataset.c; });
  });
})();
