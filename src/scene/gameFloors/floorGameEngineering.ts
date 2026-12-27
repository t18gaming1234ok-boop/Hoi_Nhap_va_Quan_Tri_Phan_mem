import * as THREE from 'three';
import {
  addGlassDivider,
  addLongConferenceTable,
  addPottedTree,
  addServerRackRow,
  addWallSegment,
  type AnimatorFn,
  type MaterialPalette,
} from '../props/FurnitureFactory';
import { addCoffeeBar, addRollingWhiteboard, addStudioDesk } from './gameProps';
import { createDarkConcreteFloorTexture } from './gameTextures';

const WALL_H = 3.2;

export function buildFloorGameEngineering(
  parent: THREE.Group,
  m: MaterialPalette,
  animators: AnimatorFn[]
): void {
  const floorMat = new THREE.MeshStandardMaterial({
    map: createDarkConcreteFloorTexture(),
    color: 0x9aa4b2,
    roughness: 0.72,
    metalness: 0.1,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.06, 16.0), floorMat);
  floor.position.set(0, 0.03, 0);
  floor.receiveShadow = true;
  parent.add(floor);

  addWallSegment(parent, 22.4, WALL_H, 0.34, 0, -7.9, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 0.34, WALL_H, 10.2, 11.2, -2.8, m.creamWall, m.cutawayCap);

  // Rear panoramic city windows + overhead aluminum cable ladder tray
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, WALL_H, 12.6), m.glass);
  winGlass.position.set(-11.2, WALL_H * 0.5, -1.5);
  parent.add(winGlass);
  const trayMat = new THREE.MeshStandardMaterial({ color: 0xb0bcc8, metalness: 0.8, roughness: 0.3 });
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 16.0), trayMat);
  tray.position.set(-10.0, WALL_H - 0.15, 0);
  parent.add(tray);

  // 1. Gameplay Programming Pods (dense organized white-surface triple-monitor rows)
  const podCoords: Array<[number, number, number]> = [
    [-7.4, -3.2, 0], [-4.6, -3.2, 0],
    [-7.4, 0.2, Math.PI], [-4.6, 0.2, Math.PI],
  ];
  for (const [px, pz, ry] of podCoords) {
    addStudioDesk(parent, px, pz, ry, m, {
      topMat: m.whiteMarble,
      monitors: ['ide-code', 'ide-code', 'ide-code'],
      accentHex: 0x5aaeff,
    });
  }

  // Low central technical bookshelf spine
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.35, 0.55), m.walnut);
  shelf.position.set(-5.8, 0.72, -1.5);
  parent.add(shelf);

  // 2. Graphics & Rendering Lab (front-left)
  addStudioDesk(parent, -7.2, 4.4, 0, m, {
    topMat: m.whiteMarble,
    monitors: ['cinematics-grade', 'ide-code', 'cinematics-grade'],
    accentHex: 0x4fd8f0,
  });
  addStudioDesk(parent, -4.4, 4.4, 0, m, {
    topMat: m.whiteMarble,
    monitors: ['ide-code', 'cinematics-grade'],
    accentHex: 0x4fd8f0,
  });

  // 3. Netcode & Multiplayer Pod (front-center)
  addStudioDesk(parent, -0.2, 4.8, 0, m, {
    topMat: m.whiteMarble,
    monitors: ['ide-code', 'excel-balance', 'ide-code'],
    accentHex: 0x5aaeff,
  });

  // 4. AI & Physics Engineering (front-right U-pod)
  addStudioDesk(parent, 4.4, 2.6, Math.PI, m, {
    topMat: m.whiteMarble,
    monitors: ['ide-code', 'rig-skeleton', 'ide-code'],
    accentHex: 0x5fd4e8,
  });
  addStudioDesk(parent, 6.2, 5.2, Math.PI * 0.5, m, {
    topMat: m.whiteMarble,
    monitors: ['anim-curves', 'ide-code'],
    accentHex: 0x5fd4e8,
  });

  // 5. Dev Tools Espresso Coffee Bar + Glass Code Review & Scrum Hub (rear center)
  addCoffeeBar(parent, -2.0, -6.5, 0, m);

  addGlassDivider(parent, 6.0, WALL_H, 0.1, 2.6, -2.6, m);
  addGlassDivider(parent, 0.1, WALL_H, 5.2, -0.4, -5.2, m);
  addGlassDivider(parent, 0.1, WALL_H, 5.2, 5.6, -5.2, m);
  addLongConferenceTable(parent, 2.6, -5.2, 3.2, m, m.whiteMarble, 0x5aaeff, 2);
  addRollingWhiteboard(parent, 2.6, -7.2, 0, 'uml', m);

  // 6. Glass-walled Game Build Farm & Netcode Server Room (far right)
  addGlassDivider(parent, 5.0, WALL_H, 0.12, 8.6, -0.2, m);
  addGlassDivider(parent, 0.12, WALL_H, 7.6, 6.1, -4.0, m);
  addServerRackRow(parent, 7.4, -6.2, 3, 1, m, 0x5aaeff, 0x5fd4e8, animators);
  addServerRackRow(parent, 9.8, -6.2, 3, -1, m, 0x5aaeff, 0x5fd4e8, animators);

  addPottedTree(parent, -10.2, 6.4, 0.9);
  addPottedTree(parent, 10.2, 6.4, 0.9);
}
