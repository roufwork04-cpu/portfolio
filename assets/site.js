/* =====================================================================
   Rouf Ahmed — portfolio home: interactions
   Ported from the Framer code components to plain JavaScript.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var slug = function (s) { return (s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Clock: live time in India ---------- */
  var clock = $("#clock");
  if (clock) {
    var fmt;
    try { fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: clock.dataset.tz }); }
    catch (e) { fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }); }
    var tick = function () { clock.firstElementChild.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 15000);
  }

  /* ---------- Hero fan ---------- */
  var fan = $("#fan");
  if (fan) {
    var prints = $$(".rf-c", fan);
    prints.forEach(function (c, k) {
      var o = k - 2;
      c.style.setProperty("--o", o);
      c.style.setProperty("--a", Math.abs(o));
      c.style.setProperty("--d", k);
      c.style.zIndex = 5 - Math.abs(o);
      if (c.dataset.label) {
        var lab = document.createElement("span");
        lab.className = "rf-lab";
        lab.innerHTML = c.dataset.label + "<em>" + (c.dataset.sub || "") + "</em>";
        c.appendChild(lab);
      }
    });
    // Card images: if the .jpg is not there, try the same name as .png, .jpeg, .webp, else leave the card plain.
    $$(".rf-ph img", fan).forEach(function (img) {
      var base = img.getAttribute("src").replace(/\.\w+$/, ""), exts = [".png", ".jpeg", ".webp"];
      var next = function () {
        img.classList.add("is-missing");
        if (exts.length) img.src = base + exts.shift();
      };
      img.addEventListener("error", next);
      img.addEventListener("load", function () { img.classList.remove("is-missing"); });
      if (img.complete && !img.naturalWidth) next();
    });
    var layoutFan = function () {
      var width = fan.getBoundingClientRect().width || 1000;
      var phone = width < 600;
      var w = phone ? 128 : Math.max(140, Math.min(208, width * 0.2));
      fan.style.setProperty("--step", (phone ? 44 : w * 0.52) + "px");
      fan.style.setProperty("--spread", (phone ? 60 : w * 0.86) + "px");
      fan.style.height = (w * 1.4 + 40) + "px";
      prints.forEach(function (c) {
        var cw = c.classList.contains("rf-me") ? w * 1.12 : w;
        c.style.width = cw + "px";
        c.style.marginLeft = (-cw / 2) + "px";
      });
    };
    layoutFan();
    window.addEventListener("resize", layoutFan);
    setTimeout(function () { fan.classList.add("on"); }, 120);
  }


  /* ---------- One-page nav (body.one-page) ----------
     All sections sit on one long page. The nav buttons scroll to them and the
     pill follows whichever section fills the upper part of the screen. */
  if ($("#tab-bar")) (function () {
    var bar = $("#tab-bar"), pill = $(".rt-pill", bar);
    var btns = $$("button[data-go]", bar);
    var secs = btns.map(function (b) { return b.dataset.go === "home" ? null : document.getElementById(b.dataset.go); });
    var header = $(".topbar"), active = -1, lock = null;
    var place = function () {
      var b = btns[Math.max(active, 0)];
      pill.style.width = b.offsetWidth + "px";
      pill.style.transform = "translateX(" + (b.offsetLeft - 5) + "px)";
    };
    var mark = function (i) {
      if (i === active) return;
      active = i;
      btns.forEach(function (b, k) { b.classList.toggle("on", k === i); if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      place();
    };
    var go = function (name, smooth) {
      var k = btns.findIndex(function (b) { return b.dataset.go === name; });
      if (k < 0) return;
      var y = 0;
      // land the section's first content 32px under the header (skip its top padding)
      if (secs[k]) y = secs[k].getBoundingClientRect().top + window.scrollY + (parseFloat(getComputedStyle(secs[k]).paddingTop) || 0) - header.offsetHeight - 32;
      // the pill moves straight to the target instead of stepping through every section on the way
      mark(k); clearTimeout(lock); lock = setTimeout(function () { lock = null; spy(); }, reduce || smooth === false ? 50 : 900);
      window.scrollTo({ top: Math.max(0, y), behavior: reduce || smooth === false ? "auto" : "smooth" });
      try { history.replaceState(history.state, "", name === "home" ? location.pathname + location.search : "#" + name); } catch (e) {}
    };
    var spy = function () {
      if (lock) return;
      var line = window.innerHeight * 0.4, k = 0;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) k = i; });
      // at the very bottom, the last section counts even if it's short
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) k = secs.length - 1;
      mark(k);
    };
    btns.forEach(function (b) { b.addEventListener("click", function () { go(b.dataset.go); }); });
    // any element with data-tab="Work" (hero buttons, portrait card, footer) scrolls to that section
    $$("[data-tab]").forEach(function (el) { el.addEventListener("click", function () { go(slug(el.dataset.tab)); }); });
    window.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest("input,textarea,[contenteditable]"))) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= btns.length) go(btns[n - 1].dataset.go);
    });
    window.addEventListener("scroll", spy, { passive: true });
    window.addEventListener("resize", function () { place(); spy(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    // first placement, without animating: the pill starts on the right item. The address may name a
    // section (index.html#work, used by the top bar on project pages).
    pill.style.transition = "none";
    var h = slug(location.hash.slice(1));
    if (h) go(h, false);
    if (active < 0) spy();
    place(); void pill.offsetWidth; pill.style.transition = "";
    window.addEventListener("hashchange", function () { var x = slug(location.hash.slice(1)); if (x) go(x); });
  })();

  /* ---------- Project cards: cursor chip + scroll reveal ---------- */
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  $$(".work-grid .card").forEach(function (card) {
    var media = $(".card-media", card);
    if (!media) return;
    var chip = document.createElement("span");
    chip.className = "card-chip"; chip.setAttribute("aria-hidden", "true");
    chip.textContent = card.classList.contains("is-soon") ? "Coming soon" : "View project";
    media.appendChild(chip);
    if (fine && !reduce) {
      var raf = 0, x = 0, y = 0;
      var move = function (e) {
        var r = media.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top;
        if (!raf) raf = requestAnimationFrame(function () { raf = 0; chip.style.setProperty("--cx", x + "px"); chip.style.setProperty("--cy", y + "px"); });
      };
      media.addEventListener("pointerenter", function (e) { move(e); card.classList.add("chip-on"); });
      media.addEventListener("pointermove", move);
      media.addEventListener("pointerleave", function () { card.classList.remove("chip-on"); });
    }
  });
  if (!reduce && "IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); cio.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    $$(".work-grid").forEach(function (g) {
      $$(".card", g).forEach(function (card, i) { card.style.setProperty("--d", (i % 2) * 0.08 + "s"); card.classList.add("rv-card"); cio.observe(card); });
    });
  }

  /* ---------- More Projects toggle ([data-more]) ---------- */
  $$("[data-more]").forEach(function (btn) {
    var box = document.getElementById(btn.dataset.more);
    if (!box) return;
    btn.addEventListener("click", function () {
      var open = box.hidden, before = btn.getBoundingClientRect().top;
      box.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      if (open) box.dispatchEvent(new Event("more:open"));
      // closing: keep the button where it was on screen, so the page doesn't jump (Safari has no scroll anchoring)
      if (!open) { var d = btn.getBoundingClientRect().top - before; if (Math.abs(d) > 1) window.scrollBy(0, d); }
    });
  });

  /* ---------- More Projects categories ([data-cats]) ----------
     Vertical menu: picking a category shows its cards; the accent line grows down to the chosen dot. */
  $$("[data-cats]").forEach(function (box) {
    var menu = $(".more-menu", box), tabs = $$("[role=tab]", menu), cur = 0;
    var thumb = document.createElement("span"); thumb.className = "thumb"; thumb.setAttribute("aria-hidden", "true"); menu.appendChild(thumb);
    var placeThumb = function () {
      var t = tabs[cur]; if (!t.offsetParent) return;
      thumb.style.height = (t.offsetTop + t.offsetHeight / 2) + "px";
    };
    var show = function (k, focus) {
      cur = k;
      tabs.forEach(function (t, i) {
        var on = i === k, set = document.getElementById(t.getAttribute("aria-controls"));
        t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
        if (set) {
          if (on && set.hidden) { set.hidden = false; $$(".mini", set).forEach(function (m) { m.style.animation = "none"; void m.offsetWidth; m.style.animation = ""; }); set.scrollLeft = 0; }
          else if (!on) set.hidden = true;
        }
      });
      if (focus) tabs[k].focus();
      placeThumb();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(i); });
      t.addEventListener("keydown", function (e) {
        var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (e.key === "Home") { e.preventDefault(); show(0, true); }
        else if (e.key === "End") { e.preventDefault(); show(tabs.length - 1, true); }
        else if (d) { e.preventDefault(); show((cur + d + tabs.length) % tabs.length, true); }
      });
    });
    box.addEventListener("more:open", function () { requestAnimationFrame(placeThumb); });
    window.addEventListener("resize", placeThumb);
    show(0);
  });

  /* ---------- Copy email ---------- */
  $$("[data-copy]").forEach(function (el) {
    el.addEventListener("click", function () {
      var done = function () { el.classList.add("done"); setTimeout(function () { el.classList.remove("done"); }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.dataset.copy).then(done, function () { location.href = "mailto:" + el.dataset.copy; });
      else location.href = "mailto:" + el.dataset.copy;
    });
  });

  /* ---------- Profile photo slider ---------- */
  var slider = $("#slider");
  if (slider) {
    var imgs = $$("img", slider);
    var dots = $(".slider-dots", slider);
    var cap = $(".slider-cap", slider);
    var cur = 0, timer;
    imgs.forEach(function (img, k) {
      var b = document.createElement("button");
      b.setAttribute("aria-label", "Photo " + (k + 1));
      b.addEventListener("click", function () { go(k); start(); });
      dots.appendChild(b);
    });
    var go = function (k) {
      cur = k;
      imgs.forEach(function (img, j) { img.classList.toggle("on", j === k); });
      $$("button", dots).forEach(function (b, j) { b.classList.toggle("on", j === k); });
      cap.textContent = imgs[k].dataset.cap || "";
    };
    var start = function () {
      clearInterval(timer);
      if (reduce) return; // no auto-advance when the visitor asked for less motion
      timer = setInterval(function () { go((cur + 1) % imgs.length); }, Math.max(2, parseFloat(slider.dataset.interval) || 4.2) * 1000);
    };
    go(0); start();
  }

  /* ---------- Career journey ---------- */
  // One entry per role. Leave "end" empty for the current role. Months are 1–12 (0 = year only).
  var JOBS = [
    { role: "Video Production Intern", company: "NEWS LIVE", city: "Guwahati", startMonth: 7, start: 2023, endMonth: 8, end: "2023", type: "News Channel",
      text: "Created engaging news segments with compelling thumbnails and motion graphics, while gaining hands-on VFX experience through 3D modelling and effects for award shows in a live broadcast environment.",
      wins: "Video Production, VFX" },
    { role: "XR Design Intern", company: "IAVerse", city: "Kolkata", startMonth: 2, start: 2024, endMonth: 2, end: "2024", type: "Startup",
      text: "Designed immersive exhibition spaces for government and international AR/VR showcases, creating detailed 3D models in Blender and integrating them into Unreal Engine and Unity for immersive experiences on Meta Quest 3.",
      wins: "3D Modelling, AR/VR" },
    { role: "Experience Design Intern", company: "HIVE Lab, IIT Kanpur", city: "Kanpur", startMonth: 6, start: 2025, endMonth: 7, end: "2025", type: "Design Lab",
      text: "Contributed to UI/UX, projection mapping, a QR-based emergency evacuation project and immersive educational tools for students, focusing on interaction, XR, and experience design. Collaborated with interdisciplinary teams to create immersive and user-centered digital experiences.",
      wins: "Emergency Evacuation, Mobile App, XR Design" },
    { role: "Project Associate - Interaction Designer", company: "HFSS Studio, IIT Kanpur", city: "Kanpur", startMonth: 6, start: 2026, endMonth: 0, end: "", type: "Design Lab",
      text: "Designing human-centered HMI and UI for a military wargame platform, simplifying complex systems through intuitive interactions and practical navigation. Collaborating with cross-functional teams and stakeholders to enhance usability and deliver user-friendly experiences.",
      wins: "HMI, UX/UI, Interaction Design, Wargame" }
  ];
  var START_LABEL = "The first day", NOW_TITLE = "Now", NOW_TEXT = "Available to work — let’s build the next chapter.", CURRENT_LABEL = "Current";

  var journey = $("#journey");
  if (journey) {
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var fmtDate = function (m, y) { return m && m >= 1 && m <= 12 ? MONTHS[m - 1] + " " + y : String(y); };
    var fmtSpan = function (months) {
      var y = Math.floor(months / 12), m = months % 12, parts = [];
      if (y) parts.push(y + (y === 1 ? " yr" : " yrs"));
      if (m) parts.push(m + (m === 1 ? " mo" : " mos"));
      return parts.join(" ") || "1 mo";
    };
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var list = JOBS.slice().sort(function (a, b) { return (a.start * 12 + (a.startMonth || 0)) - (b.start * 12 + (b.startMonth || 0)); });
    var now = new Date(), thisYear = now.getFullYear(), thisMonth = now.getMonth() + 1;

    var html = '<div class="rj-line" aria-hidden="true"><span class="rj-fill"></span><span class="rj-head"></span></div>';
    html += '<div class="rj-end rj-start"><span class="rj-node"></span><b>' + (list[0] ? fmtDate(list[0].startMonth, list[0].start) : "") + '</b><span class="t">' + esc(START_LABEL) + "</span></div>";
    list.forEach(function (x, i) {
      var cur = !x.end;
      var toYear = cur ? thisYear : (parseInt(x.end, 10) || thisYear);
      var toMonth = cur ? thisMonth : (x.endMonth || 0);
      var fromYear = x.start || toYear, fromMonth = x.startMonth || 0;
      var span = fromMonth && toMonth
        ? fmtSpan(Math.max(1, toYear * 12 + toMonth - (fromYear * 12 + fromMonth) + 1))
        : (function () { var yrs = Math.max(1, toYear - fromYear); return yrs + " " + (yrs === 1 ? "year" : "years"); })();
      var wins = (x.wins || "").split(",").map(function (w) { return w.trim(); }).filter(Boolean);
      html += '<article class="rj-item ' + (i % 2 ? "rj-r" : "rj-l") + (cur ? " rj-cur" : "") + '">' +
        '<span class="rj-node"></span>' +
        '<div class="rj-when"><b>' + fmtDate(x.startMonth, x.start) + " — " + (cur ? NOW_TITLE : fmtDate(x.endMonth, x.end)) + "</b><span>" + span + (x.city ? " · " + esc(x.city) : "") + "</span></div>" +
        '<div class="rj-card"><span class="rj-type">' + esc(cur ? CURRENT_LABEL : x.type) + "</span><h3>" + esc(x.role) + '</h3><p class="rj-org">' + esc(x.company) + '</p><p class="x">' + esc(x.text) + "</p>" +
        (wins.length ? '<ul class="rj-wins">' + wins.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>" : "") +
        "</div></article>";
    });
    html += '<div class="rj-end rj-now"><span class="rj-dot"></span><b>' + esc(NOW_TITLE) + '</b><span class="t">' + esc(NOW_TEXT) + "</span></div>";
    journey.innerHTML = html;

    var line = $(".rj-line", journey);
    var draw = function () {
      journey.classList.toggle("ph", journey.getBoundingClientRect().width < 760);
      var r = journey.getBoundingClientRect();
      var dot = $(".rj-dot", journey).getBoundingClientRect();
      var stop = dot.top + dot.height / 2 - r.top;
      line.style.bottom = (r.height - stop) + "px";
      var fill = Math.max(0, Math.min(stop, window.innerHeight * 0.62 - r.top));
      journey.style.setProperty("--fill", fill + "px");
      $$(".rj-start,.rj-item,.rj-now", journey).forEach(function (el) {
        var n = $(".rj-node,.rj-dot", el).getBoundingClientRect();
        el.classList.toggle("lit", fill >= n.top - r.top + 6);
      });
    };
    window.addEventListener("scroll", draw, { passive: true });
    window.addEventListener("resize", draw);
    if (window.ResizeObserver) new ResizeObserver(draw).observe(journey);
    draw();
  }
  /* ---------- Resume viewer ([data-resume] opens dialog#resume) ----------
     Loads resume.pdf inside the page on first open; Esc, ✕ or a click
     outside closes it. Without <dialog> support the link opens the PDF. */
  (function () {
    var dlg = document.getElementById("resume");
    if (!dlg || typeof dlg.showModal !== "function") return;
    var doc = dlg.querySelector(".rz-doc"), back = null;
    function open(e) {
      e.preventDefault();
      back = document.activeElement;
      if (!doc.getAttribute("data")) doc.setAttribute("data", "resume.pdf#view=FitH");
      var root = document.documentElement;
      root.style.setProperty("--sbw", window.innerWidth - root.clientWidth + "px"); // no sideways jump when the scrollbar goes
      root.classList.add("rz-lock");
      dlg.showModal();
      dlg.querySelector(".rz-x").focus();
    }
    document.querySelectorAll("[data-resume]").forEach(function (a) { a.addEventListener("click", open); });
    dlg.querySelector("[data-resume-close]").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () {
      document.documentElement.classList.remove("rz-lock");
      document.documentElement.style.removeProperty("--sbw");
      if (back && back.focus) back.focus();
    });
  })();
})();
