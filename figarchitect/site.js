const gallery = JSON.parse(document.querySelector("#gallery-data").textContent);
const galleryStrips = document.querySelector("#gallery-strips");
const motionControl = document.querySelector("#gallery-motion");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const galleryPreviews = new Map();

function galleryIsPaused() {
  return reducedMotion.matches || motionControl.getAttribute("aria-pressed") === "true";
}

const galleryObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    galleryPreviews.get(entry.target).setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.45);
  }
}, {threshold: 0.45});

function galleryCard(example) {
  const card = document.createElement("article");
  card.className = "gallery-card";
  const stage = document.createElement("div");
  stage.className = "gallery-preview";
  const image = document.createElement("img");
  image.src = example.image;
  image.alt = example.title;
  image.width = example.width;
  image.height = example.height;
  image.loading = "lazy";
  image.decoding = "async";
  stage.append(image);

  const video = document.createElement("video");
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.preload = "none";
  video.setAttribute("aria-hidden", "true");
  stage.append(video);

  let inView = false;

  function showFigure() {
    stage.classList.remove("assembly-visible");
    if (example.svg) image.src = example.svg;
  }

  function syncPlayback() {
    if (galleryIsPaused() || !inView || document.hidden) {
      video.pause();
      if (reducedMotion.matches) showFigure();
      return;
    }
    if (!video.paused) return;
    if (!video.hasAttribute("src")) video.src = example.video;
    if (video.ended) video.currentTime = 0;
    video.play().catch(showFigure);
  }

  video.addEventListener("playing", () => stage.classList.add("assembly-visible"));
  video.addEventListener("ended", showFigure);
  video.addEventListener("error", showFigure);
  card.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") syncPlayback();
  });

  const title = document.createElement("h3");
  title.textContent = example.title;
  title.title = example.title;
  card.append(stage, title);
  galleryPreviews.set(card, {
    setVisible(visible) {
      inView = visible;
      syncPlayback();
    },
    syncPlayback
  });
  return card;
}

const galleryRows = [[], [], []];
gallery.forEach((example, index) => galleryRows[index % galleryRows.length].push(example));
for (const [index, examples] of galleryRows.entries()) {
  const row = document.createElement("div");
  row.className = "gallery-row";
  const track = document.createElement("div");
  track.className = "gallery-track";
  track.style.setProperty("--duration", (51 + index * 8) + "s");
  if (index === 1) track.classList.add("gallery-track-reversed");
  for (const copy of [false, true]) {
    const group = document.createElement("div");
    group.className = "gallery-group";
    if (copy) {
      group.classList.add("gallery-repeat");
      group.setAttribute("aria-hidden", "true");
    }
    group.append(...examples.map(galleryCard));
    track.append(group);
  }
  row.append(track);
  galleryStrips.append(row);
}

for (const card of galleryPreviews.keys()) galleryObserver.observe(card);

function updateGalleryMotion() {
  const paused = galleryIsPaused();
  galleryStrips.classList.toggle("motion-paused", paused);
  motionControl.hidden = reducedMotion.matches;
  motionControl.title = paused ? "Resume gallery motion" : "Pause gallery motion";
  for (const preview of galleryPreviews.values()) preview.syncPlayback();
}

motionControl.addEventListener("click", () => {
  motionControl.setAttribute("aria-pressed", String(motionControl.getAttribute("aria-pressed") !== "true"));
  updateGalleryMotion();
});
reducedMotion.addEventListener("change", updateGalleryMotion);
document.addEventListener("visibilitychange", updateGalleryMotion);
updateGalleryMotion();

const cloud = document.querySelector("#figure-cloud");
const cloudTiles = document.querySelector("#cloud-tiles");
const cloudLayout = [
  {x: 2, y: 22, w: 26, angle: -11, layer: 2},
  {x: 27, y: 9, w: 24, angle: -4, layer: 3},
  {x: 52, y: 10, w: 24, angle: 6, layer: 2},
  {x: 76, y: 18, w: 23, angle: 11, layer: 2},
  {x: 1, y: 53, w: 28, angle: -8, layer: 4},
  {x: 23, y: 31, w: 54, angle: -2, layer: 9, featured: true},
  {x: 76, y: 46, w: 23, angle: 7, layer: 4},
  {x: 12, y: 77, w: 24, angle: -5, layer: 4},
  {x: 37, y: 74, w: 27, angle: 3, layer: 5},
  {x: 62, y: 71, w: 28, angle: 7, layer: 4},
  {x: 8, y: 5, w: 19, angle: -12, layer: 1, background: true},
  {x: 72, y: 4, w: 21, angle: 8, layer: 1, background: true}
];
const featuredFigure = gallery.find(example => example.id === "slot-radiance") || gallery[0];
const prioritized = gallery.filter(example => example.hero && example !== featuredFigure);
const remaining = gallery.filter(example => !example.hero && example !== featuredFigure);
const cloudExamples = [...prioritized, ...remaining];
const centerSlot = cloudLayout.find(slot => slot.featured);
const cloudSlots = new Map();
let centerTile;

function placeCloudTile(tile, slot) {
  cloudSlots.set(tile, slot);
  tile.classList.toggle("cloud-featured", Boolean(slot.featured));
  tile.classList.toggle("cloud-background", Boolean(slot.background));
  tile.setAttribute("aria-pressed", String(Boolean(slot.featured)));
  tile.style.setProperty("--x", slot.x + "%");
  tile.style.setProperty("--y", slot.y + "%");
  tile.style.setProperty("--w", slot.w + "%");
  tile.style.setProperty("--angle", slot.angle + "deg");
  tile.style.setProperty("--layer", slot.layer);
  tile.style.setProperty("--origin", slot.x < 16 ? "left" : slot.x > 58 ? "right" : "center");
}

function featureCloudTile(tile) {
  if (tile === centerTile) return;
  centerTile.classList.toggle("cloud-returning", !reducedMotion.matches);
  tile.classList.remove("cloud-returning");
  placeCloudTile(centerTile, cloudSlots.get(tile));
  placeCloudTile(tile, centerSlot);
  centerTile = tile;
}

let cloudIndex = 0;
for (const slot of cloudLayout) {
  const example = slot.featured ? featuredFigure : cloudExamples[cloudIndex++];
  if (!example) continue;
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = "cloud-tile";
  tile.setAttribute("aria-label", example.title);
  tile.title = example.title;
  placeCloudTile(tile, slot);
  if (slot.featured) centerTile = tile;
  const image = document.createElement("img");
  image.src = example.thumb || example.image;
  image.alt = "";
  image.decoding = "async";
  const label = document.createElement("span");
  label.textContent = example.title;
  tile.append(image, label);
  tile.addEventListener("click", () => featureCloudTile(tile));
  cloudTiles.append(tile);
}
function finishCloudReturn(event) {
  if (event.animationName === "cloud-return-layer") event.target.classList.remove("cloud-returning");
}
cloudTiles.addEventListener("animationend", finishCloudReturn);
cloudTiles.addEventListener("animationcancel", finishCloudReturn);
cloud.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || reducedMotion.matches) return;
  const box = cloud.getBoundingClientRect();
  cloud.style.setProperty("--mx", ((event.clientX - box.left) / box.width - 0.5) * 8 + "px");
  cloud.style.setProperty("--my", ((event.clientY - box.top) / box.height - 0.5) * 8 + "px");
});
cloud.addEventListener("pointerleave", () => {
  cloud.style.setProperty("--mx", "0px");
  cloud.style.setProperty("--my", "0px");
});

const copyCitation = document.querySelector("#copy-citation");
const bibtex = document.querySelector("#bibtex");
const citationStatus = document.querySelector("#citation-status");
let citationReset;

copyCitation.addEventListener("click", async () => {
  clearTimeout(citationReset);
  try {
    await navigator.clipboard.writeText(bibtex.textContent.trim());
    copyCitation.textContent = "Copied";
    citationStatus.textContent = "BibTeX copied to the clipboard.";
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(bibtex);
    selection.removeAllRanges();
    selection.addRange(range);
    citationStatus.textContent = "BibTeX selected for copying.";
  }
  citationReset = setTimeout(() => {
    copyCitation.textContent = "Copy BibTeX";
  }, 2000);
});

function initShowcase() {
  const root = document.querySelector('.opening');
  const stage = root.querySelector('.showcase');
  const panels = [...stage.querySelectorAll('.panel')];
  const dots = [...root.querySelectorAll('.slide-dots button')];
  const [back, next] = root.querySelectorAll('.step');
  const feature = stage.querySelector('.feature');
  const video = feature.querySelector('video');
  const play = feature.querySelector('.playback');
  const cover = feature.querySelector('.feature-cover');
  const learn = cover.querySelector('a');
  const mosaic = stage.querySelector('.mosaic');
  for (const i of [6,2,16,14,3,11,7,0,1,9,4,12,10,8,15,13,18,19,17,5]) {
    const image = new Image();
    image.alt = '';
    image.decoding = 'async';
    image.src = gallery[i].thumb;
    mosaic.append(image);
  }
  // Converging contour lines on the cost slide.
  const stream = stage.querySelector('.stream');
  const contours = [];
  for(let i=0; i<104; i++) {
    const u = i / 103;
    const start = 15 + 850*u;
    const end = 28 + 63*u;
    const y = 1300 - 310*u;
    contours.push('<path d="M-20 '+start+' C390 '+y+' 610 '+(1190 - 140*u)+' 1000 '+(770+100*u)+' S1320 '+(104-140*u)+' 1640 '+end+'" fill="none" stroke="hsl('+(9+24*u)+' 100% '+(44+17*u)+'%)" stroke-opacity="'+(.52+.27*Math.sin(i/14))+'" stroke-width="1.7"/>');
  }
  stream.innerHTML = contours.join('');

  let current = 1, inView = false, timer;
  let mode = 'cover';
  let userPaused = false;
  const active = () => current === 1 && inView && !document.hidden;

  function reflect() {
    const playing = !video.paused && !video.ended;
    play.classList.toggle('playing',playing);
    play.setAttribute('aria-label',playing ? 'Pause demo' : mode === 'cover' ? 'Play demo' : 'Resume demo');
  }
  function showCover() {
    video.pause();
    feature.classList.remove('show-video');
    cover.inert = current !== 1;
    mode = 'cover';
    reflect();
  }
  function startDemo() {
    if (!active()) return;
    clearTimeout(timer);
    if (mode === 'cover') video.currentTime = 0;
    mode = 'demo';
    userPaused = false;
    video.play().catch(error => {
      if (error.name !== 'AbortError') {
        userPaused = true;
        showCover();
      }
    });
  }
  function sync() {
    clearTimeout(timer);
    if (!active()) { video.pause(); return; }
    if (userPaused) return;
    if (mode === 'demo') {
      if (video.paused) startDemo();
    } else if (!reducedMotion.matches && document.activeElement !== learn) {
      timer = setTimeout(startDemo, 6000);
    }
  }
  video.addEventListener('playing', () => {
    if (!active() || mode !== 'demo') { video.pause(); return; }
    feature.classList.add('show-video');
    cover.inert = true;
    reflect();
  });
  video.addEventListener('pause', reflect);
  video.addEventListener('ended', () => {
    showCover();
    sync();
  });
  video.addEventListener('error', () => {
    userPaused = true;
    showCover();
    play.hidden = true;
  });
  play.hidden = !!video.error;
  play.addEventListener('click', () => {
    if (video.paused) startDemo();
    else { userPaused = true; video.pause(); }
  });
  learn.addEventListener('focus',sync);
  learn.addEventListener('blur',sync);
  learn.addEventListener('mouseenter',() => clearTimeout(timer));
  learn.addEventListener('mouseleave',sync);
  document.addEventListener('visibilitychange',sync);
  reducedMotion.addEventListener('change',() => { showCover(); sync(); });
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .3;
    sync();
  },{threshold:.3}).observe(stage);

  function select(index) {
    index = (index + panels.length) % panels.length;
    if (current === index) return;
    current = index;
    userPaused = false;
    showCover();
    panels.forEach((panel,i) => {
      const pos = (i - current + 4) % 3 - 1;
      const wrapping = Math.abs(pos - Number(panel.dataset.pos)) === 2;
      panel.classList.toggle('wrap',wrapping);
      panel.dataset.pos = pos;
      panel.setAttribute('aria-hidden',String(pos !== 0));
      panel.querySelector('.panel-copy').inert = pos !== 0;
      if (pos === 0) dots[i].setAttribute('aria-current','true');
      else dots[i].removeAttribute('aria-current');
    });
    play.inert = current !== 1;
    sync();
  }
  back.addEventListener('click',() => select(current-1));
  next.addEventListener('click',() => select(current+1));
  dots.forEach((dot,i) => dot.addEventListener('click',() => select(i)));
  panels.forEach((panel,i) => panel.addEventListener('click',() => {
    if (i !== current) select(i);
  }));
  root.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    select(current + (e.key === 'ArrowLeft' ? -1 : 1));
    dots[current].focus({preventScroll:true});
  });
  let press = null;
  stage.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0 && !e.target.closest('button,a')) press = {x:e.clientX,y:e.clientY};
  });
  stage.addEventListener('pointercancel', () => press = null);
  stage.addEventListener('pointerup', e => {
    if (!press) return;
    const delta = e.clientX - press.x, dy = e.clientY - press.y;
    press = null;
    if (Math.abs(delta) > Math.max(38,Math.abs(dy)*1.5)) {
      select(current + (delta < 0 ? 1 : -1));
      const suppress = ev => {ev.preventDefault();ev.stopImmediatePropagation()};
      stage.addEventListener('click',suppress,{once:true,capture:true});
      setTimeout(() => stage.removeEventListener('click',suppress,true),260);
    }
  });
  stage.addEventListener('dragstart', e => e.preventDefault());

  const links = [...document.querySelectorAll('.masthead nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  function markSection() {
    let index = sections.findLastIndex(element => element.getBoundingClientRect().top <= 125);
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3) index = sections.length - 1;
    links.forEach((link, i) => {
      if (i === Math.max(0,index)) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll',markSection,{passive:true});
  markSection();
}
initShowcase();
