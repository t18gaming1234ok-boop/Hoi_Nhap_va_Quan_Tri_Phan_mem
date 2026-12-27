import * as THREE from 'three';
import type { AIAgentConfig } from '../data/buildingData';

interface AnimatedAgentRig {
  config: AIAgentConfig;
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  floorRing: THREE.Mesh;
  floorRingMat: THREE.MeshBasicMaterial;
  markerDot: THREE.Mesh;
  markerMat: THREE.MeshBasicMaterial;
  phase: number;
  baseY: number;
}

export class AIAgentBuilder {
  public readonly group = new THREE.Group();
  public readonly hitboxes: THREE.Mesh[] = [];

  private rigs = new Map<string, AnimatedAgentRig>();
  private hoveredId: string | null = null;
  private selectedId: string | null = null;

  constructor() {
    this.group.name = 'ai-workforce-agents';
  }

  public clear(): void {
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.group.clear();
    this.hitboxes.length = 0;
    this.rigs.clear();
  }

  public spawnAgents(agents: AIAgentConfig[]): void {
    this.clear();

    agents.forEach((cfg, index) => {
      const rig = this.createAgentRig(cfg, index * 1.37);
      this.group.add(rig.root);
      this.rigs.set(cfg.id, rig);
    });
  }

  private createAgentRig(cfg: AIAgentConfig, phase: number): AnimatedAgentRig {
    const root = new THREE.Group();
    root.position.set(cfg.position.x, cfg.position.y, cfg.position.z);
    root.rotation.y = cfg.rotationY;
    root.name = `ai-agent-${cfg.id}`;

    const isSeated = cfg.pose === 'seated-typing' || cfg.pose === 'seated-playtest';
    const scale = cfg.isDirector ? 1.07 : 1.0;

    const suitMat = new THREE.MeshStandardMaterial({
      color: cfg.suitColor,
      roughness: 0.58,
      metalness: 0.14,
    });
    const trousersMat = new THREE.MeshStandardMaterial({
      color: cfg.isDirector ? 0x0b121c : 0x1a1e26,
      roughness: 0.65,
      metalness: 0.1,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      roughness: 0.7,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: cfg.skinTone,
      roughness: 0.58,
      metalness: 0.04,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: cfg.hairColor,
      roughness: 0.62,
      metalness: 0.08,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: 0x141416,
      roughness: 0.35,
      metalness: 0.28,
    });
    const accentMat = new THREE.MeshBasicMaterial({
      color: cfg.accentColor,
    });

    const bodyGroup = new THREE.Group();
    bodyGroup.scale.setScalar(scale);
    root.add(bodyGroup);

    // Legs (posed seated vs standing)
    const hipY = isSeated ? 0.54 : 0.88;
    for (const side of [-1, 1]) {
      const hipX = side * 0.1;
      if (isSeated) {
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 6, 10), trousersMat);
        thigh.rotation.x = Math.PI / 2;
        thigh.position.set(hipX, hipY, 0.16);
        thigh.castShadow = true;
        bodyGroup.add(thigh);

        const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.34, 6, 10), trousersMat);
        calf.position.set(hipX, 0.28, 0.32);
        calf.castShadow = true;
        bodyGroup.add(calf);

        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.07, 0.19), shoeMat);
        shoe.position.set(hipX, 0.075, 0.38);
        bodyGroup.add(shoe);
      } else {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.66, 6, 10), trousersMat);
        leg.position.set(hipX, 0.48, 0);
        leg.castShadow = true;
        bodyGroup.add(leg);

        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.2), shoeMat);
        shoe.position.set(hipX, 0.075, 0.04);
        bodyGroup.add(shoe);
      }
    }

    // Torso pivot
    const torso = new THREE.Group();
    torso.position.set(0, hipY + 0.06, 0);
    bodyGroup.add(torso);

    const jacket = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.28, 8, 12), suitMat);
    jacket.scale.set(1.08, 1.0, 0.72);
    jacket.position.y = 0.25;
    jacket.castShadow = true;
    torso.add(jacket);

    // Crisp inner V-neck shirt collar
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.04), shirtMat);
    shirt.position.set(0, 0.33, 0.112);
    torso.add(shirt);

    // Gold tie / lapel badge (Giám Đốc Thành gets prominent gold executive tie & badge!)
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.24, 0.02), accentMat);
    tie.position.set(0, 0.28, 0.132);
    torso.add(tie);

    if (cfg.isDirector) {
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), accentMat);
      pin.position.set(0.095, 0.36, 0.125);
      torso.add(pin);
    }

    // Subtle futuristic AI collar halo ring
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.008, 6, 20),
      new THREE.MeshBasicMaterial({ color: cfg.accentColor, transparent: true, opacity: 0.78 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.47, 0);
    torso.add(collar);

    // Optional MoCap optical tracking markers (for Animation & VFX MoCap Actors!)
    if (cfg.isMoCapActor) {
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const dotPositions: Array<[number, number, number]> = [
        [-0.14, 0.44, 0.12],
        [0.14, 0.44, 0.12],
        [0, 0.32, 0.14],
        [-0.1, 0.12, 0.12],
        [0.1, 0.12, 0.12],
        [-0.1, 0.02, 0.12],
        [0.1, 0.02, 0.12],
      ];
      for (const [dx, dy, dz] of dotPositions) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), dotMat);
        dot.position.set(dx, dy, dz);
        torso.add(dot);
      }
    }

    // Head pivot
    const head = new THREE.Group();
    head.position.set(0, 0.56, 0);
    torso.add(head);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.1, 10), skinMat);
    neck.position.y = 0.0;
    head.add(neck);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 16), skinMat);
    skull.scale.set(0.92, 1.06, 0.96);
    skull.position.y = 0.13;
    skull.castShadow = true;
    head.add(skull);

    // Stylized sculpted hairstyle
    const style = cfg.hairStyle ?? 'sweep';
    if (style === 'bob') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.134, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
      cap.position.set(0, 0.145, -0.01);
      head.add(cap);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.12), hairMat);
      back.position.set(0, 0.09, -0.07);
      head.add(back);
    } else if (style === 'ponytail') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      cap.position.set(0, 0.15, -0.008);
      head.add(cap);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 6, 8), hairMat);
      tail.position.set(0, 0.06, -0.15);
      tail.rotation.x = 0.35;
      head.add(tail);
    } else {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat);
      cap.position.set(0, 0.155, -0.012);
      head.add(cap);
      const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.09), hairMat);
      tuft.position.set(style === 'slick' ? 0 : 0.025, 0.25, 0.055);
      tuft.rotation.z = style === 'slick' ? 0 : -0.12;
      head.add(tuft);
    }

    // Optional stylish eyeglasses
    if (cfg.hasGlasses) {
      const glassMat = new THREE.MeshStandardMaterial({ color: 0xd9b36a, metalness: 0.9, roughness: 0.2 });
      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.004, 6, 16), glassMat);
        rim.position.set(side * 0.042, 0.13, 0.116);
        head.add(rim);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.005, 0.005), glassMat);
      bridge.position.set(0, 0.132, 0.117);
      head.add(bridge);
    }

    // Optional white VR HMD visor (for QA VR/AR Playtesters!)
    if (cfg.hasVRHeadset) {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.095, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.25, metalness: 0.15 })
      );
      visor.position.set(0, 0.14, 0.105);
      head.add(visor);
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.132, 0.015, 6, 20),
        new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.5 })
      );
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, 0.14, 0);
      head.add(strap);
    }

    // Optional studio headphones (Audio/QA/Shader specialists)
    if (cfg.hasHeadset) {
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, metalness: 0.7, roughness: 0.28 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 8, 20, Math.PI), bandMat);
      band.position.set(0, 0.15, 0);
      head.add(band);
      for (const side of [-1, 1]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 12), bandMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(side * 0.125, 0.13, 0);
        head.add(cup);
        const led = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 6, 16), accentMat);
        led.rotation.y = Math.PI / 2;
        led.position.set(side * 0.143, 0.13, 0);
        head.add(led);
      }
    }

    // Articulated arms
    const buildArm = (side: number): THREE.Group => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.215, 0.43, 0);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 6, 8), suitMat);
      upper.position.set(0, -0.14, 0);
      upper.castShadow = true;
      armPivot.add(upper);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.2, 6, 8), suitMat);
      forearm.position.set(0, -0.34, 0.08);
      forearm.rotation.x = -0.65;
      armPivot.add(forearm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), skinMat);
      hand.position.set(0, -0.43, 0.2);
      armPivot.add(hand);

      return armPivot;
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);
    torso.add(leftArm);
    torso.add(rightArm);

    // Subtle game controller prop for playtester
    if (cfg.pose === 'seated-playtest') {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.06, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.3, metalness: 0.6 })
      );
      pad.position.set(0, 0.16, 0.38);
      torso.add(pad);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), accentMat);
      glow.position.set(0, 0.19, 0.41);
      torso.add(glow);
    }

    // Pose baseline angles
    if (cfg.pose === 'seated-typing' || cfg.pose === 'seated-playtest') {
      leftArm.rotation.x = -0.62;
      rightArm.rotation.x = -0.62;
      leftArm.rotation.z = -0.12;
      rightArm.rotation.z = 0.12;
    } else if (cfg.pose === 'standing-mixer') {
      leftArm.rotation.x = -0.58;
      rightArm.rotation.x = -0.58;
    } else if (cfg.pose === 'standing-executive') {
      leftArm.rotation.x = -0.12;
      rightArm.rotation.x = -0.25;
      leftArm.rotation.z = -0.06;
      rightArm.rotation.z = 0.14;
    } else if (cfg.pose === 'standing-presenting') {
      leftArm.rotation.x = -0.14;
      rightArm.rotation.x = -0.78;
      rightArm.rotation.z = 0.22;
    } else {
      leftArm.rotation.x = -0.28;
      rightArm.rotation.x = -0.28;
    }

    // Subtle glowing floor ring beneath feet (brighter for Giám Đốc Thành!)
    const floorRingMat = new THREE.MeshBasicMaterial({
      color: cfg.accentColor,
      transparent: true,
      opacity: cfg.isDirector ? 0.62 : 0.26,
      depthWrite: false,
    });
    const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.39, 32), floorRingMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.075;
    root.add(floorRing);

    // Subtle hovering identity diamond indicator above head (helps spot team members in Floor Plan!)
    const markerMat = new THREE.MeshBasicMaterial({
      color: cfg.accentColor,
      transparent: true,
      opacity: cfg.isDirector ? 0.95 : 0.72,
    });
    const markerDot = new THREE.Mesh(new THREE.OctahedronGeometry(cfg.isDirector ? 0.12 : 0.085, 0), markerMat);
    markerDot.position.y = isSeated ? 1.66 : 2.16 * scale;
    root.add(markerDot);

    // Invisible click/hover cylinder hitbox
    const hitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, isSeated ? 1.55 : 2.05, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.y = isSeated ? 0.8 : 1.02;
    hitbox.userData = { type: 'ai-agent', agentId: cfg.id };
    root.add(hitbox);
    this.hitboxes.push(hitbox);

    return {
      config: cfg,
      root,
      torso,
      head,
      leftArm,
      rightArm,
      floorRing,
      floorRingMat,
      markerDot,
      markerMat,
      phase,
      baseY: cfg.position.y,
    };
  }

  public setInteractionState(hoveredId: string | null, selectedId: string | null): void {
    this.hoveredId = hoveredId;
    this.selectedId = selectedId;
  }

  public update(elapsedSec: number): void {
    for (const [id, rig] of this.rigs.entries()) {
      const t = elapsedSec + rig.phase;
      const isHighlighted = id === this.hoveredId || id === this.selectedId;

      // Subtle breathing motion on torso
      rig.torso.scale.y = 1 + Math.sin(t * 2.2) * 0.012;

      // Pose-specific natural animations
      switch (rig.config.pose) {
        case 'seated-typing': {
          rig.leftArm.rotation.x = -0.62 + Math.sin(t * 7.4) * 0.05;
          rig.rightArm.rotation.x = -0.62 + Math.cos(t * 8.1) * 0.05;
          rig.head.rotation.y = Math.sin(t * 0.9) * 0.22;
          rig.head.rotation.x = 0.08 + Math.sin(t * 1.4) * 0.03;
          break;
        }
        case 'seated-playtest': {
          rig.leftArm.rotation.x = -0.58 + Math.sin(t * 4.5) * 0.04;
          rig.rightArm.rotation.x = -0.58 + Math.cos(t * 4.8) * 0.04;
          rig.torso.rotation.z = Math.sin(t * 1.9) * 0.04;
          rig.head.rotation.y = Math.sin(t * 1.3) * 0.16;
          break;
        }
        case 'standing-mixer': {
          rig.leftArm.rotation.x = -0.56 + Math.sin(t * 2.8) * 0.08;
          rig.rightArm.rotation.x = -0.56 + Math.cos(t * 2.4) * 0.09;
          rig.head.rotation.x = 0.08 + Math.sin(t * 3.6) * 0.05;
          rig.head.rotation.y = Math.sin(t * 0.85) * 0.24;
          break;
        }
        case 'standing-presenting': {
          rig.rightArm.rotation.x = -0.78 + Math.sin(t * 1.8) * 0.16;
          rig.rightArm.rotation.z = 0.2 + Math.cos(t * 1.3) * 0.08;
          rig.head.rotation.y = Math.sin(t * 0.75) * 0.2;
          break;
        }
        case 'standing-executive': {
          rig.rightArm.rotation.x = -0.24 + Math.sin(t * 1.1) * 0.07;
          rig.head.rotation.y = Math.sin(t * 0.58) * 0.18;
          rig.torso.rotation.y = Math.sin(t * 0.45) * 0.05;
          break;
        }
        case 'standing-reception': {
          rig.head.rotation.y = Math.sin(t * 0.7) * 0.16;
          rig.leftArm.rotation.x = -0.24 + Math.sin(t * 1.0) * 0.04;
          rig.rightArm.rotation.x = -0.24 + Math.cos(t * 1.0) * 0.04;
          break;
        }
      }

      // Floating diamond marker bob & rotate
      const baseMarkerY =
        rig.config.pose === 'seated-typing' || rig.config.pose === 'seated-playtest'
          ? 1.66
          : rig.config.isDirector
          ? 2.32
          : 2.16;
      rig.markerDot.position.y = baseMarkerY + Math.sin(t * 2.8) * 0.055;
      rig.markerDot.rotation.y = elapsedSec * 1.6 + rig.phase;

      // Highlight feedback on floor ring & marker
      rig.floorRingMat.opacity = isHighlighted
        ? 0.92
        : rig.config.isDirector
        ? 0.56 + Math.sin(t * 2.4) * 0.12
        : 0.24;
      rig.floorRing.scale.setScalar(isHighlighted ? 1.28 : 1.0);
      rig.markerMat.opacity = isHighlighted ? 1.0 : rig.config.isDirector ? 0.95 : 0.65;
    }
  }

  public dispose(): void {
    this.clear();
  }
}
