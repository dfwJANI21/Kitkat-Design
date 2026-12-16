(() => {
  const root = document.documentElement;
  const stage = document.querySelector(".stage");
  const scenes = [...document.querySelectorAll(".chapter-flow > section")];
  const [range, craft, story, room] = scenes;
  const cards = [...range.querySelectorAll(".range-card")];
  const gallery = range.querySelector(".range-gallery");
  const controls = range.querySelector(".range-controls");
  const buttons = [...controls.querySelectorAll("button")];
  const years = [...story.querySelectorAll(".story-years li")];
  const progress = document.querySelector(".reading-progress");
  const stops = [1.2, 2.2, 3.2];
  const starts = [.59, 3.88, 6, 8.97, Infinity];
  const chapters = { main: 0, hero: 0, products: stops[0], inside: 4.5, story: 6.55, "break-room": 9.7 };
  const motion = matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 610px) and (min-width: 340px)");
  let film;
  let smooth;
  let context;
  let active = -1;
  controls.hidden = false;

  function select(index) {
    if (index === active) return;
    active = index;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    range.style.setProperty("--range-fill", String((index + 1) / cards.length));
  }

  function jump(time, immediate = false) {
    const { start, end } = film.scrollTrigger;
    const top = start + (end - start) * time / film.duration();
    if (smooth) smooth.scrollTo(top, { immediate, duration: .84 });
    else window.scrollTo({ top, behavior: immediate ? "instant" : "smooth" });
  }

  buttons.forEach((button, index) => button.addEventListener("click", () => {
    if (film) jump(stops[index]);
    else gallery.scrollLeft = (gallery.scrollWidth - gallery.clientWidth) * index / 2;
  }));
  gallery.addEventListener("scroll", () => {
    if (!film) select(Math.round(2 * gallery.scrollLeft / Math.max(1, gallery.scrollWidth - gallery.clientWidth)));
  });

  function syncScenes() {
    const time = this.time();
    if (stage.inert !== (time > starts[0])) stage.inert = time > starts[0];
    scenes.forEach((section, index) => {
      const hidden = time <= starts[index] || time > starts[index + 1];
      if (section.inert !== hidden) section.inert = hidden;
    });
    select(time < 1.7 ? 0 : time < 2.7 ? 1 : 2);
    progress.style.setProperty("--reading-progress", this.progress());
  }

  function buildFilm() {
    const mobile = innerWidth < 900;
    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onUpdate: syncScenes,
      scrollTrigger: {
        trigger: "#main", start: "top top", end: "bottom bottom", scrub: .18,
        invalidateOnRefresh: true,
      },
    });
    // The opening starts at the fracture in the hero bar.
    const origin = mobile ? "51% 70%" : "72% 54%";
    tl.to(".hero-art", { scale: 1.74, rotation: -9, transformOrigin: "51% 55%", duration: .87 }, 0)
      .to(".hero-copy", { xPercent: -33, yPercent: -16, opacity: 0, duration: .67 }, 0)
      .to(".site-header", { yPercent: -120, duration: .49 }, .04)
      .set(range, { visibility: "visible" }, .1)
      .fromTo(range, { clipPath: "circle(0% at " + origin + ")" },
        { clipPath: "circle(125% at " + origin + ")", duration: .96 }, .1)
      .from(".range-intro h2 span", { xPercent: i => i ? 90 : -90, stagger: .07, duration: .7 }, .17)
      .from(".range-controls, .range-tail, .range-intro .chapter-label", { opacity: 0, y: 24, duration: .35 }, .74)
      .set(stage, { visibility: "hidden" }, 1.09);

    cards.forEach((card, i) => {
      const at = stops[i];
      const side = i % 2 ? -1 : 1;
      tl.fromTo(card, { rotationY: -82 * side, rotationZ: 22 * side, z: -380, xPercent: 105 },
        { rotationY: 0, rotationZ: -5 * side, z: 0, xPercent: 0, duration: .73, ease: "power1.inOut" }, at - .77)
        .fromTo(card, { opacity: 0 }, { opacity: 1, duration: .18 }, at - .77);
      if (i < 2) {
        tl.to(card, { rotationY: 80 * side, rotationZ: -16 * side, xPercent: -105, z: -380, duration: .72, ease: "power1.inOut" }, at + .14)
          .to(card, { opacity: 0, duration: .18 }, at + .68);
      }
    });
    tl.to(range, { backgroundColor: "#f9aa53", color: "#5a1708", duration: .65 }, 1.36)
      .to(range, { backgroundColor: "#40142c", color: "#ffdda5", duration: .65 }, 2.36)
      .to(".range-intro h2 span", { xPercent: i => i ? -8 : 8, ease: "none", duration: 2.35 }, 1.15)
      .to(".range-dark .range-card-copy, .range-tail, .range-controls", { opacity: 0, duration: .35 }, 3.39)
      .to(".range-dark", { rotationZ: 0, scale: 3.9, duration: .92 }, 3.32)
      .set(craft, { visibility: "visible" }, 3.52)
      .set(".craft-heading", { opacity: 0 }, 3.52)
      .to(".craft-heading", { opacity: 1, duration: .18 }, 4.13)
      .fromTo(craft, { clipPath: "inset(48% 49% round 10vw)" },
        { clipPath: "inset(0% 0% round 0vw)", duration: .84 }, 3.52)
      .set(range, { visibility: "hidden" }, 4.38)
      .fromTo(".craft-wafer img", { scale: 1.58 }, { scale: 1, duration: 1.37, ease: "none" }, 3.65)
      .fromTo(".craft-heading h2 > *", { xPercent: -65, skewX: -17, opacity: 0 },
        { xPercent: 0, skewX: 0, opacity: 1, stagger: .085, duration: .42 }, 4.05)
      .from(".craft-notes p:first-child", { autoAlpha: 0, y: 36, duration: .38 }, 4.07)
      .fromTo(".craft-chocolate", { clipPath: "polygon(0 0,100% 0,100% 0,70% 0,44% 0,22% 0,0 0)" },
        { clipPath: "polygon(0 0,100% 0,100% 122%,70% 153%,44% 100%,22% 142%,0 113%)", duration: .92 }, 4.67)
      .to(".craft-notes p:first-child", { autoAlpha: 0, y: -32, duration: .26 }, 4.77)
      .from(".craft-notes p:last-child", { autoAlpha: 0, y: 32, duration: .26 }, 5.04)
      .to(".craft-chocolate img", { scale: 1.34, transformOrigin: "64% 34%", duration: 1.36 }, 4.85)
      .to(".craft-heading h2 em", { xPercent: 8, duration: .85 }, 4.71)
      .set(story, { visibility: "visible" }, 5.65)
      .fromTo(story, { clipPath: "inset(0 50%)" }, { clipPath: "inset(0 0%)", duration: .8 }, 5.65)
      .set(craft, { visibility: "hidden" }, 6.46)
      .from(".story-visual", { yPercent: 70, rotation: -12, duration: .67 }, 5.77)
      .from(".story-copy", { xPercent: 40, autoAlpha: 0, duration: .47 }, 5.97)
      .fromTo(".story-visual img", { scale: 1.07, xPercent: 0 },
        { scale: 1.6, xPercent: -13, duration: 2.64, ease: "none" }, 6);

    years.forEach((year, i) => {
      const at = 6.52 + i * .88;
      tl.fromTo(year, { yPercent: 58, autoAlpha: 0, rotationX: -65 },
        { yPercent: 0, autoAlpha: 1, rotationX: 0, duration: .44 }, at - .4);
      if (i < 2) tl.to(year, { yPercent: -55, autoAlpha: 0, rotationX: 65, duration: .34 }, at + .21);
    });

    tl.set(room, { visibility: "visible" }, 8.6)
      .fromTo(room, { clipPath: "inset(37% 42% round 50%)", scale: .68 },
        { clipPath: "inset(0% 0% round 0%)", scale: 1, duration: .93 }, 8.6)
      .to(".story-visual", { rotation: 10, scale: .7, duration: .68 }, 8.56)
      .fromTo(".break-photo img", { scale: 1.65 }, { scale: 1, duration: 1.4 }, 8.6)
      .from(".break-copy > *", { autoAlpha: 0, yPercent: 95, stagger: .07, duration: .51 }, 9.05)
      .set(story, { visibility: "hidden" }, 9.55);
    gsap.from(".footer-main > *", { yPercent: 65, stagger: .15, scrollTrigger: {
      trigger: ".site-footer", start: "top bottom", end: "bottom bottom", scrub: true,
    } });
    syncScenes.call(tl);
    return tl;
  }

  function setup() {
    const current = film?.time();
    context?.revert();
    smooth?.destroy();
    smooth = film = null;
    [stage, ...scenes].forEach(section => { section.inert = false; });
    const enabled = motion.matches && window.gsap && window.ScrollTrigger;
    root.classList.toggle("film-on", Boolean(enabled));
    gallery.tabIndex = enabled ? -1 : 0;
    gallery.scrollLeft = 0;
    select(0);
    if (!enabled) {
      progress.style.removeProperty("--reading-progress");
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      smooth = new Lenis({ autoRaf: true, lerp: .14 });
      smooth.on("scroll", ScrollTrigger.update);
    }
    context = gsap.context(() => { film = buildFilm(); });
    ScrollTrigger.refresh();
    const time = current ?? chapters[location.hash.slice(1)];
    if (time !== undefined) jump(time, true);
  }

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!film || !link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const id = link.hash.slice(1);
    if (!Object.hasOwn(chapters, id)) return;
    event.preventDefault();
    history.pushState(null, "", link.hash);
    jump(chapters[id]);
    if (id === "hero") document.getElementById(id).focus({ preventScroll: true });
  });
  window.addEventListener("hashchange", () => {
    const time = chapters[location.hash.slice(1)];
    if (film && time !== undefined) jump(time);
  });
  motion.addEventListener("change", setup);
  matchMedia("(max-width: 899px)").addEventListener("change", setup);
  setup();
})();
