import * as THREE from 'three';
import {
  addGlassDivider,
  addPottedTree,
  addWallSegment,
  type AnimatorFn,
  type MaterialPalette,
} from '../props/FurnitureFactory';
import {
  addFoleyStage,
  addSSLConsole,
  addStudioDesk,
} from './gameProps';
import { createAcousticFacetedTexture, createMonitorTexture } from './gameTextures';

const WALL_H = 3.2;

export function buildFloorAudioSound(
  parent: THREE.Group,
  m: MaterialPalette,
  animators: AnimatorFn[]
): void {
  const floor = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.06, 16.0), m.oakFloor);
  floor.position.set(0, 0.03, 0);
  floor.receiveShadow = true;
  parent.add(floor);

  // Sculptural acoustic faceted tile walls alternating with walnut wood slats!
  const acousticTileMat = new THREE.MeshStandardMaterial({
    map: createAcousticFacetedTexture(),
    roughness: 0.78,
    metalness: 0.05,
  });
  addWallSegment(parent, 13.0, WALL_H, 0.34, -4.6, -7.9, acousticTileMat, m.cutawayCap);
  addWallSegment(parent, 9.6, WALL_H, 0.34, 6.4, -7.9, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.34, WALL_H, 10.6, 11.2, -2.6, acousticTileMat, m.cutawayCap);
  addWallSegment(parent, 0.34, WALL_H, 10.2, -11.2, -2.8, m.walnut, m.cutawayCap);

  // Plush plum-charcoal acoustic carpets
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x3f3038, roughness: 0.96 });
  const rug1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.03, 5.4), carpetMat);
  rug1.position.set(-1.4, 0.065, -3.6);
  parent.add(rug1);
  const rug2 = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.03, 4.2), carpetMat);
  rug2.position.set(-0.4, 0.065, 3.8);
  parent.add(rug2);

  // 1. Main Audio Mixing & 3D Spatial Sound (Hero SSL console + towering monitors + wall waveform)
  addSSLConsole(parent, -1.4, -4.0, m, animators);
  const wallWave = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.8),
    new THREE.MeshBasicMaterial({ map: createMonitorTexture('daw-mixer') })
  );
  wallWave.position.set(-1.4, 2.05, -7.65);
  parent.add(wallWave);

  // 2. Audio Director & Composer Suite (far-left glass room with piano + dual synths!)
  addGlassDivider(parent, 0.12, WALL_H, 8.2, -5.8, -1.2, m);
  // Black digital grand piano
  const piano = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 2.2), m.darkMetal);
  piano.position.set(-9.2, 0.48, 2.6);
  parent.add(piano);
  const keys = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 0.32), new THREE.MeshStandardMaterial({ color: 0xf4f1ea }));
  keys.position.set(-8.5, 0.78, 2.6);
  parent.add(keys);
  // Stacked synth keyboard stands
  const synthStand = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 0.5), m.darkMetal);
  synthStand.position.set(-7.6, 0.52, -0.4);
  parent.add(synthStand);
  const synthKeys = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.35), m.brass);
  synthKeys.position.set(-7.6, 1.05, -0.4);
  parent.add(synthKeys);
  addStudioDesk(parent, -8.8, -3.8, Math.PI * 0.5, m, { monitors: ['daw-mixer', 'daw-mixer'], accentHex: 0xd9965b });

  // 3. Corner Double-Glass Sound-Isolated Vocal Booth (rear right)
  addGlassDivider(parent, 5.2, WALL_H, 0.12, 6.6, -1.8, m);
  addGlassDivider(parent, 0.12, WALL_H, 5.8, 4.0, -4.7, m);
  for (const [mx, mz] of [[6.0, -4.6], [7.4, -4.0]]) {
    const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.18, 1.5, 8), m.darkMetal);
    mic.position.set(mx, 0.78, mz);
    parent.add(mic);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12), m.brass);
    cap.position.set(mx, 1.56, mz);
    parent.add(cap);
  }
  const onAir = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.24, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xff4d4d })
  );
  onAir.position.set(6.6, 2.8, -1.72);
  parent.add(onAir);

  // 4. Authentic Foley Sound Effects Stage (mid-right gravel & wood pits, slamming doors, props rack)
  addFoleyStage(parent, 7.2, 1.8, m);

  // 5. SFX Design & Editing Pods (front left)
  addStudioDesk(parent, -2.8, 3.8, Math.PI, m, { monitors: ['daw-mixer', 'daw-mixer'], accentHex: 0xd9965b });

  // 6. Acoustic Testing & Listening Room (front center-right)
  addStudioDesk(parent, 2.2, 3.6, Math.PI, m, { monitors: ['daw-mixer', 'anim-curves'], accentHex: 0xe8b85c });

  addPottedTree(parent, -9.8, 5.8, 0.95);
  addPottedTree(parent, 3.2, -6.2, 0.9);
  addPottedTree(parent, 9.8, 5.6, 0.9);
}
