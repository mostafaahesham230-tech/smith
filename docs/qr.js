/* Minimal QR encoder, byte mode, EC level M, versions 1-10.
   No dependencies, no network. Verified against a decoder. */
window.SmithQR = (function () {
  'use strict';

  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function mul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

  /* version: [ecc codewords per block, blocks in group 1, data per block, blocks in group 2, data per block] */
  var BLOCKS = {
    1: [10, 1, 16, 0, 0], 2: [16, 1, 28, 0, 0], 3: [26, 1, 44, 0, 0],
    4: [18, 2, 32, 0, 0], 5: [24, 2, 43, 0, 0], 6: [16, 4, 27, 0, 0],
    7: [18, 4, 31, 0, 0], 8: [22, 2, 38, 2, 39], 9: [22, 3, 36, 2, 37],
    10: [26, 4, 43, 1, 44]
  };
  var ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
    7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
  };

  function dataCapacity(v) {
    var b = BLOCKS[v];
    return b[1] * b[2] + b[3] * b[4];
  }

  function generator(degree) {
    var poly = [1];
    for (var d = 0; d < degree; d++) {
      var next = new Array(poly.length + 1);
      for (var i = 0; i < next.length; i++) next[i] = 0;
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= mul(poly[j], EXP[d]);
      }
      poly = next;
    }
    return poly;
  }
  function eccFor(data, degree) {
    var gen = generator(degree);
    var res = data.concat(new Array(degree).fill(0));
    for (var i = 0; i < data.length; i++) {
      var f = res[i];
      if (f) for (var j = 0; j < gen.length; j++) res[i + j] ^= mul(gen[j], f);
    }
    return res.slice(data.length);
  }

  function encode(text, version) {
    var bytes = [];
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) { bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else { bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    var cap = dataCapacity(version);
    var ccBits = version < 10 ? 8 : 16;
    var bits = [];
    function push(val, len) { for (var k = len - 1; k >= 0; k--) bits.push((val >> k) & 1); }
    push(4, 4);
    push(bytes.length, ccBits);
    for (var b = 0; b < bytes.length; b++) push(bytes[b], 8);
    var maxBits = cap * 8;
    push(0, Math.min(4, maxBits - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    var codewords = [];
    for (var i2 = 0; i2 < bits.length; i2 += 8) {
      var v = 0;
      for (var k2 = 0; k2 < 8; k2++) v = (v << 1) | bits[i2 + k2];
      codewords.push(v);
    }
    var pad = [0xec, 0x11], p = 0;
    while (codewords.length < cap) codewords.push(pad[p++ % 2]);

    /* split into blocks, add ecc, interleave */
    var spec = BLOCKS[version], eccLen = spec[0];
    var blocks = [], idx = 0;
    for (var g1 = 0; g1 < spec[1]; g1++) { blocks.push(codewords.slice(idx, idx + spec[2])); idx += spec[2]; }
    for (var g2 = 0; g2 < spec[3]; g2++) { blocks.push(codewords.slice(idx, idx + spec[4])); idx += spec[4]; }
    var eccs = blocks.map(function (blk) { return eccFor(blk, eccLen); });
    var out = [], maxLen = Math.max.apply(null, blocks.map(function (b3) { return b3.length; }));
    for (var c = 0; c < maxLen; c++) {
      for (var bi = 0; bi < blocks.length; bi++) if (c < blocks[bi].length) out.push(blocks[bi][c]);
    }
    for (var e = 0; e < eccLen; e++) {
      for (var bj = 0; bj < eccs.length; bj++) out.push(eccs[bj][e]);
    }
    return out;
  }

  function build(text) {
    var version = 0;
    for (var v = 1; v <= 10; v++) {
      var need = 2 + Math.ceil(text.length * 3 / 8) + 1; /* rough upper bound in bytes */
      if (need <= dataCapacity(v)) { version = v; break; }
    }
    if (!version) throw new Error('QR: text too long');
    /* exact check */
    while (version <= 10) {
      var ccBits = version < 10 ? 8 : 16;
      var bytes = 0;
      for (var i = 0; i < text.length; i++) {
        var ch = text.charCodeAt(i);
        bytes += ch < 0x80 ? 1 : (ch < 0x800 ? 2 : 3);
      }
      if (4 + ccBits + bytes * 8 <= dataCapacity(version) * 8) break;
      version++;
    }
    if (version > 10) throw new Error('QR: text too long');

    var data = encode(text, version);
    var size = version * 4 + 17;
    var m = [], fn = [];
    for (var y = 0; y < size; y++) {
      m.push(new Array(size).fill(0));
      fn.push(new Array(size).fill(false));
    }
    function set(x, yy, dark) { m[yy][x] = dark ? 1 : 0; fn[yy][x] = true; }

    /* finders + separators */
    [[0, 0], [size - 7, 0], [0, size - 7]].forEach(function (pos) {
      for (var dy = -1; dy <= 7; dy++) {
        for (var dx = -1; dx <= 7; dx++) {
          var x = pos[0] + dx, yy = pos[1] + dy;
          if (x < 0 || yy < 0 || x >= size || yy >= size) continue;
          var inRing = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6 &&
            (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
          set(x, yy, inRing);
        }
      }
    });
    /* timing */
    for (var t = 8; t < size - 8; t++) {
      set(t, 6, t % 2 === 0);
      set(6, t, t % 2 === 0);
    }
    /* alignment */
    var al = ALIGN[version];
    for (var a = 0; a < al.length; a++) {
      for (var b = 0; b < al.length; b++) {
        var ax = al[a], ay = al[b];
        if ((ax === 6 && ay === 6) || (ax === 6 && ay === size - 7) || (ax === size - 7 && ay === 6)) continue;
        for (var dy2 = -2; dy2 <= 2; dy2++) {
          for (var dx2 = -2; dx2 <= 2; dx2++) {
            var on = Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1;
            set(ax + dx2, ay + dy2, on);
          }
        }
      }
    }
    /* reserve format areas */
    for (var i3 = 0; i3 < 9; i3++) {
      if (!fn[8][i3]) set(i3, 8, false);
      if (!fn[i3][8]) set(8, i3, false);
    }
    for (var i4 = 0; i4 < 8; i4++) {
      if (!fn[8][size - 1 - i4]) set(size - 1 - i4, 8, false);
      if (!fn[size - 1 - i4][8]) set(8, size - 1 - i4, false);
    }
    set(8, size - 8, true);

    /* version info */
    if (version >= 7) {
      var rem = version;
      for (var k3 = 0; k3 < 12; k3++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      var vbits = (version << 12) | rem;
      for (var i5 = 0; i5 < 18; i5++) {
        var bit = (vbits >> i5) & 1;
        var xa = size - 11 + (i5 % 3), ya = Math.floor(i5 / 3);
        set(xa, ya, bit);
        set(ya, xa, bit);
      }
    }

    /* data placement */
    var di = 0, total = data.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j2 = 0; j2 < 2; j2++) {
          var xx = right - j2;
          var upward = ((right + 1) & 2) === 0;
          var yy2 = upward ? size - 1 - vert : vert;
          if (!fn[yy2][xx] && di < total) {
            m[yy2][xx] = (data[di >>> 3] >> (7 - (di & 7))) & 1;
            di++;
          }
        }
      }
    }

    /* masks */
    function maskBit(mk, x, y2) {
      switch (mk) {
        case 0: return (x + y2) % 2 === 0;
        case 1: return y2 % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (x + y2) % 3 === 0;
        case 4: return (Math.floor(x / 3) + Math.floor(y2 / 2)) % 2 === 0;
        case 5: return ((x * y2) % 2) + ((x * y2) % 3) === 0;
        case 6: return (((x * y2) % 2) + ((x * y2) % 3)) % 2 === 0;
        case 7: return (((x + y2) % 2) + ((x * y2) % 3)) % 2 === 0;
      }
      return false;
    }
    function clone(mx) { return mx.map(function (row) { return row.slice(); }); }
    function applyMask(mx, mk) {
      var o = clone(mx);
      for (var y3 = 0; y3 < size; y3++) for (var x3 = 0; x3 < size; x3++) {
        if (!fn[y3][x3] && maskBit(mk, x3, y3)) o[y3][x3] ^= 1;
      }
      return o;
    }
    function penalty(mx) {
      var p = 0, x4, y4;
      for (y4 = 0; y4 < size; y4++) {
        var run = 1;
        for (x4 = 1; x4 < size; x4++) {
          if (mx[y4][x4] === mx[y4][x4 - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p += 1; }
          else run = 1;
        }
      }
      for (x4 = 0; x4 < size; x4++) {
        var run2 = 1;
        for (y4 = 1; y4 < size; y4++) {
          if (mx[y4][x4] === mx[y4 - 1][x4]) { run2++; if (run2 === 5) p += 3; else if (run2 > 5) p += 1; }
          else run2 = 1;
        }
      }
      for (y4 = 0; y4 < size - 1; y4++) for (x4 = 0; x4 < size - 1; x4++) {
        var c = mx[y4][x4];
        if (c === mx[y4][x4 + 1] && c === mx[y4 + 1][x4] && c === mx[y4 + 1][x4 + 1]) p += 3;
      }
      var dark = 0;
      for (y4 = 0; y4 < size; y4++) for (x4 = 0; x4 < size; x4++) dark += mx[y4][x4];
      var pct = dark * 100 / (size * size);
      p += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return p;
    }
    function withFormat(mx, mk) {
      var o = clone(mx);
      var dataBits = (0 << 3) | mk; /* EC level M = 0 */
      var rem2 = dataBits;
      for (var i6 = 0; i6 < 10; i6++) rem2 = (rem2 << 1) ^ ((rem2 >>> 9) * 0x537);
      var bits2 = ((dataBits << 10) | rem2) ^ 0x5412;
      function gb(i) { return (bits2 >> i) & 1; }
      for (var i7 = 0; i7 <= 5; i7++) o[i7][8] = gb(i7);
      o[7][8] = gb(6); o[8][8] = gb(7); o[8][7] = gb(8);
      for (var i8 = 9; i8 < 15; i8++) o[8][14 - i8] = gb(i8);
      for (var i9 = 0; i9 < 8; i9++) o[8][size - 1 - i9] = gb(i9);
      for (var i10 = 8; i10 < 15; i10++) o[size - 15 + i10][8] = gb(i10);
      o[size - 8][8] = 1;
      return o;
    }

    var best = null, bestScore = Infinity;
    for (var mk2 = 0; mk2 < 8; mk2++) {
      var cand = withFormat(applyMask(m, mk2), mk2);
      var sc = penalty(cand);
      if (sc < bestScore) { bestScore = sc; best = cand; }
    }
    return best;
  }

  /* draw into a canvas, quiet zone 4 modules */
  function draw(canvas, text, px) {
    var matrix = build(text);
    var n = matrix.length, quiet = 4, total = n + quiet * 2;
    var scale = Math.max(1, Math.floor((px || 200) / total));
    var dim = total * scale;
    canvas.width = dim; canvas.height = dim;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FDFDFB';
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = '#30221F';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (matrix[y][x]) ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
    }
    return matrix;
  }

  return { build: build, draw: draw };
})();
