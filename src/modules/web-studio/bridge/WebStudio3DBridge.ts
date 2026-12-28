import * as THREE from 'three';
import type { BlenderApp } from '../../../scene/BlenderApp';
import {
  DEPARTMENT_META,
  DEPARTMENT_ORDER,
  GATE_BADGE_TEXT,
  GATE_TITLE_MAP,
  STATUS_LABELS,
  type AgentStatus,
  type DepartmentId,
  type GateId,
  type WsEvent,
} from '../types';
import { AgentCharacterManager } from './AgentCharacterManager';
import { FacilityNpcManager } from './FacilityNpcManager';
import { isFacilityScene } from './facilityNpcLayout';

/** Exact CEO Thanh Penthouse anchors matching src/data/blenderScenes.ts */
const CEO_BEACON_POS = new THREE.Vector3(-12.7, 2.6, -8.75);
// Positioned slightly right of center so the floating Gate card stays clear of left callout cards
const CEO_ALERT_ANCHOR = new THREE.Vector3(1.2, 3.2, -2.5);
const CAMPUS_ROOF_POS = new THREE.Vector3(0, 99, 0);

const STATUS_HEX: Record<AgentStatus, number> = {
  idle: 0x94a3b8,
  working: 0x0ea5e9,
  passing_asset: 0xe8b85c,
  bug_fixing: 0xef4444,
  waiting_ceo: 0xf6cf7f,
  done: 0x10b981,
};

interface RoomVisual {
  group: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  light: THREE.PointLight;
  anchor: THREE.Vector3;
}

/**
 * Non-destructive Digital Twin 3D Connector for the 7 AI Web Studio rooms + CEO Penthouse.
 * STRICT: Zero MutationObserver — uses throttled ~2.5 Hz equality-guarded DOM sync.
 */
export class WebStudio3DBridge {
  private app: BlenderApp;
  private overlayHost: HTMLElement;
  private onOpenGate: (gate: GateId | null) => void;

  private root = new THREE.Group();
  private rooms = new Map<DepartmentId, RoomVisual>();
  private transferGroup = new THREE.Group();
  private activeBeams: Array<{
    curve: THREE.QuadraticBezierCurve3;
    orb: THREE.Mesh;
    line: THREE.Line;
    phase: number;
    expiresAt: number;
  }> = [];

  // 3D Synchronized Money Fountain for AI Agent payroll
  private moneyGroup = new THREE.Group();
  private moneyCoinGeo: THREE.CylinderGeometry;
  private moneyBillGeo: THREE.PlaneGeometry;
  private moneyCoinMat: THREE.MeshStandardMaterial;
  private moneyBillMat: THREE.MeshStandardMaterial;
  private moneyParticles: Array<{
    mesh: THREE.Mesh;
    vel: THREE.Vector3;
    spin: THREE.Vector3;
    age: number;
    life: number;
  }> = [];
  private paidFlashUntil = new Map<DepartmentId, number>();

  private qaAlertLine: THREE.Line;
  private qaAlertMat: THREE.LineBasicMaterial;
  private ceoGroup = new THREE.Group();
  private ceoRing: THREE.Mesh;
  private ceoLight: THREE.PointLight;
  private campusBeacon: THREE.Mesh;

  private states = new Map<DepartmentId, WsEvent>();
  private activeGate: GateId | null = null;
  private ceoAlertEl: HTMLButtonElement;
  private projVec = new THREE.Vector3();
  private characterManager: AgentCharacterManager;
  private facilityNpcManager: FacilityNpcManager;

  private lastDomSync = -1;
  private lastSceneKey = '';
  private lastBadgeSig = '';
  private unregisterFrame: (() => void) | null = null;
  private unsubscribeState: (() => void) | null = null;
  private domTimers: number[] = [];
  private disposed = false;

  constructor(app: BlenderApp, overlayHost: HTMLElement, onOpenGate: (gate: GateId | null) => void) {
    this.app = app;
    this.overlayHost = overlayHost;
    this.onOpenGate = onOpenGate;

    this.root.name = 'WebStudio_DigitalTwin_Bridge';
    this.root.add(this.transferGroup);
    this.moneyGroup.name = 'WebStudio_Money_Fountain';
    this.root.add(this.moneyGroup);

    // Shared crisp geometries & CanvasTexture for 500K banknote + gold coin
    this.moneyCoinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.028, 14);
    this.moneyCoinMat = new THREE.MeshStandardMaterial({
      color: 0xffd15c,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      metalness: 0.92,
      roughness: 0.2,
    });
    this.moneyBillGeo = new THREE.PlaneGeometry(0.34, 0.16);
    const billCanvas = document.createElement('canvas');
    billCanvas.width = 256;
    billCanvas.height = 120;
    const bctx = billCanvas.getContext('2d');
    if (bctx) {
      const grad = bctx.createLinearGradient(0, 0, 256, 120);
      grad.addColorStop(0, '#047857');
      grad.addColorStop(0.5, '#10b981');
      grad.addColorStop(1, '#065f46');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, 256, 120);
      bctx.strokeStyle = '#fde68a';
      bctx.lineWidth = 6;
      bctx.strokeRect(8, 8, 240, 104);
      bctx.fillStyle = '#fef3c7';
      bctx.font = 'bold 40px sans-serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillText('500K ₫', 128, 52);
      bctx.font = 'bold 18px sans-serif';
      bctx.fillText('TT GROUP BANK', 128, 88);
    }
    const billTex = new THREE.CanvasTexture(billCanvas);
    billTex.colorSpace = THREE.SRGBColorSpace;
    this.moneyBillMat = new THREE.MeshStandardMaterial({
      map: billTex,
      emissive: 0x065f46,
      emissiveIntensity: 0.35,
      roughness: 0.42,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });

    // 7 Web Studio room floor rings + localized PointLights
    for (const deptId of DEPARTMENT_ORDER) {
      const meta = DEPARTMENT_META[deptId];
      const g = new THREE.Group();
      const anchor = new THREE.Vector3(meta.anchor[0], meta.anchor[1], meta.anchor[2]);
      const ringGeo = new THREE.RingGeometry(0.95, 1.12, 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: STATUS_HEX.idle,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(anchor.x, 0.06, anchor.z);
      const light = new THREE.PointLight(STATUS_HEX.idle, 0.0, 7.5);
      light.position.set(anchor.x, anchor.y + 0.9, anchor.z);
      g.add(ring, light);
      this.root.add(g);
      this.rooms.set(deptId, { group: g, ring, ringMat, light, anchor });
    }

    // Flashing red warning link between QA & Frontend during bug_fixing
    const qaPos = new THREE.Vector3(...DEPARTMENT_META['06-qa-automation'].anchor);
    const fePos = new THREE.Vector3(...DEPARTMENT_META['03-frontend-web3d'].anchor);
    const mid = qaPos.clone().lerp(fePos, 0.5).add(new THREE.Vector3(0, 1.6, 0));
    const qaCurve = new THREE.QuadraticBezierCurve3(qaPos, mid, fePos);
    const qaGeo = new THREE.BufferGeometry().setFromPoints(qaCurve.getPoints(24));
    this.qaAlertMat = new THREE.LineBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.0 });
    this.qaAlertLine = new THREE.Line(qaGeo, this.qaAlertMat);
    this.root.add(this.qaAlertLine);

    // Golden Penthouse Beacon on CEO Thanh floor
    const ceoRingGeo = new THREE.RingGeometry(0.9, 1.18, 36);
    ceoRingGeo.rotateX(-Math.PI / 2);
    this.ceoRing = new THREE.Mesh(
      ceoRingGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf6cf7f,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.ceoRing.position.set(CEO_BEACON_POS.x, 0.12, CEO_BEACON_POS.z);
    this.ceoLight = new THREE.PointLight(0xf6cf7f, 0.0, 12);
    this.ceoLight.position.copy(CEO_BEACON_POS).add(new THREE.Vector3(0, 1.2, 0));
    this.ceoGroup.add(this.ceoRing, this.ceoLight);
    this.root.add(this.ceoGroup);

    // Subtle rooftop beacon on Campus overview
    this.campusBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xf6cf7f, transparent: true, opacity: 0.0 })
    );
    this.campusBeacon.position.copy(CAMPUS_ROOF_POS);
    this.root.add(this.campusBeacon);

    // Attach to scene non-destructively
    const ctx = this.app.getThreeContext();
    ctx.scene.add(this.root);

    // Real Poly Molly 7-agent rigged character manager (lazy-loads on TT_WebStudio entry)
    this.characterManager = new AgentCharacterManager(this.root, this.overlayHost, (deptId) => {
      const roomNode = DEPARTMENT_META[deptId].roomNode;
      this.app.flyToZone(roomNode);
    });

    // Real Poly Molly 15-character NPC manager for Medical, Recreation & Lobby (lazy-loads per scene)
    this.facilityNpcManager = new FacilityNpcManager(this.root, this.overlayHost, (zoneId) => {
      this.app.flyToZone(zoneId);
    });

    // Clickable 3D-projected Gate Alert Card on CEO Thanh floor
    this.ceoAlertEl = document.createElement('button');
    this.ceoAlertEl.type = 'button';
    this.ceoAlertEl.className = 'ws-ceo-alert-card';
    this.ceoAlertEl.style.display = 'none';
    this.ceoAlertEl.addEventListener('click', () => this.onOpenGate(this.activeGate));
    this.overlayHost.appendChild(this.ceoAlertEl);

    // Sync via app state changes + gentle delayed retry + throttled frame loop (NO MutationObserver!)
    this.unsubscribeState = this.app.onStateChange(() => {
      this.syncVisibility();
      this.scheduleDomSync();
    });
    this.unregisterFrame = this.app.registerFrameHook((dt, elapsed) => this.onFrame(dt, elapsed));

    this.syncVisibility();
    this.scheduleDomSync();
  }

  private scheduleDomSync(): void {
    const t = window.setTimeout(() => {
      if (!this.disposed) this.syncDom();
    }, 180);
    this.domTimers.push(t);
    window.requestAnimationFrame(() => {
      if (!this.disposed) this.syncDom();
    });
  }

  public setActiveGate(gate: GateId | null): void {
    this.activeGate = gate;
    this.syncCeoTabBadge();
    this.syncDom();
  }

  public applyWsEvent(ev: WsEvent): void {
    this.states.set(ev.department, ev);
    this.characterManager.applyWsEvent(ev);
    if (ev.status === 'passing_asset' && ev.targetDepartment) {
      this.spawnTransferBeam(ev.department, ev.targetDepartment);
    }
    this.syncDom();
  }

  public triggerMoneyBurst(depts: DepartmentId[], amountLabel: string): void {
    const nowMs = performance.now();
    const isAll = depts.length >= 4;
    const perAgent = isAll ? 22 : 34;

    this.characterManager.triggerSalaryCelebration(depts, amountLabel);

    for (const deptId of depts) {
      this.paidFlashUntil.set(deptId, nowMs + 4200);
      const origin =
        this.characterManager.getAgentWorldPosition(deptId) ??
        new THREE.Vector3(...DEPARTMENT_META[deptId].anchor);
      const spawnY = Math.max(1.25, origin.y + 1.35);

      for (let i = 0; i < perAgent; i++) {
        const isCoin = i % 2 === 0;
        const mesh = new THREE.Mesh(
          isCoin ? this.moneyCoinGeo : this.moneyBillGeo,
          isCoin ? this.moneyCoinMat : this.moneyBillMat
        );
        const angle = Math.random() * Math.PI * 2;
        const horiz = (isAll ? 0.9 : 0.7) + Math.random() * (isAll ? 1.9 : 1.7);
        const up = 3.2 + Math.random() * 2.8;
        mesh.position.set(
          origin.x + (Math.random() - 0.5) * 0.45,
          spawnY + Math.random() * 0.35,
          origin.z + (Math.random() - 0.5) * 0.45
        );
        mesh.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );
        this.moneyGroup.add(mesh);
        this.moneyParticles.push({
          mesh,
          vel: new THREE.Vector3(Math.cos(angle) * horiz, up, Math.sin(angle) * horiz),
          spin: new THREE.Vector3(
            (Math.random() - 0.5) * 9,
            (Math.random() - 0.5) * 11,
            (Math.random() - 0.5) * 8
          ),
          age: 0,
          life: 2.5 + Math.random() * 1.15,
        });
      }
    }
  }

  private spawnTransferBeam(fromDept: DepartmentId, toDept: DepartmentId): void {
    const a = this.rooms.get(fromDept);
    const b = this.rooms.get(toDept);
    if (!a || !b) return;
    const start = a.anchor.clone().add(new THREE.Vector3(0, 0.5, 0));
    const end = b.anchor.clone().add(new THREE.Vector3(0, 0.5, 0));
    const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 2.2, 0));
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

    const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(24));
    const lineMat = new THREE.LineBasicMaterial({ color: 0xe8b85c, transparent: true, opacity: 0.78 });
    const line = new THREE.Line(lineGeo, lineMat);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xf6cf7f })
    );
    this.transferGroup.add(line, orb);
    this.activeBeams.push({ curve, orb, line, phase: 0, expiresAt: performance.now() + 2600 });
  }

  private syncVisibility(): void {
    const sceneKey = this.app.getState().currentScene;
    this.lastSceneKey = sceneKey;
    const inWeb = sceneKey === 'TT_WebStudio';
    const inCeo = sceneKey === 'TT_CEO_Thanh';
    const inCampus = sceneKey === 'TT_Campus';

    for (const rv of this.rooms.values()) {
      rv.group.visible = inWeb;
    }
    this.transferGroup.visible = inWeb;
    this.qaAlertLine.visible = inWeb;
    this.ceoGroup.visible = inCeo;
    this.campusBeacon.visible = inCampus;
    this.characterManager.setVisible(inWeb);
    if (inWeb) {
      void this.characterManager.ensureLoaded();
    }
    this.facilityNpcManager.setActiveScene(sceneKey);
  }

  private onFrame(dt: number, elapsed: number): void {
    const sceneKey = this.app.getState().currentScene;
    if (sceneKey !== this.lastSceneKey) this.syncVisibility();

    // Animate 7 Web Studio rooms & Poly Molly AI Agent characters
    if (sceneKey === 'TT_WebStudio') {
      this.characterManager.update(dt, elapsed, this.app.getThreeContext().camera);
      const nowMsLoop = performance.now();
      for (const [deptId, rv] of this.rooms.entries()) {
        if ((this.paidFlashUntil.get(deptId) ?? 0) > nowMsLoop) {
          const p = 0.5 + 0.5 * Math.sin(elapsed * 12.0);
          rv.ringMat.color.setHex(0xfbbf24);
          rv.ringMat.opacity = 0.55 + 0.45 * p;
          rv.ring.scale.setScalar(1.18 + 0.42 * p);
          rv.light.color.setHex(0xfbbf24);
          rv.light.intensity = 4.2 + 2.8 * p;
          continue;
        }
        const ev = this.states.get(deptId);
        const st: AgentStatus = ev?.status ?? 'idle';
        const color = STATUS_HEX[st];
        rv.ringMat.color.setHex(color);
        rv.light.color.setHex(color);

        if (st === 'working') {
          const p = 0.5 + 0.5 * Math.sin(elapsed * 5.0);
          rv.ringMat.opacity = 0.42 + 0.28 * p;
          rv.ring.scale.setScalar(1 + 0.08 * p);
          rv.light.intensity = 2.6 + 1.4 * p;
        } else if (st === 'passing_asset') {
          const p = 0.5 + 0.5 * Math.sin(elapsed * 7.5);
          rv.ringMat.opacity = 0.55 + 0.3 * p;
          rv.ring.scale.setScalar(1.06 + 0.12 * p);
          rv.light.intensity = 3.2;
        } else if (st === 'bug_fixing') {
          const p = 0.5 + 0.5 * Math.sin(elapsed * 11.0);
          rv.ringMat.opacity = 0.35 + 0.55 * p;
          rv.ring.scale.setScalar(1.0 + 0.16 * p);
          rv.light.intensity = 1.5 + 3.6 * p;
        } else if (st === 'done') {
          rv.ringMat.opacity = 0.4;
          rv.ring.scale.setScalar(1.0);
          rv.light.intensity = 1.1;
        } else if (st === 'waiting_ceo') {
          const p = 0.5 + 0.5 * Math.sin(elapsed * 4.0);
          rv.ringMat.opacity = 0.5 + 0.35 * p;
          rv.ring.scale.setScalar(1.04 + 0.08 * p);
          rv.light.intensity = 2.8;
        } else {
          rv.ringMat.opacity = 0.16;
          rv.ring.scale.setScalar(1.0);
          rv.light.intensity = 0.0;
        }
      }

      // Physics update for 3D Money Fountain coins & banknotes
      for (let i = this.moneyParticles.length - 1; i >= 0; i--) {
        const p = this.moneyParticles[i];
        p.age += dt;
        if (p.age >= p.life) {
          this.moneyGroup.remove(p.mesh);
          this.moneyParticles.splice(i, 1);
          continue;
        }
        p.vel.y -= 7.8 * dt;
        p.vel.x *= Math.max(0.92, 1 - 0.55 * dt);
        p.vel.z *= Math.max(0.92, 1 - 0.55 * dt);
        p.mesh.position.addScaledVector(p.vel, dt);
        if (p.mesh.position.y < 0.06) {
          p.mesh.position.y = 0.06;
          p.vel.y *= -0.32;
          p.vel.x *= 0.65;
          p.vel.z *= 0.65;
        }
        p.mesh.rotation.x += p.spin.x * dt;
        p.mesh.rotation.y += p.spin.y * dt;
        p.mesh.rotation.z += p.spin.z * dt;
        const tRemain = Math.max(0, 1 - p.age / p.life);
        const s = tRemain < 0.25 ? tRemain / 0.25 : 1.0;
        p.mesh.scale.setScalar(Math.max(0.01, s));
      }

      // QA <-> Frontend flashing warning line
      const bugActive =
        this.states.get('06-qa-automation')?.status === 'bug_fixing' ||
        this.states.get('03-frontend-web3d')?.status === 'bug_fixing';
      this.qaAlertMat.opacity = bugActive ? 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 8.0)) : 0.0;

      // Move active data-transfer orbs along Bezier arcs
      const nowMs = performance.now();
      for (let i = this.activeBeams.length - 1; i >= 0; i--) {
        const beam = this.activeBeams[i];
        beam.phase = (beam.phase + dt * 1.1) % 1;
        beam.curve.getPoint(beam.phase, beam.orb.position);
        if (nowMs > beam.expiresAt) {
          this.transferGroup.remove(beam.line, beam.orb);
          beam.line.geometry.dispose();
          (beam.line.material as THREE.Material).dispose();
          beam.orb.geometry.dispose();
          (beam.orb.material as THREE.Material).dispose();
          this.activeBeams.splice(i, 1);
        }
      }
    }

    // Animate Facility & Penthouse NPCs (TT_Medical, TT_Recreation, TT_Lobby, TT_CEO_Thanh)
    if (isFacilityScene(sceneKey)) {
      this.facilityNpcManager.update(dt, this.app.getThreeContext().camera);
    }

    // Animate CEO Penthouse beacon & project floating alert card
    if (sceneKey === 'TT_CEO_Thanh' && this.activeGate) {
      const p = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
      (this.ceoRing.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.45 * p;
      this.ceoRing.scale.setScalar(1.0 + 0.25 * p);
      this.ceoLight.intensity = 3.5 + 2.5 * p;

      const { camera } = this.app.getThreeContext();
      this.projVec.copy(CEO_ALERT_ANCHOR).project(camera);
      const visible = this.projVec.z >= -1 && this.projVec.z <= 1;
      if (visible) {
        const x = (this.projVec.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-this.projVec.y * 0.5 + 0.5) * window.innerHeight;
        this.ceoAlertEl.style.left = `${Math.max(150, Math.min(window.innerWidth - 150, x))}px`;
        this.ceoAlertEl.style.top = `${Math.max(130, Math.min(window.innerHeight - 120, y))}px`;
        this.ceoAlertEl.style.display = 'block';
      } else {
        this.ceoAlertEl.style.display = 'none';
      }
    } else {
      (this.ceoRing.material as THREE.MeshBasicMaterial).opacity = 0.0;
      this.ceoLight.intensity = 0.0;
      this.ceoAlertEl.style.display = 'none';
    }

    // Campus rooftop beacon when any Gate awaits CEO
    if (sceneKey === 'TT_Campus' && this.activeGate) {
      const p = 0.5 + 0.5 * Math.sin(elapsed * 3.8);
      (this.campusBeacon.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.55 * p;
      this.campusBeacon.scale.setScalar(1 + 0.45 * p);
    } else {
      (this.campusBeacon.material as THREE.MeshBasicMaterial).opacity = 0.0;
    }

    // Throttled ~2.5 Hz equality-guarded DOM sync (NO MutationObserver!)
    if (elapsed - this.lastDomSync >= 0.4) {
      this.lastDomSync = elapsed;
      this.syncDom();
    }
  }

  private syncDom(): void {
    this.syncCeoTabBadge();
    this.syncCeoAlertContent();
    if (this.app.getState().currentScene === 'TT_WebStudio') {
      this.syncCalloutStatusPills();
    }
  }

  private syncCeoTabBadge(): void {
    const sig = this.activeGate ?? '';
    const buttons = document.querySelectorAll<HTMLButtonElement>('#hud-root button');
    for (const btn of buttons) {
      const txt = btn.textContent?.trim() ?? '';
      if (!txt.includes('GĐ Thành')) continue;
      let badge = btn.querySelector<HTMLElement>('.ws-ceo-tab-badge');
      if (!this.activeGate) {
        if (badge) badge.remove();
        continue;
      }
      if (getComputedStyle(btn).position === 'static') {
        btn.style.position = 'relative';
      }
      const label = GATE_BADGE_TEXT[this.activeGate];
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'ws-ceo-tab-badge';
        btn.appendChild(badge);
      }
      if (badge.textContent !== label) {
        badge.textContent = label;
      }
      this.lastBadgeSig = sig;
      break;
    }
    void this.lastBadgeSig;
  }

  private syncCeoAlertContent(): void {
    if (!this.activeGate) return;
    const title = GATE_TITLE_MAP[this.activeGate];
    const desired = `
      <div class="ws-ceo-alert-card__kicker">AI Web Studio · ${GATE_BADGE_TEXT[this.activeGate]}</div>
      <div class="ws-ceo-alert-card__title">${title}</div>
      <span class="ws-ceo-alert-card__cta">Mở Phòng Nghiệm Thu →</span>
    `;
    if (this.ceoAlertEl.dataset.gate !== this.activeGate) {
      this.ceoAlertEl.dataset.gate = this.activeGate;
      this.ceoAlertEl.innerHTML = desired;
    }
  }

  private syncCalloutStatusPills(): void {
    const cards = document.querySelectorAll<HTMLElement>('#hud-root .callout-card');
    if (cards.length === 0) return;

    for (const card of cards) {
      const enEl = card.querySelector<HTMLElement>('.callout-en');
      if (!enEl) continue;
      // BlenderHUD puts the zone title inside .callout-en (and subtitle inside .callout-vi)
      const rawTitle = (enEl.childNodes[0]?.textContent ?? enEl.textContent ?? '').toUpperCase();

      const matchedDept = DEPARTMENT_ORDER.find((d) => rawTitle.includes(DEPARTMENT_META[d].cardTitle));
      if (!matchedDept) continue;

      const ev = this.states.get(matchedDept);
      const status: AgentStatus = ev?.status ?? 'idle';
      const label = STATUS_LABELS[status];
      const desiredClass = `ws-callout-status ws-callout-status--${status}`;

      let pill = enEl.querySelector<HTMLElement>('.ws-callout-status');
      if (!pill) {
        pill = document.createElement('span');
        pill.className = desiredClass;
        pill.textContent = label;
        enEl.appendChild(pill);
      } else {
        if (pill.className !== desiredClass) pill.className = desiredClass;
        if (pill.textContent !== label) pill.textContent = label;
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    for (const id of this.domTimers) window.clearTimeout(id);
    this.domTimers = [];
    this.unregisterFrame?.();
    this.unsubscribeState?.();
    this.ceoAlertEl.remove();

    for (const b of this.activeBeams) {
      b.line.geometry.dispose();
      (b.line.material as THREE.Material).dispose();
      b.orb.geometry.dispose();
      (b.orb.material as THREE.Material).dispose();
    }
    this.activeBeams = [];
    for (const p of this.moneyParticles) this.moneyGroup.remove(p.mesh);
    this.moneyParticles = [];
    this.moneyCoinGeo.dispose();
    this.moneyCoinMat.dispose();
    this.moneyBillGeo.dispose();
    this.moneyBillMat.map?.dispose();
    this.moneyBillMat.dispose();
    this.qaAlertLine.geometry.dispose();
    this.qaAlertMat.dispose();

    const ctx = this.app.getThreeContext();
    this.characterManager.dispose();
    this.facilityNpcManager.dispose();
    ctx.scene.remove(this.root);
    this.rooms.forEach((rv) => {
      rv.ring.geometry.dispose();
      rv.ringMat.dispose();
    });
    this.ceoRing.geometry.dispose();
    (this.ceoRing.material as THREE.Material).dispose();
    this.campusBeacon.geometry.dispose();
    (this.campusBeacon.material as THREE.Material).dispose();
  }
}
