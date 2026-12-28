/* ==========================================================================
   WMS Functional Implementation — "Dock to Dispatch"
   Route line progress, moving package icon, sticky station tracker,
   API category filter, and accessible click-to-enlarge lightbox.
   ========================================================================== */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const routeShell = document.getElementById("route-shell");
  const routeFill = document.getElementById("route-fill");
  const routePackage = document.getElementById("route-package");
  const topbarProgress = document.getElementById("topbar-progress-fill");
  const currentCodeEl = document.getElementById("current-station-code");
  const currentNameEl = document.getElementById("current-station-name");
  const currentDotEl = document.querySelector(".topbar__dot");

  const stationSections = Array.from(document.querySelectorAll(".station"));
  const trackedSections = Array.from(document.querySelectorAll("section[data-station-code]"));
  const navLinks = Array.from(document.querySelectorAll(".topbar__nav a[data-nav]"));

  /* ------------------------------------------------------------------------
     1. Scroll-driven route rail + package icon + sticky station indicator
     ------------------------------------------------------------------------ */
  let ticking = false;

  function updateProgress() {
    const scrollY = window.scrollY || window.pageYOffset;
    const viewportH = window.innerHeight;
    const docH = document.documentElement.scrollHeight - viewportH;
    const docPct = docH > 0 ? Math.max(0, Math.min(1, scrollY / docH)) : 0;

    if (topbarProgress) {
      topbarProgress.style.width = `${(docPct * 100).toFixed(2)}%`;
    }

    // Update sticky topbar active station label first so nav & completion stay strictly synchronized
    const probeY = scrollY + Math.min(200, viewportH * 0.32);
    let activeSection = trackedSections[0];

    for (const sec of trackedSections) {
      const top = sec.getBoundingClientRect().top + scrollY;
      if (top <= probeY) {
        activeSection = sec;
      }
    }

    const activeIdx = trackedSections.indexOf(activeSection);

    // Move package along the vertical route line inside #route-shell
    if (routeShell && routeFill && routePackage) {
      const shellRect = routeShell.getBoundingClientRect();
      const shellTop = shellRect.top + scrollY;
      const shellHeight = routeShell.offsetHeight;
      const anchorY = scrollY + viewportH * 0.42;
      const rawTravel = anchorY - shellTop;
      const minTravel = 18;
      const maxTravel = Math.max(minTravel, shellHeight - 18);
      const clamped = Math.max(minTravel, Math.min(maxTravel, rawTravel));

      routeFill.style.height = `${clamped}px`;
      routePackage.style.top = `${clamped}px`;

      // Mark stations complete when strictly above the active section OR passed by the package
      stationSections.forEach((sec) => {
        const secIdx = trackedSections.indexOf(sec);
        const secTop = sec.getBoundingClientRect().top + scrollY;
        const secHeight = sec.offsetHeight;
        const passPoint = secTop + Math.min(secHeight * 0.78, secHeight - 70);
        const passed = secIdx < activeIdx || anchorY >= passPoint;
        sec.classList.toggle("is-done", passed);

        const navMatch = navLinks.find((a) => a.getAttribute("data-nav") === sec.id);
        if (navMatch) {
          navMatch.classList.toggle("is-done", passed);
        }
      });
    }

    if (activeSection) {
      const code = activeSection.getAttribute("data-station-code") || "DOCK";
      const name = activeSection.getAttribute("data-station-name") || "Overview";
      if (currentCodeEl && currentCodeEl.textContent !== code) {
        currentCodeEl.textContent = code;
      }
      if (currentNameEl && currentNameEl.textContent !== name) {
        currentNameEl.textContent = name;
      }
      if (currentDotEl) {
        currentDotEl.classList.toggle("is-done", activeSection.classList.contains("is-done"));
      }

      navLinks.forEach((a) => {
        a.classList.toggle("is-active", a.getAttribute("data-nav") === activeSection.id);
      });
    }

    // Also reveal any elements already at or above the viewport so jump-scroll never leaves blanks
    revealAlreadyInOrAboveView();

    ticking = false;
  }

  function revealAlreadyInOrAboveView() {
    const cutoff = window.innerHeight + 140;
    revealEls.forEach((el) => {
      if (!el.classList.contains("is-visible")) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= cutoff) {
          el.classList.add("is-visible");
        }
      }
    });
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateProgress);
    }
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate, { passive: true });

  /* ------------------------------------------------------------------------
     2. Subtle scroll-in reveal (respects prefers-reduced-motion)
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const io = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: "120px 0px 120px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  updateProgress();

  /* ------------------------------------------------------------------------
     3. API Testing filter tabs
     ------------------------------------------------------------------------ */
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn[data-filter]"));
  const apiCards = Array.from(document.querySelectorAll(".api-card[data-category]"));

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-filter");
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      apiCards.forEach((card) => {
        const match = target === "all" || card.getAttribute("data-category") === target;
        card.hidden = !match;
      });
      requestUpdate();
    });
  });

  /* ------------------------------------------------------------------------
     4. Accessible Click-to-Enlarge Lightbox
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxRef = document.getElementById("lightbox-ref");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  const closeTriggers = Array.from(document.querySelectorAll("[data-lightbox-close]"));

  let currentIndex = -1;
  let lastFocus = null;

  function getVisibleFrames() {
    return Array.from(document.querySelectorAll("figure[data-lightbox-src]")).filter((fig) => {
      return !fig.hidden && fig.offsetParent !== null;
    });
  }

  function showFrameAt(index) {
    const frames = getVisibleFrames();
    if (!frames.length) return;
    currentIndex = (index + frames.length) % frames.length;
    const fig = frames[currentIndex];
    const src = fig.getAttribute("data-lightbox-src") || "";
    const ref = fig.getAttribute("data-lightbox-ref") || "";
    const cap = fig.getAttribute("data-lightbox-caption") || "";
    const imgEl = fig.querySelector("img");

    lightboxImg.src = src;
    lightboxImg.alt = imgEl ? imgEl.alt : cap;
    lightboxRef.textContent = ref ? `${ref} (${currentIndex + 1}/${frames.length})` : `${currentIndex + 1}/${frames.length}`;
    lightboxCaption.textContent = cap;
  }

  function openLightbox(fig) {
    const frames = getVisibleFrames();
    const idx = frames.indexOf(fig);
    if (idx === -1) return;
    lastFocus = document.activeElement;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    showFrameAt(idx);
    const closeBtn = lightbox.querySelector(".lightbox__close");
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
    lightboxImg.src = "";
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus();
    }
  }

  document.querySelectorAll("figure[data-lightbox-src]").forEach((fig) => {
    const btn = fig.querySelector(".win-frame__btn");
    if (btn) {
      btn.addEventListener("click", () => openLightbox(fig));
    }
  });

  closeTriggers.forEach((el) => el.addEventListener("click", closeLightbox));

  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", () => showFrameAt(currentIndex - 1));
  }
  if (lightboxNext) {
    lightboxNext.addEventListener("click", () => showFrameAt(currentIndex + 1));
  }

  document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") {
      closeLightbox();
    } else if (e.key === "ArrowLeft") {
      showFrameAt(currentIndex - 1);
    } else if (e.key === "ArrowRight") {
      showFrameAt(currentIndex + 1);
    }
  });
})();
