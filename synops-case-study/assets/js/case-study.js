/* =========================================================================
   case-study.js — shared case-study behaviour (copied from the
   engineering case study): menu overlay, scroll progress, reveals,
   chapter counter and the screenshot lightbox.
   SynOps additions: Tab is trapped inside the open lightbox, and links
   or hashes that point into a closed <details> open it.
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
    const inView = new Set();
    const chapterIO = new IntersectionObserver((entries) => {
      // Opening a fold can push the next chapter away without this one re-entering, so track what is in view.
      entries.forEach((entry) => { entry.isIntersecting ? inView.add(entry.target) : inView.delete(entry.target); });
      const entered = entries.filter((entry) => entry.isIntersecting).pop();
      const current = entered ? entered.target : [...inView].pop();
      if (current) chapterOut.textContent = current.dataset.chapter;
    }, { rootMargin: "-35% 0px -60% 0px" });
    document.querySelectorAll("[data-chapter]").forEach((s) => chapterIO.observe(s));
  }

  /* ---------- Smooth in-page chapter jumps ---------- */
  document.querySelectorAll("a[data-jump]").forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      openFolds(target);
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", link.getAttribute("href"));
    });
  });

  /* ---------- Supporting detail (<details>) ---------- */
  function openFolds(el) {
    for (let d = el.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
  }
  function openFromHash() {
    let target = null;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) { /* malformed hash */ }
    if (!target || !target.closest("details")) return;
    openFolds(target);
    target.scrollIntoView({ behavior: "auto", block: "start" });
  }
  window.addEventListener("hashchange", openFromHash);
  window.addEventListener("load", openFromHash, { once: true }); // after images have settled
  document.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", () => {
    if (!d.open) d.querySelectorAll("video").forEach((v) => v.pause());
    updateProgress();
  }));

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
    // Keep keyboard focus inside the lightbox while it is open (focus trap).
    if (event.key === "Tab" && lb && !lb.hidden) {
      event.preventDefault();
      lb.querySelector(".lightbox__close").focus();
      return;
    }
    if (event.key !== "Escape") return;
    if (lb && !lb.hidden) { closeLightbox(); return; }
    closeMenu();
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
