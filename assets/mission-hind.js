/* =====================================================================
   Mission Hind case study: page-only interactions.
   Every piece is manual (nothing moves by itself), works with a mouse,
   touch and the keyboard, and respects reduced motion.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Shared: roving tabs (arrow keys, Home/End) ---------- */
  function rovingTabs(tabs, onSelect) {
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
        if (k === "ArrowRight" || k === "ArrowDown") to = (i + 1) % n;
        else if (k === "ArrowLeft" || k === "ArrowUp") to = (i - 1 + n) % n;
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
  function simpleTabs(box, after) {
    var tabs = $$("[role=tab]", box), panels = panelsFor(tabs);
    return rovingTabs(tabs, function (i) {
      panels.forEach(function (p, j) { if (p) p.hidden = j !== i; });
      if (after) after(i, tabs);
    });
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

  /* ---------- Three cells: choose a cell, or trace an order through ExCon ---------- */
  $$("[data-mh-cells]").forEach(function (box) {
    var board = $(".mh-cells-board", box), token = $(".mh-token", box), log = $(".mh-cells-log", box);
    var cells = {}; $$(".mh-cell", box).forEach(function (c) { cells[c.dataset.cell] = c; });
    simpleTabs(box);
    var sendBtns = $$("[data-send]", box), busy = false;
    var colours = { blue: "#2D54E1", red: "#E12D39" };
    var msgs = {
      blue: ["Blue issues an order.", "ExCon receives it, checks it against the rules and the clock.", "Red only sees what ExCon releases: the effect, not Blue’s plan."],
      red: ["Red issues an order.", "ExCon receives it, checks it against the rules and the clock.", "Blue only sees what ExCon releases: the effect, not Red’s plan."]
    };
    function centreX(el) {
      var b = board.getBoundingClientRect(), r = el.getBoundingClientRect();
      return r.left + r.width / 2 - b.left;
    }
    function hit(el) { el.classList.remove("is-hit"); void el.offsetWidth; el.classList.add("is-hit"); }
    function move(x, ms, done) {
      token.style.transition = ms ? "transform " + ms + "ms cubic-bezier(.45,0,.2,1)" : "none";
      token.style.transform = "translateX(" + x + "px)";
      if (!ms) { done && done(); return; }
      setTimeout(done, ms);
    }
    sendBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (busy) return;
        var from = btn.dataset.send, to = from === "blue" ? "red" : "blue";
        var m = msgs[from];
        if (reduce.matches) { log.textContent = m.join(" "); hit(cells.excon); return; }
        busy = true; sendBtns.forEach(function (b) { b.disabled = true; });
        token.style.color = colours[from]; token.style.background = colours[from];
        move(centreX(cells[from]), 0);
        token.style.opacity = "1";
        log.textContent = m[0]; hit(cells[from]);
        setTimeout(function () {
          move(centreX(cells.excon), 700, function () {
            hit(cells.excon); log.textContent = m[1];
            token.style.background = "#232B1A"; token.style.color = "#232B1A";
            setTimeout(function () {
              move(centreX(cells[to]), 700, function () {
                hit(cells[to]); log.textContent = m[2];
                token.style.transition = "opacity .4s"; token.style.opacity = "0";
                busy = false; sendBtns.forEach(function (b) { b.disabled = false; });
              });
            }, 650);
          });
        }, 250);
      });
    });
  });

  /* ---------- Where our wargame sits: hover, focus or press a part of the Venn ---------- */
  $$("[data-mh-venn]").forEach(function (box) {
    var keys = $$(".mh-venn-keys button", box), hits = $$(".vn-hit [data-k]", box);
    var pins = $$(".vn-pin", box), says = $$("[data-say]", box);
    var picked = "all";
    function show(k) {
      hits.forEach(function (h) { h.classList.toggle("on", h.getAttribute("data-k") === k); });
      pins.forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-pin") === k); });
      keys.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-k") === k)); });
      says.forEach(function (s) { s.hidden = s.getAttribute("data-say") !== k; });
    }
    function pick(k) { picked = k; show(k); }
    hits.forEach(function (h) {
      var k = h.getAttribute("data-k");
      h.addEventListener("mouseenter", function () { show(k); });
      h.addEventListener("click", function () { pick(k); });
    });
    $(".mh-venn-art", box).addEventListener("mouseleave", function () { show(picked); });
    keys.forEach(function (b) {
      var k = b.getAttribute("data-k");
      b.addEventListener("click", function () { pick(k); });
      b.addEventListener("mouseenter", function () { show(k); });
      b.addEventListener("mouseleave", function () { show(picked); });
      b.addEventListener("focus", function () { show(k); });
      b.addEventListener("blur", function () { show(picked); });
    });
    show(picked);
  });

  /* ---------- Exercise stages ---------- */
  $$("[data-mh-stages]").forEach(function (box) {
    var fill = $(".mh-stages-fill", box);
    simpleTabs(box, function (i, tabs) { fill.style.setProperty("--f", (i + 1) / tabs.length); });
  });

  /* ---------- ExCon hub: hover, focus or press a node ---------- */
  $$("[data-mh-hub]").forEach(function (hub) {
    var say = hub.nextElementSibling, base = say ? say.textContent : "";
    var lines = $$(".mh-hub-lines path", hub);
    var nodes = $$(".mh-node", hub).filter(function (n) { return !n.classList.contains("is-core"); });
    var pinned = null;
    function show(n) {
      nodes.forEach(function (o, j) { o.classList.toggle("on", o === n); if (lines[j]) lines[j].classList.toggle("on", o === n); });
      if (say) say.textContent = n ? n.dataset.hub : base;
    }
    nodes.forEach(function (n) {
      n.setAttribute("aria-pressed", "false");
      n.addEventListener("mouseenter", function () { show(n); });
      n.addEventListener("mouseleave", function () { show(pinned); });
      n.addEventListener("focus", function () { show(n); });
      n.addEventListener("blur", function () { show(pinned); });
      n.addEventListener("click", function () {
        pinned = pinned === n ? null : n;
        nodes.forEach(function (o) { o.setAttribute("aria-pressed", o === pinned ? "true" : "false"); });
        show(pinned);
      });
    });
  });

  /* ---------- Simple tab sets ---------- */
  $$("[data-mh-tiers], [data-mh-phase]").forEach(function (box) { simpleTabs(box); });
  $$("[data-mh-flow]").forEach(function (box) {
    simpleTabs(box, function (i, tabs) { tabs.forEach(function (t, j) { t.classList.toggle("is-done", j < i); }); });
  });

  /* ---------- Today vs the new HMI ---------- */
  $$("[data-mh-swap]").forEach(function (box) {
    var btns = $$(".mh-seg button", box);
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        box.setAttribute("data-view", b.getAttribute("data-view"));
        btns.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      });
    });
  });

  /* ---------- EID: abstraction hierarchy (why above, how below) and skills, rules, knowledge ---------- */
  $$("[data-mh-ah]").forEach(function (box) {
    simpleTabs(box, function (i, tabs) {
      tabs.forEach(function (t, j) { t.classList.toggle("is-why", j === i - 1); t.classList.toggle("is-how", j === i + 1); });
    });
    var first = $("[role=tab]", box); if (first) first.click();
  });
  $$("[data-mh-srk]").forEach(function (box) { simpleTabs(box); });

  /* ---------- Accessibility: see the symbols without colour ---------- */
  $$("[data-mh-cb]").forEach(function (box) {
    var b = $(".mh-chipbtn", box);
    b.addEventListener("click", function () {
      var on = !box.classList.contains("is-mono");
      box.classList.toggle("is-mono", on);
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? "Show the colour again" : "See it without colour";
    });
  });

  /* ---------- Design system: the mark on each project colour, press to copy the code ---------- */
  $$("[data-mh-id]").forEach(function (box) {
    var stage = $(".mh-id-stage", box), now = $(".mh-id-now", box), cols = $$(".mh-id-pal button", box);
    var names = { "#FFFFFF": "White", "#F7F7F7": "Surface", "#242424": "Text primary", "#2D54E1": "Blue team" };
    cols.forEach(function (b) {
      b.setAttribute("aria-label", b.dataset.name + ", " + b.dataset.hex + ". Show the mark on it and copy the code");
      b.addEventListener("click", function () {
        cols.forEach(function (c) { c.classList.toggle("on", c === b); });
        stage.style.setProperty("--bg", b.dataset.hex);
        stage.style.setProperty("--fg", b.dataset.fg);
        now.textContent = (names[b.dataset.fg] || b.dataset.fg) + " on " + b.dataset.name;
        if (!reduce.matches) { stage.classList.remove("dye"); void stage.offsetWidth; stage.classList.add("dye"); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.dataset.hex).then(function () {
          b.classList.add("copied"); setTimeout(function () { b.classList.remove("copied"); }, 1400);
        }, function () {});
      });
    });
  });

  /* ---------- NDA previews: until a blurred screenshot is added, show the stand-in ---------- */
  $$("img[data-mh-optional]").forEach(function (im) {
    var miss = function () { im.classList.add("is-missing"); };
    if (im.complete && im.naturalWidth === 0) miss();
    im.addEventListener("error", miss);
  });
})();
