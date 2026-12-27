import * as THREE from 'three';
import { createStudioScreenTexture, type StudioScreenKind } from '../textures';

export interface MaterialPalette {
  creamWall: THREE.MeshStandardMaterial;
  cutawayCap: THREE.MeshStandardMaterial;
  walnut: THREE.MeshStandardMaterial;
  acousticWall: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  blackMarble: THREE.MeshStandardMaterial;
  whiteMarble: THREE.MeshStandardMaterial;
  darkSlate: THREE.MeshStandardMaterial;
  oakFloor: THREE.MeshStandardMaterial;
  herringboneFloor: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  creamFabric: THREE.MeshStandardMaterial;
  camelLeather: THREE.MeshStandardMaterial;
  darkLeather: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  warmLed: THREE.MeshBasicMaterial;
}

export type AnimatorFn = (elapsedSec: number) => void;

export function addWallSegment(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  z: number,
  mat: THREE.Material,
  capMat: THREE.Material
): void {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  wall.position.set(x, h * 0.5, z);
  wall.castShadow = true;
  wall.receiveShadow = true;
  parent.add(wall);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.09, d + 0.02), capMat);
  cap.position.set(x, h + 0.045, z);
  parent.add(cap);
}

export function addGlassDivider(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  z: number,
  m: MaterialPalette
): void {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.14, d), m.glass);
  pane.position.set(x, h * 0.5, z);
  parent.add(pane);

  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.08, d + 0.06), m.darkMetal);
  frameTop.position.set(x, h, z);
  parent.add(frameTop);

  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.06), m.darkMetal);
  frameBot.position.set(x, 0.06, z);
  parent.add(frameBot);
}

export function addWallScreen(
  parent: THREE.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  kind: StudioScreenKind,
  m: MaterialPalette
): void {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.06), m.darkMetal);
  frame.position.z = -0.02;
  group.add(frame);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.04, 0.07), m.brass);
  trim.position.set(0, -h * 0.5 - 0.08, 0);
  group.add(trim);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: createStudioScreenTexture(kind) })
  );
  screen.position.z = 0.02;
  group.add(screen);

  parent.add(group);
}

export function addPottedTree(parent: THREE.Object3D, x: number, z: number, scale = 1): void {
  const potGroup = new THREE.Group();
  potGroup.position.set(x, 0, z);
  potGroup.scale.setScalar(scale);

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.24, 0.54, 12),
    new THREE.MeshStandardMaterial({ color: 0x33302c, roughness: 0.72, metalness: 0.12 })
  );
  pot.position.y = 0.27;
  pot.castShadow = true;
  potGroup.add(pot);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.06, 1.15, 7),
    new THREE.MeshStandardMaterial({ color: 0x4f3b2a, roughness: 0.9 })
  );
  trunk.position.y = 0.95;
  potGroup.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x396042, roughness: 0.75 });
  const clusters: Array<[number, number, number, number]> = [
    [0, 1.55, 0, 0.48],
    [-0.28, 1.38, 0.18, 0.34],
    [0.26, 1.44, -0.18, 0.32],
    [0.08, 1.72, 0.14, 0.28],
  ];
  for (const [cx, cy, cz, r] of clusters) {
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
    leaf.position.set(cx, cy, cz);
    leaf.castShadow = true;
    potGroup.add(leaf);
  }
  parent.add(potGroup);
}

export function addExecutiveDesk(
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  m: MaterialPalette,
  screenKind: StudioScreenKind = 'ceo-dashboard',
  accentHex = 0xf2c86c
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.78, 1.18), m.walnut);
  base.position.y = 0.44;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const top = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.1, 1.4), m.blackMarble);
  top.position.y = 0.87;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Brass under-glow & front fluted inlay
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(3.16, 0.04, 1.24),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );
  strip.position.y = 0.8;
  g.add(strip);

  // Triple curved executive ultrawide screens
  const sTex = createStudioScreenTexture(screenKind);
  const sMat = new THREE.MeshBasicMaterial({ map: sTex });
  for (const [ox, oz, ry] of [
    [-0.95, 0.24, -0.3],
    [0, 0.32, 0],
    [0.95, 0.24, 0.3],
  ]) {
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, 0.04), m.darkMetal);
    mon.position.set(ox, 1.22, oz);
    mon.rotation.y = ry;
    g.add(mon);

    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), sMat);
    disp.position.set(0, 0, -0.025);
    disp.rotation.y = Math.PI;
    mon.add(disp);
  }

  // Sculpted leather CEO chair behind desk
  const chair = new THREE.Group();
  chair.position.set(0, 0, -0.95);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.46, 10), m.brass);
  stem.position.y = 0.23;
  chair.add(stem);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.62), m.darkLeather);
  seat.position.y = 0.5;
  chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.14), m.darkLeather);
  back.position.set(0, 0.98, -0.26);
  chair.add(back);
  g.add(chair);

  parent.add(g);
}

export function addCurvedDevCluster(
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  m: MaterialPalette,
  screenKind: StudioScreenKind = 'web-code',
  accentHex = 0x5fd4e8
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.98), m.walnut);
  desk.position.y = 0.78;
  desk.castShadow = true;
  desk.receiveShadow = true;
  g.add(desk);

  for (const sx of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.82), m.darkMetal);
    leg.position.set(sx, 0.39, 0);
    g.add(leg);
  }

  // PC tower with subtle edge LED accent
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.54, 0.5), m.darkMetal);
  tower.position.set(0.84, 0.31, -0.1);
  g.add(tower);
  const pcLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.44, 0.02),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );
  pcLed.position.set(0.84, 0.32, 0.16);
  g.add(pcLed);

  // Triple monitors facing seated programmer at -Z
  const sMat = new THREE.MeshBasicMaterial({ map: createStudioScreenTexture(screenKind) });
  for (const [ox, oz, ry] of [
    [-0.64, 0.18, -0.28],
    [0, 0.24, 0],
    [0.64, 0.18, 0.28],
  ]) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.03), m.darkMetal);
    body.position.set(ox, 1.08, oz);
    body.rotation.y = ry;
    g.add(body);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.3), sMat);
    face.position.z = -0.018;
    face.rotation.y = Math.PI;
    body.add(face);
  }

  // Glowing keyboard pad
  const kb = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.025, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.4 })
  );
  kb.position.set(0, 0.83, -0.16);
  g.add(kb);

  // Ergonomic mesh chair
  const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.18, 0.44, 8), m.darkMetal);
  chairBase.position.set(0, 0.22, -0.78);
  g.add(chairBase);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.46), m.darkLeather);
  seat.position.set(0, 0.46, -0.78);
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.07), m.darkLeather);
  back.position.set(0, 0.78, -0.99);
  g.add(back);

  parent.add(g);
}

export function addLongConferenceTable(
  parent: THREE.Object3D,
  x: number,
  z: number,
  lenZ: number,
  m: MaterialPalette,
  topMat: THREE.Material,
  accentHex = 0xe8b85c,
  chairsPerSide = 3
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.74, lenZ - 0.8), m.walnut);
  base.position.y = 0.41;
  base.castShadow = true;
  g.add(base);

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, lenZ), topMat);
  top.position.y = 0.82;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Glowing inlay strip along table spine
  const inlay = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.02, lenZ - 0.8),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );
  inlay.position.y = 0.875;
  g.add(inlay);

  for (const side of [-1, 1]) {
    for (let i = 0; i < chairsPerSide; i++) {
      const cz = -((chairsPerSide - 1) * 1.15) * 0.5 + i * 1.15;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.17, 0.46, 8), m.darkMetal);
      leg.position.set(side * 1.24, 0.25, cz);
      g.add(leg);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.44), m.camelLeather);
      seat.position.set(side * 1.24, 0.51, cz);
      g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.44), m.camelLeather);
      back.position.set(side * 1.44, 0.72, cz);
      g.add(back);
    }
  }
  parent.add(g);
}

export function addSofaSet(
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  m: MaterialPalette,
  sofaMat?: THREE.Material
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const fab = sofaMat ?? m.creamFabric;

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.028, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xc2b8aa, roughness: 0.96 })
  );
  rug.position.set(0, 0.06, 0.4);
  rug.receiveShadow = true;
  g.add(rug);

  const s1 = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.4, 0.92), fab);
  s1.position.set(0, 0.26, -0.78);
  s1.castShadow = true;
  g.add(s1);
  const s1b = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.42, 0.2), fab);
  s1b.position.set(0, 0.64, -1.16);
  g.add(s1b);

  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.4, 2.3), fab);
  s2.position.set(1.16, 0.26, 0.38);
  s2.castShadow = true;
  g.add(s2);
  const s2b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 2.3), fab);
  s2b.position.set(1.52, 0.64, 0.38);
  g.add(s2b);

  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.74, 0.32, 24), m.blackMarble);
  coffee.position.set(-0.22, 0.22, 0.56);
  coffee.castShadow = true;
  g.add(coffee);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.024, 8, 32), m.brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(-0.22, 0.38, 0.56);
  g.add(rim);

  parent.add(g);
}

export function addHoloPedestal(
  parent: THREE.Object3D,
  x: number,
  z: number,
  kind: 'globe' | 'terrain-game' | 'neural-core' | 'turntable',
  m: MaterialPalette,
  accentHex: number,
  animators: AnimatorFn[]
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.8, 0.86, 24), m.darkMetal);
  base.position.y = 0.43;
  base.castShadow = true;
  g.add(base);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.025, 8, 32),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.87;
  g.add(rim);

  const holo = new THREE.Group();
  holo.position.y = 1.44;

  if (kind === 'globe') {
    holo.add(
      new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.46, 1),
        new THREE.MeshBasicMaterial({ color: 0x5fd4e8, wireframe: true, transparent: true, opacity: 0.78 })
      )
    );
    holo.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), new THREE.MeshBasicMaterial({ color: accentHex })));
  } else if (kind === 'terrain-game') {
    const plat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.06, 24),
      new THREE.MeshBasicMaterial({ color: accentHex, wireframe: true, transparent: true, opacity: 0.65 })
    );
    plat.position.y = -0.18;
    holo.add(plat);
    for (let i = 0; i < 6; i++) {
      const h = 0.22 + (i % 3) * 0.22;
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, h, 5),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x4fd8f0 : 0xf2c86c, wireframe: true })
      );
      peak.position.set(Math.cos(i * 1.05) * 0.26, -0.14 + h * 0.5, Math.sin(i * 1.05) * 0.26);
      holo.add(peak);
    }
  } else if (kind === 'neural-core') {
    const pillar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 1),
      new THREE.MeshBasicMaterial({ color: 0x5fd4e8, wireframe: true })
    );
    holo.add(pillar);
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.02, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xe8b85c })
    );
    holo.add(ring1);
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.015, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x5fd4e8 })
    );
    ring2.rotation.x = Math.PI / 2;
    holo.add(ring2);
    animators.push((t) => {
      ring1.rotation.x = t * 0.7;
      ring1.rotation.y = t * 0.45;
      ring2.rotation.y = -t * 0.85;
    });
  } else {
    // Stylized sculpted 3D game hero bust rotating on turntable
    const mat = new THREE.MeshStandardMaterial({ color: 0xd9c2a3, roughness: 0.35, metalness: 0.45 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 8, 12), mat);
    torso.position.y = -0.1;
    holo.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), mat);
    head.position.y = 0.28;
    holo.add(head);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.018, 8, 32),
      new THREE.MeshBasicMaterial({ color: accentHex })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.35;
    holo.add(ring);
  }

  g.add(holo);
  parent.add(g);

  animators.push((elapsed) => {
    holo.rotation.y = elapsed * 0.55;
    holo.position.y = 1.44 + Math.sin(elapsed * 2.1) * 0.045;
  });
}

export function addServerRackRow(
  parent: THREE.Object3D,
  x: number,
  startZ: number,
  count: number,
  faceDir: 1 | -1,
  m: MaterialPalette,
  accentA: number,
  accentB: number,
  animators: AnimatorFn[]
): void {
  const bladeMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < count; i++) {
    const rz = startZ + i * 1.9;
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.55, 1.38), m.darkMetal);
    rack.position.set(x, 1.32, rz);
    rack.castShadow = true;
    parent.add(rack);

    const trimX = x + faceDir * 0.44;
    for (const dz of [-0.66, 0.66]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.58, 0.06), m.brass);
      rail.position.set(trimX, 1.32, rz + dz);
      parent.add(rail);
    }

    const glassPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 2.38, 1.24),
      new THREE.MeshStandardMaterial({ color: 0x09111a, roughness: 0.22, metalness: 0.88 })
    );
    glassPlate.position.set(trimX, 1.32, rz);
    parent.add(glassPlate);

    const bMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? accentA : accentB });
    bladeMats.push(bMat);
    for (let b = 0; b < 6; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.98), bMat);
      blade.position.set(trimX + faceDir * 0.015, 0.46 + b * 0.36, rz);
      parent.add(blade);
    }
  }

  animators.push((t) => {
    bladeMats.forEach((bm, idx) => {
      const s = 0.72 + 0.28 * Math.sin(t * 3.5 + idx * 1.1);
      bm.color.setHex(idx % 2 === 0 ? accentA : accentB).multiplyScalar(s);
    });
  });
}

export function addAudioMixerConsole(
  parent: THREE.Object3D,
  x: number,
  z: number,
  m: MaterialPalette,
  animators: AnimatorFn[]
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 1.25), m.walnut);
  stand.position.y = 0.4;
  stand.castShadow = true;
  g.add(stand);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 1.35), m.darkMetal);
  deck.position.set(0, 0.86, 0);
  deck.rotation.x = 0.22;
  g.add(deck);

  // Glowing fader rows
  const barMats: THREE.MeshBasicMaterial[] = [];
  for (let i = -8; i <= 8; i++) {
    const bm = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xe8b85c : 0x5fd4e8 });
    barMats.push(bm);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.38), bm);
    bar.position.set(i * 0.18, 0.97, -0.05);
    bar.rotation.x = 0.22;
    g.add(bar);
  }

  // Dual studio monitor speakers on pedestals
  for (const sx of [-2.1, 2.1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, 1.18, 8), m.darkMetal);
    pole.position.set(sx, 0.59, 0.42);
    g.add(pole);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.42), m.darkMetal);
    cab.position.set(sx, 1.38, 0.42);
    cab.rotation.y = sx < 0 ? 0.35 : -0.35;
    g.add(cab);
    const woofer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: 0xe8b85c, roughness: 0.4, metalness: 0.6 })
    );
    woofer.rotation.x = Math.PI / 2;
    woofer.position.set(0, -0.08, -0.21);
    cab.add(woofer);
  }

  animators.push((t) => {
    barMats.forEach((bm, idx) => {
      const p = 0.6 + 0.4 * Math.sin(t * 6.0 + idx * 0.7);
      bm.color.setHex(idx % 3 === 0 ? 0xe8b85c : 0x5fd4e8).multiplyScalar(p);
    });
  });

  parent.add(g);
}

export function addSkyGardenBar(parent: THREE.Object3D, x: number, z: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.94, 4.8), m.blackMarble);
  counter.position.set(-2.1, 0.5, -0.3);
  counter.castShadow = true;
  g.add(counter);

  for (const mz of [-1.4, 0.8]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.04, 10, 36), m.warmLed);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-2.55, 1.98, mz);
    g.add(ring);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 28),
      new THREE.MeshStandardMaterial({ color: 0x3b4d63, metalness: 0.95, roughness: 0.08 })
    );
    disc.rotation.y = Math.PI / 2;
    disc.position.set(-2.54, 1.98, mz);
    g.add(disc);
  }

  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 2.2), m.creamFabric);
  bench.position.set(0.2, 0.26, 2.0);
  bench.castShadow = true;
  g.add(bench);

  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 0.62, 20), m.whiteMarble);
  table.position.set(1.25, 0.36, 2.0);
  g.add(table);

  parent.add(g);
}

export function addFloorLamp(parent: THREE.Object3D, x: number, z: number, m: MaterialPalette): void {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 8), m.brass);
  pole.position.set(x, 0.95, z);
  parent.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.32, 16), m.warmLed);
  shade.position.set(x, 1.95, z);
  parent.add(shade);
}

export function addBookshelfWall(parent: THREE.Object3D, x: number, z: number, w: number, rotY: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 2.65, 0.44), m.walnut);
  frame.position.y = 1.36;
  g.add(frame);
  for (const sy of [0.82, 1.48, 2.14]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.35, 0.038, 0.05), m.warmLed);
    strip.position.set(0, sy, 0.23);
    g.add(strip);
  }
  parent.add(g);
}

export function addInteractiveKiosk(
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  kind: StudioScreenKind,
  m: MaterialPalette
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 0.48), m.darkMetal);
  base.position.y = 0.48;
  g.add(base);
  const screenBody = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.72, 0.06), m.brass);
  screenBody.position.set(0, 1.3, 0);
  screenBody.rotation.x = -0.35;
  g.add(screenBody);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.14, 0.64),
    new THREE.MeshBasicMaterial({ map: createStudioScreenTexture(kind) })
  );
  face.position.z = 0.035;
  screenBody.add(face);
  parent.add(g);
}
