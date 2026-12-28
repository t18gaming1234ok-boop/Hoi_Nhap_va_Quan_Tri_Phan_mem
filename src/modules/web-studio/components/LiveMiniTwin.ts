import { webStudioApi } from '../apiClient';
import { DEPARTMENT_META, DEPARTMENT_ORDER, GATE_BADGE_TEXT, STATUS_LABELS, type DepartmentId, type GateId, type WsEvent } from '../types';

interface RoomPos {
  x: number;
  y: number;
  label: string;
}

const ROOM_POS: Record<DepartmentId, RoomPos> = {
  '01-product-ba': { x: 64, y: 132, label: '1. BA/PRD' },
  '02-uiux-brand': { x: 158, y: 132, label: '2. UI/UX' },
  '03-frontend-web3d': { x: 252, y: 132, label: '3. FE/3D' },
  '04-backend-db': { x: 64, y: 192, label: '4. BE/DB' },
  '05-devops-security': { x: 158, y: 192, label: '5. DevOps' },
  '06-qa-automation': { x: 252, y: 192, label: '6. QA' },
  '07-production-growth': { x: 350, y: 162, label: '7. Prod/SEO' },
};

function statusFill(status: WsEvent['status']): { fill: string; stroke: string; text: string } {
  switch (status) {
    case 'working':
      return { fill: '#e0f2fe', stroke: '#0284c7', text: '#0369a1' };
    case 'passing_asset':
      return { fill: '#fef3c7', stroke: '#d97706', text: '#92400e' };
    case 'bug_fixing':
      return { fill: '#fee2e2', stroke: '#dc2626', text: '#991b1b' };
    case 'waiting_ceo':
      return { fill: '#fef08a', stroke: '#b45309', text: '#713f12' };
    case 'done':
      return { fill: '#d1fae5', stroke: '#059669', text: '#065f46' };
    default:
      return { fill: '#ffffff', stroke: '#cbd5e1', text: '#475569' };
  }
}

export interface LiveMiniTwinOptions {
  onOpenCeoGate?: (gate: GateId | null) => void;
  onSimulateDone?: () => void;
}

export class LiveMiniTwin {
  public readonly el: HTMLElement;
  private svgContainer: HTMLElement;
  private statusText: HTMLElement;
  private simBtn: HTMLButtonElement;
  private states = new Map<DepartmentId, WsEvent>();
  private opts: LiveMiniTwinOptions;
  private activeGate: GateId | null = null;
  private lastSig = '';
  private simBusy = false;

  constructor(opts: LiveMiniTwinOptions = {}) {
    this.opts = opts;
    this.el = document.createElement('div');
    this.el.className = 'ws-mini-twin-wrap';

    this.svgContainer = document.createElement('div');
    this.el.appendChild(this.svgContainer);

    const bar = document.createElement('div');
    bar.className = 'ws-mini-twin-bar';

    this.statusText = document.createElement('span');
    this.statusText.textContent = 'WebSocket Twin · 7 phòng Web Studio';

    this.simBtn = document.createElement('button');
    this.simBtn.type = 'button';
    this.simBtn.className = 'ws-btn ws-btn--gold ws-btn--sm';
    this.simBtn.textContent = '▶ Test luồng 7 phòng';
    this.simBtn.addEventListener('click', () => this.triggerSimulation());

    bar.append(this.statusText, this.simBtn);
    this.el.appendChild(bar);
    this.render();
  }

  public updateFromMap(map: Map<DepartmentId, WsEvent>, activeGate: GateId | null = null): void {
    this.states = new Map(map);
    this.activeGate = activeGate;
    this.renderIfChanged();
  }

  public setActiveGate(gate: GateId | null): void {
    this.activeGate = gate;
    this.renderIfChanged();
  }

  public pushEvent(ev: WsEvent): void {
    this.states.set(ev.department, ev);
    if (ev.activeGate) {
      this.activeGate = ev.activeGate;
    }
    const meta = DEPARTMENT_META[ev.department];
    this.statusText.textContent = `${meta.shortLabel}: ${ev.currentTask.slice(0, 34)}`;
    this.renderIfChanged();
  }

  private async triggerSimulation(): Promise<void> {
    if (this.simBusy) return;
    this.simBusy = true;
    this.simBtn.disabled = true;
    this.simBtn.textContent = 'Đang chạy...';
    try {
      await webStudioApi.simulateDigitalTwin();
      this.statusText.textContent = 'Đang phát luồng 7 phòng + Penthouse...';
      this.opts.onSimulateDone?.();
    } catch (err) {
      this.statusText.textContent = `Lỗi kết nối: ${err instanceof Error ? err.message : String(err)}`;
    } finally {
      window.setTimeout(() => {
        this.simBusy = false;
        this.simBtn.disabled = false;
        this.simBtn.textContent = '▶ Test luồng 7 phòng';
      }, 1500);
    }
  }

  private renderIfChanged(): void {
    const parts = [this.activeGate ?? 'none'];
    for (const d of DEPARTMENT_ORDER) {
      const ev = this.states.get(d);
      parts.push(`${ev?.status ?? 'idle'}:${ev?.targetDepartment ?? ''}:${ev?.progress ?? 0}`);
    }
    const sig = parts.join('|');
    if (sig === this.lastSig) return;
    this.lastSig = sig;
    this.render();
  }

  private render(): void {
    const orbs: string[] = [];
    const bugPair =
      this.states.get('06-qa-automation')?.status === 'bug_fixing' ||
      this.states.get('03-frontend-web3d')?.status === 'bug_fixing';

    for (const d of DEPARTMENT_ORDER) {
      const ev = this.states.get(d);
      if (ev?.status === 'passing_asset' && ev.targetDepartment) {
        const a = ROOM_POS[d];
        const b = ROOM_POS[ev.targetDepartment];
        if (a && b) {
          orbs.push(`
            <path d="M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${Math.min(a.y, b.y) - 22} ${b.x} ${b.y}"
                  fill="none" stroke="#e8b85c" stroke-width="2" stroke-dasharray="4 3" opacity="0.9"/>
            <circle r="4.5" fill="#f59e0b">
              <animateMotion dur="0.95s" repeatCount="indefinite"
                path="M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${Math.min(a.y, b.y) - 22} ${b.x} ${b.y}" />
            </circle>
          `);
        }
      }
    }

    if (bugPair) {
      const qa = ROOM_POS['06-qa-automation'];
      const fe = ROOM_POS['03-frontend-web3d'];
      orbs.push(`
        <line x1="${qa.x}" y1="${qa.y}" x2="${fe.x}" y2="${fe.y}"
              stroke="#ef4444" stroke-width="2.5" stroke-dasharray="5 3">
          <animate attributeName="opacity" values="0.25;1;0.25" dur="0.7s" repeatCount="indefinite"/>
        </line>
      `);
    }

    const ceoWaiting = Boolean(this.activeGate);
    const ceoStroke = ceoWaiting ? '#d97706' : '#94a3b8';
    const ceoFill = ceoWaiting ? '#fef3c7' : '#ffffff';
    const ceoGateTag = this.activeGate ? GATE_BADGE_TEXT[this.activeGate] : 'OK';

    const roomNodes = DEPARTMENT_ORDER.map((d) => {
      const pos = ROOM_POS[d];
      const ev = this.states.get(d);
      const st = ev?.status ?? 'idle';
      const style = statusFill(st);
      const w = d === '07-production-growth' ? 76 : 84;
      const h = 44;
      const wave =
        st === 'working'
          ? `<g transform="translate(${pos.x + w / 2 - 20}, ${pos.y - 12})">
              <rect x="0" y="3" width="2.5" height="6" rx="1" fill="#0284c7">
                <animate attributeName="height" values="3;8;3" dur="0.6s" repeatCount="indefinite"/>
              </rect>
              <rect x="4" y="1" width="2.5" height="9" rx="1" fill="#0284c7">
                <animate attributeName="height" values="9;3;9" dur="0.6s" repeatCount="indefinite"/>
              </rect>
              <rect x="8" y="4" width="2.5" height="5" rx="1" fill="#0284c7">
                <animate attributeName="height" values="4;9;4" dur="0.6s" repeatCount="indefinite"/>
              </rect>
            </g>`
          : '';
      return `
        <g>
          <rect x="${pos.x - w / 2}" y="${pos.y - h / 2}" width="${w}" height="${h}" rx="10"
                fill="${style.fill}" stroke="${style.stroke}" stroke-width="${st === 'idle' ? 1 : 2}"/>
          <text x="${pos.x - w / 2 + 8}" y="${pos.y - 4}" font-size="9.5" font-weight="800" fill="#0f233d">${pos.label}</text>
          <text x="${pos.x - w / 2 + 8}" y="${pos.y + 11}" font-size="8.2" font-weight="700" fill="${style.text}">${STATUS_LABELS[st]}</text>
          ${wave}
        </g>
      `;
    }).join('');

    this.svgContainer.innerHTML = `
      <svg class="ws-mini-twin-svg" viewBox="0 0 420 232" xmlns="http://www.w3.org/2000/svg">
        <!-- Elevated Penthouse GĐ Thành -->
        <line x1="210" y1="64" x2="210" y2="84" stroke="${ceoWaiting ? '#d97706' : '#cbd5e1'}" stroke-width="1.5" stroke-dasharray="3 3"/>
        <g id="ws-twin-ceo" style="cursor:pointer;">
          <rect x="98" y="14" width="224" height="50" rx="14" fill="${ceoFill}" stroke="${ceoStroke}" stroke-width="${ceoWaiting ? 2.5 : 1.2}"/>
          ${ceoWaiting ? `<rect x="98" y="14" width="224" height="50" rx="14" fill="none" stroke="#f59e0b" stroke-width="2" opacity="0.6"><animate attributeName="opacity" values="0.2;0.9;0.2" dur="1.4s" repeatCount="indefinite"/></rect>` : ''}
          <text x="114" y="35" font-size="10.5" font-weight="800" fill="#261a05">👑 Penthouse GĐ Thành</text>
          <text x="114" y="51" font-size="8.6" font-weight="600" fill="#7c5612">${ceoWaiting ? 'Chờ duyệt · Click mở Nghiệm thu' : 'Sẵn sàng giám sát 7 phòng Web'}</text>
          <rect x="278" y="27" width="32" height="20" rx="10" fill="${ceoWaiting ? '#dc2626' : '#10b981'}"/>
          <text x="294" y="40" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">${ceoGateTag}</text>
        </g>

        <!-- Floor 12 Web Studio Container -->
        <rect x="12" y="84" width="396" height="138" rx="16" fill="rgba(255,255,255,0.58)" stroke="rgba(15,35,61,0.09)" stroke-width="1"/>
        <text x="26" y="100" font-size="7.8" font-weight="800" fill="#64748b" letter-spacing="0.06em">TẦNG 12 · WEB STUDIO DIGITAL TWIN</text>

        ${roomNodes}
        ${orbs.join('')}
      </svg>
    `;

    const ceoEl = this.svgContainer.querySelector('#ws-twin-ceo');
    ceoEl?.addEventListener('click', () => this.opts.onOpenCeoGate?.(this.activeGate));
  }
}
