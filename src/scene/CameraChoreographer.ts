import * as THREE from 'three';
import gsap from 'gsap';
import { getAgentConfig, getFloorConfig, getRoomConfig, type RoomId } from '../data/buildingData';
import { appState } from '../state/appState';
import type { EnvironmentBuilder } from './EnvironmentBuilder';
import type { TowerBuilder } from './TowerBuilder';
import type { FloorCutawayBuilder } from './FloorCutawayBuilder';

export interface CameraRefs {
  camera: THREE.PerspectiveCamera;
  env: EnvironmentBuilder;
  tower: TowerBuilder;
  cutaway: FloorCutawayBuilder;
  setCutawayLightIntensity: (t: number) => void;
  setRoomVeilOpacity: (opacity: number) => void;
}

const TOWER_HERO_POS = new THREE.Vector3(0, 15.6, 56);
const TOWER_HERO_TARGET = new THREE.Vector3(0, 16.0, 0);

const ISO_POS = new THREE.Vector3(21.5, 19.2, 24.8);
const ISO_TARGET = new THREE.Vector3(0, 0.5, 0.2);

export class CameraChoreographer {
  private refs: CameraRefs;
  private activeTimeline: gsap.core.Timeline | null = null;

  public readonly currentTarget = new THREE.Vector3().copy(TOWER_HERO_TARGET);

  // Orbit parameters for Tower view
  private towerYaw = 0;
  private towerTargetYaw = 0;
  private towerPitch = 0.04;
  private towerTargetPitch = 0.04;
  private towerDist = 56;
  private towerTargetDist = 56;

  // Orbit parameters for isometric Floor Plan cutaway view
  private isoYaw = 0.72;
  private isoTargetYaw = 0.72;
  private isoPitch = 0.56;
  private isoTargetPitch = 0.56;
  private isoDist = 36.5;
  private isoTargetDist = 36.5;

  // Look offsets for eye-level Room View
  private roomYawOffset = 0;
  private roomTargetYawOffset = 0;
  private roomPitchOffset = 0;
  private roomTargetPitchOffset = 0;
  private roomBasePos = new THREE.Vector3();
  private roomBaseLook = new THREE.Vector3();

  // Gentle mouse parallax inside Room View
  private pointerNormX = 0;
  private pointerNormY = 0;

  // Helper animation driver
  private proxy = {
    studioBlend: 0,
    envOpacity: 1,
    towerOpacity: 1,
    towerYOffset: 0,
    roofProgress: 0,
    cutawayLight: 0,
    cutawayY: 0,
    cutawayScale: 1,
    floorPulse: 0,
  };

  constructor(refs: CameraRefs) {
    this.refs = refs;
    // Start directly showcasing Floor 9 (01 Game Design) in heroic isometric cutaway view!
    this.openGameFloorInstant(9);
  }

  public openGameFloorInstant(floorNumber: number): void {
    this.killTimeline();
    const cfg = getFloorConfig(floorNumber);
    this.refs.cutaway.configureForFloor(cfg);
    this.refs.cutaway.group.visible = true;
    this.refs.cutaway.group.position.set(0, 0, 0);
    this.refs.cutaway.group.scale.setScalar(1);
    this.refs.cutaway.setRoofProgress(1);
    this.refs.cutaway.setHotspotsEnabled(true);

    this.refs.tower.setTowerVisibility(0, -12);
    this.refs.env.setEnvironmentOpacity(0, -12);
    this.refs.env.setFloorMood(cfg.mood);
    this.refs.env.setStudioBlend(1);
    this.refs.setCutawayLightIntensity(1);

    this.proxy.studioBlend = 1;
    this.proxy.envOpacity = 0;
    this.proxy.towerOpacity = 0;
    this.proxy.towerYOffset = -12;
    this.proxy.roofProgress = 1;
    this.proxy.cutawayLight = 1;

    this.isoYaw = 0.68;
    this.isoTargetYaw = 0.68;
    this.isoPitch = 0.55;
    this.isoTargetPitch = 0.55;
    this.isoDist = 34.5;
    this.isoTargetDist = 34.5;

    this.refs.camera.position.copy(ISO_POS);
    this.refs.camera.lookAt(ISO_TARGET);
    this.currentTarget.copy(ISO_TARGET);

    appState.patch({
      viewState: 'FLOOR_PLAN',
      transitionTarget: null,
      selectedFloor: floorNumber,
      activeRoomId: null,
      hoveredAgentId: null,
      selectedAgentId: null,
      hoveredFloor: null,
    });
  }

  private killTimeline(): void {
    if (this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
    }
  }

  public setPointerNormalized(nx: number, ny: number): void {
    this.pointerNormX = nx;
    this.pointerNormY = ny;
  }

  public handleDrag(dx: number, dy: number): void {
    const view = appState.state.viewState;
    if (view === 'TOWER') {
      this.towerTargetYaw = Math.max(-0.55, Math.min(0.55, this.towerTargetYaw - dx * 0.0042));
      this.towerTargetPitch = Math.max(-0.08, Math.min(0.28, this.towerTargetPitch + dy * 0.0028));
    } else if (view === 'FLOOR_PLAN') {
      this.isoTargetYaw -= dx * 0.0065;
      this.isoTargetPitch = Math.max(0.32, Math.min(1.12, this.isoTargetPitch + dy * 0.0045));
    } else if (view === 'ROOM_VIEW') {
      this.roomTargetYawOffset = Math.max(-0.48, Math.min(0.48, this.roomTargetYawOffset - dx * 0.0038));
      this.roomTargetPitchOffset = Math.max(-0.2, Math.min(0.2, this.roomTargetPitchOffset - dy * 0.0028));
    }
  }

  public handleWheel(deltaY: number): void {
    const view = appState.state.viewState;
    if (view === 'TOWER') {
      this.towerTargetDist = Math.max(40, Math.min(72, this.towerTargetDist + deltaY * 0.025));
    } else if (view === 'FLOOR_PLAN') {
      this.isoTargetDist = Math.max(18.0, Math.min(48, this.isoTargetDist + deltaY * 0.025));
    }
  }

  public flyToFloor(floorNumber: number): void {
    const { viewState, selectedFloor } = appState.state;
    if (viewState === 'TRANSITIONING') return;

    const floorConfig = getFloorConfig(floorNumber);
    const floorY = this.refs.tower.getFloorCenterY(floorNumber);

    // If already in FLOOR_PLAN / ROOM_VIEW on another floor, swap cleanly with matching mood!
    if (viewState === 'FLOOR_PLAN' || viewState === 'ROOM_VIEW') {
      if (selectedFloor === floorNumber && viewState === 'FLOOR_PLAN') return;
      this.openGameFloorInstant(floorNumber);
      return;
    }

    this.killTimeline();
    this.refs.cutaway.configureForFloor(floorConfig);
    this.refs.cutaway.setHotspotsEnabled(false);

    appState.patch({
      viewState: 'TRANSITIONING',
      transitionTarget: 'FLOOR_PLAN',
      selectedFloor: floorNumber,
      hoveredFloor: null,
      hoveredAgentId: null,
      selectedAgentId: null,
      activeRoomId: null,
    });
    this.refs.tower.setHoveredFloor(null);

    this.refs.env.setFloorMood(floorConfig.mood);
    // Reset orbit to canonical isometric 3/4 view
    this.isoYaw = 0.68;
    this.isoTargetYaw = 0.68;
    this.isoPitch = 0.55;
    this.isoTargetPitch = 0.55;
    this.isoDist = 34.5;
    this.isoTargetDist = 34.5;

    const { camera, env, tower, cutaway } = this.refs;
    const p = this.proxy;
    p.studioBlend = 0;
    p.envOpacity = 1;
    p.towerOpacity = 1;
    p.towerYOffset = 0;
    p.roofProgress = 0;
    p.cutawayLight = 0;
    p.cutawayY = floorY;
    p.cutawayScale = 0.64;
    p.floorPulse = 1;

    const lookProxy = {
      x: this.currentTarget.x,
      y: this.currentTarget.y,
      z: this.currentTarget.z,
    };

    const tl = gsap.timeline({
      onUpdate: () => {
        camera.lookAt(lookProxy.x, lookProxy.y, lookProxy.z);
        this.currentTarget.set(lookProxy.x, lookProxy.y, lookProxy.z);
      },
      onComplete: () => {
        this.activeTimeline = null;
        tower.setFloorDetached(null, 0);
        tower.pulseFloor(floorNumber, 0);
        cutaway.setHotspotsEnabled(true);
        appState.patch({ viewState: 'FLOOR_PLAN', transitionTarget: null });
      },
    });
    this.activeTimeline = tl;

    // Phase 1: Highlight pulse & zoom straight up toward clicked floor (0.0 -> 0.85s)
    tl.to(
      p,
      {
        floorPulse: 1.0,
        duration: 0.35,
        ease: 'power2.out',
        onUpdate: () => tower.pulseFloor(floorNumber, p.floorPulse),
      },
      0
    );

    tl.to(
      camera.position,
      {
        x: 0,
        y: floorY + 2.8,
        z: 27,
        duration: 0.85,
        ease: 'power2.inOut',
      },
      0
    );

    tl.to(
      lookProxy,
      {
        x: 0,
        y: floorY,
        z: 0,
        duration: 0.85,
        ease: 'power2.inOut',
      },
      0
    );

    // Phase 2: Lift floor off the tower into open sky while fading tower & blending twilight sky -> navy studio (0.72 -> 1.58s)
    tl.call(
      () => {
        cutaway.group.visible = true;
        cutaway.group.position.set(0, 0, 0);
        cutaway.group.scale.setScalar(0.64);
        cutaway.setRoofProgress(0);
      },
      [],
      0.72
    );

    tl.to(
      p,
      {
        towerOpacity: 0,
        towerYOffset: -11.5,
        envOpacity: 0,
        studioBlend: 1,
        cutawayLight: 1,
        duration: 0.86,
        ease: 'power2.inOut',
        onUpdate: () => {
          tower.setTowerVisibility(p.towerOpacity, p.towerYOffset);
          env.setEnvironmentOpacity(p.envOpacity, p.towerYOffset * 0.5);
          env.setStudioBlend(p.studioBlend);
          this.refs.setCutawayLightIntensity(p.cutawayLight);
        },
      },
      0.72
    );

    tl.to(
      cutaway.group.scale,
      {
        x: 1,
        y: 1,
        z: 1,
        duration: 0.92,
        ease: 'power3.out',
      },
      0.72
    );

    tl.fromTo(
      cutaway.group.position,
      { y: 1.5 },
      { y: 0, duration: 0.92, ease: 'power3.out' },
      0.72
    );

    // Phase 3: Roof rises up & dissolves while camera arcs smoothly to isometric cutaway overview (1.15 -> 2.15s)
    tl.to(
      p,
      {
        roofProgress: 1,
        duration: 0.95,
        ease: 'power2.inOut',
        onUpdate: () => cutaway.setRoofProgress(p.roofProgress),
      },
      1.18
    );

    tl.to(
      camera.position,
      {
        x: ISO_POS.x,
        y: ISO_POS.y,
        z: ISO_POS.z,
        duration: 1.25,
        ease: 'power3.inOut',
      },
      0.86
    );

    tl.to(
      lookProxy,
      {
        x: ISO_TARGET.x,
        y: ISO_TARGET.y,
        z: ISO_TARGET.z,
        duration: 1.25,
        ease: 'power3.inOut',
      },
      0.86
    );
  }

  public flyIntoRoom(roomId: RoomId): void {
    const { viewState, selectedFloor } = appState.state;
    if (viewState === 'TRANSITIONING' || selectedFloor === null) return;

    const room = getRoomConfig(selectedFloor, roomId);

    // If already inside a room, execute smooth twilight cross-fade switch (matches video 00:09.5 -> 00:13.0!)
    if (viewState === 'ROOM_VIEW') {
      if (appState.state.activeRoomId === roomId) return;
      this.switchRoomWithFade(roomId);
      return;
    }

    this.killTimeline();
    this.refs.cutaway.setHotspotsEnabled(false);

    appState.patch({
      viewState: 'TRANSITIONING',
      transitionTarget: 'ROOM_VIEW',
      activeRoomId: roomId,
    });

    this.roomBasePos.set(room.cameraPos.x, room.cameraPos.y, room.cameraPos.z);
    this.roomBaseLook.set(room.cameraLookAt.x, room.cameraLookAt.y, room.cameraLookAt.z);
    this.roomYawOffset = 0;
    this.roomTargetYawOffset = 0;
    this.roomPitchOffset = 0;
    this.roomTargetPitchOffset = 0;

    const { camera, env, cutaway } = this.refs;
    const p = this.proxy;
    const lookProxy = {
      x: this.currentTarget.x,
      y: this.currentTarget.y,
      z: this.currentTarget.z,
    };

    const tl = gsap.timeline({
      onUpdate: () => {
        camera.lookAt(lookProxy.x, lookProxy.y, lookProxy.z);
        this.currentTarget.set(lookProxy.x, lookProxy.y, lookProxy.z);
      },
      onComplete: () => {
        this.activeTimeline = null;
        appState.patch({ viewState: 'ROOM_VIEW', transitionTarget: null });
      },
    });
    this.activeTimeline = tl;

    // Stage 1: Swoop over room's top opening (0 -> 0.85s)
    tl.to(
      camera.position,
      {
        x: room.flyMidPos.x,
        y: room.flyMidPos.y,
        z: room.flyMidPos.z,
        duration: 0.82,
        ease: 'power2.inOut',
      },
      0
    );

    tl.to(
      lookProxy,
      {
        x: room.hotspotPos.x,
        y: 1.35,
        z: room.hotspotPos.z + 1.0,
        duration: 0.82,
        ease: 'power2.inOut',
      },
      0
    );

    // Stage 2: Dive cleanly down to eye level inside the 3D office while twilight skyline blooms outside windows!
    tl.call(() => env.setSkylineForRoomView(true), [], 0.55);

    tl.to(
      p,
      {
        studioBlend: 0,
        duration: 0.9,
        ease: 'power2.out',
        onUpdate: () => env.setStudioBlend(p.studioBlend),
      },
      0.55
    );

    tl.to(
      camera.position,
      {
        x: room.cameraPos.x,
        y: room.cameraPos.y,
        z: room.cameraPos.z,
        duration: 1.02,
        ease: 'power3.out',
      },
      0.78
    );

    tl.to(
      lookProxy,
      {
        x: room.cameraLookAt.x,
        y: room.cameraLookAt.y,
        z: room.cameraLookAt.z,
        duration: 1.02,
        ease: 'power3.out',
      },
      0.78
    );

    // Bring roof ceiling gently back overhead once camera is safely inside eye level
    tl.to(
      p,
      {
        roofProgress: 0,
        duration: 0.65,
        ease: 'power2.out',
        onUpdate: () => cutaway.setRoofProgress(p.roofProgress),
      },
      1.05
    );
  }

  private switchRoomWithFade(roomId: RoomId): void {
    const selectedFloor = appState.state.selectedFloor;
    if (selectedFloor === null) return;
    const room = getRoomConfig(selectedFloor, roomId);

    this.killTimeline();
    appState.patch({
      viewState: 'TRANSITIONING',
      transitionTarget: 'ROOM_VIEW',
      activeRoomId: roomId,
    });

    const veil = { opacity: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        this.activeTimeline = null;
        appState.patch({ viewState: 'ROOM_VIEW', transitionTarget: null });
      },
    });
    this.activeTimeline = tl;

    tl.to(veil, {
      opacity: 0.92,
      duration: 0.24,
      ease: 'power2.in',
      onUpdate: () => this.refs.setRoomVeilOpacity(veil.opacity),
    });

    tl.call(() => {
      this.roomBasePos.set(room.cameraPos.x, room.cameraPos.y, room.cameraPos.z);
      this.roomBaseLook.set(room.cameraLookAt.x, room.cameraLookAt.y, room.cameraLookAt.z);
      this.roomYawOffset = 0;
      this.roomTargetYawOffset = 0;
      this.roomPitchOffset = 0;
      this.roomTargetPitchOffset = 0;

      this.refs.camera.position.copy(this.roomBasePos);
      this.refs.camera.lookAt(this.roomBaseLook);
      this.currentTarget.copy(this.roomBaseLook);
    });

    tl.to(veil, {
      opacity: 0,
      duration: 0.36,
      ease: 'power2.out',
      onUpdate: () => this.refs.setRoomVeilOpacity(veil.opacity),
    });
  }

  public focusAgent(agentId: string): void {
    const { selectedFloor } = appState.state;
    if (selectedFloor === null) return;
    const agent = getAgentConfig(selectedFloor, agentId);
    if (!agent) return;
    appState.setSelectedAgent(agent.id);
    if (appState.state.viewState === 'FLOOR_PLAN' || appState.state.activeRoomId !== agent.roomId) {
      this.flyIntoRoom(agent.roomId);
    }
  }

  public backToFloorPlan(): void {
    const { viewState, selectedFloor } = appState.state;
    if (viewState === 'TRANSITIONING' || selectedFloor === null || viewState === 'TOWER') return;
    if (viewState === 'FLOOR_PLAN') return;

    const roomId = appState.state.activeRoomId ?? 'command';
    const room = getRoomConfig(selectedFloor, roomId);

    this.killTimeline();
    appState.patch({
      viewState: 'TRANSITIONING',
      transitionTarget: 'FLOOR_PLAN',
      activeRoomId: null,
    });

    this.isoYaw = Math.PI * 0.25;
    this.isoTargetYaw = Math.PI * 0.25;
    this.isoPitch = 0.62;
    this.isoTargetPitch = 0.62;
    this.isoDist = 27.6;
    this.isoTargetDist = 27.6;

    const { camera, env, cutaway } = this.refs;
    const p = this.proxy;
    const lookProxy = {
      x: this.currentTarget.x,
      y: this.currentTarget.y,
      z: this.currentTarget.z,
    };

    const tl = gsap.timeline({
      onUpdate: () => {
        camera.lookAt(lookProxy.x, lookProxy.y, lookProxy.z);
        this.currentTarget.set(lookProxy.x, lookProxy.y, lookProxy.z);
      },
      onComplete: () => {
        this.activeTimeline = null;
        cutaway.setHotspotsEnabled(true);
        appState.patch({ viewState: 'FLOOR_PLAN', transitionTarget: null });
      },
    });
    this.activeTimeline = tl;

    // Lift & dissolve roof immediately so camera escapes smoothly upward
    tl.to(
      p,
      {
        roofProgress: 1,
        studioBlend: 1,
        duration: 0.72,
        ease: 'power2.inOut',
        onUpdate: () => {
          cutaway.setRoofProgress(p.roofProgress);
          env.setStudioBlend(p.studioBlend);
        },
      },
      0
    );

    tl.call(() => env.setSkylineForRoomView(false), [], 0.55);

    // Stage 1: Rise vertically out of room clearing walls cleanly
    tl.to(
      camera.position,
      {
        x: room.flyMidPos.x,
        y: room.flyMidPos.y + 1.2,
        z: room.flyMidPos.z,
        duration: 0.65,
        ease: 'power2.in',
      },
      0
    );

    // Stage 2: Arc smoothly back to isometric 3/4 overview
    tl.to(
      camera.position,
      {
        x: ISO_POS.x,
        y: ISO_POS.y,
        z: ISO_POS.z,
        duration: 1.05,
        ease: 'power3.out',
      },
      0.55
    );

    tl.to(
      lookProxy,
      {
        x: ISO_TARGET.x,
        y: ISO_TARGET.y,
        z: ISO_TARGET.z,
        duration: 1.2,
        ease: 'power3.inOut',
      },
      0.1
    );
  }

  public backToTower(): void {
    const { viewState, selectedFloor } = appState.state;
    if (viewState === 'TRANSITIONING' || viewState === 'TOWER') return;

    const targetFloor = selectedFloor ?? 20;
    const floorY = this.refs.tower.getFloorCenterY(targetFloor);

    this.killTimeline();
    this.refs.cutaway.setHotspotsEnabled(false);

    appState.patch({
      viewState: 'TRANSITIONING',
      transitionTarget: 'TOWER',
      activeRoomId: null,
    });

    this.towerYaw = 0;
    this.towerTargetYaw = 0;
    this.towerPitch = 0.04;
    this.towerTargetPitch = 0.04;
    this.towerDist = 56;
    this.towerTargetDist = 56;

    const { camera, env, tower, cutaway } = this.refs;
    const p = this.proxy;
    const lookProxy = {
      x: this.currentTarget.x,
      y: this.currentTarget.y,
      z: this.currentTarget.z,
    };

    const tl = gsap.timeline({
      onUpdate: () => {
        camera.lookAt(lookProxy.x, lookProxy.y, lookProxy.z);
        this.currentTarget.set(lookProxy.x, lookProxy.y, lookProxy.z);
      },
      onComplete: () => {
        this.activeTimeline = null;
        cutaway.group.visible = false;
        cutaway.group.scale.setScalar(1);
        cutaway.group.position.set(0, 0, 0);
        tower.setTowerVisibility(1, 0);
        env.setEnvironmentOpacity(1, 0);
        env.setStudioBlend(0);
        this.refs.setCutawayLightIntensity(0);
        appState.patch({
          viewState: 'TOWER',
          transitionTarget: null,
          selectedFloor: null,
          hoveredAgentId: null,
          selectedAgentId: null,
        });
      },
    });
    this.activeTimeline = tl;

    // Step 1: Close roof back onto floor slab (exact reverse of lift-off!)
    tl.to(
      p,
      {
        roofProgress: 0,
        duration: 0.72,
        ease: 'power2.inOut',
        onUpdate: () => cutaway.setRoofProgress(p.roofProgress),
      },
      0
    );

    tl.to(
      camera.position,
      {
        x: 0,
        y: 6.5,
        z: 27,
        duration: 0.85,
        ease: 'power2.inOut',
      },
      0
    );

    tl.to(
      lookProxy,
      {
        x: 0,
        y: 1.0,
        z: 0,
        duration: 0.85,
        ease: 'power2.inOut',
      },
      0
    );

    // Step 2: Re-reveal twilight sky, bay water, skyline & TT GROUP tower gliding back up while floor re-docks
    tl.call(() => env.setSkylineForRoomView(false), [], 0.6);

    tl.to(
      p,
      {
        studioBlend: 0,
        towerOpacity: 1,
        towerYOffset: 0,
        envOpacity: 1,
        cutawayLight: 0,
        duration: 0.92,
        ease: 'power2.inOut',
        onUpdate: () => {
          env.setStudioBlend(p.studioBlend);
          tower.setTowerVisibility(p.towerOpacity, p.towerYOffset);
          env.setEnvironmentOpacity(p.envOpacity, p.towerYOffset * 0.5);
          this.refs.setCutawayLightIntensity(p.cutawayLight);
        },
      },
      0.62
    );

    tl.to(
      cutaway.group.scale,
      {
        x: 0.64,
        y: 0.64,
        z: 0.64,
        duration: 0.85,
        ease: 'power2.inOut',
      },
      0.62
    );

    tl.call(() => {
      cutaway.group.visible = false;
      tower.pulseFloor(targetFloor, 0.7);
    }, [], 1.46);

    tl.to(
      p,
      {
        floorPulse: 0,
        duration: 0.45,
        ease: 'power2.out',
        onUpdate: () => tower.pulseFloor(targetFloor, p.floorPulse),
      },
      1.48
    );

    // Step 3: Pull camera back to heroic establishing view across the bay
    tl.to(
      camera.position,
      {
        x: TOWER_HERO_POS.x,
        y: TOWER_HERO_POS.y,
        z: TOWER_HERO_POS.z,
        duration: 1.15,
        ease: 'power3.inOut',
      },
      0.95
    );

    tl.to(
      lookProxy,
      {
        x: TOWER_HERO_TARGET.x,
        y: floorY > 18 ? TOWER_HERO_TARGET.y : TOWER_HERO_TARGET.y,
        z: TOWER_HERO_TARGET.z,
        duration: 1.15,
        ease: 'power3.inOut',
      },
      0.95
    );
  }

  public update(deltaSec: number, elapsedSec: number): void {
    const view = appState.state.viewState;
    if (view === 'TRANSITIONING') return;

    const damp = 1 - Math.exp(-deltaSec * 6.5);
    const { camera } = this.refs;

    if (view === 'TOWER') {
      this.towerYaw += (this.towerTargetYaw - this.towerYaw) * damp;
      this.towerPitch += (this.towerTargetPitch - this.towerPitch) * damp;
      this.towerDist += (this.towerTargetDist - this.towerDist) * damp;

      const breathX = Math.sin(elapsedSec * 0.25) * 0.35;
      const breathY = Math.cos(elapsedSec * 0.32) * 0.16;

      camera.position.set(
        Math.sin(this.towerYaw) * this.towerDist + breathX,
        TOWER_HERO_TARGET.y + Math.sin(this.towerPitch) * this.towerDist * 0.55 + breathY - 0.7,
        Math.cos(this.towerYaw) * this.towerDist
      );
      camera.lookAt(TOWER_HERO_TARGET);
      this.currentTarget.copy(TOWER_HERO_TARGET);
    } else if (view === 'FLOOR_PLAN') {
      this.isoYaw += (this.isoTargetYaw - this.isoYaw) * damp;
      this.isoPitch += (this.isoTargetPitch - this.isoPitch) * damp;
      this.isoDist += (this.isoTargetDist - this.isoDist) * damp;

      const horiz = Math.cos(this.isoPitch) * this.isoDist;
      const cy = ISO_TARGET.y + Math.sin(this.isoPitch) * this.isoDist;
      camera.position.set(
        ISO_TARGET.x + Math.sin(this.isoYaw) * horiz,
        cy,
        ISO_TARGET.z + Math.cos(this.isoYaw) * horiz
      );
      camera.lookAt(ISO_TARGET);
      this.currentTarget.copy(ISO_TARGET);
    } else if (view === 'ROOM_VIEW') {
      this.roomYawOffset += (this.roomTargetYawOffset - this.roomYawOffset) * damp;
      this.roomPitchOffset += (this.roomTargetPitchOffset - this.roomPitchOffset) * damp;

      // Combine subtle cursor parallax with drag-to-look
      const totalYaw = this.roomYawOffset - this.pointerNormX * 0.08;
      const totalPitch = this.roomPitchOffset - this.pointerNormY * 0.04;

      const dir = new THREE.Vector3().subVectors(this.roomBaseLook, this.roomBasePos);
      const spherical = new THREE.Spherical().setFromVector3(dir);
      spherical.theta += totalYaw;
      spherical.phi = Math.max(0.9, Math.min(2.15, spherical.phi - totalPitch));
      dir.setFromSpherical(spherical);

      camera.position.copy(this.roomBasePos);
      const lookPoint = new THREE.Vector3().copy(this.roomBasePos).add(dir);
      camera.lookAt(lookPoint);
      this.currentTarget.copy(lookPoint);
    }
  }
}
