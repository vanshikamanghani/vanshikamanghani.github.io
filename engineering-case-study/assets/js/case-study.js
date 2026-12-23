/* =========================================================================
   case-study.js — standalone behaviour for the AI engineering workflows
   case study: menu overlay, scroll progress, reveals, chapter counter,
   screenshot lightbox and the prototype walkthrough.
   Content is fully visible without JavaScript.
   ========================================================================= */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canObserve = "IntersectionObserver" in window;

  /* ---------- Reveals ---------- */
  const revealTargets = document.querySelectorAll("[data-reveal]");
  if (!reduceMotion && canObserve) {
    root.classList.add("motion-ready");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Scroll progress ---------- */
  const bar = document.querySelector(".scroll-progress__bar");
  let ticking = false;
  function updateProgress() {
    if (!bar) return;
    const max = root.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.setProperty("--progress", ratio.toFixed(4));
  }
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { updateProgress(); ticking = false; });
  }, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  updateProgress();

  /* ---------- Chapter counter in the sticky bar ---------- */
  const chapterOut = document.querySelector("[data-chapter-out]");
  if (chapterOut && canObserve) {
    const chapterIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) chapterOut.textContent = entry.target.dataset.chapter; });
    }, { rootMargin: "-35% 0px -60% 0px" });
    document.querySelectorAll("[data-chapter]").forEach((s) => chapterIO.observe(s));
  }

  /* ---------- Smooth in-page chapter jumps ---------- */
  document.querySelectorAll("a[data-jump]").forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", link.getAttribute("href"));
    });
  });

  /* ---------- Menu overlay (same markup as the portfolio) ---------- */
  const menu = document.getElementById("site-menu");
  const menuButton = document.querySelector(".menu-button");
  let menuTimer = 0;
  function openMenu() {
    if (!menu) return;
    clearTimeout(menuTimer);
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.add("is-open"));
    menuButton?.setAttribute("aria-expanded", "true");
    root.classList.add("menu-open");
    menu.querySelector("[data-menu-close]")?.focus();
  }
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.classList.remove("is-open");
    menuButton?.setAttribute("aria-expanded", "false");
    root.classList.remove("menu-open");
    menuTimer = setTimeout(() => { menu.hidden = true; }, reduceMotion ? 0 : 320);
    menuButton?.focus();
  }
  menuButton?.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  menu?.querySelector("[data-menu-close]")?.addEventListener("click", closeMenu);

  /* ---------- Phone crops: alt text follows the image shown ---------- */
  const phoneCrop = window.matchMedia("(max-width: 639px)");
  const crops = [...document.querySelectorAll("img[data-alt-phone]")];
  crops.forEach((img) => { img.dataset.altFull = img.alt; });
  const syncAlt = () => crops.forEach((img) => { img.alt = phoneCrop.matches ? img.dataset.altPhone : img.dataset.altFull; });
  phoneCrop.addEventListener?.("change", syncAlt);
  syncAlt();

  /* ---------- Lightbox for screenshots ---------- */
  const lb = document.querySelector(".lightbox");
  const lbImg = lb?.querySelector("img");
  const lbCap = lb?.querySelector(".lightbox__cap");
  const lbTitle = lb?.querySelector(".lightbox__title");
  let lastTrigger = null;
  function openLightbox(trigger) {
    if (!lb) return;
    const img = trigger.querySelector("img");
    lastTrigger = trigger;
    lbImg.src = trigger.dataset.full || img.currentSrc || img.src;
    const alt = img.dataset.altFull || img.alt; // the lightbox always shows the full screen
    lbImg.alt = alt;
    lbTitle.textContent = trigger.dataset.title || "Screen";
    lbCap.textContent = alt;
    lb.hidden = false;
    root.classList.add("lb-open");
    lb.querySelector(".lightbox__close").focus();
  }
  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    root.classList.remove("lb-open");
    lbImg.removeAttribute("src");
    lastTrigger?.focus();
  }
  document.querySelectorAll("[data-zoom]").forEach((t) => t.addEventListener("click", () => openLightbox(t)));
  lb?.querySelector(".lightbox__close").addEventListener("click", closeLightbox);
  lb?.addEventListener("click", (e) => { if (e.target === lb || e.target.classList.contains("lightbox__body")) closeLightbox(); });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (lb && !lb.hidden) { closeLightbox(); return; }
    closeMenu();
  });

  /* ---------- Prototype walkthrough (tabs) ---------- */
  document.querySelectorAll("[data-walk]").forEach((walk) => {
    const tabs = [...walk.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
    const prev = walk.querySelector("[data-walk-prev]");
    const next = walk.querySelector("[data-walk-next]");
    let index = 0;
    function select(i, focus) {
      index = Math.max(0, Math.min(tabs.length - 1, i));
      tabs.forEach((t, n) => {
        const on = n === index;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        panels[n].hidden = !on;
      });
      if (focus) tabs[index].focus();
      tabs[index].scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
      if (prev) prev.disabled = index === 0;
      if (next) next.disabled = index === tabs.length - 1;
    }
    tabs.forEach((t, n) => {
      t.addEventListener("click", () => select(n));
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); select(index + 1, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); select(index - 1, true); }
        if (e.key === "Home") { e.preventDefault(); select(0, true); }
        if (e.key === "End") { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
    prev?.addEventListener("click", () => select(index - 1));
    next?.addEventListener("click", () => select(index + 1));
    select(0);
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
