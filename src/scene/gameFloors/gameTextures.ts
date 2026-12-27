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

const texCache = new Map<string, THREE.CanvasTexture>();

function makeTex(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, rng: () => number) => void, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const existing = texCache.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
  draw(ctx, mulberry32(hash));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

export function createBrickGalleryTexture(): THREE.CanvasTexture {
  return makeTex('brick-gallery', 512, 512, (ctx, rng) => {
    ctx.fillStyle = '#c8b6a3'; // light mortar
    ctx.fillRect(0, 0, 512, 512);
    const rows = 16;
    const cols = 6;
    const bh = 512 / rows;
    const bw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : bw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const tone = Math.floor((rng() - 0.5) * 34);
        ctx.fillStyle = `rgb(${156 + tone}, ${96 + Math.floor(tone * 0.6)}, ${72 + Math.floor(tone * 0.5)})`;
        ctx.fillRect(c * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
      }
    }
  }, 2, 1);
}

export function createAcousticFacetedTexture(): THREE.CanvasTexture {
  return makeTex('acoustic-faceted', 512, 256, (ctx) => {
    ctx.fillStyle = '#201816';
    ctx.fillRect(0, 0, 512, 256);
    const cols = 8;
    const rows = 4;
    const cw = 512 / cols;
    const ch = 256 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * ch;
        const cx = x + cw * 0.5;
        const cy = y + ch * 0.5;
        // 4 diamond-beveled acoustic facets
        const shades = ['#d6c7b2', '#bca991', '#9c866d', '#c8b69f'];
        const pts = [
          [[x, y], [x + cw, y], [cx, cy]],
          [[x + cw, y], [x + cw, y + ch], [cx, cy]],
          [[x + cw, y + ch], [x, y + ch], [cx, cy]],
          [[x, y + ch], [x, y], [cx, cy]],
        ];
        pts.forEach((tri, i) => {
          ctx.fillStyle = shades[(i + c + r) % 4];
          ctx.beginPath();
          ctx.moveTo(tri[0][0], tri[0][1]);
          ctx.lineTo(tri[1][0], tri[1][1]);
          ctx.lineTo(tri[2][0], tri[2][1]);
          ctx.closePath();
          ctx.fill();
        });
      }
    }
  }, 2, 1);
}

export function createDarkConcreteFloorTexture(): THREE.CanvasTexture {
  return makeTex('dark-concrete', 512, 512, (ctx, rng) => {
    ctx.fillStyle = '#272c34';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 42; i++) {
      const cx = rng() * 512;
      const cy = rng() * 512;
      const rad = 40 + rng() * 120;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      const v = rng() > 0.5 ? 58 : 26;
      g.addColorStop(0, `rgba(${v},${v + 5},${v + 12},0.28)`);
      g.addColorStop(1, 'rgba(39,44,52,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    }
    ctx.strokeStyle = 'rgba(18, 22, 28, 0.38)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 128, 0);
      ctx.lineTo(i * 128, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * 128);
      ctx.lineTo(512, i * 128);
      ctx.stroke();
    }
  }, 3, 2);
}

export function createHoneyOakFloorTexture(): THREE.CanvasTexture {
  return makeTex('honey-oak', 512, 512, (ctx, rng) => {
    const planks = 8;
    const ph = 512 / planks;
    for (let r = 0; r < planks; r++) {
      const off = rng() * 200;
      for (let s = -1; s <= 2; s++) {
        const px = s * 256 + off;
        const tone = 166 + Math.floor(rng() * 28);
        ctx.fillStyle = `rgb(${Math.min(255, tone + 28)},${tone - 6},${Math.max(0, tone - 52)})`;
        ctx.fillRect(px, r * ph, 254, ph - 1.5);
        ctx.strokeStyle = 'rgba(102, 68, 36, 0.14)';
        for (let g = 0; g < 5; g++) {
          ctx.beginPath();
          ctx.moveTo(px, r * ph + (g + 0.5) * (ph / 5));
          ctx.lineTo(px + 254, r * ph + (g + 0.5) * (ph / 5) + (rng() - 0.5) * 3);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(72, 46, 24, 0.32)';
        ctx.fillRect(px + 254, r * ph, 2, ph);
      }
      ctx.fillStyle = 'rgba(72, 46, 24, 0.28)';
      ctx.fillRect(0, (r + 1) * ph - 1.5, 512, 1.5);
    }
  }, 3, 2);
}

export function createGravelPitTexture(): THREE.CanvasTexture {
  return makeTex('gravel-pit', 256, 256, (ctx, rng) => {
    ctx.fillStyle = '#5c554c';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = 2 + rng() * 4.5;
      const v = 90 + Math.floor(rng() * 115);
      ctx.fillStyle = `rgb(${v},${v - 5},${v - 12})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.72, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2);
}

export function createVRGridFloorTexture(): THREE.CanvasTexture {
  return makeTex('vr-grid', 256, 256, (ctx) => {
    ctx.fillStyle = '#6c727a';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#3f454d';
    ctx.lineWidth = 3;
    const step = 64;
    for (let i = 0; i <= 256; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8eaed';
    ctx.fillRect(61, 61, 6, 6);
    ctx.fillRect(189, 189, 6, 6);
  }, 3, 3);
}

export function createTerrainTableMapTexture(): THREE.CanvasTexture {
  return makeTex('terrain-table-map', 512, 512, (ctx, rng) => {
    // Rich turquoise fantasy ocean
    const water = ctx.createRadialGradient(256, 256, 40, 256, 256, 300);
    water.addColorStop(0, '#36b5cf');
    water.addColorStop(0.55, '#196f96');
    water.addColorStop(1, '#0b2f4f');
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, 512, 512);

    // Painted lush continents
    const blobs = [
      { x: 145, y: 175, rx: 105, ry: 82 },
      { x: 365, y: 315, rx: 112, ry: 88 },
      { x: 256, y: 245, rx: 58, ry: 44 },
    ];
    blobs.forEach((b) => {
      ctx.fillStyle = '#d4b882'; // sandy coast
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, b.rx + 10, b.ry + 8, rng() * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#488a4f'; // green highlands
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, b.rx - 4, b.ry - 4, rng() * 0.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Subtle luminous hex tactical grid
    ctx.strokeStyle = 'rgba(130, 240, 255, 0.28)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  });
}

export function createStoryPinboardTexture(): THREE.CanvasTexture {
  return makeTex('story-pinboard', 512, 256, (ctx, rng) => {
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(0, 0, 512, 256);
    // Subtle vertical wood slats
    for (let x = 0; x < 512; x += 12) {
      ctx.fillStyle = x % 24 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,215,170,0.06)';
      ctx.fillRect(x, 0, 2, 256);
    }
    const cards = [
      { x: 24, y: 28, w: 66, h: 48, col: '#f4efe6' },
      { x: 118, y: 22, w: 72, h: 52, col: '#d9c3a3' },
      { x: 224, y: 34, w: 68, h: 46, col: '#f4efe6' },
      { x: 326, y: 26, w: 74, h: 54, col: '#e8d8b8' },
      { x: 422, y: 36, w: 64, h: 46, col: '#f4efe6' },
      { x: 56, y: 118, w: 74, h: 54, col: '#e6d6c3' },
      { x: 162, y: 112, w: 80, h: 58, col: '#f4efe6' },
      { x: 278, y: 120, w: 70, h: 50, col: '#c7b8a8' },
      { x: 382, y: 116, w: 78, h: 56, col: '#f4efe6' },
      { x: 112, y: 196, w: 64, h: 38, col: '#f2e8d0' },
      { x: 248, y: 192, w: 84, h: 40, col: '#f4efe6' },
    ];
    // Connecting story branch threads
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < cards.length - 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cards[i].x + cards[i].w * 0.5, cards[i].y + cards[i].h * 0.5);
      const next = cards[(i + 1 + Math.floor(rng() * 2)) % cards.length];
      ctx.lineTo(next.x + next.w * 0.5, next.y + next.h * 0.5);
      ctx.stroke();
    }
    cards.forEach((c) => {
      ctx.fillStyle = c.col;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      // Mini portrait or text lines
      ctx.fillStyle = rng() > 0.45 ? '#3b4a5e' : '#8a5a3a';
      ctx.fillRect(c.x + 6, c.y + 6, c.w * 0.42, c.h * 0.5);
      ctx.fillStyle = '#555';
      ctx.fillRect(c.x + 6, c.y + c.h * 0.72, c.w - 14, 3);
      ctx.fillRect(c.x + 6, c.y + c.h * 0.84, c.w - 22, 3);
    });
  });
}

export function createWhiteboardTexture(kind: 'brainstorm' | 'uml' | 'scrum' | 'gantt'): THREE.CanvasTexture {
  return makeTex(`wb-${kind}`, 512, 256, (ctx, rng) => {
    ctx.fillStyle = '#f6f7f9';
    ctx.fillRect(0, 0, 512, 256);
    if (kind === 'brainstorm') {
      const colors = ['#ffe17d', '#ff9ec4', '#8ce8ff', '#a8f0b8', '#ffd094'];
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(28 + (i % 4) * 116 + (rng() - 0.5) * 16, 34 + Math.floor(i / 4) * 52, 62, 38);
      }
    } else if (kind === 'uml') {
      ctx.strokeStyle = '#253244';
      ctx.lineWidth = 2.5;
      const boxes = [[32, 36], [190, 36], [352, 36], [112, 148], [290, 148]];
      boxes.forEach(([bx, by]) => ctx.strokeRect(bx, by, 118, 62));
      ctx.beginPath();
      ctx.moveTo(91, 98); ctx.lineTo(171, 148);
      ctx.moveTo(249, 98); ctx.lineTo(171, 148);
      ctx.moveTo(249, 98); ctx.lineTo(349, 148);
      ctx.moveTo(411, 98); ctx.lineTo(349, 148);
      ctx.stroke();
    } else if (kind === 'scrum') {
      ctx.fillStyle = '#1b2b44';
      ctx.font = '600 16px sans-serif';
      ctx.fillText('BACKLOG       IN PROGRESS       REVIEW         DONE', 34, 30);
      ctx.strokeStyle = '#cfd6de';
      [130, 260, 385].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x, 42);
        ctx.lineTo(x, 240);
        ctx.stroke();
      });
      const cols = [24, 150, 280, 404];
      const pal = ['#ffe07a', '#8fe3ff', '#f7a6d2', '#9df0b2'];
      cols.forEach((cx, ci) => {
        for (let r = 0; r < 3; r++) {
          ctx.fillStyle = pal[(ci + r) % 4];
          ctx.fillRect(cx, 54 + r * 58, 86, 42);
        }
      });
    } else {
      ctx.fillStyle = '#122238';
      ctx.font = '600 16px sans-serif';
      ctx.fillText('MILESTONE & RELEASE GANTT TIMELINE', 24, 30);
      const colors = ['#4fd8f0', '#e8b85c', '#4ef2b8', '#f2a663', '#63b8ff'];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = '#e6ebf0';
        ctx.fillRect(24, 54 + i * 32, 464, 18);
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(44 + i * 52, 56 + i * 32, 110 + rng() * 90, 14);
      }
    }
  });
}

export function createConceptArtGalleryTexture(variant: number): THREE.CanvasTexture {
  return makeTex(`concept-${variant}`, 512, 256, (ctx, rng) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 256);
    if (variant % 2 === 0) {
      sky.addColorStop(0, '#2a4d69');
      sky.addColorStop(0.55, '#d9965b');
      sky.addColorStop(1, '#1f1c24');
    } else {
      sky.addColorStop(0, '#10243d');
      sky.addColorStop(0.55, '#3b7ea1');
      sky.addColorStop(1, '#192930');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 256);
    // Split into 4 concept cards with dark borders
    for (let i = 0; i < 4; i++) {
      const cx = 14 + i * 124;
      ctx.strokeStyle = '#f2ede4';
      ctx.lineWidth = 5;
      ctx.strokeRect(cx, 18, 112, 220);
      // Silhouette character or vista inside frame
      ctx.fillStyle = '#181c24';
      if (variant % 2 === 0) {
        ctx.beginPath();
        ctx.arc(cx + 56, 86, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx + 38, 108, 36, 84);
      } else {
        ctx.beginPath();
        ctx.moveTo(cx + 4, 232);
        ctx.lineTo(cx + 38, 120 + rng() * 30);
        ctx.lineTo(cx + 76, 150);
        ctx.lineTo(cx + 108, 110 + rng() * 25);
        ctx.lineTo(cx + 108, 232);
        ctx.fill();
      }
    }
  });
}

export function createPlaqueTexture(title: string, subtitle: string, darkBg = true): THREE.CanvasTexture {
  return makeTex(`plaque-${title}`, 512, 160, (ctx) => {
    ctx.fillStyle = darkBg ? '#18120e' : '#f2ede4';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = darkBg ? '#d9b36a' : '#262b33';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = darkBg ? '#f4e0a6' : '#18202c';
    ctx.font = '600 44px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 66);
    ctx.fillStyle = darkBg ? '#c8b694' : '#555d69';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, 256, 114);
  });
}

export function createNeonSignTexture(text: string): THREE.CanvasTexture {
  return makeTex(`neon-${text}`, 512, 128, (ctx) => {
    ctx.fillStyle = '#180c24';
    ctx.fillRect(0, 0, 512, 128);
    ctx.shadowColor = '#f43f9e';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffd1f2';
    ctx.font = '700 68px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
  });
}

export function createWorldClocksTexture(): THREE.CanvasTexture {
  return makeTex('world-clocks', 512, 140, (ctx) => {
    ctx.fillStyle = '#4a311e';
    ctx.fillRect(0, 0, 512, 140);
    const cities = [
      { name: 'HCM', h: 19, m: 35 },
      { name: 'TOKYO', h: 21, m: 35 },
      { name: 'LONDON', h: 12, m: 35 },
      { name: 'NEW YORK', h: 7, m: 35 },
    ];
    cities.forEach((c, i) => {
      const cx = 68 + i * 126;
      const cy = 58;
      ctx.fillStyle = '#f6f3ec';
      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f2329';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Hands
      const ha = ((c.h % 12) / 12) * Math.PI * 2 - Math.PI / 2;
      const ma = (c.m / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ha) * 20, cy + Math.sin(ha) * 20);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ma) * 30, cy + Math.sin(ma) * 30);
      ctx.stroke();
      ctx.fillStyle = '#f4e0a6';
      ctx.font = '600 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.name, cx, 120);
    });
  });
}

export function createLiveOpsVideoWallTexture(): THREE.CanvasTexture {
  return makeTex('liveops-wall', 1024, 512, (ctx, rng) => {
    ctx.fillStyle = '#07111e';
    ctx.fillRect(0, 0, 1024, 512);
    // 6-panel grid (3x2)
    const pw = 1024 / 3;
    const ph = 256;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const x = c * pw;
        const y = r * ph;
        ctx.fillStyle = '#0c1c30';
        ctx.fillRect(x + 8, y + 8, pw - 16, ph - 16);
        ctx.strokeStyle = '#1e3a5c';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 8, y + 8, pw - 16, ph - 16);
      }
    }
    // Panel (0,0): DAU bar chart
    ctx.fillStyle = '#63b8ff';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('ACTIVE PLAYERS (DAU)', 28, 44);
    for (let i = 0; i < 12; i++) {
      const bh = 40 + rng() * 140;
      ctx.fillStyle = i > 8 ? '#e8b85c' : '#3a95e8';
      ctx.fillRect(28 + i * 24, 224 - bh, 14, bh);
    }
    // Panel (1,0): Revenue curve
    ctx.fillStyle = '#58e0c8';
    ctx.fillText('LIVEOPS TELEMETRY CURVE', 368, 44);
    ctx.strokeStyle = '#58e0c8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x < 280; x += 20) {
      const py = 180 - Math.sin(x * 0.03) * 45 - rng() * 35;
      if (x === 0) ctx.moveTo(368 + x, py);
      else ctx.lineTo(368 + x, py);
    }
    ctx.stroke();
    // Panel (2,0): Server gauges
    ctx.fillStyle = '#f0b858';
    ctx.fillText('GLOBAL SERVER HEALTH', 706, 44);
    [764, 864, 944].forEach((gx, i) => {
      ctx.strokeStyle = i === 1 ? '#e8b85c' : '#4ef2b8';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(gx, 144, 34, -Math.PI * 0.7, Math.PI * (0.4 + i * 0.25));
      ctx.stroke();
    });
    // Panel (0..2, 1): World heatmap & KPIs
    ctx.fillStyle = '#5fd4e8';
    ctx.font = '600 26px sans-serif';
    ctx.fillText('2.4M ONLINE', 46, 368);
    ctx.fillStyle = '#e8b85c';
    ctx.fillText('99.98% UPTIME', 46, 424);
    // Global glowing map dots across bottom-right 2 panels
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(232,184,92,0.85)' : 'rgba(95,212,232,0.78)';
      ctx.beginPath();
      ctx.arc(380 + rng() * 590, 290 + rng() * 190, 4 + rng() * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function createBugTrackerWallTexture(): THREE.CanvasTexture {
  return makeTex('bug-tracker', 512, 256, (ctx, rng) => {
    ctx.fillStyle = '#0c1320';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#e879f9';
    ctx.font = '600 16px sans-serif';
    ctx.fillText('QA BUG TRACKING & FPS PROFILING', 22, 32);
    // Frame time graph
    ctx.strokeStyle = '#4ef2b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 22; x < 310; x += 14) {
      const y = 175 - rng() * 58;
      if (x === 22) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Bug bars
    for (let i = 0; i < 6; i++) {
      const bh = 28 + rng() * 110;
      ctx.fillStyle = i === 0 ? '#ff5c7a' : i === 1 ? '#f0b858' : '#5fd4e8';
      ctx.fillRect(340 + i * 24, 210 - bh, 14, bh);
    }
  });
}

export type MonitorKind =
  | 'excel-balance'
  | 'world-map'
  | 'rig-skeleton'
  | 'anim-curves'
  | 'vfx-fire'
  | 'vfx-lightning'
  | 'cinematics-grade'
  | 'ide-code'
  | 'daw-mixer'
  | 'console-game-1'
  | 'console-game-2'
  | 'mobile-grid'
  | 'community-chat'
  | 'store-release';

export function createMonitorTexture(kind: MonitorKind): THREE.CanvasTexture {
  return makeTex(`mon-${kind}`, 256, 144, (ctx, rng) => {
    if (kind === 'vfx-fire') {
      const g = ctx.createRadialGradient(128, 76, 8, 128, 76, 95);
      g.addColorStop(0, '#fff7b0');
      g.addColorStop(0.35, '#ff7b24');
      g.addColorStop(0.7, '#7a160c');
      g.addColorStop(1, '#09090d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 144);
      return;
    }
    if (kind === 'vfx-lightning') {
      ctx.fillStyle = '#071326';
      ctx.fillRect(0, 0, 256, 144);
      ctx.strokeStyle = '#6cf0ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(40, 20);
      ctx.lineTo(118, 68);
      ctx.lineTo(100, 82);
      ctx.lineTo(220, 124);
      ctx.stroke();
      return;
    }
    if (kind === 'console-game-1' || kind === 'console-game-2') {
      const sky = ctx.createLinearGradient(0, 0, 0, 144);
      sky.addColorStop(0, kind === 'console-game-1' ? '#243a63' : '#18425e');
      sky.addColorStop(0.65, kind === 'console-game-1' ? '#e88b52' : '#52c4a8');
      sky.addColorStop(1, '#121822');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 256, 144);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(14, 12, 86, 10);
      ctx.fillStyle = '#f0b858';
      ctx.fillRect(14, 118, 62, 10);
      return;
    }
    ctx.fillStyle = '#0c1522';
    ctx.fillRect(0, 0, 256, 144);
    if (kind === 'rig-skeleton') {
      ctx.strokeStyle = '#4ef2b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(128, 34, 12, 0, Math.PI * 2);
      ctx.moveTo(128, 46); ctx.lineTo(128, 92);
      ctx.moveTo(92, 62); ctx.lineTo(164, 62);
      ctx.moveTo(128, 92); ctx.lineTo(104, 130);
      ctx.moveTo(128, 92); ctx.lineTo(152, 130);
      ctx.stroke();
    } else if (kind === 'anim-curves') {
      ctx.strokeStyle = '#5fd4e8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 16; x < 240; x += 12) {
        const y = 72 + Math.sin(x * 0.08) * 34;
        if (x === 16) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (kind === 'daw-mixer') {
      for (let x = 14; x < 242; x += 8) {
        const h = 12 + rng() * 68;
        ctx.fillStyle = x % 24 === 0 ? '#e8b85c' : '#5fd4e8';
        ctx.fillRect(x, 72 - h * 0.5, 4, h);
      }
    } else {
      // Code / spreadsheet / release / community dashboard lines
      const col = kind === 'excel-balance' ? '#63e89c' : kind === 'cinematics-grade' ? '#f2a663' : '#5aaeff';
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 3 === 0 ? col : 'rgba(200,220,245,0.45)';
        ctx.fillRect(18, 20 + i * 14, 48 + rng() * 160, 5);
      }
    }
  });
}
