import * as THREE from 'three';

export type SeasonMode = 'default' | 'spring' | 'summer' | 'autumn' | 'winter';
export type WeatherCondition = 'clear' | 'rain' | 'storm' | 'night';
export type WeatherIntensity = 'light' | 'medium' | 'heavy';
export type WindStrength = 'calm' | 'breezy';

export interface WeatherState {
  season: SeasonMode;
  condition: WeatherCondition;
  intensity: WeatherIntensity;
  wind: WindStrength;
}

export const DEFAULT_WEATHER_STATE: WeatherState = {
  season: 'default',
  condition: 'clear',
  intensity: 'medium',
  wind: 'calm',
};

export interface ResolvedAtmosphere {
  zenith: number;
  mid: number;
  horizon: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fillColor: number;
  fillIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
  isLightSky: boolean;
}

interface VolumeBounds {
  halfX: number;
  minY: number;
  maxY: number;
  halfZ: number;
  groundY: number;
  scale: number;
}

const CAMPUS_BOUNDS: VolumeBounds = {
  halfX: 150,
  minY: -2,
  maxY: 75,
  halfZ: 120,
  groundY: 0.14,
  scale: 1.0,
};

const INTERIOR_BOUNDS: VolumeBounds = {
  halfX: 22,
  minY: -0.5,
  maxY: 16,
  halfZ: 18,
  groundY: 0.08,
  scale: 0.58,
};

const SAKURA_MAX = 650;
const MOTES_MAX = 360;
const LEAF_MAX = 560;
const SNOW_MAX = 1150;
const RAIN_MAX = 1400;
const RIPPLE_MAX = 95;
const STAR_COUNT = 950;
const FIREFLY_COUNT = 115;

const INTENSITY_FACTOR: Record<WeatherIntensity, number> = {
  light: 0.37,
  medium: 0.67,
  heavy: 1.0,
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createPetalGeometry(): THREE.BufferGeometry {
  // Sculpted cupped, softly notched 3D cherry blossom petal (~0.38m base size)
  const positions = new Float32Array([
    // base stem point
    0.0, 0.0, -0.18,
    // left mid-lower
    -0.11, 0.028, -0.05,
    // center spine mid
    0.0, -0.012, -0.01,
    // right mid-lower
    0.11, 0.028, -0.05,
    // left upper lobe
    -0.13, 0.052, 0.11,
    // center notch
    0.0, 0.024, 0.085,
    // right upper lobe
    0.13, 0.052, 0.11,
    // left tip
    -0.065, 0.04, 0.19,
    // right tip
    0.065, 0.04, 0.19,
  ]);
  const indices = [
    0, 1, 2,
    0, 2, 3,
    1, 4, 2,
    2, 4, 5,
    2, 5, 6,
    2, 6, 3,
    4, 7, 5,
    5, 8, 6,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLeafGeometry(): THREE.BufferGeometry {
  // Sculpted curved 3D autumn maple/ovate leaf (~0.46m span)
  const positions = new Float32Array([
    // petiole base
    0.0, 0.015, -0.22,
    // lower left lobe
    -0.19, 0.045, -0.09,
    // center vein mid
    0.0, -0.02, -0.02,
    // lower right lobe
    0.19, 0.045, -0.09,
    // main left wing tip
    -0.25, 0.075, 0.05,
    // upper left valley
    -0.09, 0.02, 0.07,
    // upper right valley
    0.09, 0.02, 0.07,
    // main right wing tip
    0.25, 0.075, 0.05,
    // upper left lobe
    -0.12, 0.055, 0.18,
    // upper right lobe
    0.12, 0.055, 0.18,
    // apex tip
    0.0, 0.08, 0.27,
  ]);
  const indices = [
    0, 1, 2,
    0, 2, 3,
    1, 4, 2,
    2, 4, 5,
    2, 5, 6,
    2, 6, 7,
    2, 7, 3,
    5, 8, 10,
    5, 10, 6,
    6, 10, 9,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSoftGlowTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, innerRgba);
    grad.addColorStop(0.32, midRgba);
    grad.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 29);
    halo.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    halo.addColorStop(0.28, 'rgba(235,246,255,0.72)');
    halo.addColorStop(0.62, 'rgba(210,232,255,0.22)');
    halo.addColorStop(1.0, 'rgba(210,232,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -23);
      ctx.stroke();

      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(-5.5, -16.5);
      ctx.moveTo(0, -11);
      ctx.lineTo(5.5, -16.5);
      ctx.moveTo(0, -17);
      ctx.lineTo(-4.0, -21.0);
      ctx.moveTo(0, -17);
      ctx.lineTo(4.0, -21.0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface PetalBuffers {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  rx: Float32Array;
  ry: Float32Array;
  rz: Float32Array;
  vrx: Float32Array;
  vry: Float32Array;
  vrz: Float32Array;
  speed: Float32Array;
  phase: Float32Array;
  sway: Float32Array;
  scale: Float32Array;
}

function createPetalBuffers(count: number, seed: number): PetalBuffers {
  const rng = mulberry32(seed);
  const b: PetalBuffers = {
    x: new Float32Array(count),
    y: new Float32Array(count),
    z: new Float32Array(count),
    rx: new Float32Array(count),
    ry: new Float32Array(count),
    rz: new Float32Array(count),
    vrx: new Float32Array(count),
    vry: new Float32Array(count),
    vrz: new Float32Array(count),
    speed: new Float32Array(count),
    phase: new Float32Array(count),
    sway: new Float32Array(count),
    scale: new Float32Array(count),
  };
  for (let i = 0; i < count; i++) {
    b.x[i] = rng() * 2 - 1;
    b.y[i] = rng();
    b.z[i] = rng() * 2 - 1;
    b.rx[i] = rng() * Math.PI * 2;
    b.ry[i] = rng() * Math.PI * 2;
    b.rz[i] = rng() * Math.PI * 2;
    b.vrx[i] = (rng() * 2 - 1) * 1.9;
    b.vry[i] = (rng() * 2 - 1) * 2.2;
    b.vrz[i] = (rng() * 2 - 1) * 1.6;
    b.speed[i] = 0.65 + rng() * 0.75;
    b.phase[i] = rng() * Math.PI * 2;
    b.sway[i] = 0.6 + rng() * 1.25;
    b.scale[i] = 0.75 + rng() * 0.65;
  }
  return b;
}

export class WeatherSystem {
  public readonly group = new THREE.Group();

  private state: WeatherState = { ...DEFAULT_WEATHER_STATE };
  private bounds: VolumeBounds = CAMPUS_BOUNDS;
  private isCampus = true;
  private reducedMotion = false;

  private dummy = new THREE.Object3D();
  private scratchColor = new THREE.Color();

  // Layer 1: Spring Sakura Petals
  private sakuraMesh: THREE.InstancedMesh;
  private sakuraMat: THREE.MeshStandardMaterial;
  private sakuraGeo: THREE.BufferGeometry;
  private sakuraData: PetalBuffers;

  // Layer 2: Summer Sun Motes
  private motesPoints: THREE.Points;
  private motesGeo: THREE.BufferGeometry;
  private motesMat: THREE.PointsMaterial;
  private motesTex: THREE.CanvasTexture;
  private motesPos: Float32Array;
  private motesPhase: Float32Array;
  private motesSpeed: Float32Array;

  // Layer 3: Autumn Maple Leaves
  private leafMesh: THREE.InstancedMesh;
  private leafMat: THREE.MeshStandardMaterial;
  private leafGeo: THREE.BufferGeometry;
  private leafData: PetalBuffers;

  // Layer 4: Winter Snowflakes
  private snowPoints: THREE.Points;
  private snowGeo: THREE.BufferGeometry;
  private snowMat: THREE.PointsMaterial;
  private snowTex: THREE.CanvasTexture;
  private snowPos: Float32Array;
  private snowPhase: Float32Array;
  private snowSpeed: Float32Array;

  // Layer 5: Rain / Storm Streaks + Ripples + Lightning
  private rainLines: THREE.LineSegments;
  private rainGeo: THREE.BufferGeometry;
  private rainMat: THREE.LineBasicMaterial;
  private rainPos: Float32Array;
  private rainBaseX: Float32Array;
  private rainBaseY: Float32Array;
  private rainBaseZ: Float32Array;
  private rainSpeed: Float32Array;

  private rippleMesh: THREE.InstancedMesh;
  private rippleGeo: THREE.RingGeometry;
  private rippleMat: THREE.MeshBasicMaterial;
  private rippleX: Float32Array;
  private rippleZ: Float32Array;
  private rippleLife: Float32Array;
  private rippleSpeed: Float32Array;

  private lightningTimer = 5.5;
  private lightningFlash = 0;
  private lightningEchoTimer = 0;
  private lightningRng = mulberry32(99173);

  // Layer 6: Starry Night Dome + Fireflies
  private starsPoints: THREE.Points;
  private starsGeo: THREE.BufferGeometry;
  private starsMat: THREE.PointsMaterial;
  private starsTex: THREE.CanvasTexture;

  private fireflyPoints: THREE.Points;
  private fireflyGeo: THREE.BufferGeometry;
  private fireflyMat: THREE.PointsMaterial;
  private fireflyPos: Float32Array;
  private fireflyBaseX: Float32Array;
  private fireflyBaseY: Float32Array;
  private fireflyBaseZ: Float32Array;
  private fireflyPhase: Float32Array;

  constructor() {
    this.group.name = 'weather-atmosphere-system';
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    // --- 1. Sakura Petals (Hoa đào) ---
    this.sakuraGeo = createPetalGeometry();
    this.sakuraMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.0,
      emissive: 0xff6b9e,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    });
    this.sakuraMesh = new THREE.InstancedMesh(this.sakuraGeo, this.sakuraMat, SAKURA_MAX);
    this.sakuraMesh.frustumCulled = false;
    this.sakuraMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sakuraData = createPetalBuffers(SAKURA_MAX, 10241);
    const sakuraPalette = [0xff8db5, 0xffbdd4, 0xf2689a, 0xffd6e6, 0xf77ea9];
    const rngS = mulberry32(7103);
    for (let i = 0; i < SAKURA_MAX; i++) {
      this.scratchColor.setHex(sakuraPalette[Math.floor(rngS() * sakuraPalette.length)]);
      this.sakuraMesh.setColorAt(i, this.scratchColor);
    }
    if (this.sakuraMesh.instanceColor) this.sakuraMesh.instanceColor.needsUpdate = true;
    this.sakuraMesh.visible = false;
    this.group.add(this.sakuraMesh);

    // --- 2. Summer Sun Motes (Nắng hè) ---
    this.motesTex = createSoftGlowTexture('rgba(255,250,224,1)', 'rgba(255,220,128,0.46)');
    this.motesGeo = new THREE.BufferGeometry();
    this.motesPos = new Float32Array(MOTES_MAX * 3);
    const motesColors = new Float32Array(MOTES_MAX * 3);
    this.motesPhase = new Float32Array(MOTES_MAX);
    this.motesSpeed = new Float32Array(MOTES_MAX);
    const rngM = mulberry32(20411);
    const motePalette = [0xfff4cc, 0xffe194, 0xffefba, 0xfff8e2];
    for (let i = 0; i < MOTES_MAX; i++) {
      this.motesPos[i * 3] = (rngM() * 2 - 1) * this.bounds.halfX;
      this.motesPos[i * 3 + 1] =
        this.bounds.minY + rngM() * (this.bounds.maxY - this.bounds.minY);
      this.motesPos[i * 3 + 2] = (rngM() * 2 - 1) * this.bounds.halfZ;
      this.motesPhase[i] = rngM() * Math.PI * 2;
      this.motesSpeed[i] = 0.55 + rngM() * 0.9;
      this.scratchColor.setHex(motePalette[Math.floor(rngM() * motePalette.length)]);
      motesColors[i * 3] = this.scratchColor.r;
      motesColors[i * 3 + 1] = this.scratchColor.g;
      motesColors[i * 3 + 2] = this.scratchColor.b;
    }
    this.motesGeo.setAttribute('position', new THREE.BufferAttribute(this.motesPos, 3));
    this.motesGeo.setAttribute('color', new THREE.BufferAttribute(motesColors, 3));
    this.motesMat = new THREE.PointsMaterial({
      size: 1.25,
      map: this.motesTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.motesPoints = new THREE.Points(this.motesGeo, this.motesMat);
    this.motesPoints.frustumCulled = false;
    this.motesPoints.visible = false;
    this.group.add(this.motesPoints);

    // --- 3. Autumn Maple Leaves (Lá vàng) ---
    this.leafGeo = createLeafGeometry();
    this.leafMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.0,
      emissive: 0x993d10,
      emissiveIntensity: 0.18,
      side: THREE.DoubleSide,
    });
    this.leafMesh = new THREE.InstancedMesh(this.leafGeo, this.leafMat, LEAF_MAX);
    this.leafMesh.frustumCulled = false;
    this.leafMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.leafData = createPetalBuffers(LEAF_MAX, 33071);
    const leafPalette = [0xf2b535, 0xe4752a, 0xc93d2b, 0xda9124, 0xb34a20, 0xf6c952];
    const rngL = mulberry32(4191);
    for (let i = 0; i < LEAF_MAX; i++) {
      this.scratchColor.setHex(leafPalette[Math.floor(rngL() * leafPalette.length)]);
      this.leafMesh.setColorAt(i, this.scratchColor);
    }
    if (this.leafMesh.instanceColor) this.leafMesh.instanceColor.needsUpdate = true;
    this.leafMesh.visible = false;
    this.group.add(this.leafMesh);

    // --- 4. Winter Snowflakes (Tuyết rơi) ---
    this.snowTex = createSnowflakeTexture();
    this.snowGeo = new THREE.BufferGeometry();
    this.snowPos = new Float32Array(SNOW_MAX * 3);
    this.snowPhase = new Float32Array(SNOW_MAX);
    this.snowSpeed = new Float32Array(SNOW_MAX);
    const rngW = mulberry32(55213);
    for (let i = 0; i < SNOW_MAX; i++) {
      this.snowPos[i * 3] = (rngW() * 2 - 1) * this.bounds.halfX;
      this.snowPos[i * 3 + 1] =
        this.bounds.minY + rngW() * (this.bounds.maxY - this.bounds.minY);
      this.snowPos[i * 3 + 2] = (rngW() * 2 - 1) * this.bounds.halfZ;
      this.snowPhase[i] = rngW() * Math.PI * 2;
      this.snowSpeed[i] = 0.65 + rngW() * 0.95;
    }
    this.snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPos, 3));
    this.snowMat = new THREE.PointsMaterial({
      size: 0.95,
      map: this.snowTex,
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.snowPoints = new THREE.Points(this.snowGeo, this.snowMat);
    this.snowPoints.frustumCulled = false;
    this.snowPoints.visible = false;
    this.group.add(this.snowPoints);

    // --- 5. Rain & Storm Streaks ---
    this.rainGeo = new THREE.BufferGeometry();
    this.rainPos = new Float32Array(RAIN_MAX * 2 * 3);
    this.rainBaseX = new Float32Array(RAIN_MAX);
    this.rainBaseY = new Float32Array(RAIN_MAX);
    this.rainBaseZ = new Float32Array(RAIN_MAX);
    this.rainSpeed = new Float32Array(RAIN_MAX);
    const rngR = mulberry32(88317);
    for (let i = 0; i < RAIN_MAX; i++) {
      this.rainBaseX[i] = rngR() * 2 - 1;
      this.rainBaseY[i] = rngR();
      this.rainBaseZ[i] = rngR() * 2 - 1;
      this.rainSpeed[i] = 0.8 + rngR() * 0.45;
    }
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xcbe0f5,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.group.add(this.rainLines);

    // Expanding ground/water ripple rings
    this.rippleGeo = new THREE.RingGeometry(0.18, 0.27, 20);
    this.rippleGeo.rotateX(-Math.PI / 2);
    this.rippleMat = new THREE.MeshBasicMaterial({
      color: 0xd8ecff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.rippleMesh = new THREE.InstancedMesh(this.rippleGeo, this.rippleMat, RIPPLE_MAX);
    this.rippleMesh.frustumCulled = false;
    this.rippleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.rippleX = new Float32Array(RIPPLE_MAX);
    this.rippleZ = new Float32Array(RIPPLE_MAX);
    this.rippleLife = new Float32Array(RIPPLE_MAX);
    this.rippleSpeed = new Float32Array(RIPPLE_MAX);
    const rngP = mulberry32(66109);
    for (let i = 0; i < RIPPLE_MAX; i++) {
      this.rippleX[i] = rngP() * 2 - 1;
      this.rippleZ[i] = rngP() * 2 - 1;
      this.rippleLife[i] = rngP();
      this.rippleSpeed[i] = 0.72 + rngP() * 0.6;
    }
    this.rippleMesh.visible = false;
    this.group.add(this.rippleMesh);

    // --- 6. Starry Night Dome + Warm Fireflies ---
    this.starsTex = createSoftGlowTexture('rgba(255,255,255,1)', 'rgba(186,216,255,0.52)');
    this.starsGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(STAR_COUNT * 3);
    const starCol = new Float32Array(STAR_COUNT * 3);
    const rngSt = mulberry32(91813);
    const starPalette = [0xffffff, 0xd8e8ff, 0xffe8c2, 0xc4dcff];
    for (let i = 0; i < STAR_COUNT; i++) {
      const u = rngSt();
      const v = rngSt();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(0.06 + v * 0.94); // upper hemisphere above horizon
      const r = 365;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      this.scratchColor.setHex(starPalette[Math.floor(rngSt() * starPalette.length)]);
      starCol[i * 3] = this.scratchColor.r;
      starCol[i * 3 + 1] = this.scratchColor.g;
      starCol[i * 3 + 2] = this.scratchColor.b;
    }
    this.starsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    this.starsMat = new THREE.PointsMaterial({
      size: 2.8,
      map: this.starsTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    });
    this.starsPoints = new THREE.Points(this.starsGeo, this.starsMat);
    this.starsPoints.frustumCulled = false;
    this.starsPoints.visible = false;
    this.group.add(this.starsPoints);

    // Warm hovering fireflies
    this.fireflyGeo = new THREE.BufferGeometry();
    this.fireflyPos = new Float32Array(FIREFLY_COUNT * 3);
    this.fireflyBaseX = new Float32Array(FIREFLY_COUNT);
    this.fireflyBaseY = new Float32Array(FIREFLY_COUNT);
    this.fireflyBaseZ = new Float32Array(FIREFLY_COUNT);
    this.fireflyPhase = new Float32Array(FIREFLY_COUNT);
    const rngF = mulberry32(77351);
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      this.fireflyBaseX[i] = rngF() * 2 - 1;
      this.fireflyBaseY[i] = rngF();
      this.fireflyBaseZ[i] = rngF() * 2 - 1;
      this.fireflyPhase[i] = rngF() * Math.PI * 2;
    }
    this.fireflyGeo.setAttribute('position', new THREE.BufferAttribute(this.fireflyPos, 3));
    this.fireflyMat = new THREE.PointsMaterial({
      size: 1.45,
      map: this.motesTex,
      color: 0xffd978,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.fireflyPoints = new THREE.Points(this.fireflyGeo, this.fireflyMat);
    this.fireflyPoints.frustumCulled = false;
    this.fireflyPoints.visible = false;
    this.group.add(this.fireflyPoints);

    this.applyVisibility();
  }

  public getState(): WeatherState {
    return { ...this.state };
  }

  public isDefault(): boolean {
    return this.state.season === 'default' && this.state.condition === 'clear';
  }

  public getLightningFlash(): number {
    return this.lightningFlash;
  }

  public setSceneScale(isCampus: boolean): void {
    this.isCampus = isCampus;
    this.bounds = isCampus ? CAMPUS_BOUNDS : INTERIOR_BOUNDS;
    this.motesMat.size = 1.25 * (isCampus ? 1.0 : 0.55);
    this.snowMat.size = 0.95 * (isCampus ? 1.0 : 0.55);
    this.fireflyMat.size = 1.45 * (isCampus ? 1.0 : 0.52);

    // Reseed particles nicely inside the new volume
    const b = this.bounds;
    const rng = mulberry32(isCampus ? 20411 : 40823);
    for (let i = 0; i < MOTES_MAX; i++) {
      this.motesPos[i * 3] = (rng() * 2 - 1) * b.halfX;
      this.motesPos[i * 3 + 1] = b.minY + rng() * (b.maxY - b.minY);
      this.motesPos[i * 3 + 2] = (rng() * 2 - 1) * b.halfZ;
    }
    this.motesGeo.attributes.position.needsUpdate = true;
    for (let i = 0; i < SNOW_MAX; i++) {
      this.snowPos[i * 3] = (rng() * 2 - 1) * b.halfX;
      this.snowPos[i * 3 + 1] = b.minY + rng() * (b.maxY - b.minY);
      this.snowPos[i * 3 + 2] = (rng() * 2 - 1) * b.halfZ;
    }
    this.snowGeo.attributes.position.needsUpdate = true;
  }

  public setState(partial: Partial<WeatherState>): void {
    this.state = { ...this.state, ...partial };
    if (this.state.condition !== 'storm') {
      this.lightningFlash = 0;
      this.lightningEchoTimer = 0;
    }
    this.applyVisibility();
  }

  private applyVisibility(): void {
    const f = INTENSITY_FACTOR[this.state.intensity];
    const { season, condition } = this.state;

    this.sakuraMesh.visible = season === 'spring';
    this.sakuraMesh.count = Math.round(SAKURA_MAX * f);

    this.motesPoints.visible = season === 'summer' && condition !== 'storm';
    this.motesGeo.setDrawRange(0, Math.round(MOTES_MAX * f));

    this.leafMesh.visible = season === 'autumn';
    this.leafMesh.count = Math.round(LEAF_MAX * f);

    this.snowPoints.visible = season === 'winter';
    this.snowGeo.setDrawRange(0, Math.round(SNOW_MAX * f));

    const raining = condition === 'rain' || condition === 'storm';
    this.rainLines.visible = raining;
    const rainFactor = condition === 'storm' ? Math.min(1.0, f * 1.18) : f * 0.78;
    this.rainGeo.setDrawRange(0, Math.round(RAIN_MAX * rainFactor) * 2);
    this.rainMat.opacity = condition === 'storm' ? 0.56 : 0.4;

    this.rippleMesh.visible = raining;
    this.rippleMesh.count = Math.round(RIPPLE_MAX * rainFactor);

    const isNight = condition === 'night';
    this.starsPoints.visible = isNight;
    this.fireflyPoints.visible = isNight;
    this.fireflyGeo.setDrawRange(0, Math.round(FIREFLY_COUNT * (0.45 + f * 0.55)));
  }

  public resolveAtmosphere(base: ResolvedAtmosphere, isCampus: boolean): ResolvedAtmosphere {
    const { season, condition } = this.state;
    if (season === 'default' && condition === 'clear') {
      return { ...base };
    }

    let atmo: ResolvedAtmosphere = { ...base };

    // Season presets
    if (season === 'spring') {
      atmo = {
        ...atmo,
        zenith: 0x4c79b0,
        mid: 0x99bddb,
        horizon: 0xf4dbe3,
        fog: 0xebd7df,
        fogNear: isCampus ? 130 : 62,
        fogFar: isCampus ? 350 : 185,
        sunColor: 0xfff0e6,
        sunIntensity: 2.25,
        sunPos: isCampus ? [64, 58, 56] : [26, 42, 30],
        hemiSky: 0xdcebf7,
        hemiGround: 0x806e68,
        hemiIntensity: 1.08,
        fillColor: 0xf7dce6,
        fillIntensity: 0.65,
        rimColor: 0xffc6d4,
        rimIntensity: 0.5,
        exposure: 1.02,
        isLightSky: true,
      };
    } else if (season === 'summer') {
      atmo = {
        ...atmo,
        zenith: 0x1e66b8,
        mid: 0x62a8e2,
        horizon: 0xdff0fb,
        fog: 0xcbe3f4,
        fogNear: isCampus ? 155 : 70,
        fogFar: isCampus ? 400 : 210,
        sunColor: 0xfff6dc,
        sunIntensity: 2.6,
        sunPos: isCampus ? [56, 76, 48] : [24, 50, 28],
        hemiSky: 0xcce6ff,
        hemiGround: 0x6e6a5e,
        hemiIntensity: 1.15,
        fillColor: 0x8cc9f8,
        fillIntensity: 0.68,
        rimColor: 0xffe49e,
        rimIntensity: 0.48,
        exposure: 1.02,
        isLightSky: true,
      };
    } else if (season === 'autumn') {
      atmo = {
        ...atmo,
        zenith: 0x26355a,
        mid: 0x7b5d6c,
        horizon: 0xf0a668,
        fog: 0xc98c68,
        fogNear: isCampus ? 120 : 56,
        fogFar: isCampus ? 320 : 165,
        sunColor: 0xffc27d,
        sunIntensity: 2.25,
        sunPos: isCampus ? [82, 34, 42] : [36, 28, 22],
        hemiSky: 0xd6b099,
        hemiGround: 0x573b2c,
        hemiIntensity: 0.94,
        fillColor: 0x8b9fc4,
        fillIntensity: 0.56,
        rimColor: 0xff9452,
        rimIntensity: 0.68,
        exposure: 1.04,
        isLightSky: false,
      };
    } else if (season === 'winter') {
      atmo = {
        ...atmo,
        zenith: 0x5c7c9e,
        mid: 0xa4bdd4,
        horizon: 0xe6eff7,
        fog: 0xd9e5f0,
        fogNear: isCampus ? 110 : 58,
        fogFar: isCampus ? 305 : 175,
        sunColor: 0xeaf4ff,
        sunIntensity: 1.95,
        sunPos: isCampus ? [-48, 48, 56] : [-24, 38, 30],
        hemiSky: 0xddeaf6,
        hemiGround: 0x6f7c8a,
        hemiIntensity: 1.12,
        fillColor: 0xb7d2ec,
        fillIntensity: 0.72,
        rimColor: 0xd7ecff,
        rimIntensity: 0.45,
        exposure: 1.0,
        isLightSky: true,
      };
    }

    // Condition overlays (compose seamlessly with any season)
    if (condition === 'rain') {
      atmo = {
        ...atmo,
        zenith: 0x2a3b4f,
        mid: 0x566b80,
        horizon: 0x8ea0b2,
        fog: 0x8395a8,
        fogNear: isCampus ? 82 : 44,
        fogFar: isCampus ? 255 : 140,
        sunColor: 0xd6e4f2,
        sunIntensity: 1.18,
        hemiSky: 0x8ea8c2,
        hemiGround: 0x3b444f,
        hemiIntensity: 0.92,
        fillColor: 0x7a99b8,
        fillIntensity: 0.68,
        rimColor: 0xa4c2de,
        rimIntensity: 0.42,
        exposure: 0.98,
        isLightSky: false,
      };
    } else if (condition === 'storm') {
      atmo = {
        ...atmo,
        zenith: 0x101926,
        mid: 0x243347,
        horizon: 0x45566b,
        fog: 0x38485c,
        fogNear: isCampus ? 68 : 38,
        fogFar: isCampus ? 225 : 128,
        sunColor: 0xaec6e6,
        sunIntensity: 0.78,
        hemiSky: 0x5c728c,
        hemiGround: 0x222b36,
        hemiIntensity: 0.72,
        fillColor: 0x547aa3,
        fillIntensity: 0.64,
        rimColor: 0x87b7eb,
        rimIntensity: 0.56,
        exposure: 0.94,
        isLightSky: false,
      };
    } else if (condition === 'night') {
      atmo = {
        ...atmo,
        zenith: 0x050b18,
        mid: 0x0d1b34,
        horizon: 0x1e3052,
        fog: 0x0f1c33,
        fogNear: isCampus ? 96 : 50,
        fogFar: isCampus ? 290 : 155,
        sunColor: 0xa8c8ff,
        sunIntensity: 1.05,
        sunPos: isCampus ? [-54, 62, 48] : [-26, 40, 28],
        hemiSky: 0x4c6fa8,
        hemiGround: 0x1c212b,
        hemiIntensity: 0.74,
        fillColor: 0xffc682,
        fillIntensity: 0.62,
        rimColor: 0x7cb2f5,
        rimIntensity: 0.54,
        exposure: 1.04,
        isLightSky: false,
      };
    }

    return atmo;
  }

  public update(dt: number, elapsed: number): void {
    const motionScale = this.reducedMotion ? 0.25 : 1.0;
    const step = dt * motionScale;
    const windMul = this.state.wind === 'breezy' ? 2.45 : 1.0;
    const windX = (this.isCampus ? 2.8 : 1.05) * windMul;
    const windZ = (this.isCampus ? 1.15 : 0.45) * windMul;
    const b = this.bounds;
    const spanY = b.maxY - b.minY;

    // 1. Update Spring Sakura Petals
    if (this.sakuraMesh.visible) {
      const d = this.sakuraData;
      const count = this.sakuraMesh.count;
      const fallSpeed = this.isCampus ? 2.45 : 1.2;
      const pScale = b.scale * (this.isCampus ? 1.48 : 1.18);
      for (let i = 0; i < count; i++) {
        let ny = d.y[i] - ((fallSpeed * d.speed[i]) / spanY) * step;
        let nx = d.x[i] + ((windX * 0.42 + Math.sin(elapsed * d.sway[i] + d.phase[i]) * (this.isCampus ? 2.6 : 0.9)) / b.halfX) * step;
        let nz = d.z[i] + ((windZ * 0.35 + Math.cos(elapsed * d.sway[i] * 0.8 + d.phase[i]) * (this.isCampus ? 1.8 : 0.6)) / b.halfZ) * step;
        if (ny < 0) ny += 1;
        if (nx > 1) nx -= 2;
        if (nx < -1) nx += 2;
        if (nz > 1) nz -= 2;
        if (nz < -1) nz += 2;
        d.x[i] = nx;
        d.y[i] = ny;
        d.z[i] = nz;
        d.rx[i] += d.vrx[i] * step;
        d.ry[i] += d.vry[i] * step;
        d.rz[i] += d.vrz[i] * step;

        this.dummy.position.set(nx * b.halfX, b.minY + ny * spanY, nz * b.halfZ);
        this.dummy.rotation.set(d.rx[i], d.ry[i], d.rz[i]);
        const s = d.scale[i] * pScale;
        this.dummy.scale.set(s, s, s);
        this.dummy.updateMatrix();
        this.sakuraMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.sakuraMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Update Summer Sun Motes
    if (this.motesPoints.visible) {
      const count = this.motesGeo.drawRange.count;
      const arr = this.motesPos;
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        arr[idx] += (windX * 0.28 + Math.sin(elapsed * 0.6 + this.motesPhase[i]) * 0.9) * step;
        arr[idx + 1] += (0.55 + this.motesSpeed[i] * 0.45) * step;
        arr[idx + 2] += (windZ * 0.2 + Math.cos(elapsed * 0.5 + this.motesPhase[i]) * 0.7) * step;
        if (arr[idx + 1] > b.maxY) arr[idx + 1] = b.minY;
        if (arr[idx] > b.halfX) arr[idx] -= b.halfX * 2;
        if (arr[idx] < -b.halfX) arr[idx] += b.halfX * 2;
        if (arr[idx + 2] > b.halfZ) arr[idx + 2] -= b.halfZ * 2;
        if (arr[idx + 2] < -b.halfZ) arr[idx + 2] += b.halfZ * 2;
      }
      this.motesGeo.attributes.position.needsUpdate = true;
      this.motesMat.opacity = 0.62 + 0.18 * Math.sin(elapsed * 1.3);
    }

    // 3. Update Autumn Maple Leaves
    if (this.leafMesh.visible) {
      const d = this.leafData;
      const count = this.leafMesh.count;
      const fallSpeed = this.isCampus ? 3.2 : 1.55;
      const lScale = b.scale * (this.isCampus ? 1.18 : 0.85);
      for (let i = 0; i < count; i++) {
        let ny = d.y[i] - ((fallSpeed * d.speed[i]) / spanY) * step;
        const swirl = Math.sin(elapsed * d.sway[i] * 1.15 + d.phase[i]);
        let nx = d.x[i] + ((windX * 0.65 + swirl * (this.isCampus ? 3.6 : 1.2)) / b.halfX) * step;
        let nz = d.z[i] + ((windZ * 0.48 + Math.cos(elapsed * d.sway[i] * 0.9 + d.phase[i]) * (this.isCampus ? 2.4 : 0.85)) / b.halfZ) * step;
        if (ny < 0) ny += 1;
        if (nx > 1) nx -= 2;
        if (nx < -1) nx += 2;
        if (nz > 1) nz -= 2;
        if (nz < -1) nz += 2;
        d.x[i] = nx;
        d.y[i] = ny;
        d.z[i] = nz;
        d.rx[i] += d.vrx[i] * 1.3 * step;
        d.ry[i] += d.vry[i] * 1.1 * step;
        d.rz[i] += d.vrz[i] * 1.4 * step;

        this.dummy.position.set(nx * b.halfX, b.minY + ny * spanY, nz * b.halfZ);
        this.dummy.rotation.set(d.rx[i], d.ry[i], d.rz[i]);
        const s = d.scale[i] * lScale;
        this.dummy.scale.set(s, s, s);
        this.dummy.updateMatrix();
        this.leafMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.leafMesh.instanceMatrix.needsUpdate = true;
    }

    // 4. Update Winter Snowflakes
    if (this.snowPoints.visible) {
      const count = this.snowGeo.drawRange.count;
      const arr = this.snowPos;
      const fall = this.isCampus ? 3.4 : 1.6;
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        const ph = this.snowPhase[i];
        arr[idx] += (windX * 0.36 + Math.sin(elapsed * 0.95 + ph) * (this.isCampus ? 1.55 : 0.55)) * step;
        arr[idx + 1] -= fall * this.snowSpeed[i] * step;
        arr[idx + 2] += (windZ * 0.28 + Math.cos(elapsed * 0.78 + ph) * (this.isCampus ? 1.15 : 0.4)) * step;
        if (arr[idx + 1] < b.minY) arr[idx + 1] += spanY;
        if (arr[idx] > b.halfX) arr[idx] -= b.halfX * 2;
        if (arr[idx] < -b.halfX) arr[idx] += b.halfX * 2;
        if (arr[idx + 2] > b.halfZ) arr[idx + 2] -= b.halfZ * 2;
        if (arr[idx + 2] < -b.halfZ) arr[idx + 2] += b.halfZ * 2;
      }
      this.snowGeo.attributes.position.needsUpdate = true;
    }

    // 5. Update Rain / Storm Streaks + Ripples + Lightning
    if (this.rainLines.visible) {
      const isStorm = this.state.condition === 'storm';
      const count = this.rainGeo.drawRange.count / 2;
      const fallRate = (isStorm ? 46 : 33) * (this.isCampus ? 1.0 : 0.62);
      const streakLen = (isStorm ? 3.1 : 2.1) * (this.isCampus ? 1.0 : 0.55);
      const slX = (windX * (isStorm ? 0.34 : 0.2)) / (this.isCampus ? 1.0 : 0.6);
      const slZ = (windZ * (isStorm ? 0.25 : 0.14)) / (this.isCampus ? 1.0 : 0.6);
      const arr = this.rainPos;

      for (let i = 0; i < count; i++) {
        let ny = this.rainBaseY[i] - ((fallRate * this.rainSpeed[i]) / spanY) * step;
        let nx = this.rainBaseX[i] + (slX * step) / b.halfX;
        let nz = this.rainBaseZ[i] + (slZ * step) / b.halfZ;
        if (ny < 0) ny += 1;
        if (nx > 1) nx -= 2;
        if (nx < -1) nx += 2;
        if (nz > 1) nz -= 2;
        if (nz < -1) nz += 2;
        this.rainBaseX[i] = nx;
        this.rainBaseY[i] = ny;
        this.rainBaseZ[i] = nz;

        const wx = nx * b.halfX;
        const wy = b.minY + ny * spanY;
        const wz = nz * b.halfZ;
        const vi = i * 6;
        arr[vi] = wx;
        arr[vi + 1] = wy;
        arr[vi + 2] = wz;
        arr[vi + 3] = wx - slX * streakLen * 0.28;
        arr[vi + 4] = wy + streakLen;
        arr[vi + 5] = wz - slZ * streakLen * 0.28;
      }
      this.rainGeo.attributes.position.needsUpdate = true;

      // Water/ground ripples
      const rCount = this.rippleMesh.count;
      const rScaleBase = this.isCampus ? 1.8 : 0.72;
      for (let i = 0; i < rCount; i++) {
        let life = this.rippleLife[i] + this.rippleSpeed[i] * step * (isStorm ? 1.15 : 0.85);
        if (life >= 1) {
          life -= 1;
          this.rippleX[i] = this.lightningRng() * 2 - 1;
          this.rippleZ[i] = this.lightningRng() * 2 - 1;
        }
        this.rippleLife[i] = life;
        const rad = rScaleBase * (0.28 + life * 2.35);
        this.dummy.position.set(
          this.rippleX[i] * b.halfX * 0.92,
          b.groundY,
          this.rippleZ[i] * b.halfZ * 0.92
        );
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(rad, 1, rad);
        this.dummy.updateMatrix();
        this.rippleMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.rippleMesh.instanceMatrix.needsUpdate = true;
      this.rippleMat.opacity = isStorm ? 0.36 : 0.28;

      // Lightning flash envelope (storm only, respects prefers-reduced-motion)
      if (isStorm && !this.reducedMotion) {
        this.lightningFlash *= Math.exp(-dt * 9.5);
        if (this.lightningFlash < 0.002) this.lightningFlash = 0;

        if (this.lightningEchoTimer > 0) {
          this.lightningEchoTimer -= dt;
          if (this.lightningEchoTimer <= 0) {
            this.lightningFlash = 0.62;
          }
        } else {
          this.lightningTimer -= dt;
          if (this.lightningTimer <= 0) {
            this.lightningFlash = 0.92;
            this.lightningEchoTimer = 0.14 + this.lightningRng() * 0.1;
            this.lightningTimer = 4.5 + this.lightningRng() * 5.0;
          }
        }
      } else {
        this.lightningFlash = 0;
      }
    }

    // 6. Update Night Stars Twinkle & Fireflies
    if (this.starsPoints.visible) {
      this.starsMat.opacity = this.reducedMotion ? 0.86 : 0.78 + 0.14 * Math.sin(elapsed * 1.45);
      const count = this.fireflyGeo.drawRange.count;
      const arr = this.fireflyPos;
      const lowY = this.isCampus ? 1.0 : 0.6;
      const highY = this.isCampus ? 18.0 : 6.5;
      for (let i = 0; i < count; i++) {
        const ph = this.fireflyPhase[i];
        const idx = i * 3;
        arr[idx] =
          this.fireflyBaseX[i] * b.halfX * 0.68 +
          Math.sin(elapsed * 0.55 + ph) * (this.isCampus ? 2.4 : 0.85);
        arr[idx + 1] =
          lowY +
          this.fireflyBaseY[i] * (highY - lowY) +
          Math.cos(elapsed * 0.8 + ph * 1.3) * (this.isCampus ? 1.15 : 0.45);
        arr[idx + 2] =
          this.fireflyBaseZ[i] * b.halfZ * 0.68 +
          Math.sin(elapsed * 0.48 + ph * 0.7) * (this.isCampus ? 2.1 : 0.75);
      }
      this.fireflyGeo.attributes.position.needsUpdate = true;
      this.fireflyMat.opacity = this.reducedMotion ? 0.8 : 0.68 + 0.25 * Math.sin(elapsed * 2.1);
    }
  }

  public dispose(): void {
    this.sakuraGeo.dispose();
    this.sakuraMat.dispose();
    this.motesGeo.dispose();
    this.motesMat.dispose();
    this.motesTex.dispose();
    this.leafGeo.dispose();
    this.leafMat.dispose();
    this.snowGeo.dispose();
    this.snowMat.dispose();
    this.snowTex.dispose();
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.rippleGeo.dispose();
    this.rippleMat.dispose();
    this.starsGeo.dispose();
    this.starsMat.dispose();
    this.starsTex.dispose();
    this.fireflyGeo.dispose();
    this.fireflyMat.dispose();
  }
}
