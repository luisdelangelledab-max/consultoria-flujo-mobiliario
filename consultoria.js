const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const stations = [...document.querySelectorAll(".station")];
const canvas = document.getElementById("nerve");
const ctx = canvas.getContext("2d");
const groups = {
  entender: document.querySelector(".index [data-group='entender']"),
  costear: document.querySelector(".index [data-group='costear']"),
  automatizar: document.querySelector(".index [data-group='automatizar']")
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function reveal(section) {
  const rect = section.getBoundingClientRect();
  const view = -rect.top;
  const enter = clamp((view + window.innerHeight * 0.9) / (window.innerHeight * 0.95), 0, 1);
  const leaveStart = section.offsetHeight - window.innerHeight * 0.9;
  const leave = view < leaveStart ? 1 : clamp(1 - (view - leaveStart) / (window.innerHeight * 0.45), 0, 1);
  return { show: enter * leave, arrive: enter };
}

function paintHero(section) {
  const scene = section.querySelector(".scene");
  const copy = section.querySelector(".sheet-copy");
  const rect = section.getBoundingClientRect();
  const travel = Math.max(1, section.offsetHeight - window.innerHeight);
  const progress = clamp(-rect.top / travel, 0, 1);
  const view = -rect.top;
  const leaveStart = section.offsetHeight - window.innerHeight * 0.9;
  const leave = view < leaveStart ? 1 : clamp(1 - (view - leaveStart) / (window.innerHeight * 0.45), 0, 1);
  scene.style.opacity = leave.toFixed(3);
  scene.style.transform = "none";
  copy.style.opacity = "1";
  copy.style.transform = "none";
  const gates = [0.14, 0.4];
  section.querySelectorAll(".line-b .run, .line-c .run").forEach((run, index) => {
    if (reduced) {
      run.style.opacity = "1";
      run.style.transform = "none";
      return;
    }
    const local = clamp((progress - gates[index]) / 0.42, 0, 1);
    const eased = local * local * (3 - 2 * local);
    run.style.opacity = eased.toFixed(3);
    run.style.transform = `translateX(${((1 - eased) * 34).toFixed(2)}vw)`;
  });
  section.querySelectorAll(".hero-rest").forEach((node) => {
    const local = reduced ? 1 : clamp((progress - 0.62) / 0.24, 0, 1);
    const eased = local * local * (3 - 2 * local);
    node.style.opacity = eased.toFixed(3);
    node.style.transform = eased >= 1 ? "none" : `translateY(${((1 - eased) * 18).toFixed(1)}px)`;
  });
  return leave;
}

function paintStation(section) {
  if (section.id === "inicio") return paintHero(section);
  const scene = section.querySelector(".scene");
  const copy = section.querySelector(".sheet-copy");
  if (reduced) {
    scene.style.opacity = "1";
    scene.style.transform = "none";
    copy.style.opacity = "1";
    copy.style.transform = "none";
    return reveal(section).show;
  }
  const state = reveal(section);
  scene.style.opacity = state.show.toFixed(3);
  scene.style.transform = `translateY(${(-20 * (1 - state.arrive)).toFixed(2)}%)`;
  copy.style.opacity = state.show.toFixed(3);
  copy.style.transform = `translateY(${((1 - state.arrive) * 52).toFixed(1)}px)`;
  return state.show;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawNerve(shows) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  ctx.clearRect(0, 0, width, height);
  const xAt = (y) => Math.min(64, width * 0.07) + Math.sin(y * 0.012) * 10;
  ctx.beginPath();
  ctx.moveTo(xAt(0), 0);
  for (let y = 0; y <= height; y += 10) ctx.lineTo(xAt(y), y);
  ctx.strokeStyle = "rgba(226, 214, 190, 0.45)";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  let best = 0;
  shows.forEach((value, index) => {
    if (value > shows[best]) best = index;
  });
  const anchor = stations[best].querySelector(".scene").getBoundingClientRect();
  const y = clamp(anchor.top + anchor.height * 0.42, 36, height - 36);
  const x = xAt(y);
  ctx.strokeStyle = "rgba(226, 168, 74, 0.95)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xAt(Math.max(0, y - 140)), Math.max(0, y - 140));
  for (let step = Math.max(0, y - 140); step <= y; step += 8) ctx.lineTo(xAt(step), step);
  ctx.stroke();
  ctx.fillStyle = "#e2a84a";
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(242, 245, 244, 0.8)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.stroke();
}

function mark(shows) {
  let best = 0;
  shows.forEach((value, index) => {
    if (value > shows[best]) best = index;
  });
  const group = stations[best].dataset.group || "";
  Object.entries(groups).forEach(([name, link]) => {
    link.setAttribute("aria-current", name === group ? "true" : "false");
  });
}

function frame() {
  const shows = stations.map(paintStation);
  drawNerve(shows);
  mark(shows);
  if (!reduced) requestAnimationFrame(frame);
}

document.querySelectorAll(".index a").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (!reduced) return;
    event.preventDefault();
    const target = document.querySelector(link.getAttribute("href"));
    if (target) target.scrollIntoView({ behavior: "auto", block: "start" });
  });
});

window.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  const shows = stations.map((section) => reveal(section).show);
  let best = 0;
  shows.forEach((value, index) => {
    if (value > shows[best]) best = index;
  });
  const next = stations[best + (event.key === "ArrowDown" ? 1 : -1)];
  if (next) next.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
});

window.addEventListener("resize", () => {
  resize();
  if (reduced) frame();
});

resize();
if (reduced) {
  window.addEventListener("scroll", frame, { passive: true });
  frame();
} else {
  requestAnimationFrame(frame);
}

const hero = document.getElementById("inicio");
if (reduced) hero.classList.add("is-open");
else window.setTimeout(() => hero.classList.add("is-open"), 900);
