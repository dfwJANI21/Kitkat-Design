const toggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#main-nav");
const mobileLayout = window.matchMedia("(max-width: 759px)");

function closeMenu() {
  toggle.setAttribute("aria-expanded", "false");
}

toggle.hidden = false;
toggle.addEventListener("click", () => {
  const isOpen = toggle.getAttribute("aria-expanded") === "true";
  toggle.setAttribute("aria-expanded", String(!isOpen));
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a") && mobileLayout.matches) closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileLayout.matches && toggle.getAttribute("aria-expanded") === "true") {
    closeMenu();
    toggle.focus();
  }
});

mobileLayout.addEventListener("change", closeMenu);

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
  const artwork = [...stage.querySelectorAll(".headline-top, .product")];
  const decoded = Promise.allSettled(artwork.map((image) => image.decode?.()));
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
const depthLayers = [
  [stage.querySelector(".hero-lettering"), "text", 10, 7],
  [stage.querySelector(".product-depth"), "bar", 24, 16],
  [stage.querySelector(".glass-depth"), "glass", 37, 25],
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

  if (Math.hypot(target.x - follow.x, target.y - follow.y) < .002) {
    Object.assign(follow, target);
    frame = 0;
    lastTime = 0;
  } else {
    frame = requestAnimationFrame(followPointer);
  }
  drawDepth();
}

function easeTo(x, y) {
  if (target.x === x && target.y === y) return;
  Object.assign(target, { x, y });
  if (!frame) frame = requestAnimationFrame(followPointer);
}

function stopTracking() {
  cancelAnimationFrame(frame);
  frame = 0;
  lastTime = 0;
  Object.assign(target, { x: 0, y: 0 });
  Object.assign(follow, target);
  drawDepth();
}

stage.addEventListener("pointermove", (event) => {
  if (!finePointer.matches || reduceMotion.matches || event.pointerType !== "mouse" || !intro.hidden) return;
  const normalize = (position, size) => Math.max(-1, Math.min(1, 2 * position / size - 1));
  easeTo(normalize(event.clientX, window.innerWidth), normalize(event.clientY, window.innerHeight));
}, { passive: true });
stage.addEventListener("pointerleave", () => easeTo(0, 0));
window.addEventListener("blur", stopTracking);
finePointer.addEventListener("change", stopTracking);
reduceMotion.addEventListener("change", () => {
  if (reduceMotion.matches) {
    clearIntro();
    stopTracking();
  }
});
