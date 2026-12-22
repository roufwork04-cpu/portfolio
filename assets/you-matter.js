/* =====================================================================
   Maa, You Matter case study: page-only interactions.
   Nothing moves by itself. Everything works with a mouse, touch and the
   keyboard, and respects reduced motion.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Tabs (arrow keys, Home, End) ---------- */
  $$("[data-ym-tabs]").forEach(function (box) {
    var tabs = $$("[role=tab]", box);
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = j !== i;
      });
      box.dataset.on = i;
      box.style.setProperty("--turn", i);
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length;
        var to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); select(to, true);
      });
    });
  });

  /* ---------- Zoomable images: reachable by keyboard ---------- */
  $$(".zoom").forEach(function (z) {
    var im = $("img", z); if (!im) return;
    z.tabIndex = 0; z.setAttribute("role", "button");
    z.setAttribute("aria-label", "Open larger image: " + (im.alt || "image"));
    z.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); im.click(); }
    });
  });

  /* ---------- Her thoughts, then the game's answer ---------- */
  $$("[data-ym-talk]").forEach(function (box) {
    var btn = $("[data-ym-talk-btn]", box), say = $("[data-ym-talk-say]", box), first = say.textContent;
    btn.addEventListener("click", function () {
      var on = box.classList.toggle("on");
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      $("[data-ym-talk-t]", box).textContent = on ? "What she needs to hear" : "What she thinks, and rarely says";
      btn.textContent = on ? "Read her thoughts again" : "Start the conversation";
      $(".ym-talk-a", box).setAttribute("aria-hidden", on ? "true" : "false");
      say.textContent = on ? "Maa, you matter. One caring question can be enough to start. The game gives families the words, and a reason to ask." : first;
    });
  });

  /* ---------- Play a round ---------- */
  var game = $("[data-ym-play]");
  if (!game) return;
  var MF = ["Myth", "Fact"], TF = ["True", "False"];
  var CARDS = [
    { s: 1, kind: "Myth or fact", q: "Postpartum depression happens only to weak or emotional women.", o: MF, a: 0, why: "PPD can affect anyone, whatever their strength or personality." },
    { s: 1, kind: "Myth or fact", q: "Baby blues last up to two weeks. PPD lasts longer and feels more severe.", o: MF, a: 1, why: "If low feelings go on beyond two weeks, it is time to ask for help." },
    { s: 1, kind: "Scenario", q: "Neha has stopped talking much, cries alone and says she is not a good mother. What should her family do?", a: 1,
      o: ["Remind her that every mother feels this way, and that it will pass", "Listen without judging, share the work, and offer to see a doctor with her"], why: "Her family noticed. Listening first, then helping her reach a doctor, shows her that she is not alone." },
    { s: 2, kind: "Myth or fact", q: "Medication for depression is dangerous and should always be avoided while breastfeeding.", o: MF, a: 0, why: "Many antidepressants can be used while breastfeeding. A doctor can advise on the right one." },
    { s: 2, kind: "Scenario", q: "A new father notices that his wife avoids eye contact with the baby and skips meals. What should he do next?", a: 0,
      o: ["Tell her gently what he has noticed, ask how she feels, and arrange a check-up", "Give her space, and wait a few months to see if it changes"], why: "Trouble bonding and changes in appetite can both be signs of PPD. Early help makes recovery easier." },
    { s: 3, kind: "True or false", q: "Postpartum psychosis needs emergency medical care.", o: TF, a: 0, why: "Confusion, hallucinations or extreme agitation after childbirth are an emergency." },
    { s: 3, kind: "True or false", q: "Postpartum psychosis is as common as the baby blues.", o: TF, a: 1, why: "It is rare: about 1 in 1,000 mothers. Baby blues affect 50 to 80 in every 100." }
  ];
  var arrow = $(".ar", game), ptsEl = $("[data-pts]", game), spin = $("[data-spin]", game), say = $("[data-say]", game);
  var back = $("[data-back]", game), face = $("[data-face]", game), stages = $$(".ym-play-stages li", game);
  var at = 0, pts = 0, rot = 62;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function stage(s) {
    game.dataset.stage = s;
    stages.forEach(function (li, i) {
      li.classList.toggle("on", i === s - 1);
      if (i === s - 1) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    back.src = "images/you-matter/deck-" + s + ".jpg";
  }
  function showBack() { face.hidden = true; back.hidden = false; }
  function points(n) { pts += n; ptsEl.textContent = String(pts).replace("-", "−"); }

  function draw() {
    var c = CARDS[at], scenario = c.kind === "Scenario";
    face.textContent = "";
    face.appendChild(el("p", "ym-play-kind", c.kind));
    var q = el("p", "ym-play-q" + (scenario ? " long" : ""), c.q); q.tabIndex = -1; face.appendChild(q);
    var opts = el("div", "ym-play-opts" + (scenario ? "" : " pair"));
    c.o.forEach(function (t, i) {
      var b = el("button", "", t); b.type = "button";
      b.addEventListener("click", function () { answer(i, b); });
      opts.appendChild(b);
    });
    if (scenario) {
      var h = el("button", "help", "I’m not sure. Ask for a Helping Hand"); h.type = "button";
      h.addEventListener("click", function () { answer(-1, h); });
      opts.appendChild(h);
    }
    face.appendChild(opts);
    back.hidden = true; face.hidden = false;
    say.textContent = "Card " + (at + 1) + " of " + CARDS.length + ". Your turn to answer.";
    q.focus({ preventScroll: true });
  }

  function answer(i, btn) {
    var c = CARDS[at], scenario = c.kind === "Scenario", right = i === c.a, help = i === -1;
    var n = help ? 5 : right ? (scenario ? 10 : 5) : -5;
    points(n);
    var bs = $$("button", face);
    bs.forEach(function (b) { b.disabled = true; });
    bs[c.a].classList.add("good");
    if (!right && !help) btn.classList.add("bad");
    var why = el("p", "ym-play-why"); why.appendChild(el("b", "", help ? "Helping Hand. " : right ? "Right. " : "Not quite. ")); why.appendChild(document.createTextNode(c.why));
    face.appendChild(why);
    say.textContent = (n > 0 ? "Plus " : "Minus ") + Math.abs(n) + " points. " + (help ? "Helping Hand. " : right ? "Right. " : "Not quite. ") + (at + 1 < CARDS.length && CARDS[at + 1].s !== c.s ? "The next card is in Stage " + CARDS[at + 1].s + "." : "");
    at++;
    spin.disabled = false;
    spin.textContent = at < CARDS.length ? "Spin again" : "See your result";
    spin.focus({ preventScroll: true });
  }

  function result() {
    face.textContent = "";
    var win = pts > 0;
    face.appendChild(el("p", "ym-play-kind", "Final result"));
    var q = el("p", "ym-play-q", win ? "You stayed aware, with " + pts + " points." : "Zero points or fewer: you lose this round."); q.tabIndex = -1; face.appendChild(q);
    face.appendChild(el("p", "ym-play-why", win ? "At a real table, the best part comes now: talking about the cards that surprised you." : "You also know more than you did seven cards ago. That is the point of the game."));
    back.hidden = true; face.hidden = false;
    say.textContent = "";
    spin.textContent = "Play again";
    q.focus({ preventScroll: true });
  }

  spin.addEventListener("click", function () {
    if (at === CARDS.length) { at++; result(); return; }
    if (at > CARDS.length) { at = 0; pts = 0; points(0); }
    stage(CARDS[at].s); showBack();
    spin.disabled = true;
    say.textContent = "The arrow is spinning.";
    rot += 720 + Math.round(Math.random() * 300);
    arrow.style.setProperty("--rot", rot + "deg");
    setTimeout(draw, reduce ? 0 : 1750);
  });
})();
