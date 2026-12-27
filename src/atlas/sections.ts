export {};
const index = document.querySelector<HTMLElement>(".index")!;
const links = [...index.querySelectorAll<HTMLAnchorElement>('a:not([href="#career"])')];
const sections = links.map((link) => document.getElementById(link.hash.slice(1))!);
const connector = index.querySelector("svg")!;
const path = connector.querySelector("path")!;
const roles = [...document.querySelectorAll<HTMLDetailsElement>('details[name="experience"]')];
const chapterLinks = links.slice(roles.length);
const toolsLink = index.querySelector<HTMLAnchorElement>('a[href="#tools"]')!;
const tools = document.getElementById("tools")!;
const groups = [...document.querySelectorAll<HTMLElement>("#open-source .group")];
let preview: HTMLDetailsElement | undefined;
let enterTimer = 0;
let leaveTimer = 0;

let current = -1;
let frame = 0;

function update() {
  frame = 0;
  const frameBox = index.getBoundingClientRect();
  if (frameBox.top >= innerHeight) return;
  const bounds = sections.map((section) => section.getBoundingClientRect());
  const chapters = chapterLinks.map((link) => link.getBoundingClientRect());
  let active = 0;
  for (let i = 1; i < bounds.length; i++) {
    let threshold = Math.min(innerHeight * 0.24, 150);
    if (i > roles.length) {
      threshold = chapters[i - roles.length].top;
      if (sections[i - 1] !== tools) threshold = Math.min(threshold, bounds[i - 1].height * 0.9);
    }
    if (bounds[i].top <= threshold) active = i;
  }
  const opened = roles.findIndex((role) => role.open);
  if (opened >= 0 && bounds[opened].bottom > innerHeight * 0.24 && bounds[opened].top < innerHeight * 0.9)
    active = opened;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) active = links.length - 1;
  if (active !== current) {
    if (current >= 0) {
      sections[current].classList.remove("current");
      links[current].removeAttribute("aria-current");
    }
    links[active].setAttribute("aria-current", "location");
    sections[active].classList.add("current");
    current = active;
  }
  if (!connector.getClientRects().length) return;
  const dot = links[active].querySelector("i")!.getBoundingClientRect();
  const x = dot.left + dot.width / 2 - frameBox.left;
  const y = dot.top + dot.height / 2 - frameBox.top;
  const entry = bounds[active];
  const left = entry.left - frameBox.left - 0.5;
  let upper = entry.top - frameBox.top;
  let lower = entry.bottom - frameBox.top;
  const chapter = chapters[active - roles.length];
  if (sections[active] === tools) {
    upper += 0.5;
    lower += 0.5;
  } else if (chapter) {
    if (y <= upper || y >= lower) {
      path.removeAttribute("d");
      return;
    }
    const progress = (y - upper) / entry.height;
    let reach = Math.min(chapter.height, (left - x) * 1.25);
    if (sections[active].id === "open-source") {
      const nearest = Math.min(
        ...groups.map((group) => Math.abs(group.getBoundingClientRect().top - frameBox.top - y)),
      );
      const distance = Math.min(1, nearest / (frameBox.height * 0.35));
      reach *= 0.65 + 0.35 * distance * distance * (3 - 2 * distance);
    }
    const center = y + (0.5 - progress) * reach;
    upper = Math.max(upper, center - reach);
    lower = Math.min(lower, center + reach);
  }
  path.setAttribute("d", `M${left} ${upper} L${x} ${y} L${left} ${lower}`);
}

function requestUpdate() {
  if (!frame) frame = requestAnimationFrame(update);
}
window.addEventListener("scroll", requestUpdate, { passive: true });
window.addEventListener("resize", requestUpdate);
function alignTools() {
  const center = toolsLink.offsetTop + toolsLink.offsetHeight / 2;
  tools.style.scrollMarginTop = `${Math.max(0, center - tools.offsetHeight / 2)}px`;
  requestUpdate();
}
alignTools();
const observer = new ResizeObserver(alignTools);
observer.observe(index);
observer.observe(toolsLink);
sections.forEach((section) => observer.observe(section));

function closePreview() {
  clearTimeout(enterTimer);
  enterTimer = 0;
  clearTimeout(leaveTimer);
  if (preview) preview.open = false;
  preview = undefined;
  requestUpdate();
}

for (const role of roles) {
  let dismissed = false;
  role.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || event.buttons || dismissed) return;
    if (role === preview) clearTimeout(leaveTimer);
    if (role.open || enterTimer) return;
    enterTimer = window.setTimeout(() => {
      closePreview();
      preview = role;
      role.open = true;
    }, 140);
  });
  role.addEventListener("pointerleave", () => {
    dismissed = false;
    clearTimeout(enterTimer);
    enterTimer = 0;
    if (role === preview) leaveTimer = window.setTimeout(closePreview, 180);
  });
  role.querySelector("summary")!.addEventListener("click", () => {
    clearTimeout(enterTimer);
    enterTimer = 0;
    dismissed = role.open;
    preview = undefined;
    requestUpdate();
  });
  role.querySelector("a")?.addEventListener("click", () => {
    if (preview === role) preview = undefined;
  });
}

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closePreview();
});

function openRole(hash: string) {
  if (hash === "#career") {
    closePreview();
    for (const role of roles) role.open = false;
    return;
  }
  const role = roles.find((item) => item.parentElement?.id === hash.slice(1));
  if (!role) return;
  closePreview();
  role.open = true;
  for (const item of roles) item.getAnimations({ subtree: true }).forEach((animation) => animation.finish());
}

for (const link of document.querySelectorAll<HTMLAnchorElement>(".index a, #landmarks a")) {
  link.addEventListener("click", () => openRole(link.hash));
}
window.addEventListener("hashchange", () => openRole(location.hash));
openRole(location.hash);
requestUpdate();
