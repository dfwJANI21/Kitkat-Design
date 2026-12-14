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
