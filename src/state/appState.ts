import type { RoomId } from '../data/buildingData';

export type ViewState = 'TOWER' | 'TRANSITIONING' | 'FLOOR_PLAN' | 'ROOM_VIEW';

export interface AppSnapshot {
  viewState: ViewState;
  hoveredFloor: number | null;
  hoveredRoomId: RoomId | null;
  hoveredAgentId: string | null;
  selectedAgentId: string | null;
  selectedFloor: number | null;
  activeRoomId: RoomId | null;
  transitionTarget: Exclude<ViewState, 'TRANSITIONING'> | null;
  showCallouts: boolean;
  panelOpen: boolean;
}

export type AppListener = (state: Readonly<AppSnapshot>) => void;

class AppStateStore {
  private snapshot: AppSnapshot = {
    viewState: 'FLOOR_PLAN', // Start directly inside Floor 9 (01 Game Design) so user sees all 7 Game Studio floors immediately!
    hoveredFloor: null,
    hoveredRoomId: null,
    hoveredAgentId: null,
    selectedAgentId: null,
    selectedFloor: 9,
    activeRoomId: null,
    transitionTarget: null,
    showCallouts: true,
    panelOpen: false,
  };

  private listeners = new Set<AppListener>();

  get state(): Readonly<AppSnapshot> {
    return this.snapshot;
  }

  subscribe(listener: AppListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }

  patch(partial: Partial<AppSnapshot>): void {
    let changed = false;
    for (const key of Object.keys(partial) as (keyof AppSnapshot)[]) {
      if (this.snapshot[key] !== partial[key]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    this.snapshot = { ...this.snapshot, ...partial };
    this.emit();
  }

  setHoveredFloor(floorNumber: number | null): void {
    this.patch({ hoveredFloor: floorNumber });
  }

  setHoveredRoom(roomId: RoomId | null): void {
    this.patch({ hoveredRoomId: roomId });
  }

  setHoveredAgent(agentId: string | null): void {
    this.patch({ hoveredAgentId: agentId });
  }

  setSelectedAgent(agentId: string | null): void {
    this.patch({ selectedAgentId: agentId });
  }

  toggleCallouts(): void {
    this.patch({ showCallouts: !this.snapshot.showCallouts });
  }

  togglePanel(): void {
    this.patch({ panelOpen: !this.snapshot.panelOpen });
  }
}

export const appState = new AppStateStore();
