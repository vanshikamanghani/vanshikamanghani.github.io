/* =========================================================================
   page-transition.js — the pink/yellow curtain between pages.

   The home page already plays this curtain when it swaps in-page views
   (e.g. opening Soulo). This script gives links to the other pages
   (case studies, and back to the home page) the same feel:
     1. leaving: the two layers rise to cover the screen, then the browser
        navigates;
     2. arriving: an inline <head> snippet adds .curtain-in to <html> before
        the first paint, so the page starts covered, and this script lifts
        the layers off.
   Skipped entirely when the visitor prefers reduced motion. Content never
   depends on it: if anything fails, the curtain is simply removed.
   Shared by index.html and each *-case-study folder (each keeps a copy).
   ========================================================================= */
(() => {
  "use strict";

  const KEY = "vm-curtain";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const curtain = document.querySelector(".view-curtain");
  const layers = curtain ? [...curtain.children] : [];
  const canAnimate = !reduce.matches && layers.length && typeof layers[0].animate === "function";
  const timing = (delay) => ({ duration: 380, delay, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });

  function reset() {
    layers.forEach((layer) => layer.getAnimations().forEach((a) => a.cancel()));
    root.classList.remove("curtain-in");
    if (curtain) curtain.style.visibility = "";
  }

  /* ---------- Arriving: lift the curtain ---------- */
  try { sessionStorage.removeItem(KEY); } catch (_) { /* storage blocked */ }
  if (root.classList.contains("curtain-in")) {
    if (!canAnimate) reset();
    else {
      curtain.style.visibility = "visible";
      const lift = [...layers].reverse().map((layer, i) =>
        layer.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], timing(120 + i * 70)).finished);
      Promise.all(lift).catch(() => {}).finally(reset);
    }
  }

  // Returning with the Back button can restore this page from the cache
  // with the curtain still covering it: clear it.
  window.addEventListener("pageshow", (event) => { if (event.persisted) reset(); });

  /* ---------- Leaving: cover, then navigate ---------- */
  if (!canAnimate) return;
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
    let url;
    try { url = new URL(link.href, location.href); } catch (_) { return; }
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    const page = (path) => path.replace(/index\.html$/, "");
    if (page(url.pathname) === page(location.pathname)) return; // same page: hash routing handles it
    if (!/(\.html|\/)$/.test(url.pathname)) return;           // only pages, not files like the CV

    event.preventDefault();
    try { sessionStorage.setItem(KEY, "1"); } catch (_) { /* storage blocked: arrive without the curtain */ }
    curtain.style.visibility = "visible";
    const cover = layers.map((layer, i) =>
      layer.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], timing(i * 70)).finished);
    let gone = false;
    const go = () => { if (!gone) { gone = true; location.href = url.href; } };
    Promise.all(cover).then(go, go);
    setTimeout(go, 900);                                      // never strand the visitor
  });
})();
