import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import {
  DEPARTMENT_META,
  DEPARTMENT_ORDER,
  WsEventSchema,
  type DepartmentId,
  type WsEvent,
} from '../types/schemas.js';

export class WsHub {
  private server: Server;
  private wss: WebSocketServer;
  private latestByDept = new Map<DepartmentId, WsEvent>();
  private recentEvents: WsEvent[] = [];
  private simTimers: ReturnType<typeof setTimeout>[] = [];

  private upgradeHandler = (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
    if (pathname !== '/ws/web-studio') return;
    this.wss.handleUpgrade(req, socket, head, (ws) => {
      this.wss.emit('connection', ws, req);
    });
  };

  constructor(server: Server) {
    this.server = server;
    // Use noServer so /ws/web-studio coexists cleanly with Vite HMR WebSocket on the same HTTP server
    this.wss = new WebSocketServer({ noServer: true });
    this.server.on('upgrade', this.upgradeHandler);

    for (const dept of DEPARTMENT_ORDER) {
      const meta = DEPARTMENT_META[dept];
      this.latestByDept.set(dept, {
        projectId: 'system',
        agentId: meta.agentId,
        department: dept,
        roomNode: meta.roomNode,
        status: 'idle',
        currentTask: 'Sẵn sàng nhận dự án Web từ Sếp Thành',
        activeGate: null,
        progress: 0,
        costUsd: 0,
        timestamp: new Date().toISOString(),
      });
    }

    this.wss.on('connection', (socket) => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            type: 'snapshot',
            agents: Array.from(this.latestByDept.values()),
            recentEvents: this.recentEvents.slice(-40),
          })
        );
      }
      socket.on('message', (data) => {
        if (String(data) === 'ping' && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
        }
      });
    });
  }

  public emit(event: WsEvent): void {
    const validated = WsEventSchema.parse(event);
    this.latestByDept.set(validated.department, validated);
    this.recentEvents.push(validated);
    if (this.recentEvents.length > 200) {
      this.recentEvents.splice(0, this.recentEvents.length - 200);
    }
    const msg = JSON.stringify({ type: 'agent_event', event: validated });
    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(msg);
    }
  }

  public emitProjectAlert(payload: {
    projectId: string;
    activeGate: WsEvent['activeGate'];
    message: string;
    costUsd: number;
  }): void {
    const meta = DEPARTMENT_META['07-production-growth'];
    this.emit({
      projectId: payload.projectId,
      agentId: meta.agentId,
      department: '07-production-growth',
      roomNode: meta.roomNode,
      status: payload.activeGate ? 'waiting_ceo' : 'done',
      currentTask: payload.message,
      activeGate: payload.activeGate,
      progress: payload.activeGate === 'GATE_3' ? 96 : payload.activeGate === 'GATE_2' ? 58 : payload.activeGate === 'GATE_1' ? 22 : 100,
      costUsd: payload.costUsd,
      timestamp: new Date().toISOString(),
    });
  }

  public resetProjectAgents(projectId: string, msg = 'Sẵn sàng'): void {
    for (const dept of DEPARTMENT_ORDER) {
      const meta = DEPARTMENT_META[dept];
      this.emit({
        projectId,
        agentId: meta.agentId,
        department: dept,
        roomNode: meta.roomNode,
        status: 'idle',
        currentTask: msg,
        activeGate: null,
        progress: 0,
        costUsd: 0,
        timestamp: new Date().toISOString(),
      });
    }
  }

  public cancelChoreography(): void {
    for (const t of this.simTimers) clearTimeout(t);
    this.simTimers = [];
  }

  public runDigitalTwinChoreography(projectId: string, projectTitle: string): void {
    this.cancelChoreography();
    const push = (
      dept: DepartmentId,
      status: WsEvent['status'],
      currentTask: string,
      progress: number,
      costUsd: number,
      activeGate: WsEvent['activeGate'] = null,
      targetDepartment?: DepartmentId
    ) => {
      const meta = DEPARTMENT_META[dept];
      this.emit({
        projectId,
        agentId: meta.agentId,
        department: dept,
        roomNode: meta.roomNode,
        status,
        currentTask,
        activeGate,
        progress,
        costUsd,
        targetDepartment,
        timestamp: new Date().toISOString(),
      });
    };
    const schedule = (ms: number, fn: () => void) => {
      this.simTimers.push(setTimeout(fn, ms));
    };

    this.resetProjectAgents(projectId, 'Nhận lệnh Web Studio Live');
    schedule(250, () => push('01-product-ba', 'working', `Phân tích PRD: ${projectTitle}`, 18, 0.01));
    schedule(1800, () => {
      push('01-product-ba', 'passing_asset', 'Bàn giao prd.json sang UI/UX', 24, 0.02, null, '02-uiux-brand');
      push('02-uiux-brand', 'working', 'Thiết kế Brand SVG & Design Tokens', 35, 0.03);
    });
    schedule(3400, () => {
      push('01-product-ba', 'done', 'Hoàn tất PRD & Sitemap', 100, 0.03);
      push('02-uiux-brand', 'passing_asset', 'Bàn giao Design System sang Frontend & Backend', 44, 0.04, null, '03-frontend-web3d');
      push('03-frontend-web3d', 'working', 'Code HTML/CSS/TS responsive & bundle esbuild', 58, 0.05);
      push('04-backend-db', 'working', 'Thiết kế schema.sql & REST API spec', 54, 0.05);
    });
    schedule(5200, () => {
      push('02-uiux-brand', 'done', 'Hoàn tất Brand & UI Tokens', 100, 0.05);
      push('04-backend-db', 'passing_asset', 'Chuyển API seed data sang Frontend', 68, 0.05, null, '03-frontend-web3d');
      push('05-devops-security', 'working', 'Sinh Dockerfile, nginx.conf & audit bảo mật', 72, 0.06);
    });
    schedule(6800, () => {
      push('04-backend-db', 'done', 'Hoàn tất schema.sql & api_spec.json', 100, 0.06);
      push('05-devops-security', 'done', 'Audit bảo mật PASS', 100, 0.06);
      push('03-frontend-web3d', 'passing_asset', 'Gửi dist/ sang Web QA Playwright', 80, 0.06, null, '06-qa-automation');
    });
    schedule(8200, () => {
      push('06-qa-automation', 'bug_fixing', 'Phát hiện tràn mobile — gửi Frontend sửa (1/2)', 84, 0.07, null, '03-frontend-web3d');
      push('03-frontend-web3d', 'bug_fixing', 'Vá CSS responsive theo log QA (1/2)', 86, 0.07, null, '06-qa-automation');
    });
    schedule(9900, () => {
      push('03-frontend-web3d', 'done', 'Đã vá & build sạch dist/', 100, 0.07);
      push('06-qa-automation', 'done', 'Playwright Desktop+Mobile PASS · 0 lỗi', 94, 0.07);
      push('07-production-growth', 'waiting_ceo', `Gate 3 chờ duyệt: "${projectTitle}" — Mở Phòng Nghiệm Thu`, 96, 0.07, 'GATE_3');
    });
  }

  public emitProjectsChanged(projectId?: string): void {
    const msg = JSON.stringify({
      type: 'projects_changed',
      projectId: projectId ?? null,
      timestamp: new Date().toISOString(),
    });
    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(msg);
    }
  }

  public broadcastPayrollPaid(payload: {
    departments: DepartmentId[];
    employeeNames: string[];
    baseTotalVnd: number;
    bonusTotalVnd: number;
    totalVnd: number;
    note: string;
    timestamp: string;
  }): void {
    const msg = JSON.stringify({ type: 'payroll_paid', payload });
    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(msg);
    }
  }

  public getSnapshot(): WsEvent[] {
    return Array.from(this.latestByDept.values());
  }

  public close(): void {
    this.cancelChoreography();
    this.server.off('upgrade', this.upgradeHandler);
    this.wss.close();
  }
}
