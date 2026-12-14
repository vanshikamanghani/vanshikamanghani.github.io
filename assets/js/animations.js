/* =========================================================================
   animations.js — scroll reveals, progress bar, kinetic details.

   Content is always visible by default. Hidden "before reveal" states in
   CSS only apply once this script adds .motion-ready to <html>, and never
   when the visitor prefers reduced motion. Project cards are deliberately
   NOT part of any reveal so they can never be hidden.
   ========================================================================= */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canObserve = "IntersectionObserver" in window;
  const motion = !reduceMotion && canObserve;

  /* ---------- Scroll-triggered reveals ---------- */
  const revealTargets = document.querySelectorAll("[data-reveal], [data-split], .soulo-view .bars");
  if (motion) {
    root.classList.add("motion-ready");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Word-by-word highlight ("A little more about me") ---------- */
  const statement = document.querySelector("[data-words]");
  let words = [];
  if (statement && motion) {
    const walker = document.createTreeWalker(statement, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const span = document.createElement("span");
        span.className = "w";
        span.textContent = part;
        frag.appendChild(span);
      });
      node.parentNode.replaceChild(frag, node);
    });
    words = [...statement.querySelectorAll(".w")];
  }
  function updateWords() {
    if (!words.length || statement.offsetParent === null) return;
    const rect = statement.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 when the statement's top enters the lower viewport; 1 (fully lit)
    // once its bottom reaches ~80% of the viewport height — i.e. while reading.
    const progress = (vh * 0.92 - rect.top) / (rect.height + vh * 0.12);
    const lit = Math.round(Math.min(1, Math.max(0, progress)) * words.length);
    words.forEach((w, i) => w.classList.toggle("is-lit", i < lit));
  }

  /* ---------- Scroll progress bar ---------- */
  const bar = document.querySelector(".scroll-progress__bar");
  function updateProgress() {
    if (!bar) return;
    const max = root.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.setProperty("--progress", ratio.toFixed(4));
  }

  /* ---------- Marquee reacts to scroll speed ---------- */
  const marqueeTracks = [...document.querySelectorAll("[data-marquee]")];
  let lastY = window.scrollY;
  let boost = 0;
  let boostFrame = 0;
  function applyBoost() {
    boost *= 0.92;
    if (boost < 0.02) boost = 0;
    marqueeTracks.forEach((track) => track.getAnimations?.().forEach((a) => { a.playbackRate = 1 + boost; }));
    boostFrame = boost ? requestAnimationFrame(applyBoost) : 0;
  }
  function kickMarquee(delta) {
    if (reduceMotion || !marqueeTracks.length) return;
    boost = Math.min(5, boost + Math.abs(delta) / 40);
    if (!boostFrame) boostFrame = requestAnimationFrame(applyBoost);
  }

  /* ---------- One scroll loop ---------- */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      kickMarquee(y - lastY);
      lastY = y;
      updateProgress();
      updateWords();
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  document.addEventListener("viewchange", () => {
    lastY = window.scrollY;
    requestAnimationFrame(() => { updateProgress(); updateWords(); });
  });
  updateProgress();
  updateWords();

  /* ---------- Soulo chapter counter ---------- */
  const chapterOut = document.querySelector("[data-soulo-chapter]");
  if (chapterOut && canObserve) {
    const chapterIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) chapterOut.textContent = entry.target.dataset.chapter; });
    }, { rootMargin: "-35% 0px -60% 0px" });
    document.querySelectorAll("[data-chapter]").forEach((section) => chapterIO.observe(section));
    document.addEventListener("viewchange", (e) => { if (e.detail.view === "soulo") chapterOut.textContent = "00"; });
  }
})();
