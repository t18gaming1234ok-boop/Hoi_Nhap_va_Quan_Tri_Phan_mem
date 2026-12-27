import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { RoomId } from '../data/buildingData';
import { appState } from '../state/appState';
import { CameraChoreographer } from './CameraChoreographer';
import { EnvironmentBuilder } from './EnvironmentBuilder';
import { FloorCutawayBuilder, type CalloutScreenPoint } from './FloorCutawayBuilder';
import { disposeAllTextures } from './textures';
import { TowerBuilder } from './TowerBuilder';

export class SceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;

  private env: EnvironmentBuilder;
  private tower: TowerBuilder;
  private cutaway: FloorCutawayBuilder;
  public readonly choreographer: CameraChoreographer;

  private cutawayLightGroup = new THREE.Group();
  private cutawayLights: Array<{ light: THREE.Light; maxIntensity: number }> = [];

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private clock = new THREE.Clock();
  private rafId = 0;

  // Pointer drag vs click tracking
  private isDragging = false;
  private dragMoved = false;
  private downX = 0;
  private downY = 0;
  private lastX = 0;
  private lastY = 0;

  private onHoverCardPos: ((x: number, y: number) => void) | null = null;
  private onRoomVeilOpacity: ((opacity: number) => void) | null = null;
  private onCalloutsUpdate: ((points: CalloutScreenPoint[]) => void) | null = null;

  constructor(container: HTMLElement) {
    this.container = container;

    // 1. WebGLRenderer with ACES filmic tone mapping
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // 2. Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x071830);
    this.scene.fog = new THREE.FogExp2(0x102c52, 0.0042);

    this.camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.15,
      500
    );

    // 3. Subtle studio reflections via PMREMGenerator
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.42;

    // 4. Lighting rig (twilight exterior + dedicated cutaway interior warm lighting)
    this.buildLights();

    // 5. Builders
    this.env = new EnvironmentBuilder();
    this.tower = new TowerBuilder();
    this.cutaway = new FloorCutawayBuilder();

    this.scene.add(this.env.group);
    this.scene.add(this.tower.group);
    this.scene.add(this.cutaway.group);
    this.scene.add(this.cutawayLightGroup);

    // 6. Camera choreographer
    this.choreographer = new CameraChoreographer({
      camera: this.camera,
      env: this.env,
      tower: this.tower,
      cutaway: this.cutaway,
      setCutawayLightIntensity: (t) => this.setCutawayLightIntensity(t),
      setRoomVeilOpacity: (opacity) => this.onRoomVeilOpacity?.(opacity),
    });

    // 7. Listeners & render loop
    this.bindEvents();
    this.animate();
  }

  public setHoverCardPosCallback(cb: (x: number, y: number) => void): void {
    this.onHoverCardPos = cb;
  }

  public setRoomVeilCallback(cb: (opacity: number) => void): void {
    this.onRoomVeilOpacity = cb;
  }

  public setCalloutsCallback(cb: (points: CalloutScreenPoint[]) => void): void {
    this.onCalloutsUpdate = cb;
  }

  public highlightRoomFromUI(roomId: RoomId | null): void {
    if (appState.state.viewState === 'FLOOR_PLAN') {
      this.cutaway.setHoveredRoom(roomId);
      appState.setHoveredRoom(roomId);
    }
  }

  private buildLights(): void {
    const hemi = new THREE.HemisphereLight(0x78b4f0, 0x241d29, 0.92);
    this.scene.add(hemi);

    const keyDir = new THREE.DirectionalLight(0xcbe2ff, 1.35);
    keyDir.position.set(22, 38, 30);
    keyDir.castShadow = true;
    keyDir.shadow.mapSize.set(2048, 2048);
    keyDir.shadow.camera.near = 5;
    keyDir.shadow.camera.far = 120;
    keyDir.shadow.camera.left = -28;
    keyDir.shadow.camera.right = 28;
    keyDir.shadow.camera.top = 38;
    keyDir.shadow.camera.bottom = -12;
    keyDir.shadow.bias = -0.0005;
    this.scene.add(keyDir);

    const warmBounce = new THREE.DirectionalLight(0xffb86c, 0.85);
    warmBounce.position.set(-20, 10, 18);
    this.scene.add(warmBounce);

    const rim = new THREE.DirectionalLight(0x5da2f0, 0.65);
    rim.position.set(0, 24, -36);
    this.scene.add(rim);

    // Cutaway interior warm lighting group (fades in smoothly when viewing Floor Plan / Room View)
    const addCutawayLight = (light: THREE.Light, maxIntensity: number) => {
      light.intensity = 0;
      this.cutawayLightGroup.add(light);
      this.cutawayLights.push({ light, maxIntensity });
    };

    const cmdPt = new THREE.PointLight(0xffd796, 0, 16, 1.6);
    cmdPt.position.set(0.4, 2.85, 0.2);
    addCutawayLight(cmdPt, 11);

    const loungePt = new THREE.PointLight(0xffdfa8, 0, 15, 1.6);
    loungePt.position.set(-5.9, 2.8, 2.2);
    addCutawayLight(loungePt, 9.5);

    const studioPt = new THREE.PointLight(0xffcc88, 0, 14, 1.6);
    studioPt.position.set(-6.0, 2.8, -3.5);
    addCutawayLight(studioPt, 9);

    const corePt = new THREE.PointLight(0xffe1b0, 0, 16, 1.6);
    corePt.position.set(6.4, 2.8, 0.2);
    addCutawayLight(corePt, 10.5);

    const isoKey = new THREE.DirectionalLight(0xfff1dc, 0);
    isoKey.position.set(16, 26, 20);
    isoKey.castShadow = true;
    isoKey.shadow.mapSize.set(2048, 2048);
    isoKey.shadow.camera.left = -20;
    isoKey.shadow.camera.right = 20;
    isoKey.shadow.camera.top = 18;
    isoKey.shadow.camera.bottom = -18;
    addCutawayLight(isoKey, 1.05);

    const isoFill = new THREE.DirectionalLight(0x88b8f0, 0);
    isoFill.position.set(-16, 14, -12);
    addCutawayLight(isoFill, 0.58);
  }

  private setCutawayLightIntensity(t: number): void {
    const clamped = Math.max(0, Math.min(1, t));
    for (const item of this.cutawayLights) {
      item.light.intensity = item.maxIntensity * clamped;
    }
    this.scene.fog = clamped > 0.6 ? null : new THREE.FogExp2(0x102c52, 0.0042 * (1 - clamped));
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.handleContextLost, false);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.rafId);
  };

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    this.isDragging = true;
    this.dragMoved = false;
    this.downX = e.clientX;
    this.downY = e.clientY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.choreographer.setPointerNormalized(this.pointer.x, this.pointer.y);

    if (this.isDragging) {
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 5) {
        this.dragMoved = true;
      }
      this.choreographer.handleDrag(dx, dy);
      this.renderer.domElement.style.cursor = 'grabbing';
      return;
    }

    // Raycast hover only when pointer is over the canvas (not blocked by HUD buttons/cards)
    const targetEl = e.target as HTMLElement | null;
    if (targetEl && targetEl !== this.renderer.domElement) {
      return;
    }

    this.performHoverRaycast(e.clientX, e.clientY);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.renderer.domElement.style.cursor = '';

    if (this.dragMoved) return;

    const targetEl = e.target as HTMLElement | null;
    if (targetEl && targetEl !== this.renderer.domElement) return;

    this.performClickRaycast();
  };

  private handleWheel = (e: WheelEvent): void => {
    this.choreographer.handleWheel(e.deltaY);
  };

  private performHoverRaycast(clientX: number, clientY: number): void {
    const view = appState.state.viewState;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    if (view === 'TOWER') {
      const hits = this.raycaster.intersectObjects(this.tower.hitboxes, false);
      if (hits.length > 0) {
        const floorNumber = hits[0].object.userData.floorNumber as number;
        this.tower.setHoveredFloor(floorNumber);
        appState.setHoveredFloor(floorNumber);
        this.onHoverCardPos?.(clientX, clientY);
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        this.tower.setHoveredFloor(null);
        appState.setHoveredFloor(null);
        this.renderer.domElement.style.cursor = 'grab';
      }
    } else if (view === 'FLOOR_PLAN') {
      const agentHits = this.raycaster.intersectObjects(this.cutaway.agentHitboxes, false);
      if (agentHits.length > 0) {
        const agentId = agentHits[0].object.userData.agentId as string;
        appState.setHoveredAgent(agentId);
        this.cutaway.setHoveredRoom(null);
        appState.setHoveredRoom(null);
        this.renderer.domElement.style.cursor = 'pointer';
        return;
      }
      appState.setHoveredAgent(null);

      const hits = this.raycaster.intersectObjects(this.cutaway.hitboxes, false);
      if (hits.length > 0) {
        const roomId = hits[0].object.userData.roomId as RoomId;
        this.cutaway.setHoveredRoom(roomId);
        appState.setHoveredRoom(roomId);
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        this.cutaway.setHoveredRoom(null);
        appState.setHoveredRoom(null);
        this.renderer.domElement.style.cursor = 'grab';
      }
    } else if (view === 'ROOM_VIEW') {
      const agentHits = this.raycaster.intersectObjects(this.cutaway.agentHitboxes, false);
      if (agentHits.length > 0) {
        const agentId = agentHits[0].object.userData.agentId as string;
        appState.setHoveredAgent(agentId);
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        appState.setHoveredAgent(null);
        this.renderer.domElement.style.cursor = 'grab';
      }
    } else {
      this.renderer.domElement.style.cursor = 'grab';
    }
  }

  private performClickRaycast(): void {
    const view = appState.state.viewState;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    if (view === 'TOWER') {
      const hits = this.raycaster.intersectObjects(this.tower.hitboxes, false);
      if (hits.length > 0) {
        const floorNumber = hits[0].object.userData.floorNumber as number;
        this.choreographer.flyToFloor(floorNumber);
      }
    } else if (view === 'FLOOR_PLAN') {
      const agentHits = this.raycaster.intersectObjects(this.cutaway.agentHitboxes, false);
      if (agentHits.length > 0) {
        const agentId = agentHits[0].object.userData.agentId as string;
        this.choreographer.focusAgent(agentId);
        return;
      }

      const hits = this.raycaster.intersectObjects(this.cutaway.hitboxes, false);
      if (hits.length > 0) {
        const roomId = hits[0].object.userData.roomId as RoomId;
        this.choreographer.flyIntoRoom(roomId);
      }
    } else if (view === 'ROOM_VIEW') {
      const agentHits = this.raycaster.intersectObjects(this.cutaway.agentHitboxes, false);
      if (agentHits.length > 0) {
        const agentId = agentHits[0].object.userData.agentId as string;
        appState.setSelectedAgent(agentId);
      } else {
        appState.setSelectedAgent(null);
      }
    }
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const delta = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    this.cutaway.setAgentInteraction(appState.state.hoveredAgentId, appState.state.selectedAgentId);
    this.env.update(elapsed);
    this.tower.update(elapsed);
    this.cutaway.update(elapsed);
    this.choreographer.update(delta, elapsed);

    this.renderer.render(this.scene, this.camera);

    if (this.onCalloutsUpdate && appState.state.viewState === 'FLOOR_PLAN' && appState.state.showCallouts) {
      const pts = this.cutaway.getCalloutScreenPoints(
        this.camera,
        this.container.clientWidth,
        this.container.clientHeight
      );
      this.onCalloutsUpdate(pts);
    } else if (this.onCalloutsUpdate) {
      this.onCalloutsUpdate([]);
    }
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.env.dispose();
    this.tower.dispose();
    this.cutaway.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    disposeAllTextures();
    this.renderer.dispose();
  }
}
