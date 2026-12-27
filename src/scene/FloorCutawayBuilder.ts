import * as THREE from 'three';
import type { FloorConfig, RoomId } from '../data/buildingData';
import { getGameFloorSpecByNumber, type FloorMoodPreset, type GameFloorSpec } from '../data/gameStudioData';
import { AIAgentBuilder } from './AIAgentBuilder';
import { buildFloorAnimationVfx } from './gameFloors/floorAnimationVfx';
import { buildFloorAudioSound } from './gameFloors/floorAudioSound';
import { buildFloorGameArt } from './gameFloors/floorGameArt';
import { buildFloorGameDesign } from './gameFloors/floorGameDesign';
import { buildFloorGameEngineering } from './gameFloors/floorGameEngineering';
import { buildFloorProductionLiveOps } from './gameFloors/floorProductionLiveOps';
import { buildFloorQAPlaytest } from './gameFloors/floorQAPlaytest';
import { buildDepartmentFloor } from './props/DepartmentLayouts';
import type { AnimatorFn, MaterialPalette } from './props/FurnitureFactory';
import {
  createAcousticWaveTexture,
  createBlackMarbleTexture,
  createDarkSlateTexture,
  createHerringboneWoodTexture,
  createTowerWindowTextures,
  createWalnutSlatsTexture,
  createWhiteMarbleTexture,
  createWoodFloorTexture,
} from './textures';

const WALL_H = 3.25;

interface RoomHighlight {
  group: THREE.Group;
  fillMat: THREE.MeshBasicMaterial;
  edgeMat: THREE.LineBasicMaterial;
}

export interface CalloutScreenPoint {
  id: RoomId;
  labelEn: string;
  labelVi: string;
  x: number;
  y: number;
  visible: boolean;
}

export class FloorCutawayBuilder {
  public readonly group = new THREE.Group();
  public readonly roofGroup = new THREE.Group();
  public readonly hitboxes: THREE.Mesh[] = [];

  private standardShellGroup = new THREE.Group();
  private gameShellGroup = new THREE.Group();
  private departmentContentGroup = new THREE.Group();
  private hotspotGroup = new THREE.Group();
  private roomHighlights = new Map<RoomId, RoomHighlight>();
  private agentBuilder = new AIAgentBuilder();

  private materials: MaterialPalette;
  private animators: AnimatorFn[] = [];
  private roofMaterials: Array<{ mat: THREE.Material; baseOpacity: number }> = [];
  private edgeGlowMat!: THREE.MeshBasicMaterial;
  private activeHoveredRoom: RoomId | null = null;
  private builtFloorNumber: number | null = null;
  private activeGameSpec: GameFloorSpec | null = null;

  public get agentHitboxes(): THREE.Mesh[] {
    return this.agentBuilder.hitboxes;
  }

  public get currentMood(): FloorMoodPreset | undefined {
    return this.activeGameSpec?.mood;
  }

  constructor() {
    this.group.name = 'floor-cutaway-diorama';
    this.group.visible = false;

    this.materials = {
      creamWall: new THREE.MeshStandardMaterial({ color: 0xe6dfd4, roughness: 0.72, metalness: 0.04 }),
      cutawayCap: new THREE.MeshStandardMaterial({ color: 0xd8dce2, roughness: 0.48, metalness: 0.14 }),
      walnut: new THREE.MeshStandardMaterial({ map: createWalnutSlatsTexture(), roughness: 0.44, metalness: 0.08 }),
      acousticWall: new THREE.MeshStandardMaterial({ map: createAcousticWaveTexture(), roughness: 0.65, metalness: 0.12 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.34, metalness: 0.76 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xd9b36a, roughness: 0.25, metalness: 0.86 }),
      blackMarble: new THREE.MeshStandardMaterial({ map: createBlackMarbleTexture(), roughness: 0.14, metalness: 0.22 }),
      whiteMarble: new THREE.MeshStandardMaterial({ map: createWhiteMarbleTexture(), roughness: 0.22, metalness: 0.12 }),
      darkSlate: new THREE.MeshStandardMaterial({ map: createDarkSlateTexture(), roughness: 0.82, metalness: 0.08 }),
      oakFloor: new THREE.MeshStandardMaterial({ map: createWoodFloorTexture(), roughness: 0.48, metalness: 0.04 }),
      herringboneFloor: new THREE.MeshStandardMaterial({ map: createHerringboneWoodTexture(), roughness: 0.44, metalness: 0.05 }),
      travertine: new THREE.MeshStandardMaterial({ color: 0xd6cab9, roughness: 0.66, metalness: 0.04 }),
      creamFabric: new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.9, metalness: 0.02 }),
      camelLeather: new THREE.MeshStandardMaterial({ color: 0xb68249, roughness: 0.55, metalness: 0.08 }),
      darkLeather: new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.52, metalness: 0.1 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x9cd4f5,
        roughness: 0.08,
        metalness: 0.2,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
      warmLed: new THREE.MeshBasicMaterial({ color: 0xffe0a3 }),
    };

    this.buildStandardShell();
    this.buildGameStudioShell();
    this.buildRoofAssembly();

    this.departmentContentGroup.name = 'department-unique-content';
    this.hotspotGroup.name = 'room-hotspots';
    this.group.add(this.standardShellGroup);
    this.group.add(this.gameShellGroup);
    this.group.add(this.departmentContentGroup);
    this.group.add(this.agentBuilder.group);
    this.group.add(this.hotspotGroup);
    this.group.add(this.roofGroup);
  }

  private buildStandardShell(): void {
    const m = this.materials;
    const outerSlab = new THREE.Mesh(
      new THREE.BoxGeometry(20.0, 0.52, 14.4),
      new THREE.MeshStandardMaterial({ color: 0xd0c9be, roughness: 0.52, metalness: 0.12 })
    );
    outerSlab.position.set(0, -0.26, 0.4);
    outerSlab.receiveShadow = true;
    this.standardShellGroup.add(outerSlab);

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(19.4, 0.07, 2.2),
      new THREE.MeshStandardMaterial({ map: createWoodFloorTexture(), color: 0xc2a888, roughness: 0.68 })
    );
    deck.position.set(0, 0.035, 6.3);
    this.standardShellGroup.add(deck);

    this.edgeGlowMat = new THREE.MeshBasicMaterial({ color: 0xe8b85c });
    const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(19.9, 0.06, 0.06), this.edgeGlowMat);
    edgeGlow.position.set(0, -0.08, 7.62);
    this.standardShellGroup.add(edgeGlow);

    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(18.6, WALL_H - 0.12, 0.06), m.glass);
    frontGlass.position.set(0, WALL_H * 0.5, 5.2);
    this.standardShellGroup.add(frontGlass);
  }

  private buildGameStudioShell(): void {
    const m = this.materials;
    // Wide crisp white architectural cutaway slab (23.4 x 16.8) matching all 7 reference images!
    const whiteSlab = new THREE.Mesh(
      new THREE.BoxGeometry(23.4, 0.54, 16.8),
      new THREE.MeshStandardMaterial({ color: 0xe8eaed, roughness: 0.46, metalness: 0.08 })
    );
    whiteSlab.position.set(0, -0.27, 0);
    whiteSlab.receiveShadow = true;
    whiteSlab.castShadow = true;
    this.gameShellGroup.add(whiteSlab);

    // Subtle dark glazed skyscraper skirt underneath slab so the cutaway reads as a floating top floor!
    const skirtTex = createTowerWindowTextures(2, 16, 7701, 0.25, 0.14);
    const skirtMat = new THREE.MeshStandardMaterial({
      map: skirtTex.map,
      emissiveMap: skirtTex.emissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.72,
    });
    const lowerTower = new THREE.Mesh(new THREE.BoxGeometry(22.6, 2.2, 16.0), skirtMat);
    lowerTower.position.set(0, -1.64, 0);
    this.gameShellGroup.add(lowerTower);

    // Frameless glass perimeter balcony balustrade on front edge (+Z)
    const balFront = new THREE.Mesh(new THREE.BoxGeometry(22.8, 0.92, 0.06), m.glass);
    balFront.position.set(0, 0.48, 8.15);
    this.gameShellGroup.add(balFront);
    const balCap = new THREE.Mesh(new THREE.BoxGeometry(22.9, 0.06, 0.1), m.darkMetal);
    balCap.position.set(0, 0.96, 8.15);
    this.gameShellGroup.add(balCap);

    this.gameShellGroup.visible = false;
  }

  private buildRoofAssembly(): void {
    this.roofGroup.name = 'animated-roof-canopy';
    const track = <T extends THREE.Material>(mat: T, baseOpacity = 1): T => {
      mat.transparent = true;
      mat.opacity = baseOpacity;
      this.roofMaterials.push({ mat, baseOpacity });
      return mat;
    };

    const roofSlab = new THREE.Mesh(
      new THREE.BoxGeometry(23.6, 0.36, 17.0),
      track(new THREE.MeshStandardMaterial({ color: 0xd8dadd, roughness: 0.45, metalness: 0.12 }))
    );
    roofSlab.position.set(0, WALL_H + 0.22, 0);
    this.roofGroup.add(roofSlab);

    const glowMat = track(new THREE.MeshBasicMaterial({ color: 0xffe4b3 }), 0.9);
    for (const lx of [-6, 0, 6]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 11.2), glowMat);
      strip.position.set(lx, WALL_H, 0);
      this.roofGroup.add(strip);
    }
  }

  private clearDepartmentContent(): void {
    const sharedSet = new Set<THREE.Material>(Object.values(this.materials));
    this.departmentContentGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => { if (!sharedSet.has(m)) m.dispose(); });
        else if (!sharedSet.has(mat)) mat.dispose();
      }
    });
    this.departmentContentGroup.clear();
    this.animators.length = 0;

    this.hotspotGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.hotspotGroup.clear();
    this.hitboxes.length = 0;
    this.roomHighlights.clear();
  }

  private buildHotspotsForFloor(floor: FloorConfig): void {
    for (const r of floor.rooms) {
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(r.hotspotSize[0], 1.4, r.hotspotSize[1]),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.set(r.hotspotPos.x, 0.72, r.hotspotPos.z);
      hitbox.userData = { type: 'cutaway-room', roomId: r.id };
      this.hotspotGroup.add(hitbox);
      this.hitboxes.push(hitbox);

      const hGroup = new THREE.Group();
      hGroup.visible = false;
      const fillMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(floor.accentHex),
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      });
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(r.hotspotSize[0] - 0.18, r.hotspotSize[1] - 0.18),
        fillMat
      );
      fill.rotation.x = -Math.PI / 2;
      fill.position.set(r.hotspotPos.x, 0.14, r.hotspotPos.z);
      hGroup.add(fill);

      const edgesGeo = new THREE.EdgesGeometry(
        new THREE.BoxGeometry(r.hotspotSize[0] - 0.14, 0.16, r.hotspotSize[1] - 0.14)
      );
      const edgeMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(floor.accentHex),
        transparent: true,
        opacity: 0.92,
      });
      const edge = new THREE.LineSegments(edgesGeo, edgeMat);
      edge.position.set(r.hotspotPos.x, 0.22, r.hotspotPos.z);
      hGroup.add(edge);

      this.hotspotGroup.add(hGroup);
      this.roomHighlights.set(r.id, { group: hGroup, fillMat, edgeMat });
    }
  }

  public configureForFloor(floor: FloorConfig): void {
    this.edgeGlowMat.color.set(floor.accentHex);
    if (this.builtFloorNumber === floor.floorNumber) return;

    this.clearDepartmentContent();

    const spec = getGameFloorSpecByNumber(floor.floorNumber);
    this.activeGameSpec = spec;

    if (spec) {
      this.standardShellGroup.visible = false;
      this.gameShellGroup.visible = true;
      switch (spec.id) {
        case 'game-design':
          buildFloorGameDesign(this.departmentContentGroup, this.materials, this.animators);
          break;
        case 'game-art':
          buildFloorGameArt(this.departmentContentGroup, this.materials, this.animators);
          break;
        case 'animation-vfx':
          buildFloorAnimationVfx(this.departmentContentGroup, this.materials, this.animators);
          break;
        case 'game-engineering':
          buildFloorGameEngineering(this.departmentContentGroup, this.materials, this.animators);
          break;
        case 'audio-sound':
          buildFloorAudioSound(this.departmentContentGroup, this.materials, this.animators);
          break;
        case 'qa-playtest':
          buildFloorQAPlaytest(this.departmentContentGroup, this.materials, this.animators);
          break;
        case 'production-liveops':
          buildFloorProductionLiveOps(this.departmentContentGroup, this.materials, this.animators);
          break;
      }
    } else {
      this.standardShellGroup.visible = true;
      this.gameShellGroup.visible = false;
      buildDepartmentFloor(floor.floorNumber, this.departmentContentGroup, this.materials, this.animators);
    }

    this.buildHotspotsForFloor(floor);
    this.agentBuilder.spawnAgents(floor.agents);
    this.builtFloorNumber = floor.floorNumber;
  }

  public getCalloutScreenPoints(
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number
  ): CalloutScreenPoint[] {
    if (!this.activeGameSpec) return [];
    const proj = new THREE.Vector3();
    return this.activeGameSpec.zones.map((z) => {
      proj.set(z.calloutPos.x, z.calloutPos.y, z.calloutPos.z);
      proj.project(camera);
      const visible = proj.z >= -1 && proj.z <= 1;
      const x = (proj.x * 0.5 + 0.5) * viewportW;
      const y = (-proj.y * 0.5 + 0.5) * viewportH;
      return { id: z.id, labelEn: z.labelEn, labelVi: z.labelVi, x, y, visible };
    });
  }

  public setAgentInteraction(hoveredId: string | null, selectedId: string | null): void {
    this.agentBuilder.setInteractionState(hoveredId, selectedId);
  }

  public setRoofProgress(progress: number): void {
    const t = Math.max(0, Math.min(1, progress));
    this.roofGroup.visible = t < 0.99;
    this.roofGroup.position.y = t * 5.8;
    const opacity = Math.max(0, 1 - Math.pow(t, 0.72));
    for (const { mat, baseOpacity } of this.roofMaterials) {
      mat.opacity = baseOpacity * opacity;
      mat.depthWrite = opacity > 0.35;
    }
  }

  public setHoveredRoom(roomId: RoomId | null): void {
    this.activeHoveredRoom = roomId;
    for (const [id, entry] of this.roomHighlights.entries()) {
      entry.group.visible = id === roomId;
    }
  }

  public setHotspotsEnabled(enabled: boolean): void {
    for (const h of this.hitboxes) {
      h.visible = false;
      h.userData.enabled = enabled;
    }
    if (!enabled) this.setHoveredRoom(null);
  }

  public update(elapsedSec: number): void {
    for (const fn of this.animators) fn(elapsedSec);
    this.agentBuilder.update(elapsedSec);
    if (this.activeHoveredRoom) {
      const entry = this.roomHighlights.get(this.activeHoveredRoom);
      if (entry) {
        const p = 0.5 + 0.5 * Math.sin(elapsedSec * 4.5);
        entry.fillMat.opacity = 0.1 + p * 0.08;
      }
    }
  }

  public dispose(): void {
    this.clearDepartmentContent();
    this.agentBuilder.dispose();
    Object.values(this.materials).forEach((mat) => mat.dispose());
    this.edgeGlowMat.dispose();
  }
}
