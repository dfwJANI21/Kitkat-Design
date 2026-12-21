(() => {
  const root = document.documentElement;
  const stage = document.querySelector(".stage");
  const scenes = [...document.querySelectorAll(".chapter-flow > section")];
  const [range, race, story, room] = scenes;
  const canLinks = document.querySelector(".can-links");
  const finish = room.querySelector(".break-finish");
  const cards = [...range.querySelectorAll(".range-card")];
  const gallery = range.querySelector(".range-gallery");
  const controls = range.querySelector(".range-controls");
  const buttons = [...controls.querySelectorAll("button")];
  const years = [...story.querySelectorAll(".story-years li")];
  const progress = document.querySelector(".reading-progress");
  const stops = cards.map((_, i) => 1.12 + i * .24);
  const count = controls.querySelector("output");
  const video = race.querySelector("video");
  const wall = { index: 0 };
  const last = stops.at(-1);
  // Coalesce scroll updates while decoding, including on hosts without range support.
  function scrubVideo(media) {
    let target = 0;
    let started = false;
    function seek() {
      if (media.controls || media.seeking || !media.readyState || !media.seekable.length) return;
      if (media.seekable.end(0) >= target && Math.abs(media.currentTime - target) > .016) {
        media.currentTime = target;
      }
    }
    async function load() {
      started = true;
      if (location.protocol.startsWith("http")) {
        try {
          const response = await fetch(media.src);
          if (response.ok) media.src = URL.createObjectURL(await response.blob());
        } catch { /* Let the media element retry the original URL. */ }
      }
      media.preload = "auto";
      media.load();
    }
    media.addEventListener("seeked", seek);
    media.addEventListener("loadeddata", seek);
    return seconds => {
      target = seconds;
      if (!started) load();
      else seek();
    };
  }
  const scrubRace = scrubVideo(video);
  const scrubCan = scrubVideo(document.querySelector(".can-shell video"));

  function arrange() {
    const radius = cards[0].offsetWidth * 2.5;
    cards.forEach((card, i) => {
      // Wrap only beyond the visible edges to keep the wall full at both ends.
      const d = gsap.utils.wrap(-cards.length / 2, cards.length / 2, i - wall.index);
      card.style.visibility = Math.abs(d) > 2.6 ? "hidden" : "";
      const a = d * .43;

      card.style.transform = "translate(-50%,-50%) translate3d(" +
        Math.sin(a)*radius + "px,0," + (1-Math.cos(a))*radius + "px) rotateY(" + -a + "rad)";
    });
    select(Math.round(wall.index));
  }
  const starts = [.59, 3.64, 6.09, 8.97, Infinity];
  const chapters = { main: 0, hero: 0, products: stops[0], f1: 3.99, inside: 3.99, story: 6.55, "break-room": 9.7 };
  const archiveLinks = [...story.querySelectorAll(".archive-head a")];
  const dates = [chapters.story, 7.4, 8.28];
  years.forEach((year, i) => { chapters[year.id] = dates[i]; });
  let currentEra = -1;
  const motion = matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 610px) and (min-width: 340px)");
  let film;
  let smooth;
  let context;
  let active = -1;
  controls.hidden = false;

  function select(index) {
    if (index === active) return;
    active = index;
    count.textContent = String(index + 1).padStart(2, "0") + " / " + cards.length;
    count.setAttribute("aria-label", cards[index].textContent.trim());
    buttons[1].ariaLabel = index === cards.length - 1 && motion.matches ? "Enter Formula 1" : "Next product";
    cards.forEach((card, i) => { card.tabIndex = root.classList.contains("film-on") && index !== i ? -1 : 0; });
  }

  function jump(time, immediate = false) {
    const { start, end } = film.scrollTrigger;
    const top = start + (end - start) * time / film.duration();
    if (smooth) smooth.scrollTo(top, { immediate, duration: .84 });
    else window.scrollTo({ top, behavior: immediate ? "instant" : "smooth" });
  }

  function go(index) {
    if (film && index === cards.length) return jump(chapters.f1);
    const i = (index + cards.length) % cards.length;
    if (film) jump(stops[i]);
    else gallery.scrollLeft = (gallery.scrollWidth - gallery.clientWidth) * i / (cards.length - 1);
  }
  buttons.forEach((button, i) => button.addEventListener("click", () => go(active + (i ? 1 : -1))));
  range.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    go(active + (event.key === "ArrowLeft" ? -1 : 1));
  });
  gallery.addEventListener("scroll", () => {
    if (film) return;
    const ratio = gallery.scrollLeft / Math.max(1, gallery.scrollWidth - gallery.clientWidth);
    select(Math.round((cards.length - 1) * Math.min(1, Math.max(0, ratio))));
  });
  cards.forEach((card, i) => {
    card.addEventListener("click", event => {
      if (film && i !== active) {
        event.preventDefault();
        go(i);
      }
    });
    if (window.Motion) Motion.hover(card, () => {
      if (!motion.matches) return;
      const pack = card.querySelector("img");
      const spring = { type: "spring", stiffness: 260, damping: 18 };
      Motion.animate(pack, { scale: 1.09 }, spring);
      return () => Motion.animate(pack, { scale: 1 }, spring);
    });
  });

  // Keep the GSAP entrance on the letter and hover on its inner glyph.
  // Measure the stationary word so moving a glyph never changes its hit area.
  const words = [...room.querySelectorAll(".break-stop h3 > span:not(.taped)")].map(word => {
    const letters = [...word.children].map(letter => {
      const glyph = document.createElement("span");
      glyph.textContent = letter.textContent;
      letter.replaceChildren(glyph);
      return { letter, glyph };
    });
    return { word, letters };
  });
  let pointer = null;
  let hoverFrame = 0;

  function updateLetters() {
    hoverFrame = 0;
    const changes = [];
    for (const { word, letters } of words) {
      const box = pointer && !room.inert && motion.matches ? word.getBoundingClientRect() : null;
      const near = box && box.height && pointer.y > box.top - box.height * .12 &&
        pointer.y < box.bottom && pointer.x > box.left - box.height * .55 &&
        pointer.x < box.right + box.height * .55;
      for (const { letter, glyph } of letters) {
        if (!near) {
          if (glyph.style.transform) changes.push([glyph, ""]);
          continue;
        }
        const dx = (box.left + letter.offsetLeft + letter.offsetWidth / 2 - pointer.x) / box.height;
        const dy = (box.top + box.height * .46 - pointer.y) / box.height;
        const weight = Math.max(0, 1 - Math.hypot(dx, dy * .75) / .96);
        const lift = weight * weight * (3 - 2 * weight);
        const lean = dx * lift;
        const transform = lift ? "translate(" + lean * 30 + "%," + -lift * 15 +
          "%) rotate(" + lean * 24 + "deg) scale(" + (1 + lift * .085) + ")" : "";
        changes.push([glyph, transform]);
      }
    }
    for (const [glyph, transform] of changes) glyph.style.transform = transform;
    if (room.inert || !motion.matches) pointer = null;
  }

  function queueLetters() {
    if (!hoverFrame && pointer) hoverFrame = requestAnimationFrame(updateLetters);
  }
  function resetLetters() {
    if (!pointer) return;
    queueLetters();
    pointer = null;
  }
  room.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || !motion.matches) return;
    pointer = { x: event.clientX, y: event.clientY };
    queueLetters();
  });
  room.addEventListener("pointerleave", resetLetters);
  room.addEventListener("pointercancel", resetLetters);
  window.addEventListener("blur", resetLetters);

  function syncScenes() {
    const time = this.time();
    if (stage.inert !== (time > starts[0])) stage.inert = time > starts[0];
    scenes.forEach((section, index) => {
      const hidden = time <= starts[index] || time > starts[index + 1];
      if (section.inert !== hidden) section.inert = hidden;
    });
    if (finish.inert !== (time < 13.6)) finish.inert = time < 13.6;
    queueLetters();
    const era = time < 6.98 ? 0 : time < 7.84 ? 1 : 2;
    if (era !== currentEra) {
      currentEra = era;
      years.forEach((year, i) => {
        year.setAttribute("aria-hidden", String(i !== era));
        if (i === era) archiveLinks[i].setAttribute("aria-current", "step");
        else archiveLinks[i].removeAttribute("aria-current");
      });
    }
    const target = time <= 5.72 ? Math.max(0, (time - 3.36) * 15 / (5.72 - 3.36))
      : Math.min(20, 15 + (time - 5.72) * 5 / .74);
    race.style.setProperty("--lap", target / 20);
    if (time > 1.1 || video.readyState) scrubRace(target);
    progress.style.setProperty("--reading-progress", this.progress());
  }

  function buildFilm() {
    const pack = document.querySelector(".travel-pack");
    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onUpdate: syncScenes,
      scrollTrigger: {
        trigger: "#main", start: "top top", end: "bottom bottom", scrub: .18,
        invalidateOnRefresh: true,
      },
    });
    const packSize = () => cards[0].offsetWidth * .91;
    // The edges share one fracture line at rest, then part behind the pack.
    const seam = [0, -1, .6, -.4, 1.6, -.8, 0, -1.4, -.6, 1, -.5];
    function heroSplit(gap) {
      const edge = x => seam.map((offset, i) => (x + offset) + "% " + i * 10 + "%");
      return "polygon(" + [...edge(50 - gap), ...edge(50 + gap).reverse()].join(",") + ")";
    }
    // Anchor the wrapper between the painted hands, then bring it forward
    // and down before it settles into the centre of the gallery.
    const restingPack = stage.querySelector(".hero-static-pack");
    const home = property => () => getComputedStyle(restingPack)[property];
    // Always centre by percentage, even when GSAP reads a pixel translation.
    gsap.set(pack, { x: 0, y: 0, xPercent: -50, yPercent: -50 });
    tl.fromTo(pack, { top: home("top"), left: home("left"), width: home("width"), rotation: -12 },
      { top: "63%", left: "50%", rotation: -6, duration: .28 }, .04)
      .to(pack, { top: "51%", rotation: -21, duration: .54 }, .32)
      .to(pack, { width: packSize, duration: .99 }, .04)
      .to(".aureole", { scale: 1.8, opacity: 0, duration: .27 }, .01)
      .to(".hero-plate", { scale: 1.4, duration: .82 }, .02)
      .to(".headline-break", { xPercent: -28, yPercent: -65, opacity: 0, duration: .44 }, .05)
      .to(".headline-kitkat", { xPercent: 28, yPercent: -45, opacity: 0, duration: .44 }, .1)
      .to(".hero-actions", { yPercent: 130, opacity: 0, duration: .36 }, .08)
      .to(".site-header", { yPercent: -120, duration: .48 }, .28)
      .set(range, { visibility: "visible" }, .32)
      .fromTo(range, { clipPath: heroSplit(0) }, { clipPath: heroSplit(52), duration: .66 }, .33)
      .from(".range-intro h2 span", { y: 28, opacity: 0, stagger: .05, duration: .34 }, .56)
      .from(".range-controls, .range-tail", { opacity: 0, y: 24, duration: .31 }, .77)
      .fromTo(cards[0].querySelector("img"), { visibility: "hidden" }, { visibility: "visible", immediateRender: true, duration: .001 }, 1.029)
      .set(pack, { visibility: "hidden" }, 1.03)
      .set(stage, { visibility: "hidden" }, 1.09);

    wall.index = 0;
    arrange();
    const aperture = () => {
      const x = (range.clientWidth - cards[0].offsetWidth) / 2;
      const y = range.clientHeight * .51 - cards[0].offsetHeight / 2;
      return "inset(" + y + "px " + x + "px " + (y - range.clientHeight * .02) +
        "px " + x + "px round " + cards[0].offsetWidth * .075 + "px)";
    };
    tl.from(cards.slice(1), { opacity: 0, duration: .37 }, .69)
      .to(wall, { index: cards.length - 1, ease: "none", duration: last - stops[0], onUpdate: arrange }, stops[0])
      .set(race, { visibility: "visible" }, 3.36)
      .fromTo(race, { clipPath: aperture, opacity: 0 },
        { clipPath: "inset(0px 0px 0px 0px round 0px)", duration: .51 }, 3.36)
      .to(race, { opacity: 1, duration: .12 }, 3.36)
      .to(".range-track", { scale: 1.45, duration: .5 }, 3.36)
      .set(range, { visibility: "hidden" }, 3.88)
      .to(".race-copy", { opacity: 1, duration: .12 }, 3.78)
      .fromTo(".race-copy > *", { xPercent: -22, opacity: 0 },
        { xPercent: 0, opacity: 1, stagger: .035, duration: .21 }, 3.73)
      .to(".race-copy", { autoAlpha: 0, yPercent: 12, duration: .13 }, 4.13)
      .from(".skip-race", { autoAlpha: 0, duration: .2 }, 3.86)
      .set(story, { visibility: "visible" }, 5.72)
      .to(race, { yPercent: -100, ease: "power2.in", duration: .74 }, 5.72)
      .fromTo(story, { yPercent: 100 }, { yPercent: 0, ease: "power2.in", duration: .74 }, 5.72)
      .set(race, { visibility: "hidden" }, 6.46);

    // Slide a torn edge across the previous print. Each print stays opaque
    // underneath so reversing through the tear never exposes a blank frame.
    const edge = [0, 2, -1, 2, 0, 3, 0, 2, -1, 2, -2, 1, 0, 3, 0, -1, 2, -2, 1, 0];
    function tear(x) {
      const points = edge.map((n, i) => (x + n - i) + "% " + (100 * i / (edge.length - 1)) + "%");
      return "polygon(" + points.join(",") + ", 130% 100%, 130% 0%)";
    }
    years.forEach((year, i) => {
      const at = dates[i] - .67;
      const tilt = parseFloat(getComputedStyle(year).getPropertyValue('--tilt'));
      if (i) {
        tl.fromTo(year, { clipPath: tear(123) }, { clipPath: tear(-4), duration: .55 }, at)
          .to(years[i-1].querySelector("figure"), { xPercent: -6, rotation: -4, duration: .52 }, at)
          .to(years[i-1].querySelectorAll(".archive-date span"),
            { yPercent: -115, stagger: .025, duration: .32 }, at + .18);
      }
      tl.fromTo(year.querySelectorAll(".archive-date span"), { yPercent: 118 },
        { yPercent: 0, duration: .38, stagger: .048, ease: "power3.out" }, at + .12)
        .fromTo(year.querySelector("figure"),
          { xPercent: i ? 70 : 0, yPercent: i ? 16 : 80, rotation: i === 1 ? 24 : -22, scale: .74 },
          { xPercent: 0, yPercent: 0, rotation: tilt, scale: 1, ease: "power3.out", duration: .52 }, at + .08)
        .fromTo(year.querySelectorAll("h3,p"), { clipPath: "inset(0% 0% 100% 0%)", y: 18 },
          { clipPath: "inset(-10% -6% -10% -6%)", y: 0, stagger: .055, duration: .27 }, at + .34)
        .fromTo(year.querySelector("img"), { scale: .97 }, { scale: 1.045, ease: "none", duration: .72 }, at + .3);
    });
    tl.to(".archive-head nav", { color: "#fff0d6", duration: .09 }, 6.90)
      .to(story, { color: "#fff0d6", duration: .09 }, 7.02)
      .set(room, { visibility: "visible" }, 8.6)
      .fromTo(room, { clipPath: "ellipse(85% 0% at 50% 100%)" },
        { clipPath: "ellipse(85% 130% at 50% 100%)", duration: .93 }, 8.6)
      .to("#year-1958 figure", { rotation: 19, scale: 1.42, xPercent: -32, duration: .7 }, 8.56)
      .from(".break-invite", { yPercent: 75, rotation: -7, scale: .72, duration: .68 }, 8.9)
      .set(story, { visibility: "hidden" }, 9.55);

    // Each stop is an absolutely positioned point on one oversize sheet.
    // Track its center using percentages of the sticky viewport, even on resize.
    const sheet = room.querySelector(".break-map");
    const moments = [...room.querySelectorAll(".break-stop")];
    const route = [...moments, finish];
    const arrivals = [10.53, 11.72, 12.91, 13.94];
    route.forEach((stop, i) => {
      const at = arrivals[i];
      const duration = i === 0 || i === 3 ? .77 : 1.06;
      tl.to(sheet, {
        xPercent: () => 50 - 100 * stop.offsetLeft / room.clientWidth,
        yPercent: () => 50 - 100 * stop.offsetTop / room.clientHeight,
        duration, ease: "power1.inOut",
      }, at - duration);
      if (i === 3) return;
      const seal = stop.querySelector(".pack-seal");
      const trail = stop.querySelector("path");
      tl.fromTo(seal, { rotation: -145, scale: .48 }, {
        rotation: 22, scale: 1, duration: .91, ease: "power2.out",
      }, at - .64)
        .to(seal, { rotation: 156, duration: .6, ease: "power1.in" }, at + .27)
        .fromTo(stop.querySelector(".taped"), { rotation: i === 1 ? 24 : -24, scale: .7 },
          { rotation: i === 1 ? -9 : 7, scale: 1, duration: .58, ease: "back.out(1.4)" }, at - .5)
        .fromTo(stop.querySelector(".taped img"), { scale: 1.33 }, { scale: 1, duration: .98 }, at - .52)
        .fromTo(stop.querySelectorAll("h3 i"), { rotation: k => k % 2 ? -11 : 9, yPercent: k => k % 2 ? 14 : -10 },
          { rotation: 0, yPercent: 0, duration: .38, stagger: .042 }, at - .56);
      if (trail) {
        tl.fromTo(trail, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .52 }, at + .09)
          .fromTo(stop.querySelector(".crossing"), { rotation: -160, yPercent: 46, scale: .45 },
            { rotation: 144, yPercent: -34, scale: 1.2, duration: .95, ease: "power1.out" }, at + .18);
      }
    });
    tl.from(".break-finish > *", { rotation: i => i ? 12 : -12, scale: .83, stagger: .06, duration: .63 }, 13.31)
      .to(".break-finish img", { scale: 1.08, duration: .38 }, 13.62);
    const roll = { seconds: 0 };
    canLinks.inert = true;
    const footer = gsap.timeline({
      onUpdate() { canLinks.inert = this.time() < .94; },
      scrollTrigger: {
        trigger: ".site-footer", start: "top bottom", end: "bottom bottom",
        scrub: .62, invalidateOnRefresh: true,
      },
    });
    footer.fromTo(".can-shell", {
      y: () => document.querySelector(".site-footer").offsetHeight * .63, rotation: -3,
    }, { y: 0, rotation: 0, duration: .94, ease: "power1.out" }, 0)
      .to(roll, { seconds: 2.16, duration: .68, ease: "none",
        onUpdate: () => scrubCan(roll.seconds) }, .26)
      .from(".footer-can nav", { opacity: 0, y: 14, duration: .2 }, .8)
      .from(".footer-logo, .footer-resources", { opacity: 0, y: 20, duration: .4 }, .4);
    syncScenes.call(tl);
    return tl;
  }

  function setup() {
    resetLetters();
    const current = film?.time();
    context?.revert();
    smooth?.destroy();
    smooth = film = null;
    [stage, finish, canLinks, ...scenes].forEach(section => { section.inert = false; });
    const enabled = motion.matches && window.gsap && window.ScrollTrigger;
    root.classList.toggle("film-on", Boolean(enabled));
    gallery.tabIndex = enabled ? -1 : 0;
    gallery.scrollLeft = 0;
    video.controls = !enabled;
    video.pause();
    cards.forEach(card => { card.style.transform = card.style.visibility = ""; });
    active = -1;
    select(0);
    currentEra = -1;
    if (!enabled) {
      years.forEach(year => year.removeAttribute("aria-hidden"));
      archiveLinks.forEach(link => link.removeAttribute("aria-current"));
      progress.style.removeProperty("--reading-progress");
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      smooth = new Lenis({
        autoRaf: true,
        smoothWheel: true,
        wheelMultiplier: .6,
        lerp: .085,
      });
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
  window.addEventListener("resize", () => { if (film) arrange(); });
  motion.addEventListener("change", setup);
  matchMedia("(max-width: 899px)").addEventListener("change", setup);
  setup();
})();
