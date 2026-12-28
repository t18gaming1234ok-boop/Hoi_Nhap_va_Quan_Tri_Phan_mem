import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BlenderSceneKey } from '../../../data/blenderScenes';
import {
  FACILITY_NPCS,
  isFacilityScene,
  type FacilityNpcDef,
  type FacilitySceneKey,
} from './facilityNpcLayout';

const WALK_SPEED = 1.25;
const TURN_SPEED = 6.5;

function lerpAngle(cur: number, target: number, alpha: number): number {
  let diff = ((target - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return cur + diff * Math.min(1, alpha);
}

interface ManagedNpc {
  def: FacilityNpcDef;
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Map<string, THREE.AnimationAction>;
  activeClip: string | null;
  activeAction: THREE.AnimationAction | null;
  position: THREE.Vector3;
  yaw: number;
  targetYaw: number;
  wpIdx: number;
  moving: boolean;
  dwellTimer: number;
  seated: boolean;
  tagEl: HTMLButtonElement;
  tagStatusEl: HTMLSpanElement;
}

/**
 * Lazy-loading 3D NPC manager for TT_Medical, TT_Recreation & TT_Lobby.
 * Uses real Draco-compressed Poly Molly characters with AnimationMixer cross-fades
 * and compact zero-overlap DOM nameplates reusing `.ws-agent-tag`.
 */
export class FacilityNpcManager {
  private parentGroup: THREE.Group;
  private overlayHost: HTMLElement;
  private onFocusZone: (zoneId: string) => void;

  private loader: GLTFLoader;
  private draco: DRACOLoader;
  private sceneGroups = new Map<FacilitySceneKey, THREE.Group>();
  private sceneNpcs = new Map<FacilitySceneKey, ManagedNpc[]>();
  private loadPromises = new Map<FacilitySceneKey, Promise<void>>();
  private activeScene: FacilitySceneKey | null = null;
  private projVec = new THREE.Vector3();
  private disposed = false;

  constructor(
    parentGroup: THREE.Group,
    overlayHost: HTMLElement,
    onFocusZone: (zoneId: string) => void
  ) {
    this.parentGroup = parentGroup;
    this.overlayHost = overlayHost;
    this.onFocusZone = onFocusZone;

    this.draco = new DRACOLoader();
    this.draco.setDecoderPath('/draco/');
    this.draco.preload();

    this.loader = new GLTFLoader();
    this.loader.setDRACOLoader(this.draco);
  }

  public setActiveScene(sceneKey: BlenderSceneKey): void {
    const next: FacilitySceneKey | null = isFacilityScene(sceneKey) ? sceneKey : null;
    this.activeScene = next;

    for (const [k, g] of this.sceneGroups.entries()) {
      g.visible = k === next;
    }
    for (const [k, list] of this.sceneNpcs.entries()) {
      if (k !== next) {
        for (const npc of list) npc.tagEl.style.display = 'none';
      }
    }

    if (next) {
      void this.ensureSceneLoaded(next);
    }
  }

  private ensureSceneLoaded(sceneKey: FacilitySceneKey): Promise<void> {
    if (this.sceneNpcs.has(sceneKey) || this.disposed) return Promise.resolve();
    const existing = this.loadPromises.get(sceneKey);
    if (existing) return existing;

    const group = new THREE.Group();
    group.name = `FacilityNPCs_${sceneKey}`;
    group.visible = this.activeScene === sceneKey;
    this.parentGroup.add(group);
    this.sceneGroups.set(sceneKey, group);

    const defs = FACILITY_NPCS.filter((n) => n.scene === sceneKey);
    const p = Promise.all(defs.map((def, idx) => this.loadNpc(def, group, idx)))
      .then((loaded) => {
        if (this.disposed) return;
        this.sceneNpcs.set(sceneKey, loaded.filter(Boolean) as ManagedNpc[]);
      })
      .catch((err) => {
        console.warn(`[FacilityNpcManager] Load error for ${sceneKey}:`, err);
        this.loadPromises.delete(sceneKey);
      });

    this.loadPromises.set(sceneKey, p);
    return p;
  }

  private async loadNpc(
    def: FacilityNpcDef,
    group: THREE.Group,
    idx: number
  ): Promise<ManagedNpc | null> {
    const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
      (resolve, reject) => this.loader.load(def.modelUrl, resolve, undefined, reject)
    );
    if (this.disposed) return null;

    const root = new THREE.Group();
    root.name = `NPC_${def.id}`;
    const model = gltf.scene;
    model.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.roughness = Math.max(0.6, m.roughness);
            m.metalness = 0.0;
          }
        }
      }
    });

    const ringGeo = new THREE.RingGeometry(0.28, 0.34, 20);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(def.accent),
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      })
    );
    ring.position.set(0, 0.03, 0);
    root.add(model, ring);

    const mixer = new THREE.AnimationMixer(model);
    const actions = new Map<string, THREE.AnimationAction>();
    for (const clip of gltf.animations) {
      actions.set(clip.name.toLowerCase().trim(), mixer.clipAction(clip));
    }

    const first = def.waypoints[0];
    const tagEl = document.createElement('button');
    tagEl.type = 'button';
    tagEl.className = 'ws-agent-tag ws-agent-tag--compact';
    tagEl.style.display = 'none';
    tagEl.style.setProperty('--agent-accent', def.accent);
    tagEl.title = `${def.name} — ${def.role}`;
    tagEl.innerHTML = `
      <span class="ws-agent-tag__dot" style="background:${def.accent}"></span>
      <span class="ws-agent-tag__short">${def.shortName}</span>
      <span class="ws-agent-tag__body">
        <span class="ws-agent-tag__name">${def.name}</span>
        <span class="ws-agent-tag__meta">${def.role} · <b class="ws-agent-tag__status">${first.statusLabel}</b></span>
      </span>
    `;
    tagEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onFocusZone(def.zoneId);
    });
    this.overlayHost.appendChild(tagEl);

    const npc: ManagedNpc = {
      def,
      root,
      mixer,
      actions,
      activeClip: null,
      activeAction: null,
      position: new THREE.Vector3(...first.pos),
      yaw: first.yaw,
      targetYaw: first.yaw,
      wpIdx: 0,
      moving: false,
      dwellTimer: first.dwellSec * (0.45 + (idx % 3) * 0.25),
      seated: Boolean(first.seated),
      tagEl,
      tagStatusEl: tagEl.querySelector('.ws-agent-tag__status') as HTMLSpanElement,
    };

    root.position.copy(npc.position);
    root.rotation.y = npc.yaw;
    group.add(root);
    this.playClip(npc, this.clipCandidates(first.clip));
    return npc;
  }

  private clipCandidates(clip: string): string[] {
    if (clip === 'sit_typing') return ['sit_typing', 'sit_desk', 'sit', 'idle'];
    if (clip === 'sit_idle_rest') return ['sit_idle_rest', 'sit_desk', 'sit', 'idle'];
    if (clip === 'drink') return ['drink', 'sit_drink', 'idle'];
    if (clip === 'talk') return ['talk', 'wave', 'idle'];
    if (clip === 'wave') return ['wave', 'talk', 'idle'];
    if (clip === 'interact') return ['interact', 'talk', 'idle'];
    if (clip === 'walk') return ['walk', 'idle'];
    return ['idle', 'relaxed'];
  }

  private playClip(npc: ManagedNpc, candidates: string[]): void {
    let found: [string, THREE.AnimationAction] | null = null;
    for (const c of candidates) {
      const exact = npc.actions.get(c.toLowerCase());
      if (exact) {
        found = [c.toLowerCase(), exact];
        break;
      }
    }
    if (!found) {
      for (const c of candidates) {
        for (const [k, a] of npc.actions.entries()) {
          if (k.includes(c.toLowerCase())) {
            found = [k, a];
            break;
          }
        }
        if (found) break;
      }
    }
    if (!found) return;
    const [name, next] = found;
    if (npc.activeClip === name && npc.activeAction === next) {
      if (!next.isRunning()) next.play();
      return;
    }
    next.setLoop(THREE.LoopRepeat, Infinity);
    next.reset().fadeIn(0.32).play();
    if (npc.activeAction && npc.activeAction !== next) {
      npc.activeAction.fadeOut(0.32);
    }
    npc.activeClip = name;
    npc.activeAction = next;
  }

  public update(dt: number, camera: THREE.Camera): void {
    if (!this.activeScene) return;
    const list = this.sceneNpcs.get(this.activeScene);
    if (!list || list.length === 0) return;
    const safeDt = Math.min(dt, 0.08);
    const tags: Array<{ npc: ManagedNpc; sx: number; sy: number; compact: boolean }> = [];

    for (const npc of list) {
      npc.mixer.update(safeDt);

      const curWp = npc.def.waypoints[npc.wpIdx];
      if (npc.moving) {
        const dx = curWp.pos[0] - npc.position.x;
        const dz = curWp.pos[2] - npc.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= WALK_SPEED * safeDt + 0.04) {
          npc.position.set(...curWp.pos);
          npc.moving = false;
          npc.seated = Boolean(curWp.seated);
          npc.targetYaw = curWp.yaw;
          npc.dwellTimer = curWp.dwellSec;
          this.playClip(npc, this.clipCandidates(curWp.clip));
          npc.tagStatusEl.textContent = curWp.statusLabel;
        } else {
          const step = (WALK_SPEED * safeDt) / dist;
          npc.position.x += dx * step;
          npc.position.z += dz * step;
          npc.targetYaw = Math.atan2(dx, dz);
        }
      } else {
        npc.dwellTimer -= safeDt;
        if (npc.dwellTimer <= 0 && npc.def.waypoints.length > 1) {
          const nextIdx = (npc.wpIdx + 1) % npc.def.waypoints.length;
          const nextWp = npc.def.waypoints[nextIdx];
          npc.wpIdx = nextIdx;
          const moveDist = Math.hypot(nextWp.pos[0] - npc.position.x, nextWp.pos[2] - npc.position.z);
          if (moveDist > 0.25) {
            npc.moving = true;
            npc.seated = false;
            this.playClip(npc, this.clipCandidates('walk'));
            npc.tagStatusEl.textContent = 'Di chuyển';
          } else {
            npc.seated = Boolean(nextWp.seated);
            npc.targetYaw = nextWp.yaw;
            npc.dwellTimer = nextWp.dwellSec;
            this.playClip(npc, this.clipCandidates(nextWp.clip));
            npc.tagStatusEl.textContent = nextWp.statusLabel;
          }
        }
      }

      npc.yaw = lerpAngle(npc.yaw, npc.targetYaw, safeDt * TURN_SPEED);
      npc.root.position.copy(npc.position);
      npc.root.rotation.y = npc.yaw;

      const headOffset = npc.seated ? 1.55 : 1.98;
      this.projVec.set(npc.position.x, npc.position.y + headOffset, npc.position.z).project(camera);
      const inView =
        this.projVec.z >= -1 &&
        this.projVec.z <= 1 &&
        this.projVec.x >= -1.05 &&
        this.projVec.x <= 1.05 &&
        this.projVec.y >= -1.05 &&
        this.projVec.y <= 1.05;

      if (inView) {
        const sx = (this.projVec.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-this.projVec.y * 0.5 + 0.5) * window.innerHeight;
        const dist = camera.position.distanceTo(npc.position);
        tags.push({ npc, sx, sy, compact: dist > 20 });
      } else {
        npc.tagEl.style.display = 'none';
      }
    }

    // 2-pass screen-space separation to prevent overlapping tags
    tags.sort((a, b) => a.sy - b.sy);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < tags.length; i++) {
        for (let j = i + 1; j < tags.length; j++) {
          const a = tags[i];
          const b = tags[j];
          const minX = a.compact && b.compact ? 82 : 148;
          const minY = a.compact && b.compact ? 24 : 36;
          if (Math.abs(a.sx - b.sx) < minX && Math.abs(b.sy - a.sy) < minY) {
            const push = (minY - Math.abs(b.sy - a.sy)) * 0.55;
            a.sy -= push;
            b.sy += push;
          }
        }
      }
    }

    for (const { npc, sx, sy, compact } of tags) {
      npc.tagEl.classList.toggle('ws-agent-tag--compact', compact);
      npc.tagEl.style.left = `${Math.max(46, Math.min(window.innerWidth - 46, sx))}px`;
      npc.tagEl.style.top = `${Math.max(82, Math.min(window.innerHeight - 92, sy))}px`;
      npc.tagEl.style.display = 'inline-flex';
    }
  }

  public dispose(): void {
    this.disposed = true;
    for (const list of this.sceneNpcs.values()) {
      for (const npc of list) {
        npc.mixer.stopAllAction();
        npc.root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) m?.dispose();
          }
        });
        npc.tagEl.remove();
      }
    }
    this.sceneNpcs.clear();
    for (const g of this.sceneGroups.values()) this.parentGroup.remove(g);
    this.sceneGroups.clear();
    this.draco.dispose();
  }
}
