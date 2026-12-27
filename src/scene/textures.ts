import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cachedTextures: THREE.Texture[] = [];
const screenCache = new Map<string, THREE.CanvasTexture>();

function register(tex: THREE.CanvasTexture): THREE.CanvasTexture {
  cachedTextures.push(tex);
  return tex;
}

export function disposeAllTextures(): void {
  for (const t of cachedTextures) {
    t.dispose();
  }
  cachedTextures.length = 0;
  screenCache.clear();
}

export function createTowerWindowTextures(
  rows: number,
  cols: number,
  seed: number,
  warmProbability = 0.28,
  cyanProbability = 0.12
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = Math.max(192, rows * 96);
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = w;
  diffCanvas.height = h;
  const dCtx = diffCanvas.getContext('2d')!;

  const emiCanvas = document.createElement('canvas');
  emiCanvas.width = w;
  emiCanvas.height = h;
  const eCtx = emiCanvas.getContext('2d')!;

  const rng = mulberry32(seed);

  dCtx.fillStyle = '#091b30';
  dCtx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const cellW = w / cols;
  const cellH = h / rows;
  const padX = Math.max(3, cellW * 0.085);
  const padY = Math.max(6, cellH * 0.12);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cellW + padX;
      const y = r * cellH + padY;
      const pw = cellW - padX * 2;
      const ph = cellH - padY * 2;

      const roll = rng();
      if (roll < warmProbability) {
        const brightness = 0.62 + rng() * 0.38;
        const grad = dCtx.createLinearGradient(x, y, x, y + ph);
        grad.addColorStop(0, `rgba(255, 228, 170, ${brightness})`);
        grad.addColorStop(0.55, `rgba(238, 178, 86, ${brightness * 0.88})`);
        grad.addColorStop(1, `rgba(128, 78, 36, ${brightness * 0.72})`);
        dCtx.fillStyle = grad;
        dCtx.fillRect(x, y, pw, ph);

        const eGrad = eCtx.createLinearGradient(x, y, x, y + ph);
        eGrad.addColorStop(0, `rgba(255, 214, 140, ${brightness * 0.9})`);
        eGrad.addColorStop(0.7, `rgba(232, 162, 66, ${brightness * 0.75})`);
        eGrad.addColorStop(1, `rgba(110, 68, 28, ${brightness * 0.48})`);
        eCtx.fillStyle = eGrad;
        eCtx.fillRect(x, y, pw, ph);

        // Subtle interior ceiling slat + desk silhouette
        dCtx.fillStyle = 'rgba(255, 245, 220, 0.25)';
        dCtx.fillRect(x + pw * 0.1, y + ph * 0.08, pw * 0.8, 3);
        if (rng() > 0.35) {
          dCtx.fillStyle = 'rgba(28, 20, 14, 0.35)';
          dCtx.fillRect(x + pw * (0.08 + rng() * 0.42), y + ph * 0.62, pw * 0.34, ph * 0.38);
        }
      } else if (roll < warmProbability + cyanProbability) {
        const b = 0.48 + rng() * 0.42;
        const grad = dCtx.createLinearGradient(x, y, x, y + ph);
        grad.addColorStop(0, `rgba(120, 218, 250, ${b})`);
        grad.addColorStop(1, `rgba(34, 98, 148, ${b * 0.7})`);
        dCtx.fillStyle = grad;
        dCtx.fillRect(x, y, pw, ph);

        eCtx.fillStyle = `rgba(88, 194, 240, ${b * 0.72})`;
        eCtx.fillRect(x, y, pw, ph);
      } else {
        const tint = rng() * 0.14;
        const grad = dCtx.createLinearGradient(x, y, x, y + ph);
        grad.addColorStop(0, `rgba(${46 + tint * 120}, ${104 + tint * 140}, ${164 + tint * 120}, 0.94)`);
        grad.addColorStop(0.65, `rgba(${22 + tint * 60}, ${58 + tint * 90}, ${102 + tint * 80}, 0.96)`);
        grad.addColorStop(1, '#0f2440');
        dCtx.fillStyle = grad;
        dCtx.fillRect(x, y, pw, ph);
      }

      // Soft vertical sky reflection sheen
      dCtx.fillStyle = 'rgba(255,255,255,0.06)';
      dCtx.fillRect(x, y, pw * 0.22, ph);
    }

    dCtx.fillStyle = '#091524';
    dCtx.fillRect(0, r * cellH, w, padY * 0.75);
    dCtx.fillRect(0, (r + 1) * cellH - padY * 0.75, w, padY * 0.75);
  }

  // Fine champagne-bronze vertical mullions
  dCtx.fillStyle = '#263445';
  for (let c = 0; c <= cols; c++) {
    dCtx.fillRect(c * cellW - padX * 0.35, 0, padX * 0.7, h);
  }

  const map = register(new THREE.CanvasTexture(diffCanvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;

  const emissiveMap = register(new THREE.CanvasTexture(emiCanvas));
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.anisotropy = 4;

  return { map, emissiveMap };
}

export function createSkylineWindowTextures(seed: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 256;
  const h = 512;
  const dCanvas = document.createElement('canvas');
  dCanvas.width = w;
  dCanvas.height = h;
  const dCtx = dCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = w;
  eCanvas.height = h;
  const eCtx = eCanvas.getContext('2d')!;

  const rng = mulberry32(seed);

  dCtx.fillStyle = '#0b1c32';
  dCtx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const cols = 6 + Math.floor(rng() * 5);
  const rows = 20 + Math.floor(rng() * 14);
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    const rowLitBoost = rng() > 0.6 ? 0.34 : 0.13;
    for (let c = 0; c < cols; c++) {
      const x = c * cw + cw * 0.16;
      const y = r * ch + ch * 0.24;
      const pw = cw * 0.68;
      const ph = ch * 0.52;

      const roll = rng();
      if (roll < rowLitBoost) {
        const isWarm = rng() > 0.28;
        const alpha = 0.5 + rng() * 0.5;
        const color = isWarm
          ? `rgba(255, ${198 + Math.floor(rng() * 34)}, ${128 + Math.floor(rng() * 44)}, ${alpha})`
          : `rgba(170, 218, 255, ${alpha * 0.85})`;
        dCtx.fillStyle = color;
        dCtx.fillRect(x, y, pw, ph);
        eCtx.fillStyle = color;
        eCtx.fillRect(x, y, pw, ph);
      } else {
        dCtx.fillStyle = '#142c4a';
        dCtx.fillRect(x, y, pw, ph);
      }
    }
  }

  const map = register(new THREE.CanvasTexture(dCanvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const emissiveMap = register(new THREE.CanvasTexture(eCanvas));
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, emissiveMap };
}

export function createTTGroupSignTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, 440);
  glow.addColorStop(0, 'rgba(245, 198, 96, 0.26)');
  glow.addColorStop(0.65, 'rgba(245, 198, 96, 0.06)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Geometric monogram emblem
  const emblemX = 114;
  const emblemY = h / 2;
  ctx.save();
  ctx.strokeStyle = '#f2c86c';
  ctx.lineWidth = 6;
  ctx.shadowColor = '#f5be52';
  ctx.shadowBlur = 18;
  ctx.strokeRect(emblemX - 42, emblemY - 42, 84, 84);
  ctx.fillStyle = '#fff9eb';
  ctx.font = '600 44px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TT', emblemX, emblemY + 2);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(255, 224, 150, 0.85)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#fffbf0';
  ctx.font = '600 108px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TT GROUP', 190, h / 2 - 8);

  ctx.shadowBlur = 10;
  ctx.fillStyle = '#f2c86c';
  ctx.font = '500 21px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('A I   G A M E   &   W E B   S T U D I O', 196, h / 2 + 64);
  ctx.restore();

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBlackMarbleTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(4421);

  ctx.fillStyle = '#111419';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 18; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const rad = 60 + rng() * 140;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, 'rgba(36, 40, 48, 0.35)');
    g.addColorStop(1, 'rgba(17, 20, 25, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  for (let v = 0; v < 24; v++) {
    const isGold = rng() > 0.38;
    ctx.strokeStyle = isGold
      ? `rgba(226, 186, 108, ${0.16 + rng() * 0.36})`
      : `rgba(232, 232, 238, ${0.12 + rng() * 0.25})`;
    ctx.lineWidth = 0.7 + rng() * 2.1;
    ctx.beginPath();
    let x = rng() * size;
    ctx.moveTo(x, 0);
    for (let s = 1; s <= 16; s++) {
      x += (rng() - 0.38) * 58;
      ctx.lineTo(x, (s / 16) * size);
    }
    ctx.stroke();
  }

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function createWhiteMarbleTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(6012);

  ctx.fillStyle = '#edeae4';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 16; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const rad = 70 + rng() * 140;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, 'rgba(218, 212, 202, 0.42)');
    g.addColorStop(1, 'rgba(237, 234, 228, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  for (let v = 0; v < 20; v++) {
    const isGold = rng() > 0.65;
    ctx.strokeStyle = isGold
      ? `rgba(196, 162, 102, ${0.14 + rng() * 0.2})`
      : `rgba(138, 134, 128, ${0.1 + rng() * 0.22})`;
    ctx.lineWidth = 0.8 + rng() * 2.4;
    ctx.beginPath();
    let x = rng() * size;
    ctx.moveTo(x, 0);
    for (let s = 1; s <= 16; s++) {
      x += (rng() - 0.42) * 52;
      ctx.lineTo(x, (s / 16) * size);
    }
    ctx.stroke();
  }

  // Subtle architectural tile seams
  ctx.strokeStyle = 'rgba(165, 158, 148, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size / 2, size / 2);
  ctx.strokeRect(size / 2, 0, size / 2, size / 2);
  ctx.strokeRect(0, size / 2, size / 2, size / 2);
  ctx.strokeRect(size / 2, size / 2, size / 2, size / 2);

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  return tex;
}

export function createDarkSlateTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(8124);

  ctx.fillStyle = '#181f29';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const ts = size / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const shade = Math.floor((rng() - 0.5) * 14);
      ctx.fillStyle = `rgb(${24 + shade}, ${31 + shade}, ${41 + shade})`;
      ctx.fillRect(c * ts + 2, r * ts + 2, ts - 4, ts - 4);
      // Subtle matte micro-grain
      for (let g = 0; g < 12; g++) {
        ctx.fillStyle = 'rgba(255,255,255,0.015)';
        ctx.fillRect(c * ts + rng() * ts, r * ts + rng() * ts, 8 + rng() * 18, 2);
      }
    }
  }

  // Crisp dark grout lines
  ctx.strokeStyle = '#0d1218';
  ctx.lineWidth = 3;
  for (let i = 0; i <= tiles; i++) {
    ctx.beginPath();
    ctx.moveTo(i * ts, 0);
    ctx.lineTo(i * ts, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * ts);
    ctx.lineTo(size, i * ts);
    ctx.stroke();
  }

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  return tex;
}

export function createWoodFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(9912);

  const planks = 8;
  const ph = size / planks;

  for (let r = 0; r < planks; r++) {
    const offset = rng() * 240;
    for (let seg = -1; seg <= 2; seg++) {
      const px = seg * 260 + offset;
      const tone = 162 + Math.floor(rng() * 26);
      ctx.fillStyle = `rgb(${Math.min(255, tone + 28)},${Math.min(255, tone - 4)},${Math.max(0, tone - 48)})`;
      ctx.fillRect(px, r * ph, 258, ph - 1.5);

      ctx.strokeStyle = `rgba(110, 74, 40, ${0.06 + rng() * 0.08})`;
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        const gy = r * ph + (g + 0.5) * (ph / 6);
        ctx.beginPath();
        ctx.moveTo(px, gy);
        ctx.bezierCurveTo(px + 80, gy + (rng() - 0.5) * 3, px + 180, gy + (rng() - 0.5) * 3, px + 258, gy);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(72, 48, 28, 0.35)';
      ctx.fillRect(px + 258, r * ph, 2, ph);
    }
    ctx.fillStyle = 'rgba(72, 48, 28, 0.28)';
    ctx.fillRect(0, (r + 1) * ph - 1.5, size, 1.5);
  }

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  return tex;
}

export function createHerringboneWoodTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(5512);

  ctx.fillStyle = '#a88156';
  ctx.fillRect(0, 0, size, size);

  const w = 64;
  const h = 24;
  for (let y = -h; y < size + h * 2; y += h) {
    for (let x = -w; x < size + w * 2; x += w) {
      const dir = ((Math.round(x / w) + Math.round(y / h)) & 1) === 0 ? 1 : -1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(dir * 0.42);
      const tone = 152 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgb(${Math.min(255, tone + 28)},${tone - 6},${Math.max(0, tone - 48)})`;
      ctx.fillRect(0, 0, w * 1.15, h - 1);
      ctx.strokeStyle = 'rgba(74, 48, 24, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(0, 0, w * 1.15, h - 1);
      ctx.restore();
    }
  }

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  return tex;
}

export function createWalnutSlatsTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(3105);

  ctx.fillStyle = '#26180d';
  ctx.fillRect(0, 0, size, size);

  const slats = 24;
  const sw = size / slats;
  for (let i = 0; i < slats; i++) {
    const shade = rng() * 22;
    const x = i * sw;
    const grad = ctx.createLinearGradient(x, 0, x + sw, 0);
    grad.addColorStop(0, `rgb(${96 + shade}, ${62 + shade * 0.7}, ${36 + shade * 0.45})`);
    grad.addColorStop(0.5, `rgb(${130 + shade}, ${86 + shade * 0.75}, ${48 + shade * 0.5})`);
    grad.addColorStop(1, `rgb(${74 + shade}, ${46 + shade * 0.6}, ${24 + shade * 0.4})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x + 2, 0, sw - 4, size);
  }

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function createAcousticWaveTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#211814';
  ctx.fillRect(0, 0, size, size);

  const ribs = 16;
  const rw = size / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * rw;
    const wave = 0.5 + 0.5 * Math.sin((i / ribs) * Math.PI * 2);
    const r = Math.floor(110 + wave * 64);
    const g = Math.floor(72 + wave * 42);
    const b = Math.floor(46 + wave * 28);
    const grad = ctx.createLinearGradient(x, 0, x + rw, 0);
    grad.addColorStop(0, '#1e1510');
    grad.addColorStop(0.5, `rgb(${r},${g},${b})`);
    grad.addColorStop(1, '#1e1510');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, rw, size);
  }

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export type StudioScreenKind =
  | 'topology'
  | 'metrics'
  | 'code'
  | 'game-engine'
  | 'game-art'
  | 'game-level'
  | 'audio-wave'
  | 'web-code'
  | 'web-ui'
  | 'ceo-dashboard'
  | 'lobby-wall';

export function createStudioScreenTexture(kind: StudioScreenKind): THREE.CanvasTexture {
  const existing = screenCache.get(kind);
  if (existing) return existing;

  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(kind.length * 131 + kind.charCodeAt(0) * 17);

  if (kind === 'lobby-wall') {
    // Architectural Nero Marquina wall with glowing brushed-gold TT GROUP emblem
    ctx.fillStyle = '#0f1318';
    ctx.fillRect(0, 0, w, h);
    for (let v = 0; v < 14; v++) {
      ctx.strokeStyle = `rgba(226, 186, 108, ${0.14 + rng() * 0.22})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      let x = rng() * w;
      ctx.moveTo(x, 0);
      for (let s = 1; s <= 10; s++) {
        x += (rng() - 0.45) * 44;
        ctx.lineTo(x, (s / 10) * h);
      }
      ctx.stroke();
    }
    const glow = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 190);
    glow.addColorStop(0, 'rgba(232, 184, 92, 0.28)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.shadowColor = 'rgba(242, 200, 108, 0.85)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fff9ec';
    ctx.font = '600 68px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TT GROUP', w / 2, h / 2 - 10);
    ctx.fillStyle = '#e8b85c';
    ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('AI GAME & WEBSITE STUDIO · HEADQUARTERS', w / 2, h / 2 + 42);
    ctx.restore();
  } else if (kind === 'game-art') {
    // Rich twilight sci-fi concept art painting
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a1630');
    sky.addColorStop(0.55, '#59335c');
    sky.addColorStop(0.85, '#df7d56');
    sky.addColorStop(1, '#1e1624');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Radiant moon/portal
    const portal = ctx.createRadialGradient(w * 0.62, h * 0.44, 6, w * 0.62, h * 0.44, 96);
    portal.addColorStop(0, '#fff2c2');
    portal.addColorStop(0.4, 'rgba(242, 166, 99, 0.65)');
    portal.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = portal;
    ctx.fillRect(0, 0, w, h);

    // Distant mountain silhouettes
    ctx.fillStyle = '#1b1428';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 168);
    ctx.lineTo(110, 118);
    ctx.lineTo(220, 164);
    ctx.lineTo(350, 96);
    ctx.lineTo(440, 148);
    ctx.lineTo(w, 128);
    ctx.lineTo(w, h);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 224, 150, 0.85)';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CONCEPT ART · WORLD 03 HORIZON', 18, 24);
  } else if (kind === 'game-engine') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#09131d');
    bg.addColorStop(1, '#0d2033');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Sidebar scene hierarchy
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, 0, 110, h);
    ctx.fillStyle = '#4fd8f0';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TT ENGINE 3D', 12, 24);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i === 2 ? '#f2c86c' : 'rgba(180, 220, 245, 0.55)';
      ctx.fillRect(14, 42 + i * 20, 48 + rng() * 34, 6);
    }

    // Perspective wireframe grid viewport
    ctx.strokeStyle = 'rgba(79, 216, 240, 0.35)';
    ctx.lineWidth = 1;
    const vx = 310;
    const vy = 102;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(vx + i * 16, vy);
      ctx.lineTo(vx + i * 44, h);
      ctx.stroke();
    }
    for (let r = 0; r < 6; r++) {
      const y = vy + r * 26;
      ctx.beginPath();
      ctx.moveTo(120, y);
      ctx.lineTo(w - 10, y);
      ctx.stroke();
    }
    // Glowing 3D hero prism
    ctx.strokeStyle = '#f2c86c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(310, 62);
    ctx.lineTo(354, 128);
    ctx.lineTo(310, 178);
    ctx.lineTo(266, 128);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#4fd8f0';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('120 FPS · 142 DRAW CALLS', 126, 24);
  } else if (kind === 'game-level') {
    ctx.fillStyle = '#091826';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(240, 184, 88, 0.16)';
    for (let x = 0; x < w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Tactical map zones & navigation spline
    ctx.fillStyle = 'rgba(240, 184, 88, 0.25)';
    ctx.strokeStyle = '#f0b858';
    ctx.lineWidth = 2;
    ctx.fillRect(54, 52, 120, 82);
    ctx.strokeRect(54, 52, 120, 82);
    ctx.fillRect(280, 90, 160, 108);
    ctx.strokeRect(280, 90, 160, 108);
    ctx.strokeStyle = '#5fd4e8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(114, 92);
    ctx.bezierCurveTo(200, 30, 220, 210, 360, 144);
    ctx.stroke();
    ctx.fillStyle = '#fff3cf';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('LEVEL 03 · HARBOUR ARENA BLUEPRINT', 18, 24);
  } else if (kind === 'audio-wave') {
    ctx.fillStyle = '#140f0c';
    ctx.fillRect(0, 0, w, h);
    const tracks = [
      { y: 66, col: '#e8b85c', label: 'ORCHESTRA' },
      { y: 122, col: '#5fd4e8', label: 'AI VOICE' },
      { y: 178, col: '#d9965b', label: 'FOLEY SFX' },
      { y: 224, col: '#8ce6b0', label: 'AMBIENCE' },
    ];
    for (const tr of tracks) {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(92, tr.y - 20, w - 108, 38);
      ctx.fillStyle = 'rgba(255,240,220,0.65)';
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(tr.label, 14, tr.y + 4);
      ctx.fillStyle = tr.col;
      for (let x = 98; x < w - 22; x += 6) {
        const amp = 4 + Math.abs(Math.sin(x * 0.08 + tr.y)) * 14 * (0.4 + rng() * 0.6);
        ctx.fillRect(x, tr.y - amp, 3, amp * 2);
      }
    }
    ctx.fillStyle = '#e8b85c';
    ctx.fillRect(268, 24, 2, h - 32);
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TT AUDIO STUDIO · 48KHZ SPATIAL MASTER', 14, 22);
  } else if (kind === 'web-ui') {
    // Clean luxury website UI design mockup grid
    ctx.fillStyle = '#0e1726';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(28, 42, 220, 184);
    ctx.fillStyle = '#15253b';
    ctx.fillRect(28, 42, 220, 62);
    ctx.fillStyle = '#e8b85c';
    ctx.fillRect(46, 62, 68, 12);
    ctx.fillStyle = '#d4c9ba';
    ctx.fillRect(44, 124, 184, 34);
    ctx.fillRect(44, 168, 86, 42);
    ctx.fillRect(142, 168, 86, 42);

    // Design tokens / mobile preview on right
    const swatches = ['#e8b85c', '#0b1e36', '#58e0c8', '#e8b89a', '#f4f1ea'];
    swatches.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(278 + i * 42, 46, 32, 32);
    });
    ctx.fillStyle = '#1c2a3e';
    ctx.fillRect(278, 96, 120, 130);
    ctx.fillStyle = '#58e0c8';
    ctx.fillRect(292, 114, 92, 10);
    ctx.fillStyle = '#e8b85c';
    ctx.fillRect(292, 192, 54, 18);

    ctx.fillStyle = '#fff3d6';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TT DESIGN SYSTEM · WEB & MOBILE', 28, 26);
  } else if (kind === 'ceo-dashboard') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#071222');
    bg.addColorStop(1, '#10223b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(232, 184, 92, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.fillStyle = '#f2c86c';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TT GROUP · TRUNG TÂM ĐIỀU HÀNH GIÁM ĐỐC THÀNH', 22, 34);

    // Two KPI cards: Game Studio & Web Studio
    ctx.fillStyle = 'rgba(79, 216, 240, 0.12)';
    ctx.fillRect(22, 54, 224, 92);
    ctx.strokeStyle = 'rgba(79, 216, 240, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(22, 54, 224, 92);
    ctx.fillStyle = '#5fd4e8';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KHỐI LẬP TRÌNH GAME (T6–T9)', 34, 78);
    ctx.fillStyle = '#fff8e8';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('12 AI AGENTS · LIVE', 34, 118);

    ctx.fillStyle = 'rgba(88, 224, 200, 0.12)';
    ctx.fillRect(266, 54, 224, 92);
    ctx.strokeStyle = 'rgba(232, 184, 92, 0.55)';
    ctx.strokeRect(266, 54, 224, 92);
    ctx.fillStyle = '#e8b85c';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KHỐI PHÁT TRIỂN WEB (T3–T5)', 278, 78);
    ctx.fillStyle = '#fff8e8';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('9 AI AGENTS · 99.9%', 278, 118);

    // Performance bar row
    for (let b = 0; b < 18; b++) {
      const bh = 22 + rng() * 54;
      ctx.fillStyle = b % 3 === 0 ? '#e8b85c' : '#5fd4e8';
      ctx.fillRect(28 + b * 25.5, h - 22 - bh, 14, bh);
    }
  } else {
    // 'topology', 'metrics', 'code', 'web-code'
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#071426');
    bg.addColorStop(1, '#0b223d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(95, 212, 232, 0.1)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(232, 184, 92, 0.9)';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      kind === 'topology'
        ? 'TT GROUP · NEURAL TOPOLOGY LIVE'
        : kind === 'metrics'
        ? 'TT GROUP · CLOUD & API TELEMETRY'
        : 'TT GROUP · FULLSTACK CODE STREAM',
      20,
      28
    );

    if (kind === 'topology') {
      const pts = Array.from({ length: 16 }, () => ({
        x: 40 + rng() * (w - 80),
        y: 56 + rng() * (h - 90),
      }));
      ctx.strokeStyle = 'rgba(95, 212, 232, 0.42)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x;
          const dy = pts[i].y - pts[j].y;
          if (dx * dx + dy * dy < 160 * 160) {
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
      }
      for (let i = 0; i < pts.length; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#f2c86c' : '#6be2f5';
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, i % 3 === 0 ? 5.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'metrics') {
      ctx.strokeStyle = '#6be2f5';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 24; x < w - 24; x += 12) {
        const y = 175 - Math.sin(x * 0.03) * 34 - rng() * 38;
        if (x === 24) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (let b = 0; b < 12; b++) {
        const bh = 24 + rng() * 68;
        ctx.fillStyle = b > 8 ? '#f2c86c' : 'rgba(95, 212, 232, 0.55)';
        ctx.fillRect(32 + b * 36, h - 24 - bh, 18, bh);
      }
    } else {
      for (let i = 0; i < 9; i++) {
        const y = 60 + i * 20;
        const len = 100 + rng() * 290;
        ctx.fillStyle = i % 4 === 0 ? 'rgba(242, 200, 108, 0.85)' : 'rgba(88, 224, 200, 0.72)';
        ctx.fillRect(28, y, len, 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(28 + len + 12, y, 36 + rng() * 44, 6);
      }
    }
  }

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  screenCache.set(kind, tex);
  return tex;
}

export function createAIScreenTexture(variant: 'topology' | 'metrics' | 'code' = 'topology'): THREE.CanvasTexture {
  return createStudioScreenTexture(variant);
}

export function createWaterNormalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const height = (x: number, y: number): number => {
    const u = (x / size) * Math.PI * 2;
    const v = (y / size) * Math.PI * 2;
    return (
      Math.sin(u * 2 + v * 1.0) * 0.32 +
      Math.sin(u * 5 - v * 3.0) * 0.18 +
      Math.cos(u * 3 + v * 6.0) * 0.16 +
      Math.sin(u * 9 + v * 4.0) * 0.08 +
      Math.cos(u * 1 - v * 8.0) * 0.12
    );
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = height(x - 1, y);
      const hR = height(x + 1, y);
      const hD = height(x, y - 1);
      const hU = height(x, y + 1);
      const nx = (hL - hR) * 1.4;
      const ny = (hD - hU) * 1.4;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = register(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}
