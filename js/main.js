(() => {
  "use strict";

  const APP_ID = "id6842668562";
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { FLAGS, LANGS, MSG, T } = window.SAPLAK_I18N;
  const storeUrl = cc => `https://apps.apple.com/${cc}/app/${APP_ID}`;
  const playUrl = code => `https://play.google.com/store/apps/details?id=com.harungicer.slipperescape&hl=${code === "ku" ? "tr" : code}`;
  const isAndroid = /Android/i.test(navigator.userAgent);

  /* ================= Bayraklar ================= */
  function paintFlags(root = document) {
    root.querySelectorAll("[data-flag]").forEach(el => { el.innerHTML = FLAGS[el.dataset.flag] || ""; });
  }

  /* ================= Dil seçimi ================= */
  const i18nEls = [...document.querySelectorAll("[data-i18n]")];
  const TR = {};
  i18nEls.forEach(el => { TR[el.dataset.i18n] = el.innerHTML; });

  const langBtn = document.getElementById("langBtn");
  const langMenu = document.getElementById("langMenu");
  const langGrid = document.getElementById("langGrid");
  let lang = "tr";

  langMenu.innerHTML = LANGS.map(l =>
    `<li><button type="button" data-lang="${l.code}" lang="${l.code}"><span class="flag" data-flag="${l.code}"></span><span>${l.name}</span></button></li>`).join("");
  langGrid.innerHTML = LANGS.map((l, i) =>
    `<li class="reveal" style="--i:${i}"><button type="button" data-lang="${l.code}" lang="${l.code}">
      <span class="flag big-flag" data-flag="${l.code}"></span>
      <span class="lg-name">${l.name}</span>
      <span class="lg-sound">${l.sound}</span>
    </button></li>`).join("");
  paintFlags();

  function setLang(code, remember) {
    const meta = LANGS.find(l => l.code === code) || LANGS[0];
    lang = meta.code;
    const dict = lang === "tr" ? TR : T[lang];
    i18nEls.forEach(el => { const v = dict[el.dataset.i18n] ?? TR[el.dataset.i18n]; if (v != null) el.innerHTML = v; });
    document.documentElement.lang = lang;
    langBtn.querySelector(".flag").dataset.flag = lang;
    langBtn.querySelector(".flag").innerHTML = FLAGS[lang];
    document.getElementById("langCode").textContent = lang.toUpperCase();
    langBtn.setAttribute("aria-label", MSG[lang].pick + ": " + meta.name);
    document.querySelectorAll('a[href*="apps.apple.com"]').forEach(a => { a.href = storeUrl(meta.store); });
    document.querySelectorAll('a[href*="play.google.com"]').forEach(a => { a.href = playUrl(lang); });
    document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    if (remember) { try { localStorage.setItem("saplak-lang", lang); } catch (e) {} }
  }

  function openMenu(open) {
    langMenu.hidden = !open;
    langBtn.setAttribute("aria-expanded", String(open));
    if (open) langMenu.querySelector('[aria-pressed="true"]')?.focus();
  }
  langBtn.addEventListener("click", () => openMenu(langMenu.hidden));
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-lang]");
    if (b) {
      setLang(b.dataset.lang, true);
      openMenu(false);
      b.classList.remove("boing"); void b.offsetWidth; b.classList.add("boing");
      return;
    }
    if (!e.target.closest(".lang-pick")) openMenu(false);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !langMenu.hidden) { openMenu(false); langBtn.focus(); } });

  let saved = null;
  try { saved = localStorage.getItem("saplak-lang"); } catch (e) {}
  const codes = LANGS.map(l => l.code);
  const browser = (navigator.languages || [navigator.language || "tr"])
    .map(l => l.toLowerCase().slice(0, 2)).find(c => codes.includes(c));
  let urlLang = null;
  try { urlLang = new URLSearchParams(location.search).get("lang"); } catch (e) {}
  if (urlLang && !codes.includes(urlLang)) urlLang = null;
  setLang(urlLang || saved || browser || "en", !!urlLang);

  /* ================= Logo harfleri ================= */
  const logo = document.getElementById("logoWord");
  logo.setAttribute("aria-label", logo.textContent);
  logo.innerHTML = [...logo.textContent].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join("");
  logo.querySelectorAll("span").forEach(s => s.addEventListener("pointerenter", () => {
    s.classList.remove("jump"); void s.offsetWidth; s.classList.add("jump");
  }));

  /* ================= Belirme animasyonu ================= */
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.18 });
    document.querySelectorAll(".reveal").forEach(el => io.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach(el => el.classList.add("in"));
  }

  /* ================= Ekran görüntüleri ================= */
  const shots = document.getElementById("shots");
  const step = () => (shots.querySelector("figure")?.getBoundingClientRect().width || 240) + 22;
  const go = dir => {
    const atEnd = shots.scrollLeft + shots.clientWidth >= shots.scrollWidth - 8;
    if (dir > 0 && atEnd) shots.scrollTo({ left: 0, behavior: reduceMotion ? "auto" : "smooth" });
    else shots.scrollBy({ left: dir * step(), behavior: reduceMotion ? "auto" : "smooth" });
  };
  document.getElementById("prevShot").addEventListener("click", () => go(-1));
  document.getElementById("nextShot").addEventListener("click", () => go(1));
  let shotsHold = false, shotsSeen = false;
  ["pointerenter", "focusin", "touchstart"].forEach(ev => shots.addEventListener(ev, () => { shotsHold = true; }, { passive: true }));
  ["pointerleave", "focusout"].forEach(ev => shots.addEventListener(ev, () => { shotsHold = false; }));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(en => { shotsSeen = en[0].isIntersecting; }).observe(shots);
  }
  if (!reduceMotion) setInterval(() => { if (shotsSeen && !shotsHold && !document.hidden) go(1); }, 3200);

  /* ================= Mutfak mini oyunu ================= */
  const hero = document.querySelector(".hero");
  const stage = document.getElementById("stage");
  const hand = document.getElementById("hand");
  const scoreEl = document.getElementById("score");
  const scoreBox = document.querySelector(".score");
  const toast = document.getElementById("toast");

  const ROACH_SVG = `
<svg viewBox="0 0 100 120" aria-hidden="true">
  <g fill="none" stroke="#2A140A" stroke-width="2.6" stroke-linecap="round" class="antennae">
    <path d="M45 22C39 8 28 1 14 -2"/><path d="M55 22C61 8 72 1 86 -2"/>
  </g>
  <g fill="none" stroke="#3A1A08" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <g class="legs-a"><path d="M40 45L22 34L13 41"/><path d="M62 62L82 60L91 71"/><path d="M40 82L22 94L18 110"/></g>
    <g class="legs-b"><path d="M60 45L78 34L87 41"/><path d="M38 62L18 60L9 71"/><path d="M60 82L78 94L82 110"/></g>
  </g>
  <ellipse cx="50" cy="76" rx="21" ry="33" fill="#7A3A15" stroke="#2A140A" stroke-width="3"/>
  <ellipse cx="44" cy="66" rx="6" ry="14" fill="#A25A2A" opacity=".55"/>
  <g fill="none" stroke="#4A220E" stroke-width="2.4" stroke-linecap="round">
    <path d="M33 78Q50 84 67 78"/><path d="M34 89Q50 95 66 89"/><path d="M38 99Q50 104 62 99"/>
  </g>
  <path d="M50 46V104" stroke="#5A2A10" stroke-width="2"/>
  <ellipse cx="50" cy="40" rx="17" ry="11" fill="#9A5226" stroke="#2A140A" stroke-width="3"/>
  <circle cx="50" cy="28" r="8" fill="#7A3A15" stroke="#2A140A" stroke-width="3"/>
  <g class="eyes-o">
    <circle cx="42" cy="19" r="8.5" fill="#fff" stroke="#2A140A" stroke-width="2.5"/>
    <circle cx="58" cy="19" r="8.5" fill="#fff" stroke="#2A140A" stroke-width="2.5"/>
    <circle cx="42" cy="16" r="3.6" fill="#111"/><circle cx="58" cy="16" r="3.6" fill="#111"/>
    <circle cx="43.3" cy="14.6" r="1.1" fill="#fff"/><circle cx="59.3" cy="14.6" r="1.1" fill="#fff"/>
  </g>
  <g class="eyes-x" fill="#fff" stroke="#2A140A" stroke-width="2.5">
    <circle cx="42" cy="19" r="8.5"/><circle cx="58" cy="19" r="8.5"/>
    <path d="M38 15L46 23M46 15L38 23M54 15L62 23M62 15L54 23" stroke-width="2.8" stroke-linecap="round"/>
  </g>
</svg>`;

  const roaches = [];
  let W = 0, H = 0, score = 0;
  const HIT_R = 58;
  const speedMul = reduceMotion ? 0.35 : 1;

  function resize() { W = stage.clientWidth; H = stage.clientHeight; }
  resize();
  addEventListener("resize", resize);

  function targetCount() { return W < 720 ? 4 : 8; }
  function zone() {
    const mob = W < 720;
    const top = mob ? Math.max(0, H - 250) : 150;
    return { top, cy: (top + H) / 2, m: mob ? 36 : 70 };
  }

  function spawn() {
    const el = document.createElement("div");
    el.className = "roach";
    el.innerHTML = ROACH_SVG;
    stage.appendChild(el);
    const edge = Math.floor(Math.random() * 3), pad = 60, z = zone();
    let x, y;
    if (edge === 0) { x = Math.random() * W; y = H + pad; }
    else if (edge === 1) { x = -pad; y = z.top + (H - z.top) * Math.random(); }
    else { x = W + pad; y = z.top + (H - z.top) * Math.random(); }
    const tx = W * (0.25 + Math.random() * 0.6), ty = z.top + (H - z.top) * (0.3 + Math.random() * 0.5);
    const r = { el, x, y, a: Math.atan2(ty - y, tx - x), base: (70 + Math.random() * 90) * speedMul, boost: 0, turn: 0, pause: 0, dead: false };
    roaches.push(r);
    return r;
  }

  function place(r) {
    r.el.style.transform = `translate(${r.x}px, ${r.y}px) rotate(${r.a + Math.PI / 2}rad)`;
  }

  let last = performance.now(), heroVisible = true;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (heroVisible) {
      const alive = roaches.filter(r => !r.dead).length;
      if (alive < targetCount() && Math.random() < 0.025) spawn();
      for (const r of roaches) {
        if (r.dead) continue;
        if (r.pause > 0) { r.pause -= dt; r.el.classList.add("still"); continue; }
        r.el.classList.remove("still");
        r.turn += (Math.random() - 0.5) * 6 * dt;
        r.turn *= 0.96;
        r.a += r.turn * dt * 3;
        const z = zone(), m = z.m;
        if (r.x < m || r.x > W - m || r.y < z.top + m || r.y > H - m) {
          const want = Math.atan2(z.cy - r.y, W * 0.55 - r.x);
          let d = want - r.a;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          r.a += d * Math.min(1, dt * 3.5);
        }
        if (r.boost > 0) r.boost -= dt;
        const sp = r.base * (r.boost > 0 ? 2.6 : 1);
        r.x += Math.cos(r.a) * sp * dt;
        r.y += Math.sin(r.a) * sp * dt;
        if (Math.random() < 0.003) r.pause = 0.4 + Math.random() * 0.9;
        place(r);
      }
    }
    requestAnimationFrame(tick);
  }
  for (let i = 0; i < targetCount(); i++) {
    const r = spawn(), z = zone();
    r.x = W * (0.15 + Math.random() * 0.75);
    r.y = z.top + 50 + Math.random() * Math.max(10, H - z.top - 100);
    place(r);
  }
  requestAnimationFrame(tick);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(en => { heroVisible = en[0].isIntersecting; }).observe(hero);
  }

  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  function pop(x, y, text, kind) {
    const p = document.createElement("div");
    p.className = "pow" + (kind ? " " + kind : "");
    p.textContent = text;
    p.style.left = x + "px"; p.style.top = y + "px";
    p.style.setProperty("--tilt", (Math.random() * 16 - 8).toFixed(1) + "deg");
    stage.appendChild(p);
    setTimeout(() => p.remove(), 950);
  }

  function burst(x, y) {
    if (reduceMotion) return;
    const colors = ["#FFC93C", "#E8558C", "#F28A1E", "#fff"];
    for (let i = 0; i < 12; i++) {
      const d = document.createElement("i");
      d.className = "spark";
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4, dist = 40 + Math.random() * 50;
      d.style.left = x + "px"; d.style.top = y + "px";
      d.style.setProperty("--dx", (Math.cos(a) * dist).toFixed(1) + "px");
      d.style.setProperty("--dy", (Math.sin(a) * dist).toFixed(1) + "px");
      d.style.background = colors[i % colors.length];
      stage.appendChild(d);
      setTimeout(() => d.remove(), 650);
    }
  }

  let toastTimer;
  function say(html) {
    toast.innerHTML = html;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 5200);
  }

  const granny = document.getElementById("granny");
  const handSlipper = document.getElementById("handSlipper");
  const yellEl = document.getElementById("yell");
  let inFlight = 0, yellTimer;

  function yell(force) {
    if (!force && Math.random() < 0.5) return;
    yellEl.textContent = pick(MSG[lang].yell);
    yellEl.classList.add("show");
    clearTimeout(yellTimer);
    yellTimer = setTimeout(() => yellEl.classList.remove("show"), 1600);
  }

  function handPoint() {
    const r = handSlipper.getBoundingClientRect(), s = stage.getBoundingClientRect();
    if (!r.width) return null;
    return { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top };
  }

  // Nine terliği fırlatır; terlik hedefe inince ezme kontrolü yapılır
  function slap(x, y, byGranny) {
    const from = handPoint();
    granny.classList.remove("throw"); void granny.offsetWidth; granny.classList.add("throw");
    if (byGranny) yell(true);
    if (reduceMotion || !from) { land(x, y, byGranny); return; }
    inFlight++;
    granny.classList.add("empty");
    const dist = Math.hypot(x - from.x, y - from.y);
    const dur = Math.min(460, 200 + dist * 0.22);
    // hedefin yanındaki böcekler terliği görünce donar
    for (const r of roaches) if (!r.dead && Math.hypot(r.x - x, r.y - y) < 70) r.pause = dur / 1000 + 0.06;
    const f = document.createElement("div");
    f.className = "fly";
    stage.appendChild(f);
    const mx = (from.x + x) / 2, my = Math.min(from.y, y) - 60 - dist * 0.18;
    const spin = (x < from.x ? -1 : 1) * 540;
    const anim = f.animate([
      { transform: `translate(${from.x}px, ${from.y}px) rotate(-20deg) scale(.9)` },
      { transform: `translate(${mx}px, ${my}px) rotate(${spin / 2}deg) scale(1.2)`, offset: 0.5 },
      { transform: `translate(${x}px, ${y}px) rotate(${spin}deg) scale(1)` }
    ], { duration: dur, easing: "cubic-bezier(.35, .1, .65, 1)" });
    anim.onfinish = () => {
      f.remove();
      land(x, y, byGranny);
      if (--inFlight <= 0) { inFlight = 0; setTimeout(() => { if (!inFlight) granny.classList.remove("empty"); }, 220); }
    };
  }

  function land(x, y, byGranny) {
    const s = document.createElement("div");
    s.className = "slap";
    s.style.left = x + "px"; s.style.top = y + "px";
    s.style.setProperty("--rot", (Math.random() * 70 - 35).toFixed(0) + "deg");
    stage.appendChild(s);
    setTimeout(() => s.remove(), 950);

    let hits = 0;
    for (const r of roaches) {
      if (r.dead) continue;
      const d = Math.hypot(r.x - x, r.y - y);
      if (d < HIT_R) {
        r.dead = true; hits++;
        r.el.classList.add("flat");
        setTimeout(() => r.el.classList.add("gone"), 1400);
        setTimeout(() => { r.el.remove(); roaches.splice(roaches.indexOf(r), 1); }, 2100);
      } else if (d < 230) {
        r.a = Math.atan2(r.y - y, r.x - x) + (Math.random() - 0.5) * 0.6;
        r.boost = 0.9; r.pause = 0;
      }
    }
    const m = MSG[lang];
    burst(x, y);
    if (!reduceMotion) { hero.classList.remove("shake"); void hero.offsetWidth; hero.classList.add("shake"); }
    if (byGranny) { if (hits) pop(x, y - 30, pick(m.hit), "granny"); return; }
    if (hits) {
      score += hits;
      scoreEl.textContent = score;
      scoreBox.classList.remove("bump"); void scoreBox.offsetWidth; scoreBox.classList.add("bump");
      pop(x, y - 30, pick(m.hit) + (hits > 1 ? " x" + hits : ""));
      if (navigator.vibrate) navigator.vibrate(25);
      const url = isAndroid ? playUrl(lang) : storeUrl((LANGS.find(l => l.code === lang) || LANGS[0]).store);
      if (score >= 3 && score - hits < 3) say(m.t3);
      else if (score >= 10 && score - hits < 10) say(m.t10.replace("{url}", url));
      else if (score >= 25 && score - hits < 25) say(m.t25);
    } else {
      pop(x, y - 20, pick(m.miss), "miss");
      yell(false);
    }
  }

  hero.addEventListener("pointerdown", e => {
    if (e.button && e.button !== 0) return;
    if (e.target.closest(".hero-panel, .toast, a, button")) return;
    e.preventDefault();
    const rect = stage.getBoundingClientRect();
    slap(e.clientX - rect.left, e.clientY - rect.top, false);
  });

  /* Nine ara sıra kendisi terlik fırlatır: önce kırmızı işaret */
  function grannyStrike() {
    if (heroVisible && !document.hidden) {
      const alive = roaches.filter(r => !r.dead && r.x > 60 && r.x < W - 60);
      const z = zone();
      let x, y;
      if (alive.length && Math.random() < 0.6) {
        const t = pick(alive); x = t.x + (Math.random() - 0.5) * 60; y = t.y + (Math.random() - 0.5) * 60;
      } else { x = W * (0.45 + Math.random() * 0.45); y = z.top + 40 + Math.random() * Math.max(20, H - z.top - 80); }
      x = Math.max(50, Math.min(W - 50, x)); y = Math.max(z.top + 30, Math.min(H - 40, y));
      const mk = document.createElement("div");
      mk.className = "target";
      mk.style.left = x + "px"; mk.style.top = y + "px";
      stage.appendChild(mk);
      setTimeout(() => {
        for (const r of roaches) if (!r.dead && Math.random() < 0.5 && Math.hypot(r.x - x, r.y - y) < 160) {
          r.a = Math.atan2(r.y - y, r.x - x); r.boost = 0.8; r.pause = 0;
        }
      }, 450);
      setTimeout(() => slap(x, y, true), 700);
      setTimeout(() => mk.remove(), 1150);
    }
    setTimeout(grannyStrike, 5000 + Math.random() * 4000);
  }
  if (!reduceMotion) setTimeout(grannyStrike, 3500);
  setTimeout(() => yell(true), 1900);

  // terlik imleci (fare ile)
  if (matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", e => {
      const overUI = e.target.closest(".hero-panel, .toast");
      stage.classList.toggle("has-hand", !overUI);
      hero.style.cursor = overUI ? "" : "none";
      const rect = stage.getBoundingClientRect();
      hand.style.left = (e.clientX - rect.left) + "px";
      hand.style.top = (e.clientY - rect.top) + "px";
    });
    hero.addEventListener("pointerleave", () => stage.classList.remove("has-hand"));
  }
})();
