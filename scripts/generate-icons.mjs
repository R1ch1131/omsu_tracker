import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([lenBuf, combined, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter none
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function sdRoundedRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const u = (x + 0.5) / s;
      const v = (y + 0.5) / s;

      // Deep indigo -> electric blue diagonal gradient background
      const t = Math.min(1, Math.max(0, 0.55 * u + 0.45 * v));
      let r = 18 + (56 - 18) * t;
      let g = 24 + (108 - 24) * t;
      let b = 58 + (246 - 58) * t;

      // Subtle top-right radial glow
      const glow = Math.exp(-((u - 0.82) ** 2 + (v - 0.18) ** 2) * 5.5);
      r += glow * 45;
      g += glow * 85;
      b += glow * 95;

      // Translucent rounded card in center
      const dCard = sdRoundedRect(u, v, 0.5, 0.52, 0.27, 0.29, 0.08);
      if (dCard < 0.01) {
        const alpha = Math.min(1, Math.max(0, (0.006 - dCard) * s * 0.5));
        const cardR = 255;
        const cardG = 255;
        const cardB = 255;
        const cardOpacity = 0.16 * alpha;
        r = r * (1 - cardOpacity) + cardR * cardOpacity;
        g = g * (1 - cardOpacity) + cardG * cardOpacity;
        b = b * (1 - cardOpacity) + cardB * cardOpacity;
      }

      // Checkmark + two tracker lines inside
      const dCheck1 = distSegment(u, v, 0.34, 0.48, 0.42, 0.56);
      const dCheck2 = distSegment(u, v, 0.42, 0.56, 0.64, 0.35);
      const dCheck = Math.min(dCheck1, dCheck2);

      const dBar1 = distSegment(u, v, 0.34, 0.66, 0.66, 0.66);
      const dBar2 = distSegment(u, v, 0.34, 0.74, 0.54, 0.74);

      const aa = 1.5 / s;
      const checkAlpha = Math.min(1, Math.max(0, (0.036 - dCheck) / aa));
      const bar1Alpha = Math.min(1, Math.max(0, (0.022 - dBar1) / aa));
      const bar2Alpha = Math.min(1, Math.max(0, (0.022 - dBar2) / aa));

      if (checkAlpha > 0) {
        r = r * (1 - checkAlpha) + 125 * checkAlpha;
        g = g * (1 - checkAlpha) + 235 * checkAlpha;
        b = b * (1 - checkAlpha) + 195 * checkAlpha;
      }
      const barAlpha = Math.max(bar1Alpha, bar2Alpha) * 0.92;
      if (barAlpha > 0) {
        r = r * (1 - barAlpha) + 245 * barAlpha;
        g = g * (1 - barAlpha) + 248 * barAlpha;
        b = b * (1 - barAlpha) + 255 * barAlpha;
      }

      const idx = (y * s + x) * 4;
      buf[idx] = Math.min(255, Math.max(0, Math.round(r)));
      buf[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      buf[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      buf[idx + 3] = 255;
    }
  }
  return encodePNG(s, s, buf);
}

const outDir = path.resolve('public');
fs.mkdirSync(outDir, { recursive: true });
for (const [name, size] of [
  ['favicon.png', 64],
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
]) {
  fs.writeFileSync(path.join(outDir, name), renderIcon(size));
  console.log(`Generated ${name} (${size}x${size})`);
}
