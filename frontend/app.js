(() => {
  const FRAME_COUNT = 280;
  const FRAME_PREFIX = "frames/ezgif-frame-";
  const FRAME_EXT = ".jpg";
  const INITIAL_READY_THRESHOLD = 48;

  const canvas = document.getElementById("hero-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const scrollSection = document.getElementById("scroll-experience");
  const preloader = document.getElementById("preloader");
  const preloaderBar = document.getElementById("preloader-bar");
  const preloaderTrack = preloader.querySelector(".preloader-bar-track");
  const preloaderCount = document.getElementById("preloader-count");
  const preloaderPercent = document.getElementById("preloader-percent");
  const frameCounter = document.getElementById("frame-counter");
  const railFill = document.getElementById("rail-fill");
  const scrollCue = document.getElementById("scroll-cue");

  const storyCards = Array.from(document.querySelectorAll(".story-card"));
  const revealFooter = document.querySelector(".reveal-footer");
  const chapterButtons = Array.from(document.querySelectorAll(".chapter-pill"));
  const railDots = Array.from(document.querySelectorAll(".rail-dot"));

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frameWarning = null;

  /** @type {(HTMLImageElement | null)[]} */
  const frames = new Array(FRAME_COUNT).fill(null);
  const loadedFlags = new Array(FRAME_COUNT).fill(false);

  let loadedCount = 0;
  let preloaderDismissed = false;
  let targetProgress = 0;
  let currentProgress = 0;
  let lastRenderedIndex = -1;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let dpr = 1;

  function padFrame(index) {
    return String(index + 1).padStart(3, "0");
  }

  function framePath(index) {
    return `${FRAME_PREFIX}${padFrame(index)}${FRAME_EXT}`;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function smoothstep(edge0, edge1, x) {
    if (edge0 === edge1) return x >= edge1 ? 1 : 0;
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /**
   * Computes normalized [0, 1] scroll progress through the sticky animation track.
   */
  function getScrollProgress() {
    const rect = scrollSection.getBoundingClientRect();
    const scrollableDistance = scrollSection.offsetHeight - window.innerHeight;
    if (scrollableDistance <= 0) return 0;
    return clamp(-rect.top / scrollableDistance, 0, 1);
  }

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    canvas.width = Math.round(viewportWidth * dpr);
    canvas.height = Math.round(viewportHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastRenderedIndex = -1;
    renderFrame(currentProgress, true);
  }

  /**
   * Finds the requested frame if loaded, otherwise falls back to nearest loaded frame.
   */
  function resolveFrame(index) {
    if (loadedFlags[index] && frames[index]) {
      return frames[index];
    }
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      if (index - offset >= 0 && loadedFlags[index - offset] && frames[index - offset]) {
        return frames[index - offset];
      }
      if (index + offset < FRAME_COUNT && loadedFlags[index + offset] && frames[index + offset]) {
        return frames[index + offset];
      }
    }
    return null;
  }

  /**
   * Draws an image scaled with "cover" aspect ratio onto the full-viewport canvas.
   */
  function drawCoverImage(img) {
    const imgWidth = img.naturalWidth || 1920;
    const imgHeight = img.naturalHeight || 1080;
    const scale = Math.max(viewportWidth / imgWidth, viewportHeight / imgHeight);
    const drawWidth = imgWidth * scale;
    const drawHeight = imgHeight * scale;
    const drawX = (viewportWidth - drawWidth) * 0.5;
    const drawY = (viewportHeight - drawHeight) * 0.5;

    ctx.fillStyle = "#040710";
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);
    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
  }

  function updateOverlays(progress) {
    for (const card of storyCards) {
      const start = Number(card.dataset.start);
      const peakStart = Number(card.dataset.peakStart);
      const peakEnd = Number(card.dataset.peakEnd);
      const end = Number(card.dataset.end);

      const fadeIn = start <= 0 ? 1 : smoothstep(start, peakStart, progress);
      const fadeOut = 1 - smoothstep(peakEnd, end, progress);
      const opacity = clamp(fadeIn * fadeOut, 0, 1);
      const translateY = (1 - fadeIn) * 22 - smoothstep(peakEnd, end, progress) * 16;

      card.style.opacity = opacity.toFixed(3);
      card.style.transform = `translateY(${translateY.toFixed(1)}px)`;
    }

    if (revealFooter) {
      const rStart = Number(revealFooter.dataset.start);
      const rPeak = Number(revealFooter.dataset.peakStart);
      const revealAlpha = smoothstep(rStart, rPeak, progress);
      const revealY = (1 - revealAlpha) * 16;
      revealFooter.style.opacity = revealAlpha.toFixed(3);
      revealFooter.style.transform = `translate(-50%, ${revealY.toFixed(1)}px)`;
      revealFooter.classList.toggle("is-interactive", revealAlpha > 0.55);
    }

    if (railFill) {
      railFill.style.height = `${(progress * 100).toFixed(2)}%`;
    }

    if (scrollCue) {
      scrollCue.classList.toggle("is-hidden", progress > 0.035);
    }

    const activeChapter =
      progress < 0.24 ? 0 : progress < 0.54 ? 1 : progress < 0.84 ? 2 : 3;

    chapterButtons.forEach((btn, idx) => {
      btn.classList.toggle("is-active", idx === activeChapter);
    });
    railDots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === activeChapter);
    });
  }

  function renderFrame(progress, forceDraw = false) {
    const frameIndex = clamp(Math.round(progress * (FRAME_COUNT - 1)), 0, FRAME_COUNT - 1);
    frameCounter.textContent = `${padFrame(frameIndex)} / ${FRAME_COUNT}`;

    if (forceDraw || frameIndex !== lastRenderedIndex) {
      const img = resolveFrame(frameIndex);
      if (img) {
        drawCoverImage(img);
        lastRenderedIndex = frameIndex;
      }
    }

    updateOverlays(progress);
  }

  function animationLoop() {
    targetProgress = getScrollProgress();
    if (prefersReducedMotion) targetProgress = 0;
    const smoothing = prefersReducedMotion ? 1 : 0.16;
    const delta = targetProgress - currentProgress;

    if (Math.abs(delta) > 0.00015) {
      currentProgress += delta * smoothing;
      renderFrame(currentProgress);
    } else if (currentProgress !== targetProgress) {
      currentProgress = targetProgress;
      renderFrame(currentProgress);
    }

    window.requestAnimationFrame(animationLoop);
  }

  function dismissPreloader() {
    if (preloaderDismissed) return;
    preloaderDismissed = true;
    preloader.classList.add("is-hidden");
    currentProgress = getScrollProgress();
    targetProgress = currentProgress;
    renderFrame(currentProgress, true);
  }

  function updatePreloaderUI() {
    const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
    preloaderBar.style.width = `${pct}%`;
    preloaderTrack.setAttribute("aria-valuenow", String(pct));
    preloaderCount.textContent = `${loadedCount} / ${FRAME_COUNT} frames`;
    preloaderPercent.textContent = `${pct}%`;

    if (loadedCount >= INITIAL_READY_THRESHOLD && loadedFlags[0]) {
      dismissPreloader();
    }
    if (loadedCount === FRAME_COUNT) {
      dismissPreloader();
      renderFrame(currentProgress, true);
    }
  }

  function preloadFrames() {
    // Load key anchor frames first so scrubbing feels immediate, then fill remaining frames.
    const priorityOrder = [];
    const seen = new Set();

    for (let step = 0; step < FRAME_COUNT; step += 8) {
      priorityOrder.push(step);
      seen.add(step);
    }
    for (let i = 0; i < FRAME_COUNT; i++) {
      if (!seen.has(i)) priorityOrder.push(i);
    }

    let cursor = 0;
    const concurrency = 10;

    function loadNext() {
      if (cursor >= priorityOrder.length) return;
      const idx = priorityOrder[cursor++];
      const img = new Image();
      img.decoding = "async";

      img.onload = () => {
        frames[idx] = img;
        loadedFlags[idx] = true;
        loadedCount++;
        if (idx === 0 && lastRenderedIndex === -1) {
          drawCoverImage(img);
          lastRenderedIndex = 0;
        }
        updatePreloaderUI();
        loadNext();
      };

      img.onerror = () => {
        if (!frameWarning) {
          frameWarning = document.createElement("div");
          frameWarning.setAttribute("role", "status");
          frameWarning.style.cssText = "position:fixed;z-index:1000;left:50%;bottom:1rem;transform:translateX(-50%);max-width:calc(100vw - 2rem);padding:.65rem 1rem;border:1px solid rgba(251,191,36,.45);border-radius:.6rem;background:rgba(20,18,10,.94);color:#fde68a;font:12px Inter,system-ui,sans-serif;text-align:center";
          document.body.appendChild(frameWarning);
        }
        const failedNumber = padFrame(idx);
        const previous = frameWarning.dataset.failedFrames ? `${frameWarning.dataset.failedFrames}, ` : "";
        frameWarning.dataset.failedFrames = `${previous}${failedNumber}`;
        frameWarning.textContent = `Animation frame ${failedNumber} could not load. Showing the nearest available frame.`;
        loadedCount++;
        updatePreloaderUI();
        loadNext();
      };

      img.src = framePath(idx);
    }

    for (let c = 0; c < concurrency; c++) {
      loadNext();
    }
  }

  function scrollToNormalizedProgress(norm) {
    const scrollableDistance = scrollSection.offsetHeight - window.innerHeight;
    const sectionTop = scrollSection.offsetTop;
    const targetY = sectionTop + scrollableDistance * clamp(norm, 0, 1);
    window.scrollTo({
      top: targetY,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  [...chapterButtons, ...railDots].forEach((control) => {
    control.addEventListener("click", () => {
      const target = Number(control.dataset.target || 0);
      scrollToNormalizedProgress(target);
    });
  });

  window.addEventListener("resize", resizeCanvas, { passive: true });
  window.addEventListener(
    "scroll",
    () => {
      targetProgress = getScrollProgress();
    },
    { passive: true }
  );

  // Initialize
  resizeCanvas();
  preloadFrames();
  window.requestAnimationFrame(animationLoop);
})();
