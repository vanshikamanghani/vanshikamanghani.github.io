/* =========================================================================
   navigation.js — in-page views, hash routing, history, menu overlay.

   Routes (URL hash):
     #top, #work, #about, #contact  → Home view (scrolls to that section)
     #experience                    → Experience view
     #soulo                         → Soulo case-study view
   Any other hash that matches an element inside a view opens that view
   and scrolls to the element.

   Views are plain <div data-view> blocks toggled with the hidden attribute.
   No iframes, no page loads. Dispatches a "viewchange" event on document.
   ========================================================================= */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const views = new Map([...document.querySelectorAll("[data-view]")].map((el) => [el.dataset.view, el]));
  const ROUTES = { top: "home", work: "home", about: "home", contact: "home", experience: "experience", soulo: "soulo" };
  const VIEW_TOP = new Set(["top", "experience", "soulo"]);
  const HOME_SECTIONS = ["top", "work", "about", "contact"];

  const curtain = document.querySelector(".view-curtain");
  const menu = document.getElementById("site-menu");
  const menuButton = document.querySelector(".menu-button");

  const savedScroll = {};
  let currentView = null;
  let currentId = "top";
  let renderedHash = null;
  let busy = false;
  let menuTimer = 0;
  let lastFocus = null;

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  /* ---------- Helpers ---------- */
  function parse(hash) {
    let id = "top";
    try { id = decodeURIComponent((hash || "").replace(/^#/, "")) || "top"; } catch (_) { /* malformed hash */ }
    if (ROUTES[id]) return { id, view: ROUTES[id] };
    const el = document.getElementById(id);
    const owner = el && el.closest("[data-view]");
    if (owner) return { id, view: owner.dataset.view };
    return { id: "top", view: "home" };
  }

  function scrollToId(id, smooth) {
    const behavior = smooth && !reduceMotion.matches ? "smooth" : "auto";
    if (VIEW_TOP.has(id)) { window.scrollTo({ top: 0, behavior }); return; }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior, block: "start" });
  }

  function setActive(view, id) {
    const key = view === "home" ? id : view === "soulo" ? "work" : view;
    document.querySelectorAll("[data-nav]").forEach((link) => {
      const on = link.dataset.nav === key;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", view === "home" && key !== "top" ? "location" : "page");
      else link.removeAttribute("aria-current");
    });
  }

  /* ---------- View transition curtain ---------- */
  function playCurtain(swap) {
    const layers = curtain ? [...curtain.children] : [];
    if (reduceMotion.matches || !layers.length || typeof layers[0].animate !== "function") {
      swap();
      return Promise.resolve();
    }
    const timing = (delay) => ({ duration: 380, delay, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
    let swapped = false;
    const swapOnce = () => { if (!swapped) { swapped = true; swap(); } };
    curtain.style.visibility = "visible";
    const cover = layers.map((layer, i) =>
      layer.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], timing(i * 70)).finished);
    return Promise.all(cover)
      .then(() => {
        swapOnce();
        const reveal = [...layers].reverse().map((layer, i) =>
          layer.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], timing(60 + i * 70)).finished);
        return Promise.all(reveal);
      })
      .catch(() => {})
      .finally(() => {
        swapOnce(); // content must never stay hidden if an animation is interrupted
        layers.forEach((layer) => layer.getAnimations().forEach((a) => a.cancel()));
        curtain.style.visibility = "";
      });
  }

  /* ---------- Render ---------- */
  function render(state, { fromHistory = false, initial = false } = {}) {
    renderedHash = location.hash;

    if (state.view === currentView) {
      currentId = state.id;
      setActive(state.view, state.id);
      scrollToId(state.id, !initial);
      return;
    }

    if (currentView) savedScroll[currentView] = window.scrollY;
    const previous = currentView;

    const swap = () => {
      views.forEach((el, name) => { el.hidden = name !== state.view; });
      currentView = state.view;
      currentId = state.id;
      root.dataset.view = state.view;
      const viewEl = views.get(state.view);
      document.title = viewEl.dataset.title || document.title;

      if (fromHistory && VIEW_TOP.has(state.id) && savedScroll[state.view] != null) {
        window.scrollTo(0, savedScroll[state.view]);
      } else {
        scrollToId(state.id, false);
      }
      setActive(state.view, state.id);

      if (!initial) {
        viewEl.classList.remove("is-entering");
        void viewEl.offsetWidth; // restart the entrance animation
        viewEl.classList.add("is-entering");
        const clear = (event) => {
          if (event.target !== viewEl) return;
          viewEl.classList.remove("is-entering");
          viewEl.removeEventListener("animationend", clear);
        };
        viewEl.addEventListener("animationend", clear);
        if (state.view !== "home") viewEl.querySelector("h1[tabindex]")?.focus({ preventScroll: true });
      }
      document.dispatchEvent(new CustomEvent("viewchange", { detail: { view: state.view, id: state.id, previous } }));
    };

    if (initial) { swap(); return; }
    busy = true;
    playCurtain(swap).finally(() => { busy = false; });
  }

  function navigate(hash) {
    if (busy) return;
    const state = parse(hash);
    const target = "#" + state.id;
    if (location.hash !== target) history.pushState({ id: state.id }, "", target);
    render(state);
  }

  /* ---------- Link handling ---------- */
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");
    event.preventDefault();

    if (hash === "#main") { // skip link
      document.getElementById("main")?.focus();
      return;
    }
    closeMenu({ restoreFocus: false });
    if (link.hasAttribute("data-jump")) { // chapter links inside a view: scroll only
      scrollToId(hash.slice(1), true);
      return;
    }
    navigate(hash);
  });

  window.addEventListener("popstate", () => {
    closeMenu({ restoreFocus: false });
    render(parse(location.hash), { fromHistory: true });
  });
  window.addEventListener("hashchange", () => {
    if (location.hash !== renderedHash) render(parse(location.hash), { fromHistory: true });
  });

  /* ---------- Scroll spy for home sections ---------- */
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver((entries) => {
      if (currentView !== "home") return;
      entries.forEach((entry) => { if (entry.isIntersecting) setActive("home", entry.target.id); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    HOME_SECTIONS.forEach((id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
  }

  /* ---------- Menu overlay ---------- */
  function openMenu() {
    if (!menu) return;
    clearTimeout(menuTimer);
    lastFocus = document.activeElement;
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.add("is-open"));
    menuButton?.setAttribute("aria-expanded", "true");
    root.classList.add("menu-open");
    menu.querySelector("[data-menu-close]")?.focus();
  }
  function closeMenu({ restoreFocus = true } = {}) {
    if (!menu || menu.hidden) return;
    menu.classList.remove("is-open");
    menuButton?.setAttribute("aria-expanded", "false");
    root.classList.remove("menu-open");
    clearTimeout(menuTimer);
    menuTimer = setTimeout(() => { menu.hidden = true; }, reduceMotion.matches ? 0 : 320);
    if (restoreFocus) (lastFocus && document.contains(lastFocus) ? lastFocus : menuButton)?.focus();
  }

  menuButton?.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  menu?.querySelector("[data-menu-close]")?.addEventListener("click", () => closeMenu());
  document.addEventListener("keydown", (event) => {
    if (!menu || menu.hidden) return;
    if (event.key === "Escape") { closeMenu(); return; }
    if (event.key !== "Tab") return;
    const focusables = [...menu.querySelectorAll("a[href], button:not([disabled])")];
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  // Close the overlay if the viewport grows to desktop while it is open.
  window.matchMedia("(min-width: 900px)").addEventListener?.("change", () => closeMenu({ restoreFocus: false }));

  /* ---------- Boot ---------- */
  const initial = parse(location.hash);
  if (!location.hash) history.replaceState({ id: "top" }, "", "#top");
  render(initial, { initial: true });
  if (!VIEW_TOP.has(initial.id)) {
    // Re-align once fonts and images have settled.
    window.addEventListener("load", () => scrollToId(initial.id, false), { once: true });
  }

  window.Portfolio = Object.assign(window.Portfolio || {}, {
    navigate,
    get view() { return currentView; },
    get section() { return currentId; }
  });
})();
