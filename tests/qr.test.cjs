const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const QR = require('../dist/qr.js');

// Independent decoder, installed outside the repo so the project keeps zero dependencies:
//   mkdir -p /tmp/qrcheck && cd /tmp/qrcheck && npm init -y && npm i jsqr
const JSQR_PATH = '/tmp/qrcheck/node_modules/jsqr';
const jsQR = fs.existsSync(JSQR_PATH) ? loadJsQR() : null;
// jsqr 1.4.0 ships a typo in its version-23 alignment table ([6,30,54,74,102] instead of
// ISO 18004's [6,30,54,78,102]), so it misreads every valid version-23 symbol. Load a copy
// with that one constant corrected so the independent check also covers version 23.
function loadJsQR() {
  const Module = require('node:module');
  const file = require.resolve(JSQR_PATH);
  const src = fs.readFileSync(file, 'utf8').replace('[6, 30, 54, 74, 102]', '[6, 30, 54, 78, 102]');
  const mod = new Module(file, module);
  mod.filename = file; mod.paths = Module._nodeModulePaths(require('node:path').dirname(file));
  mod._compile(src, file);
  return mod.exports;
}
const SKIP = jsQR ? false : 'jsQR not installed at ' + JSQR_PATH + ' (mkdir -p /tmp/qrcheck && cd /tmp/qrcheck && npm init -y && npm i jsqr)';

function decode(m, scale = 4, quiet = 4) {
  const w = (m.size + quiet * 2) * scale, px = new Uint8ClampedArray(w * w * 4).fill(255);
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) {
    if (!m.modules[y][x]) continue;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = (((y + quiet) * scale + dy) * w + (x + quiet) * scale + dx) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  }
  const r = jsQR(px, w, w, {inversionAttempts: 'dontInvert'});
  assert.ok(r, 'jsQR could not find a QR code');
  return r;
}
function roundTrip(text, ecc, expectVersion) {
  const m = QR.matrix(text, {ecc});
  assert.equal(m.size, m.version * 4 + 17);
  assert.equal(m.modules.length, m.size);
  m.modules.forEach(r => { assert.equal(r.length, m.size); r.forEach(c => assert.equal(typeof c, 'boolean')); });
  if (expectVersion) assert.equal(m.version, expectVersion);
  const r = decode(m);
  assert.equal(r.data, text);
  assert.equal(r.version, m.version);
  return m;
}
function inviteUrl(len) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let s = 'https://enselm.example/#invite=';
  let seed = 12345;
  while (s.length < len) { seed = (seed * 1103515245 + 12345) >>> 0; s += alphabet[seed >>> 26]; }
  return s.slice(0, len);
}

test('format information BCH codes match ISO 18004 table', () => {
  const f = QR._internal.bchFormat;
  // [level index (L,M,Q,H), mask, expected 15-bit value after XOR 0x5412]
  const known = [[0, 0, 0x77c4], [0, 7, 0x6976], [1, 0, 0x5412], [1, 5, 0x40ce], [1, 7, 0x4aa0],
    [2, 0, 0x355f], [2, 3, 0x3a06], [3, 0, 0x1689], [3, 7, 0x083b]];
  for (const [lv, mask, want] of known) assert.equal(f(lv, mask), want, `level ${lv} mask ${mask}`);
});

test('version information BCH codes match ISO 18004 table', () => {
  const v = QR._internal.bchVersion;
  assert.equal(v(7), 0x07c94);
  assert.equal(v(8), 0x085bc);
  assert.equal(v(10), 0x0a4d3);
  assert.equal(v(21), 0x15683);
  assert.equal(v(40), 0x28c69);
});

test('Reed-Solomon matches the standard 1-M "HELLO WORLD" example', () => {
  const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
  assert.deepEqual(Array.from(QR._internal.rsRemainder(data, 10)), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

test('byte-mode capacities and alignment positions match ISO 18004 tables', () => {
  const cap = QR._internal.byteCapacity, L = 0, M = 1, Q = 2, H = 3;
  assert.deepEqual([cap(1, L), cap(1, M), cap(1, Q), cap(1, H)], [17, 14, 11, 7]);
  assert.deepEqual([cap(10, L), cap(10, M), cap(10, Q), cap(10, H)], [271, 213, 151, 119]);
  assert.deepEqual([cap(30, L), cap(30, M)], [1732, 1370]);
  assert.deepEqual([cap(40, L), cap(40, M), cap(40, Q), cap(40, H)], [2953, 2331, 1663, 1273]);
  assert.deepEqual(QR._internal.alignmentPositions(7), [6, 22, 38]);
  assert.deepEqual(QR._internal.alignmentPositions(32), [6, 34, 60, 86, 112, 138]);
  assert.deepEqual(QR._internal.alignmentPositions(40), [6, 30, 58, 86, 114, 142, 170]);
});

test('function patterns: finders, timing and dark module', () => {
  const m = QR.matrix('hi').modules, n = m.length;
  assert.equal(n, 21);
  for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    for (let i = 0; i < 7; i++) { assert.equal(m[oy][ox + i], true); assert.equal(m[oy + 6][ox + i], true); }
    assert.equal(m[oy + 1][ox + 1], false); assert.equal(m[oy + 3][ox + 3], true);
  }
  for (let i = 8; i < n - 8; i++) { assert.equal(m[6][i], i % 2 === 0); assert.equal(m[i][6], i % 2 === 0); }
  assert.equal(m[n - 8][8], true);
});

test('decodes short text', {skip: SKIP}, () => {
  roundTrip('hello', 'M', 1);
  roundTrip('https://enselm.example/', 'M');
});

test('decodes at every ECC level', {skip: SKIP}, () => {
  for (const ecc of ['L', 'M', 'Q', 'H']) roundTrip('Enselm invitation test ' + ecc, ecc);
  for (const ecc of ['L', 'M', 'Q', 'H']) roundTrip(inviteUrl(300), ecc);
});

test('exact-capacity edge cases pick the right version and decode', {skip: SKIP}, () => {
  const cases = [[1, 'M', 14], [1, 'H', 7], [2, 'L', 32], [9, 'M', 180], [10, 'Q', 151], [26, 'M', 1059], [27, 'L', 1465]];
  for (const [v, ecc, cap] of cases) {
    assert.equal(QR._internal.byteCapacity(v, 'LMQH'.indexOf(ecc)), cap, `capacity ${v}-${ecc}`);
    roundTrip(inviteUrl(cap), ecc, v);
    assert.equal(QR.matrix(inviteUrl(cap + 1), {ecc}).version, v + 1);
  }
});

test('decodes a 1,100-character invitation URL at M', {skip: SKIP}, () => {
  const m = roundTrip(inviteUrl(1100), 'M');
  assert.ok(m.version >= 26 && m.version <= 28, 'version ' + m.version);
});

test('decodes a 1,250-character invitation URL at L', {skip: SKIP}, () => {
  roundTrip(inviteUrl(1250), 'L');
});

test('decodes a range of URL lengths at L and M (versions up to ~30)', {skip: SKIP}, () => {
  for (let len = 850; len <= 1350; len += 50) for (const ecc of ['L', 'M']) roundTrip(inviteUrl(len), ecc);
});

test('decodes every version 1-40 at every ECC level, filled to exact capacity', {skip: SKIP}, () => {
  for (const ecc of ['L', 'M', 'Q', 'H']) for (let v = 1; v <= 40; v++) {
    roundTrip(inviteUrl(QR._internal.byteCapacity(v, 'LMQH'.indexOf(ecc))), ecc, v);
  }
});

test('decodes UTF-8 text', {skip: SKIP}, () => {
  for (const ecc of ['L', 'H']) roundTrip('Grüße, café — 日本語 ✓ 🔐', ecc);
});

test('rejects data that does not fit and bad options', () => {
  assert.throws(() => QR.matrix('x'.repeat(2954), {ecc: 'L'}), /^Error: Too much data for a QR code\.$/);
  assert.throws(() => QR.matrix('x'.repeat(1274), {ecc: 'H'}), /Too much data for a QR code\./);
  assert.equal(QR.matrix('x'.repeat(2953), {ecc: 'L'}).version, 40);
  assert.throws(() => QR.matrix('x', {ecc: 'X'}), /error correction/);
});

test('svg output: single path, viewBox with margin, no style, colour validation', () => {
  const m = QR.matrix('hello');
  const s = QR.svg('hello');
  assert.match(s, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 29 29" role="img" shape-rendering="crispEdges">/);
  assert.equal((s.match(/<path /g) || []).length, 1);
  assert.ok(!/style=/.test(s) && !/<script/i.test(s));
  assert.match(s, /fill="currentColor"/);
  // Reconstruct modules from the path and compare with the matrix.
  const d = s.match(/ d="([^"]*)"/)[1], got = Array.from({length: m.size}, () => new Array(m.size).fill(false));
  for (const [, x, y, w] of d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) for (let i = 0; i < +w; i++) got[y - 4][x - 4 + i] = true;
  assert.equal(d.replace(/M(\d+) (\d+)h(\d+)v1h-\3z/g, ''), '');
  assert.deepEqual(got, m.modules);
  const s2 = QR.svg('hello', {margin: 0, dark: '#123', light: '#ffffff', ecc: 'H'});
  assert.match(s2, /viewBox="0 0 21 21"/);
  assert.match(s2, /<rect width="21" height="21" fill="#ffffff"\/>/);
  assert.match(s2, /fill="#123"/);
  for (const bad of ['red" onload="x', 'url(#a)', '#12', '#123456789', 'javascript:1'])
    assert.throws(() => QR.svg('x', {dark: bad}), /Invalid dark color/);
  assert.throws(() => QR.svg('x', {light: '"><script>'}), /Invalid light color/);
  assert.throws(() => QR.svg('x', {margin: -1}), /margin/);
  assert.throws(() => QR.svg('x', {margin: '4"'}), /margin/);
});
