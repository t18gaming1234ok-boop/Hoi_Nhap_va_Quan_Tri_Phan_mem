import * as THREE from 'three';
import type { AnimatorFn, MaterialPalette } from '../props/FurnitureFactory';
import {
  createGravelPitTexture,
  createLiveOpsVideoWallTexture,
  createMonitorTexture,
  createWhiteboardTexture,
  type MonitorKind,
} from './gameTextures';

export function addStudioDesk(
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  m: MaterialPalette,
  opts: {
    topMat?: THREE.Material;
    width?: number;
    monitors?: MonitorKind[];
    hasTablet?: boolean;
    accentHex?: number;
    chairColor?: number;
    yOffset?: number;
  } = {}
): void {
  const w = opts.width ?? 2.2;
  const g = new THREE.Group();
  g.position.set(x, opts.yOffset ?? 0, z);
  g.rotation.y = rotY;

  const topMat = opts.topMat ?? m.walnut;
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.96), topMat);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  for (const sx of [-w * 0.44, w * 0.44]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.8), m.darkMetal);
    leg.position.set(sx, 0.39, 0);
    g.add(leg);
  }

  // Monitors facing -Z (toward seated person at -Z)
  const mons = opts.monitors ?? ['ide-code', 'ide-code'];
  const spacing = mons.length >= 3 ? 0.66 : 0.76;
  mons.forEach((kind, i) => {
    const ox = (i - (mons.length - 1) * 0.5) * spacing;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.36, 0.035), m.darkMetal);
    body.position.set(ox, 1.09, 0.22);
    body.rotation.y = ox * -0.35;
    g.add(body);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.32),
      new THREE.MeshBasicMaterial({ map: createMonitorTexture(kind) })
    );
    face.position.z = -0.02;
    face.rotation.y = Math.PI;
    body.add(face);
  });

  if (opts.hasTablet) {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.38), m.darkMetal);
    tab.position.set(0, 0.89, -0.1);
    tab.rotation.x = 0.35;
    g.add(tab);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.32),
      new THREE.MeshBasicMaterial({ map: createMonitorTexture('world-map') })
    );
    screen.rotation.x = -Math.PI / 2;
    screen.position.y = 0.025;
    tab.add(screen);
  }

  // PC tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.46), m.darkMetal);
  tower.position.set(w * 0.38, 0.29, -0.05);
  g.add(tower);
  if (opts.accentHex) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.4, 0.02),
      new THREE.MeshBasicMaterial({ color: opts.accentHex })
    );
    led.position.set(w * 0.38, 0.29, -0.285);
    g.add(led);
  }

  // Ergonomic task chair
  const cMat = new THREE.MeshStandardMaterial({ color: opts.chairColor ?? 0x262930, roughness: 0.6 });
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.22, 0.44, 8), m.darkMetal);
  cBase.position.set(0, 0.22, -0.78);
  g.add(cBase);
  const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.46), cMat);
  cSeat.position.set(0, 0.46, -0.78);
  g.add(cSeat);
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.07), cMat);
  cBack.position.set(0, 0.78, -0.99);
  g.add(cBack);

  parent.add(g);
}

export function addRollingWhiteboard(
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  kind: 'brainstorm' | 'uml' | 'scrum' | 'gantt',
  m: MaterialPalette
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 0.06), m.darkMetal);
  frame.position.y = 1.32;
  g.add(frame);

  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 1.05),
    new THREE.MeshBasicMaterial({ map: createWhiteboardTexture(kind) })
  );
  board.position.set(0, 1.32, 0.036);
  g.add(board);

  const backBoard = board.clone();
  backBoard.rotation.y = Math.PI;
  backBoard.position.z = -0.036;
  g.add(backBoard);

  for (const sx of [-0.78, 0.78]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 0.06), m.darkMetal);
    leg.position.set(sx, 0.68, 0);
    g.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.55), m.darkMetal);
    foot.position.set(sx, 0.06, 0);
    g.add(foot);
  }
  parent.add(g);
}

export function addTrophyCredenza(parent: THREE.Object3D, x: number, z: number, rotY: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.82, 0.56), m.walnut);
  cab.position.y = 0.44;
  cab.castShadow = true;
  g.add(cab);

  for (let i = -1; i <= 1; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.34, 12), m.brass);
    cup.position.set(i * 0.65, 1.02, 0);
    g.add(cup);
  }
  parent.add(g);
}

export function addFigurineCase(parent: THREE.Object3D, x: number, z: number, accentHex: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.92), m.darkMetal);
  plinth.position.y = 0.36;
  plinth.castShadow = true;
  g.add(plinth);

  const vitrine = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.95, 0.86), m.glass);
  vitrine.position.y = 1.2;
  g.add(vitrine);

  // Miniature hero statue inside
  const figMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.55 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 6, 8), figMat);
  body.position.y = 1.06;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), figMat);
  head.position.y = 1.38;
  g.add(head);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.9), m.darkMetal);
  cap.position.y = 1.68;
  g.add(cap);
  parent.add(g);
}

export function addResinPrinter(parent: THREE.Object3D, x: number, z: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.76, 0.8), m.darkMetal);
  stand.position.y = 0.38;
  g.add(stand);
  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.68, 0.62),
    new THREE.MeshStandardMaterial({ color: 0xff7b24, emissive: 0xff5a10, emissiveIntensity: 0.55, transparent: true, opacity: 0.78 })
  );
  hood.position.y = 1.1;
  g.add(hood);
  parent.add(g);
}

export function addArmoredStatue(parent: THREE.Object3D, x: number, z: number, rotY: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x626a75, metalness: 0.85, roughness: 0.28 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.16, 16), m.darkMetal);
  base.position.y = 0.08;
  g.add(base);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.95, 0.24), armorMat);
  legs.position.y = 0.64;
  g.add(legs);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.34), armorMat);
  chest.position.y = 1.42;
  g.add(chest);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), m.brass);
  helm.position.y = 1.9;
  g.add(helm);
  parent.add(g);
}

export function addBeanbag(parent: THREE.Object3D, x: number, z: number, color: number): void {
  const b = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 14, 12),
    new THREE.MeshStandardMaterial({ color, roughness: 0.92 })
  );
  b.scale.set(1.15, 0.62, 1.15);
  b.position.set(x, 0.3, z);
  b.castShadow = true;
  parent.add(b);
}

export function addSSLConsole(parent: THREE.Object3D, x: number, z: number, m: MaterialPalette, animators: AnimatorFn[]): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.72, 1.45), m.walnut);
  stand.position.y = 0.4;
  stand.castShadow = true;
  g.add(stand);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.2, 1.6), m.darkMetal);
  deck.position.y = 0.88;
  deck.rotation.x = 0.24;
  g.add(deck);

  // Dual DAW monitors
  for (const sx of [-0.7, 0.7]) {
    const mon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.56, 0.05), m.darkMetal);
    mon.position.set(sx, 1.46, -0.58);
    g.add(mon);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.04, 0.5),
      new THREE.MeshBasicMaterial({ map: createMonitorTexture('daw-mixer') })
    );
    face.position.z = 0.03;
    mon.add(face);
  }

  // Towering studio speakers flanking console
  for (const sx of [-2.9, 2.9]) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.55, 0.62), m.darkMetal);
    cab.position.set(sx, 1.15, -0.6);
    cab.rotation.y = sx < 0 ? 0.3 : -0.3;
    g.add(cab);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), m.brass);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, 0.22, 0.32);
    cab.add(cone);
  }

  // Animated VU faders
  const bars: THREE.MeshBasicMaterial[] = [];
  for (let i = -9; i <= 9; i++) {
    const bm = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xe8b85c : 0x4ef2b8 });
    bars.push(bm);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.42), bm);
    bar.position.set(i * 0.22, 1.0, 0.05);
    bar.rotation.x = 0.24;
    g.add(bar);
  }
  animators.push((t) => {
    bars.forEach((bm, idx) => {
      const p = 0.55 + 0.45 * Math.sin(t * 7 + idx * 0.8);
      bm.color.setHex(idx % 3 === 0 ? 0xe8b85c : 0x4ef2b8).multiplyScalar(p);
    });
  });

  parent.add(g);
}

export function addFoleyStage(parent: THREE.Object3D, x: number, z: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  // Recessed gravel pit
  const gravel = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.08, 2.2),
    new THREE.MeshStandardMaterial({ map: createGravelPitTexture(), roughness: 0.96 })
  );
  gravel.position.set(-1.1, 0.07, 0.6);
  g.add(gravel);
  const border1 = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 2.35), m.walnut);
  border1.position.set(-1.1, 0.04, 0.6);
  g.add(border1);

  // Wooden plank stomping pit
  const woodPit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 2.2), m.oakFloor);
  woodPit.position.set(1.4, 0.07, 0.6);
  g.add(woodPit);

  // Upright Foley slamming doors
  for (const dx of [-0.6, 0.6]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 0.12), m.walnut);
    door.position.set(dx, 1.0, -1.6);
    g.add(door);
  }

  // Boom mic stand
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.18, 1.8, 8), m.darkMetal);
  stand.position.set(-0.2, 0.9, -0.4);
  g.add(stand);

  // Foley props shelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 2.6), m.walnut);
  shelf.position.set(2.8, 1.05, 0.4);
  g.add(shelf);

  parent.add(g);
}

export function addMobileTestRack(parent: THREE.Object3D, x: number, z: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.85, 0.42), m.darkMetal);
  frame.position.y = 0.92;
  g.add(frame);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.34),
        new THREE.MeshBasicMaterial({ color: (row + col) % 2 === 0 ? 0x5fd4e8 : 0xe879f9 })
      );
      glow.position.set(-0.68 + col * 0.34, 0.38 + row * 0.42, 0.22);
      g.add(glow);
    }
  }
  parent.add(g);
}

export function addLiveOpsVideoWall(parent: THREE.Object3D, x: number, z: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const housing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.1, 0.26), m.darkMetal);
  housing.position.y = 1.95;
  g.add(housing);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 2.8),
    new THREE.MeshBasicMaterial({ map: createLiveOpsVideoWallTexture() })
  );
  screen.position.set(0, 1.95, 0.14);
  g.add(screen);
  parent.add(g);
}

export function addCoffeeBar(parent: THREE.Object3D, x: number, z: number, rotY: number, m: MaterialPalette): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.98, 0.72), m.walnut);
  counter.position.y = 0.49;
  g.add(counter);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 0.8), m.whiteMarble);
  top.position.y = 1.0;
  g.add(top);
  const machine = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.42), m.darkMetal);
  machine.position.set(-0.4, 1.24, 0);
  g.add(machine);
  for (const sx of [-0.9, 0, 0.9]) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.68, 12), m.darkMetal);
    stool.position.set(sx, 0.34, 0.66);
    g.add(stool);
  }
  parent.add(g);
}
