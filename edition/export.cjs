// Lay out the same sorts as the web press, without a DOM or a browser.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const context = vm.createContext({});
for (const name of ['widths', 'setting', 'press', 'plates', 'book']) {
  vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context, { filename: name + '.js' });
}
const sheets = vm.runInContext('plates.map((p,i)=>({...p,letters:compose(p,i)}))', context);
for (const sheet of sheets) {
  const { letters, lines, ink } = sheet;
  assert.equal(ink.join(' '), lines.join(' '));
  assert.equal(letters.runs.length, lines.length);
  for (const [i, run] of letters.runs.entries()) {
    const actual = letters
      .filter((g) => g.line === i + 1 && !g.mark)
      .map((g) => g.c)
      .join('');
    assert.equal(actual, lines[i].replaceAll(' ', ''));
    assert(run.size >= 3.65);
  }
  assert(
    letters.every(
      (g) => g.x >= 0 && g.x <= 720 && g.y >= 0 && g.y <= 640 && g.size > 0 && g.color.length === 3
    )
  );
  console.log(sheet.title, letters.length, 'sorts,', lines.length, 'lines');
}
const ticks = sheets[1].letters.filter((g) => g.c === '|');
assert.equal(ticks.length, 2);
assert(Math.abs(Math.hypot(ticks[0].x - ticks[1].x, ticks[0].y - ticks[1].y) / 4 - 25.4) < 1e-8);
assert(Math.abs(sheets[1].letters.runs[3].span / 4 - 25.4) < 1e-8);
fs.writeFileSync('tmp/pdfs/sheets.json', JSON.stringify(sheets));
