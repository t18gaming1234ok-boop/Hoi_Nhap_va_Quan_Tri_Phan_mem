import * as THREE from 'three';
import type { FloorMoodPreset } from '../data/gameStudioData';
import { createSkylineWindowTextures, createWaterNormalTexture } from './textures';

const MOOD_COLORS: Record<FloorMoodPreset, { top: number; mid: number; bot: number }> = {
  'sunset-gold': { top: 0x2b4166, mid: 0x876c74, bot: 0xdba063 },
  'daylight-coastal': { top: 0x4b89c4, mid: 0x9cc8e6, bot: 0xe8eff5 },
  'dark-studio': { top: 0x0b1524, mid: 0x162942, bot: 0x0d1929 },
  'twilight-city': { top: 0x0a1c36, mid: 0x1d406b, bot: 0x3b6088 },
  'warm-acoustic': { top: 0x0a1626, mid: 0x152538, bot: 0x261d24 },
  'sunset-vibrant': { top: 0x2d3a68, mid: 0x965f82, bot: 0xe89a64 },
  'night-executive': { top: 0x071222, mid: 0x0e2138, bot: 0x182b44 },
};

export class EnvironmentBuilder {
  public readonly group = new THREE.Group();
  public readonly skyMesh: THREE.Mesh;
  public readonly waterMesh: THREE.Mesh;
  public readonly skylineGroup = new THREE.Group();

  private skyMaterial: THREE.ShaderMaterial;
  private waterNormal: THREE.CanvasTexture;
  private skylineMaterials: THREE.MeshStandardMaterial[] = [];
  private shorelineMaterials: THREE.MeshBasicMaterial[] = [];
  private beaconMaterials: THREE.MeshBasicMaterial[] = [];
  private waterMaterial: THREE.MeshStandardMaterial;

  private studioBlend = 0;
  private envOpacity = 1;

  constructor() {
    this.group.name = 'twilight-environment';

    // 1. Custom Twilight Sky Dome with smooth Studio Navy blend uniform
    this.skyMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uStudioBlend: { value: 0 },
        uStudioTop: { value: new THREE.Color(0x051020) },
        uStudioMid: { value: new THREE.Color(0x091c34) },
        uStudioBot: { value: new THREE.Color(0x040d1a) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vWorldDir;
        uniform float uTime;
        uniform float uStudioBlend;
        uniform vec3 uStudioTop;
        uniform vec3 uStudioMid;
        uniform vec3 uStudioBot;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 4; i++) {
            v += amp * noise(p);
            p *= 2.02;
            amp *= 0.5;
          }
          return v;
        }

        void main() {
          float h = clamp(vWorldDir.y, -0.25, 1.0);
          float t = smoothstep(-0.05, 0.72, h);

          // Rich blue-hour coastal twilight sky matching luxury architectural film
          vec3 horizonCol = vec3(0.18, 0.48, 0.78);
          vec3 midCol = vec3(0.075, 0.28, 0.55);
          vec3 zenithCol = vec3(0.025, 0.085, 0.19);
          vec3 nadirCol = vec3(0.02, 0.06, 0.12);

          vec3 skyCol = mix(horizonCol, midCol, smoothstep(0.0, 0.34, t));
          skyCol = mix(skyCol, zenithCol, smoothstep(0.28, 0.92, t));
          if (h < 0.0) {
            skyCol = mix(horizonCol * 0.7, nadirCol, smoothstep(0.0, -0.2, h));
          }

          // Subtle soft golden-blue twilight horizon band glow behind skyline
          float horizonBand = exp(-abs(h - 0.02) * 14.0);
          skyCol += vec3(0.12, 0.20, 0.32) * horizonBand * 0.75;

          // Soft drifting twilight cloud wisps
          if (h > 0.0) {
            vec2 uv = vWorldDir.xz / (h + 0.18) * 1.45;
            uv.x += uTime * 0.008;
            float cloud = fbm(uv + vec2(3.1, 1.7));
            float cloudMask = smoothstep(0.46, 0.80, cloud) * smoothstep(0.02, 0.18, h) * (1.0 - smoothstep(0.42, 0.88, h));
            skyCol = mix(skyCol, vec3(0.32, 0.56, 0.82), cloudMask * 0.28);
          }

          // Studio backdrop tinted smoothly per Game Studio floor mood preset
          float sGrad = clamp(vWorldDir.y * 0.8 + 0.5, 0.0, 1.0);
          vec3 studioCol = mix(uStudioBot, uStudioMid, smoothstep(0.0, 0.52, sGrad));
          studioCol = mix(studioCol, uStudioTop, smoothstep(0.48, 1.0, sGrad));

          vec3 finalCol = mix(skyCol, studioCol, uStudioBlend);
          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
    });

    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(280, 48, 32), this.skyMaterial);
    this.skyMesh.name = 'twilight-sky-dome';
    this.group.add(this.skyMesh);

    // 2. Reflective Twilight Bay Water Plane
    this.waterNormal = createWaterNormalTexture();
    this.waterMaterial = new THREE.MeshStandardMaterial({
      color: 0x0b2547,
      emissive: 0x081a33,
      emissiveIntensity: 0.45,
      metalness: 0.86,
      roughness: 0.16,
      normalMap: this.waterNormal,
      normalScale: new THREE.Vector2(0.38, 0.38),
      transparent: true,
      opacity: 1,
    });

    this.waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(420, 420, 1, 1), this.waterMaterial);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.y = 0;
    this.waterMesh.receiveShadow = true;
    this.waterMesh.name = 'bay-water';
    this.group.add(this.waterMesh);

    // Subtle golden reflected shimmer lane directly beneath the hero tower
    const shimmerGeo = new THREE.PlaneGeometry(24, 52);
    const shimmerMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 1 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uOpacity;
        void main() {
          float dx = abs(vUv.x - 0.5) * 2.0;
          float ripple = sin(vUv.y * 90.0 + uTime * 2.2) * 0.5 + 0.5;
          float ripple2 = sin(vUv.y * 52.0 - uTime * 1.4 + vUv.x * 8.0) * 0.5 + 0.5;
          float mask = exp(-dx * dx * 5.0) * (1.0 - vUv.y) * smoothstep(0.0, 0.14, vUv.y);
          vec3 col = mix(vec3(0.95, 0.72, 0.32), vec3(0.45, 0.72, 0.98), vUv.y * 0.65);
          float alpha = mask * (0.14 + 0.18 * ripple * ripple2) * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const shimmer = new THREE.Mesh(shimmerGeo, shimmerMat);
    shimmer.rotation.x = -Math.PI / 2;
    shimmer.position.set(0, 0.03, 28);
    shimmer.name = 'water-shimmer';
    this.group.add(shimmer);
    this.shimmerMaterial = shimmerMat;

    // 3. Flanking Coastal City Skyline (curved left & right wings framing hero tower)
    this.buildSkyline();
    this.group.add(this.skylineGroup);
  }

  private shimmerMaterial: THREE.ShaderMaterial;

  private buildSkyline(): void {
    const skylineTexPool = [
      createSkylineWindowTextures(101),
      createSkylineWindowTextures(202),
      createSkylineWindowTextures(303),
      createSkylineWindowTextures(404),
      createSkylineWindowTextures(505),
    ];

    const darkRoofMat = new THREE.MeshStandardMaterial({
      color: 0x0d1b2e,
      roughness: 0.6,
      metalness: 0.4,
      transparent: true,
      opacity: 1,
    });
    this.skylineMaterials.push(darkRoofMat);

    // Shoreline quay embankments left & right
    const quayMat = new THREE.MeshStandardMaterial({
      color: 0x162438,
      roughness: 0.85,
      metalness: 0.15,
      transparent: true,
      opacity: 1,
    });
    this.skylineMaterials.push(quayMat);

    const lightStripMat = new THREE.MeshBasicMaterial({
      color: 0xffc873,
      transparent: true,
      opacity: 0.85,
    });
    this.shorelineMaterials.push(lightStripMat);

    const beaconMatRed = new THREE.MeshBasicMaterial({
      color: 0xff5a5a,
      transparent: true,
      opacity: 0.9,
    });
    this.beaconMaterials.push(beaconMatRed);

    const beaconMatGold = new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.85,
    });
    this.beaconMaterials.push(beaconMatGold);

    // Build distant left & right city clusters keeping central hero tower clear
    interface TowerSpec {
      x: number;
      z: number;
      w: number;
      d: number;
      h: number;
      texIdx: number;
      stepped?: boolean;
      rotY?: number;
    }

    const specs: TowerSpec[] = [
      // Left bayfront wing
      { x: -18, z: -20, w: 6.5, d: 6, h: 14, texIdx: 0, rotY: 0.12 },
      { x: -25, z: -18, w: 5.5, d: 5.5, h: 20, texIdx: 1, stepped: true, rotY: 0.18 },
      { x: -32, z: -22, w: 7.2, d: 6.2, h: 17, texIdx: 2, rotY: 0.22 },
      { x: -39, z: -16, w: 6.0, d: 5.8, h: 25, texIdx: 3, stepped: true, rotY: 0.28 },
      { x: -46, z: -20, w: 8.0, d: 6.5, h: 19, texIdx: 4, rotY: 0.34 },
      { x: -55, z: -18, w: 6.8, d: 6.0, h: 22, texIdx: 1, rotY: 0.38 },
      { x: -28, z: -34, w: 7.5, d: 7.0, h: 28, texIdx: 4, stepped: true },
      { x: -42, z: -36, w: 8.5, d: 7.2, h: 23, texIdx: 0 },
      { x: -58, z: -32, w: 9.0, d: 7.0, h: 18, texIdx: 2 },
      { x: -66, z: -14, w: 7.0, d: 6.5, h: 15, texIdx: 3, rotY: 0.48 },
      { x: -14, z: -38, w: 6.4, d: 6.0, h: 13, texIdx: 2 },
      { x: -35, z: -48, w: 8.8, d: 7.5, h: 21, texIdx: 3 },
      { x: -52, z: -48, w: 9.2, d: 7.0, h: 26, texIdx: 0, stepped: true },
      { x: -72, z: -26, w: 8.0, d: 7.0, h: 20, texIdx: 4 },
      // Forward left flank (visible from Room View looking left/front)
      { x: -34, z: 18, w: 6.2, d: 5.8, h: 16, texIdx: 0, rotY: -0.25 },
      { x: -44, z: 24, w: 7.0, d: 6.2, h: 21, texIdx: 2, stepped: true, rotY: -0.3 },
      { x: -56, z: 16, w: 8.0, d: 6.5, h: 14, texIdx: 4, rotY: -0.2 },

      // Right bayfront wing
      { x: 18, z: -18, w: 6.8, d: 6.0, h: 15, texIdx: 2, rotY: -0.14 },
      { x: 26, z: -20, w: 6.0, d: 5.8, h: 23, texIdx: 0, stepped: true, rotY: -0.18 },
      { x: 33, z: -16, w: 7.0, d: 6.2, h: 18, texIdx: 4, rotY: -0.24 },
      { x: 40, z: -22, w: 6.2, d: 6.0, h: 26, texIdx: 1, stepped: true, rotY: -0.3 },
      { x: 48, z: -18, w: 7.8, d: 6.5, h: 20, texIdx: 3, rotY: -0.35 },
      { x: 57, z: -20, w: 7.0, d: 6.0, h: 24, texIdx: 0, rotY: -0.4 },
      { x: 29, z: -36, w: 8.0, d: 7.0, h: 27, texIdx: 3, stepped: true },
      { x: 44, z: -38, w: 8.5, d: 7.0, h: 21, texIdx: 2 },
      { x: 60, z: -34, w: 9.0, d: 7.2, h: 17, texIdx: 1 },
      { x: 68, z: -14, w: 7.2, d: 6.4, h: 16, texIdx: 4, rotY: -0.5 },
      { x: 16, z: -40, w: 6.6, d: 6.2, h: 14, texIdx: 1 },
      { x: 38, z: -50, w: 9.0, d: 7.5, h: 22, texIdx: 0 },
      { x: 54, z: -50, w: 8.6, d: 7.2, h: 25, texIdx: 4, stepped: true },
      { x: 74, z: -28, w: 8.4, d: 7.0, h: 19, texIdx: 2 },
      // Forward right flank (distant skyline seen from panoramic room windows looking +Z!)
      { x: -16, z: 68, w: 7.5, d: 6.8, h: 24, texIdx: 1, stepped: true },
      { x: -29, z: 62, w: 8.0, d: 7.0, h: 19, texIdx: 3 },
      { x: -42, z: 66, w: 7.2, d: 6.5, h: 27, texIdx: 0, stepped: true },
      { x: 12, z: 72, w: 8.5, d: 7.2, h: 22, texIdx: 4 },
      { x: 26, z: 64, w: 7.4, d: 6.6, h: 28, texIdx: 2, stepped: true },
      { x: 39, z: 60, w: 8.2, d: 6.8, h: 18, texIdx: 1 },
      { x: 52, z: 68, w: 7.6, d: 7.0, h: 25, texIdx: 3 },
      { x: 34, z: 18, w: 6.2, d: 5.8, h: 16, texIdx: 3, rotY: 0.24 },
      { x: 46, z: 24, w: 7.2, d: 6.4, h: 21, texIdx: 1, stepped: true, rotY: 0.28 },
    ];

    const beaconGeo = new THREE.SphereGeometry(0.18, 8, 8);

    // Create shoreline deck strips for flanking wings
    const leftQuay = new THREE.Mesh(new THREE.BoxGeometry(66, 0.8, 34), quayMat);
    leftQuay.position.set(-45, 0.3, -24);
    leftQuay.rotation.y = 0.22;
    this.skylineGroup.add(leftQuay);

    const rightQuay = new THREE.Mesh(new THREE.BoxGeometry(66, 0.8, 34), quayMat);
    rightQuay.position.set(45, 0.3, -24);
    rightQuay.rotation.y = -0.22;
    this.skylineGroup.add(rightQuay);

    // Warm shoreline promenade accent glow lines
    const leftGlow = new THREE.Mesh(new THREE.BoxGeometry(66, 0.28, 0.45), lightStripMat);
    leftGlow.position.set(-41.5, 0.72, -7.2);
    leftGlow.rotation.y = 0.22;
    this.skylineGroup.add(leftGlow);

    const rightGlow = new THREE.Mesh(new THREE.BoxGeometry(66, 0.28, 0.45), lightStripMat);
    rightGlow.position.set(41.5, 0.72, -7.2);
    rightGlow.rotation.y = -0.22;
    this.skylineGroup.add(rightGlow);

    // Distant forward shoreline glow (seen through room windows looking +Z)
    const farQuay = new THREE.Mesh(new THREE.BoxGeometry(120, 0.8, 28), quayMat);
    farQuay.position.set(4, 0.3, 68);
    this.skylineGroup.add(farQuay);

    const farGlow = new THREE.Mesh(new THREE.BoxGeometry(118, 0.28, 0.45), lightStripMat);
    farGlow.position.set(4, 0.72, 54);
    this.skylineGroup.add(farGlow);

    for (const s of specs) {
      const tex = skylineTexPool[s.texIdx];
      const mat = new THREE.MeshStandardMaterial({
        map: tex.map,
        emissiveMap: tex.emissiveMap,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.78,
        roughness: 0.35,
        metalness: 0.55,
        transparent: true,
        opacity: 1,
      });
      this.skylineMaterials.push(mat);

      const tower = new THREE.Group();
      tower.position.set(s.x, 0, s.z);
      if (s.rotY) tower.rotation.y = s.rotY;

      const body = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), mat);
      body.position.y = s.h * 0.5;
      tower.add(body);

      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.2, 0.4, s.d + 0.2), darkRoofMat);
      roofCap.position.y = s.h + 0.2;
      tower.add(roofCap);

      if (s.stepped) {
        const crown = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.68, 2.2, s.d * 0.68), mat);
        crown.position.y = s.h + 1.1;
        tower.add(crown);

        const beacon = new THREE.Mesh(beaconGeo, s.texIdx % 2 === 0 ? beaconMatRed : beaconMatGold);
        beacon.position.set(0, s.h + 2.8, 0);
        tower.add(beacon);

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.8, 6), darkRoofMat);
        spire.position.set(0, s.h + 1.9, 0);
        tower.add(spire);
      }

      this.skylineGroup.add(tower);
    }

    // Subtle warm bayfront promenade light dots reflecting on water
    const lightDotGeo = new THREE.SphereGeometry(0.22, 6, 6);
    for (let i = -8; i <= 8; i++) {
      if (Math.abs(i) < 2) continue;
      const dot = new THREE.Mesh(lightDotGeo, beaconMatGold);
      const x = i * 4.2;
      const z = -9.5 - Math.abs(i) * 0.6;
      dot.position.set(x, 1.2, z);
      this.skylineGroup.add(dot);
    }
  }

  public setStudioBlend(blend: number): void {
    this.studioBlend = Math.max(0, Math.min(1, blend));
    this.skyMaterial.uniforms.uStudioBlend.value = this.studioBlend;
  }

  public setFloorMood(mood?: FloorMoodPreset): void {
    const preset = mood ? MOOD_COLORS[mood] : { top: 0x051020, mid: 0x091c34, bot: 0x040d1a };
    this.skyMaterial.uniforms.uStudioTop.value.setHex(preset.top);
    this.skyMaterial.uniforms.uStudioMid.value.setHex(preset.mid);
    this.skyMaterial.uniforms.uStudioBot.value.setHex(preset.bot);
  }

  public setEnvironmentOpacity(opacity: number, yOffset = 0): void {
    this.envOpacity = Math.max(0, Math.min(1, opacity));
    const visible = this.envOpacity > 0.01;
    this.skylineGroup.visible = visible;
    this.waterMesh.visible = visible;
    this.skylineGroup.position.y = yOffset;
    this.waterMesh.position.y = yOffset * 0.35;

    for (const m of this.skylineMaterials) {
      m.opacity = this.envOpacity;
      m.depthWrite = this.envOpacity > 0.4;
    }
    for (const m of this.shorelineMaterials) {
      m.opacity = this.envOpacity * 0.85;
    }
    for (const m of this.beaconMaterials) {
      m.opacity = this.envOpacity * 0.9;
    }
    this.waterMaterial.opacity = this.envOpacity;
    this.waterMaterial.depthWrite = this.envOpacity > 0.4;
    this.shimmerMaterial.uniforms.uOpacity.value = this.envOpacity;
  }

  public setSkylineForRoomView(active: boolean): void {
    // Keep surrounding twilight skyline visible slightly lower around the floating penthouse room so views through panoramic windows feel grounded high in the sky!
    if (active) {
      this.skylineGroup.visible = true;
      this.skylineGroup.position.y = -21;
      this.waterMesh.visible = true;
      this.waterMesh.position.y = -21;
      for (const m of this.skylineMaterials) {
        m.opacity = 1;
        m.depthWrite = true;
      }
      for (const m of this.shorelineMaterials) m.opacity = 0.9;
      for (const m of this.beaconMaterials) m.opacity = 0.95;
      this.waterMaterial.opacity = 1;
      this.waterMaterial.depthWrite = true;
      this.shimmerMaterial.uniforms.uOpacity.value = 0.4;
    } else {
      this.setEnvironmentOpacity(this.envOpacity, this.skylineGroup.position.y);
    }
  }

  public update(elapsedSec: number): void {
    this.skyMaterial.uniforms.uTime.value = elapsedSec;
    this.shimmerMaterial.uniforms.uTime.value = elapsedSec;
    this.waterNormal.offset.x = elapsedSec * 0.014;
    this.waterNormal.offset.y = elapsedSec * 0.009;
  }

  public dispose(): void {
    this.skyMesh.geometry.dispose();
    this.skyMaterial.dispose();
    this.waterMesh.geometry.dispose();
    this.waterMaterial.dispose();
    this.shimmerMaterial.dispose();
    for (const m of this.skylineMaterials) m.dispose();
    for (const m of this.shorelineMaterials) m.dispose();
    for (const m of this.beaconMaterials) m.dispose();
  }
}
