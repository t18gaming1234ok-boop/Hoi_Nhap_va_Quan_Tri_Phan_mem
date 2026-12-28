import gsap from 'gsap';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BLENDER_SCENES,
  getSceneMeta,
  type BlenderSceneKey,
  type BlenderSceneMeta,
  type SceneMood,
  type SceneZone,
} from '../data/blenderScenes';
import { BlenderModelLoader } from './BlenderModelLoader';
import { CityAnimator } from './CityAnimator';
import { CityTraffic } from './CityTraffic';
import {
  DEFAULT_WEATHER_STATE,
  WeatherSystem,
  type ResolvedAtmosphere,
  type WeatherState,
} from './WeatherSystem';

export type {
  SeasonMode,
  WeatherCondition,
  WeatherIntensity,
  WeatherState,
  WindStrength,
} from './WeatherSystem';

export type ViewerMode = 'OVERVIEW' | 'ZONE_VIEW';

export interface ProjectedCallout {
  zone: SceneZone;
  x: number;
  y: number;
  visible: boolean;
}

export interface AppStateSnapshot {
  currentScene: BlenderSceneKey;
  meta: BlenderSceneMeta;
  mode: ViewerMode;
  activeZoneId: string | null;
  showCallouts: boolean;
  isLoading: boolean;
  loadPct: number;
  errorMessage: string | null;
  weather: WeatherState;
  effectiveLightSky: boolean;
}

const LIGHT_MOODS = new Set<SceneMood>([
  'web-daylight',
  'ceo-penthouse',
  'medical-clean',
  'daylight-coastal',
]);

interface MoodPalette {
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
}

const MOOD_PALETTES: Record<SceneMood, MoodPalette> = {
  'sunset-campus': {
    zenith: 0x122645,
    mid: 0x455f85,
    horizon: 0x9aa9bd,
    fog: 0x9aa9bd,
    fogNear: 420,
    fogFar: 1100,
    sunColor: 0xffd59f,
    sunIntensity: 2.35,
    sunPos: [70, 58, 62],
    hemiSky: 0x9ec0e8,
    hemiGround: 0x4d4a44,
    hemiIntensity: 0.92,
    fillColor: 0x80b0e8,
    fillIntensity: 0.65,
    rimColor: 0xffb36c,
    rimIntensity: 0.55,
    exposure: 1.06,
  },
  'executive-gold': {
    zenith: 0x101c30,
    mid: 0x263854,
    horizon: 0xb98a5a,
    fog: 0x1a263a,
    fogNear: 55,
    fogFar: 165,
    sunColor: 0xffe0b0,
    sunIntensity: 1.8,
    sunPos: [30, 38, 28],
    hemiSky: 0x9cb4d6,
    hemiGround: 0x4a3b2c,
    hemiIntensity: 0.82,
    fillColor: 0xffca8a,
    fillIntensity: 0.62,
    rimColor: 0x7cb0e6,
    rimIntensity: 0.55,
    exposure: 0.97,
  },
  'ceo-penthouse': {
    zenith: 0xd4d7dd,
    mid: 0xe4e6ea,
    horizon: 0xf1f2f4,
    fog: 0xecedf0,
    fogNear: 80,
    fogFar: 220,
    sunColor: 0xfff3de,
    sunIntensity: 2.0,
    sunPos: [-28, 44, 30],
    hemiSky: 0xf6f7fb,
    hemiGround: 0x8f8272,
    hemiIntensity: 1.02,
    fillColor: 0xe2ebfa,
    fillIntensity: 0.56,
    rimColor: 0xffe4bc,
    rimIntensity: 0.42,
    exposure: 0.96,
  },
  'luxury-lobby': {
    zenith: 0x16263d,
    mid: 0x374c6b,
    horizon: 0xcfa97d,
    fog: 0x253245,
    fogNear: 55,
    fogFar: 165,
    sunColor: 0xffe8c6,
    sunIntensity: 2.2,
    sunPos: [26, 40, 32],
    hemiSky: 0xd0d8e6,
    hemiGround: 0x5c4b37,
    hemiIntensity: 1.05,
    fillColor: 0xffe2be,
    fillIntensity: 0.75,
    rimColor: 0x9abbe8,
    rimIntensity: 0.5,
    exposure: 1.1,
  },
  'web-daylight': {
    zenith: 0xcad4e0,
    mid: 0xdde4ec,
    horizon: 0xeef2f6,
    fog: 0xe8edf3,
    fogNear: 75,
    fogFar: 210,
    sunColor: 0xfff6e8,
    sunIntensity: 1.95,
    sunPos: [-26, 42, 30],
    hemiSky: 0xf2f6fb,
    hemiGround: 0x9a8f82,
    hemiIntensity: 1.05,
    fillColor: 0xdce8f8,
    fillIntensity: 0.58,
    rimColor: 0xffebd2,
    rimIntensity: 0.38,
    exposure: 0.96,
  },
  'sunset-gold': {
    zenith: 0x1b3357,
    mid: 0x496182,
    horizon: 0xeba169,
    fog: 0x444b5e,
    fogNear: 55,
    fogFar: 165,
    sunColor: 0xffd295,
    sunIntensity: 2.25,
    sunPos: [34, 34, 24],
    hemiSky: 0xb7cde8,
    hemiGround: 0x5a4635,
    hemiIntensity: 0.95,
    fillColor: 0x90b9e8,
    fillIntensity: 0.68,
    rimColor: 0xffad68,
    rimIntensity: 0.6,
    exposure: 1.08,
  },
  'daylight-coastal': {
    zenith: 0x3a70a8,
    mid: 0x7ca7cc,
    horizon: 0xe6dfd3,
    fog: 0xbccbd9,
    fogNear: 60,
    fogFar: 185,
    sunColor: 0xfff5e4,
    sunIntensity: 2.4,
    sunPos: [28, 44, 34],
    hemiSky: 0xdce8f5,
    hemiGround: 0x6e6253,
    hemiIntensity: 1.12,
    fillColor: 0xb9d6f2,
    fillIntensity: 0.72,
    rimColor: 0xffe3bc,
    rimIntensity: 0.45,
    exposure: 1.03,
  },
  'dark-studio': {
    zenith: 0x0b121e,
    mid: 0x152236,
    horizon: 0x2a3c55,
    fog: 0x111a28,
    fogNear: 52,
    fogFar: 155,
    sunColor: 0xdde9ff,
    sunIntensity: 1.85,
    sunPos: [24, 36, 30],
    hemiSky: 0x7a99c4,
    hemiGround: 0x252b33,
    hemiIntensity: 0.92,
    fillColor: 0x5fb8d8,
    fillIntensity: 0.78,
    rimColor: 0x6cd8b4,
    rimIntensity: 0.55,
    exposure: 1.14,
  },
  'twilight-city': {
    zenith: 0x0e192d,
    mid: 0x213452,
    horizon: 0x566485,
    fog: 0x19253b,
    fogNear: 55,
    fogFar: 165,
    sunColor: 0xd9e8ff,
    sunIntensity: 1.95,
    sunPos: [28, 38, 32],
    hemiSky: 0x8eaee0,
    hemiGround: 0x2d333d,
    hemiIntensity: 0.95,
    fillColor: 0x74b3f0,
    fillIntensity: 0.75,
    rimColor: 0xffb380,
    rimIntensity: 0.5,
    exposure: 1.12,
  },
  'warm-acoustic': {
    zenith: 0x151e2c,
    mid: 0x2b3648,
    horizon: 0x66554b,
    fog: 0x21232b,
    fogNear: 55,
    fogFar: 160,
    sunColor: 0xffd7ab,
    sunIntensity: 2.1,
    sunPos: [26, 35, 30],
    hemiSky: 0xbcb8b5,
    hemiGround: 0x4d3a2c,
    hemiIntensity: 0.95,
    fillColor: 0xffc68f,
    fillIntensity: 0.82,
    rimColor: 0x7ea5d6,
    rimIntensity: 0.48,
    exposure: 1.12,
  },
  'sunset-vibrant': {
    zenith: 0x1f2f54,
    mid: 0x5d4c7a,
    horizon: 0xed9c74,
    fog: 0x423e57,
    fogNear: 55,
    fogFar: 165,
    sunColor: 0xffd2a8,
    sunIntensity: 2.2,
    sunPos: [30, 36, 26],
    hemiSky: 0xc2b8df,
    hemiGround: 0x523f35,
    hemiIntensity: 1.0,
    fillColor: 0x8cc2f5,
    fillIntensity: 0.7,
    rimColor: 0xf582be,
    rimIntensity: 0.52,
    exposure: 1.09,
  },
  'night-executive': {
    zenith: 0x0b1322,
    mid: 0x182842,
    horizon: 0x3b4d6e,
    fog: 0x121b2c,
    fogNear: 55,
    fogFar: 160,
    sunColor: 0xffe4c4,
    sunIntensity: 1.9,
    sunPos: [26, 38, 28],
    hemiSky: 0x86a3cc,
    hemiGround: 0x302925,
    hemiIntensity: 0.92,
    fillColor: 0x6ea6f0,
    fillIntensity: 0.72,
    rimColor: 0xffc482,
    rimIntensity: 0.58,
    exposure: 1.14,
  },
  'medical-clean': {
    zenith: 0x2c6ea1,
    mid: 0x75b2d9,
    horizon: 0xe6f2f7,
    fog: 0xc4dde8,
    fogNear: 60,
    fogFar: 185,
    sunColor: 0xffffff,
    sunIntensity: 2.35,
    sunPos: [28, 44, 34],
    hemiSky: 0xe6f4ff,
    hemiGround: 0x657882,
    hemiIntensity: 1.15,
    fillColor: 0xbce6ff,
    fillIntensity: 0.72,
    rimColor: 0x7be0cc,
    rimIntensity: 0.42,
    exposure: 1.02,
  },
  'play-neon': {
    zenith: 0x17244a,
    mid: 0x373873,
    horizon: 0xc97da3,
    fog: 0x292b4d,
    fogNear: 55,
    fogFar: 165,
    sunColor: 0xffdfbf,
    sunIntensity: 2.1,
    sunPos: [28, 38, 30],
    hemiSky: 0xb9b8f5,
    hemiGround: 0x3d3047,
    hemiIntensity: 1.02,
    fillColor: 0x6ce0ff,
    fillIntensity: 0.78,
    rimColor: 0xff7ec8,
    rimIntensity: 0.56,
    exposure: 1.1,
  },
};

export class BlenderApp {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private loader: BlenderModelLoader;

  private skyMaterial: THREE.ShaderMaterial;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private sceneRootGroup: THREE.Group;
  private weather: WeatherSystem;
  private cityAnimator: CityAnimator;
  private readonly cityTraffic = new CityTraffic();

  private lastFrameTime = performance.now();
  private startTime = performance.now();
  private targetAtmo: ResolvedAtmosphere;
  private scratchSunPos = new THREE.Vector3();
  private scratchZenith = new THREE.Color();
  private scratchMid = new THREE.Color();
  private scratchHorizon = new THREE.Color();
  private scratchFog = new THREE.Color();
  private scratchSun = new THREE.Color();
  private scratchHemiSky = new THREE.Color();
  private scratchHemiGround = new THREE.Color();
  private scratchFill = new THREE.Color();
  private scratchRim = new THREE.Color();
  private scratchFlash = new THREE.Color(0xdcebff);

  private currentSceneKey: BlenderSceneKey = 'TT_Campus';
  private activeModel: THREE.Group | null = null;
  private mode: ViewerMode = 'OVERVIEW';
  private activeZoneId: string | null = null;
  private showCallouts = true;
  private isLoading = false;
  private loadPct = 0;
  private errorMessage: string | null = null;
  private loadRequestId = 0;

  private rafId = 0;
  private disposed = false;
  private activeTween: gsap.core.Timeline | null = null;
  private projVec = new THREE.Vector3();

  private stateListeners = new Set<(snap: AppStateSnapshot) => void>();
  private frameHooks = new Set<(dt: number, elapsed: number) => void>();
  private calloutCallback: ((items: ProjectedCallout[]) => void) | null = null;
  private contextLostHandler: (e: Event) => void;
  private resizeHandler: () => void;
  private keydownHandler: (e: KeyboardEvent) => void;

  constructor(container: HTMLElement) {
    this.container = container;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x8ea0b5, 120, 320);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.65;

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.25, 1400);
    this.camera.position.set(-112, 82, 146);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.addEventListener('start', () => {
      this.cancelCameraTween();
    });

    // Sky dome shader
    this.skyMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color(0x163259) },
        uMid: { value: new THREE.Color(0x3b5c86) },
        uHorizon: { value: new THREE.Color(0xe69f6e) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, -0.25, 1.0);
          float t1 = smoothstep(0.0, 0.30, h);
          float t2 = smoothstep(0.24, 0.92, h);
          vec3 col = mix(uHorizon, uMid, t1);
          col = mix(col, uZenith, t2);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), this.skyMaterial);
    skyDome.frustumCulled = false;
    this.scene.add(skyDome);

    // Three-point + hemisphere studio/sun lighting
    this.hemiLight = new THREE.HemisphereLight(0x9ec0e8, 0x4d4a44, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffd59f, 2.35);
    this.sunLight.position.set(70, 58, 62);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 420;
    const d = 135;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.035;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x80b0e8, 0.65);
    this.fillLight.position.set(-45, 28, -32);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0xffb36c, 0.55);
    this.rimLight.position.set(-22, 22, 48);
    this.scene.add(this.rimLight);

    this.sceneRootGroup = new THREE.Group();
    this.sceneRootGroup.name = 'active-blender-scene';
    this.scene.add(this.sceneRootGroup);

    this.weather = new WeatherSystem();
    this.scene.add(this.weather.group);

    this.cityAnimator = new CityAnimator();

    this.targetAtmo = this.buildBaseAtmosphere('sunset-campus');

    this.loader = new BlenderModelLoader();

    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
      this.errorMessage = 'WebGL context tạm bị mất — hãy tải lại trang.';
      this.emitState();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);

    this.resizeHandler = () => this.onResize();
    window.addEventListener('resize', this.resizeHandler);

    this.keydownHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (this.mode === 'ZONE_VIEW') {
          this.backToOverview();
        } else if (this.currentSceneKey !== 'TT_Campus') {
          void this.switchScene('TT_Campus');
        }
      }
    };
    window.addEventListener('keydown', this.keydownHandler);

    this.animate();
    void this.switchScene('TT_Campus', true);
  }

  public getState(): AppStateSnapshot {
    return {
      currentScene: this.currentSceneKey,
      meta: getSceneMeta(this.currentSceneKey),
      mode: this.mode,
      activeZoneId: this.activeZoneId,
      showCallouts: this.showCallouts,
      isLoading: this.isLoading,
      loadPct: this.loadPct,
      errorMessage: this.errorMessage,
      weather: this.weather.getState(),
      effectiveLightSky: this.targetAtmo.isLightSky,
    };
  }

  public setWeather(partial: Partial<WeatherState>): void {
    this.weather.setState(partial);
    this.refreshAtmosphere(false);
    this.emitState();
  }

  public resetWeather(): void {
    this.setWeather(DEFAULT_WEATHER_STATE);
  }

  public onStateChange(listener: (snap: AppStateSnapshot) => void): () => void {
    this.stateListeners.add(listener);
    listener(this.getState());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public setCalloutsCallback(cb: (items: ProjectedCallout[]) => void): void {
    this.calloutCallback = cb;
  }

  /** Read-only Three.js context accessor for non-destructive digital twin bridges. */
  public getThreeContext(): {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    sceneRootGroup: THREE.Group;
  } {
    return {
      scene: this.scene,
      camera: this.camera,
      sceneRootGroup: this.sceneRootGroup,
    };
  }

  /** Register an optional per-frame hook invoked safely after existing animations. */
  public registerFrameHook(cb: (dt: number, elapsed: number) => void): () => void {
    this.frameHooks.add(cb);
    return () => {
      this.frameHooks.delete(cb);
    };
  }

  public toggleCallouts(): void {
    this.showCallouts = !this.showCallouts;
    this.emitState();
  }

  public getScenes(): BlenderSceneMeta[] {
    return BLENDER_SCENES;
  }

  public async switchScene(key: BlenderSceneKey, instant = false): Promise<void> {
    const reqId = ++this.loadRequestId;
    const meta = getSceneMeta(key);
    this.currentSceneKey = key;
    this.mode = 'OVERVIEW';
    this.activeZoneId = null;
    this.errorMessage = null;
    this.isLoading = !this.loader.hasCached(key);
    this.loadPct = this.loader.hasCached(key) ? 100 : 5;
    this.weather.setSceneScale(key === 'TT_Campus');
    this.refreshAtmosphere(instant);
    this.emitState();

    try {
      const group = await this.loader.load(key, meta.modelUrl, (pct) => {
        if (reqId !== this.loadRequestId || this.disposed) return;
        this.loadPct = Math.max(5, pct);
        this.emitState();
      });

      if (reqId !== this.loadRequestId || this.disposed) return;

      if (this.activeModel) {
        this.sceneRootGroup.remove(this.activeModel);
      }
      this.activeModel = group;
      this.sceneRootGroup.add(group);
      this.cityAnimator.attach(key === 'TT_Campus' ? group : null);
      this.cityTraffic.attach(key === 'TT_Campus' ? group : null);

      this.controls.minDistance = meta.minDist;
      this.controls.maxDistance = meta.maxDist;

      this.isLoading = false;
      this.loadPct = 100;
      this.emitState();

      this.moveCameraTo(meta.cameraPos, meta.cameraTarget, instant ? 0 : 0.95);
    } catch (err) {
      if (reqId !== this.loadRequestId || this.disposed) return;
      this.isLoading = false;
      this.loadPct = 0;
      this.errorMessage = `Không tải được model ${meta.tabLabel} (${String(err)})`;
      this.emitState();
    }
  }

  public resetCamera(): void {
    const meta = getSceneMeta(this.currentSceneKey);
    this.mode = 'OVERVIEW';
    this.activeZoneId = null;
    this.emitState();
    this.moveCameraTo(meta.cameraPos, meta.cameraTarget, 0.85);
  }

  public backToOverview(): void {
    this.resetCamera();
  }

  public flyToZone(zoneId: string): void {
    const meta = getSceneMeta(this.currentSceneKey);
    const zone = meta.zones.find((z) => z.id === zoneId);
    if (!zone) return;

    if (zone.navigateTo) {
      void this.switchScene(zone.navigateTo);
      return;
    }

    this.mode = 'ZONE_VIEW';
    this.activeZoneId = zone.id;
    this.emitState();

    const target: [number, number, number] = [
      zone.anchor[0],
      Math.max(1.2, zone.anchor[1]),
      zone.anchor[2],
    ];

    const isCampus = this.currentSceneKey === 'TT_Campus';
    // Dedicated close-up hero angle for the integrated Security Complex inside Campus
    if (isCampus && zone.id === 'gatehouse') {
      this.moveCameraTo([-31.5, 14.5, 34.0], [-22.2, 1.2, 16.2], 1.05);
      return;
    }
    const dir = new THREE.Vector3(
      this.camera.position.x - target[0],
      0,
      this.camera.position.z - target[2]
    );
    if (dir.lengthSq() < 0.1) {
      dir.set(0.35, 0, 1);
    }
    dir.normalize();

    const dist = isCampus ? 28 : 11.2;
    const height = isCampus ? Math.max(14, target[1] + 10) : Math.max(4.4, target[1] + 5.6);

    const camPos: [number, number, number] = [
      target[0] + dir.x * dist,
      height,
      target[2] + dir.z * dist,
    ];

    this.moveCameraTo(camPos, target, 1.05);
  }

  private buildBaseAtmosphere(mood: SceneMood): ResolvedAtmosphere {
    return {
      ...MOOD_PALETTES[mood],
      isLightSky: LIGHT_MOODS.has(mood),
    };
  }

  private refreshAtmosphere(instant: boolean): void {
    const meta = getSceneMeta(this.currentSceneKey);
    const isCampus = this.currentSceneKey === 'TT_Campus';
    const base = this.buildBaseAtmosphere(meta.mood);
    this.targetAtmo = this.weather.resolveAtmosphere(base, isCampus);

    const shadowHalf = isCampus ? 135 : 24;
    this.sunLight.shadow.camera.left = -shadowHalf;
    this.sunLight.shadow.camera.right = shadowHalf;
    this.sunLight.shadow.camera.top = shadowHalf;
    this.sunLight.shadow.camera.bottom = -shadowHalf;
    this.sunLight.shadow.camera.updateProjectionMatrix();

    if (instant) {
      this.applyAtmosphereImmediate(this.targetAtmo);
    }
  }

  private applyAtmosphereImmediate(p: ResolvedAtmosphere): void {
    (this.skyMaterial.uniforms.uZenith.value as THREE.Color).setHex(p.zenith);
    (this.skyMaterial.uniforms.uMid.value as THREE.Color).setHex(p.mid);
    (this.skyMaterial.uniforms.uHorizon.value as THREE.Color).setHex(p.horizon);

    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(p.fog);
      this.scene.fog.near = p.fogNear;
      this.scene.fog.far = p.fogFar;
    }

    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.sunLight.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);

    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;

    this.fillLight.color.setHex(p.fillColor);
    this.fillLight.intensity = p.fillIntensity;

    this.rimLight.color.setHex(p.rimColor);
    this.rimLight.intensity = p.rimIntensity;

    this.renderer.toneMappingExposure = p.exposure;
  }

  private dampAtmosphere(dt: number): void {
    const k = 1 - Math.exp(-dt * 4.2);
    const p = this.targetAtmo;
    const flash = this.weather.getLightningFlash();

    const uZ = this.skyMaterial.uniforms.uZenith.value as THREE.Color;
    const uM = this.skyMaterial.uniforms.uMid.value as THREE.Color;
    const uH = this.skyMaterial.uniforms.uHorizon.value as THREE.Color;

    this.scratchZenith.setHex(p.zenith);
    this.scratchMid.setHex(p.mid);
    this.scratchHorizon.setHex(p.horizon);
    if (flash > 0.001) {
      this.scratchMid.lerp(this.scratchFlash, flash * 0.42);
      this.scratchHorizon.lerp(this.scratchFlash, flash * 0.36);
    }

    uZ.lerp(this.scratchZenith, k);
    uM.lerp(this.scratchMid, flash > 0.001 ? 0.55 : k);
    uH.lerp(this.scratchHorizon, flash > 0.001 ? 0.55 : k);

    if (this.scene.fog instanceof THREE.Fog) {
      this.scratchFog.setHex(p.fog);
      this.scene.fog.color.lerp(this.scratchFog, k);
      this.scene.fog.near += (p.fogNear - this.scene.fog.near) * k;
      this.scene.fog.far += (p.fogFar - this.scene.fog.far) * k;
    }

    this.scratchSun.setHex(p.sunColor);
    this.sunLight.color.lerp(this.scratchSun, k);
    const targetSunInt = p.sunIntensity + flash * 3.1;
    this.sunLight.intensity += (targetSunInt - this.sunLight.intensity) * (flash > 0.001 ? 0.65 : k);
    this.scratchSunPos.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);
    this.sunLight.position.lerp(this.scratchSunPos, k);

    this.scratchHemiSky.setHex(p.hemiSky);
    this.scratchHemiGround.setHex(p.hemiGround);
    this.hemiLight.color.lerp(this.scratchHemiSky, k);
    this.hemiLight.groundColor.lerp(this.scratchHemiGround, k);
    const targetHemiInt = p.hemiIntensity + flash * 1.45;
    this.hemiLight.intensity += (targetHemiInt - this.hemiLight.intensity) * (flash > 0.001 ? 0.65 : k);

    this.scratchFill.setHex(p.fillColor);
    this.fillLight.color.lerp(this.scratchFill, k);
    this.fillLight.intensity += (p.fillIntensity - this.fillLight.intensity) * k;

    this.scratchRim.setHex(p.rimColor);
    this.rimLight.color.lerp(this.scratchRim, k);
    this.rimLight.intensity += (p.rimIntensity - this.rimLight.intensity) * k;

    this.renderer.toneMappingExposure += (p.exposure - this.renderer.toneMappingExposure) * k;
  }

  private cancelCameraTween(): void {
    if (this.activeTween) {
      this.activeTween.kill();
      this.activeTween = null;
    }
  }

  private moveCameraTo(
    pos: [number, number, number],
    target: [number, number, number],
    duration: number
  ): void {
    this.cancelCameraTween();
    if (duration <= 0) {
      this.camera.position.set(pos[0], pos[1], pos[2]);
      this.controls.target.set(target[0], target[1], target[2]);
      this.controls.update();
      return;
    }

    const tl = gsap.timeline({
      onUpdate: () => {
        this.controls.update();
      },
      onComplete: () => {
        this.activeTween = null;
      },
    });
    tl.to(
      this.camera.position,
      { x: pos[0], y: pos[1], z: pos[2], duration, ease: 'power3.inOut' },
      0
    );
    tl.to(
      this.controls.target,
      { x: target[0], y: target[1], z: target[2], duration, ease: 'power3.inOut' },
      0
    );
    this.activeTween = tl;
  }

  private projectCallouts(): void {
    if (!this.calloutCallback) return;
    if (!this.showCallouts || this.mode !== 'OVERVIEW' || this.isLoading) {
      this.calloutCallback([]);
      return;
    }

    const meta = getSceneMeta(this.currentSceneKey);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const items: ProjectedCallout[] = [];

    for (const zone of meta.zones) {
      this.projVec.set(zone.anchor[0], zone.anchor[1], zone.anchor[2]);
      this.projVec.project(this.camera);
      const visible =
        this.projVec.z >= -1 &&
        this.projVec.z <= 1 &&
        this.projVec.x >= -1.05 &&
        this.projVec.x <= 1.05 &&
        this.projVec.y >= -1.05 &&
        this.projVec.y <= 1.05;
      items.push({
        zone,
        x: (this.projVec.x * 0.5 + 0.5) * w,
        y: (-this.projVec.y * 0.5 + 0.5) * h,
        visible,
      });
    }
    this.calloutCallback(items);
  }

  private emitState(): void {
    const snap = this.getState();
    for (const listener of this.stateListeners) {
      listener(snap);
    }
  }

  private onResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private animate(): void {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(() => this.animate());
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    const elapsed = (now - this.startTime) / 1000;
    this.lastFrameTime = now;

    this.weather.update(dt, elapsed);
    this.cityAnimator.update(elapsed);
    this.cityTraffic.update(dt);
    this.dampAtmosphere(dt);
    for (const hook of this.frameHooks) {
      try {
        hook(dt, elapsed);
      } catch {
        // Keep core 3D render loop resilient against optional bridge hooks
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.projectCallouts();
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    this.cancelCameraTween();
    window.removeEventListener('resize', this.resizeHandler);
    window.removeEventListener('keydown', this.keydownHandler);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.weather.dispose();
    this.controls.dispose();
    this.loader.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.skyMaterial.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
