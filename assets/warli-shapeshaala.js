/* =====================================================================
   Warli Shapeshaala case study: page-only interactions.
   Every piece is manual (nothing moves by itself, apart from the question
   timer once a player starts a question), works with a mouse, touch and
   the keyboard, and respects reduced motion.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVG = "http://www.w3.org/2000/svg";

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
  function simpleTabs(box, after) {
    var tabs = $$("[role=tab]", box);
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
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

  /* ---------- Cover: the dance circle turns as the page scrolls ---------- */
  var ring = $("[data-wl-ring]");
  if (ring && !reduce) {
    var raf = 0;
    var turn = function () { raf = 0; ring.style.setProperty("--rot", (window.scrollY * 0.09).toFixed(2) + "deg"); };
    addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(turn); }, { passive: true });
  }

  /* ---------- Two ideas: Venn ---------- */
  $$("[data-wl-venn]").forEach(function (box) {
    simpleTabs(box, function (i, tabs) { box.dataset.on = tabs[i].dataset.k; });
    box.dataset.on = "b";
  });

  /* ---------- The word, in three parts ---------- */
  $$("[data-wl-word]").forEach(function (box) {
    var btns = $$("button", box), say = $(".wl-word-say", box);
    btns.forEach(function (b) {
      var pick = function () {
        btns.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        say.textContent = b.dataset.say;
      };
      b.addEventListener("click", pick);
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pick(); });
    });
  });

  /* ---------- Evidence: filter by theme ---------- */
  $$("[data-wl-ev]").forEach(function (box) {
    var btns = $$(".wl-chips button", box), items = $$(".wl-ev-list li", box);
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.dataset.t;
        btns.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        items.forEach(function (li) {
          var show = t === "all" || li.dataset.t === t;
          li.hidden = !show;
          li.classList.remove("pop");
          if (show && !reduce) { void li.offsetWidth; li.classList.add("pop"); }
        });
      });
    });
  });

  /* ---------- Methodology: two groups of students ---------- */
  $$("[data-wl-groups]").forEach(function (box) {
    var dots = $(".wl-dots", box), figs = [];
    for (var k = 0; k < 60; k++) {
      var s = document.createElementNS(SVG, "svg");
      s.setAttribute("viewBox", "-12 -20 24 36");
      s.style.setProperty("--i", k);
      var u = document.createElementNS(SVG, "use");
      u.setAttribute("href", "#wl-man");
      u.setAttribute("x", "-12"); u.setAttribute("y", "-20"); u.setAttribute("width", "24"); u.setAttribute("height", "36");
      s.appendChild(u); dots.appendChild(s); figs.push(s);
    }
    var paint = function (i) {
      figs.forEach(function (f, k) { var left = (k % 12) < 6; f.classList.toggle("on", i === 0 ? left : !left); });
    };
    simpleTabs(box, paint);
    paint(0);
  });

  /* ---------- Why Warli: build a dancer from shapes ---------- */
  $$("[data-wl-build]").forEach(function (box) {
    var parts = $$(".wl-build-stage .p", box), steps = $$(".wl-build-steps li", box);
    var add = $("[data-add]", box), reset = $("[data-reset]", box), say = $(".wl-build-say", box);
    var stage = $(".wl-build-stage", box);
    var tally = { c: $("[data-n=c]", box), t: $("[data-n=t]", box), l: $("[data-n=l]", box) };
    var adds = [{ c: 1 }, { t: 1 }, { t: 1 }, { l: 4 }, { l: 4 }];
    var notes = [
      "A circle for the head. In Warli art the circle is also the sun and the moon.",
      "A triangle, point down. Its tip will meet the next triangle at the waist.",
      "A second triangle, point up. Two triangles, one shared corner: the body.",
      "Four lines for the arms, bent at the elbows.",
      "Four lines for the legs. One circle, two triangles and eight lines make a dancer."
    ];
    var n = 0, count = { c: 0, t: 0, l: 0 };
    var paint = function () {
      parts.forEach(function (p, k) { p.classList.toggle("on", k < n); p.classList.toggle("ghost", k >= n); });
      steps.forEach(function (s, k) { s.classList.toggle("done", k < n); s.classList.toggle("now", k === n - 1); });
      var words = { c: ["circle", "circles"], t: ["triangle", "triangles"], l: ["line", "lines"] };
      Object.keys(tally).forEach(function (key) { tally[key].textContent = count[key]; $("[data-w=" + key + "]", box).textContent = words[key][count[key] === 1 ? 0 : 1]; });
      add.disabled = n >= parts.length;
      add.textContent = n >= parts.length ? "Dancer complete" : "Add the next shape";
      stage.classList.toggle("done", n >= parts.length);
    };
    add.addEventListener("click", function () {
      if (n >= parts.length) return;
      var a = adds[n];
      Object.keys(a).forEach(function (key) {
        count[key] += a[key];
        var chip = tally[key].parentNode; chip.classList.remove("bump"); void chip.offsetWidth; chip.classList.add("bump");
      });
      say.textContent = notes[n];
      n++; paint();
    });
    reset.addEventListener("click", function () {
      n = 0; count = { c: 0, t: 0, l: 0 };
      say.textContent = "Press “Add the next shape” to begin.";
      paint(); add.focus();
    });
    paint();
  });

  /* ---------- The tri-fold card: open it layer by layer ---------- */
  $$("[data-wl-fold]").forEach(function (box) {
    simpleTabs(box, function (i, tabs) { box.dataset.layer = tabs[i].dataset.layer; });
  });

  /* ---------- Play a round ---------- */
  var SHAPES = {
    circle: { name: "a circle", d: "M50 16 A34 34 0 1 1 49.9 16 Z" },
    triangle: { name: "a triangle", d: "M16 82 L50 18 L84 82 Z" },
    square: { name: "a square", d: "M20 20 H80 V80 H20 Z" },
    rectangle: { name: "a rectangle", d: "M12 30 H88 V70 H12 Z" },
    rhombus: { name: "a rhombus", d: "M50 12 L84 50 L50 88 L16 50 Z" },
    semicircle: { name: "a semicircle", d: "M14 66 A36 36 0 0 1 86 66 Z" }
  };
  var ART = {
    hut: {
      name: "a hut",
      q: "One morning in the Warli village, Bhuvan came out of his hut with a pouch of 40 millet seeds. One bird sat on the roof, three pecked at the ground and three flew in the sky. Bhuvan gave 4 seeds to each bird and 10 seeds to the hungry village cow. <b>How many seeds does Bhuvan have left?</b>",
      a: 2, why: "7 birds × 4 seeds = 28 seeds. Add 10 for the cow and that is 38. 40 − 38 = 2 seeds left."
    },
    tree: {
      name: "a tree",
      q: "A Warli tree has 6 triangle leaves on each side of its trunk. <b>How many leaves does the tree have in all?</b>",
      a: 12, why: "6 leaves on each side, and two sides: 6 × 2 = 12 leaves."
    },
    dancer: {
      name: "a dancer",
      q: "Every Warli dancer is drawn with 1 circle and 2 triangles. <b>How many shapes do you need to draw 4 dancers?</b>",
      a: 12, why: "3 shapes for each dancer, and 4 dancers: 3 × 4 = 12 shapes."
    }
  };

  $$("[data-wl-game]").forEach(function (game) {
    var grid = $(".wl-game-grid", game), log = $(".wl-game-log", game), score = $(".wl-game-score b", game);
    var qBox = $(".wl-game-q", game), qText = $("[data-q-text]", game), qTag = $("[data-q-tag]", game);
    var form = $(".wl-game-form", game), input = $("input", form), qSay = $(".wl-game-say", game);
    var timer = $(".wl-timer", game), tLabel = $("b", timer), tBar = $("i", timer);
    var cards = [], open = [], kept = 0, busy = false, current = null, tick = 0, left = 120;

    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function label(c) {
      var s = "Card with " + SHAPES[c.shape].name;
      if (c.el.classList.contains("kept")) return s + ": " + (c.side === "l" ? "left" : "right") + " half of " + ART[c.art].name + ", kept";
      if (c.el.classList.contains("open")) return s + ": " + (c.side === "l" ? "left" : "right") + " half of " + ART[c.art].name;
      return s + ". Bottom flap closed.";
    }
    function relabel() { cards.forEach(function (c) { c.el.setAttribute("aria-label", label(c)); }); }

    function build() {
      clearInterval(tick);
      grid.innerHTML = ""; cards = []; open = []; kept = 0; busy = false; current = null;
      game.classList.remove("won"); qBox.hidden = true; score.textContent = "0";
      var shapes = shuffle(Object.keys(SHAPES));
      var deck = shuffle([["hut", "l"], ["hut", "r"], ["tree", "l"], ["tree", "r"], ["dancer", "l"], ["dancer", "r"]]);
      deck.forEach(function (d, k) {
        var c = { art: d[0], side: d[1], shape: shapes[k] };
        var b = document.createElement("button");
        b.type = "button"; b.className = "wl-card";
        var vb = d[1] === "l" ? "0 0 100 200" : "100 0 100 200";
        var pr = d[1] === "l" ? "xMaxYMid meet" : "xMinYMid meet";
        b.innerHTML =
          '<span class="wl-card-in">' +
            '<span class="wl-card-f"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="' + SHAPES[c.shape].d + '"/></svg></span>' +
            '<span class="wl-card-b"><svg viewBox="' + vb + '" preserveAspectRatio="' + pr + '" aria-hidden="true"><use href="#wl-' + d[0] + '" width="200" height="200"/></svg></span>' +
          "</span>";
        c.el = b;
        b.addEventListener("click", function () { pick(c); });
        grid.appendChild(b); cards.push(c);
      });
      relabel();
      log.textContent = "Choose your first card.";
    }

    function pick(c) {
      if (busy || c.el.classList.contains("kept") || c.el.classList.contains("open")) return;
      c.el.classList.add("open"); open.push(c); relabel();
      if (open.length === 1) qBox.hidden = true;
      if (open.length === 1) { log.textContent = "You opened " + SHAPES[c.shape].name + ": " + (c.side === "l" ? "the left" : "the right") + " half of " + ART[c.art].name + ". Choose a second card."; return; }
      var a = open[0], b = open[1];
      busy = true;
      if (a.art === b.art) {
        current = [a, b];
        log.textContent = "The halves match: " + ART[a.art].name + ". Solve the question to keep the pair.";
        ask(a.art);
      } else {
        log.textContent = "No match: " + ART[a.art].name + " and " + ART[b.art].name + ". Both cards go back where they were.";
        setTimeout(function () {
          [a, b].forEach(function (x) { x.el.classList.remove("open"); x.el.classList.add("miss"); setTimeout(function () { x.el.classList.remove("miss"); }, 500); });
          open = []; busy = false; relabel();
        }, reduce ? 600 : 1300);
      }
    }

    function setTime() {
      tLabel.textContent = Math.floor(left / 60) + ":" + ("0" + (left % 60)).slice(-2);
      tBar.style.setProperty("--left", (left / 120).toFixed(3));
      timer.classList.toggle("late", left <= 20);
    }
    function ask(art) {
      qTag.textContent = "It’s a match: " + ART[art].name;
      qText.innerHTML = ART[art].q;
      qSay.textContent = ""; qSay.className = "wl-game-say small";
      input.value = ""; input.disabled = false; $("button", form).disabled = false;
      qBox.hidden = false;
      left = 120; setTime(); clearInterval(tick);
      tick = setInterval(function () {
        left--; setTime();
        if (left <= 0) { clearInterval(tick); settle(false, true); }
      }, 1000);
      input.focus({ preventScroll: true });
      qBox.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    }
    function settle(right, late) {
      clearInterval(tick);
      input.disabled = true; $("button", form).disabled = true;
      var pair = current; current = null;
      if (right) {
        pair.forEach(function (x) { x.el.classList.remove("open"); x.el.classList.add("kept"); });
        kept++; score.textContent = kept;
        qSay.className = "wl-game-say small ok";
        qSay.textContent = "Correct! " + ART[pair[0].art].why;
        log.textContent = kept === 3 ? "You kept all three pairs. That is the whole game: match, solve, keep." : "You keep the pair. Choose another card.";
        if (kept === 3) game.classList.add("won");
        open = []; busy = false; relabel();
      } else {
        qSay.className = "wl-game-say small no";
        qSay.textContent = late ? "Time is up. The pair goes back into play." : "Not quite. The pair goes back into play, so you can try it again later.";
        log.textContent = "Both cards go back into play.";
        setTimeout(function () {
          pair.forEach(function (x) { x.el.classList.remove("open"); });
          qBox.hidden = true; open = []; busy = false; relabel();
          if (pair[0].el) pair[0].el.focus({ preventScroll: true });
        }, reduce ? 900 : 1800);
      }
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!current) return;
      var v = parseInt(String(input.value).replace(/[^\d-]/g, ""), 10);
      if (isNaN(v)) { qSay.className = "wl-game-say small"; qSay.textContent = "Type a number, then press Check."; return; }
      settle(v === ART[current[0].art].a, false);
    });
    $("[data-new]", game).addEventListener("click", build);
    build();
  });
})();
