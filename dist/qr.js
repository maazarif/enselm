/* Enselm QR — dependency-free QR code encoder (byte mode, ISO/IEC 18004). No network operations. */
(function(root) {
  'use strict';
  const te = new TextEncoder();
  const LEVELS = {L:0, M:1, Q:2, H:3};
  const FORMAT_BITS = [1, 0, 3, 2]; // L, M, Q, H as encoded in format information
  // Error-correction codewords per block, indexed [level][version] (index 0 unused).
  const ECC_PER_BLOCK = [
    [-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    [-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
    [-1,13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30,28,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    [-1,17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30]
  ];
  // Number of error-correction blocks, indexed [level][version] (index 0 unused).
  const NUM_BLOCKS = [
    [-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
    [-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49],
    [-1,1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20,23,23,25,27,29,34,34,35,38,40,43,45,48,51,53,56,59,62,65,68],
    [-1,1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81]
  ];

  function level(ecc) {
    const e = ecc === undefined ? 'M' : ecc;
    if (typeof e !== 'string' || !Object.prototype.hasOwnProperty.call(LEVELS, e)) throw Error('Invalid error correction level.');
    return LEVELS[e];
  }
  // Total codeword capacity (data + ECC) of a version, excluding remainder bits.
  function rawCodewords(v) {
    let bits = (16 * v + 128) * v + 64;
    if (v >= 2) { const n = Math.floor(v / 7) + 2; bits -= (25 * n - 10) * n - 55; if (v >= 7) bits -= 36; }
    return Math.floor(bits / 8);
  }
  function dataCodewords(v, lv) { return rawCodewords(v) - ECC_PER_BLOCK[lv][v] * NUM_BLOCKS[lv][v]; }
  function byteCapacity(v, lv) { return Math.floor((dataCodewords(v, lv) * 8 - 4 - (v < 10 ? 8 : 16)) / 8); }
  function alignmentPositions(v) {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2, size = v * 4 + 17;
    const step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2;
    const out = [6];
    for (let pos = size - 7; out.length < n; pos -= step) out.splice(1, 0, pos);
    return out;
  }

  // GF(256) arithmetic with primitive polynomial 0x11d.
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
  const divisors = {};
  function divisor(degree) {
    if (divisors[degree]) return divisors[degree];
    // Coefficients of prod (x - a^i), highest power first, leading 1 omitted.
    const r = new Uint8Array(degree); r[degree - 1] = 1;
    let rt = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) { r[j] = mul(r[j], rt); if (j + 1 < degree) r[j] ^= r[j + 1]; }
      rt = mul(rt, 2);
    }
    return (divisors[degree] = r);
  }
  function rsRemainder(data, degree) {
    const div = divisor(degree), r = new Uint8Array(degree);
    for (const b of data) {
      const f = b ^ r[0];
      r.copyWithin(0, 1); r[degree - 1] = 0;
      for (let i = 0; i < degree; i++) r[i] ^= mul(div[i], f);
    }
    return r;
  }

  function bchFormat(lv, mask) {
    const data = (FORMAT_BITS[lv] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }
  function bchVersion(v) {
    let rem = v;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    return (v << 12) | rem;
  }

  function encodeData(bytes, v, lv) {
    const cap = dataCodewords(v, lv) * 8, bits = [];
    const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16);
    for (const b of bytes) put(b, 8);
    put(0, Math.min(4, cap - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
    const out = new Uint8Array(cap / 8);
    for (let i = 0; i < bits.length; i++) out[i >>> 3] |= bits[i] << (7 - (i & 7));
    return out;
  }
  function addEcc(data, v, lv) {
    const nb = NUM_BLOCKS[lv][v], ecLen = ECC_PER_BLOCK[lv][v], raw = rawCodewords(v);
    const numShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
    const blocks = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const len = shortLen - ecLen + (i < numShort ? 0 : 1);
      const d = data.subarray(k, k + len); k += len;
      blocks.push({d, e: rsRemainder(d, ecLen)});
    }
    const out = [];
    for (let i = 0; i <= shortLen - ecLen; i++) for (const b of blocks) if (i < b.d.length) out.push(b.d[i]);
    for (let i = 0; i < ecLen; i++) for (const b of blocks) out.push(b.e[i]);
    return out;
  }

  const MASKS = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x, y) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0,
    (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0
  ];

  function build(v, lv, codewords) {
    const size = v * 4 + 17;
    const m = Array.from({length: size}, () => new Array(size).fill(false));
    const fn = Array.from({length: size}, () => new Array(size).fill(false));
    const set = (x, y, dark) => { m[y][x] = dark; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
      }
    }
    const al = alignmentPositions(v), n = al.length;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const drawFormat = mask => {
      const bits = bchFormat(lv, mask), bit = i => ((bits >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, true); // dark module
    };
    drawFormat(0);
    if (v >= 7) {
      const bits = bchVersion(v);
      for (let i = 0; i < 18; i++) {
        const dark = ((bits >>> i) & 1) === 1, a = size - 11 + i % 3, b = Math.floor(i / 3);
        set(a, b, dark); set(b, a, dark);
      }
    }
    // Place codewords in the two-column zigzag, skipping function modules.
    let i = 0;
    const total = codewords.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      const upward = ((right + 1) & 2) === 0;
      for (let vert = 0; vert < size; vert++) {
        const y = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          if (fn[y][x]) continue;
          if (i < total) m[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
          i++;
        }
      }
    }
    const applyMask = mask => {
      const f = MASKS[mask];
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && f(x, y)) m[y][x] = !m[y][x];
    };
    let best = 0, bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      applyMask(mask); drawFormat(mask);
      const s = penalty(m);
      if (s < bestScore) { bestScore = s; best = mask; }
      applyMask(mask);
    }
    applyMask(best); drawFormat(best);
    return {m, mask: best};
  }

  function penalty(m) {
    const size = m.length;
    let score = 0, dark = 0;
    const P1 = [true, false, true, true, true, false, true, false, false, false, false];
    const P2 = [false, false, false, false, true, false, true, true, true, false, true];
    for (let pass = 0; pass < 2; pass++) {
      const at = pass ? (a, b) => m[b][a] : (a, b) => m[a][b];
      for (let a = 0; a < size; a++) {
        let run = 1;
        for (let b = 1; b <= size; b++) {
          if (b < size && at(a, b) === at(a, b - 1)) run++;
          else { if (run >= 5) score += run - 2; run = 1; }
        }
        for (let b = 0; b + 11 <= size; b++) {
          let ok1 = true, ok2 = true;
          for (let k = 0; k < 11 && (ok1 || ok2); k++) { const c = at(a, b + k); if (c !== P1[k]) ok1 = false; if (c !== P2[k]) ok2 = false; }
          if (ok1) score += 40;
          if (ok2) score += 40;
        }
      }
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (m[y][x]) dark++;
      if (x + 1 < size && y + 1 < size) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) score += 3; }
    }
    score += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
    return score;
  }

  function matrix(text, opts) {
    if (typeof text !== 'string') throw Error('QR text must be a string.');
    const lv = level(opts && opts.ecc);
    const bytes = te.encode(text);
    let v = 1;
    while (v <= 40 && bytes.length > byteCapacity(v, lv)) v++;
    if (v > 40) throw Error('Too much data for a QR code.');
    const code = addEcc(encodeData(bytes, v, lv), v, lv);
    const {m, mask} = build(v, lv, code);
    return {size: m.length, version: v, mask, modules: m};
  }

  const COLOR = /^(currentColor|transparent|#[0-9a-fA-F]{3,8})$/;
  function color(c, fallback, label) {
    const v = c === undefined ? fallback : c;
    if (typeof v !== 'string' || !COLOR.test(v)) throw Error('Invalid ' + label + ' color.');
    return v;
  }
  function svg(text, opts) {
    const o = opts || {};
    const margin = o.margin === undefined ? 4 : o.margin;
    if (!Number.isInteger(margin) || margin < 0 || margin > 64) throw Error('Invalid QR margin.');
    const dark = color(o.dark, 'currentColor', 'dark'), light = color(o.light, 'transparent', 'light');
    const {size, modules} = matrix(text, {ecc: o.ecc});
    const full = size + margin * 2;
    let d = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!modules[y][x]) continue;
        let run = 1;
        while (x + run < size && modules[y][x + run]) run++;
        d += 'M' + (x + margin) + ' ' + (y + margin) + 'h' + run + 'v1h-' + run + 'z';
        x += run - 1;
      }
    }
    const bg = light === 'transparent' ? '' : '<rect width="' + full + '" height="' + full + '" fill="' + light + '"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + full + ' ' + full + '" role="img" shape-rendering="crispEdges">' +
      bg + '<path fill="' + dark + '" d="' + d + '"/></svg>';
  }

  const api = {matrix, svg, _internal: {bchFormat, bchVersion, byteCapacity, alignmentPositions, rsRemainder, rawCodewords}};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EnselmQR = api;
})(globalThis);
