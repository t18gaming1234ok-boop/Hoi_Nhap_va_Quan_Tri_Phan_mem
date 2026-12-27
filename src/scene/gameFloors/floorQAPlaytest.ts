import * as THREE from 'three';
import {
  addPottedTree,
  addSofaSet,
  addWallSegment,
  type AnimatorFn,
  type MaterialPalette,
} from '../props/FurnitureFactory';
import {
  addBeanbag,
  addCoffeeBar,
  addMobileTestRack,
  addStudioDesk,
} from './gameProps';
import {
  createBugTrackerWallTexture,
  createHoneyOakFloorTexture,
  createMonitorTexture,
  createNeonSignTexture,
  createVRGridFloorTexture,
} from './gameTextures';

const WALL_H = 3.2;

export function buildFloorQAPlaytest(
  parent: THREE.Group,
  m: MaterialPalette,
  _animators: AnimatorFn[]
): void {
  const oakFloor = new THREE.Mesh(
    new THREE.BoxGeometry(22.4, 0.06, 16.0),
    new THREE.MeshStandardMaterial({ map: createHoneyOakFloorTexture(), roughness: 0.45, metalness: 0.04 })
  );
  oakFloor.position.set(0, 0.03, 0);
  oakFloor.receiveShadow = true;
  parent.add(oakFloor);

  addWallSegment(parent, 22.4, WALL_H, 0.34, 0, -7.9, m.darkMetal, m.cutawayCap);
  addWallSegment(parent, 0.34, WALL_H, 10.6, 11.2, -2.6, m.creamWall, m.cutawayCap);

  // 1. QA Testing Workstations (two clean left rows along sunset window)
  for (let i = 0; i < 3; i++) {
    addStudioDesk(parent, -8.8, -3.2 + i * 3.0, Math.PI * 0.5, m, {
      topMat: m.whiteMarble,
      monitors: ['ide-code', 'console-game-1'],
      accentHex: 0x5fd4e8,
    });
    addStudioDesk(parent, -5.8, -2.2 + i * 3.0, Math.PI * 0.5, m, {
      topMat: m.whiteMarble,
      monitors: ['console-game-2', 'excel-balance'],
      accentHex: 0xe879f9,
    });
  }

  // 2. Multi-Platform Console Playtest Lounge (back center: dual RGB-backlit TVs, sofas, colorful beanbags & PLAYTEST neon sign!)
  for (const [tx, monKind, glowHex] of [
    [-2.8, 'console-game-1', 0xe879f9],
    [1.4, 'console-game-2', 0x5fd4e8],
  ] as const) {
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.85, 0.1),
      new THREE.MeshBasicMaterial({ color: glowHex })
    );
    glow.position.set(tx, 1.78, -7.65);
    parent.add(glow);

    const tv = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 1.62),
      new THREE.MeshBasicMaterial({ map: createMonitorTexture(monKind) })
    );
    tv.position.set(tx, 1.78, -7.58);
    parent.add(tv);

    const consoleRack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 0.56), m.walnut);
    consoleRack.position.set(tx, 0.28, -7.1);
    parent.add(consoleRack);
  }

  // Cozy sofas + vibrant yellow, blue & red beanbags!
  addSofaSet(parent, -1.0, -3.6, 0, m);
  addBeanbag(parent, -3.6, -4.0, 0xf2c94c); // yellow
  addBeanbag(parent, 1.6, -4.2, 0x3b82f6);  // blue
  addBeanbag(parent, 0.2, -5.0, 0xef4444);  // red

  // Glowing pink/magenta neon PLAYTEST sign + snack bar!
  const neon = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.65),
    new THREE.MeshBasicMaterial({ map: createNeonSignTexture('PLAYTEST') })
  );
  neon.position.set(4.8, 2.3, -7.65);
  parent.add(neon);
  addCoffeeBar(parent, 4.6, -6.2, 0, m);

  // 3. Mobile Device Testing Farm (front-center-left metal rack with 20 glowing screens!)
  addMobileTestRack(parent, -3.0, 5.2, m);
  const devTable = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 1.0), m.whiteMarble);
  devTable.position.set(-0.2, 0.42, 6.2);
  parent.add(devTable);
  for (let i = -2; i <= 2; i++) {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.44),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x5fd4e8 : 0xf0b858 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(-0.2 + i * 0.46, 0.85, 6.2);
    parent.add(pad);
  }

  // 4. VR/AR Immersive Playtest Zone (padded low-wall gridded arena + 4 corner tracking tripods!)
  const vrFloor = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.08, 4.8),
    new THREE.MeshStandardMaterial({ map: createVRGridFloorTexture(), roughness: 0.82 })
  );
  vrFloor.position.set(3.4, 0.07, 3.2);
  parent.add(vrFloor);

  // Padded low bumper perimeter walls
  const padMat = new THREE.MeshStandardMaterial({ color: 0x8e96a0, roughness: 0.85 });
  const padTop = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.9, 0.24), padMat);
  padTop.position.set(3.4, 0.45, 0.8);
  parent.add(padTop);
  const padBot = padTop.clone();
  padBot.position.z = 5.6;
  parent.add(padBot);
  const padRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.9, 5.0), padMat);
  padRight.position.set(6.4, 0.45, 3.2);
  parent.add(padRight);

  // 4 corner VR lighthouse tracking tripods
  for (const [tx, tz] of [
    [0.8, 1.1], [6.0, 1.1], [0.8, 5.3], [6.0, 5.3],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.14, 1.9, 8), m.darkMetal);
    pole.position.set(tx, 0.95, tz);
    parent.add(pole);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    sensor.position.set(tx, 1.92, tz);
    parent.add(sensor);
  }

  // 5. Elevated 2-Step Observation Platform + Giant Bug Tracking Wall & 5-monitor Coordinator Desk (far right)
  const platform = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.42, 7.6), m.travertine);
  platform.position.set(8.6, 0.21, -0.4);
  parent.add(platform);

  const bugWall = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 2.4),
    new THREE.MeshBasicMaterial({ map: createBugTrackerWallTexture() })
  );
  bugWall.position.set(10.95, 2.0, -2.0);
  bugWall.rotation.y = -Math.PI / 2;
  parent.add(bugWall);

  addStudioDesk(parent, 8.2, -0.2, Math.PI * 0.5, m, {
    topMat: m.whiteMarble,
    width: 3.4,
    yOffset: 0.42,
    monitors: ['ide-code', 'excel-balance', 'anim-curves'],
    accentHex: 0xe879f9,
  });

  addPottedTree(parent, -10.2, 6.4, 0.95);
  addPottedTree(parent, 10.2, 6.2, 0.9);
  addPottedTree(parent, 6.6, -6.2, 0.9);
}
