/* =====================================================================
   Reimagining MINISO India case study: page-only interactions.
   Everything is manual (the cover sphere drifts as the page scrolls,
   nothing else moves by itself), works with a mouse, touch and the
   keyboard, and respects reduced motion.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVG = "http://www.w3.org/2000/svg";
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };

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
    z.setAttribute("aria-label", "Open larger image: " + (im.alt || "image"));
    z.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); im.click(); }
    });
  });

  /* ---------- Cover: the sphere drifts and turns as the page scrolls ---------- */
  var orb = $("[data-mn-orb]");
  if (orb && !reduce) {
    var raf = 0;
    var drift = function () {
      raf = 0;
      var y = Math.min(window.scrollY, 900);
      orb.style.setProperty("--dy", (y * 0.12).toFixed(1) + "px");
      orb.style.setProperty("--rot", (y * 0.05).toFixed(2) + "deg");
    };
    addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(drift); }, { passive: true });
  }

  /* ---------- Footfall vs feelings ---------- */
  $$("[data-mn-vs]").forEach(function (box) {
    var say = box.nextElementSibling;
    pressGroup($$("button", box), function (b) { say.textContent = b.dataset.say; });
  });

  /* ---------- Opportunity, drivers, intent: tabs ---------- */
  $$("[data-mn-op], [data-mn-drivers]").forEach(function (box) { simpleTabs(box); });
  $$("[data-mn-venn]").forEach(function (box) {
    simpleTabs(box, function (i, tabs) { box.dataset.on = tabs[i].dataset.k; });
  });

  /* ---------- Problem: follow the drop ---------- */
  $$("[data-mn-drop]").forEach(function (box) {
    var steps = $$(".mn-drop-row li", box), next = $("[data-next]", box), reset = $("[data-reset]", box), n = 0;
    var labels = ["Follow the drop", "Next step", "Next step", "Last step"];
    var paint = function () {
      steps.forEach(function (s, k) { s.classList.toggle("on", k < n); });
      next.disabled = n >= steps.length;
      next.textContent = n >= steps.length ? "That’s the leak" : labels[n];
    };
    next.addEventListener("click", function () { if (n < steps.length) { n++; paint(); } });
    reset.addEventListener("click", function () { n = 0; paint(); next.focus(); });
    paint();
  });

  /* ---------- Market: competitor and complementor map ----------
     x: 0 cheap to 100 expensive; y: 0 high popularity to 100 low popularity */
  var MAP = {
    comp: [
      { n: "MINISO", x: 42, y: 16, t: "Affordable and highly popular: the crowds are already here. What is missing is a reason to stay and come back.", me: 1 },
      { n: "D-Mart, Reliance Smart Bazaar", x: 18, y: 21, t: "General discount retailers: cheap and popular, built for value, not for delight." },
      { n: "Archies", x: 42, y: 39, t: "Gifts and cards at mid prices, with moderate popularity." },
      { n: "Muji", x: 73, y: 14, t: "Minimal lifestyle products at a higher price, with strong popularity." },
      { n: "IKEA", x: 87, y: 14, t: "Popular and more expensive: a destination store with a strong experience." },
      { n: "Hamleys and other toy chains", x: 87, y: 26, t: "Toys at a premium, with play built into the store." },
      { n: "Home Centre", x: 82, y: 34, t: "Home décor at higher prices, moderately popular." },
      { n: "Chumbak", x: 82, y: 43, t: "Quirky Indian lifestyle products, slightly more expensive than MINISO." },
      { n: "Daiso", x: 58, y: 54, t: "A close rival in format and price, but less popular in India." },
      { n: "Tynimo", x: 55, y: 59, t: "A smaller lifestyle chain in the same space." },
      { n: "The Bombay Store", x: 82, y: 61, t: "Indian design and gifts at higher prices, with a smaller following." },
      { n: "Crossword", x: 71, y: 66, t: "Books, stationery and gifts, at mid prices." },
      { n: "Mumuso", x: 66, y: 86, t: "A copycat lifestyle brand: similar products, lower popularity." },
      { n: "College-area stationery shops", x: 13, y: 69, t: "Cheap and local, with a loyal but small catchment." },
      { n: "Local gift and novelty chains", x: 37, y: 70, t: "Cheap, local and low in popularity." },
      { n: "Local home-décor pop-ups", x: 32, y: 79, t: "Temporary and cheap, with little brand pull." },
      { n: "Kiosks selling plush and imports", x: 32, y: 88, t: "Japanese and Korean imports at kiosks: cheap, small and scattered." }
    ],
    partner: [
      { n: "Entertainment and IP licensors", x: 86, y: 9, t: "Disney and Marvel: the characters that bring fans into the store." },
      { n: "Cross-brand bundling", x: 86, y: 21, t: "CCD, KFC, PVR and Timezone: bundles that tie a MINISO visit to a day out." },
      { n: "Influencer and media tie-ups", x: 38, y: 14, t: "Creators who turn in-store moments into shareable stories." },
      { n: "Payment partners", x: 26, y: 21, t: "PhonePe, Paytm and UPI wallets: quick checkout, and a channel for rewards." },
      { n: "Supply chain partners", x: 38, y: 39, t: "Delhivery and Blue Dart: the logistics behind fast retail." },
      { n: "Mall and retail real-estate partners", x: 64, y: 69, t: "The space where experience zones can live." },
      { n: "In-store sensory partners", x: 90, y: 66, t: "Lighting, sound and scent specialists for a multi-sensory store." },
      { n: "Mall operators and developers", x: 86, y: 81, t: "Partners for flagship formats and pop-ups." },
      { n: "Visual merchandising firms", x: 45, y: 76, t: "Partners for zoning, displays and themed spaces." },
      { n: "Event and festival retail partners", x: 69, y: 88, t: "Seasonal pop-ups and festival moments." },
      { n: "Local manufacturers and OEM suppliers", x: 21, y: 81, t: "Local makers for DIY kits and custom products." }
    ]
  };
  $$("[data-mn-matrix]").forEach(function (box) {
    var plot = $(".mn-matrix-plot", box), k = $("[data-say-k]", box), t = $("[data-say-t]", box);
    var tabs = $$("[role=tab]", box);
    // a name near the edge slides sideways, so it is never cut off by the edge of a phone screen
    var fit = function () {
      var w = plot.clientWidth, room = 8;
      $$(".mn-pt", plot).forEach(function (p) {
        var half = $("span", p).offsetWidth / 2, x = p.offsetLeft + p.offsetWidth / 2;
        p.style.setProperty("--dx", (x + half > w + room ? w + room - x - half : x - half < -room ? half - x - room : 0) + "px");
      });
    };
    addEventListener("resize", fit);
    var draw = function (set) {
      $$(".mn-pt", plot).forEach(function (p) { p.remove(); });
      MAP[set].forEach(function (d, i) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "mn-pt" + (d.me ? " is-me" : "");
        b.style.setProperty("--x", d.x + "%"); b.style.setProperty("--y", d.y + "%"); b.style.setProperty("--i", i);
        b.setAttribute("aria-label", d.n);
        b.innerHTML = "<span>" + esc(d.n) + "</span>";
        var pick = function () {
          $$(".mn-pt", plot).forEach(function (o) { o.classList.toggle("on", o === b); });
          k.textContent = d.n; t.textContent = d.t;
        };
        b.addEventListener("click", pick);
        b.addEventListener("focus", pick);
        b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pick(); });
        plot.appendChild(b);
      });
      fit();
      if (set === "comp") { k.textContent = "MINISO"; t.textContent = MAP.comp[0].t; $(".mn-pt", plot).classList.add("on"); }
      else { k.textContent = "Complementors"; t.textContent = "Not rivals but partners: the brands and services that make an experience-led MINISO possible. Choose a point."; }
    };
    rovingTabs(tabs, function (i) { draw(tabs[i].dataset.set); });
    draw("comp");
  });

  /* ---------- Ideation: 21 of the 35+ ideas ---------- */
  var CATS = { imm: "Immersive experience", per: "Personalisation", lay: "Retail layout", sys: "System-level", emo: "Emotional design" };
  var IDEAS = [
    { no: "01", c: "emo", n: "Packaging that lives beyond the purchase", t: "Each purchase reveals the next chapter of a story, with hidden messages and rewards inside.", to: "CreateLab" },
    { no: "02", c: "imm", n: "Global shopping window", t: "A live screen of feeds and photos from MINISO stores around the world.", to: "WorldSync" },
    { no: "05", c: "per", n: "Preference badges", t: "An opt-in screen that welcomes returning shoppers with a timeline of their visits.", to: "SmartCompanion" },
    { no: "06", c: "sys", n: "Worldwide selling window", t: "A real-time global counter: “63,284 sold worldwide, +12 in the last 3 minutes.”", to: "WorldSync" },
    { no: "07", c: "lay", n: "Smart rotating shelf", t: "A slowly turning display of new and trending items at the entrance, with scan-to-learn tags." },
    { no: "08", c: "per", n: "Generative plushie studio", t: "Draw a doodle, AI designs a plushie, and the store prints a mini version.", to: "DreamPlush" },
    { no: "09", c: "imm", n: "Hologram shelf companions", t: "Tiny holographic characters tell playful micro-stories above the shelves.", to: "WonderBubble" },
    { no: "10", c: "lay", n: "Sonic micro-feedback shelves", t: "Pick up a product and the shelf plays a very soft chime." },
    { no: "11", c: "per", n: "Object-to-object matching", t: "Place an item on a scanner to see matching products in the store.", to: "SmartCompanion" },
    { no: "15", c: "sys", n: "Smart capsule collections", t: "A monthly drop of limited products that respond to daily life, such as mood keychains." },
    { no: "16", c: "per", n: "Build-your-own product systems", t: "A perfume bar, modular stationery and DIY palettes for extreme personalisation.", to: "CreateLab" },
    { no: "17", c: "imm", n: "The ORB system", t: "A glowing interactive hub at the centre of the store that recommends products.", to: "WonderBubble" },
    { no: "18", c: "per", n: "Generative design kiosk", t: "Sketch a motif and AI turns it into a print for packaging or stickers on the spot." },
    { no: "19", c: "lay", n: "Time-limited experience capsules", t: "Small rooms to rent for 30 to 45 minutes, to craft with a friend.", to: "CreateLab" },
    { no: "20", c: "sys", n: "Memory tokens", t: "A collectible token with the first purchase; tokens unlock experiences at set thresholds." },
    { no: "21", c: "lay", n: "MINISO micro-labs", t: "Small creation corners for keychains, badges, perfume mixing and engraving.", to: "CreateLab" },
    { no: "22", c: "lay", n: "Dynamic shelf displays", t: "Shelves that change with social trends, the weather and the time of day." },
    { no: "23", c: "sys", n: "MINISO maker festivals", t: "Pop-ups where students show MINISO-inspired prototypes; the best become limited editions." },
    { no: "24", c: "per", n: "“Design your sticker” kiosk", t: "Choose motifs, AI designs a sticker, and it prints in a minute or two." },
    { no: "25", c: "imm", n: "AR product stories", t: "Scan a product to see a short AR story about its designer or use.", to: "WonderBubble" },
    { no: "26", c: "emo", n: "Experience concierge table", t: "A staffed counter for short, curated experiences such as gift wrapping." }
  ];
  $$("[data-mn-ideas]").forEach(function (box) {
    var list = $(".mn-idea-list", box), btns = $$(".mn-chips button", box), kept = $("[data-kept]", box), cat = "all";
    var draw = function () {
      var rows = IDEAS.filter(function (d) { return (cat === "all" || d.c === cat) && (!kept.checked || d.to); });
      list.innerHTML = rows.map(function (d, i) {
        return '<li class="mn-idea" style="animation-delay:' + (reduce ? 0 : i * 30) + 'ms">' +
          '<div class="mn-idea-top"><span class="mn-n">' + d.no + '</span><span class="mn-idea-k">' + CATS[d.c] + '</span></div>' +
          '<b>' + esc(d.n) + '</b><p>' + esc(d.t) + '</p>' +
          (d.to ? '<span class="mn-idea-to">Grew into ' + d.to + '</span>' : '') + '</li>';
      }).join("") || '<li class="mn-idea"><p>No ideas match. Try another direction.</p></li>';
    };
    pressGroup(btns, function (b) { cat = b.dataset.c; draw(); });
    kept.addEventListener("change", draw);
    draw();
  });

  /* ---------- Concepts: tabs, and in-store / sketch views ---------- */
  $$("[data-mn-cx]").forEach(function (box) { simpleTabs(box); });
  $$(".mn-cx-media").forEach(function (m) {
    pressGroup($$(".mn-view button", m), function (b, i) { m.dataset.view = i; });
  });

  /* ---------- System: the value web ---------- */
  var WEB = [
    { n: "WorldSync", s: ["World", "Sync"], a: ["Provides the technology and designs", "Staff run “World Tours” and invite shoppers to take part", "Social media content and repeat visits"] },
    { n: "SmartCompanion", s: ["Smart", "Basket"], a: ["Trains staff on the smart baskets", "Staff guide shoppers in using them", "Data from the baskets and a bigger basket value"] },
    { n: "CreateLab", s: ["Create", "Lab"], a: ["Trains staff as craft hosts", "Staff help shoppers build products and assist them in the capsules", "Paid experiences"] },
    { n: "DreamPlush", s: ["Dream", "Plush"], a: ["Provides the technology and plush designs", "Staff facilitate the drawing and printing", "Paid experiences and social media content"] },
    { n: "WonderBubble", s: ["Wonder", "Bubble"], a: ["Provides the technology and story themes", "Staff host the dome and the photo booth", "Paid experiences, repeat visits and loyalty"] }
  ];
  $$("[data-mn-web]").forEach(function (box) {
    var g = $(".mn-web-nodes", box), btnBox = $("[data-web-btns]", box), key = $("[data-web-k]", box);
    var flows = $$(".mn-web-flow path", box), steps = $$(".mn-web-steps li", box);
    var R = 160, nodes = [], btns = [];
    var pt = function (r, deg) { var a = (deg - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
    var f = function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); };
    WEB.forEach(function (d, i) {
      var deg = i * 72 + 36, p = pt(R, deg);
      d.deg = deg;
      var n = document.createElementNS(SVG, "g");
      n.setAttribute("class", "mn-web-node"); n.setAttribute("transform", "translate(" + f(p).replace(" ", ",") + ")");
      n.innerHTML = '<circle r="30"/><text class="in" y="-2">' + d.s[0] + '</text><text class="in" y="10">' + d.s[1] + '</text>';
      g.appendChild(n); nodes.push(n);
      var b = document.createElement("button");
      b.type = "button"; b.textContent = d.n; b.setAttribute("aria-pressed", "false");
      btnBox.appendChild(b); btns.push(b);
    });
    var show = function (i) {
      var d = WEB[i], a = d.deg;
      nodes.forEach(function (n, j) { n.classList.toggle("on", j === i); });
      btns.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
      key.textContent = "MINISO " + d.n;
      /* MINISO core → staff ring → the concept (with users) → back to the core */
      var c1 = pt(40, a - 26), s = pt(110, a - 22), n = pt(R - 30, a), c2 = pt(40, a + 26);
      flows[0].setAttribute("d", "M" + f(c1) + " Q" + f(pt(80, a - 34)) + " " + f(s));
      flows[1].setAttribute("d", "M" + f(s) + " Q" + f(pt(150, a - 20)) + " " + f(n));
      flows[2].setAttribute("d", "M" + f(pt(R - 30, a + 8)) + " Q" + f(pt(100, a + 30)) + " " + f(c2));
      steps.forEach(function (li, k) {
        $("b", li).textContent = d.a[k];
        li.classList.remove("pop"); if (!reduce) { void li.offsetWidth; li.classList.add("pop"); }
      });
      box.classList.add("ready");
    };
    nodes.forEach(function (n, i) { n.addEventListener("click", function () { show(i); }); });
    btns.forEach(function (b, i) { b.addEventListener("click", function () { show(i); }); });
    show(0);
  });

  /* ---------- Roadmap and competencies ---------- */
  var PLAN = [
    { n: "SmartCompanion Basket",
      road: [
        ["Non-functional prototype (dummy UI and mock basket)", "RFID feasibility testing", "User trials with mock baskets", "UI/UX for item detection, suggestions and bill updates", "Vendor and hardware scouting", "Data privacy and consent protocol", "Initial staff training"],
        ["Semi-functional prototype", "RFID-enabled shelf zones", "Pilot of AI object-to-object matching", "Basket v2 in one flagship store", "Upsell recommendation engine", "Memory timeline (basic, text-based)", "Behavioural data capture"],
        ["Rollout to metro stores", "Full emotional memory timeline, with images", "Auto-checkout integration", "Basket sizes for children and families", "Voice-assisted guidance", "Analytics dashboard for HQ", "Global sync with WorldSync"]],
      skill: [
        ["RFID hardware integration", "AI product matching", "Mobile and embedded UI", "Real-time inventory sync", "Data privacy and face recognition compliance", "Systems engineering"],
        ["Staff training on smart baskets", "Basic troubleshooting", "Checkout system integration", "Basket maintenance"],
        ["UI/UX for the basket screen", "Interaction design for the memory timeline", "Micro-copy for recommendations"],
        ["Guiding customers", "Explaining privacy", "Explaining basket features", "Encouraging people to try it"]] },
    { n: "WonderBubble",
      road: [
        ["Dome mock-up with a projector", "Test a single animated loop", "Identify IP themes", "Photo booth UI prototype", "Choose a spot in the store", "Safety and viability assessment"],
        ["Build a working dome (mapping and sensors)", "Install the AI photo booth", "Launch in a flagship store", "Launch paid printouts", "Rotate two or three IP story themes", "Collect FOMO and social metrics"],
        ["Expand to major metro stores", "Full interactivity (touch, holograms)", "Automatic story switching", "Dome synced to the product launch calendar", "Premium members-only scenes", "Integration with WorldSync (global visitors)"]],
      skill: [
        ["Projection mapping", "Motion and floor sensors", "Audio-visual sync", "AR compositing", "Photo booth printing", "IP compliance"],
        ["Queue management", "Safety monitoring", "Staff trained as “experience hosts”", "Daily calibration and resets", "Switching content for new IP themes"],
        ["Animation and environment design", "Storyboarding", "Scene transitions", "Character motion design", "Photo booth templates"],
        ["Hosting children and families", "Managing crowd emotions", "Encouraging photo moments", "Helping with social media (“Would you like a group photo?”)"]] },
    { n: "CreateLab",
      road: [
        ["Single DIY table pilot", "Keychain and stationery kit tests", "Supplier scouting", "Weekend mini-events", "Pricing model exploration", "Staff hosting training"],
        ["Install experience capsules", "Add the kawaii conveyor belt", "Weekly rotating DIY themes", "Add engraving, a badge maker and a sticker printer", "Cross-category promotions", "Collect dwell-time and upsell data"],
        ["Full rollout of the maker ecosystem", "Artist collaboration capsules", "Tiered experiences (children, beginner, pro)", "Subscription DIY kits", "SmartCompanion recommends CreateLab activities", "Advanced multi-station workflows"]],
      skill: [
        ["Conveyor control and safety", "Laser engraving and badge machines", "Small-format printers", "Capsule ventilation and lighting", "Material inventory tracking"],
        ["Running capsule sessions", "Organising the workflow", "Restocking materials", "Hygiene standards", "Managing several DIY themes a week"],
        ["Designing DIY kits", "Curating charm collections", "Visual merchandising for the conveyor", "Capsule environment design", "Packaging templates"],
        ["Craft facilitation", "Customer engagement", "Teaching small activities", "Hosting workshops", "Handling groups"]] },
    { n: "DreamPlush Studio",
      road: [
        ["AI doodle-to-plush prototype", "Manual plush samples", "Emotional testing with children", "Vendor scouting for 3D printers", "Safety and stitching feasibility", "Costing and material trials"],
        ["Install a textile 3D plush printer", "Launch a mini plush (8–10 cm)", "Add accessories (patches, charms)", "Staff-assisted assembly", "Plush creation events", "Price testing"],
        ["Semi-automated plush assembly", "Medium plush (20–25 cm)", "WorldSync link (“Your plush is trending worldwide”)", "Limited-edition DreamPlush competitions", "IP collaboration plushies", "Plush subscription service"]],
      skill: [
        ["AI doodle-to-character model", "Textile 3D printing", "Plush assembly tools", "Fabric and stitching safety", "Child-safe materials"],
        ["Guiding customers through design", "Machine maintenance", "Quality checks on plushies", "Accessory assembly", "Handling peak-time craft load"],
        ["Plush character design", "Colour and shape refinement", "Custom accessory design", "Motifs for AI suggestions"],
        ["Working with children", "Emotional reassurance", "Celebrating what people make", "Photographing creations as keepsakes"]] },
    { n: "WorldSync Experience",
      road: [
        ["UI mock-up of the global dashboard", "Simulated global trends", "Demo screen in a flagship store", "Footfall and excitement testing", "Customer surveys"],
        ["Global API integration", "Real-time purchase feeds", "Global customer mosaic (opt-in)", "Country spotlight days", "Staff-led “World Tours”", "SmartCompanion shows global trends"],
        ["Full global live feed", "AI-curated recommendations", "Live purchase spike animations", "Sync with WonderBubble themes", "Global sales competitions", "A global MINISO community"]],
      skill: [
        ["API integration with global servers", "Real-time data visualisation", "Dashboard UI", "Trend recognition", "Screen and network stability"],
        ["Daily system checks", "Refreshing country spotlights", "Staff-led “World Tours”", "Checking data accuracy", "Handling a broken feed"],
        ["Infographics and motion graphics for the screens", "Product stories for each region", "A visual identity for each country"],
        ["Explaining global trends", "Encouraging participation", "Creating FOMO moments", "Cultural sensitivity"]] }
  ];
  $$("[data-mn-plan]").forEach(function (box) {
    var btnBox = $("[data-plan-btns]", box), body = $(".mn-plan-body", box), views = $$(".mn-seg button", box);
    var cur = 0, view = "road", btns = [];
    var PHASE = [["Short term", "0–6 months"], ["Mid term", "6–18 months"], ["Long term", "18–36 months"]];
    var TYPES = ["Technical", "Operational", "Creative and design", "Soft skills and experience"];
    var draw = function () {
      var d = PLAN[cur];
      if (view === "road") {
        body.innerHTML = '<div class="mn-road">' + d.road.map(function (col, k) {
          return '<div><p class="mn-road-h"><b>' + PHASE[k][0] + '</b><span>' + PHASE[k][1] + '</span></p><ul>' +
            col.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>';
        }).join("") + '</div>';
      } else {
        body.innerHTML = '<div class="mn-skill">' + d.skill.map(function (col, k) {
          return '<div><p class="mn-tag">' + TYPES[k] + '</p><div class="chips">' +
            col.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join("") + '</div></div>';
        }).join("") + '</div>';
      }
    };
    PLAN.forEach(function (d, i) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = d.n; b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      btnBox.appendChild(b); btns.push(b);
    });
    pressGroup(btns, function (b, i) { cur = i; draw(); });
    pressGroup(views, function (b) { view = b.dataset.v; draw(); });
    draw();
  });

  /* ---------- KPIs: baseline and target ---------- */
  $$("[data-mn-kpi]").forEach(function (box) {
    pressGroup($$(".mn-seg button", box), function (b) { box.dataset.y = b.dataset.y; });
  });
})();
