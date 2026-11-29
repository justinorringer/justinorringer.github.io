// Home carousel: dots, auto-advance, and keeping focus on the visible slide.
// Swiping is plain CSS scroll-snap, so it works without this script.
(function () {
  const strip = document.querySelector('.home-slides');
  const dotBar = document.querySelector('.home-dots');
  if (!strip || !dotBar) return;

  const slides = Array.from(strip.children);
  const dots = Array.from(dotBar.children);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INTERVAL = 6000;
  let current = 0;
  let timer = null;
  let stopped = reduceMotion; // once someone takes control, stop auto-advancing

  dotBar.hidden = false;

  function show(i) {
    current = i;
    dots.forEach(function (d, n) { d.setAttribute('aria-current', String(n === i)); });
    // Only the visible slide is tabbable, so Tab doesn't scroll to hidden ones.
    slides.forEach(function (s, n) { s.tabIndex = n === i ? 0 : -1; });
  }

  function go(i) {
    strip.scrollTo({ left: i * strip.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
    show(i);
  }

  function start() {
    if (stopped || timer) return;
    timer = setInterval(function () { go((current + 1) % slides.length); }, INTERVAL);
  }

  function pause() {
    clearInterval(timer);
    timer = null;
  }

  function stop() {
    stopped = true;
    pause();
  }

  dots.forEach(function (dot, i) {
    dot.addEventListener('click', function () { stop(); go(i); });
  });

  // Keep the dots in sync with swipes and keyboard scrolling.
  let ticking = false;
  strip.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      const i = Math.round(strip.scrollLeft / strip.clientWidth);
      if (i !== current && slides[i]) show(i);
    });
  }, { passive: true });

  strip.addEventListener('pointerdown', stop);
  strip.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop(); }, { passive: true });

  const carousel = strip.parentElement;
  carousel.addEventListener('mouseenter', pause);
  carousel.addEventListener('mouseleave', start);
  carousel.addEventListener('focusin', pause);
  carousel.addEventListener('focusout', function (e) {
    if (!carousel.contains(e.relatedTarget)) start();
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause(); else start();
  });

  // Snap back to the current slide if the frame is resized mid-way.
  window.addEventListener('resize', function () { strip.scrollLeft = current * strip.clientWidth; });

  show(0);
  start();
})();
