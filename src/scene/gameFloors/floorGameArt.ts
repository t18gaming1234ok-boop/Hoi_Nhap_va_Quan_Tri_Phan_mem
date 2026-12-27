import * as THREE from 'three';
import {
  addGlassDivider,
  addPottedTree,
  addWallSegment,
  type AnimatorFn,
  type MaterialPalette,
} from '../props/FurnitureFactory';
import {
  addArmoredStatue,
  addFigurineCase,
  addResinPrinter,
  addStudioDesk,
} from './gameProps';
import {
  createBrickGalleryTexture,
  createConceptArtGalleryTexture,
  createHoneyOakFloorTexture,
  createPlaqueTexture,
} from './gameTextures';

const WALL_H = 3.2;

export function buildFloorGameArt(
  parent: THREE.Group,
  m: MaterialPalette,
  _animators: AnimatorFn[]
): void {
  const oakFloor = new THREE.Mesh(
    new THREE.BoxGeometry(22.4, 0.06, 16.0),
    new THREE.MeshStandardMaterial({ map: createHoneyOakFloorTexture(), roughness: 0.44, metalness: 0.04 })
  );
  oakFloor.position.set(0, 0.03, 0);
  oakFloor.receiveShadow = true;
  parent.add(oakFloor);

  // Exposed brick gallery walls along right wing
  const brickMat = new THREE.MeshStandardMaterial({ map: createBrickGalleryTexture(), roughness: 0.85, metalness: 0.04 });
  addWallSegment(parent, 11.4, WALL_H, 0.36, -5.6, -7.9, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 11.6, WALL_H, 0.36, 5.6, -7.9, brickMat, m.cutawayCap);
  addWallSegment(parent, 0.36, WALL_H, 10.6, 11.2, -2.6, brickMat, m.cutawayCap);
  addWallSegment(parent, 0.36, WALL_H, 4.2, -11.2, 5.6, m.creamWall, m.cutawayCap);

  // Left bright coastal black-mullion windows
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, WALL_H, 12.2), m.glass);
  winGlass.position.set(-11.2, WALL_H * 0.5, -1.6);
  parent.add(winGlass);
  for (let z = -7.6; z <= 4.4; z += 2.0) {
    const mul = new THREE.Mesh(new THREE.BoxGeometry(0.16, WALL_H, 0.14), m.darkMetal);
    mul.position.set(-11.2, WALL_H * 0.5, z);
    parent.add(mul);
  }

  // 1. Elevated 2-Step Glass Art Director Suite (rear center-left)
  const plat = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.42, 4.8), m.oakFloor);
  plat.position.set(1.6, 0.21, -5.6);
  plat.receiveShadow = true;
  parent.add(plat);
  addGlassDivider(parent, 6.8, WALL_H, 0.1, 1.6, -3.2, m);
  addGlassDivider(parent, 0.1, WALL_H, 4.8, -1.8, -5.6, m);

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.9),
    new THREE.MeshBasicMaterial({ map: createPlaqueTexture('ART DIRECTOR', 'CHỈ ĐẠO MỸ THUẬT', false) })
  );
  plaque.position.set(3.4, 2.35, -7.65);
  parent.add(plaque);

  addStudioDesk(parent, 1.6, -5.6, 0, m, {
    topMat: m.whiteMarble,
    width: 3.4,
    yOffset: 0.42,
    monitors: ['world-map', 'cinematics-grade', 'world-map'],
    accentHex: 0xf2a663,
  });

  // 2. Concept Art & Illustration Brick Gallery (rear right)
  const art1 = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 2.2),
    new THREE.MeshBasicMaterial({ map: createConceptArtGalleryTexture(0) })
  );
  art1.position.set(8.2, 2.0, -7.66);
  parent.add(art1);
  const art2 = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 2.2),
    new THREE.MeshBasicMaterial({ map: createConceptArtGalleryTexture(1) })
  );
  art2.position.set(10.95, 2.0, -3.2);
  art2.rotation.y = -Math.PI / 2;
  parent.add(art2);

  addStudioDesk(parent, 8.2, -5.2, Math.PI, m, { width: 2.6, monitors: ['world-map', 'cinematics-grade'], hasTablet: true });
  addStudioDesk(parent, 8.2, -1.8, Math.PI * 0.5, m, { width: 2.4, monitors: ['world-map', 'ide-code'], hasTablet: true });

  // 3. 3D Character Modeling Islands + 2 Standing Armored Knight Statues (left wing)
  addArmoredStatue(parent, -9.8, -4.4, 0.6, m);
  addArmoredStatue(parent, -9.8, -2.2, 0.45, m);

  for (let i = 0; i < 3; i++) {
    addStudioDesk(parent, -7.6 + i * 2.4, -1.2, 0, m, {
      monitors: ['rig-skeleton', 'world-map'],
      hasTablet: true,
      accentHex: 0xf2a663,
    });
    addStudioDesk(parent, -7.6 + i * 2.4, 1.8, Math.PI, m, {
      monitors: ['world-map', 'rig-skeleton'],
      hasTablet: true,
      accentHex: 0xf2a663,
    });
  }

  // 4. Maquette & Figurine Gallery (front center glass vitrines + orange resin 3D printer!)
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 3.8), m.walnut);
  cabinet.position.set(3.8, 1.1, -1.8);
  parent.add(cabinet);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.9, 3.4), m.glass);
  cabGlass.position.set(3.8, 1.2, -1.8);
  parent.add(cabGlass);

  addFigurineCase(parent, -3.4, 4.6, 0xf2a663, m);
  addFigurineCase(parent, -1.8, 4.8, 0x5fd4e8, m);
  addFigurineCase(parent, -0.2, 4.6, 0xe8b85c, m);
  addFigurineCase(parent, 1.4, 4.8, 0xa8e6cf, m);
  addResinPrinter(parent, -1.0, 6.2, m);

  // 5. Technical Art & Shaders (mid-right)
  addStudioDesk(parent, 6.8, 1.8, -Math.PI * 0.5, m, { monitors: ['ide-code', 'cinematics-grade'], accentHex: 0x5fd4e8 });
  addStudioDesk(parent, 6.8, 3.6, -Math.PI * 0.5, m, { monitors: ['cinematics-grade', 'ide-code'], accentHex: 0x5fd4e8 });

  // 6. Game UI & HUD Design (front right)
  addStudioDesk(parent, 5.8, 5.6, Math.PI, m, { monitors: ['world-map', 'excel-balance'], accentHex: 0xf2a663 });

  addPottedTree(parent, -10.0, 6.6, 1.0);
  addPottedTree(parent, 10.0, 6.6, 0.95);
  addPottedTree(parent, -2.6, -6.2, 0.9);
}
