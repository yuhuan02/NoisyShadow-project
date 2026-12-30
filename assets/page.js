'use strict';

const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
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
function highlightSection() {
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  let index = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= 105) index = i;
  });
  if (atEnd) index = links.length - 1;
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlightSection, {passive:true});
window.addEventListener('resize', highlightSection);
highlightSection();

// Source panels from the motivation and boundary verification figures.
const examples = [
  ['Two people casting shadows on grass', one('.teaser figcaption').innerHTML],
  ['A dog on pavement', 'The mask leaves most of the dog unmarked. <b class="green">Green</b> shows the shadow pixels recovered on its body.'],
  ['A tennis player on court', 'The original annotation covers the cast shadow. The model also recovers shaded regions on the player in <b class="green">green</b>.'],
  ['A metal fixture in sunlight', 'The gate checks dark regions against their surroundings. <b class="green">Green</b> marks recovered pixels and red marks blocked candidates.']
];
const panels = all('.triptych img');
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
    img.src = 'assets/figures/' + (current+1) + ['-input.jpg','-label.png','-recovery.png'][j];
    img.alt = description + ['',' — original annotation',' — recovered shadows'][j];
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
const enlarged = one('.viewport img');
const zoomControl = one('.scale');
function setZoom(active) {
  viewport.classList.toggle('large',active);
  zoomControl.setAttribute('aria-pressed',String(active));
  zoomControl.textContent = active ? '−' : '+';
}
zoomControl.onclick = () => setZoom(!viewport.classList.contains('large'));
enlarged.onclick = event => {
  const x = event.offsetX / enlarged.width;
  const y = event.offsetY / enlarged.height;
  zoomControl.click();
  viewport.scrollTo(x*enlarged.width - viewport.clientWidth/2, y*enlarged.height - viewport.clientHeight/2);
};
const paperFigures = all('.paper-figure');
const controls = one('.figure-controls');
let selected = -1;
function openImage(image, index) {
  selected = index;
  controls.hidden = index < 0;
  if (index >= 0) {
    controls.querySelector('span').textContent =
      'Figure ' + (index+1) + ' / ' + paperFigures.length + ' · ' + paperFigures[index].dataset.title;
  }
  setZoom(false);
  enlarged.src = image.src;
  enlarged.alt = image.alt;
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
