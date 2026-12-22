/* =====================================================================
   Immersive Technologies (trend research) case study: page-only interactions.
   Everything is manual: nothing plays by itself. Works with a mouse, touch
   and the keyboard, and respects reduced motion.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(el);
    return el;
  }

  /* ---------- Shared: tabs (arrow keys, Home/End) ---------- */
  function tabs(box, after) {
    var ts = $$("[role=tab]", box);
    function select(i, focus) {
      ts.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = j !== i;
      });
      if (focus) ts[i].focus();
      if (after) after(i, ts);
    }
    ts.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = ts.length, to = null;
        if (k === "ArrowRight" || k === "ArrowDown") to = (i + 1) % n;
        else if (k === "ArrowLeft" || k === "ArrowUp") to = (i - 1 + n) % n;
        else if (k === "Home") to = 0;
        else if (k === "End") to = n - 1;
        if (to !== null) { e.preventDefault(); select(to, true); }
      });
    });
    return select;
  }

  /* ---------- Zoomable images: reachable by keyboard ---------- */
  $$(".zoom").forEach(function (z) {
    var im = $("img", z); if (!im) return;
    z.tabIndex = 0; z.setAttribute("role", "button");
    z.setAttribute("aria-label", "Open larger image: " + im.alt);
    z.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); z.click(); } });
  });

  /* ---------- Cover: the ring leans towards the pointer ---------- */
  var cover = $(".tr-cover");
  if (cover && !reduce && window.matchMedia("(hover: hover)").matches) {
    cover.addEventListener("pointermove", function (e) {
      var r = cover.getBoundingClientRect();
      cover.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      cover.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
    cover.addEventListener("pointerleave", function () { cover.style.setProperty("--mx", 0); cover.style.setProperty("--my", 0); });
  }

  /* ---------- Depth of immersion ---------- */
  var depth = $("[data-tr-depth]");
  if (depth) {
    var pick = tabs(depth, function (i) { depth.dataset.on = i; });
    $$(".tr-depth-art circle[class]", depth).forEach(function (c) {
      c.addEventListener("click", function () { pick(+c.getAttribute("class").slice(1) - 1); });
    });
  }

  /* ---------- PESTEL wheeling: threads from the chosen letter ---------- */
  var pestel = $("[data-tr-pestel]");
  if (pestel) {
    var art = $("svg", pestel);
    var thread = function (i, ts) {
      var at = ts.map(function (t) { return [parseFloat(t.style.getPropertyValue("--x")), parseFloat(t.style.getPropertyValue("--y"))]; });
      art.textContent = "";
      at.forEach(function (p, j) {
        if (j !== i) svg("path", { d: "M" + at[i] + "L" + p, style: "transform-origin:" + at[i][0] + "% " + at[i][1] + "%" }, art);
      });
    };
    tabs(pestel, thread);
    thread(0, $$("[role=tab]", pestel));
  }

  /* ---------- CIPHER ---------- */
  var cipher = $("[data-tr-cipher]");
  if (cipher) tabs(cipher);

  /* ---------- Future forces wheel ---------- */
  var FORCES = [
    [["Government", "Safety, biometrics, emotional data and age limits all need rules.", "Public XR for education, health and city planning.", "New policies on virtual property, identity and tax."],
     ["Wealth|distribution", "XR can open up access, or make inequality deeper.", "Large creator economies and immersive jobs.", "A real risk of monopolies."],
     ["Media and|telecoms", "5G, 6G and edge computing make deeper media possible.", "Volumetric, spatial and emotion-adaptive formats.", "Telecom companies become gatekeepers."],
     ["Economy", "An “immersive economy” across training, tourism, retail and remote work.", "Productivity gains from digital twins and simulation.", "Some skills are displaced and new professions appear."],
     ["Education", "XR becomes part of mainstream teaching.", "Lessons adapt to each learner and are easier to access.", "New roles, such as XR educators and 3D curriculum designers."],
     ["Demographics", "Ageing populations drive XR for therapy and company.", "Gen Alpha grows up native to XR.", "Experiences need to be multilingual and inclusive."],
     ["Environment", "Less travel, but more energy used by data centres.", "Digital twins help with climate planning and disaster response.", "Nature simulations bring distant places closer."],
     ["Infrastructure", "Resilient networks, sensors, XR hubs and public booths.", "Huge demand for memory and storage.", "Identity theft, deepfakes and outages become bigger threats."],
     ["Public|health", "XR supports therapy, rehabilitation and mental health.", "Emotional sensing could flag problems early.", "It can also lead to addiction, manipulation and harm."],
     ["Geopolitics", "Countries compete over XR standards, data and sovereignty.", "Uses in the military, defence and diplomacy.", "Heritage XR becomes a form of soft power."]],
    [["Materials", "Light, skin-safe and recyclable materials.", "Soft haptics, flexible optics and sensory surfaces.", "Better batteries and better control of heat."],
     ["Manufacturing", "Modular, customisable and 3D-printed devices.", "Regional supply chains.", "Inclusive hardware that can be made at scale."],
     ["Technology", "XR meets AI, biometrics and brain–computer interfaces.", "Identities and avatars move between platforms.", "Hyper-real avatars, procedural worlds and spatial operating systems."],
     ["Ethics", "Rules for biometric and emotional data.", "Avoiding surveillance, bias and exclusion.", "Who owns a digital self, or a memory?"],
     ["Aesthetics", "Design for all the senses, not only sight.", "Interfaces that adapt to emotion.", "Styles shaped by local heritage."],
     ["Culture", "Festivals, ceremonies and memorials held in XR.", "Shared digital culture matters more than location.", "Risks of sameness and of taking culture out of context."],
     ["Semiotics", "New languages of gesture and space.", "Icons that everyone can read.", "Symbols of memory shift from “frozen” to “fluid”."],
     ["Behaviours", "New norms for presence, intimacy and how avatars behave.", "Short sessions and good manners with shared devices.", "Dissociation, escapism and overuse."],
     ["Rituals", "Virtual birthdays, funerals and worship.", "Spaces for grief and rooms for memory.", "Hybrid rituals, part physical and part digital."],
     ["Interactions", "Gesture, gaze, touch and voice work together.", "AI helps to translate, moderate and adapt to emotion.", "Interaction blends across devices and objects."]]
  ];
  var wheel = $("[data-tr-wheel]");
  if (wheel) {
    var W = $(".tr-wheel-art", wheel), sel = $("select", wheel), say = $(".tr-wheel-say", wheel), segs = [], RING = ["Inner ring: the systems around it", "Outer ring: what people make, touch and do"];
    var R = [[78, 198], [203, 296]], step = Math.PI * 2 / 10;
    var P = function (r, a) { return (r * Math.sin(a)).toFixed(1) + " " + (-r * Math.cos(a)).toFixed(1); };
    FORCES.forEach(function (ring, k) {
      var og = document.createElement("optgroup"); og.label = k ? "Outer ring" : "Inner ring"; sel.appendChild(og);
      ring.forEach(function (f, i) {
        var a0 = (i - .5) * step, a1 = (i + .5) * step, r0 = R[k][0], r1 = R[k][1], n = segs.length, name = f[0].replace("|", " ");
        var g = svg("g", { "class": "seg r" + k, role: "button", tabindex: n ? -1 : 0, "aria-pressed": "false", "aria-label": name }, W);
        svg("path", { d: "M" + P(r0, a0) + "A" + r0 + " " + r0 + " 0 0 1 " + P(r0, a1) + "L" + P(r1, a1) + "A" + r1 + " " + r1 + " 0 0 0 " + P(r1, a0) + "Z" }, g);
        var rm = k ? 252 : 146 + 12 * Math.abs(Math.cos(i * step)), lines = f[0].split("|"), tx = rm * Math.sin(i * step), ty = -rm * Math.cos(i * step);
        lines.forEach(function (l, j) {
          svg("text", { x: tx.toFixed(1), y: (ty + 5 + (j - (lines.length - 1) / 2) * 16).toFixed(1) }, g).textContent = l;
        });
        var o = document.createElement("option"); o.value = n; o.textContent = name; og.appendChild(o);
        segs.push({ g: g, f: f, k: k, name: name });
        g.addEventListener("click", function () { show(n); });
        g.addEventListener("keydown", function (e) {
          var to = null;
          if (e.key === "ArrowRight" || e.key === "ArrowDown") to = (n + 1) % 20;
          else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = (n + 19) % 20;
          else if (e.key === "Enter" || e.key === " ") to = n;
          if (to !== null) { e.preventDefault(); show(to); segs[to].g.focus(); }
        });
      });
    });
    var hub = svg("g", { "class": "hub" }, W);
    svg("circle", { r: 72 }, hub);
    svg("text", { y: -4 }, hub).textContent = "Immersive";
    svg("text", { y: 18 }, hub).textContent = "tech";
    var show = function (n) {
      segs.forEach(function (s, j) { s.g.setAttribute("aria-pressed", j === n ? "true" : "false"); s.g.setAttribute("tabindex", j === n ? 0 : -1); });
      sel.value = n;
      var s = segs[n], box = document.createElement("div"), t, h, u;
      t = document.createElement("p"); t.className = "tr-tag"; t.textContent = RING[s.k];
      h = document.createElement("p"); h.className = "tr-name"; h.textContent = s.name;
      u = document.createElement("ul"); u.className = "pj-list";
      s.f.slice(1).forEach(function (x) { var l = document.createElement("li"); l.textContent = x; u.appendChild(l); });
      box.appendChild(t); box.appendChild(h); box.appendChild(u);
      say.textContent = ""; say.appendChild(box);
    };
    sel.addEventListener("change", function () { show(+sel.value); });
    show(0);
  }

  /* ---------- Ten futures + Futures Cone (linked both ways) ---------- */
  var futs = $("[data-tr-futs]"), cone = $("[data-tr-cone]");
  var goTo = function (el) { el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); };
  if (futs && cone) {
    var pickF = tabs(futs), ids = $$("[role=tab]", futs).map(function (t) { return t.id.slice(4); });
    var openFuture = function (id) { pickF(ids.indexOf(id)); goTo(futs); };
    var bands = $$(".tr-cone-bands button", cone);
    var showBand = function (b) {
      cone.dataset.on = b;
      bands.forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.b === b ? "true" : "false"); });
      $$("[data-bp]", cone).forEach(function (p) { p.hidden = p.dataset.bp !== b; });
      $$(".tr-dot", cone).forEach(function (d) { d.classList.toggle("on", d.dataset.b.split(" ").indexOf(b) > -1); });
    };
    bands.forEach(function (x) { x.addEventListener("click", function () { showBand(x.dataset.b); }); });
    $$(".tr-cone-art path", cone).forEach(function (p) {
      var b = (p.getAttribute("class") || "").slice(2);
      if (b !== "axis") p.addEventListener("click", function () { showBand(b); });
    });
    $$(".tr-dot", cone).forEach(function (d) {
      var name = $("#fut-" + d.dataset.f).textContent.replace(/^\d+/, "");
      svg("title", {}, d).textContent = name;
      d.addEventListener("click", function () { openFuture(d.dataset.f); });
    });
    $$("[data-go]", cone).forEach(function (b) {
      b.addEventListener("click", function () { openFuture(b.dataset.go); });
      var dot = $('.tr-dot[data-f="' + b.dataset.go + '"]', cone);
      ["pointerenter", "focus"].forEach(function (e) { b.addEventListener(e, function () { dot.classList.add("hot"); }); });
      ["pointerleave", "blur"].forEach(function (e) { b.addEventListener(e, function () { dot.classList.remove("hot"); }); });
    });
    $$("[data-cone]", futs).forEach(function (b) { b.addEventListener("click", function () { showBand(b.dataset.cone); goTo(cone); }); });
    showBand("preferable");
  }
})();
