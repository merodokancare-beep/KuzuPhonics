const fs = require('fs');
const lines = fs.readFileSync('mobile-app/js/app.js', 'utf8').split('\n');

// Extract lines 4157 to 4426
const curriculumLines = lines.slice(4157, 4426);
const curriculumStr = curriculumLines.join('\n');

let stages = [];
try {
  stages = eval('(() => {\n' + curriculumStr + '\n})()');
} catch (e) {
  console.error('Eval error:', e.message);
}

const pyCode = fs.readFileSync('scratch/generate_all_aligned_phonemes.py', 'utf8');
const pyLines = pyCode.split('\n');
const soundMap = {};
pyLines.forEach(line => {
  const m = line.match(/\("([^"]+)",\s*"([^"]+)"\)/);
  if (m) {
    soundMap[m[1]] = m[2];
  }
});

console.log('Total stages:', stages.length);
stages.forEach(stg => {
  console.log(`\n=== STAGE ${stg.stage} (${stg.trail_name}) ===`);
  stg.sounds.forEach(s => {
    let wavKey = s.grapheme.split(/[\s/]+/)[0].toLowerCase();
    if (s.grapheme === 'c / k') wavKey = 'ck';
    if (s.grapheme === 'oo (short)') wavKey = 'oo_short';
    if (s.grapheme === 'oo (long)') wavKey = 'oo_long';
    if (s.grapheme === 'th (unvoiced)') wavKey = 'th_unvoiced';
    if (s.grapheme === 'th (voiced)') wavKey = 'th_voiced';
    if (s.grapheme === 'ue / u_e') wavKey = 'ue';
    if (s.grapheme === 'er / ir / ur') wavKey = 'er';
    if (s.grapheme === 'ou / ow') wavKey = 'ou';
    if (s.grapheme === 'oi / oy') wavKey = 'oi';
    if (s.grapheme === 'ie / igh') wavKey = 'ie';

    const pySound = soundMap[wavKey] || soundMap[s.grapheme] || 'MISSING';
    const lastWord = pySound.split('... ').pop() || '';
    const match = s.word.toLowerCase().includes(lastWord.toLowerCase()) || lastWord.toLowerCase().includes(s.word.toLowerCase());
    const status = match ? 'MATCH' : `MISMATCH (Card: "${s.word}" vs Audio: "${lastWord}")`;
    console.log(`[${s.grapheme.padEnd(14)}] Card: ${s.word.padEnd(14)} -> Audio: "${pySound.padEnd(20)}" [${status}]`);
  });
});
