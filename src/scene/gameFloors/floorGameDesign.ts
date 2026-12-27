import * as THREE from 'three';
import {
  addExecutiveDesk,
  addPottedTree,
  addSofaSet,
  addWallSegment,
  type AnimatorFn,
  type MaterialPalette,
} from '../props/FurnitureFactory';
import {
  addRollingWhiteboard,
  addStudioDesk,
  addTrophyCredenza,
} from './gameProps';
import {
  createHoneyOakFloorTexture,
  createPlaqueTexture,
  createStoryPinboardTexture,
  createTerrainTableMapTexture,
} from './gameTextures';

const WALL_H = 3.2;

export function buildFloorGameDesign(
  parent: THREE.Group,
  m: MaterialPalette,
  animators: AnimatorFn[]
): void {
  const oakFloor = new THREE.Mesh(
    new THREE.BoxGeometry(22.4, 0.06, 16.0),
    new THREE.MeshStandardMaterial({ map: createHoneyOakFloorTexture(), roughness: 0.45, metalness: 0.04 })
  );
  oakFloor.position.set(0, 0.03, 0);
  oakFloor.receiveShadow = true;
  parent.add(oakFloor);

  // Back panoramic window + white cutaway perimeter walls
  addWallSegment(parent, 8.2, WALL_H, 0.36, -7.4, -7.9, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 0.36, WALL_H, 10.6, -11.2, -2.6, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.36, WALL_H, 9.6, 11.2, -3.1, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 6.2, WALL_H * 0.42, 0.34, 8.1, 7.6, m.creamWall, m.cutawayCap);

  // Overhead warm wooden pergola louver beams framing rear sunset window
  for (let i = -8; i <= 8; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 2.2), m.walnut);
    beam.position.set(i * 0.85, WALL_H + 0.04, -6.9);
    parent.add(beam);
  }
  const beamGlass = new THREE.Mesh(new THREE.BoxGeometry(15.2, WALL_H, 0.08), m.glass);
  beamGlass.position.set(0, WALL_H * 0.5, -7.9);
  parent.add(beamGlass);

  // 1. Game Director Suite (left wing) with plaque & trophy credenza
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.0),
    new THREE.MeshBasicMaterial({ map: createPlaqueTexture('GAME DIRECTOR', 'CHỈ ĐẠO GAME', true) })
  );
  plaque.position.set(-10.95, 2.05, -2.4);
  plaque.rotation.y = Math.PI / 2;
  parent.add(plaque);
  addTrophyCredenza(parent, -10.55, -2.4, Math.PI / 2, m);
  addExecutiveDesk(parent, -7.8, -1.8, Math.PI / 2, m, 'ceo-dashboard', 0xf0b858);

  // 2. Hero Centerpiece: Interactive 3D Level Table (sculpted island mountains + citadel + glowing ocean)
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(4.1, 4.1, 0.03, 40),
    new THREE.MeshStandardMaterial({ color: 0xbcb5aa, roughness: 0.96 })
  );
  rug.position.set(0.2, 0.06, 0.4);
  parent.add(rug);

  const tblBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.72, 3.8), m.darkMetal);
  tblBase.position.set(0.2, 0.42, 0.4);
  tblBase.castShadow = true;
  parent.add(tblBase);

  const tblRim = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 4.8), m.darkMetal);
  tblRim.position.set(0.2, 0.84, 0.4);
  parent.add(tblRim);

  const rimGlow = new THREE.Mesh(
    new THREE.BoxGeometry(4.86, 0.04, 4.86),
    new THREE.MeshBasicMaterial({ color: 0x4fd8f0 })
  );
  rimGlow.position.set(0.2, 0.78, 0.4);
  parent.add(rimGlow);

  const mapPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.35, 4.35),
    new THREE.MeshBasicMaterial({ map: createTerrainTableMapTexture() })
  );
  mapPlane.rotation.x = -Math.PI / 2;
  mapPlane.position.set(0.2, 0.92, 0.4);
  parent.add(mapPlane);

  // Real 3D miniature islands, mountains & citadel rising from the glowing map table!
  const holoIslands = new THREE.Group();
  holoIslands.position.set(0.2, 0.92, 0.4);
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x4c7c48, roughness: 0.75 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7b756b, roughness: 0.82 });
  [
    [-1.1, -0.9, 0.55, 0.65],
    [-0.7, -0.5, 0.38, 0.42],
    [1.1, 0.9, 0.62, 0.72],
    [0.8, 0.4, 0.35, 0.45],
  ].forEach(([px, pz, r, h]) => {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), px < 0 ? mountainMat : rockMat);
    peak.position.set(px, h * 0.5, pz);
    holoIslands.add(peak);
  });
  // Miniature golden citadel spires
  for (const [cx, cz, ch] of [
    [1.2, -0.7, 0.8],
    [0.95, -0.55, 0.52],
    [1.42, -0.5, 0.56],
  ]) {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, ch, 6), m.brass);
    spire.position.set(cx, ch * 0.5, cz);
    holoIslands.add(spire);
  }
  parent.add(holoIslands);

  // Rotating subtle holographic ring hovering above level table
  const holoRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.025, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0x6be2f5, transparent: true, opacity: 0.62 })
  );
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.set(0.2, 1.45, 0.4);
  parent.add(holoRing);
  animators.push((t) => {
    holoRing.rotation.z = t * 0.35;
    holoRing.position.y = 1.45 + Math.sin(t * 1.8) * 0.05;
  });

  // 8 Leather swivel chairs surrounding the 3D Level Table
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.35;
    const cx = 0.2 + Math.cos(ang) * 3.1;
    const cz = 0.4 + Math.sin(ang) * 3.1;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), m.camelLeather);
    seat.position.set(cx, 0.52, cz);
    parent.add(seat);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.48, 8), m.darkMetal);
    leg.position.set(cx, 0.26, cz);
    parent.add(leg);
  }

  // 3. Systems & Economy Balancing (rear left arc under pergola)
  addStudioDesk(parent, -4.6, -5.6, 0.25, m, { monitors: ['excel-balance', 'world-map', 'excel-balance'], accentHex: 0xf0b858 });
  addStudioDesk(parent, -1.8, -6.1, 0.05, m, { monitors: ['world-map', 'excel-balance', 'ide-code'], accentHex: 0xf0b858 });

  // 4. Level & World Design Hub (rear right arc)
  addStudioDesk(parent, 2.2, -6.1, -0.05, m, { monitors: ['world-map', 'excel-balance', 'world-map'], accentHex: 0x5fd4e8 });
  addStudioDesk(parent, 5.2, -5.5, -0.28, m, { monitors: ['world-map', 'ide-code', 'world-map'], accentHex: 0x5fd4e8 });

  // 5. Narrative & Storytelling Pod (right wing pinboard wall + armchairs)
  const pinboard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.4),
    new THREE.MeshBasicMaterial({ map: createStoryPinboardTexture() })
  );
  pinboard.position.set(10.95, 1.75, -0.5);
  pinboard.rotation.y = -Math.PI / 2;
  parent.add(pinboard);
  addSofaSet(parent, 8.2, -0.4, -Math.PI / 2, m);

  // 6. Front Brainstorming Lounge, diorama table & twin rolling whiteboards
  const dioTable = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.78, 1.9), m.walnut);
  dioTable.position.set(-3.2, 0.42, 4.6);
  parent.add(dioTable);
  const dioMap = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1.6),
    new THREE.MeshBasicMaterial({ map: createTerrainTableMapTexture() })
  );
  dioMap.rotation.x = -Math.PI / 2;
  dioMap.position.set(-3.2, 0.84, 4.6);
  parent.add(dioMap);
  const miniPeak = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.55, 6), mountainMat);
  miniPeak.position.set(-3.6, 1.1, 4.4);
  parent.add(miniPeak);

  addRollingWhiteboard(parent, 3.6, 4.4, -0.4, 'uml', m);
  addRollingWhiteboard(parent, 5.4, 4.2, -0.75, 'brainstorm', m);
  addStudioDesk(parent, 1.4, 5.8, Math.PI, m, { monitors: ['world-map', 'excel-balance'], accentHex: 0xf0b858 });

  // Front-left outdoor sunset terrace deck & wooden sofas
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 4.8), m.travertine);
  terrace.position.set(-7.6, 0.05, 5.6);
  parent.add(terrace);
  addSofaSet(parent, -7.8, 5.6, Math.PI * 0.5, m);
  addPottedTree(parent, -10.2, 7.0, 1.0);
  addPottedTree(parent, -4.8, 7.0, 0.9);
  addPottedTree(parent, 10.2, 6.2, 0.95);
  addPottedTree(parent, -10.0, -6.2, 1.0);
}
