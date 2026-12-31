//Elements
const track = document.querySelector(".track");
const cards = document.querySelectorAll(".card");
const prevBtn = document.querySelector(".arrow--prev");
const nextBtn = document.querySelector(".arrow--next");
const dotsBox = document.querySelector(".dots");

/* --------Helpers ---------*/

// Distance from one card to the next (card width + gap)
function getStep(){
    return cards[1].offsetLeft - cards[0].offsetLeft;
}

function moveBy(direction) {
    stopMomentum();
    track.scrollBy({ left: direction * getStep(), behavior: "smooth" });
}

function goTo(index){
    stopMomentum();
    track.scrollTo({ left: index*getStep(), behavior: "smooth"});
}

/* --------1. Arrows --------*/
prevBtn.addEventListener("click", () => moveBy(-1));
nextBtn.addEventListener("click", () => moveBy(1));

/* ---------- 2. Dots ---------- */

const dots = [...cards].map((card, index) =>{
    const dot = document.createElement("button");
    dot.type="button";
    dot.className ="dot";
    dot.setAttribute("aria-label", `Go to card ${index+1}`);
    dot.addEventListener("click", () => goTo(index));
    dotsBox.appendChild(dot);
    return dot;
});

const visible = new Set();

function updateUI(){
    const atStart = track.scrollLeft <= 2;
  const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;

  prevBtn.disabled = atStart;
  nextBtn.disabled = atEnd;
  track.classList.toggle("is-start", atStart);
  track.classList.toggle("is-end", atEnd);

  // Active dot = first visible card. At the end, use the last dot.
  let active = [...cards].findIndex((card) => visible.has(card));
  if (atEnd) active = cards.length - 1;
  if (active === -1) return;

  dots.forEach((dot, i) => {
    dot.classList.toggle("is-active", i === active);
    dot.setAttribute("aria-current", i === active);
  });
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.intersectionRatio >= 0.6) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    updateUI();
  },
  { root: track, threshold: 0.6 }
);
cards.forEach((card) => observer.observe(card));

track.addEventListener("scroll", updateUI, { passive: true });
window.addEventListener("resize", updateUI);

/* ---------- 3. Keyboard ---------- */
track.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  e.preventDefault();
  moveBy(e.key === "ArrowRight" ? 1 : -1);
});

/* ---------- 4. Mouse drag with momentum ---------- */
let isDown = false;
let moved = false;
let startX = 0;
let startScroll = 0;
let lastX = 0;
let lastTime = 0;
let velocity = 0; // pixels per frame
let frame = 0;

function stopMomentum() {
  cancelAnimationFrame(frame);
  track.classList.remove("is-dragging");
}

// Glide to the nearest card, then turn snapping back on
function settle() {
  const left = Math.round(track.scrollLeft / getStep()) * getStep();
  const target = Math.min(left, track.scrollWidth - track.clientWidth);

  function ease() {
    const distance = target - track.scrollLeft;
    if (Math.abs(distance) <= 2) {
      track.scrollLeft = target;
      track.classList.remove("is-dragging");
      return;
    }
    track.scrollLeft += Math.sign(distance) * Math.max(1, Math.abs(distance) * 0.15);
    frame = requestAnimationFrame(ease);
  }
  ease();
}

function glide() {
  const before = track.scrollLeft;
  track.scrollLeft -= velocity;
  velocity *= 0.92; // friction

  if (Math.abs(velocity) > 1 && track.scrollLeft !== before) {
    frame = requestAnimationFrame(glide);
  } else {
    settle();
  }
}

track.addEventListener("pointerdown", (e) => {
  // Touch screens already scroll natively
  if (e.pointerType !== "mouse" || e.button !== 0) return;

  cancelAnimationFrame(frame);
  isDown = true;
  moved = false;
  velocity = 0;
  startX = lastX = e.clientX;
  lastTime = e.timeStamp;
  startScroll = track.scrollLeft;
});

window.addEventListener("pointermove", (e) => {
  if (!isDown) return;

  const distance = e.clientX - startX;
  if (!moved && Math.abs(distance) < 5) return; // still a normal click

  moved = true;
  track.classList.add("is-dragging");
  track.scrollLeft = startScroll - distance;

  const time = e.timeStamp - lastTime;
  if (time > 0) velocity = ((e.clientX - lastX) / time) * 16;
  lastX = e.clientX;
  lastTime = e.timeStamp;
});

function endDrag(e) {
  if (!isDown) return;
  isDown = false;
  if (!moved) {
    track.classList.remove("is-dragging");
    return;
  }
  if (e.timeStamp - lastTime > 80) velocity = 0; // mouse was held still
  glide();
}

window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);

// Block the click only if the mouse was actually dragged
track.addEventListener(
  "click",
  (e) => {
    if (moved) {
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }
  },
  true
);

// Stop the browser from dragging links as ghost images
track.addEventListener("dragstart", (e) => e.preventDefault());

updateUI();