const toggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#main-nav");
const header = document.querySelector(".site-header");
const menuLabel = toggle.querySelector(".menu-label");
const mobileLayout = window.matchMedia("(max-width: 759px)");

function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  menuLabel.textContent = open ? "Close" : "Menu";
}

toggle.hidden = false;
toggle.addEventListener("click", () => {
  setMenu(toggle.getAttribute("aria-expanded") !== "true");
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a") && mobileLayout.matches) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileLayout.matches && toggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    toggle.focus();
  }
});

function closeOutsideMenu(event) {
  if (toggle.getAttribute("aria-expanded") === "true" && !header.contains(event.target)) setMenu(false);
}

document.addEventListener("pointerdown", closeOutsideMenu);
document.addEventListener("focusin", closeOutsideMenu);
mobileLayout.addEventListener("change", () => setMenu(false));

const stage = document.querySelector(".stage");
const intro = document.querySelector(".intro");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");

const revealTiming = {
  minimumLoad: 660,
  maximumLoad: 1450,
  afterSnap: 115,
  curtain: 640,
  settle: 1050,
};
let revealCancelled = false;

function clearIntro() {
  revealCancelled = true;
  stage.classList.remove("is-loading", "is-revealing");
  intro.hidden = true;
}

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

async function revealHero() {
  if (reduceMotion.matches) return;

  stage.classList.add("is-loading");
  intro.hidden = false;
  const artwork = [...document.querySelectorAll(".travel-pack, .hero-static-pack, .hero-painting")];
  const decoded = Promise.allSettled([document.fonts.ready, ...artwork.map((image) => image.decode?.())]);
  await Promise.all([
    wait(revealTiming.minimumLoad),
    Promise.race([decoded, wait(revealTiming.maximumLoad)]),
  ]);
  if (revealCancelled) return;

  intro.classList.add("is-snapping");
  window.setTimeout(() => {
    if (revealCancelled) return;
    stage.classList.replace("is-loading", "is-revealing");
    window.setTimeout(() => stage.classList.remove("is-revealing"), revealTiming.settle);
  }, revealTiming.afterSnap);
  window.setTimeout(() => { intro.hidden = true; }, revealTiming.curtain);
}

document.querySelector(".skip-link").addEventListener("focus", clearIntro);
revealHero();

const target = { x: 0, y: 0 };
const follow = { x: 0, y: 0 };
const chocolate = typeof LiquidChocolate === "function"
  ? new LiquidChocolate(stage.querySelector(".chocolate-trail"))
  : null;
const splashCanvas = stage.querySelector(".splash-cursor");
let fluid;

function cursorEffect() {
  if (fluid === undefined) {
    try {
      fluid = typeof createSplashCursor === "function" ? createSplashCursor(splashCanvas) : null;
    } catch {
      fluid = null;
    }
  }
  return fluid ?? chocolate;
}

splashCanvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  fluid = null;
});
splashCanvas.addEventListener("webglcontextrestored", () => { fluid = undefined; });
const depthLayers = [
  [stage.querySelector(".hero-plate"), "scene", -7, -4],
  [stage.querySelector(".hero-lettering"), "text", 8, 5],
  [stage.querySelector(".aureole"), "light", 6, 4],
  [stage.querySelector(".hero-actions"), "actions", 7, 5],
];
let frame = 0;
let lastTime = 0;

function drawDepth() {
  for (const [element, layer, depthX, depthY] of depthLayers) {
    element.style.setProperty(`--${layer}-x`, `${(follow.x * depthX).toFixed(2)}px`);
    element.style.setProperty(`--${layer}-y`, `${(follow.y * depthY).toFixed(2)}px`);
  }
}

function followPointer(time) {
  const elapsed = lastTime ? Math.min(time - lastTime, 48) : 16;
  const blend = 1 - Math.exp(-elapsed / 86);
  lastTime = time;
  follow.x += (target.x - follow.x) * blend;
  follow.y += (target.y - follow.y) * blend;

  const settled = Math.hypot(target.x - follow.x, target.y - follow.y) < .002;
  if (settled) Object.assign(follow, target);
  drawDepth();

  const trailIsVisible = (fluid ?? chocolate)?.draw(time);
  if (fluid && trailIsVisible === null) fluid = null;
  if (settled && !trailIsVisible) {
    frame = 0;
    lastTime = 0;
  } else {
    frame = requestAnimationFrame(followPointer);
  }
}

function easeTo(x, y) {
  Object.assign(target, { x, y });
  if (!frame) frame = requestAnimationFrame(followPointer);
}

const magneticButtons = [...stage.querySelectorAll(".button")];

function resetButton(link) {
  link.style.removeProperty("--pull-x");
  link.style.removeProperty("--pull-y");
  link.style.removeProperty("--pour-x");
}

for (const link of magneticButtons) {
  link.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || reduceMotion.matches || event.pointerType !== "mouse" || !intro.hidden) return;
    const box = link.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - .5;
    const y = (event.clientY - box.top) / box.height - .5;
    link.style.setProperty("--pull-x", `${(x * 23).toFixed(2)}px`);
    link.style.setProperty("--pull-y", `${(y * 14).toFixed(2)}px`);
    link.style.setProperty("--pour-x", `${(50 + x * 65).toFixed(2)}%`);
  }, { passive: true });
  link.addEventListener("pointerleave", () => resetButton(link));
}

function stopTracking() {
  cancelAnimationFrame(frame);
  frame = 0;
  lastTime = 0;
  Object.assign(target, { x: 0, y: 0 });
  Object.assign(follow, target);
  drawDepth();
  fluid?.clear();
  chocolate?.clear();
  magneticButtons.forEach(resetButton);
}

stage.addEventListener("pointermove", (event) => {
  if (!finePointer.matches || reduceMotion.matches || event.pointerType !== "mouse" || !intro.hidden) return;
  cursorEffect()?.move(event);
  const normalize = (position, size) => Math.max(-1, Math.min(1, 2 * position / size - 1));
  easeTo(normalize(event.clientX, window.innerWidth), normalize(event.clientY, window.innerHeight));
}, { passive: true });
stage.addEventListener("pointerdown", (event) => {
  if (!finePointer.matches || reduceMotion.matches || event.pointerType !== "mouse" || event.button !== 0 || !intro.hidden) return;
  cursorEffect()?.splash?.(event);
  if (!frame) frame = requestAnimationFrame(followPointer);
}, { passive: true });
stage.addEventListener("pointerleave", () => {
  fluid?.release();
  chocolate?.release();
  easeTo(0, 0);
});
window.addEventListener("blur", stopTracking);
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) stopTracking();
}).observe(stage);
finePointer.addEventListener("change", stopTracking);
reduceMotion.addEventListener("change", () => {
  if (reduceMotion.matches) {
    clearIntro();
    stopTracking();
  }
});
