/* Kala Katha page: craft-specific interactions. Runs after project.js.
   Everything here is manual (hover, tap or keyboard); nothing plays on a timer. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var press = function (list, on) { list.forEach(function (b, i) { b.setAttribute("aria-pressed", on(b, i) ? "true" : "false"); }); };

  /* ---------- "Do you remember this product?" ---------- */
  $$("[data-kk-reveal]").forEach(function (fig) {
    var btn = $(".kk-remember-btn", fig);
    if (!btn) return;
    btn.addEventListener("click", function () {
      var open = !fig.classList.contains("open");
      fig.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Hide" : "Tap to remember";
    });
  });

  /* ---------- Woven share bar: recognised vs invisible craft ---------- */
  $$("[data-kk-weave]").forEach(function (box) {
    var data;
    try { data = JSON.parse($(".kk-weave-data", box).textContent); } catch (e) { return; }
    var loom = $(".kk-weave-loom", box), key = $(".kk-weave-key", box), total = $(".kk-weave-total", box);
    var btns = $$(".kk-weave-bar button", box);
    var n = 4, segs = [], rows = [];
    for (var i = 0; i < n; i++) {
      var s = document.createElement("span"); s.className = "kk-weave-seg s" + i; loom.appendChild(s); segs.push(s);
      var li = document.createElement("li"); li.className = "s" + i; li.innerHTML = "<i></i><b></b><span></span>"; key.appendChild(li); rows.push(li);
    }
    var hot = function (k) {
      box.classList.toggle("has-hot", k > -1);
      segs.forEach(function (s, j) { s.classList.toggle("hot", j === k); });
      rows.forEach(function (r, j) { r.classList.toggle("hot", j === k); });
    };
    [segs, rows].forEach(function (list) {
      list.forEach(function (el, j) {
        el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hot(j); });
        el.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hot(-1); });
        el.addEventListener("click", function () { hot(el.classList.contains("hot") ? -1 : j); });
      });
    });
    var set = function (name) {
      var d = data[name]; if (!d) return;
      press(btns, function (b) { return b.dataset.set === name; });
      total.textContent = d.total;
      d.parts.forEach(function (p, j) {
        segs[j].style.flexGrow = p[1];
        segs[j].setAttribute("data-v", p[1] + "%");
        $("b", rows[j]).textContent = p[1] + "%";
        $("span", rows[j]).textContent = p[0];
      });
    };
    btns.forEach(function (b) { b.addEventListener("click", function () { set(b.dataset.set); }); });
    set("global");
    /* thread draws in once on first view */
    if ("IntersectionObserver" in window && !reduce) {
      box.classList.add("wait");
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        box.classList.remove("wait"); io.disconnect();
      }, { rootMargin: "0px 0px -15% 0px" });
      io.observe(box);
    }
  });

  /* ---------- Shelf of objects: one picked at a time ---------- */
  $$("[data-kk-shelf]").forEach(function (shelf) {
    var items = $$("button", shelf), card = $(".kk-shelf-card", shelf);
    var pick = function (b) {
      press(items, function (x) { return x === b; });
      $("b", card).textContent = b.dataset.name;
      $("span", card).textContent = b.dataset.note;
      card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
    };
    items.forEach(function (b) {
      b.addEventListener("click", function () { pick(b); });
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pick(b); });
      b.addEventListener("focus", function () { pick(b); });
    });
    pick(items.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0] || items[0]);
  });

  /* ---------- Name: Kala + Katha ---------- */
  $$("[data-kk-name]").forEach(function (box) {
    var words = $$(".kk-name-word button", box);
    var show = function (part) {
      box.dataset.on = part || "";
      press(words, function (b) { return b.dataset.part === part; });
    };
    words.forEach(function (b) {
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(b.dataset.part); });
      b.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") show(""); });
      b.addEventListener("focus", function () { show(b.dataset.part); });
      b.addEventListener("blur", function () { show(""); });
      b.addEventListener("click", function () { show(box.dataset.on === b.dataset.part ? "" : b.dataset.part); });
    });
  });

  /* ---------- Identity: wordmark on each brand colour, copy the code ---------- */
  $$("[data-kk-id]").forEach(function (box) {
    var stage = $(".kk-id-stage", box), now = $(".kk-id-now", box), cols = $$(".kk-id-pal button", box);
    var names = {}; cols.forEach(function (b) { names[b.dataset.hex] = b.dataset.name; });
    var copy = function (text, b) {
      var done = function () { b.classList.add("copied"); setTimeout(function () { b.classList.remove("copied"); }, 1400); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
    };
    cols.forEach(function (b) {
      b.addEventListener("click", function () {
        cols.forEach(function (c) { c.classList.toggle("on", c === b); });
        stage.style.setProperty("--bg", b.dataset.hex);
        stage.style.setProperty("--fg", b.dataset.fg);
        now.textContent = (names[b.dataset.fg] || b.dataset.fg) + " on " + b.dataset.name;
        stage.classList.remove("dye"); void stage.offsetWidth; stage.classList.add("dye");
        copy(b.dataset.hex, b);
      });
    });
  });

  /* ---------- WhatsApp to website bridge: tap an end to speed the flow ---------- */
  $$("[data-kk-bridge]").forEach(function (box) {
    var ends = $$(".kk-bridge-end", box);
    ends.forEach(function (b) {
      b.addEventListener("click", function () {
        var on = b.getAttribute("aria-pressed") !== "true";
        press(ends, function (x) { return on && x === b; });
        box.classList.toggle("fast", on);
      });
    });
  });

  /* ---------- WhatsApp documentation demo ([data-kk-wa]) ----------
     A scripted chat: the visitor answers, the bot replies after a short "typing" pause.
     Nothing happens until the visitor sends something. */
  $$("[data-kk-wa]").forEach(function (box) {
    var chat = $(".kk-wa-chat", box), quick = $(".kk-wa-quick", box), form = $(".kk-wa-compose", box);
    var input = $(".kk-wa-input", box), send = $(".kk-wa-send", box), state = $(".kk-wa-state", box);
    var tip = $(".kk-wa-tip", box), behind = $(".kk-wa-behind-t", box);
    var steps = $$(".kk-wa-steps li", box.parentNode);
    var intro = chat.innerHTML, stage = "start", busy = false, data = {}, timers = [];
    var IMG = ["images/kala-katha/bodo-3.jpg", "images/kala-katha/bodo-5.jpg", "images/kala-katha/test-2.jpg"];

    var now = function () { var d = new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); };
    $(".kk-wa-clock", box).textContent = now();
    var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    var bottom = function () { chat.scrollTop = chat.scrollHeight; };
    var later = function (fn, ms) { timers.push(setTimeout(fn, reduce ? 0 : ms)); };

    function bubble(who, build) {
      var b = el("div", "kk-wa-msg " + who);
      build(b);
      var t = el("span", "kk-wa-time", now());
      if (who === "me") { var tick = el("i", "kk-wa-tick"); tick.setAttribute("aria-hidden", "true"); t.appendChild(tick); }
      b.appendChild(t);
      chat.appendChild(b); bottom();
      return b;
    }
    function lines(b, text) {
      text.split("\n").forEach(function (ln, i) {
        if (i === 0 && ln.charAt(0) === "*") { b.appendChild(el("b", "kk-wa-h", ln.slice(1))); return; }
        b.appendChild(el("p", null, ln));
      });
    }
    function me(text) { bubble("me", function (b) { lines(b, text); }); }
    function setStep(k, tipText, behindText) {
      steps.forEach(function (li, i) { li.classList.toggle("done", i < k); li.classList.toggle("on", i === k); });
      if (tipText) tip.textContent = tipText;
      if (behindText) behind.textContent = behindText;
    }
    function chips(list) {
      quick.innerHTML = "";
      list.forEach(function (c) {
        var b = el("button", "kk-wa-chip", c.label); b.type = "button";
        b.addEventListener("click", function () { if (!busy) c.go(); });
        quick.appendChild(b);
      });
      bottom();
    }
    /* bot types, then answers */
    function bot(text, after, extra) {
      busy = true; chips([]); state.textContent = "typing…";
      var dots = el("div", "kk-wa-msg bot kk-wa-typing"); dots.innerHTML = "<i></i><i></i><i></i>"; chat.appendChild(dots); bottom();
      later(function () {
        dots.remove(); state.textContent = "online";
        bubble("bot", function (b) { lines(b, text); if (extra) extra(b); });
        busy = false;
        if (after) after();
      }, 900 + Math.min(text.length * 8, 900));
    }

    function menu() {
      bot("*👋 Hello! Welcome to Kala Katha.\nI’m your craft documentation assistant. I’ll help you document your craft step by step.\nWhat would you like to do?", function () {
        stage = "menu";
        chips([{ label: "Start New Documentation", go: startDoc }, { label: "How it Works", go: how }, { label: "My Documentations", go: mine }]);
      }, function (b) {
        var l = el("div", "kk-wa-list");
        [["Start New Documentation", startDoc], ["How it Works", how], ["My Documentations", mine]].forEach(function (o) {
          var x = el("button", null, o[0]); x.type = "button";
          x.addEventListener("click", function () { if (!busy && stage === "menu") o[1](); });
          l.appendChild(x);
        });
        b.appendChild(l);
      });
    }
    function hi(text) {
      me(text || "Hi");
      setStep(0, "The bot replies with a menu. Choose “Start New Documentation”.", "Twilio forwards the “Hi” to the website’s webhook. The site sees a new number and sends back the welcome menu.");
      menu();
    }
    function how() {
      me("How it Works");
      bot("*How it works\n1. Tell me the craft’s name\n2. Send a few photos\n3. Share the materials and how it’s made, by text or voice\nI turn it into a page in the Kala Katha archive, credited to you.", function () { stage = "menu"; chips([{ label: "Start New Documentation", go: startDoc }]); });
    }
    function mine() {
      me("My Documentations");
      bot("You haven’t documented any crafts yet. Shall we start your first one?", function () { stage = "menu"; chips([{ label: "Start New Documentation", go: startDoc }]); });
    }
    function startDoc() {
      me("Start New Documentation");
      setStep(1, "Type the name of a craft, or tap a suggestion. You can also tap the mic to send a voice note.", "The website starts a draft craft for this phone number and remembers which step the artisan is on.");
      bot("*Step 1 of 5\nGreat! What is the name of your craft?\nYou can type it or send a voice note.", function () {
        stage = "name";
        chips([{ label: "Serja, Bodo fiddle", go: function () { answer("Serja, Bodo fiddle"); } }, { label: "Kham drum", go: function () { answer("Kham drum"); } }]);
      });
    }
    function photos() {
      me("📷 3 photos");
      var b = chat.lastElementChild; b.classList.add("kk-wa-photos");
      var grid = el("div", "kk-wa-grid");
      IMG.forEach(function (src) { var im = el("img"); im.src = src; im.alt = ""; im.loading = "lazy"; grid.appendChild(im); });
      b.insertBefore(grid, b.firstChild); b.querySelector("p").remove();
      data.photos = 3;
      setStep(3, "Now the details. Type the materials or tap a suggestion.", "Twilio sends each photo as a media link. The website saves them to Supabase storage with the draft.");
      bot("*Step 3 of 5\nThank you, 3 photos received ✓\nWhat materials is it made from?", function () {
        stage = "materials";
        chips([{ label: "Jackfruit wood, goat skin, bamboo", go: function () { answer("Jackfruit wood, goat skin, bamboo"); } }]);
      });
    }
    function voice() {
      var b = bubble("me", function (b) {
        var v = el("div", "kk-wa-voice");
        v.innerHTML = '<span class="kk-wa-play" aria-hidden="true"></span><span class="kk-wa-wave" aria-hidden="true">' + new Array(28).join("<i></i>") + '</span><span class="kk-wa-dur">0:24</span>';
        b.appendChild(v);
      });
      b.classList.add("kk-wa-vmsg");
      return "Voice note (0:24)";
    }
    function answer(text, isVoice) {
      if (busy) return;
      if (stage === "start") { hi(text); return; }
      if (stage === "menu") { if (/start|new|doc/i.test(text)) startDoc(); else { me(text); bot("Please choose an option from the menu, or type “Start”.", function () { chips([{ label: "Start New Documentation", go: startDoc }]); }); } return; }
      if (stage === "photos") { photos(); return; }
      if (stage === "done") return;
      var val = isVoice ? voice() : (me(text), text);
      if (stage === "name") {
        data.name = isVoice ? "Recorded by voice" : val;
        setStep(2, "Send photos: tap the paperclip, the camera, or the suggestion.", "The name is saved to the draft. Next the bot asks for photos, front first.");
        bot("*Step 2 of 5\nPlease send photos of your craft.\nFront view first, then back and any details.", function () {
          stage = "photos";
          chips([{ label: "📷 Send 3 photos", go: photos }]);
        });
      } else if (stage === "materials") {
        data.materials = isVoice ? "From voice note" : val;
        setStep(3, "Tap the mic to send a voice note about how it’s made, or type it.", "Voice notes arrive as audio files. The website keeps the audio and turns it into text for the record.");
        bot("*Step 4 of 5\nHow is it made? Tell me the process.\nA voice note is easiest 🎤", function () {
          stage = "process";
          chips([{ label: "🎤 Send a voice note", go: function () { answer("", true); } }, { label: "Carved by hand, then dried", go: function () { answer("Carved by hand, then dried"); } }]);
        });
      } else if (stage === "process") {
        data.process = isVoice ? "Voice note, 0:24" : val;
        setStep(3, "Last question: who made it, and where?", "The process is stored with the craft, in the maker’s own words and voice.");
        bot("*Step 5 of 5\nWho made it, and where?", function () {
          stage = "maker";
          chips([{ label: "Biren Bodo, Kokrajhar", go: function () { answer("Biren Bodo, Kokrajhar"); } }]);
        });
      } else if (stage === "maker") {
        data.maker = isVoice ? "From voice note" : val;
        stage = "done";
        finish();
      }
    }
    function finish() {
      setStep(4, "The bot processes everything and sends a summary. The craft is now in the archive.", "The website structures the answers into a craft record and sends the photos to Tripo3D for a 3D model, then publishes the page.");
      bot("*⏳ Processing…\nI’m putting your craft together. This can take a few minutes.", function () {
        later(function () {
          bot("*✅ Success! Your craft has been documented.", function () {
            steps.forEach(function (li) { li.classList.add("done"); li.classList.remove("on"); });
            chips([{ label: "Document another craft", go: reset }]);
          }, function (b) {
            var card = el("dl", "kk-wa-sum");
            [["Craft", data.name], ["Photos", data.photos + " received"], ["Materials", data.materials], ["Process", data.process], ["Maker", data.maker]].forEach(function (r) {
              var d = el("div"); d.appendChild(el("dt", null, r[0])); d.appendChild(el("dd", null, r[1] || "-")); card.appendChild(d);
            });
            b.appendChild(card);
            var a = el("a", "kk-wa-link", "View it in the archive ↗"); a.href = "https://kala-katha-test.vercel.app"; a.target = "_blank"; a.rel = "noopener";
            b.appendChild(a);
          });
        }, 1200);
      });
    }
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      busy = false; stage = "start"; data = {};
      chat.innerHTML = intro; state.textContent = "online";
      setStep(-1, "Send “Hi” to wake the bot up. Tap the suggestions under the chat, or type your own answers.", "Twilio receives the message and passes it to the Kala Katha website, which decides what the bot says next.");
      chips([{ label: "👋 Hi", go: function () { hi("Hi"); } }]);
      input.value = ""; sync();
    }
    function sync() { box.classList.toggle("typed", input.value.trim().length > 0); }

    input.addEventListener("input", sync);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) { if (stage !== "start" && stage !== "menu" && stage !== "photos" && stage !== "done") answer("", true); else if (stage === "start") hi("Hi"); return; }
      if (busy) return;
      input.value = ""; sync();
      answer(v);
    });
    [".kk-wa-attach", ".kk-wa-cam"].forEach(function (s) {
      $(s, box).addEventListener("click", function () { if (!busy && stage === "photos") photos(); });
    });
    $(".kk-wa-reset", box).addEventListener("click", reset);
    reset();
  });
})();

/* Final UI: drag the full home page up and down inside its card (mouse drag with a little glide; touch, wheel and keys scroll natively) */
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-kk-page]").forEach(function (card) {
    var view = card.querySelector(".kk-page-view"), track = card.querySelector(".kk-page-track");
    if (!view) return;
    var sync = function () {
      var max = view.scrollHeight - view.clientHeight, th = track ? track.clientHeight : 0;
      var h = max > 0 ? Math.max(24, th * view.clientHeight / view.scrollHeight) : th;
      card.style.setProperty("--kk-th", h + "px");
      card.style.setProperty("--kk-ty", (max > 0 ? (th - h) * view.scrollTop / max : 0) + "px");
    };
    var used = function () { card.classList.add("used"); };
    view.addEventListener("scroll", function () { sync(); if (view.scrollTop > 4) used(); }, { passive: true });
    var img = view.querySelector("img");
    if (img && !img.complete) img.addEventListener("load", sync);
    addEventListener("resize", sync);
    sync();

    var down = false, y0 = 0, s0 = 0, lastY = 0, lastT = 0, vel = 0, raf = 0;
    view.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return; // touch scrolls natively
      cancelAnimationFrame(raf);
      down = true; y0 = lastY = e.clientY; s0 = view.scrollTop; lastT = performance.now(); vel = 0;
      view.classList.add("drag"); try { view.setPointerCapture(e.pointerId); } catch (err) {} used();
      e.preventDefault();
    });
    view.addEventListener("pointermove", function (e) {
      if (!down) return;
      var now = performance.now(), dt = Math.max(1, now - lastT);
      vel = (lastY - e.clientY) / dt; lastY = e.clientY; lastT = now;
      view.scrollTop = s0 + (y0 - e.clientY);
    });
    var up = function () {
      if (!down) return;
      down = false; view.classList.remove("drag");
      if (reduce || performance.now() - lastT > 80) return;
      var v = vel * 16;
      var glide = function () {
        v *= 0.94;
        if (Math.abs(v) < 0.4) return;
        view.scrollTop += v;
        raf = requestAnimationFrame(glide);
      };
      raf = requestAnimationFrame(glide);
    };
    view.addEventListener("pointerup", up);
    view.addEventListener("pointercancel", up);
    view.addEventListener("wheel", function () { cancelAnimationFrame(raf); used(); }, { passive: true });
  });
})();
