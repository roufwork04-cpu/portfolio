/* Project page interactions: clock, reading progress, section index,
   tabs, sideways rail, gallery viewer, lightbox, count-up stats, survey charts, collapsible blocks, card stack, design-thinking diagram, user flow tree,
   scroll reveal and copy-email. No libraries. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Clock ---------- */
  var clock = $("#clock");
  if (clock) {
    var tick = function () {
      try {
        var t = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: clock.dataset.tz }).format(new Date());
        $("b", clock).textContent = t;
      } catch (e) { clock.hidden = true; }
    };
    tick(); setInterval(tick, 15000);
  }

  /* ---------- Reading progress + section index ---------- */
  var bar = $("#progress");
  var nav = $("#pj-nav");
  var links = nav ? $$("a", nav) : [];
  var pill = nav ? $(".pj-nav-pill", nav) : null;
  var secs = links.map(function (a) { return $(a.getAttribute("href")); });
  var current = -1;

  function placeNav(i) {
    if (i === current || !pill) return;
    current = i;
    links.forEach(function (a, j) { a.classList.toggle("on", j === i); });
    if (i < 0) { pill.style.opacity = 0; return; }
    var a = links[i];
    pill.style.opacity = 1;
    pill.style.height = a.offsetHeight + "px";
    pill.style.transform = "translateY(" + a.offsetTop + "px)";
  }

  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - innerHeight;
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
    var line = innerHeight * 0.35, idx = -1;
    secs.forEach(function (s, j) { if (s && s.getBoundingClientRect().top <= line) idx = j; });
    placeNav(idx);
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", function () { current = -2; onScroll(); });
  onScroll();

  /* ---------- Tabs ---------- */
  $$("[data-tabs]").forEach(function (box) {
    var tabs = $$("[role=tab]", box);
    var panels = $$("[role=tabpanel]", box);
    var tpill = $(".pj-tabpill", box);
    function place(i) {
      var t = tabs[i];
      tpill.style.width = t.offsetWidth + "px";
      tpill.style.transform = "translateX(" + t.offsetLeft + "px)";
    }
    function show(i) {
      tabs.forEach(function (t, j) { t.setAttribute("aria-selected", j === i ? "true" : "false"); t.tabIndex = j === i ? 0 : -1; });
      panels.forEach(function (p, j) { p.hidden = j !== i; });
      place(i);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(i); });
      t.addEventListener("keydown", function (e) {
        var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!k) return;
        var n = (i + k + tabs.length) % tabs.length; show(n); tabs[n].focus();
      });
    });
    show(0);
    addEventListener("resize", function () { place(tabs.findIndex(function (t) { return t.getAttribute("aria-selected") === "true"; })); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { show(tabs.findIndex(function (t) { return t.getAttribute("aria-selected") === "true"; })); });
  });

  /* ---------- Drag-to-scroll rail ---------- */
  $$("[data-rail]").forEach(function (rail) {
    var down = false, sx = 0, sl = 0, moved = 0;
    rail.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse") return;
      down = true; moved = 0; sx = e.clientX; sl = rail.scrollLeft; rail.classList.add("drag");
    });
    addEventListener("pointermove", function (e) {
      if (!down) return;
      moved = Math.max(moved, Math.abs(e.clientX - sx));
      rail.scrollLeft = sl - (e.clientX - sx);
    });
    addEventListener("pointerup", function () { if (down) { down = false; rail.classList.remove("drag"); } });
    rail.addEventListener("click", function (e) { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
  });

  /* ---------- Rail dots + auto-scroll (like the home page photo slider) ----------
     Every [data-rail] gets a pill-dot marker over its bottom edge and moves on to the
     next card on its own. Dragging, scrolling, hovering or focusing it pauses the timer;
     it starts again a few seconds after the visitor lets go. Off when reduced motion is on. */
  $$("[data-rail]").forEach(function (rail) {
    var cards = [].slice.call(rail.children);
    $$("img", rail).forEach(function (im) {
      var miss = function () { var f = im.closest("figure"); f.classList.add("pj-missing"); f.classList.remove("zoom"); };
      if (im.complete && im.naturalWidth === 0 && im.getAttribute("src")) miss();
      im.addEventListener("error", miss);
    });
    if (cards.length < 2) return;
    var wrap = document.createElement("div");
    wrap.className = "pj-rail-wrap" + ($("figcaption", rail) ? " has-cap" : "");
    rail.parentNode.insertBefore(wrap, rail);
    wrap.appendChild(rail);
    var dots = document.createElement("div");
    dots.className = "pj-rail-dots";
    wrap.appendChild(dots);
    var ms = Math.max(2, parseFloat(rail.dataset.interval) || 4.2) * 1000;
    var cur = 0, timer = null, hold = false, seen = true, idle = null, auto = false;
    var left = function (el) { return el.offsetLeft - cards[0].offsetLeft; };
    var max = function () { return rail.scrollWidth - rail.clientWidth; };
    var mark = function (k) {
      cur = k;
      $$("button", dots).forEach(function (b, j) { b.classList.toggle("on", j === k); b.setAttribute("aria-current", j === k ? "true" : "false"); });
    };
    var go = function (k) {
      k = (k + cards.length) % cards.length;
      auto = true;
      rail.scrollTo({ left: Math.min(left(cards[k]), max()), behavior: reduce ? "auto" : "smooth" });
      mark(k);
      clearTimeout(idle); idle = setTimeout(function () { auto = false; }, 900);
    };
    var stop = function () { clearInterval(timer); timer = null; };
    var start = function () {
      stop();
      if (reduce || hold || !seen) return;
      timer = setInterval(function () { go(cur + 1); }, ms);
    };
    cards.forEach(function (c, k) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show image " + (k + 1) + " of " + cards.length);
      b.addEventListener("click", function () { go(k); start(); });
      dots.appendChild(b);
    });
    // which card is in front after a manual scroll
    var raf = 0;
    rail.addEventListener("scroll", function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        if (auto) return;
        var x = rail.scrollLeft, k = 0, best = Infinity;
        if (x >= max() - 2) k = cards.length - 1;
        else cards.forEach(function (c, j) { var d = Math.abs(left(c) - x); if (d < best) { best = d; k = j; } });
        mark(k);
        start();
      });
    }, { passive: true });
    var pause = function () { hold = true; stop(); };
    var resume = function () { hold = false; start(); };
    wrap.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pause(); });
    wrap.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") resume(); });
    rail.addEventListener("touchstart", pause, { passive: true });
    // a swipe ends in touchcancel on most phones, not touchend
    ["touchend", "touchcancel"].forEach(function (t) { rail.addEventListener(t, function () { setTimeout(resume, 2500); }, { passive: true }); });
    rail.addEventListener("focusin", pause);
    rail.addEventListener("focusout", resume);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; seen ? start() : stop(); }, { threshold: 0.4 }).observe(rail);
    }
    mark(0); start();
  });

  /* ---------- App build pipeline ([data-build]) ---------- */
  $$("[data-build]").forEach(function (box) {
    var steps = $$(".pj-build-step", box), line = $(".pj-build-line", box), phases = $$(".pj-build-phases span", box);
    var det = $(".pj-build-detail", box), dnum = $(".pj-build-dnum", det), dname = $(".pj-build-dhead b", det), dtool = $(".pj-build-dtool", det), dtext = $(".pj-build-dtext", det);
    var cur = 0;
    var centre = function (k) {
      var b = box.getBoundingClientRect(), r = $(".pj-build-ic", steps[k]).getBoundingClientRect();
      return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top };
    };
    var layout = function () {
      var a = centre(0), z = centre(steps.length - 1), c = centre(cur);
      var v = Math.abs(z.y - a.y) > Math.abs(z.x - a.x);
      // a switch between row and column jumps straight to place, without animating
      if (v !== line.classList.contains("v")) { line.classList.remove("ready"); line.classList.toggle("v", v); }
      if (!line.classList.contains("ready")) requestAnimationFrame(function () { requestAnimationFrame(function () { line.classList.add("ready"); }); });
      line.style.left = (v ? a.x - 1 : a.x) + "px";
      line.style.top = (v ? a.y : a.y - 1) + "px";
      line.style.width = (v ? 2 : z.x - a.x) + "px";
      line.style.height = (v ? z.y - a.y : 2) + "px";
      var p = v ? (c.y - a.y) / ((z.y - a.y) || 1) : (c.x - a.x) / ((z.x - a.x) || 1);
      line.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(4));
    };
    var show = function (k, quiet) {
      if (k === cur && !quiet) return;
      cur = k;
      var st = steps[k];
      steps.forEach(function (s, j) {
        s.classList.toggle("on", j === k); s.classList.toggle("done", j < k);
        $(".pj-build-node", s).setAttribute("aria-pressed", j === k ? "true" : "false");
      });
      phases.forEach(function (ph) { ph.classList.toggle("on", ph.dataset.phase === st.dataset.phase); });
      dnum.textContent = $(".pj-build-num", st).textContent;
      dname.textContent = $(".pj-build-name", st).textContent;
      dtool.textContent = $(".pj-build-tool", st).textContent;
      dtext.textContent = $(".pj-build-note", st).textContent;
      if (!quiet) { det.classList.remove("swap"); void det.offsetWidth; det.classList.add("swap"); }
      layout();
    };
    steps.forEach(function (s, k) {
      var n = $(".pj-build-node", s);
      n.addEventListener("click", function () { show(k); });
      n.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(k); });
      n.addEventListener("focus", function () { show(k); });
    });
    show(0, true);
    if ("ResizeObserver" in window) new ResizeObserver(layout).observe(box);
    else addEventListener("resize", layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  });

  /* ---------- Gallery viewer ---------- */
  var viewer = $("#viewer");
  if (viewer) {
    var shots = $$(".pj-viewer-stage img", viewer);
    var cap = $("#viewer-cap"), num = $("#viewer-num");
    var at = 0, timer = null;
    var go = function (i) {
      at = (i + shots.length) % shots.length;
      shots.forEach(function (im, j) { im.classList.toggle("on", j === at); });
      cap.textContent = shots[at].dataset.cap || "";
      num.textContent = (at + 1) + " / " + shots.length;
    };
    var auto = function () { clearInterval(timer); if (!reduce) timer = setInterval(function () { go(at + 1); }, 4200); };
    $$("[data-step]", viewer).forEach(function (b) {
      b.addEventListener("click", function () { go(at + Number(b.dataset.step)); auto(); });
    });
    viewer.addEventListener("mouseenter", function () { clearInterval(timer); });
    viewer.addEventListener("mouseleave", auto);
    go(0); auto();
  }

  /* ---------- Lightbox ---------- */
  var lb = $("#lb"), lbImg = lb ? $("img", lb) : null, lastFocus = null;
  function openLb(src, alt) {
    lastFocus = document.activeElement;
    lbImg.src = src; lbImg.alt = alt || "";
    var root = document.documentElement;
    root.style.setProperty("--sbw", window.innerWidth - root.clientWidth + "px"); // no sideways jump when the scrollbar goes
    lb.hidden = false; document.body.style.overflow = "hidden";
    $(".lb-close", lb).focus();
  }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ""; document.documentElement.style.removeProperty("--sbw"); if (lastFocus) lastFocus.focus(); }
  if (lb) {
    document.addEventListener("click", function (e) {
      var z = e.target.closest(".zoom, .pj-viewer-stage");
      if (!z || e.defaultPrevented) return;
      var im = z.classList.contains("pj-viewer-stage") ? $("img.on", z) : (e.target.tagName === "IMG" ? e.target : $("img", z));
      if (im) openLb(im.currentSrc || im.src, im.alt);
    });
    lb.addEventListener("click", closeLb);
    addEventListener("keydown", function (e) { if (e.key === "Escape" && !lb.hidden) closeLb(); });
    // keep the keyboard inside the viewer while it is open
    lb.addEventListener("keydown", function (e) { if (e.key === "Tab") { e.preventDefault(); $(".lb-close", lb).focus(); } });
    // images that open larger can be reached with the keyboard too (pages whose own script already does this are skipped)
    document.addEventListener("DOMContentLoaded", function () {
      $$(".zoom").forEach(function (z) {
        var im = $("img", z);
        if (!im || z.hasAttribute("tabindex") || im.hasAttribute("tabindex")) return;
        z.tabIndex = 0; z.setAttribute("role", "button");
        z.setAttribute("aria-label", "Open larger image: " + (im.alt || "image"));
        z.addEventListener("keydown", function (e) {
          if (e.target === z && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); im.click(); }
        });
      });
    });
  }

  /* ---------- Count-up stats ---------- */
  function countUp(el) {
    var end = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length;
    if (reduce) return;
    var t0 = null;
    var step = function (t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (end * e).toFixed(dec) + "%";
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Card stack: one item at a time ----------
     [data-stack] > [data-stack-item]..., with [data-stack-prev] / [data-stack-next]
     and .pj-stack-count b in the same .pj-panel (or parent). */
  $$("[data-stack]").forEach(function (stack) {
    var items = $$("[data-stack-item]", stack);
    var scope = stack.closest(".pj-panel") || stack.parentNode;
    var prev = $("[data-stack-prev]", scope), next = $("[data-stack-next]", scope), count = $(".pj-stack-count b", scope);
    var cur = 0;
    function go(k, dir) {
      cur = (k + items.length) % items.length;
      items.forEach(function (it, i) {
        it.hidden = i !== cur;
        it.classList.remove("in-next", "in-prev");
        if (i === cur && !reduce) { void it.offsetWidth; it.classList.add(dir < 0 ? "in-prev" : "in-next"); }
      });
      if (count) count.textContent = cur + 1;
    }
    if (prev) prev.addEventListener("click", function () { go(cur - 1, -1); });
    if (next) next.addEventListener("click", function () { go(cur + 1, 1); });
    stack.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") go(cur + 1, 1);
      if (e.key === "ArrowLeft") go(cur - 1, -1);
    });
  });

  /* ---------- Design thinking process ([data-dt]) ----------
     Stages draw in on scroll. Manual only: hover, tap or focus picks a stage.
     The selected stage fills the detail card and lights its loop-back arcs. */
  $$("[data-dt]").forEach(function (box) {
    var stages = $$(".pj-dt-stage", box), arcs = $$(".pj-dt-arcs path", box), phases = $$(".pj-dt-phases span", box);
    var det = $(".pj-dt-detail", box), cur = -1;
    stages.forEach(function (st, i) {
      $(".pj-dt-node", st).style.setProperty("--i", i);
      $(".pj-dt-ring circle", st).style.setProperty("--i", i);
      $(".pj-dt-note", st).dataset.name = $(".pj-dt-name", st).textContent;
      $(".pj-dt-node", st).setAttribute("aria-label", $(".pj-dt-name", st).textContent); // the visible name is hidden on phones
    });
    function pick(i) {
      if (i === cur) return;
      cur = i;
      var st = stages[i], note = $(".pj-dt-note", st), back = $(".pj-dt-back", note);
      stages.forEach(function (s, j) { $(".pj-dt-node", s).setAttribute("aria-pressed", j === i ? "true" : "false"); });
      box.classList.add("has-on");
      arcs.forEach(function (a) { a.classList.toggle("on", +a.dataset.from === i); });
      phases.forEach(function (p) { p.classList.toggle("on", p.dataset.phase === st.dataset.phase); });
      $(".pj-dt-dnum", det).textContent = "0" + (i + 1);
      $(".pj-dt-dhead b", det).textContent = $(".pj-dt-name", st).textContent;
      $(".pj-dt-dhead .pj-dt-phase", det).textContent = st.dataset.phase;
      var txt = Array.prototype.filter.call(note.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.textContent; }).join("").trim();
      $(".pj-dt-dtext", det).textContent = txt;
      $(".pj-dt-dback", det).textContent = back ? back.textContent : "Where the process starts.";
      if (!reduce) { det.classList.remove("swap"); void det.offsetWidth; det.classList.add("swap"); }
    }
    stages.forEach(function (st, i) {
      var b = $(".pj-dt-node", st);
      b.addEventListener("mouseenter", function () { pick(i); });
      b.addEventListener("focus", function () { pick(i); });
      b.addEventListener("click", function () { pick(i); });
    });
    pick(0);
    function start() { box.classList.add("drawn"); }
    if ("IntersectionObserver" in window && !reduce) {
      var dio = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        start(); dio.disconnect();
      }, { rootMargin: "0px 0px -15% 0px" });
      dio.observe(box);
    } else { start(); }
  });

  /* ---------- User flow tree ([data-uf]) ----------
     Every connector is one SVG path, measured from the boxes' layout position,
     so a line can't split into pieces. Redrawn whenever a box changes size.
     Hover, tap or keyboard focus lights the path through a box. */
  $$("[data-uf]").forEach(function (box) {
    var NS = "http://www.w3.org/2000/svg";
    var tree = $(".pj-uf-tree", box), root = $(".pj-uf-node.root", tree), nodes = $$(".pj-uf-node", tree);
    var phone = window.matchMedia("(max-width: 809.98px)");
    var parentOf = function (n) { return n === root ? null : n.parentNode.parentNode.previousElementSibling; };
    var make = function (tag, cls, to) { var e = document.createElementNS(NS, tag); e.setAttribute("class", cls); to.appendChild(e); return e; };
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "pj-uf-lines"); svg.setAttribute("aria-hidden", "true");
    var base = make("g", "base", svg), hot = make("g", "hot", svg);

    var edges = [];
    nodes.forEach(function (n) {
      var d = 0;
      for (var p = parentOf(n); p; p = parentOf(p)) d++;
      n.tabIndex = 0;
      n.style.setProperty("--d", d);
      if (n === root) return;
      var q = getComputedStyle(n).getPropertyValue("--q");
      var pairs = [base, hot].map(function (g) {
        var pair = [make("path", "ln", g), make("path", "tip", g)];
        pair[0].setAttribute("pathLength", 1);
        pair.forEach(function (x) { x.style.setProperty("--d", d); x.style.setProperty("--q", q); });
        return pair;
      });
      edges.push({ from: parentOf(n), to: n, pairs: pairs });
    });

    /* Layout position inside the tree; ignores the intro and hover transforms */
    function rect(n) {
      var x = 0, y = 0;
      for (var e = n; e && e !== tree; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
      return { l: x, t: y, b: y + n.offsetHeight, cx: Math.round(x + n.offsetWidth / 2), cy: Math.round(y + n.offsetHeight / 2) };
    }
    function draw() {
      edges.forEach(function (e) {
        var a = rect(e.from), b = rect(e.to), r = 10, d, tip;
        if (phone.matches && e.from === root) {
          /* Phone: one rail down the left side, with a turn into each branch */
          var x = 6;
          d = "M" + a.l + " " + a.cy + "H" + (x + r) + "Q" + x + " " + a.cy + " " + x + " " + (a.cy + r) + "V" + (b.cy - r) + "Q" + x + " " + b.cy + " " + (x + r) + " " + b.cy + "H" + (b.l - 7);
          tip = "M" + (b.l - 8) + " " + (b.cy - 5) + "v10l7 -5z";
        } else {
          var dx = b.cx - a.cx, end = b.cx, my = Math.round((a.b + b.t) / 2), s = dx > 0 ? 1 : -1;
          if (Math.abs(dx) < 4) {
            end = a.cx;
            d = "M" + end + " " + a.b + "V" + (b.t - 7);
          } else {
            r = Math.min(r, Math.abs(dx) / 2);
            d = "M" + a.cx + " " + a.b + "V" + (my - r) + "Q" + a.cx + " " + my + " " + (a.cx + s * r) + " " + my + "H" + (end - s * r) + "Q" + end + " " + my + " " + end + " " + (my + r) + "V" + (b.t - 7);
          }
          tip = "M" + (end - 5) + " " + (b.t - 8) + "h10l-5 7z";
        }
        e.pairs.forEach(function (p) { p[0].setAttribute("d", d); p[1].setAttribute("d", tip); });
      });
    }

    /* Highlight */
    var picked = null, timer = null, ready = false, touch = false;
    function pick(n) {
      clearTimeout(timer);
      if (!ready || n === picked) return;
      picked = n;
      var on = [];
      if (n) {
        for (var p = n; p; p = parentOf(p)) on.push(p);
        on = on.concat(n === root ? nodes : $$(".pj-uf-node", n.parentNode));
      }
      box.classList.toggle("has-on", !!n);
      nodes.forEach(function (x) { x.classList.toggle("on", on.indexOf(x) > -1); x.classList.toggle("pick", x === n); });
      edges.forEach(function (e) { e.pairs[1].forEach(function (x) { x.classList.toggle("on", on.indexOf(e.to) > -1); }); });
    }
    function rest() {
      var f = document.activeElement;
      pick(nodes.indexOf(f) > -1 && f.matches(":focus-visible") ? f : null);
    }
    nodes.forEach(function (n) {
      n.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pick(n); });
      n.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(timer); timer = setTimeout(rest, 140); } });
      n.addEventListener("focus", function () { if (n.matches(":focus-visible")) pick(n); });
      n.addEventListener("blur", function () { if (picked === n) pick(null); });
    });
    document.addEventListener("pointerdown", function (e) { touch = e.pointerType !== "mouse"; }, true);
    document.addEventListener("click", function (e) {
      if (!touch) return;
      var n = e.target.closest ? e.target.closest(".pj-uf-node") : null;
      if (n && !tree.contains(n)) n = null;
      pick(n === picked ? null : n);
    });

    tree.appendChild(svg);
    box.classList.add("js");
    draw();
    addEventListener("resize", draw);
    if ("ResizeObserver" in window) { var ro = new ResizeObserver(draw); ro.observe(tree); nodes.forEach(function (n) { ro.observe(n); }); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

    function show() {
      box.classList.add("drawn");
      setTimeout(function () {
        ready = true; box.classList.add("done");
        var h = nodes.filter(function (n) { return n.matches(":hover"); })[0];
        if (h && !touch) pick(h); else rest();
      }, reduce ? 0 : 1950);
    }
    if ("IntersectionObserver" in window && !reduce) {
      var uio = new IntersectionObserver(function (en) {
        if (!en.some(function (x) { return x.isIntersecting; })) return;
        uio.disconnect(); show();
      }, { rootMargin: "0px 0px -15% 0px" });
      uio.observe(box);
    } else { show(); }
  });

  /* ---------- Brand identity board ([data-identity]) ----------
     Stage: switch lockup, logo colour and guides; press the logo to replay it.
     Palette: press a colour to copy its hex and put the logo on it. */
  $$("[data-identity]").forEach(function (box) {
    var stage = $(".pj-id-stage", box), wipe = $(".pj-id-wipe", box), now = $(".pj-id-now", box), logo = $(".pj-id-logo", box);
    var INK = { cyan: "#18C0C1", black: "#111111", white: "#FFFFFF" };
    var BEST = { Cyan: "white", White: "cyan", Grey: "black", Black: "cyan", Orange: "white" };
    var inks = $$(".pj-id-inks button", box), sets = $$("[data-set]", box), cols = $$("[data-hex]", box);
    var bg = "Cyan", ink = "white", anim = null;
    var press = function (list, on) { list.forEach(function (b) { b.setAttribute("aria-pressed", on(b) ? "true" : "false"); }); };

    function paint() {
      stage.style.setProperty("--logo", INK[ink]);
      press(inks, function (b) { return b.dataset.ink === ink; });
      inks.forEach(function (b) { b.disabled = b.dataset.ink === bg.toLowerCase(); });
      now.textContent = ink.charAt(0).toUpperCase() + ink.slice(1) + " on " + bg.toLowerCase();
    }
    function setBg(b) {
      if (b.dataset.name === bg) return;
      var hex = b.dataset.hex;
      bg = b.dataset.name; ink = BEST[bg];
      cols.forEach(function (c) { c.classList.toggle("on", c === b); });
      paint();
      if (anim) { anim.cancel(); anim = null; stage.style.setProperty("--bg", wipe.style.background); }
      if (reduce || !wipe.animate) { stage.style.setProperty("--bg", hex); return; }
      /* The new colour spreads up from the swatch that was pressed */
      var s = stage.getBoundingClientRect(), r = b.getBoundingClientRect();
      var at = Math.round(r.left + r.width / 2 - s.left) + "px 100%";
      wipe.style.background = hex; wipe.style.visibility = "visible";
      var a = anim = wipe.animate([{ clipPath: "circle(0% at " + at + ")" }, { clipPath: "circle(150% at " + at + ")" }], { duration: 800, easing: "cubic-bezier(.4, 0, .2, 1)" });
      a.onfinish = function () {
        if (anim !== a) return;
        stage.style.setProperty("--bg", hex); wipe.style.visibility = "hidden"; anim = null;
      };
    }
    inks.forEach(function (b) { b.addEventListener("click", function () { ink = b.dataset.ink; paint(); }); });
    sets.forEach(function (b) {
      b.addEventListener("click", function () { stage.dataset.lockup = b.dataset.set; press(sets, function (x) { return x === b; }); });
    });
    var guides = $("[data-guides]", box);
    guides.addEventListener("click", function () { guides.setAttribute("aria-pressed", stage.classList.toggle("guides") ? "true" : "false"); });
    logo.addEventListener("click", function () { stage.classList.remove("build"); void stage.offsetWidth; stage.classList.add("build"); });

    /* Palette */
    function copy(text) {
      var old = function () {
        var t = document.createElement("textarea"), was = document.activeElement, ok = false;
        t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;left:0;opacity:0";
        document.body.appendChild(t); t.select();
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        t.remove(); if (was) was.focus({ preventScroll: true });
        return ok ? Promise.resolve() : Promise.reject();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(old);
      return old();
    }
    function open(b) { cols.forEach(function (c) { c.classList.toggle("open", c === b); }); }
    cols.forEach(function (b) {
      var tag = $(".tag", b), t = null;
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") open(b); });
      b.addEventListener("focus", function () { open(b); });
      b.addEventListener("click", function () {
        open(b); setBg(b);
        var say = function (s) {
          tag.textContent = s; b.classList.add("copied"); clearTimeout(t);
          t = setTimeout(function () { tag.textContent = "Copy"; b.classList.remove("copied"); }, 1600);
        };
        copy(b.dataset.hex).then(function () { say("Copied"); }, function () { say(b.dataset.hex); });
      });
    });
    open(cols[0]);

    /* Construction and wordmark: a part stays lit on press, or while hovered */
    $$(".pj-id-tile", box).forEach(function (tile) {
      var parts = $$("[data-part]", tile), kept = "";
      var light = function (p) {
        if (p) tile.dataset.on = p; else delete tile.dataset.on;
        press(parts, function (b) { return b.dataset.part === p; });
      };
      parts.forEach(function (b) {
        b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") light(b.dataset.part); });
        b.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") light(kept); });
        b.addEventListener("click", function () { kept = kept === b.dataset.part ? "" : b.dataset.part; light(kept); });
      });
    });

    /* Play each piece once it scrolls into view */
    var plays = [[stage, "build"], [$(".pj-id-make", box), "build"], [$(".pj-id-word", box), "in"]];
    box.classList.add("js");
    paint();
    if ("IntersectionObserver" in window && !reduce) {
      var io2 = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (!x.isIntersecting) return;
          io2.unobserve(x.target);
          plays.forEach(function (p) { if (p[0] === x.target) p[0].classList.add(p[1]); });
        });
      }, { threshold: 0.3 });
      plays.forEach(function (p) { io2.observe(p[0]); });
    } else {
      box.classList.remove("js");
    }
  });

  /* ---------- Survey charts ----------
     <figure class="pj-chart" data-chart="donut|bars" data-n="34">
       <ul class="pj-chart-data"><li data-v="26">Student</li>...</ul>
     data-v is a count (shown as a share of data-n). data-p is a percentage
     to show as given, for answers known only as a percentage.
     The list stays readable without JS; this adds the graphic, values,
     hover/tap highlight and a draw-in when the chart scrolls into view. */
  var SVGNS = "http://www.w3.org/2000/svg";
  var pct = function (v, n) { return (Math.round(v / n * 1000) / 10).toFixed(1) + "%"; };
  $$(".pj-chart").forEach(function (fig) {
    var n = parseFloat(fig.dataset.n), list = $(".pj-chart-data", fig);
    var items = $$("li", list), type = fig.dataset.chart;
    if (!items.length || !n) return;
    var vals = items.map(function (li) { return li.dataset.p ? parseFloat(li.dataset.p) / 100 * n : (parseFloat(li.dataset.v) || 0); });
    var fmt = function (i) { return items[i].dataset.p ? parseFloat(items[i].dataset.p).toFixed(1) + "%" : pct(vals[i], n); };
    var parts = [];
    var setOn = function (k) {
      fig.classList.toggle("has-on", k != null);
      items.forEach(function (li, i) { li.classList.toggle("on", i === k); if (parts[i]) parts[i].classList.toggle("on", i === k); });
      if (fig._center) fig._center(k == null ? 0 : k);
    };

    if (type === "bars") {
      var max = Math.max.apply(null, vals);
      items.forEach(function (li, i) {
        var label = li.textContent;
        li.textContent = "";
        li.title = label;
        li.innerHTML = '<span class="l"></span><span class="b"><i></i></span><span class="v">' + (li.dataset.p ? "" : "<b>" + vals[i] + "</b> · ") + fmt(i) + "</span>";
        $(".l", li).textContent = label;
        var bar = $(".b i", li);
        bar.style.setProperty("--w", (vals[i] / max * 100) + "%");
        bar.style.setProperty("--d", (i * 60) + "ms");
      });
    } else {
      var R = 52, C = 2 * Math.PI * R, total = vals.reduce(function (a, b) { return a + b; }, 0), gap = items.length > 1 ? 2 : 0;
      var body = document.createElement("div"), donut = document.createElement("div"), svg = document.createElementNS(SVGNS, "svg");
      body.className = "pj-chart-body"; donut.className = "pj-donut";
      svg.setAttribute("viewBox", "0 0 128 128"); svg.setAttribute("aria-hidden", "true");
      var center = document.createElement("div"); center.className = "pj-donut-c"; center.setAttribute("aria-hidden", "true");
      var off = 0;
      items.forEach(function (li, i) {
        var label = li.textContent, color = "var(--c" + Math.min(i + 1, 5) + ")";
        li.style.setProperty("--c", color);
        li.innerHTML = '<span class="l"></span><span class="v">' + fmt(i) + "</span>";
        $(".l", li).textContent = label;
        li.dataset.label = label;
        var len = Math.max(vals[i] / total * C - gap, 0.6);
        var c = document.createElementNS(SVGNS, "circle");
        c.setAttribute("cx", 64); c.setAttribute("cy", 64); c.setAttribute("r", R);
        c.style.stroke = color;
        c.setAttribute("stroke-dasharray", "0 " + C);
        c.setAttribute("stroke-dashoffset", -off);
        c._len = len;
        c.style.transitionDelay = (i * 90) + "ms, 0s, 0s";
        off += vals[i] / total * C;
        svg.appendChild(c); parts.push(c);
        c.addEventListener("mouseenter", function () { setOn(i); });
        c.addEventListener("click", function () { setOn(i); });
      });
      fig._center = function (k) { center.innerHTML = "<b>" + fmt(k) + "</b><span></span>"; $("span", center).textContent = items[k].dataset.label; };
      fig._center(0);
      donut.appendChild(svg); donut.appendChild(center);
      list.parentNode.insertBefore(body, list);
      body.appendChild(donut); body.appendChild(list);
      svg.addEventListener("mouseleave", function () { setOn(null); });
    }

    items.forEach(function (li, i) {
      li.addEventListener("mouseenter", function () { setOn(i); });
      li.addEventListener("click", function () { setOn(i); });
    });
    list.addEventListener("mouseleave", function () { setOn(null); });

    var draw = function () {
      fig.classList.add("drawn");
      parts.forEach(function (c) { c.setAttribute("stroke-dasharray", c._len + " " + C); });
    };
    fig._draw = draw;
    fig._reset = function () {
      fig.classList.remove("drawn");
      parts.forEach(function (c) { c.setAttribute("stroke-dasharray", "0 " + C); });
    };
    if ("IntersectionObserver" in window && !reduce) {
      var cio = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        requestAnimationFrame(function () { requestAnimationFrame(draw); });
        cio.disconnect();
      }, { rootMargin: "0px 0px -12% 0px" });
      cio.observe(fig);
    } else { draw(); }
  });

  /* ---------- Collapsible block ----------
     <button data-collapse-btn aria-controls="id" data-open-label data-closed-label>
     <div class="pj-collapse" id="id" data-collapse><div class="pj-collapse-in">...
     Starts closed (open without JS). Charts inside draw in each time it opens. */
  $$("[data-collapse-btn]").forEach(function (btn) {
    var box = document.getElementById(btn.getAttribute("aria-controls"));
    if (!box) return;
    var lbl = $(".lbl", btn) || btn;
    var set = function (open) {
      box.classList.toggle("closed", !open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      lbl.textContent = open ? btn.dataset.openLabel : btn.dataset.closedLabel;
      var charts = $$(".pj-chart", box);
      if (open) {
        charts.forEach(function (f) { if (f._reset) f._reset(); });
        setTimeout(function () { charts.forEach(function (f) { if (f._draw) f._draw(); }); }, reduce ? 0 : 180);
      }
    };
    set(false);
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
  });

  /* ---------- Scroll reveal ---------- */
  var targets = $$(".pj-sec > *, .pj-cover, .pj-next-card");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        $$("[data-count]", en.target).forEach(countUp);
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    targets.forEach(function (el) { if (!el.classList.contains("pj-cover")) el.classList.add("rv"); io.observe(el); });
    /* Details cards (Role / Context / ...) fade up one after another */
    $$(".pj-meta > div").forEach(function (el, i) {
      el.classList.add("rv");
      el.style.transitionDelay = (i % 4) * 80 + "ms";
      io.observe(el);
    });
  } else {
    targets.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Copy email ---------- */
  $$("[data-copy]").forEach(function (el) {
    el.addEventListener("click", function () {
      var done = function () { el.classList.add("done"); setTimeout(function () { el.classList.remove("done"); }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.dataset.copy).then(done, function () { location.href = "mailto:" + el.dataset.copy; });
      else location.href = "mailto:" + el.dataset.copy;
    });
  });
})();
