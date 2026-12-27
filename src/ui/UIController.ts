import { getAgentConfig, getFloorConfig, getRoomConfig, type RoomId } from '../data/buildingData';
import { GAME_FLOOR_SPECS, getGameFloorSpecByNumber } from '../data/gameStudioData';
import type { CalloutScreenPoint } from '../scene/FloorCutawayBuilder';
import type { SceneManager } from '../scene/SceneManager';
import { appState, type AppSnapshot } from '../state/appState';

export class UIController {
  private root: HTMLElement;
  private sceneManager: SceneManager;

  private veilEl!: HTMLDivElement;
  private headerTitleEl!: HTMLDivElement;
  private calloutsLayerEl!: HTMLDivElement;
  private calloutSvgEl!: SVGSVGElement;
  private towerHintsEl!: HTMLDivElement;
  private hoverCardEl!: HTMLDivElement;
  private floorPanelEl!: HTMLElement;
  private floorDockEl!: HTMLDivElement;
  private roomHudEl!: HTMLDivElement;
  private agentCardEl!: HTMLDivElement;
  private calloutBtn!: HTMLButtonElement;
  private detailBtn!: HTMLButtonElement;
  private towerBtn!: HTMLButtonElement;

  private calloutEls = new Map<string, HTMLButtonElement>();
  private pointerX = window.innerWidth * 0.62;
  private pointerY = window.innerHeight * 0.45;
  private renderedPanelFloor: number | null = null;
  private unsubscribe: () => void;

  constructor(root: HTMLElement, sceneManager: SceneManager) {
    this.root = root;
    this.sceneManager = sceneManager;

    this.buildDOM();
    this.sceneManager.setHoverCardPosCallback((x, y) => this.updateHoverCardPosition(x, y));
    this.sceneManager.setRoomVeilCallback((opacity) => {
      this.veilEl.style.opacity = opacity.toFixed(3);
    });
    this.sceneManager.setCalloutsCallback((pts) => this.updateCalloutPositions(pts));

    window.addEventListener('keydown', this.handleKeyDown);
    this.unsubscribe = appState.subscribe((state) => this.render(state));
  }

  private buildDOM(): void {
    this.veilEl = document.createElement('div');
    this.veilEl.className = 'room-veil';
    this.root.appendChild(this.veilEl);

    // 3D Projected Architectural Callout Layer (SVG leader lines + perimeter label cards)
    this.calloutsLayerEl = document.createElement('div');
    this.calloutsLayerEl.className = 'callouts-layer';
    this.calloutSvgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.calloutSvgEl.setAttribute('class', 'callout-svg');
    this.calloutsLayerEl.appendChild(this.calloutSvgEl);
    this.root.appendChild(this.calloutsLayerEl);

    // Top Header Bar
    const header = document.createElement('header');
    header.className = 'hud-header';

    this.headerTitleEl = document.createElement('div');
    this.headerTitleEl.className = 'header-title-block';
    header.appendChild(this.headerTitleEl);

    const actions = document.createElement('div');
    actions.className = 'hud-actions';

    this.calloutBtn = document.createElement('button');
    this.calloutBtn.type = 'button';
    this.calloutBtn.className = 'chip-btn';
    this.calloutBtn.textContent = 'NHÃN 3D';
    this.calloutBtn.addEventListener('click', () => appState.toggleCallouts());
    actions.appendChild(this.calloutBtn);

    this.detailBtn = document.createElement('button');
    this.detailBtn.type = 'button';
    this.detailBtn.className = 'chip-btn';
    this.detailBtn.textContent = 'CHI TIẾT';
    this.detailBtn.addEventListener('click', () => appState.togglePanel());
    actions.appendChild(this.detailBtn);

    this.towerBtn = document.createElement('button');
    this.towerBtn.type = 'button';
    this.towerBtn.className = 'cta-pill';
    this.towerBtn.textContent = 'XEM TÒA THÁP';
    this.towerBtn.addEventListener('click', () => {
      if (appState.state.viewState === 'TOWER') {
        this.sceneManager.choreographer.openGameFloorInstant(9);
      } else {
        this.sceneManager.choreographer.backToTower();
      }
    });
    actions.appendChild(this.towerBtn);

    header.appendChild(actions);
    this.root.appendChild(header);

    // Bottom-Center 7-Floor Game Studio Switcher Dock
    this.floorDockEl = document.createElement('div');
    this.floorDockEl.className = 'floor-dock';
    for (const spec of GAME_FLOOR_SPECS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-tab';
      btn.dataset.floor = String(spec.floorNumber);
      btn.textContent = spec.tabLabel;
      btn.addEventListener('click', () => {
        this.sceneManager.choreographer.openGameFloorInstant(spec.floorNumber);
      });
      this.floorDockEl.appendChild(btn);
    }
    this.root.appendChild(this.floorDockEl);

    // Tower View Bottom Hints
    this.towerHintsEl = document.createElement('div');
    this.towerHintsEl.className = 'tower-hints is-hidden';
    this.towerHintsEl.innerHTML = `
      <div class="hint-chip">
        <span class="pulse-dot"></span>
        <span>DI CHUỘT CHỌN TẦNG (1–10) · CLICK ĐỂ BAY VÀO PHÒNG BAN</span>
      </div>
      <div class="hint-chip">KÉO ĐỂ XOAY · CUỘN ĐỂ ZOOM</div>
    `;
    this.root.appendChild(this.towerHintsEl);

    // Floating Tower Hover Card
    this.hoverCardEl = document.createElement('div');
    this.hoverCardEl.className = 'floor-hover-card';
    this.root.appendChild(this.hoverCardEl);

    // Collapsible Right-Side Floor Details Drawer
    this.floorPanelEl = document.createElement('aside');
    this.floorPanelEl.className = 'floor-panel';
    this.root.appendChild(this.floorPanelEl);

    // Room View Bottom HUD
    this.roomHudEl = document.createElement('div');
    this.roomHudEl.className = 'room-hud is-hidden';
    this.root.appendChild(this.roomHudEl);

    // Floating AI Agent Inspection Card
    this.agentCardEl = document.createElement('div');
    this.agentCardEl.className = 'agent-card';
    this.root.appendChild(this.agentCardEl);
  }

  private updateCalloutPositions(points: CalloutScreenPoint[]): void {
    if (points.length === 0) {
      this.calloutsLayerEl.style.display = 'none';
      return;
    }
    this.calloutsLayerEl.style.display = 'block';

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    this.calloutSvgEl.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    this.calloutSvgEl.setAttribute('width', String(vw));
    this.calloutSvgEl.setAttribute('height', String(vh));

    const activeIds = new Set(points.map((p) => p.id));
    for (const [id, el] of this.calloutEls.entries()) {
      if (!activeIds.has(id)) {
        el.remove();
        this.calloutEls.delete(id);
      }
    }

    // Split visible callouts into left & right perimeter columns sorted by screen Y (zero overlap!)
    const valid = points.filter((p) => p.visible);
    const centerX = vw * 0.5;
    const leftPts = valid.filter((p) => p.x < centerX).sort((a, b) => a.y - b.y);
    const rightPts = valid.filter((p) => p.x >= centerX).sort((a, b) => a.y - b.y);

    // Balance columns if heavily skewed
    while (leftPts.length > rightPts.length + 2) rightPts.push(leftPts.pop()!);
    while (rightPts.length > leftPts.length + 2) leftPts.push(rightPts.pop()!);
    leftPts.sort((a, b) => a.y - b.y);
    rightPts.sort((a, b) => a.y - b.y);

    const minY = 128;
    const maxY = vh - 118;
    const cardSpacing = 66;

    const distributeY = (arr: CalloutScreenPoint[]): number[] => {
      if (arr.length === 0) return [];
      const ys = arr.map((p) => Math.max(minY, Math.min(maxY, p.y)));
      for (let i = 1; i < ys.length; i++) {
        if (ys[i] - ys[i - 1] < cardSpacing) ys[i] = ys[i - 1] + cardSpacing;
      }
      if (ys[ys.length - 1] > maxY) {
        const shift = ys[ys.length - 1] - maxY;
        for (let i = ys.length - 1; i >= 0; i--) {
          ys[i] -= shift;
          if (i < ys.length - 1 && ys[i + 1] - ys[i] < cardSpacing) {
            ys[i] = ys[i + 1] - cardSpacing;
          }
        }
      }
      return ys.map((y) => Math.max(minY, Math.min(maxY, y)));
    };

    const leftYs = distributeY(leftPts);
    const rightYs = distributeY(rightPts);

    const svgParts: string[] = [];

    const place = (pt: CalloutScreenPoint, cardX: number, cardY: number, alignRight: boolean) => {
      let el = this.calloutEls.get(pt.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'callout-card';
        el.innerHTML = `
          <span class="callout-en">${pt.labelEn}</span>
          <span class="callout-vi">(${pt.labelVi})</span>
        `;
        el.addEventListener('pointerenter', () => this.sceneManager.highlightRoomFromUI(pt.id));
        el.addEventListener('pointerleave', () => this.sceneManager.highlightRoomFromUI(null));
        el.addEventListener('click', () => this.sceneManager.choreographer.flyIntoRoom(pt.id));
        this.calloutsLayerEl.appendChild(el);
        this.calloutEls.set(pt.id, el);
      }

      el.classList.toggle('align-right', alignRight);
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = alignRight
        ? `translate(calc(${cardX.toFixed(1)}px - 100%), calc(${cardY.toFixed(1)}px - 50%))`
        : `translate(${cardX.toFixed(1)}px, calc(${cardY.toFixed(1)}px - 50%))`;

      const elbowX = alignRight ? cardX + 20 : cardX - 20;
      svgParts.push(
        `<polyline points="${pt.x.toFixed(1)},${pt.y.toFixed(1)} ${elbowX.toFixed(1)},${cardY.toFixed(1)} ${cardX.toFixed(1)},${cardY.toFixed(1)}" fill="none" stroke="rgba(255,248,232,0.72)" stroke-width="1.25" />` +
        `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4" fill="#ffffff" stroke="#e8b85c" stroke-width="2" />`
      );
    };

    const cardW = 208;
    const edgePad = 18;
    const leftAnchorX = Math.min(edgePad + cardW + 16, vw * 0.24);
    const rightAnchorX = Math.max(vw - edgePad - cardW - 16, vw * 0.76);
    leftPts.forEach((pt, i) => place(pt, leftAnchorX, leftYs[i], true));
    rightPts.forEach((pt, i) => place(pt, rightAnchorX, rightYs[i], false));

    this.calloutSvgEl.innerHTML = svgParts.join('');
  }

  private updateHoverCardPosition(x: number, y: number): void {
    this.pointerX = x;
    this.pointerY = y;
    const minRightFlank = window.innerWidth > 980 ? window.innerWidth * 0.63 : x;
    const targetX = Math.max(x, minRightFlank);
    const clampedX = Math.min(window.innerWidth - 290, Math.max(24, targetX));
    const clampedY = Math.min(window.innerHeight - 140, Math.max(150, y));
    this.hoverCardEl.style.left = `${clampedX}px`;
    this.hoverCardEl.style.top = `${clampedY}px`;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const { viewState, selectedFloor } = appState.state;
    if (e.key === 'Escape') {
      if (appState.state.selectedAgentId) {
        appState.setSelectedAgent(null);
      } else if (viewState === 'ROOM_VIEW') {
        this.sceneManager.choreographer.backToFloorPlan();
      } else if (viewState === 'FLOOR_PLAN') {
        this.sceneManager.choreographer.backToTower();
      }
      return;
    }

    if (viewState === 'FLOOR_PLAN') {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < GAME_FLOOR_SPECS.length) {
        this.sceneManager.choreographer.openGameFloorInstant(GAME_FLOOR_SPECS[idx].floorNumber);
      }
    } else if (viewState === 'ROOM_VIEW' && selectedFloor !== null) {
      const idx = Number(e.key) - 1;
      const floor = getFloorConfig(selectedFloor);
      if (idx >= 0 && idx < floor.rooms.length) {
        this.sceneManager.choreographer.flyIntoRoom(floor.rooms[idx].id);
      }
    }
  };

  private render(state: Readonly<AppSnapshot>): void {
    const isTower = state.viewState === 'TOWER';
    const isFloorPlan = state.viewState === 'FLOOR_PLAN';
    const isRoomView = state.viewState === 'ROOM_VIEW';

    const gameSpec = state.selectedFloor !== null ? getGameFloorSpecByNumber(state.selectedFloor) : null;

    // Header title block dynamically echoes the reference architectural renders!
    if (isTower) {
      this.headerTitleEl.innerHTML = `
        <span class="hero-floor-title">TT GROUP</span>
        <span class="hero-floor-sub">AI GAME &amp; WEB STUDIO · TÒA THÁP 10 TẦNG 3D</span>
      `;
    } else if (gameSpec) {
      this.headerTitleEl.innerHTML = `
        <span class="hero-floor-title">${gameSpec.titleVi}</span>
        <span class="hero-floor-sub">${gameSpec.subtitleVi}</span>
      `;
    } else if (state.selectedFloor !== null) {
      const f = getFloorConfig(state.selectedFloor);
      this.headerTitleEl.innerHTML = `
        <span class="hero-floor-title">${f.name.toUpperCase()}</span>
        <span class="hero-floor-sub">TT GROUP · ${f.divisionLabel}</span>
      `;
    }

    // Header control pills
    this.calloutBtn.style.display = isFloorPlan && gameSpec ? 'inline-flex' : 'none';
    this.calloutBtn.classList.toggle('is-active', state.showCallouts);

    this.detailBtn.style.display = isFloorPlan ? 'inline-flex' : 'none';
    this.detailBtn.classList.toggle('is-active', state.panelOpen);

    this.towerBtn.textContent = isTower ? 'VÀO KHU GAME (7 TẦNG)' : 'XEM TÒA THÁP';

    // Bottom 7-Floor Dock (visible in FLOOR_PLAN)
    this.floorDockEl.classList.toggle('is-hidden', !isFloorPlan);
    this.floorDockEl.querySelectorAll<HTMLButtonElement>('.dock-tab').forEach((btn) => {
      const fn = Number(btn.dataset.floor);
      btn.classList.toggle('is-active', fn === state.selectedFloor);
    });

    // Tower bottom hint
    this.towerHintsEl.classList.toggle('is-hidden', !isTower);

    // Floating Tower Hover Card
    if (isTower && state.hoveredFloor !== null) {
      const floor = getFloorConfig(state.hoveredFloor);
      this.hoverCardEl.innerHTML = `
        <div class="hover-card-top">
          <span class="hover-floor-label" style="color:${floor.accentHex}">${floor.divisionLabel}</span>
          <span class="hover-status">${floor.status}</span>
        </div>
        <div class="hover-floor-num">Tầng ${floor.floorNumber}</div>
        <div class="hover-floor-name">${floor.name}</div>
        <div class="hover-floor-meta">${floor.agents.length} Nhân sự AI · ${floor.zonesCount} Khu vực · ${floor.areaSqm.toLocaleString()} m²</div>
        <div class="hover-card-footer">
          <span>${floor.shortTag}</span>
          <span>Click vào tầng</span>
        </div>
      `;
      this.updateHoverCardPosition(this.pointerX, this.pointerY);
      this.hoverCardEl.classList.add('is-visible');
    } else {
      this.hoverCardEl.classList.remove('is-visible');
    }

    // Collapsible Right-Side Floor Details Panel
    if (isFloorPlan && state.panelOpen && state.selectedFloor !== null) {
      if (this.renderedPanelFloor !== state.selectedFloor) {
        this.renderFloorPanel(state.selectedFloor);
        this.renderedPanelFloor = state.selectedFloor;
      }
      this.floorPanelEl.querySelectorAll<HTMLButtonElement>('.room-item').forEach((btn) => {
        btn.classList.toggle('is-hovered', btn.dataset.roomId === state.hoveredRoomId);
      });
      this.floorPanelEl.classList.add('is-visible');
    } else {
      this.floorPanelEl.classList.remove('is-visible');
      if (!isFloorPlan) this.renderedPanelFloor = null;
    }

    // Room View Bottom HUD
    if (isRoomView && state.selectedFloor !== null && state.activeRoomId !== null) {
      this.renderRoomHud(state.selectedFloor, state.activeRoomId);
      this.roomHudEl.classList.remove('is-hidden');
    } else {
      this.roomHudEl.classList.add('is-hidden');
    }

    // Floating Live AI Agent Inspection Card
    const activeAgentId = state.selectedAgentId ?? state.hoveredAgentId;
    if ((isFloorPlan || isRoomView) && state.selectedFloor !== null && activeAgentId) {
      const agent = getAgentConfig(state.selectedFloor, activeAgentId);
      if (agent) {
        const floor = getFloorConfig(state.selectedFloor);
        this.agentCardEl.innerHTML = `
          <div class="agent-card-header">
            <span class="agent-live-dot" style="background:${floor.accentHex}"></span>
            <span class="agent-card-div">${floor.divisionLabel}</span>
            ${state.selectedAgentId ? '<button type="button" class="agent-close" data-action="close-agent" aria-label="Đóng">×</button>' : ''}
          </div>
          <div class="agent-card-name">${agent.name}</div>
          <div class="agent-card-role">${agent.role}</div>
          <div class="agent-card-spec">Chuyên môn: ${agent.specialty}</div>
          <div class="agent-card-task">
            <span class="task-label">Đang thực hiện</span>
            <span>${agent.currentTask}</span>
          </div>
        `;
        this.agentCardEl
          .querySelector('[data-action="close-agent"]')
          ?.addEventListener('click', () => appState.setSelectedAgent(null));
        this.agentCardEl.classList.add('is-visible');
      } else {
        this.agentCardEl.classList.remove('is-visible');
      }
    } else {
      this.agentCardEl.classList.remove('is-visible');
    }
  }

  private renderFloorPanel(floorNumber: number): void {
    const floor = getFloorConfig(floorNumber);
    this.floorPanelEl.innerHTML = `
      <div class="panel-eyebrow" style="color:${floor.accentHex}">${floor.divisionLabel}</div>
      <h2 class="panel-title">${floor.name}</h2>
      <p class="panel-desc">${floor.description}</p>

      <div class="room-list-title">ĐỘI NGŨ AI TRÊN TẦNG (${floor.agents.length})</div>
      <div class="agent-list">
        ${floor.agents
          .map(
            (a) => `
          <button type="button" class="agent-chip" data-agent-id="${a.id}">
            <span class="agent-live-dot" style="background:${floor.accentHex}"></span>
            <span class="agent-chip-text">
              <span class="agent-chip-name">${a.name}</span>
              <span class="agent-chip-role">${a.role}</span>
            </span>
            <span class="room-chevron">›</span>
          </button>
        `
          )
          .join('')}
      </div>

      <div class="room-list-title">CHỌN KHU VỰC ĐỂ BAY VÀO (${floor.rooms.length})</div>
      <div class="room-list">
        ${floor.rooms
          .map(
            (r) => `
          <button type="button" class="room-item" data-room-id="${r.id}">
            <span class="room-item-text">
              <span class="room-item-name">${r.name}</span>
              <span class="room-item-dept">${r.department}</span>
            </span>
            <span class="room-chevron">›</span>
          </button>
        `
          )
          .join('')}
      </div>
      <div class="panel-actions">
        <button type="button" class="btn-outline" data-action="close-drawer">ĐÓNG BẢNG</button>
        <button type="button" class="btn-gold" data-action="back-tower">VỀ TÒA THÁP</button>
      </div>
    `;

    this.floorPanelEl.querySelectorAll<HTMLButtonElement>('.agent-chip').forEach((btn) => {
      const id = btn.dataset.agentId!;
      btn.addEventListener('pointerenter', () => appState.setHoveredAgent(id));
      btn.addEventListener('pointerleave', () => appState.setHoveredAgent(null));
      btn.addEventListener('click', () => this.sceneManager.choreographer.focusAgent(id));
    });

    this.floorPanelEl.querySelectorAll<HTMLButtonElement>('.room-item').forEach((btn) => {
      const roomId = btn.dataset.roomId as RoomId;
      btn.addEventListener('pointerenter', () => this.sceneManager.highlightRoomFromUI(roomId));
      btn.addEventListener('pointerleave', () => this.sceneManager.highlightRoomFromUI(null));
      btn.addEventListener('click', () => this.sceneManager.choreographer.flyIntoRoom(roomId));
    });

    this.floorPanelEl
      .querySelector('[data-action="close-drawer"]')
      ?.addEventListener('click', () => appState.patch({ panelOpen: false }));

    this.floorPanelEl
      .querySelector('[data-action="back-tower"]')
      ?.addEventListener('click', () => this.sceneManager.choreographer.backToTower());
  }

  private renderRoomHud(floorNumber: number, activeRoomId: RoomId): void {
    const floor = getFloorConfig(floorNumber);
    const room = getRoomConfig(floorNumber, activeRoomId);

    this.roomHudEl.innerHTML = `
      <div class="room-title-block">
        <button type="button" class="back-chip" data-action="back-floor">← QUAY LẠI MẶT BẰNG</button>
        <div class="room-meta" style="color:${floor.accentHex}">${floor.divisionLabel} · ${room.department.toUpperCase()}</div>
        <h1 class="room-heading">${room.name}</h1>
      </div>
      <div class="room-switcher" role="tablist" aria-label="Chuyển khu vực">
        ${floor.rooms
          .map(
            (r) => `
          <button
            type="button"
            role="tab"
            aria-selected="${r.id === activeRoomId}"
            class="room-tab ${r.id === activeRoomId ? 'is-active' : ''}"
            data-room-id="${r.id}"
          >
            ${r.shortName}
          </button>
        `
          )
          .join('')}
      </div>
    `;

    this.roomHudEl
      .querySelector('[data-action="back-floor"]')
      ?.addEventListener('click', () => this.sceneManager.choreographer.backToFloorPlan());

    this.roomHudEl.querySelectorAll<HTMLButtonElement>('.room-tab').forEach((btn) => {
      const roomId = btn.dataset.roomId as RoomId;
      btn.addEventListener('click', () => this.sceneManager.choreographer.flyIntoRoom(roomId));
    });
  }

  public dispose(): void {
    this.unsubscribe();
    window.removeEventListener('keydown', this.handleKeyDown);
  }
}
