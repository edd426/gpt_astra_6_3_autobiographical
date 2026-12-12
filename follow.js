// One clock for the finger, the moving glass and the sets of words.
// Nothing here runs until the reader asks for it.
let reading = false,
  phrases = [],
  frame = 0,
  elapsed = 0,
  duration = 0;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function prepareReading(plate) {
  $('#number').textContent = 'The fine print  /  ' + numerals[index];
  const lines = typeset(index).runs;
  const prose = $('#prose');
  prose.replaceChildren();
  plate.ink.forEach((paragraph) => {
    const p = document.createElement('p');
    while (p.textContent.length < paragraph.length) {
      const i = phrases.length;
      const run = lines[i];
      const button = document.createElement('span');
      button.setAttribute('role', 'button');
      button.tabIndex = 0;
      button.onkeydown = (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          button.click();
        }
      };
      button.textContent = run.text;
      button.title = 'Follow line ' + (i + 1);
      button.onclick = () => {
        pauseReading();
        elapsed = phrases[i].start;
        if (!reduceMotion.matches) playReading();
        else {
          setAction();
          refreshReading();
        }
        if (art.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
      };
      if (p.firstChild) p.append(' ');
      p.append(button);
      const time = run.text.length * 83 + 1350;
      phrases.push({ run, button, start: duration, time });
      duration += time;
    }
    prose.append(p);
  });
  $('#position').textContent = '1 / ' + lines.length;
  $('#distance').value = 0;
  $('#distance').removeAttribute('aria-valuetext');
  setAction();
}

function setAction() {
  $('#trace').classList.toggle('playing', !!frame);
  $('#action').textContent = frame
    ? 'Pause'
    : elapsed === 0
      ? 'Follow the type'
      : elapsed >= duration
        ? 'Replay'
        : 'Continue';
}

function pauseReading() {
  cancelAnimationFrame(frame);
  frame = 0;
  setAction();
}

function stopReading() {
  pauseReading();
  elapsed = duration = 0;
  phrases = [];
  strip.width = strip.height = 0;
  stripRun = null;
}

// Keep the next stretch of ink in a small offscreen galley. While the
// glass moves over it the browser need only pan and turn a single bitmap.
const strip = document.createElement('canvas');
let stripRun = null,
  stripX,
  stripY,
  stripZoom;
function readThroughGlass(run, distance, scale) {
  const centre = run.at(distance);
  const size = lens.width;
  if (
    stripRun !== run ||
    stripZoom !== scale ||
    abs(centre.x - stripX) * scale > (strip.width - size) / 2 - 1 ||
    abs(centre.y - stripY) * scale > (strip.height - size) / 2 - 1
  ) {
    const from = max(run.start, distance - 5),
      to = min(run.start + run.span, distance + 900 / scale);
    let x1 = centre.x,
      x2 = centre.x,
      y1 = centre.y,
      y2 = centre.y;
    for (let d = from; d < to + 1; d++) {
      const pt = run.at(d);
      x1 = min(x1, pt.x);
      x2 = max(x2, pt.x);
      y1 = min(y1, pt.y);
      y2 = max(y2, pt.y);
    }
    strip.width = size + Math.ceil((x2 - x1) * scale) + 8;
    strip.height = size + Math.ceil((y2 - y1) * scale) + 8;
    stripX = (x1 + x2) / 2;
    stripY = (y1 + y2) / 2;
    stripRun = run;
    stripZoom = scale;
    imprint(strip, plates[index].letters, scale, stripX, stripY, true, true);
  }
  const ctx = lens.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(
    strip,
    (size - strip.width) / 2 + (stripX - centre.x) * scale,
    (size - strip.height) / 2 + (stripY - centre.y) * scale
  );
}

function refreshReading() {
  if (!reading || !phrases.length) return;
  let i = phrases.length - 1;
  while (i > 0 && phrases[i].start > elapsed) i--;
  const { run, start, time, button } = phrases[i];
  const fraction = clamp((elapsed - start - 550) / (time - 1350));
  if (!button.classList.contains('current')) {
    for (const entry of phrases) entry.button.classList.toggle('current', entry.button === button);
    $('#position').textContent = i + 1 + ' / ' + phrases.length;
    $('#distance').setAttribute('aria-valuetext', 'Line ' + (i + 1) + ' of ' + phrases.length);
  }
  $('#distance').value = (elapsed / duration) * 1000;
  const { x, y, angle } = run.at(run.start + run.span * fraction);
  const b = art.getBoundingClientRect();
  glass.hidden = false;
  const r = glass.offsetWidth / 2;
  const px = clamp((x * b.width) / 720, r - b.left + 3, innerWidth - b.left - r - 3);
  const py = clamp((y * b.height) / 640, r - 12, b.height - r + 8);
  glass.style.transform = 'translate(' + (px - r) + 'px,' + (py - r) + 'px)';
  const ratio = min(2, max(1.5, devicePixelRatio));
  const size = Math.round(ratio * glass.clientWidth);
  if (lens.width !== size) lens.width = lens.height = size;
  lens.style.transform = 'rotate(' + -angle + 'rad)';
  readThroughGlass(run, run.start + run.span * fraction, (ratio * min(30, r * 0.23)) / run.size);
}

function playReading() {
  if (!reading || frame) return;
  if (elapsed >= duration) elapsed = 0;
  let previous = performance.now();
  function move(now) {
    elapsed = min(duration, elapsed + clamp(now - previous, 0, 105));
    previous = now;
    refreshReading();
    if (elapsed < duration) frame = requestAnimationFrame(move);
    else pauseReading();
  }
  frame = requestAnimationFrame(move);
  setAction();
}

document.querySelector('#trace').onclick = () => (frame ? pauseReading() : playReading());
document.querySelector('#distance').oninput = (e) => {
  pauseReading();
  elapsed = (duration * Number(e.target.value)) / 1000;
  setAction();
  refreshReading();
};
