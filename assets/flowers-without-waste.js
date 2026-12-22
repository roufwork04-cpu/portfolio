/* =====================================================================
   Flowers without Waste case study: page-only interactions.
   Everything is manual, works with a mouse, touch and the keyboard,
   and respects reduced motion.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Tabs: click, arrow keys, Home/End ---------- */
  function tabs(box, after) {
    var list = $$("[role=tab]", box);
    function select(i, focus) {
      list.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = j !== i;
      });
      if (focus) list[i].focus();
      if (after) after(i);
    }
    list.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var n = list.length, to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (to !== undefined) { e.preventDefault(); select(to, true); }
      });
    });
    return select;
  }
  $$("[data-fw-day], [data-fw-rings], [data-fw-ice]").forEach(function (box) {
    var select = tabs(box, function (i) { box.dataset.at = i; });
    if (!box.matches("[data-fw-day]")) $$("svg [data-i]", box).forEach(function (el) {
      el.addEventListener("click", function () { select(Number(el.dataset.i)); });
    });
  });
  $$("[data-fw-try]").forEach(function (box) { tabs(box); });

  /* ---------- Zoomable images: reachable by keyboard ---------- */
  $$(".fw .zoom").forEach(function (z) {
    var im = $("img", z), t = z.matches("[role=tabpanel]") ? im : z;
    if (!im) return;
    t.tabIndex = 0;
    if (t === z) { z.setAttribute("role", "button"); z.setAttribute("aria-label", "Open larger image: " + im.alt); }
    t.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); im.click(); } });
  });

  /* ---------- 100 marigolds, 85 in colour ---------- */
  $$("[data-fw-petals]").forEach(function (g) {
    var h = "";
    for (var i = 0; i < 100; i++) h += '<i' + (i < 85 ? "" : ' class="off"') + "></i>";
    g.innerHTML = h;
  });

  /* ---------- Storage ideas filter ---------- */
  $$("[data-fw-filter]").forEach(function (f) {
    var btns = $$("button", f), items = $$(".fw-box > li");
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        btns.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        items.forEach(function (li) { li.classList.toggle("is-dim", b.dataset.k !== "all" && li.dataset.k !== b.dataset.k); });
      });
    });
  });

  /* ---------- Causal loop map ----------
     One map drawn from data, used three times:
     data-fw-map="loops" (trace a loop), "gaps" (four gaps), "final" (with the solution). */
  var W = 132, H = 58;
  var N = { // id: [x, y, label]; "|" breaks the line
    fc: [791, 135, "Feedback|Collection"], pu: [1073, 135, "Purchases"], io: [609, 296, "Improved|Offerings"],
    qu: [793, 396, "Quality"], lo: [609, 520, "Loyalty"], pr: [790, 670, "Promotions"], ms: [503, 670, "Marketing|Strategy"],
    ro: [895, 562, "Flower Rot"], cs: [1073, 562, "Customer|Satisfaction"], sv: [1275, 562, "Sales|Volume"], il: [1540, 562, "Inventory|Levels"],
    pc: [1737, 562, "Procurement"], su: [1950, 562, "Supply"], de: [1737, 300, "Demand"], os: [1275, 300, "Overstock"],
    oc: [1275, 135, "Operational|Costs"], fp: [1495, 40, "Flower|Prices"], rf: [1495, 186, "Referrals"],
    pf: [1174, 393, "Purchase|Frequency"], sq: [1422, 393, "Service|Quality"], la: [1596, 393, "Labour|Availability"],
    sf: [1412, 478, "Sales|Forecasting"], va: [1174, 670, "Variety"], wr: [1412, 670, "Wastage|Reduction"], st: [1540, 773, "Flower|Storage"],
    sl: [609, 769, "Shelf Life"], iv: [503, 877, "Investment"], re: [895, 877, "Revenue"], fq: [1262, 877, "Flower|Quality"],
    wc: [1450, 877, "Weather|Conditions"], sc: [1737, 877, "Sourcing|Costs"], ap: [700, 1040, "Adjusting|Prices"], pm: [895, 1040, "Profit|Margin"], o2: [1110, 1040, "Operational|Costs"],
    // added by the solution
    vi: [503, 1080, "Vendor|Income"], np: [503, 1230, "NGO/SMB|Purchases"], ws: [503, 1380, "Waste|Supply"], pd: [760, 1380, "Product|Demand"],
    inc: [1010, 1380, "NGO/SMB|Income"], nw: [1010, 1230, "New|Products"], op: [1260, 1380, "Operations"], ps: [1500, 1380, "Product|Supply"], mr: [1500, 1230, "Higher|Market Reach"]
  };
  var NEW = ["vi", "np", "ws", "pd", "inc", "nw", "op", "ps", "mr"];
  // from, side, to, side, sign at the end, flags: d = delay, b = arrow at both ends (sign at the start follows)
  var E = [
    ["cs", "t", "pu", "b", "+", "d"], ["pu", "l", "fc", "r", "+", "d"], ["fc", "l", "io", "t", "+"], ["io", "b", "lo", "t", "+"], ["lo", "b", "pr", "l", "+"], ["pr", "r", "cs", "b", "+"],
    ["qu", "r", "cs", "t", "+", "b", "+"], ["ms", "t", "qu", "l", "+"], ["iv", "t", "ms", "b", "+"], ["re", "l", "iv", "r", "+", "b", "+"],
    ["re", "r", "o2", "t", "+"], ["o2", "l", "pm", "r", "−"], ["pm", "l", "ap", "r", "+"], ["ap", "t", "re", "l", "+"], ["sv", "b", "re", "r", "+"],
    ["cs", "r", "sv", "l", "+"], ["sv", "r", "il", "l", "−"], ["il", "r", "pc", "l", "−"], ["pc", "r", "su", "l", "+"], ["su", "t", "de", "r", "−"], ["pc", "t", "de", "b", "+", "b", ""],
    ["pc", "b", "sc", "t", "−"], ["sc", "l", "wc", "r", "±"], ["wc", "l", "fq", "r", "+"], ["fq", "l", "cs", "b", "+", "", "", "far"], ["sv", "b", "va", "r", "+", "", "", "flip"], ["va", "l", "cs", "b", "+"],
    ["sv", "t", "sf", "l", "+"], ["sf", "r", "il", "t", "−", "d"], ["sv", "t", "os", "b", "−"], ["os", "t", "oc", "b", "+"], ["oc", "t", "fp", "l", "+"], ["fp", "b", "rf", "t", "−"],
    ["rf", "r", "de", "t", "+"], ["cs", "t", "rf", "l", "+"], ["de", "l", "os", "r", "+"], ["de", "l", "sv", "t", "+"], ["os", "l", "ro", "t", "+"], ["ro", "r", "cs", "l", "−"],
    ["ro", "l", "sl", "t", "−", "d"], ["sl", "r", "cs", "b", "+"], ["il", "b", "st", "t", "+", "d"], ["st", "l", "wr", "b", "+", "d"], ["st", "l", "sl", "r", "+"], ["wr", "l", "sv", "b", "+"],
    ["cs", "t", "pf", "l", "+", "", "", "flip"], ["pf", "r", "sv", "t", "+"], ["pf", "r", "sq", "l", "+"], ["sq", "r", "la", "l", "+"], ["la", "r", "de", "b", "+"]
  ];
  var E2 = [
    ["iv", "l", "ws", "l", "+"], ["ws", "t", "np", "b", "+"], ["np", "t", "vi", "b", "+"], ["vi", "t", "iv", "b", "+"], ["ws", "r", "pd", "l", "+"], ["pd", "t", "iv", "r", "+"],
    ["iv", "r", "nw", "l", "+"], ["nw", "b", "inc", "t", "+"], ["inc", "l", "pd", "r", "+"], ["inc", "r", "op", "l", "+"], ["op", "r", "ps", "l", "+"], ["ps", "t", "mr", "b", "+"], ["mr", "l", "inc", "t", "+"]
  ];
  var MARK = { B1: [1640, 506], B2: [1476, 616], B3: [1385, 92], B4: [1630, 830], B5: [985, 950], B6: [950, 498], B7: [1174, 466], R1: [695, 846], R2: [1655, 246], R3: [1174, 598], R4: [957, 214] };
  var MARK2 = { "R1.1": [600, 1156], "B1.1": [690, 1300], "R1.2": [1250, 1300] };
  var LOOPS = [
    ["B1", "Demand and procurement", ["de", "sv", "il", "pc", "su", "de"]],
    ["B2", "Storage and rot", ["il", "st", "sl", "ro", "cs", "sv", "il"]],
    ["B3", "Pricing and competition", ["fp", "rf", "de", "sv", "os", "oc", "fp"]],
    ["B4", "Weather and quality", ["wc", "fq", "cs", "sv", "pc", "sc", "wc"]],
    ["B5", "Profit margin control", ["o2", "pm", "ap", "re", "o2"]],
    ["B6", "Overstock and spoilage", ["os", "ro", "sl", "cs", "de", "pc", "os"]],
    ["R1", "Revenue and investment", ["re", "iv", "ms", "qu", "cs", "pf", "sv", "re"]],
    ["R2", "Labour and quality", ["la", "sq", "cs", "rf", "de", "la"]],
    ["R3", "Variety and customer loyalty", ["va", "cs", "pf", "sv", "va"]]
  ];
  var GAPS = [
    ["01", "Inventory management", ["sf", "il", "st", "wr", "sv"], "Poor forecasting and a lack of proper storage lead to too much stock or too little, and so to waste or missed sales.", ["Sales forecasting", "Inventory levels", "Storage facilities", "Wastage reduction", "Customer satisfaction", "Repeat purchases"]],
    ["02", "Customer engagement", ["pu", "fc", "io", "pf"], "Limited marketing and no loyalty programme mean fewer customers return and buy again.", ["Promotions", "Customer interest", "Purchases", "Feedback collection", "Improved offerings", "Loyalty"]],
    ["03", "Operational efficiency", ["rf", "de", "sq", "la"], "Too few hands at peak times and no structured feedback lower the quality of service and make it less personal.", ["Training staff", "Service quality", "Customer satisfaction", "Referrals", "Demand", "Need for staff"]],
    ["04", "Strategic planning", ["qu", "ro", "pr", "sl", "iv", "re"], "Assumptions such as “wastage is inevitable” hold back investment in sustainable practices and better systems.", ["Sustainable practices", "Wastage", "Cost savings", "Reinvestment", "Advanced tools", "Business expansion"]]
  ];
  var DIR = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1] };
  var uid = 0;
  var word = function (id) { return N[id][2].replace("|", " "); };
  var sentence = function (id) { var s = word(id); return s.charAt(0) + s.slice(1).toLowerCase().replace("ngo/smb", "NGO/SMB"); };

  function curve(e) {
    var a = N[e[0]], b = N[e[2]], da = DIR[e[1]], db = DIR[e[3]];
    var p = [a[0] + da[0] * W / 2, a[1] + da[1] * H / 2], q = [b[0] + db[0] * (W / 2 + 5), b[1] + db[1] * (H / 2 + 5)];
    var reach = function (d, s, t) { var v = d[0] ? (t[0] - s[0]) * d[0] : (t[1] - s[1]) * d[1]; return v > 0 ? Math.max(v * .58, 12) : 84; };
    var ra = reach(da, p, q), rb = reach(db, q, p);
    var c = [p[0] + da[0] * ra, p[1] + da[1] * ra], d = [q[0] + db[0] * rb, q[1] + db[1] * rb];
    var at = function (t) { var u = 1 - t; return [0, 1].map(function (k) { return u * u * u * p[k] + 3 * u * u * t * c[k] + 3 * u * t * t * d[k] + t * t * t * q[k]; }); };
    return { p: p, q: q, da: da, db: db, at: at, d: "M" + p + " C" + c + " " + d + " " + q };
  }
  function sign(x, y, s) { return s ? '<text class="sg" x="' + x + '" y="' + (y + 8) + '">' + s + "</text>" : ""; }

  function draw(mode) {
    var id = "fwm" + (++uid), fin = mode === "final", h = "", sg = "";
    var edges = E.map(function (e) { return [e, false]; }).concat(fin ? E2.map(function (e) { return [e, true]; }) : []);
    ["", "g", "c"].forEach(function (k) {
      h += '<marker id="' + id + k + '" class="mk' + k + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z"/></marker>';
    });
    h = "<defs>" + h + "</defs><g>";
    edges.forEach(function (x) {
      var e = x[0], c = curve(e), both = e[5] === "b", cls = "ed" + (x[1] ? " is-new" : "");
      var out = '<g class="' + cls + '" data-a="' + e[0] + '" data-b="' + e[2] + '"><path d="' + c.d + '" marker-end="url(#' + id + (x[1] ? "g" : "") + ')"' + (both ? ' marker-start="url(#' + id + ')"' : "") + "/>";
      if (e[5] === "d") {
        var m = c.at(.5), n = c.at(.53), a = Math.atan2(n[1] - m[1], n[0] - m[0]) * 180 / Math.PI;
        out += '<path class="dl" transform="translate(' + m + ") rotate(" + a + ')" d="M-4 -11 V11 M4 -11 V11"/>';
      }
      var spot = function (pt, d, o) { // beside the arrowhead, on the side the line comes from
        var sx = o[0] < pt[0] ? -17 : 17, sy = o[1] > pt[1] ? 17 : -17, flip = e[7] === "flip" ? -1 : 1, far = e[7] === "far" ? 46 : 22;
        return [pt[0] + d[0] * 24 + (d[0] ? 0 : sx * flip), pt[1] + d[1] * far + (d[0] ? sy * flip : 0)];
      };
      var s1 = spot(c.q, c.db, c.p); out += sign(s1[0], s1[1], e[4]);
      if (both) { var s2 = spot(c.p, c.da, c.q); out += sign(s2[0], s2[1], e[6]); }
      h += out + "</g>";
    });
    h += "</g><g>";
    var marks = function (M, extra) { Object.keys(M).forEach(function (k) { h += '<g class="mr ' + extra + (k[0] === "B" ? " is-b" : " is-r") + '" data-m="' + k + '" transform="translate(' + M[k] + ')"><circle r="24"/><text y="6">' + k + "</text></g>"; }); };
    marks(MARK, ""); if (fin) marks(MARK2, "is-new");
    h += "</g><g>";
    Object.keys(N).forEach(function (k) {
      var isNew = NEW.indexOf(k) > -1; if (isNew && !fin) return;
      var n = N[k], cold = fin && k === "st", ln = (cold ? "Cold|Storage" : n[2]).split("|");
      h += '<g class="nd' + (isNew || cold ? " is-new" : "") + (cold ? " is-cold" : "") + '" data-n="' + k + '" transform="translate(' + n[0] + " " + n[1] + ')"><rect x="' + -W / 2 + '" y="' + -H / 2 + '" width="' + W + '" height="' + H + '" rx="14"/>' +
        ln.map(function (t, i) { return '<text y="' + (ln.length > 1 ? (i ? 18 : -3) : 7) + '">' + t + "</text>"; }).join("") + "</g>";
    });
    var label = { loops: "Causal loop diagram of the flower market with " + (Object.keys(N).length - NEW.length) + " linked factors", gaps: "Causal loop diagram with the four gaps marked", final: "Final causal loop diagram: cold storage and nine new factors around NGOs and small businesses are added in green" }[mode];
    return '<svg viewBox="' + (fin ? "392 0 1636 1420" : "428 0 1600 1080") + '" role="img" aria-label="' + label + '">' + h + "</g></svg>";
  }

  function chainHTML(items) { return '<ol class="fw-steps">' + items.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ol>"; }

  $$("[data-fw-map]").forEach(function (box) {
    var mode = box.dataset.fwMap, h = "", btn = function (k, on, t) { return '<button type="button" data-k="' + k + '" aria-pressed="' + on + '">' + t + "</button>"; };
    if (mode === "loops") h = btn("", true, "Whole map") + LOOPS.map(function (l) { return btn(l[0], false, '<i class="' + (l[0][0] === "B" ? "is-b" : "is-r") + '">' + l[0] + "</i>" + l[1]); }).join("");
    if (mode === "gaps") h = btn("", true, "All four") + GAPS.map(function (g, i) { return btn(g[0], false, '<i class="g' + (i + 1) + '">' + g[0] + "</i>" + g[1]); }).join("");
    if (mode === "final") h = btn("", true, "Whole system") + btn("new", false, "Only what we added");
    box.innerHTML = '<div class="fw-chips" role="group" aria-label="Highlight on the map">' + h + '</div><div class="fw-map-view" tabindex="0" role="region" aria-label="System map, scrolls sideways on small screens">' + draw(mode) + '</div><p class="fw-map-key"><span><b>+</b> moves the same way</span><span><b>−</b> moves the opposite way</span><span><b>||</b> takes time</span><span class="swipe">Swipe the map to see more</span></p><div class="fw-map-say" aria-live="polite"></div>';
    var svg = $("svg", box), say = $(".fw-map-say", box), btns = $$(".fw-chips button", box);

    function light(ids, tone, pairs, marks) {
      svg.classList.toggle("has-on", !!ids);
      svg.dataset.tone = tone || "";
      $$(".nd", svg).forEach(function (n) { n.classList.toggle("on", !!ids && ids.indexOf(n.dataset.n) > -1); });
      $$(".mr", svg).forEach(function (m) { m.classList.toggle("on", !!marks && marks(m)); });
      $$(".ed", svg).forEach(function (e) { e.classList.toggle("on", !!ids && pairs(e)); });
    }
    function gapAll() {
      $$(".nd", svg).forEach(function (n) {
        GAPS.forEach(function (g, i) { if (g[2].indexOf(n.dataset.n) > -1) n.classList.add("g" + (i + 1)); });
      });
    }
    function show(k) {
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.k === k ? "true" : "false"); });
      if (mode === "loops") {
        var l = LOOPS.filter(function (x) { return x[0] === k; })[0];
        if (!l) { light(null); say.innerHTML = "<p>The loops overlap. Customer satisfaction and sales volume sit at the crossing of most of them.</p>"; return; }
        var ids = l[2];
        light(ids, k[0] === "B" ? "b" : "r", function (e) {
          for (var i = 1; i < ids.length; i++) if ((e.dataset.a === ids[i - 1] && e.dataset.b === ids[i]) || (e.dataset.b === ids[i - 1] && e.dataset.a === ids[i])) return true;
          return false;
        }, function (m) { return m.dataset.m === k; });
        say.innerHTML = "<p><b>" + l[1] + "</b> · " + (k[0] === "B" ? "Balancing" : "Reinforcing") + " loop</p>" + chainHTML(ids.map(sentence));
      }
      if (mode === "gaps") {
        var g = GAPS.filter(function (x) { return x[0] === k; })[0];
        if (!g) { light(null); say.innerHTML = '<ul class="fw-gaplist">' + GAPS.map(function (x, i) { return '<li class="g' + (i + 1) + '"><b>' + x[1] + "</b><span>" + x[3] + "</span></li>"; }).join("") + "</ul>"; return; }
        light(g[2], "g", function (e) { return g[2].indexOf(e.dataset.a) > -1 && g[2].indexOf(e.dataset.b) > -1; });
        say.innerHTML = "<p><b>" + g[1] + "</b></p><p>" + g[3] + "</p><p class=\"fw-tag\">The loop that would close it</p>" + chainHTML(g[4]);
      }
      if (mode === "final") {
        if (!k) { light(null); say.innerHTML = "<p>Investment is the hinge: the vendor’s own loop and the new green loops both run through it.</p>"; return; }
        light(NEW.concat(["st", "iv"]), "n", function (e) { return e.classList.contains("is-new"); }, function (m) { return m.classList.contains("is-new"); });
        say.innerHTML = "<p><b>What we added.</b> The NGO or small business buys waste flowers, which pays the vendor. It turns them into new products, and its income pays for operations, supply and a wider market.</p>";
      }
    }
    if (mode === "gaps") gapAll();
    btns.forEach(function (b) { b.addEventListener("click", function () { show(b.dataset.k); }); });
    show("");
  });
})();
