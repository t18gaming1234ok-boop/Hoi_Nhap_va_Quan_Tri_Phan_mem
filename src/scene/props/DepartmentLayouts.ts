import * as THREE from 'three';
import {
  addAudioMixerConsole,
  addBookshelfWall,
  addCurvedDevCluster,
  addExecutiveDesk,
  addFloorLamp,
  addGlassDivider,
  addHoloPedestal,
  addInteractiveKiosk,
  addLongConferenceTable,
  addPottedTree,
  addServerRackRow,
  addSkyGardenBar,
  addSofaSet,
  addWallScreen,
  addWallSegment,
  type AnimatorFn,
  type MaterialPalette,
} from './FurnitureFactory';

const WALL_H = 3.22;

function addFloorPlane(
  parent: THREE.Object3D,
  w: number,
  d: number,
  x: number,
  z: number,
  mat: THREE.Material
): void {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), mat);
  m.position.set(x, 0.03, z);
  m.receiveShadow = true;
  parent.add(m);
}

function addTerraceLoungers(parent: THREE.Object3D, m: MaterialPalette): void {
  for (const sx of [-7.8, -5.2, 5.4, 7.9]) {
    const bed = new THREE.Group();
    bed.position.set(sx, 0.07, 6.32);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.72), m.walnut);
    frame.position.y = 0.08;
    bed.add(frame);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 0.64), m.creamFabric);
    cushion.position.y = 0.22;
    bed.add(cushion);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.54), m.creamFabric);
    pillow.position.set(sx < 0 ? -0.58 : 0.58, 0.32, 0);
    pillow.rotation.z = sx < 0 ? -0.25 : 0.25;
    bed.add(pillow);
    parent.add(bed);
  }
}

export function buildDepartmentFloor(
  floorNumber: number,
  parent: THREE.Group,
  m: MaterialPalette,
  animators: AnimatorFn[]
): void {
  // Common perimeter terrace plants on every floor
  addPottedTree(parent, -9.1, 6.45, 0.96);
  addPottedTree(parent, 9.1, 6.45, 0.96);

  switch (floorNumber) {
    case 1:
      buildFloor1Lobby(parent, m, animators);
      break;
    case 2:
      buildFloor2AICore(parent, m, animators);
      break;
    case 3:
      buildFloor3UIUX(parent, m, animators);
      break;
    case 4:
      buildFloor4Frontend(parent, m, animators);
      break;
    case 5:
      buildFloor5Backend(parent, m, animators);
      break;
    case 6:
      buildFloor6Audio(parent, m, animators);
      break;
    case 7:
      buildFloor7GameDesign(parent, m, animators);
      break;
    case 8:
      buildFloor8GameArt(parent, m, animators);
      break;
    case 9:
      buildFloor9GameEngine(parent, m, animators);
      break;
    case 10:
    default:
      buildFloor10CEOPenthouse(parent, m, animators);
      break;
  }
}

// =========================================================
// TẦNG 1: SẢNH ĐÓN KHÁCH & SHOWROOM TT GROUP
// =========================================================
function buildFloor1Lobby(parent: THREE.Group, m: MaterialPalette, animators: AnimatorFn[]): void {
  // Grand Calacatta white marble lobby floor
  addFloorPlane(parent, 18.8, 11.4, 0, -0.5, m.whiteMarble);

  // Back walls with grand marble TT GROUP feature wall
  addWallSegment(parent, 18.8, WALL_H, 0.28, 0, -6.1, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.28, WALL_H, 5.4, -9.3, -3.4, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 0.28, WALL_H, 5.0, 9.3, -3.6, m.creamWall, m.cutawayCap);
  addGlassDivider(parent, 5.6, WALL_H * 0.9, 0.12, -6.3, -0.8, m);

  // Hero backlit TT GROUP marble logo wall behind reception
  addWallScreen(parent, 5.8, 2.5, 0.2, 1.85, -5.88, 0, 'lobby-wall', m);

  // Curved Nero Marquina + gold ribbed reception desk (clean symmetric front arc)
  const desk = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.0, 1.05, 32, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
    m.blackMarble
  );
  desk.position.set(0.2, 0.55, -1.8);
  desk.castShadow = true;
  parent.add(desk);
  const deskRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.08, 0.045, 8, 36, Math.PI * 0.9),
    m.brass
  );
  deskRim.rotation.x = Math.PI / 2;
  deskRim.rotation.z = Math.PI * 0.05;
  deskRim.position.set(0.2, 1.08, -1.8);
  parent.add(deskRim);

  // Interactive Game 3D & Website Showroom Kiosks (West)
  addInteractiveKiosk(parent, -6.9, 1.8, 0.6, 'game-engine', m);
  addInteractiveKiosk(parent, -6.6, -0.1, 0.9, 'web-ui', m);
  addHoloPedestal(parent, -4.6, 2.8, 'globe', m, 0xe8b85c, animators);

  // VIP Partner Lounge (North-West)
  addSofaSet(parent, -6.2, -3.7, 0, m);
  addFloorLamp(parent, -8.3, -5.2, m);

  // Indoor black-stone reflecting water pool + espresso corner (East)
  const poolBorder = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 6.2), m.blackMarble);
  poolBorder.position.set(6.3, 0.17, 1.2);
  parent.add(poolBorder);
  const poolWater = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.22, 5.7),
    new THREE.MeshStandardMaterial({ color: 0x0b2f52, roughness: 0.06, metalness: 0.94 })
  );
  poolWater.position.set(6.3, 0.22, 1.2);
  parent.add(poolWater);
  addPottedTree(parent, 4.4, 2.2, 1.05);
  addPottedTree(parent, 8.2, 2.4, 1.0);
  addWallScreen(parent, 3.2, 1.5, 6.4, 1.8, -5.85, 0, 'ceo-dashboard', m);
}

// =========================================================
// TẦNG 2: PHÒNG AI TRAINING & R&D LAB
// =========================================================
function buildFloor2AICore(parent: THREE.Group, m: MaterialPalette, animators: AnimatorFn[]): void {
  // Deep matte dark slate floor across entire AI Core
  addFloorPlane(parent, 18.8, 11.4, 0, -0.5, m.darkSlate);

  addWallSegment(parent, 18.8, WALL_H, 0.26, 0, -6.1, m.darkMetal, m.cutawayCap);
  addWallSegment(parent, 0.26, WALL_H, 5.2, -9.3, -3.5, m.darkMetal, m.cutawayCap);
  addGlassDivider(parent, 0.12, WALL_H, 7.6, -2.6, -1.8, m);
  addGlassDivider(parent, 0.12, WALL_H, 7.8, 3.6, -1.8, m);
  addGlassDivider(parent, 5.8, WALL_H, 0.12, -6.2, -0.8, m);

  // Center glowing Neural Core holographic pillar + ring console
  addHoloPedestal(parent, 0.3, 0.2, 'neural-core', m, 0x5fd4e8, animators);
  const ringConsole = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.22, 10, 40), m.darkMetal);
  ringConsole.rotation.x = Math.PI / 2;
  ringConsole.position.set(0.3, 0.85, 0.2);
  parent.add(ringConsole);
  const ringLed = new THREE.Mesh(
    new THREE.TorusGeometry(2.18, 0.03, 6, 40),
    new THREE.MeshBasicMaterial({ color: 0x5fd4e8 })
  );
  ringLed.rotation.x = Math.PI / 2;
  ringLed.position.set(0.3, 0.99, 0.2);
  parent.add(ringLed);

  addWallScreen(parent, 4.2, 1.8, 0.3, 1.9, -5.85, 0, 'topology', m);

  // Training Pod (West)
  addCurvedDevCluster(parent, -6.5, 2.2, Math.PI, m, 'topology', 0x5fd4e8);
  addCurvedDevCluster(parent, -6.5, -0.1, 0, m, 'metrics', 0x5fd4e8);

  // Safety Suite (North-West)
  addLongConferenceTable(parent, -6.2, -3.5, 3.0, m, m.blackMarble, 0x5fd4e8, 2);
  addWallScreen(parent, 2.8, 1.4, -9.05, 1.8, -3.5, Math.PI / 2, 'metrics', m);

  // Liquid-Cooled GPU Rack Corridor (East)
  const aisleStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.03, 8.6),
    new THREE.MeshBasicMaterial({ color: 0x5fd4e8 })
  );
  aisleStrip.position.set(6.4, 0.075, -0.3);
  parent.add(aisleStrip);
  addServerRackRow(parent, 4.85, -3.4, 4, 1, m, 0x5fd4e8, 0xf2c86c, animators);
  addServerRackRow(parent, 7.95, -3.4, 4, -1, m, 0x5fd4e8, 0xf2c86c, animators);
}

// =========================================================
// TẦNG 3: PHÒNG UI/UX DESIGN & THƯƠNG HIỆU (WEB)
// =========================================================
function buildFloor3UIUX(parent: THREE.Group, m: MaterialPalette, animators: AnimatorFn[]): void {
  addFloorPlane(parent, 18.8, 11.4, 0, -0.5, m.herringboneFloor);

  addWallSegment(parent, 18.8, WALL_H, 0.26, 0, -6.1, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 0.26, WALL_H, 5.4, -9.3, -3.4, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 5.4, WALL_H * 0.9, 0.22, -6.4, -0.7, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H * 0.92, 6.4, 3.6, -2.6, m.creamWall, m.cutawayCap);

  // Hero Calacatta white marble Design System conference table
  addLongConferenceTable(parent, 0.4, 0.2, 5.4, m, m.whiteMarble, 0xe8b89a, 3);
  addWallScreen(parent, 4.4, 1.9, 0.4, 1.9, -5.85, 0, 'web-ui', m);

  // Moodboard & Prototype gallery wall (West)
  addWallScreen(parent, 2.2, 1.3, -9.05, 1.75, 1.0, Math.PI / 2, 'web-ui', m);
  addWallScreen(parent, 2.2, 1.3, -9.05, 1.75, 3.4, Math.PI / 2, 'game-art', m);
  addSofaSet(parent, -5.8, 2.3, Math.PI * 0.5, m);

  // UX Research Lab (North-West)
  addCurvedDevCluster(parent, -6.4, -3.9, 0, m, 'web-ui', 0xe8b89a);
  addBookshelfWall(parent, -5.8, -5.8, 4.2, 0, m);

  // Brand Book showcase gallery + cozy seating (East)
  addBookshelfWall(parent, 3.9, -2.6, 5.0, Math.PI / 2, m);
  addHoloPedestal(parent, 6.6, 2.5, 'globe', m, 0xe8b89a, animators);
  addFloorLamp(parent, 8.2, 3.8, m);
  addTerraceLoungers(parent, m);
}

// =========================================================
// TẦNG 4: PHÒNG FRONTEND & WEB 3D (WEB)
// =========================================================
function buildFloor4Frontend(parent: THREE.Group, m: MaterialPalette, _animators: AnimatorFn[]): void {
  addFloorPlane(parent, 12.6, 11.4, -3.1, -0.5, m.whiteMarble);
  addFloorPlane(parent, 6.2, 11.4, 6.3, -0.5, m.oakFloor);

  addWallSegment(parent, 18.8, WALL_H, 0.26, 0, -6.1, m.creamWall, m.cutawayCap);
  addGlassDivider(parent, 0.12, WALL_H, 7.6, -2.6, -1.8, m);
  addWallSegment(parent, 0.22, WALL_H, 6.6, 3.6, -2.2, m.walnut, m.cutawayCap);
  addGlassDivider(parent, 5.4, WALL_H * 0.9, 0.12, -6.3, -0.8, m);

  // Central Web 3D dev island (two paired curved clusters facing opposite sides)
  addCurvedDevCluster(parent, 0.5, 0.2, 0, m, 'web-code', 0x58e0c8);
  addCurvedDevCluster(parent, 0.5, 2.4, Math.PI, m, 'web-ui', 0x58e0c8);
  addWallScreen(parent, 4.4, 1.9, 0.5, 1.9, -5.85, 0, 'web-code', m);

  // Multi-device test wall (West)
  addWallScreen(parent, 1.8, 1.15, -9.05, 1.8, 1.2, Math.PI / 2, 'web-ui', m);
  addWallScreen(parent, 1.1, 1.4, -9.05, 1.75, 2.9, Math.PI / 2, 'web-code', m);
  addWallScreen(parent, 0.65, 1.1, -9.05, 1.7, 4.1, Math.PI / 2, 'web-ui', m);
  addSofaSet(parent, -5.4, 2.4, Math.PI, m);

  // Motion & Shader Lab (North-West)
  addCurvedDevCluster(parent, -6.5, -3.9, 0, m, 'game-engine', 0x58e0c8);

  // Coffee & Code Review Lounge (East)
  addSkyGardenBar(parent, 6.4, -0.2, m);
  addPottedTree(parent, 8.2, 3.8, 0.8);
}

// =========================================================
// TẦNG 5: PHÒNG BACKEND & CLOUD WEB AI (WEB)
// =========================================================
function buildFloor5Backend(parent: THREE.Group, m: MaterialPalette, animators: AnimatorFn[]): void {
  addFloorPlane(parent, 13.0, 11.4, -2.9, -0.5, m.travertine);
  addFloorPlane(parent, 5.8, 11.4, 6.5, -0.5, m.darkSlate);

  addWallSegment(parent, 18.8, WALL_H, 0.26, 0, -6.1, m.darkMetal, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H, 7.6, -2.6, -1.8, m.creamWall, m.cutawayCap);
  addGlassDivider(parent, 0.12, WALL_H, 7.8, 3.6, -1.8, m);

  // Central API & Cloud Ops command hub
  addLongConferenceTable(parent, 0.4, 0.2, 5.0, m, m.blackMarble, 0x63b8ff, 3);
  addWallScreen(parent, 4.8, 2.0, 0.4, 1.9, -5.85, 0, 'metrics', m);

  // Fullstack Pod (West)
  addCurvedDevCluster(parent, -6.5, 2.1, Math.PI, m, 'web-code', 0x63b8ff);
  addCurvedDevCluster(parent, -6.5, 0.0, 0, m, 'metrics', 0x63b8ff);

  // Database Suite (North-West)
  addGlassDivider(parent, 5.8, WALL_H, 0.12, -6.2, -0.8, m);
  addLongConferenceTable(parent, -6.1, -3.5, 2.8, m, m.whiteMarble, 0x63b8ff, 2);

  // Cloud Server Corridor (East)
  addServerRackRow(parent, 4.85, -3.2, 4, 1, m, 0x63b8ff, 0x5fd4e8, animators);
  addServerRackRow(parent, 7.95, -3.2, 4, -1, m, 0x63b8ff, 0x5fd4e8, animators);
}

// =========================================================
// TẦNG 6: PHÒNG SOUND DESIGN & AI VOICE (GAME)
// =========================================================
function buildFloor6Audio(parent: THREE.Group, m: MaterialPalette, animators: AnimatorFn[]): void {
  addFloorPlane(parent, 18.8, 11.4, 0, -0.5, m.oakFloor);

  // Signature fluted acoustic wave walls!
  addWallSegment(parent, 18.8, WALL_H, 0.28, 0, -6.1, m.acousticWall, m.cutawayCap);
  addWallSegment(parent, 0.28, WALL_H, 5.4, -9.3, -3.4, m.acousticWall, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H, 7.2, -2.6, -2.0, m.acousticWall, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H, 7.2, 3.6, -2.0, m.acousticWall, m.cutawayCap);

  // Hero tilted Audio Mixer Console & studio monitors
  addAudioMixerConsole(parent, 0.4, 0.2, m, animators);
  addWallScreen(parent, 4.6, 1.9, 0.4, 1.95, -5.82, 0, 'audio-wave', m);

  // Glass-walled Vocal Booth (West) with condenser mic & glowing red ON AIR sign
  addGlassDivider(parent, 3.8, WALL_H, 0.12, -6.2, 3.6, m);
  addGlassDivider(parent, 0.12, WALL_H, 3.6, -4.3, 1.8, m);
  const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.16, 1.4, 8), m.darkMetal);
  micStand.position.set(-6.5, 0.72, 2.2);
  parent.add(micStand);
  const micHead = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 12), m.brass);
  micHead.position.set(-6.5, 1.48, 2.2);
  parent.add(micHead);
  const onAir = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.24, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xff4d4d })
  );
  onAir.position.set(-6.2, 2.85, 3.62);
  parent.add(onAir);

  // AI Voice Synthesis workstation (North-West)
  addCurvedDevCluster(parent, -6.5, -3.9, 0, m, 'audio-wave', 0xd9965b);

  // Acoustic Listening Room (East)
  addSofaSet(parent, 6.3, 1.8, -Math.PI * 0.5, m, m.darkLeather);
  addFloorLamp(parent, 8.2, 0.4, m);
  addWallScreen(parent, 3.2, 1.5, 6.4, 1.85, -5.82, 0, 'audio-wave', m);
}

// =========================================================
// TẦNG 7: PHÒNG GAME DESIGN & PLAYTEST (GAME)
// =========================================================
function buildFloor7GameDesign(parent: THREE.Group, m: MaterialPalette, animators: AnimatorFn[]): void {
  addFloorPlane(parent, 18.8, 11.4, 0, -0.5, m.travertine);

  addWallSegment(parent, 18.8, WALL_H, 0.26, 0, -6.1, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H, 6.8, -2.6, -2.2, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H, 6.8, 3.6, -2.2, m.creamWall, m.cutawayCap);

  // Playtest Arena big cinema wall + gaming lounge
  addWallScreen(parent, 5.2, 2.35, 0.4, 1.9, 5.05, Math.PI, 'game-art', m);
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.44, 1.0), m.darkLeather);
  sofa.position.set(0.4, 0.26, 0.9);
  parent.add(sofa);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.52, 0.2), m.darkLeather);
  sofaBack.position.set(0.4, 0.68, 0.48);
  parent.add(sofaBack);
  addWallScreen(parent, 4.4, 1.85, 0.4, 1.9, -5.85, 0, 'game-level', m);

  // Level Design glowing tabletop map (West)
  const mapTable = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.82, 2.4), m.darkMetal);
  mapTable.position.set(-6.0, 0.44, 1.8);
  parent.add(mapTable);
  addHoloPedestal(parent, -6.0, 1.8, 'terrain-game', m, 0xf0b858, animators);

  // Balance Room (North-West)
  addCurvedDevCluster(parent, -6.4, -3.9, 0, m, 'game-level', 0xf0b858);

  // Arcade & Relaxation Lounge (East)
  addSofaSet(parent, 6.4, 2.1, Math.PI, m);
  addBookshelfWall(parent, 6.4, -5.8, 4.2, 0, m);
  addTerraceLoungers(parent, m);
}

// =========================================================
// TẦNG 8: PHÒNG GAME ART, 3D & ANIMATION (GAME)
// =========================================================
function buildFloor8GameArt(parent: THREE.Group, m: MaterialPalette, animators: AnimatorFn[]): void {
  addFloorPlane(parent, 18.8, 11.4, 0, -0.5, m.herringboneFloor);

  addWallSegment(parent, 18.8, WALL_H, 0.26, 0, -6.1, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H, 6.8, -2.6, -2.2, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H, 6.8, 3.6, -2.2, m.creamWall, m.cutawayCap);

  // Center 3D Character Turntable stage
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.16, 36), m.blackMarble);
  stage.position.set(0.4, 0.12, 0.3);
  parent.add(stage);
  addHoloPedestal(parent, 0.4, 0.3, 'turntable', m, 0xf2a663, animators);
  addWallScreen(parent, 4.8, 2.0, 0.4, 1.9, -5.85, 0, 'game-art', m);

  // Concept Art Gallery Wall (West)
  addWallScreen(parent, 2.1, 1.25, -9.05, 1.78, 0.8, Math.PI / 2, 'game-art', m);
  addWallScreen(parent, 2.1, 1.25, -9.05, 1.78, 3.4, Math.PI / 2, 'game-engine', m);
  addSofaSet(parent, -5.5, 2.2, Math.PI * 0.5, m);

  // Artist Pen-Display Pod (North-West)
  addCurvedDevCluster(parent, -6.5, -3.9, 0, m, 'game-art', 0xf2a663);

  // Inspiration Lounge (East)
  addSofaSet(parent, 6.3, 1.8, -Math.PI * 0.5, m);
  addPottedTree(parent, 8.2, -3.6, 0.92);
  addFloorLamp(parent, 8.2, 3.9, m);
}

// =========================================================
// TẦNG 9: PHÒNG GAME ENGINE & 3D CORE (GAME)
// =========================================================
function buildFloor9GameEngine(parent: THREE.Group, m: MaterialPalette, animators: AnimatorFn[]): void {
  addFloorPlane(parent, 18.8, 11.4, 0, -0.5, m.darkSlate);

  addWallSegment(parent, 18.8, WALL_H, 0.26, 0, -6.1, m.darkMetal, m.cutawayCap);
  addGlassDivider(parent, 0.12, WALL_H, 7.6, -2.6, -1.8, m);
  addGlassDivider(parent, 0.12, WALL_H, 7.8, 3.6, -1.8, m);

  // Hero 3D Game Terrain Hologram centerpiece
  addHoloPedestal(parent, 0.4, 0.2, 'terrain-game', m, 0x4fd8f0, animators);
  addWallScreen(parent, 4.8, 2.0, 0.4, 1.9, -5.85, 0, 'game-engine', m);

  // Shader & Render Triple-Monitor Pods (West)
  addCurvedDevCluster(parent, -6.5, 2.1, Math.PI, m, 'game-engine', 0x4fd8f0);
  addCurvedDevCluster(parent, -6.5, 0.0, 0, m, 'game-art', 0x4fd8f0);

  // Physics Suite (North-West)
  addGlassDivider(parent, 5.8, WALL_H, 0.12, -6.2, -0.8, m);
  addLongConferenceTable(parent, -6.1, -3.5, 2.8, m, m.blackMarble, 0x4fd8f0, 2);

  // DevKit & Build Farm Server Wing (East)
  addServerRackRow(parent, 4.85, -3.2, 4, 1, m, 0x4fd8f0, 0xf2c86c, animators);
  addServerRackRow(parent, 7.95, -3.2, 4, -1, m, 0x4fd8f0, 0xf2c86c, animators);
}

// =========================================================
// TẦNG 10: PHÒNG GIÁM ĐỐC THÀNH (CEO PENTHOUSE)
// =========================================================
function buildFloor10CEOPenthouse(parent: THREE.Group, m: MaterialPalette, animators: AnimatorFn[]): void {
  addFloorPlane(parent, 6.8, 11.4, -5.9, -0.5, m.oakFloor);
  addFloorPlane(parent, 6.2, 11.4, 0.5, -0.5, m.travertine);
  addFloorPlane(parent, 5.6, 11.4, 6.4, -0.5, m.oakFloor);

  addWallSegment(parent, 12.8, WALL_H, 0.28, -3.0, -6.1, m.walnut, m.cutawayCap);
  addWallSegment(parent, 5.9, WALL_H, 0.28, 6.45, -5.8, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 0.26, WALL_H, 5.6, -9.3, -3.4, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.26, WALL_H, 4.8, 9.3, -3.4, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 4.6, WALL_H * 0.94, 0.22, -7.0, -0.6, m.walnut, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H, 7.4, -2.6, -2.1, m.creamWall, m.cutawayCap);
  addWallSegment(parent, 0.22, WALL_H, 7.4, 3.6, -1.8, m.creamWall, m.cutawayCap);

  // Hero CEO Executive Desk facing panoramic skyline + executive wall dashboards
  addExecutiveDesk(parent, 0.4, 0.0, 0, m, 'ceo-dashboard', 0xf2c86c);
  addWallScreen(parent, 4.6, 1.9, 0.4, 1.95, -5.82, 0, 'ceo-dashboard', m);
  addWallScreen(parent, 3.0, 1.35, -2.42, 1.85, -0.2, Math.PI / 2, 'game-engine', m);
  addWallScreen(parent, 3.0, 1.35, 3.42, 1.85, -0.2, -Math.PI / 2, 'web-ui', m);

  // Foreground low reception sofa inside CEO suite
  const fgSofa = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.36, 0.88), m.creamFabric);
  fgSofa.position.set(0.4, 0.24, 3.7);
  parent.add(fgSofa);

  // Executive Sky Lounge (West)
  addSofaSet(parent, -5.8, 2.2, Math.PI * 0.5, m);
  addHoloPedestal(parent, -5.9, 4.2, 'globe', m, 0xf2c86c, animators);
  addFloorLamp(parent, -8.2, 0.8, m);

  // Strategy Boardroom (North-West)
  addLongConferenceTable(parent, -6.2, -3.5, 2.9, m, m.blackMarble, 0xf2c86c, 2);
  addBookshelfWall(parent, -5.9, -5.82, 4.4, 0, m);

  // Sky Garden Tea Bar & Terrace (East)
  addSkyGardenBar(parent, 6.4, -0.2, m);
  addTerraceLoungers(parent, m);
  addPottedTree(parent, 8.6, 4.1, 0.78);
  addPottedTree(parent, -8.6, 4.2, 0.76);
}
