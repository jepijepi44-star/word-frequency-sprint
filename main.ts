// Fastest Top-10 Word Frequency Sprint: count lowercase a-z words in the one
// input file and write the ten most frequent, count descending, ties in
// ascending byte order. One pass over the raw bytes: each word is hashed
// (FNV-1a) while it is scanned and probed into an open-addressing table that
// stores only the word's offset, length and count in the input buffer, so no
// string is allocated per occurrence and equal hashes are settled by comparing
// the bytes themselves. Only the winning words are ever decoded.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in')) ?? readdirSync(inDir)[0];
const buf = readFileSync(join(inDir, name));
const n = buf.length;

// Table slots are triples [start, length, count] in one Int32Array; start -1
// marks an empty slot. It doubles whenever the load passes 70%.
let cap = 1 << 15;
let mask = cap - 1;
let used = 0;
let tab = new Int32Array(cap * 3);
for (let j = 0; j < cap; j++) tab[j * 3] = -1;

function grow() {
  const old = tab;
  const oldCap = cap;
  cap <<= 1;
  mask = cap - 1;
  tab = new Int32Array(cap * 3);
  for (let j = 0; j < cap; j++) tab[j * 3] = -1;
  for (let j = 0; j < oldCap; j++) {
    const st = old[j * 3];
    if (st < 0) continue;
    const ln = old[j * 3 + 1];
    let h = 2166136261;
    for (let k = 0; k < ln; k++) {
      h ^= buf[st + k];
      h = Math.imul(h, 16777619);
    }
    h = (h ^ ln) & mask;
    while (tab[h * 3] >= 0) h = (h + 1) & mask;
    tab[h * 3] = st;
    tab[h * 3 + 1] = ln;
    tab[h * 3 + 2] = old[j * 3 + 2];
  }
}

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) {
    i++;
    continue;
  }
  const start = i;
  let h = 2166136261;
  while (i < n && (c = buf[i]) >= 97 && c <= 122) {
    h ^= c;
    h = Math.imul(h, 16777619);
    i++;
  }
  const len = i - start;
  h = (h ^ len) & mask;
  for (;;) {
    const o = h * 3;
    const st = tab[o];
    if (st < 0) {
      tab[o] = start;
      tab[o + 1] = len;
      tab[o + 2] = 1;
      if (++used > cap * 0.7) grow();
      break;
    }
    if (tab[o + 1] === len) {
      let eq = true;
      for (let k = 0; k < len; k++) {
        if (buf[st + k] !== buf[start + k]) {
          eq = false;
          break;
        }
      }
      if (eq) {
        tab[o + 2]++;
        break;
      }
    }
    h = (h + 1) & mask;
  }
}

// Lexicographic byte order of two words in the buffer; a word that begins
// another comes first.
function lexCmp(a, al, b, bl) {
  const m = al < bl ? al : bl;
  for (let k = 0; k < m; k++) {
    const d = buf[a + k] - buf[b + k];
    if (d) return d;
  }
  return al - bl;
}

// Keep the best ten entries seen so far, sorted; a candidate only displaces
// the tenth when its count is higher, or equal and it sorts before it, so
// ties at the cut are settled by byte order, never by arrival.
const top = [];
const sortTop = () => top.sort((x, y) => y[2] - x[2] || lexCmp(x[0], x[1], y[0], y[1]));
for (let j = 0; j < cap; j++) {
  const o = j * 3;
  const st = tab[o];
  if (st < 0) continue;
  const ln = tab[o + 1];
  const ct = tab[o + 2];
  if (top.length < 10) {
    top.push([st, ln, ct]);
    if (top.length === 10) sortTop();
  } else if (ct > top[9][2] || (ct === top[9][2] && lexCmp(st, ln, top[9][0], top[9][1]) < 0)) {
    top[9] = [st, ln, ct];
    sortTop();
  }
}
if (top.length < 10) sortTop();

const out = top.map(([st, ln, ct]) => buf.toString('latin1', st, st + ln) + ' ' + ct).join('\n');
writeFileSync(join(outDir, name.replace(/\.in$/, '.out')), out === '' ? '' : out + '\n');
