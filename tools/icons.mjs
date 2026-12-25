// Original RentPower app icon: emerald rounded square with white roof + lightning bolt.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function distToSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function mix(a, b, t) {
  return Math.round(a + (b - a) * Math.max(0, Math.min(1, t)));
}

function sample(u, v) {
  // Background emerald gradient (#10B981 -> #047857)
  const gt = (u + v) * 0.5;
  let r = mix(0x10, 0x04, gt);
  let g = mix(0xb9, 0x78, gt);
  let b = mix(0x81, 0x57, gt);

  // Subtle top-left radial glow
  const glow = Math.max(0, 1 - Math.hypot(u - 0.25, v - 0.2) * 1.6);
  r = mix(r, 0x34, glow * 0.35);
  g = mix(g, 0xd3, glow * 0.35);
  b = mix(b, 0x99, glow * 0.35);

  // Minimal roof arch strokes framing the bolt
  const roofStroke = Math.min(
    distToSeg(u, v, 0.20, 0.44, 0.50, 0.19),
    distToSeg(u, v, 0.50, 0.19, 0.80, 0.44)
  );
  if (roofStroke < 0.045) {
    const a = roofStroke < 0.036 ? 0.92 : (0.045 - roofStroke) / 0.009 * 0.92;
    r = mix(r, 0xd1, a);
    g = mix(g, 0xfa, a);
    b = mix(b, 0xe5, a);
  }

  // Crisp amber-white lightning bolt
  const bolt = [
    [0.54, 0.31],
    [0.36, 0.57],
    [0.49, 0.57],
    [0.44, 0.81],
    [0.65, 0.51],
    [0.51, 0.51]
  ];
  if (pointInPoly(u, v, bolt)) {
    return [0xff, 0xfb, 0xeb];
  }

  // Subtle house floor line
  const baseDist = distToSeg(u, v, 0.28, 0.80, 0.72, 0.80);
  if (baseDist < 0.022 && (u < 0.41 || u > 0.52)) {
    r = mix(r, 0xa7, 0.6);
    g = mix(g, 0xf3, 0.6);
    b = mix(b, 0xd0, 0.6);
  }

  return [r, g, b];
}

mkdirSync('icons', { recursive: true });
const force = process.argv.includes('--force');

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    data[row] = 0;
    for (let x = 0; x < n; x++) {
      // 2x2 supersampling for crisp edges
      let rr = 0, gg = 0, bb = 0;
      for (const oy of [0.25, 0.75]) {
        for (const ox of [0.25, 0.75]) {
          const [r, g, b] = sample((x + ox) / n, (y + oy) / n);
          rr += r; gg += g; bb += b;
        }
      }
      const idx = row + 1 + x * 3;
      data[idx] = Math.round(rr / 4);
      data[idx + 1] = Math.round(gg / 4);
      data[idx + 2] = Math.round(bb / 4);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png, force ? undefined : { flag: 'wx' });
}
console.log('Generated RentPower icons (180, 192, 512)');
