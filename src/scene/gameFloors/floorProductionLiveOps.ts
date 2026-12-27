import * as THREE from 'three';
import {
  addExecutiveDesk,
  addGlassDivider,
  addLongConferenceTable,
  addPottedTree,
  addSofaSet,
  addWallSegment,
  type AnimatorFn,
  type MaterialPalette,
} from '../props/FurnitureFactory';
import {
  addLiveOpsVideoWall,
  addRollingWhiteboard,
  addStudioDesk,
  addTrophyCredenza,
} from './gameProps';
import { createWorldClocksTexture } from './gameTextures';

const WALL_H = 3.2;

export function buildFloorProductionLiveOps(
  parent: THREE.Group,
  m: MaterialPalette,
  _animators: AnimatorFn[]
): void {
  const floor = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.06, 16.0), m.oakFloor);
  floor.position.set(0, 0.03, 0);
  floor.receiveShadow = true;
  parent.add(floor);

  addWallSegment(parent, 22.4, WALL_H, 0.34, 0, -7.9, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.34, WALL_H, 10.6, 11.2, -2.6, m.creamWall, m.cutawayCap);

  // Dark charcoal conference rug in War Room center
  const warRug = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.03, 8.6),
    new THREE.MeshStandardMaterial({ color: 0x262a32, roughness: 0.95 })
  );
  warRug.position.set(0.8, 0.065, -0.8);
  parent.add(warRug);

  // 1. LiveOps Analytics War Room (Giant 6-panel Video Wall + 10-seat Walnut Conference Table + Gantt Easel!)
  addLiveOpsVideoWall(parent, 1.0, -5.2, m);
  addLongConferenceTable(parent, 0.8, -0.6, 6.2, m, m.walnut, 0x63b8ff, 5);
  addRollingWhiteboard(parent, -2.6, 2.2, 0.55, 'gantt', m);

  // 2. Executive Game Producer Glass Corner Office (far left)
  addGlassDivider(parent, 5.4, WALL_H, 0.12, -8.4, -1.8, m);
  addGlassDivider(parent, 0.12, WALL_H, 7.2, -5.7, 1.8, m);
  addExecutiveDesk(parent, -8.2, 0.8, Math.PI * 0.5, m, 'ceo-dashboard', 0xe8b85c);
  addTrophyCredenza(parent, -10.4, 0.8, Math.PI * 0.5, m);

  // 3. Project Management & Scrum Hub (back-left + 4 World Time-Zone Clocks wall!)
  const clocks = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.2),
    new THREE.MeshBasicMaterial({ map: createWorldClocksTexture() })
  );
  clocks.position.set(-5.2, 2.35, -7.65);
  parent.add(clocks);
  addStudioDesk(parent, -6.2, -5.0, 0, m, { monitors: ['excel-balance', 'world-map'], accentHex: 0x63b8ff });
  addStudioDesk(parent, -3.4, -5.0, 0, m, { monitors: ['ide-code', 'excel-balance'], accentHex: 0x63b8ff });
  addRollingWhiteboard(parent, -3.6, -2.8, 0.25, 'scrum', m);

  // 4. Milestone & Release Planning Corner Lounge (back-right)
  addSofaSet(parent, 8.2, -2.6, -Math.PI / 2, m);
  addRollingWhiteboard(parent, 8.6, -5.8, -0.3, 'scrum', m);

  // 5. Community & Player Feedback Station (front-right)
  addStudioDesk(parent, 6.4, 2.6, Math.PI, m, { monitors: ['community-chat', 'excel-balance'], accentHex: 0x63b8ff });
  addStudioDesk(parent, 8.8, 2.6, Math.PI, m, { monitors: ['community-chat', 'store-release'], accentHex: 0x63b8ff });

  // 6. Global Release & Store Dashboards (front-center-right)
  addStudioDesk(parent, 1.8, 5.6, Math.PI, m, { monitors: ['store-release', 'excel-balance', 'store-release'], accentHex: 0xe8b85c });

  addPottedTree(parent, -10.2, 6.4, 0.95);
  addPottedTree(parent, 10.2, 6.4, 0.9);
  addPottedTree(parent, 10.2, -6.2, 0.9);
}
