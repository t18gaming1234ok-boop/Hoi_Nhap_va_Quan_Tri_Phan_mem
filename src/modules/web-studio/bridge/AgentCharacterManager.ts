import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  DEPARTMENT_ORDER,
  STATUS_LABELS,
  type AgentActivity,
  type AgentStatus,
  type DepartmentId,
  type WsEvent,
} from '../types';
import {
  AGENT_LAYOUTS,
  REST_HOTSPOTS,
  findWalkPath,
  type AgentLayoutDef,
} from './agentRoomLayout';

type CharBehavior =
  | 'seated_rest'
  | 'seated_typing'
  | 'seated_thinking'
  | 'seated_celebrate'
  | 'standing_idle'
  | 'standing_talk'
  | 'walking';

const ACTIVITY_LABELS: Record<string, string> = {
  typing: 'Đang gõ code',
  thinking: 'Đang suy nghĩ',
  communicating: 'Đang trao đổi',
  celebrating: 'Hoàn tất!',
  resting: 'Nghỉ ngơi',
};

const WALK_SPEED = 1.45; // m/s natural indoor office pace
const TURN_SPEED = 8.0;

function lerpAngle(cur: number, target: number, alpha: number): number {
  let diff = ((target - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return cur + diff * Math.min(1, alpha);
}

interface ManagedCharacter {
  def: AgentLayoutDef;
  root: THREE.Group;
  model: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Map<string, THREE.AnimationAction>;
  activeClipName: string | null;
  activeAction: THREE.AnimationAction | null;
  headBone: THREE.Object3D | null;
  baseHeadRotX: number;
  baseHeadRotY: number;

  // Navigation & state machine
  currentNode: string;
  position: THREE.Vector3;
  yaw: number;
  targetYaw: number;
  waypoints: Array<[number, number, number]>;
  pendingArrival: (() => void) | null;
  seated: boolean;
  behavior: CharBehavior;
  claimedHotspotId: string | null;

  // Real backend AI Agent sync state
  wsStatus: AgentStatus;
  wsActivity: AgentActivity | null;
  wsTask: string;
  wsTargetDept: DepartmentId | null;

  // Autonomous idle / celebrate timers
  idleTimer: number;
  celebrateTimer: number;
  talkTimer: number;
  headPhase: number;

  // Floating overhead DOM nameplate
  tagEl: HTMLButtonElement;
  tagStatusEl: HTMLSpanElement;
  tagDotEl: HTMLSpanElement;
  lastTagSig: string;
}

/**
 * Loads the 7 real Draco-compressed Poly Molly Office Characters once,
 * animates them with AnimationMixer + smooth cross-fades, moves them strictly
 * along the wall-free corridor graph, and synchronizes every behavior with
 * real Backend/WebSocket AI Agent events.
 */
export class AgentCharacterManager {
  private overlayHost: HTMLElement;
  private parentGroup: THREE.Group;
  private onFocusAgent: (dept: DepartmentId) => void;

  private container = new THREE.Group();
  private loader: GLTFLoader;
  private draco: DRACOLoader;
  private characters = new Map<DepartmentId, ManagedCharacter>();
  private loadPromise: Promise<void> | null = null;
  private loaded = false;
  private visible = false;
  private disposed = false;

  // Queue real events received before GLBs finish loading
  private pendingEvents = new Map<DepartmentId, WsEvent>();
  private projVec = new THREE.Vector3();

  constructor(
    parentGroup: THREE.Group,
    overlayHost: HTMLElement,
    onFocusAgent: (dept: DepartmentId) => void
  ) {
    this.parentGroup = parentGroup;
    this.overlayHost = overlayHost;
    this.onFocusAgent = onFocusAgent;

    this.container.name = 'PolyMolly_7_Office_Agents';
    this.container.visible = false;
    this.parentGroup.add(this.container);

    this.draco = new DRACOLoader();
    this.draco.setDecoderPath('/draco/');
    this.draco.preload();

    this.loader = new GLTFLoader();
    this.loader.setDRACOLoader(this.draco);
  }

  public isLoaded(): boolean {
    return this.loaded;
  }

  public setVisible(val: boolean): void {
    this.visible = val;
    this.container.visible = val;
    if (!val) {
      for (const ch of this.characters.values()) {
        ch.tagEl.style.display = 'none';
      }
    }
  }

  public ensureLoaded(): Promise<void> {
    if (this.loaded || this.disposed) return Promise.resolve();
    if (this.loadPromise) return this.loadPromise;

    this.loadPromise = Promise.all(
      DEPARTMENT_ORDER.map((deptId, idx) => this.loadSingleCharacter(deptId, idx))
    )
      .then(() => {
        if (this.disposed) return;
        this.loaded = true;
        // Apply any real WebSocket events that arrived while models were loading
        for (const ev of this.pendingEvents.values()) {
          this.applyWsEvent(ev);
        }
        this.pendingEvents.clear();
      })
      .catch((err) => {
        console.warn('[AgentCharacterManager] Failed to load Poly Molly characters:', err);
        this.loadPromise = null;
      });
    return this.loadPromise;
  }

  private async loadSingleCharacter(deptId: DepartmentId, idx: number): Promise<void> {
    const def = AGENT_LAYOUTS[deptId];
    const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
      (resolve, reject) => {
        this.loader.load(def.modelUrl, resolve, undefined, reject);
      }
    );
    if (this.disposed) return;

    const root = new THREE.Group();
    root.name = `AgentChar_${deptId}`;
    const model = gltf.scene;

    // Tune shadow casting & matte clothing appearance
    let headBone: THREE.Object3D | null = null;
    model.traverse((obj) => {
      if (!headBone && obj.name.toLowerCase().includes('head') && !obj.name.toLowerCase().includes('top_end') && obj.type === 'Bone') {
        headBone = obj;
      }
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

    // Subtle colored ground ring directly beneath active desk seat
    const seatGeo = new THREE.RingGeometry(0.32, 0.38, 24);
    seatGeo.rotateX(-Math.PI / 2);
    const seatRing = new THREE.Mesh(
      seatGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(def.accent),
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    );
    seatRing.position.set(0, 0.03, 0);
    root.add(model, seatRing);

    const mixer = new THREE.AnimationMixer(model);
    const actions = new Map<string, THREE.AnimationAction>();
    for (const clip of gltf.animations) {
      const action = mixer.clipAction(clip);
      actions.set(clip.name.toLowerCase().trim(), action);
    }

    // Create floating DOM overhead nameplate
    const tagEl = document.createElement('button');
    tagEl.type = 'button';
    tagEl.className = 'ws-agent-tag';
    tagEl.style.display = 'none';
    tagEl.style.setProperty('--agent-accent', def.accent);
    tagEl.innerHTML = `
      <span class="ws-agent-tag__dot"></span>
      <span class="ws-agent-tag__short">${def.shortName}</span>
      <span class="ws-agent-tag__body">
        <span class="ws-agent-tag__name">${def.name}</span>
        <span class="ws-agent-tag__meta">${def.deptLabel} · <b class="ws-agent-tag__status">Sẵn sàng</b></span>
      </span>
    `;
    tagEl.title = `${def.name} — ${def.deptLabel}`;
    tagEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onFocusAgent(deptId);
    });
    this.overlayHost.appendChild(tagEl);

    const tagStatusEl = tagEl.querySelector('.ws-agent-tag__status') as HTMLSpanElement;
    const tagDotEl = tagEl.querySelector('.ws-agent-tag__dot') as HTMLSpanElement;

    const ch: ManagedCharacter = {
      def,
      root,
      model,
      mixer,
      actions,
      activeClipName: null,
      activeAction: null,
      headBone,
      baseHeadRotX: (headBone as THREE.Object3D | null)?.rotation.x ?? 0,
      baseHeadRotY: (headBone as THREE.Object3D | null)?.rotation.y ?? 0,
      currentNode: def.graphNode,
      position: new THREE.Vector3(...def.seatPos),
      yaw: def.seatYaw,
      targetYaw: def.seatYaw,
      waypoints: [],
      pendingArrival: null,
      seated: true,
      behavior: 'seated_rest',
      claimedHotspotId: null,
      wsStatus: 'idle',
      wsActivity: 'resting',
      wsTask: 'Sẵn sàng',
      wsTargetDept: null,
      // Stagger initial idle roam timers so agents never move in unison
      idleTimer: 3.5 + idx * 2.4,
      celebrateTimer: 0,
      talkTimer: 0,
      headPhase: idx * 1.13,
      tagEl,
      tagStatusEl,
      tagDotEl,
      lastTagSig: '',
    };

    root.position.copy(ch.position);
    root.rotation.y = ch.yaw;
    this.container.add(root);
    this.characters.set(deptId, ch);

    this.playClip(ch, ['sit_idle_rest', 'sit_desk', 'sit', 'idle'], true);
    this.syncNameplateContent(ch);
  }

  private resolveAction(ch: ManagedCharacter, candidates: string[]): [string, THREE.AnimationAction] | null {
    for (const c of candidates) {
      const exact = ch.actions.get(c.toLowerCase());
      if (exact) return [c.toLowerCase(), exact];
    }
    for (const c of candidates) {
      const key = c.toLowerCase();
      for (const [name, act] of ch.actions.entries()) {
        if (name.includes(key)) return [name, act];
      }
    }
    const first = ch.actions.entries().next();
    return first.done ? null : first.value;
  }

  private playClip(ch: ManagedCharacter, candidates: string[], loop = true, timeScale = 1.0): void {
    const found = this.resolveAction(ch, candidates);
    if (!found) return;
    const [clipName, next] = found;
    next.setEffectiveTimeScale(timeScale);
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;

    if (ch.activeClipName === clipName && ch.activeAction === next) {
      if (!next.isRunning()) next.play();
      return;
    }

    next.reset();
    next.fadeIn(0.32);
    next.play();
    if (ch.activeAction && ch.activeAction !== next) {
      ch.activeAction.fadeOut(0.32);
    }
    ch.activeClipName = clipName;
    ch.activeAction = next;
  }

  private releaseHotspot(ch: ManagedCharacter): void {
    ch.claimedHotspotId = null;
  }

  private isHotspotOccupied(hotspotId: string, selfDept: DepartmentId): boolean {
    for (const [d, other] of this.characters.entries()) {
      if (d !== selfDept && other.claimedHotspotId === hotspotId) return true;
    }
    return false;
  }

  private startWalkToNode(
    ch: ManagedCharacter,
    destNode: string,
    onArrive: () => void,
    alsoExitChair = true
  ): void {
    ch.waypoints = [];
    ch.pendingArrival = onArrive;

    if (ch.seated && alsoExitChair) {
      // Smoothly step out from chair to approachPos before corridor walk
      ch.seated = false;
      ch.waypoints.push(ch.def.approachPos);
    }
    const pts = findWalkPath(ch.currentNode, destNode);
    for (const p of pts) {
      const last = ch.waypoints[ch.waypoints.length - 1];
      if (!last || Math.hypot(p[0] - last[0], p[2] - last[2]) > 0.12) {
        ch.waypoints.push(p);
      }
    }
    if (ch.waypoints.length === 0) {
      ch.currentNode = destNode;
      onArrive();
      return;
    }
    ch.currentNode = destNode;
    ch.behavior = 'walking';
    this.playClip(ch, ['walk', 'idle'], true, 1.0);
  }

  private returnToDeskAndDo(
    ch: ManagedCharacter,
    mode: 'typing' | 'thinking' | 'rest' | 'celebrate'
  ): void {
    this.releaseHotspot(ch);
    const arriveAtSeat = () => {
      ch.position.set(...ch.def.seatPos);
      ch.targetYaw = ch.def.seatYaw;
      ch.seated = true;
      if (mode === 'typing') {
        ch.behavior = 'seated_typing';
        this.playClip(ch, ['sit_typing', 'sit_desk', 'sit', 'idle'], true, 1.05);
      } else if (mode === 'thinking') {
        ch.behavior = 'seated_thinking';
        this.playClip(ch, ['sit_thinking', 'sit_idle_rest', 'sit_desk', 'sit'], true, 0.95);
      } else if (mode === 'celebrate') {
        ch.behavior = 'seated_celebrate';
        ch.celebrateTimer = 3.2;
        this.playClip(ch, ['wave', 'sit_idle_rest', 'idle'], true, 1.0);
      } else {
        ch.behavior = 'seated_rest';
        this.playClip(ch, ['sit_idle_rest', 'sit_desk', 'sit', 'idle'], true, 0.9);
      }
      this.syncNameplateContent(ch);
    };

    const distToSeat = Math.hypot(
      ch.position.x - ch.def.seatPos[0],
      ch.position.z - ch.def.seatPos[2]
    );
    if (ch.seated && distToSeat < 0.25) {
      arriveAtSeat();
      return;
    }
    if (distToSeat < 1.1 && ch.currentNode === ch.def.graphNode) {
      ch.waypoints = [ch.def.seatPos];
      ch.pendingArrival = arriveAtSeat;
      ch.behavior = 'walking';
      this.playClip(ch, ['walk', 'idle'], true, 1.05);
      return;
    }
    this.startWalkToNode(
      ch,
      ch.def.graphNode,
      () => {
        ch.position.set(...ch.def.seatPos);
        arriveAtSeat();
      },
      true
    );
  }

  private inferIsThinking(ev: WsEvent): boolean {
    if (ev.activity === 'thinking') return true;
    if (ev.activity === 'typing') return false;
    return /phân tích|audit|điều phối|thiết kế|prd|playwright|suy nghĩ|review|kiểm tra/i.test(
      ev.currentTask
    );
  }

  /** Directly driven by real Backend / WebSocket AI Agent events — NO fake states. */
  public applyWsEvent(ev: WsEvent): void {
    const ch = this.characters.get(ev.department);
    if (!ch) {
      this.pendingEvents.set(ev.department, ev);
      return;
    }

    const prevStatus = ch.wsStatus;
    ch.wsStatus = ev.status;
    ch.wsActivity = ev.activity ?? null;
    ch.wsTask = ev.currentTask;
    ch.wsTargetDept = ev.targetDepartment ?? null;

    if (ev.status === 'working' || ev.status === 'bug_fixing') {
      const mode = ev.status === 'bug_fixing' ? 'typing' : this.inferIsThinking(ev) ? 'thinking' : 'typing';
      this.returnToDeskAndDo(ch, mode);
    } else if (ev.status === 'passing_asset') {
      this.releaseHotspot(ch);
      // Face colleague/target department and communicate
      const targetDef = ev.targetDepartment ? AGENT_LAYOUTS[ev.targetDepartment] : null;
      if (targetDef) {
        const dx = targetDef.seatPos[0] - ch.position.x;
        const dz = targetDef.seatPos[2] - ch.position.z;
        ch.targetYaw = Math.atan2(dx, dz);
      }
      ch.behavior = 'standing_talk';
      ch.talkTimer = 3.2;
      ch.waypoints = [];
      ch.pendingArrival = null;
      this.playClip(ch, ['talk', 'interact', 'wave', 'idle'], true, 1.0);
    } else if (ev.status === 'waiting_ceo') {
      this.releaseHotspot(ch);
      ch.behavior = 'standing_talk';
      ch.talkTimer = 6.0;
      this.playClip(ch, ['wave', 'talk', 'idle'], true, 0.95);
    } else if (ev.status === 'done') {
      if (prevStatus !== 'done') {
        this.returnToDeskAndDo(ch, 'celebrate');
      } else {
        this.returnToDeskAndDo(ch, 'rest');
      }
    } else if (ev.status === 'idle') {
      if (prevStatus !== 'idle') {
        ch.idleTimer = 3.5 + Math.random() * 5.0;
        this.returnToDeskAndDo(ch, 'rest');
      }
    }

    this.syncNameplateContent(ch);
  }

  private triggerNextIdleAction(ch: ManagedCharacter): void {
    // Roll realistic office break activities: rest seated, stand & observe, or walk to another room/lounge
    const roll = Math.random();
    if (roll < 0.32 && !ch.seated) {
      ch.idleTimer = 6.5 + Math.random() * 5.0;
      this.returnToDeskAndDo(ch, 'rest');
      return;
    }

    if (roll < 0.56) {
      // Stand up near desk & look around calmly
      this.releaseHotspot(ch);
      ch.idleTimer = 5.5 + Math.random() * 4.5;
      if (ch.seated) {
        ch.seated = false;
        ch.position.set(...ch.def.approachPos);
      }
      ch.behavior = 'standing_idle';
      this.playClip(ch, ['idle', 'relaxed'], true, 0.95);
      this.syncNameplateContent(ch);
      return;
    }

    // Visit a free social / coffee / observation hotspot in another area of the office
    const freeSpots = REST_HOTSPOTS.filter((h) => !this.isHotspotOccupied(h.id, ch.def.department));
    if (freeSpots.length === 0) {
      ch.idleTimer = 6.0;
      return;
    }
    const spot = freeSpots[Math.floor(Math.random() * freeSpots.length)];
    this.releaseHotspot(ch);
    ch.claimedHotspotId = spot.id;
    ch.idleTimer = 9.0 + Math.random() * 6.0;

    this.startWalkToNode(
      ch,
      spot.node,
      () => {
        const dx = spot.faceTarget[0] - ch.position.x;
        const dz = spot.faceTarget[2] - ch.position.z;
        ch.targetYaw = Math.atan2(dx, dz);
        ch.seated = false;
        if (spot.kind === 'coffee') {
          ch.behavior = 'standing_idle';
          this.playClip(ch, ['drink', 'idle'], true, 0.9);
        } else if (spot.kind === 'social') {
          ch.behavior = 'standing_talk';
          ch.talkTimer = 5.5;
          this.playClip(ch, ['talk', 'idle'], true, 0.9);
        } else {
          ch.behavior = 'standing_idle';
          this.playClip(ch, ['idle', 'relaxed'], true, 0.9);
        }
        this.syncNameplateContent(ch);
      },
      true
    );
  }

  private syncNameplateContent(ch: ManagedCharacter): void {
    let statusText = STATUS_LABELS[ch.wsStatus];
    if (ch.wsStatus === 'working' && ch.behavior === 'seated_thinking') {
      statusText = ACTIVITY_LABELS.thinking;
    } else if (ch.wsStatus === 'working' && ch.behavior === 'seated_typing') {
      statusText = ACTIVITY_LABELS.typing;
    } else if (ch.wsStatus === 'passing_asset') {
      statusText = ACTIVITY_LABELS.communicating;
    } else if (ch.wsStatus === 'idle') {
      statusText = ch.behavior === 'walking' ? 'Đi dạo' : ch.claimedHotspotId ? 'Nghỉ giải lao' : 'Sẵn sàng';
    } else if (ch.wsStatus === 'done' && ch.celebrateTimer > 0) {
      statusText = ACTIVITY_LABELS.celebrating;
    }

    const sig = `${ch.wsStatus}|${statusText}`;
    if (ch.lastTagSig === sig) return;
    ch.lastTagSig = sig;
    ch.tagStatusEl.textContent = statusText;
    ch.tagEl.dataset.status = ch.wsStatus;
    ch.tagEl.title = `${ch.def.name} (${ch.def.deptLabel}) · ${statusText}`;
    const dotColors: Record<AgentStatus, string> = {
      idle: '#94a3b8',
      working: '#0ea5e9',
      passing_asset: '#e8b85c',
      bug_fixing: '#ef4444',
      waiting_ceo: '#f59e0b',
      done: '#10b981',
    };
    ch.tagDotEl.style.background = dotColors[ch.wsStatus];
  }

  public update(dt: number, elapsed: number, camera: THREE.Camera): void {
    if (!this.loaded || !this.visible) return;
    const safeDt = Math.min(dt, 0.08);
    const projectedTags: Array<{ ch: ManagedCharacter; sx: number; sy: number; compact: boolean }> = [];

    for (const ch of this.characters.values()) {
      // Advance animation mixer
      ch.mixer.update(safeDt);

      // Move along corridor waypoints if walking
      if (ch.waypoints.length > 0) {
        const next = ch.waypoints[0];
        const dx = next[0] - ch.position.x;
        const dz = next[2] - ch.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= WALK_SPEED * safeDt + 0.04) {
          ch.position.x = next[0];
          ch.position.z = next[2];
          ch.waypoints.shift();
          if (ch.waypoints.length === 0) {
            const cb = ch.pendingArrival;
            ch.pendingArrival = null;
            cb?.();
          }
        } else {
          const step = (WALK_SPEED * safeDt) / dist;
          ch.position.x += dx * step;
          ch.position.z += dz * step;
          ch.targetYaw = Math.atan2(dx, dz);
        }
      }

      // Smoothly turn character toward target yaw
      ch.yaw = lerpAngle(ch.yaw, ch.targetYaw, safeDt * TURN_SPEED);
      ch.root.position.copy(ch.position);
      ch.root.rotation.y = ch.yaw;

      // Subtle alive head micro-motion while seated/thinking
      if (ch.headBone) {
        if (ch.behavior === 'seated_thinking') {
          ch.headBone.rotation.y = ch.baseHeadRotY + Math.sin(elapsed * 0.9 + ch.headPhase) * 0.14;
        } else if (ch.behavior === 'seated_typing') {
          ch.headBone.rotation.y = ch.baseHeadRotY + Math.sin(elapsed * 1.6 + ch.headPhase) * 0.07;
        }
      }

      // Celebrate -> settle into calm seated rest
      if (ch.behavior === 'seated_celebrate' && ch.celebrateTimer > 0) {
        ch.celebrateTimer -= safeDt;
        if (ch.celebrateTimer <= 0) {
          ch.behavior = 'seated_rest';
          this.playClip(ch, ['sit_idle_rest', 'sit_desk', 'sit', 'idle'], true, 0.9);
          this.syncNameplateContent(ch);
        }
      }

      // Talk -> settle back gracefully when timer ends
      if (ch.behavior === 'standing_talk' && ch.wsStatus === 'idle' && ch.talkTimer > 0) {
        ch.talkTimer -= safeDt;
        if (ch.talkTimer <= 0) {
          ch.behavior = 'standing_idle';
          this.playClip(ch, ['idle', 'relaxed'], true, 0.9);
          this.syncNameplateContent(ch);
        }
      }

      // Autonomous idle roam ONLY when real backend agent status is 'idle'
      if (ch.wsStatus === 'idle' && ch.waypoints.length === 0) {
        ch.idleTimer -= safeDt;
        if (ch.idleTimer <= 0) {
          this.triggerNextIdleAction(ch);
        }
      }

      // Project floating overhead nameplate
      const headOffset = ch.seated ? 1.55 : 1.98;
      this.projVec.set(ch.position.x, ch.position.y + headOffset, ch.position.z).project(camera);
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
        const camDist = camera.position.distanceTo(ch.position);
        const compact = camDist > 22;
        projectedTags.push({ ch, sx, sy, compact });
      } else {
        ch.tagEl.style.display = 'none';
      }
    }

    // 2-pass screen-space separation so floating pills never overlap each other
    projectedTags.sort((a, b) => a.sy - b.sy);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < projectedTags.length; i++) {
        for (let j = i + 1; j < projectedTags.length; j++) {
          const a = projectedTags[i];
          const b = projectedTags[j];
          const minX = a.compact && b.compact ? 74 : 148;
          const minY = a.compact && b.compact ? 24 : 36;
          if (Math.abs(a.sx - b.sx) < minX && Math.abs(b.sy - a.sy) < minY) {
            const push = (minY - Math.abs(b.sy - a.sy)) * 0.55;
            a.sy -= push;
            b.sy += push;
          }
        }
      }
    }

    for (const { ch, sx, sy, compact } of projectedTags) {
      ch.tagEl.classList.toggle('ws-agent-tag--compact', compact);
      ch.tagEl.style.left = `${Math.max(46, Math.min(window.innerWidth - 46, sx))}px`;
      ch.tagEl.style.top = `${Math.max(82, Math.min(window.innerHeight - 92, sy))}px`;
      ch.tagEl.style.display = 'inline-flex';
    }
  }

  public getAgentWorldPosition(deptId: DepartmentId): THREE.Vector3 | null {
    const ch = this.characters.get(deptId);
    return ch ? ch.position.clone() : null;
  }

  public triggerSalaryCelebration(depts: DepartmentId[], amountLabel: string): void {
    for (const deptId of depts) {
      const ch = this.characters.get(deptId);
      if (!ch) continue;
      ch.celebrateTimer = 4.6;
      ch.behavior = 'seated_celebrate';
      this.playClip(ch, ['wave', 'talk', 'sit_idle_rest', 'idle'], true, 1.15);

      const oldBadge = ch.tagEl.querySelector('.ws-salary-badge');
      if (oldBadge) oldBadge.remove();
      const badge = document.createElement('span');
      badge.className = 'ws-salary-badge';
      badge.textContent = `💸 ${amountLabel}`;
      ch.tagEl.appendChild(badge);
      ch.tagEl.classList.add('ws-agent-tag--paid');
      window.setTimeout(() => {
        badge.remove();
        ch.tagEl.classList.remove('ws-agent-tag--paid');
      }, 4200);
    }
  }

  public getLoadedCount(): number {
    return this.characters.size;
  }

  public dispose(): void {
    this.disposed = true;
    for (const ch of this.characters.values()) {
      ch.mixer.stopAllAction();
      ch.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m?.dispose();
        }
      });
      ch.tagEl.remove();
    }
    this.characters.clear();
    this.parentGroup.remove(this.container);
    this.draco.dispose();
  }
}
