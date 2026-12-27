import * as THREE from 'three';
import {
  addGlassDivider,
  addPottedTree,
  addWallSegment,
  type AnimatorFn,
  type MaterialPalette,
} from '../props/FurnitureFactory';
import { addStudioDesk } from './gameProps';
import { createDarkConcreteFloorTexture, createVRGridFloorTexture } from './gameTextures';

const WALL_H = 3.2;

export function buildFloorAnimationVfx(
  parent: THREE.Group,
  m: MaterialPalette,
  animators: AnimatorFn[]
): void {
  const concreteFloor = new THREE.Mesh(
    new THREE.BoxGeometry(22.4, 0.06, 16.0),
    new THREE.MeshStandardMaterial({ map: createDarkConcreteFloorTexture(), roughness: 0.72, metalness: 0.14 })
  );
  concreteFloor.position.set(0, 0.03, 0);
  concreteFloor.receiveShadow = true;
  parent.add(concreteFloor);

  // Sleek dark architectural cutaway walls
  addWallSegment(parent, 22.4, WALL_H, 0.34, 0, -7.9, m.darkMetal, m.cutawayCap);
  addWallSegment(parent, 0.34, WALL_H, 10.2, 11.2, -2.8, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.34, WALL_H, 4.4, -11.2, -5.6, m.walnut, m.cutawayCap);

  // Subtle glowing emerald LED guide lines inlaid in concrete floor
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x4ef2b8 });
  const guide1 = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.03, 0.08), ledMat);
  guide1.position.set(-4.6, 0.075, 6.2);
  parent.add(guide1);
  const guide2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 6.2), ledMat);
  guide2.position.set(-9.6, 0.075, 3.1);
  parent.add(guide2);

  // 1. GIANT GLASS-WALLED MOCAP STUDIO (rear center)
  addGlassDivider(parent, 11.2, WALL_H, 0.12, -0.4, -0.4, m);
  addGlassDivider(parent, 0.12, WALL_H, 7.5, -6.0, -4.1, m);
  addGlassDivider(parent, 0.12, WALL_H, 7.5, 5.2, -4.1, m);

  // Huge luminous chroma-green cyclorama wall inside MoCap stage!
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x2fd96c,
    emissive: 0x1ea34c,
    emissiveIntensity: 0.52,
    roughness: 0.72,
  });
  const greenWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.0, 0.14), greenMat);
  greenWall.position.set(0.8, 1.5, -7.55);
  parent.add(greenWall);
  const greenFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 3.2), greenMat);
  greenFloor.position.set(0.8, 0.08, -6.0);
  parent.add(greenFloor);

  // Overhead silver aluminum box-truss rig grid + IR optical cameras
  const trussMat = new THREE.MeshStandardMaterial({ color: 0xb0bac4, metalness: 0.85, roughness: 0.25 });
  for (const tz of [-6.4, -4.2, -2.0]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.22, 0.22), trussMat);
    beam.position.set(-0.4, WALL_H + 0.1, tz);
    parent.add(beam);
  }
  for (const tx of [-4.8, -1.6, 1.6, 4.4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 6.8), trussMat);
    beam.position.set(tx, WALL_H + 0.1, -4.2);
    parent.add(beam);
  }
  // Tiny IR cameras hanging off truss corners
  for (const [cx, cz] of [
    [-4.8, -6.4], [-1.6, -6.4], [1.6, -6.4], [4.4, -6.4],
    [-4.8, -2.0], [-1.6, -2.0], [1.6, -2.0], [4.4, -2.0],
  ]) {
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.26), m.darkMetal);
    cam.position.set(cx, WALL_H - 0.16, cz);
    parent.add(cam);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0x4ef2b8 }));
    lens.position.set(cx, WALL_H - 0.16, cz + 0.14);
    parent.add(lens);
  }

  // MoCap operator desk inside right edge of glass box
  addStudioDesk(parent, 3.6, -2.6, Math.PI, m, {
    topMat: m.whiteMarble,
    monitors: ['rig-skeleton', 'anim-curves'],
    accentHex: 0x4ef2b8,
  });

  // 2. Character Rigging Pod (front-left)
  addStudioDesk(parent, -8.2, 0.8, 0, m, { topMat: m.whiteMarble, monitors: ['rig-skeleton', 'anim-curves'], accentHex: 0x4ef2b8 });
  addStudioDesk(parent, -5.6, 0.8, 0, m, { topMat: m.whiteMarble, monitors: ['rig-skeleton', 'rig-skeleton'], accentHex: 0x4ef2b8 });

  // 3. 3D Character Animation (parallel row)
  addStudioDesk(parent, -6.8, 4.2, 0, m, { topMat: m.whiteMarble, monitors: ['anim-curves', 'rig-skeleton', 'anim-curves'], accentHex: 0x4ef2b8 });
  addStudioDesk(parent, -3.6, 4.2, 0, m, { topMat: m.whiteMarble, monitors: ['anim-curves', 'anim-curves'], accentHex: 0x4ef2b8 });

  // 4. Motion Analysis Station (front center checkered mat)
  const matPad = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.04, 2.8),
    new THREE.MeshStandardMaterial({ map: createVRGridFloorTexture(), roughness: 0.78 })
  );
  matPad.position.set(0.8, 0.08, 5.2);
  parent.add(matPad);

  // 5. Skill VFX & Particle Lab (front right with fiery & lightning particle monitors + glowing sparks!)
  addStudioDesk(parent, 5.6, 2.6, Math.PI, m, { monitors: ['vfx-fire', 'vfx-lightning', 'vfx-fire'], accentHex: 0xff7b24 });
  addStudioDesk(parent, 6.4, 5.4, Math.PI, m, { monitors: ['vfx-lightning', 'vfx-fire'], accentHex: 0x5fd4e8 });

  const vfxOrb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.42, 1),
    new THREE.MeshBasicMaterial({ color: 0xff8a24, wireframe: true, transparent: true, opacity: 0.78 })
  );
  vfxOrb.position.set(8.8, 1.5, 4.0);
  parent.add(vfxOrb);
  animators.push((t) => {
    vfxOrb.rotation.y = t * 1.4;
    vfxOrb.rotation.x = t * 0.9;
  });

  // 6. Cinematics & Cutscene Suite (rear right curved 5-monitor color-grading console!)
  addStudioDesk(parent, 8.2, -2.2, Math.PI * 0.5, m, {
    width: 3.4,
    monitors: ['cinematics-grade', 'vfx-fire', 'cinematics-grade'],
    accentHex: 0x5fd4e8,
  });
  const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 0.08), new THREE.MeshBasicMaterial({ color: 0x5fd4e8 }));
  ledBar.position.set(10.8, 1.6, -4.6);
  parent.add(ledBar);

  addPottedTree(parent, -10.2, 6.6, 0.95);
  addPottedTree(parent, 10.2, 6.6, 0.9);
  addPottedTree(parent, 10.0, 0.6, 0.9);
}
