// Photography page.
// Desktop (big landscape viewport): one set at a time as a 2x2 slide.
// Everything else: all sets in a vertical feed (pure CSS, no JS needed).
// Either way, tapping a photo opens the fullscreen viewer.
(function () {
  const gallery = document.querySelector('[data-gallery]');
  if (!gallery) return;

  // Keep in sync with $fit + landscape in _sass/_gallery.scss
  const slideshowQuery = matchMedia('(min-width: 900px) and (min-height: 640px) and (orientation: landscape)');
  const slides = Array.from(gallery.querySelectorAll('.gallery-slide'));
  const prevBtn = gallery.querySelector('.prev-btn');
  const nextBtn = gallery.querySelector('.next-btn');
  let current = 0;

  // ---- Slideshow (desktop) ----
  function showSlide(index, updateUrl) {
    if (index < 0 || index >= slides.length) return;
    slides[current].classList.remove('active');
    current = index;
    slides[current].classList.add('active');
    prevBtn.hidden = current === 0;
    nextBtn.hidden = current === slides.length - 1;
    // Start fetching the next set so it's ready when they click.
    const next = slides[current + 1];
    if (next) next.querySelectorAll('img[loading="lazy"]').forEach(function (img) { img.loading = 'eager'; });
    if (updateUrl) history.replaceState(history.state, '', '#' + slides[current].id);
  }

  prevBtn.addEventListener('click', function () { showSlide(current - 1, true); });
  nextBtn.addEventListener('click', function () { showSlide(current + 1, true); });

  document.addEventListener('keydown', function (e) {
    if (viewer.open || !slideshowQuery.matches) return;
    if (e.key === 'ArrowLeft') showSlide(current - 1, true);
    if (e.key === 'ArrowRight') showSlide(current + 1, true);
  });

  // Horizontal swipe (touch laptops / tablets in landscape). Ignores mostly-vertical moves.
  onSwipe(gallery, function (dir) {
    if (slideshowQuery.matches && !viewer.open) showSlide(current + dir, true);
  });

  // Deep link: /photography/#chrome (on load, and when the hash changes in place)
  function showLinkedSlide() {
    const linked = slides.findIndex(function (s) { return '#' + s.id === location.hash; });
    if (linked >= 0) showSlide(linked, false);
  }
  showLinkedSlide();
  window.addEventListener('hashchange', showLinkedSlide);

  // ---- Viewer ----
  const viewer = document.querySelector('.viewer');
  const viewerImg = viewer.querySelector('.viewer-img');
  const caption = viewer.querySelector('.viewer-caption');
  let viewerSet = null;
  let viewerIndex = 0;

  function viewerPhotos() {
    return Array.from(viewerSet.querySelectorAll('.photo'));
  }

  function showPhoto(index) {
    const photos = viewerPhotos();
    if (index < 0 || index >= photos.length) return;
    viewerIndex = index;
    const thumb = photos[index].querySelector('img');
    viewer.classList.add('loading');
    viewerImg.removeAttribute('src');
    viewerImg.sizes = '100vw';
    viewerImg.srcset = photos[index].dataset.large;
    viewerImg.alt = thumb.alt;
    caption.textContent = viewerSet.dataset.title + ' · ' + (index + 1) + ' / ' + photos.length;
    viewer.querySelector('.viewer-prev').hidden = index === 0;
    viewer.querySelector('.viewer-next').hidden = index === photos.length - 1;
  }

  viewerImg.addEventListener('load', function () { viewer.classList.remove('loading'); });
  viewerImg.addEventListener('error', function () { viewer.classList.remove('loading'); });

  function openViewer(photoButton) {
    viewerSet = photoButton.closest('.gallery-slide');
    showPhoto(viewerPhotos().indexOf(photoButton));
    if (!viewer.open) {
      viewer.showModal();
      // Give the viewer its own history entry so the Back button/gesture closes it.
      history.pushState({ viewer: true }, '');
    }
  }

  function closeViewer() {
    if (history.state && history.state.viewer) {
      history.back(); // popstate handler does the actual close
    } else {
      viewer.close();
    }
  }

  window.addEventListener('popstate', function () {
    if (viewer.open) viewer.close();
  });

  viewer.addEventListener('close', function () {
    const photos = viewerSet && viewerPhotos();
    if (photos && photos[viewerIndex]) photos[viewerIndex].focus({ preventScroll: true });
  });

  gallery.addEventListener('click', function (e) {
    const photo = e.target.closest('.photo');
    if (photo) openViewer(photo);
  });

  viewer.addEventListener('cancel', function (e) { // Escape
    e.preventDefault();
    closeViewer();
  });

  viewer.addEventListener('click', function (e) {
    if (e.target.closest('.viewer-prev')) return showPhoto(viewerIndex - 1);
    if (e.target.closest('.viewer-next')) return showPhoto(viewerIndex + 1);
    closeViewer(); // tap anywhere else (image, backdrop, ×) closes
  });

  viewer.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') showPhoto(viewerIndex - 1);
    if (e.key === 'ArrowRight') showPhoto(viewerIndex + 1);
  });

  onSwipe(viewer, function (dir) {
    // Don't hijack swipes while the user is pinch-zoomed in on a photo.
    if (window.visualViewport && visualViewport.scale > 1.01) return;
    showPhoto(viewerIndex + dir);
  });

  // If the page is restored from the back/forward cache, never come back with the viewer open.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && viewer.open) viewer.close();
  });

  // ---- Helpers ----
  // dir = +1 for a left swipe (next), -1 for a right swipe (previous).
  function onSwipe(el, handler) {
    let x0 = null, y0 = 0;
    el.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { x0 = null; return; }
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        e.stopPropagation();
        handler(dx < 0 ? 1 : -1);
      }
    });
  }

  // Cosmetic deterrent against casually saving photos.
  [gallery, viewer].forEach(function (el) {
    el.addEventListener('contextmenu', function (e) {
      if (e.target.tagName === 'IMG') e.preventDefault();
    });
  });
})();
