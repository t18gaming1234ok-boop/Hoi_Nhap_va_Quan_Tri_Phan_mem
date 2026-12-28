import type { DepartmentId, PayrollPaidEvent, WsEvent } from './types';

export type WsListener = (event: WsEvent) => void;
export type ConnectionListener = (connected: boolean) => void;
export type ProjectsChangedListener = (projectId: string | null) => void;
export type PayrollPaidListener = (event: PayrollPaidEvent) => void;

export class WebStudioWsClient {
  private socket: WebSocket | null = null;
  private listeners = new Set<WsListener>();
  private connListeners = new Set<ConnectionListener>();
  private projectListeners = new Set<ProjectsChangedListener>();
  private payrollListeners = new Set<PayrollPaidListener>();
  private latestByDept = new Map<DepartmentId, WsEvent>();
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private disposed = false;
  private connected = false;

  public connect(): void {
    if (this.disposed) return;
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws/web-studio`;
    try {
      const ws = new WebSocket(url);
      this.socket = ws;
      ws.addEventListener('open', () => {
        this.setConnected(true);
        this.startHeartbeat();
      });
      ws.addEventListener('message', (msg) => {
        try {
          const parsed = JSON.parse(String(msg.data)) as {
            type?: string;
            agents?: WsEvent[];
            event?: WsEvent;
            projectId?: string | null;
            payload?: PayrollPaidEvent;
          } & Partial<WsEvent>;

          if (parsed.type === 'pong') return;
          if (parsed.type === 'snapshot' && Array.isArray(parsed.agents)) {
            for (const ev of parsed.agents) this.dispatch(ev);
            return;
          }
          if (parsed.type === 'agent_event' && parsed.event?.department && parsed.event?.status) {
            this.dispatch(parsed.event);
            return;
          }
          if (parsed.type === 'projects_changed') {
            for (const cb of this.projectListeners) cb(parsed.projectId ?? null);
            return;
          }
          if (parsed.type === 'payroll_paid' && parsed.payload) {
            for (const cb of this.payrollListeners) cb(parsed.payload);
            return;
          }
          if (parsed.department && parsed.status) {
            this.dispatch(parsed as WsEvent);
          }
        } catch {
          // Ignore non-JSON frames
        }
      });
      ws.addEventListener('close', () => {
        this.stopHeartbeat();
        this.socket = null;
        this.setConnected(false);
        this.scheduleReconnect();
      });
      ws.addEventListener('error', () => {
        ws.close();
      });
    } catch {
      this.setConnected(false);
      this.scheduleReconnect();
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.send('ping');
      }
    }, 25000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.disposed || this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 2800);
  }

  private setConnected(val: boolean): void {
    if (this.connected === val) return;
    this.connected = val;
    for (const cb of this.connListeners) cb(val);
  }

  private dispatch(ev: WsEvent): void {
    this.latestByDept.set(ev.department, ev);
    for (const cb of this.listeners) cb(ev);
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getSnapshot(): Map<DepartmentId, WsEvent> {
    return new Map(this.latestByDept);
  }

  public onEvent(cb: WsListener): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public onConnection(cb: ConnectionListener): () => void {
    this.connListeners.add(cb);
    cb(this.connected);
    return () => this.connListeners.delete(cb);
  }

  public onProjectsChanged(cb: ProjectsChangedListener): () => void {
    this.projectListeners.add(cb);
    return () => this.projectListeners.delete(cb);
  }

  public onPayrollPaid(cb: PayrollPaidListener): () => void {
    this.payrollListeners.add(cb);
    return () => this.payrollListeners.delete(cb);
  }

  public dispose(): void {
    this.disposed = true;
    this.stopHeartbeat();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.listeners.clear();
    this.connListeners.clear();
    this.projectListeners.clear();
    this.payrollListeners.clear();
  }
}
