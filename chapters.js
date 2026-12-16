(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pinned = matchMedia("(min-width: 900px) and (min-height: 640px)");
  const root = document.documentElement;
  const progressBar = document.querySelector(".reading-progress");
  const range = document.querySelector(".range-chapter");
  const sticky = range.querySelector(".range-sticky");
  const gallery = range.querySelector(".range-gallery");
  const track = range.querySelector(".range-track");
  const cards = [...track.querySelectorAll(".range-card")];
  const controls = range.querySelector(".range-controls");
  const buttons = [...controls.querySelectorAll("button")];
  const craft = document.querySelector(".craft-chapter");
  const story = document.querySelector(".story-chapter");
  const milestones = [...story.querySelectorAll(".story-years li")];
  const breakRoom = document.querySelector(".break-chapter");
  const footer = document.querySelector(".site-footer");
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const lerp = (from, to, progress) => from + (to - from) * progress;
  const px = (value) => `${value.toFixed(2)}px`;
  const set = (target, property, value) => target.style.setProperty(property, value);

  let bounds;
  let frame = 0;
  let lenis;
  let trigger;
  let breakTimeline;
  let usePin;
  let selected = -1;
  let progressStops = [];
  let distance = 0;
  controls.hidden = false;

  function updateSelection(progress) {
    const next = progressStops.reduce((closest, stop, index) =>
      Math.abs(stop - progress) < Math.abs(progressStops[closest] - progress) ? index : closest, 0);
    if (selected === next) return;
    buttons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === next)));
    selected = next;
  }

  function drawRange() {
    const geometry = bounds.range;
    const progress = usePin
      ? clamp((scrollY - geometry.start) / (geometry.end - geometry.start))
      : clamp(gallery.scrollLeft / Math.max(1, distance));
    set(track, "--range-shift", px(usePin ? -distance * progress : 0));
    set(range, "--range-fill", String(progress));
    updateSelection(progress);
    if (!reduced.matches) {
      set(range, "--range-title-y", px(22 * (1 - sceneProgress(geometry, .94, .31))));
      cards.forEach((card, index) => {
        const focus = 1 - clamp(Math.abs(progress - progressStops[index]) * 1.6);
        set(card, "--range-image-scale", (1.04 + .11 * focus).toFixed(3));
      });
    }
  }

  function sceneProgress(box, entry, exit) {
    const start = box.top - innerHeight * entry;
    const end = Math.max(start + 1, box.bottom - innerHeight * exit);
    return clamp((scrollY - start) / (end - start));
  }

  function drawChapters() {
    if (reduced.matches) return;
    const crafting = sceneProgress(bounds.craft, .92, .25);
    set(craft, "--craft-title-y", px(42 * (1 - clamp(crafting * 2.2))));
    set(craft, "--wafer-offset", px(lerp(30, -35, crafting)));
    set(craft, "--pour-offset", px(lerp(58, -60, crafting)));
    set(craft, "--wafer-zoom", lerp(1.29, 1.035, crafting).toFixed(3));
    set(craft, "--pour-zoom", lerp(1.35, 1.08, crafting).toFixed(3));
    set(craft, "--pour-mask", `${(26 * (1 - clamp(crafting * 2.65))).toFixed(2)}%`);

    const history = sceneProgress(bounds.story, .76, .37);
    set(story, "--archive-zoom", lerp(1.34, 1.065, history).toFixed(3));
    set(story, "--archive-y", px(lerp(22, -10, history)));
    set(story, "--story-line", String(clamp(history * 1.4)));
    milestones.forEach((milestone, index) => {
      const rowProgress = sceneProgress(bounds.years[index], .95, .63);
      set(milestone, "--year-offset", px(24 * (1 - rowProgress)));
    });

    if (!breakTimeline) {
      const takingABreak = sceneProgress(bounds.breakRoom, .96, .29);
      set(breakRoom, "--break-mask", `${(33 * (1 - clamp(takingABreak * 1.85))).toFixed(2)}%`);
      set(breakRoom, "--break-zoom", lerp(1.32, 1.075, takingABreak).toFixed(3));
      set(breakRoom, "--break-photo-y", px(lerp(19, -12, takingABreak)));
      set(breakRoom, "--break-copy-y", px(lerp(60, -16, takingABreak)));
    }

    const closing = sceneProgress(bounds.footer, 1, .96);
    set(footer, "--footer-alpha", lerp(.68, 1, closing).toFixed(3));
    set(footer, "--footer-y", px(18 * (1 - closing)));
  }

  function draw() {
    frame = 0;
    if (!bounds) return;
    set(progressBar, "--reading-progress", String(clamp(scrollY / Math.max(1, bounds.pageHeight))));
    drawRange();
    drawChapters();
  }

  function queueDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function measure() {
    const pageBox = (element) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top + scrollY, bottom: rect.bottom + scrollY };
    };
    const rangeBox = pageBox(range);
    const padding = getComputedStyle(range);
    const stickyTop = usePin ? parseFloat(getComputedStyle(sticky).top) || 0 : 0;
    rangeBox.start = rangeBox.top + parseFloat(padding.paddingTop) - stickyTop;
    rangeBox.end = Math.max(rangeBox.start + 1, rangeBox.bottom - parseFloat(padding.paddingBottom) - sticky.offsetHeight - stickyTop);
    distance = Math.max(0, track.scrollWidth - gallery.clientWidth);
    const origin = cards[0].offsetLeft;
    const delta = cards.at(-1).offsetLeft - origin;
    progressStops = cards.map((card) => (card.offsetLeft - origin) / Math.max(1, delta));
    bounds = {
      pageHeight: root.scrollHeight - innerHeight,
      range: rangeBox,
      craft: pageBox(craft),
      story: pageBox(story),
      years: milestones.map(pageBox),
      breakRoom: pageBox(breakRoom),
      footer: pageBox(footer),
    };
    queueDraw();
  }

  function goToCard(index) {
    const fraction = progressStops[index];
    if (!usePin) {
      gallery.scrollTo({ left: distance * fraction, behavior: reduced.matches ? "auto" : "smooth" });
      return;
    }
    const target = lerp(bounds.range.start, bounds.range.end, fraction);
    if (lenis) lenis.scrollTo(target);
    else window.scrollTo({ top: target, behavior: "smooth" });
  }

  buttons.forEach((button, index) => button.addEventListener("click", () => goToCard(index)));
  gallery.addEventListener("scroll", queueDraw, { passive: true });
  window.addEventListener("scroll", () => { if (!trigger) queueDraw(); }, { passive: true });
  window.addEventListener("resize", measure, { passive: true });

  function motionSettings() {
    const wasPinned = usePin;
    usePin = pinned.matches && !reduced.matches;
    root.classList.toggle("chapter-motion", usePin);
    if (wasPinned !== usePin && usePin) gallery.scrollLeft = 0;

    lenis?.destroy();
    lenis = undefined;
    trigger?.kill();
    trigger = undefined;
    breakTimeline?.revert();
    breakTimeline = undefined;
    if (reduced.matches) {
      [range, craft, story, breakRoom, footer, ...cards, ...milestones].forEach((element) => element.removeAttribute("style"));
    } else {
      if (typeof Lenis === "function") lenis = new Lenis({ autoRaf: true, anchors: true, lerp: .115, smoothWheel: true });
      if (window.gsap && window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
        lenis?.on("scroll", ScrollTrigger.update);
        trigger = ScrollTrigger.create({ start: 0, end: "max", onUpdate: queueDraw, onRefresh: measure });
        breakTimeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: breakRoom, start: "top 96%", end: "bottom 29%", scrub: .55 },
        });
        breakTimeline
          .addLabel("open")
          .fromTo(breakRoom, { "--break-mask": "33%" }, { "--break-mask": "0%", duration: .54 }, "open")
          .fromTo(breakRoom, { "--break-zoom": 1.32, "--break-photo-y": "19px" },
            { "--break-zoom": 1.075, "--break-photo-y": "-12px", duration: 1 }, "open")
          .fromTo(breakRoom, { "--break-copy-y": "55px" },
            { "--break-copy-y": "-16px", duration: .93 }, "open+=.07");
      }
    }
    measure();
  }

  reduced.addEventListener("change", motionSettings);
  pinned.addEventListener("change", motionSettings);
  document.fonts?.ready.then(measure);
  new ResizeObserver(measure).observe(document.body);
  motionSettings();
})();
