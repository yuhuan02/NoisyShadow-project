'use strict';

const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
// Tiny background previews do not block the first paint.
one('#placeholders').media = 'all';
const menu = one('.menu');
const nav = one('nav');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.onclick = () => showMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
const links = all('nav a');
const sections = links.map(link => one(link.hash));
let activeSection = -1;
function highlightSection() {
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  let index = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= 105) index = i;
  });
  if (atEnd) index = links.length - 1;
  if (index === activeSection) return;
  activeSection = index;
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlightSection, {passive:true});
window.addEventListener('resize', highlightSection);
highlightSection();

// Open linked supplementary tables before the browser scrolls to them.
function revealDetails(hash) {
  const target = document.getElementById(hash.slice(1));
  if (target?.tagName === 'DETAILS') target.open = true;
}
all('.figure-ref a').forEach(link => link.addEventListener('click', () => revealDetails(link.hash)));
window.addEventListener('hashchange', () => revealDetails(location.hash));
revealDetails(location.hash);

// Examples of recovered shadows.
const examples = [
  ['Two people casting shadows on grass', one('.teaser figcaption').innerHTML],
  ['A dog on pavement', 'The mask leaves most of the dog unmarked. <b class="green">Green</b> shows the shadow pixels recovered on its body.'],
  ['A tennis player on court', 'The original annotation covers the cast shadow. The model also recovers shaded regions on the player in <b class="green">green</b>.'],
  ['A metal fixture in sunlight', 'The gate checks dark regions against their surroundings. <b class="green">Green</b> marks recovered pixels and red marks blocked candidates.']
];
const panels = all('.triptych img');
const firstExample = panels.map(panel => panel.parentElement.tagName === 'PICTURE' ? panel.parentElement : panel);
let current = 0;
const dots = examples.map((item, i) => {
  const dot = document.createElement('button');
  dot.setAttribute('aria-label', 'Show example ' + (i+1) + ' of ' + examples.length);
  dot.setAttribute('aria-pressed', String(i === 0));
  dot.onclick = () => selectExample(i);
  one('.dots').append(dot);
  return dot;
});
function selectExample(i) {
  current = (i + examples.length) % examples.length;
  const [description, caption] = examples[current];
  panels.forEach((img, j) => {
    const active = img.closest('picture') || img;
    const replacement = current === 0 ? firstExample[j] : new Image();
    if (current !== 0) {
      // The three panels in each of examples 2–4 are stored bottom-up.
      if ([1, 2, 3].includes(current)) replacement.classList.add("bottom-up");
      replacement.width = 533;
      replacement.height = 400;
      replacement.alt = description + ['',' — original annotation',' — recovered shadows'][j];
      replacement.src = 'assets/figures/' + (current+1) + ['-input.jpg','-label.png','-recovery.png'][j];
    }
    if (replacement !== active) active.replaceWith(replacement);
    panels[j] = replacement.querySelector('img') || replacement;
  });
  dots.forEach((dot, j) => dot.setAttribute('aria-pressed', String(current === j)));
  one('.teaser figcaption').innerHTML = caption;
}
one('.previous').onclick = () => selectExample(current-1);
one('.next').onclick = () => selectExample(current+1);
one('.teaser').addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') selectExample(current-1);
  if (event.key === 'ArrowRight') selectExample(current+1);
});
let start;
one('.triptych').addEventListener('touchstart', e => {start=e.touches[0]}, {passive:true});
one('.triptych').addEventListener('touchend', e => {
  if (!start || e.touches.length) return;
  const dx = e.changedTouches[0].clientX - start.clientX;
  const dy = e.changedTouches[0].clientY - start.clientY;
  if (Math.abs(dx) > Math.max(48, Math.abs(dy)*1.6)) selectExample(current - Math.sign(dx));
  start=null;
}, {passive:true});

// Keep the paper's BER, SER and NER values together in each table cell.
const metrics = ['Balanced error rate','Shadow error rate','Non-shadow error rate'];
const switches = all('.switch button');
function showMetric(index) {
  switches.forEach((button,i) => button.setAttribute('aria-pressed', String(i===index)));
  one('.metric').textContent = metrics[index] + ' (%) ↓';
  for (let col=2;col<=5;col++) {
    const cells = all('.benchmark td:nth-child(' + col + ')');
    const values = cells.map(cell => cell.dataset.errors.split(' ')[index]);
    const best = Math.min(...values.map(Number).filter(Number.isFinite));
    cells.forEach((cell,i) => {
      cell.textContent = values[i];
      cell.classList.toggle('best', Number(values[i]) === best);
    });
  }
}
switches.forEach((button,i) => button.onclick = () => showMetric(i));
showMetric(0);

const viewer = one('#viewer');
const viewport = one('.viewport');
const quality = one('#quality');
let enlarged;
let viewId = 0;
let highRes = null;

// Keep the preview on screen until the requested original has decoded.
function requestOriginal() {
  if (!enlarged.dataset.full || highRes) return;
  const id = viewId;
  const original = highRes = new Image();
  original.alt = enlarged.alt;
  original.fetchPriority = 'high';
  quality.textContent = 'Loading HD…';
  original.src = enlarged.dataset.full;
  original.decode().then(() => {
    if (id !== viewId) return;
    quality.textContent = '';
    const {scrollLeft, scrollTop} = viewport;
    original.dataset.full = original.src;
    enlarged = original;
    viewport.replaceChildren(original);
    viewport.scrollTo(scrollLeft, scrollTop);
  }).catch(() => {
    if (id !== viewId) return;
    highRes = null;
    quality.textContent = 'Preview only';
  });
}
function resetView() {
  viewId++;
  if (highRes && !highRes.complete) highRes.removeAttribute('src');
  highRes = null;
  quality.textContent = '';
  viewport.replaceChildren();
}
viewer.addEventListener('close', resetView);
const zoomControl = one('.scale');
function setZoom(active) {
  viewport.classList.toggle('large',active);
  if (active) requestOriginal();
  zoomControl.setAttribute('aria-pressed',String(active));
  zoomControl.textContent = active ? '−' : '+';
}
zoomControl.onclick = () => setZoom(!viewport.classList.contains('large'));
viewport.onclick = event => {
  if (event.target !== enlarged) return;
  const rect = enlarged.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  zoomControl.click();
  viewport.scrollTo(x*enlarged.width - viewport.clientWidth/2, y*enlarged.height - viewport.clientHeight/2);
};
const paperFigures = all('.paper-figure');
// Let the browser handle initial lazy loading. Once scrolling starts,
// start the next previews a little earlier on connections without Save-Data.
if ('IntersectionObserver' in window && !navigator.connection?.saveData) {
  const ahead = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.loading = 'eager';
      ahead.unobserve(entry.target);
    }
  }, {rootMargin: '0px 0px 1800px'});
  window.addEventListener('scroll', () => {
    paperFigures.forEach(figure => ahead.observe(figure.querySelector('img')));
  }, {once:true, passive:true});
}
const controls = one('.figure-controls');
let selected = -1;
function openImage(image, index) {
  selected = index;
  controls.hidden = index < 0;
  if (index >= 0) {
    controls.querySelector('span').textContent =
      'Figure ' + paperFigures[index].dataset.number + ' · ' + paperFigures[index].dataset.title;
  }
  setZoom(false);
  resetView();
  const preview = (image.closest('picture') || image).cloneNode(true);
  enlarged = preview.querySelector('img') || preview;
  enlarged.loading = 'eager';
  enlarged.fetchPriority = 'high';
  if (index >= 0) {
    viewport.style.setProperty('--ratio', enlarged.getAttribute('width') / enlarged.getAttribute('height'));
  } else {
    viewport.style.removeProperty('--ratio');
  }
  viewport.append(preview);
  if (!viewer.open) viewer.showModal();
  viewport.scrollTo(0, 0);
}
function openFigure(index) {
  const i = (index + paperFigures.length) % paperFigures.length;
  openImage(paperFigures[i].querySelector('img'), i);
}
one('#browse').onclick = () => {
  showMenu(false);
  openFigure(0);
};
one('#back').onclick = () => openFigure(selected-1);
one('#forward').onclick = () => openFigure(selected+1);
viewer.addEventListener('keydown', event => {
  if (selected < 0 || viewport.classList.contains('large')) return;
  if (event.key === 'ArrowLeft') openFigure(selected-1);
  if (event.key === 'ArrowRight') openFigure(selected+1);
});
all('.zoom').forEach(button => {
  const figure = button.closest('.paper-figure');
  if (figure) {
    const label = figure.querySelector('figcaption strong');
    label.insertAdjacentHTML('beforebegin', '<button class="caption-zoom" aria-label="Enlarge ' + label.textContent + '"><svg><use href="#expand"/></svg></button>');
    label.previousElementSibling.onclick = () => button.click();
  } else {
    button.insertAdjacentHTML('beforeend','<span aria-hidden="true" class="enlarge"><svg><use href="#expand"/></svg></span>');
  }
  button.onclick = () => openImage(button.querySelector('img'), paperFigures.indexOf(button.closest('.paper-figure')));
});
one('#affiliations').onclick = () => one('#people').showModal();
all('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  };
});
