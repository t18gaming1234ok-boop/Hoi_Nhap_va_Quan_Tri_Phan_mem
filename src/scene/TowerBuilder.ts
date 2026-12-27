import * as THREE from 'three';
import { getFloorConfig, TOTAL_FLOORS } from '../data/buildingData';
import { createTowerWindowTextures, createTTGroupSignTexture } from './textures';

export const PODIUM_HEIGHT = 4.0;
export const FLOOR_HEIGHT = 2.15;

interface FloorVisualEntry {
  floorNumber: number;
  group: THREE.Group;
  facadeMat: THREE.MeshStandardMaterial;
  slabMat: THREE.MeshStandardMaterial;
  highlightMat: THREE.MeshBasicMaterial;
  highlightEdgeMat: THREE.LineBasicMaterial;
  highlightGroup: THREE.Group;
  hitbox: THREE.Mesh;
  baseY: number;
}

/**
 * Helper to create a luxury chamfered-corner architectural footprint shape (centered at 0,0).
 */
function createChamferedRectShape(w: number, d: number, chamfer: number): THREE.Shape {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const c = Math.min(chamfer, hw * 0.35, hd * 0.35);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + c, -hd);
  shape.lineTo(hw - c, -hd);
  shape.lineTo(hw, -hd + c);
  shape.lineTo(hw, hd - c);
  shape.lineTo(hw - c, hd);
  shape.lineTo(-hw + c, hd);
  shape.lineTo(-hw, hd - c);
  shape.lineTo(-hw, -hd + c);
  shape.closePath();
  return shape;
}

export class TowerBuilder {
  public readonly group = new THREE.Group();
  public readonly hitboxes: THREE.Mesh[] = [];

  private floorEntries = new Map<number, FloorVisualEntry>();
  private staticOpacityMaterials: Array<{ mat: THREE.Material; baseOpacity: number }> = [];
  private hoveredFloor: number | null = null;
  private currentOpacity = 1;

  constructor() {
    this.group.name = 'tt-group-luxury-tower';
    this.buildPodiumAndColonnade();
    this.buildFloors();
    this.buildCrownAndSignage();
  }

  private trackMaterial<T extends THREE.Material>(mat: T, baseOpacity = 1): T {
    mat.transparent = true;
    mat.opacity = baseOpacity;
    this.staticOpacityMaterials.push({ mat, baseOpacity });
    return mat;
  }

  private createExtrudedSlab(
    w: number,
    d: number,
    chamfer: number,
    height: number,
    mat: THREE.Material
  ): THREE.Mesh {
    const shape = createChamferedRectShape(w, d, chamfer);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 1,
    });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  private addMiniPlanter(parent: THREE.Object3D, x: number, y: number, z: number, scale = 1): void {
    const trunkMat = this.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.9 }));
    const leafMat = this.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x26523d, roughness: 0.72 }));
    const potMat = this.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.55 }));

    const t = new THREE.Group();
    t.position.set(x, y, z);
    t.scale.setScalar(scale);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.36, 8), potMat);
    pot.position.y = 0.18;
    t.add(pot);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.85, 6), trunkMat);
    trunk.position.y = 0.65;
    t.add(trunk);
    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), leafMat);
    foliage.position.y = 1.18;
    foliage.scale.set(1.1, 0.78, 1.1);
    t.add(foliage);
    parent.add(t);
  }

  private buildPodiumAndColonnade(): void {
    const podium = new THREE.Group();
    podium.name = 'luxury-waterfront-podium';

    // Stepped granite quay island
    const quayMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x182230,
        roughness: 0.62,
        metalness: 0.25,
      })
    );
    const quay = this.createExtrudedSlab(34, 22, 2.2, 0.9, quayMat);
    quay.position.set(0, 0, 1.4);
    podium.add(quay);

    // Warm champagne-gold waterline glow trim around bayfront edge
    const quayGlowMat = this.trackMaterial(new THREE.MeshBasicMaterial({ color: 0xffcf78 }), 0.92);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(29.6, 0.14, 0.2), quayGlowMat);
    trim.position.set(0, 0.86, 12.42);
    podium.add(trim);

    // Twin reflective water-mirror pools flanking the grand central walkway
    const poolMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x0c345a,
        emissive: 0x0d2f52,
        emissiveIntensity: 0.6,
        roughness: 0.08,
        metalness: 0.92,
      })
    );
    for (const sx of [-1, 1]) {
      const pool = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 3.6), poolMat);
      pool.position.set(sx * 7.8, 0.92, 9.6);
      podium.add(pool);

      const poolRim = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.08, 0.12), quayGlowMat);
      poolRim.position.set(sx * 7.8, 0.98, 11.42);
      podium.add(poolRim);
    }

    // Grand central arrival steps
    const stoneMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x2c2826,
        roughness: 0.48,
        metalness: 0.28,
      })
    );
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.26, 4.2), stoneMat);
    step1.position.set(0, 1.0, 9.6);
    podium.add(step1);

    // Sculpted double-height podium core with chamfered corners
    const podiumCore = this.createExtrudedSlab(22.2, 13.8, 1.6, PODIUM_HEIGHT - 0.8, stoneMat);
    podiumCore.position.set(0, 0.9, 0);
    podium.add(podiumCore);

    // Warm golden double-height glass lobby interior glow
    const lobbyGlowMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xffe0a3,
        emissive: 0xf4ae44,
        emissiveIntensity: 1.48,
        roughness: 0.25,
        metalness: 0.1,
      }),
      0.95
    );
    const frontLobby = new THREE.Mesh(new THREE.BoxGeometry(19.0, 2.85, 0.25), lobbyGlowMat);
    frontLobby.position.set(0, 2.38, 6.84);
    podium.add(frontLobby);
    const backLobby = new THREE.Mesh(new THREE.BoxGeometry(19.0, 2.85, 0.25), lobbyGlowMat);
    backLobby.position.set(0, 2.38, -6.84);
    podium.add(backLobby);

    // Sculpted brushed champagne-gold colonnade piers across front & sides
    const champagneMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xd9b36a,
        roughness: 0.26,
        metalness: 0.82,
      })
    );
    for (let i = -8; i <= 8; i++) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.1, 0.72), champagneMat);
      pier.position.set(i * 1.15, 2.45, 7.05);
      podium.add(pier);
    }

    // Porte-cochère entrance canopy projecting cleanly over arrival walkway
    const canopy = this.createExtrudedSlab(10.8, 4.6, 0.7, 0.28, champagneMat);
    canopy.position.set(0, 3.55, 8.8);
    podium.add(canopy);
    const canopySoffit = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.08, 3.6), quayGlowMat);
    canopySoffit.position.set(0, 3.5, 8.8);
    podium.add(canopySoffit);

    // Podium cornice slab with chamfered rim
    const cornice = this.createExtrudedSlab(23.2, 14.8, 1.8, 0.42, champagneMat);
    cornice.position.set(0, PODIUM_HEIGHT - 0.1, 0);
    podium.add(cornice);

    // Lush architectural trees flanking arrival plaza
    this.addMiniPlanter(podium, -13.6, 0.9, 8.8, 1.35);
    this.addMiniPlanter(podium, -11.4, 0.9, 10.6, 1.1);
    this.addMiniPlanter(podium, 11.4, 0.9, 10.6, 1.1);
    this.addMiniPlanter(podium, 13.6, 0.9, 8.8, 1.35);
    this.addMiniPlanter(podium, -14.2, 0.9, 2.5, 1.2);
    this.addMiniPlanter(podium, 14.2, 0.9, 2.5, 1.2);

    // Warm plaza bollard uplights
    const lampMat = this.trackMaterial(new THREE.MeshBasicMaterial({ color: 0xffe4ad }), 0.95);
    for (let x = -12; x <= 12; x += 3) {
      if (Math.abs(x) < 2) continue;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lampMat);
      dot.position.set(x, 1.22, 11.7);
      podium.add(dot);
    }

    this.group.add(podium);
  }

  private getFloorDimensions(floorNumber: number): { w: number; d: number; chamfer: number } {
    if (floorNumber === TOTAL_FLOORS) {
      // Floor 10: Grand overhanging CEO Penthouse Pavilion
      return { w: 14.0, d: 10.0, chamfer: 1.4 };
    }
    if (floorNumber >= 8) {
      return { w: 13.0, d: 9.2, chamfer: 1.3 };
    }
    if (floorNumber >= 5) {
      return { w: 13.8, d: 9.7, chamfer: 1.35 };
    }
    return { w: 14.6, d: 10.3, chamfer: 1.45 };
  }

  private buildFloors(): void {
    const champagneFinMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xd9b36a,
        roughness: 0.24,
        metalness: 0.85,
      })
    );

    const glassRailMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x72b6eb,
        roughness: 0.12,
        metalness: 0.8,
      }),
      0.34
    );

    for (let i = 1; i <= TOTAL_FLOORS; i++) {
      const cfg = getFloorConfig(i);
      const baseY = PODIUM_HEIGHT + (i - 1) * FLOOR_HEIGHT;
      const { w, d, chamfer } = this.getFloorDimensions(i);
      const isCEO = i === TOTAL_FLOORS;

      const floorGroup = new THREE.Group();
      floorGroup.position.y = baseY;
      floorGroup.name = `tower-floor-${i}`;

      // Division-tuned window lighting mood
      const warmProb = isCEO ? 0.62 : cfg.division === 'lobby' ? 0.52 : cfg.division === 'web' ? 0.26 : 0.24;
      const cyanProb =
        cfg.division === 'ai-core'
          ? 0.42
          : cfg.division === 'game'
          ? 0.24
          : cfg.division === 'web'
          ? 0.2
          : 0.08;

      const tex = createTowerWindowTextures(1, 14, 2200 + i * 53, warmProb, cyanProb);
      const facadeMat = new THREE.MeshStandardMaterial({
        map: tex.map,
        emissiveMap: tex.emissiveMap,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: isCEO ? 1.15 : 0.92,
        roughness: 0.12,
        metalness: 0.78,
        transparent: true,
        opacity: 1,
      });

      // Chamfered architectural glass body (clean core + UV-mapped front/side curtain walls)
      const glassCore = this.createExtrudedSlab(w - 0.35, d - 0.35, chamfer - 0.08, FLOOR_HEIGHT - 0.24, facadeMat);
      glassCore.position.y = 0.22;
      floorGroup.add(glassCore);

      // Wrap-around UV-mapped glass facade strips so glowing office window grids stay razor sharp
      const frontStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(w - chamfer * 2.1, FLOOR_HEIGHT - 0.26),
        facadeMat
      );
      frontStrip.position.set(0, 0.22 + (FLOOR_HEIGHT - 0.24) * 0.5, (d - 0.3) * 0.5 + 0.03);
      floorGroup.add(frontStrip);

      const backStrip = frontStrip.clone();
      backStrip.rotation.y = Math.PI;
      backStrip.position.z = -frontStrip.position.z;
      floorGroup.add(backStrip);

      // Crisp horizontal champagne-gold cornice slab band
      const slabMat = new THREE.MeshStandardMaterial({
        color: isCEO ? 0xe0ba6f : i === 5 || i === 8 ? 0xcfa962 : 0x76889b,
        roughness: 0.28,
        metalness: 0.78,
        transparent: true,
        opacity: 1,
      });
      const slab = this.createExtrudedSlab(w + 0.48, d + 0.48, chamfer + 0.08, 0.24, slabMat);
      slab.position.y = 0;
      floorGroup.add(slab);

      // Recessed subtle division accent LED hairline beneath every slab edge
      const accentMat = this.trackMaterial(
        new THREE.MeshBasicMaterial({ color: new THREE.Color(cfg.accentHex) }),
        isCEO ? 0.95 : 0.65
      );
      const accentLine = new THREE.Mesh(new THREE.BoxGeometry(w - chamfer * 1.8, 0.055, 0.06), accentMat);
      accentLine.position.set(0, 0.02, (d + 0.48) * 0.5 + 0.01);
      floorGroup.add(accentLine);

      // Sculpted vertical champagne-gold architectural corner fins
      const finGeo = new THREE.BoxGeometry(0.18, FLOOR_HEIGHT, 0.26);
      const finOffsets: Array<[number, number, number]> = [
        [-w * 0.5 + chamfer * 0.52, d * 0.5 - chamfer * 0.52, Math.PI / 4],
        [w * 0.5 - chamfer * 0.52, d * 0.5 - chamfer * 0.52, -Math.PI / 4],
        [-w * 0.5 + chamfer * 0.52, -d * 0.5 + chamfer * 0.52, -Math.PI / 4],
        [w * 0.5 - chamfer * 0.52, -d * 0.5 + chamfer * 0.52, Math.PI / 4],
      ];
      for (const [fx, fz, rot] of finOffsets) {
        const fin = new THREE.Mesh(finGeo, champagneFinMat);
        fin.position.set(fx, FLOOR_HEIGHT * 0.5, fz);
        fin.rotation.y = rot;
        floorGroup.add(fin);
      }

      // Vertical mid-facade luxury slender brass ribs
      for (const rx of [-w * 0.24, 0, w * 0.24]) {
        const ribF = new THREE.Mesh(new THREE.BoxGeometry(0.11, FLOOR_HEIGHT - 0.12, 0.18), champagneFinMat);
        ribF.position.set(rx, FLOOR_HEIGHT * 0.52, d * 0.5 + 0.02);
        floorGroup.add(ribF);
      }

      // Wrap-around glass balcony balustrade on stepped terrace levels (T5, T8, T10)
      if (i === 5 || i === 8 || isCEO) {
        const railF = new THREE.Mesh(new THREE.BoxGeometry(w - chamfer * 1.4, 0.36, 0.06), glassRailMat);
        railF.position.set(0, 0.42, (d + 0.42) * 0.5);
        floorGroup.add(railF);

        // Corner landscaped olive planters visible right on the tower exterior!
        const px = w * 0.5 - chamfer * 0.72;
        const pz = d * 0.5 - chamfer * 0.65;
        this.addMiniPlanter(floorGroup, -px, 0.24, pz, isCEO ? 0.62 : 0.48);
        this.addMiniPlanter(floorGroup, px, 0.24, pz, isCEO ? 0.62 : 0.48);
      }

      // Luxury volumetric hover highlight wrap + bright gold wireframe border
      const highlightGroup = new THREE.Group();
      highlightGroup.visible = false;

      const highlightMat = new THREE.MeshBasicMaterial({
        color: 0xf4c158,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const highlightWrap = this.createExtrudedSlab(w + 0.74, d + 0.74, chamfer + 0.12, FLOOR_HEIGHT + 0.02, highlightMat);
      highlightGroup.add(highlightWrap);

      const edgesGeo = new THREE.EdgesGeometry(highlightWrap.geometry);
      const highlightEdgeMat = new THREE.LineBasicMaterial({
        color: 0xffe4a0,
        transparent: true,
        opacity: 0,
      });
      const edgeLines = new THREE.LineSegments(edgesGeo, highlightEdgeMat);
      highlightGroup.add(edgeLines);
      floorGroup.add(highlightGroup);

      // Flicker-free invisible raycast hitbox
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(w + 1.2, FLOOR_HEIGHT, d + 1.2),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = FLOOR_HEIGHT * 0.5;
      hitbox.userData = { type: 'tower-floor', floorNumber: i };
      floorGroup.add(hitbox);
      this.hitboxes.push(hitbox);

      this.group.add(floorGroup);

      this.floorEntries.set(i, {
        floorNumber: i,
        group: floorGroup,
        facadeMat,
        slabMat,
        highlightMat,
        highlightEdgeMat,
        highlightGroup,
        hitbox,
        baseY,
      });
    }
  }

  private buildCrownAndSignage(): void {
    const topY = PODIUM_HEIGHT + TOTAL_FLOORS * FLOOR_HEIGHT; // 25.5
    const crownGroup = new THREE.Group();
    crownGroup.position.y = topY;
    crownGroup.name = 'tt-group-double-crown';

    const bronzeCoreMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x101c2d,
        roughness: 0.28,
        metalness: 0.82,
      })
    );
    const champagneMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xe0ba6f,
        roughness: 0.22,
        metalness: 0.88,
      })
    );
    const haloMat = this.trackMaterial(new THREE.MeshBasicMaterial({ color: 0xffd888 }), 0.96);

    // Lower cantilevered cornice ring above Giám Đốc Thành's penthouse
    const lowerWing = this.createExtrudedSlab(16.2, 11.8, 1.6, 0.34, champagneMat);
    lowerWing.position.y = 0;
    crownGroup.add(lowerWing);
    const lowerHalo = this.createExtrudedSlab(15.6, 11.2, 1.5, 0.08, haloMat);
    lowerHalo.position.y = -0.06;
    crownGroup.add(lowerHalo);

    // Sculpted crown mechanical core wrapped in vertical louvers
    const core = this.createExtrudedSlab(14.2, 10.0, 1.4, 2.35, bronzeCoreMat);
    core.position.y = 0.34;
    crownGroup.add(core);

    // Upper sweeping luxury sky-crown canopy
    const upperWing = this.createExtrudedSlab(17.6, 12.8, 1.8, 0.42, champagneMat);
    upperWing.position.y = 2.68;
    crownGroup.add(upperWing);
    const upperHalo = this.createExtrudedSlab(17.0, 12.2, 1.7, 0.1, haloMat);
    upperHalo.position.y = 2.58;
    crownGroup.add(upperHalo);

    // Prominent illuminated "TT GROUP" signage mounted on front & rear crown fascias
    const signTex = createTTGroupSignTexture();
    const signMat = this.trackMaterial(
      new THREE.MeshBasicMaterial({
        map: signTex,
        transparent: true,
        depthWrite: false,
      }),
      1
    );
    const signFront = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.85), signMat);
    signFront.position.set(0, 1.52, 5.08);
    signFront.name = 'tt-group-sign-front';
    crownGroup.add(signFront);

    const signRear = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.85), signMat);
    signRear.rotation.y = Math.PI;
    signRear.position.set(0, 1.52, -5.08);
    crownGroup.add(signRear);

    // Twin-fin architectural illuminated spire
    for (const sx of [-0.55, 0.55]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.1, 0.45), champagneMat);
      fin.position.set(sx, 4.5, 0);
      crownGroup.add(fin);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), haloMat);
    beacon.position.set(0, 6.15, 0);
    crownGroup.add(beacon);

    this.group.add(crownGroup);
  }

  public getFloorCenterY(floorNumber: number): number {
    const clamped = Math.max(1, Math.min(TOTAL_FLOORS, floorNumber));
    return PODIUM_HEIGHT + (clamped - 0.5) * FLOOR_HEIGHT;
  }

  public setHoveredFloor(floorNumber: number | null): void {
    this.hoveredFloor = floorNumber;
    for (const [num, entry] of this.floorEntries.entries()) {
      const isActive = num === floorNumber;
      entry.highlightGroup.visible = isActive;
      entry.facadeMat.emissiveIntensity = isActive
        ? 1.65
        : num === TOTAL_FLOORS
        ? 1.15
        : 0.92;
      if (isActive) {
        entry.highlightMat.opacity = 0.24 * this.currentOpacity;
        entry.highlightEdgeMat.opacity = 0.96 * this.currentOpacity;
      } else {
        entry.highlightMat.opacity = 0;
        entry.highlightEdgeMat.opacity = 0;
      }
    }
  }

  public pulseFloor(floorNumber: number, intensity: number): void {
    const entry = this.floorEntries.get(floorNumber);
    if (!entry) return;
    entry.highlightGroup.visible = intensity > 0.02;
    entry.highlightMat.opacity = Math.min(0.62, intensity * 0.48);
    entry.highlightEdgeMat.opacity = Math.min(1, intensity);
    entry.facadeMat.emissiveIntensity = 0.92 + intensity * 1.15;
  }

  public setFloorDetached(floorNumber: number | null, liftOffset = 0): void {
    for (const [num, entry] of this.floorEntries.entries()) {
      entry.group.position.y = num === floorNumber ? entry.baseY + liftOffset : entry.baseY;
    }
  }

  public setTowerVisibility(opacity: number, yOffset = 0): void {
    this.currentOpacity = Math.max(0, Math.min(1, opacity));
    const visible = this.currentOpacity > 0.01;
    this.group.visible = visible;
    this.group.position.y = yOffset;

    for (const { mat, baseOpacity } of this.staticOpacityMaterials) {
      mat.opacity = baseOpacity * this.currentOpacity;
      mat.depthWrite = this.currentOpacity > 0.45;
    }

    for (const [num, entry] of this.floorEntries.entries()) {
      entry.facadeMat.opacity = this.currentOpacity;
      entry.facadeMat.depthWrite = this.currentOpacity > 0.45;
      entry.slabMat.opacity = this.currentOpacity;
      entry.slabMat.depthWrite = this.currentOpacity > 0.45;
      if (num === this.hoveredFloor) {
        entry.highlightMat.opacity = 0.24 * this.currentOpacity;
        entry.highlightEdgeMat.opacity = 0.96 * this.currentOpacity;
      }
    }
  }

  public update(elapsedSec: number): void {
    if (this.hoveredFloor !== null && this.currentOpacity > 0.2) {
      const entry = this.floorEntries.get(this.hoveredFloor);
      if (entry) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 4.5);
        entry.highlightMat.opacity = (0.18 + pulse * 0.14) * this.currentOpacity;
      }
    }
  }

  public dispose(): void {
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          for (const m of obj.material) m.dispose();
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}
