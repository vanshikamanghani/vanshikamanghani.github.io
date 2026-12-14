/* =========================================================================
   main.js — small personal details: local time, footer year, cursor.
   Nothing here is required for content or navigation to work.
   ========================================================================= */
(() => {
  "use strict";

  /* ---------- Local time in India (hero status line) ---------- */
  const clock = document.querySelector("[data-clock]");
  if (clock && window.Intl) {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => { clock.textContent = `${fmt.format(new Date())} IST`; };
    tick();
    setInterval(tick, 30000);
  }

  /* ---------- Footer year ---------- */
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Desktop cursor follower ----------
     A small ring that trails the pointer. The native cursor stays visible,
     the ring never captures events, and it is off for touch, coarse
     pointers and reduced motion. */
  const cursor = document.querySelector(".cursor");
  const label = cursor?.querySelector(".cursor__label");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!cursor || !fine || reduce) return;

  document.documentElement.classList.add("has-cursor");
  let x = -100, y = -100, cx = -100, cy = -100, frame = 0;

  const loop = () => {
    cx += (x - cx) * 0.2;
    cy += (y - cy) * 0.2;
    cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    frame = Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1 ? requestAnimationFrame(loop) : 0;
  };

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    x = event.clientX;
    y = event.clientY;
    cursor.classList.remove("is-hidden");
    cursor.classList.add("is-live");
    if (!frame) frame = requestAnimationFrame(loop);
  }, { passive: true });

  document.addEventListener("pointerover", (event) => {
    const labelled = event.target.closest("[data-cursor]");
    const interactive = event.target.closest("a, button, [tabindex='0']");
    cursor.classList.toggle("is-label", Boolean(labelled));
    cursor.classList.toggle("is-hover", Boolean(interactive) && !labelled);
    if (label) label.textContent = labelled ? labelled.dataset.cursor : "";
  });
  document.documentElement.addEventListener("pointerleave", () => cursor.classList.add("is-hidden"));
})();
