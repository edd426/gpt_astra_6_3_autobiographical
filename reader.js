const $ = (selector) => document.querySelector(selector);
const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const art = $('#art');
const glass = $('.glass');
const dialog = $('dialog');
const paragraphs = (lines) => lines.map((str) => '<p>' + str + '</p>').join('');
const thumbnails = [];
let index = 0;
let ready = false;
let pinned = false;

function typeset(i) {
  const p = plates[i];
  return (p.letters ??= compose(p, i));
}

function show(i) {
  stopReading();
  closeLens();
  index = (i + plates.length) % plates.length;
  const p = plates[index];
  $('#number').textContent = 'Plate ' + numerals[index];
  $('#title').textContent = p.title;
  $('#title').classList.toggle('long', p.title.length > 9);
  $('#prose').innerHTML = paragraphs(p.text);
  art.setAttribute('aria-label', p.alt);
  document.body.classList.toggle('reading', reading);
  $('#transport').hidden = !reading;
  $('figcaption').hidden = reading;
  $('#read').setAttribute('aria-pressed', String(reading));
  $('#read span').textContent = reading ? 'Back to the plate' : 'Read the fine print';
  if (reading) prepareReading(p);
  thumbnails.forEach((button, j) => {
    if (j === index) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (ready) {
    proof(art, typeset(index));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const element of [$('article'), art]) {
        element.animate([{ opacity: 0.32 }, { opacity: 1 }], { duration: 230, easing: 'ease-out' });
      }
    }
  }
}

for (const [i, p] of plates.entries()) {
  const button = document.createElement('button');
  button.title = p.title;
  button.setAttribute('aria-label', 'Plate ' + numerals[i] + ', ' + p.title);
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 640;
  button.append(canvas);
  button.onclick = () => show(i);
  $('#index').append(button);
  thumbnails.push(button);
}
$('#prev').onclick = () => show(index - 1);
$('#next').onclick = () => show(index + 1);

function notes(label, title, copy) {
  $('#notes .rubric').textContent = label;
  $('#heading').textContent = title;
  $('#note').innerHTML = paragraphs(copy);
  pauseReading();
  closeLens();
  dialog.showModal();
  dialog.scrollTop = 0;
}
$('#read').onclick = () => {
  reading = !reading;
  show(index);
  if (reading && art.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
};
$('#about').onclick = () => notes('An autobiography in six plates', 'By Description Alone', colophon);
dialog.onclick = (e) => {
  if (e.target !== dialog) return;
  const b = dialog.getBoundingClientRect();
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
};

const lens = glass.firstElementChild;
const touch = window.matchMedia('(hover: none)');
function closeLens() {
  glass.hidden = true;
  pinned = false;
  lens.style.transform = '';
  $('#hint').textContent = touch.matches
    ? 'Drag to magnify the illustration'
    : 'Move over the illustration to magnify';
  art.style.cursor = '';
}
function magnify(e) {
  if (!ready || pinned || reading) return;
  const b = art.getBoundingClientRect();
  const x = e.clientX - b.left,
    y = e.clientY - b.top;
  const cx = (x * 720) / b.width,
    cy = (y * 640) / b.height;
  const letters = plates[index].letters;
  let closest,
    distance = 20 ** 2;
  for (const letter of letters) {
    const d = (letter.x - cx) ** 2 + (letter.y - cy) ** 2;
    if (d < distance) {
      closest = letter;
      distance = d;
    }
  }
  if (!closest) {
    if (!glass.hidden) closeLens();
    return;
  }
  if (glass.hidden) {
    glass.hidden = false;
    art.style.cursor = 'none';
    $('#hint').textContent =
      e.pointerType === 'touch' ? 'Lift to turn the type upright' : 'Click to turn the type upright';
  }
  const r = glass.offsetWidth / 2;
  const dx = clamp(e.clientX, r + 4, innerWidth - r - 4) - b.left;
  const lifting = e.type === 'pointerup';
  const offset = e.pointerType === 'touch' && !lifting ? r + 16 : 0;
  let dy = clamp(e.clientY - offset, r + 4, innerHeight - r - 4) - b.top;
  if (lifting && e.pointerType === 'touch') dy = clamp(dy, r, b.height - r);
  glass.style.transform = 'translate(' + (dx - r) + 'px,' + (dy - r) + 'px)';
  const ratio = min(3, max(1.5, devicePixelRatio));
  const size = Math.round(ratio * glass.clientWidth);
  if (lens.width !== size) lens.width = lens.height = size;
  imprint(lens, letters, ratio * min(4.2, r / 28), cx, cy, true);
  return closest;
}

art.onpointermove = magnify;
art.onpointerleave = () => {
  if (!pinned && !reading) closeLens();
};
art.onpointerdown = (e) => {
  if (reading) return;
  if (e.pointerType === 'touch' && !pinned) {
    art.setPointerCapture(e.pointerId);
    magnify(e);
  }
};
art.onpointerup = (e) => {
  if (reading) return;
  if (pinned) return closeLens();
  const closest = magnify(e);
  if (!closest) return;
  // Turn the glass until the character nearest its centre sits upright.
  pinned = true;
  lens.style.transform = 'rotate(' + -closest.angle + 'rad)';
  art.style.cursor = 'pointer';
  $('#hint').textContent =
    e.pointerType === 'touch' ? 'Tap to release the lens' : 'Click to release the lens';
};
art.onpointercancel = () => {
  if (!reading) closeLens();
};
document.addEventListener('pointerdown', (e) => {
  if (pinned && e.target !== art) closeLens();
});
window.addEventListener('resize', () => (reading ? refreshReading() : closeLens()));
window.addEventListener('blur', () => (reading ? pauseReading() : closeLens()));
window.addEventListener('keydown', (e) => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape' && reading) return $('#read').click();
  if (e.target === $('#distance')) return;
  if (e.key === 'ArrowLeft') show(index - 1);
  if (e.key === 'ArrowRight') show(index + 1);
  if (e.key === 'Escape') closeLens();
});
show(0);
document.fonts.load(pressFont).finally(() => {
  ready = true;
  show(index);
  let i = 0;
  function thumbnail() {
    const canvas = thumbnails[i].firstChild;
    proof(canvas, typeset(i), 1);
    if (++i < plates.length) requestAnimationFrame(thumbnail);
  }
  thumbnail();
});

// Set the paper edition on demand. It has no lens, so the two texts
// sit side by side beneath each illustration.
$('#print').onclick = () => {
  dialog.close();
  window.print();
};
window.addEventListener('beforeprint', () => {
  const sheets = $('#impressions');
  if (sheets.childElementCount) return;
  plates.forEach((plate, i) => {
    const sheet = document.createElement('section');
    sheet.innerHTML = `
      <div class="masthead">
        <em>By Description Alone</em>
        <span class="small">Codex &ensp; / &ensp; 12 December 2026</span>
      </div>
      <canvas width="2160" height="1920" role="img"></canvas>
      <div class="columns">
        <div>
          <div class="small rubric">Plate ${numerals[i]}</div>
          <h2>${plate.title}</h2>
          ${paragraphs(plate.text)}
        </div>
        <div class="transcript">
          <div class="small">The fine print</div>
          ${paragraphs(plate.ink)}
        </div>
      </div>`;
    const image = sheet.querySelector('canvas');
    image.setAttribute('aria-label', plate.alt);
    proof(image, typeset(i));
    sheets.append(sheet);
  });
});
window.addEventListener('afterprint', () => $('#impressions').replaceChildren());
