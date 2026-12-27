import { getGameFloorSpecByNumber, type FloorMoodPreset, type GameFloorId } from './gameStudioData';

export type RoomId = string;

export type DivisionType = 'executive' | 'game' | 'web' | 'ai-core' | 'lobby';

export type AgentPose =
  | 'seated-typing'
  | 'standing-presenting'
  | 'standing-executive'
  | 'standing-mixer'
  | 'seated-playtest'
  | 'standing-reception';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface RoomConfig {
  id: RoomId;
  name: string;
  shortName: string;
  department: string;
  description: string;
  /** Eye-level camera position in cutaway local space */
  cameraPos: Vec3Tuple;
  /** Look-at target in cutaway local space */
  cameraLookAt: Vec3Tuple;
  /** Elevated waypoint during fly-in/fly-out so camera clears walls cleanly */
  flyMidPos: Vec3Tuple;
  /** Center position of the room's clickable floor hotspot */
  hotspotPos: Vec3Tuple;
  /** Floor hitbox dimensions [widthX, depthZ] */
  hotspotSize: [number, number];
}

export interface AIAgentConfig {
  id: string;
  name: string;
  role: string;
  specialty: string;
  currentTask: string;
  roomId: RoomId;
  position: Vec3Tuple;
  rotationY: number;
  pose: AgentPose;
  suitColor: number;
  accentColor: number;
  hairColor: number;
  skinTone: number;
  hairStyle?: 'slick' | 'bob' | 'sweep' | 'ponytail';
  hasHeadset?: boolean;
  hasGlasses?: boolean;
  isDirector?: boolean;
  isMoCapActor?: boolean;
  hasVRHeadset?: boolean;
}

export interface FloorConfig {
  floorNumber: number;
  gameFloorId?: GameFloorId;
  mood?: FloorMoodPreset;
  division: DivisionType;
  divisionLabel: string;
  name: string;
  shortTag: string;
  areaSqm: number;
  zonesCount: number;
  aiNodes: number;
  status: 'Flagship' | 'Đang chạy' | 'Sẵn sàng';
  description: string;
  accentHex: string;
  moodColor: number;
  rooms: RoomConfig[];
  agents: AIAgentConfig[];
}

export const TOTAL_FLOORS = 10;

const FLOOR_1_LOBBY: FloorConfig = {
  floorNumber: 1,
  division: 'lobby',
  divisionLabel: 'SẢNH CHÍNH',
  name: 'Sảnh Đón Khách & Showroom',
  shortTag: 'Grand Arrival Lobby',
  areaSqm: 1560,
  zonesCount: 4,
  aiNodes: 16,
  status: 'Đang chạy',
  description:
    'Đại sảnh thông tầng sang trọng với quầy lễ tân đá Nero Marquina uốn cong, tường logo TT GROUP hắt sáng vàng gold, showroom Game 3D & Web và tiểu cảnh nước phản chiếu.',
  accentHex: '#e8b85c',
  moodColor: 0xffe0a6,
  rooms: [
    {
      id: 'command',
      name: 'Quầy Lễ Tân TT GROUP',
      shortName: 'Lễ Tân',
      department: 'Sảnh Trung Tâm',
      description: 'Quầy lễ tân đá đen vân vàng uốn cong đối diện tường logo TT GROUP phát sáng.',
      cameraPos: { x: 0.2, y: 1.82, z: 4.1 },
      cameraLookAt: { x: 0.2, y: 1.45, z: -4.2 },
      flyMidPos: { x: 0.2, y: 6.8, z: 2.2 },
      hotspotPos: { x: 0.2, y: 0.15, z: -0.4 },
      hotspotSize: [6.4, 9.6],
    },
    {
      id: 'lounge',
      name: 'Showroom Game 3D & Web',
      shortName: 'Showroom',
      department: 'Khu Trải Nghiệm',
      description: 'Không gian trình diễn trực tiếp các dự án game 3D và website tương tác.',
      cameraPos: { x: -3.7, y: 1.8, z: 4.1 },
      cameraLookAt: { x: -6.8, y: 1.4, z: -0.2 },
      flyMidPos: { x: -5.8, y: 6.4, z: 2.2 },
      hotspotPos: { x: -6.0, y: 0.15, z: 1.6 },
      hotspotSize: [5.8, 6.2],
    },
    {
      id: 'studio',
      name: 'Sảnh Tiếp Đối Tác VIP',
      shortName: 'VIP Lounge',
      department: 'Cánh Tây',
      description: 'Sofa bouclé kem sang trọng dành cho đối tác chiến lược.',
      cameraPos: { x: -3.9, y: 1.78, z: -1.4 },
      cameraLookAt: { x: -7.5, y: 1.25, z: -4.2 },
      flyMidPos: { x: -5.9, y: 6.2, z: -3.4 },
      hotspotPos: { x: -6.0, y: 0.15, z: -3.6 },
      hotspotSize: [5.8, 4.8],
    },
    {
      id: 'core',
      name: 'Tiểu Cảnh Nước & Cà Phê',
      shortName: 'Café & Hồ Nước',
      department: 'Cánh Đông',
      description: 'Hồ nước phản chiếu đá đen thanh tĩnh kết nối quầy espresso ấm áp.',
      cameraPos: { x: 6.4, y: 1.82, z: -4.0 },
      cameraLookAt: { x: 6.3, y: 1.35, z: 4.6 },
      flyMidPos: { x: 6.4, y: 6.5, z: -1.2 },
      hotspotPos: { x: 6.4, y: 0.15, z: -0.2 },
      hotspotSize: [5.4, 10.2],
    },
  ],
  agents: [
    {
      id: 'linh-t1',
      name: 'Linh',
      role: 'Lễ Tân AI TT GROUP',
      specialty: 'Đón tiếp & điều phối lịch hẹn',
      currentTask: 'Chào đón đối tác và hướng dẫn lên khu Game Studio (T3–T9)',
      roomId: 'command',
      position: { x: 0.2, y: 0, z: -3.2 },
      rotationY: 0,
      pose: 'standing-reception',
      suitColor: 0x1b2b44,
      accentColor: 0xe8b85c,
      hairColor: 0x1c1714,
      skinTone: 0xedd1b8,
      hairStyle: 'bob',
    },
    {
      id: 'minh-t1',
      name: 'Minh',
      role: 'Chuyên Viên Demo AI',
      specialty: 'Trình diễn Game 3D & WebGL',
      currentTask: 'Demo mô hình tòa nhà tương tác trên Kiosk #1',
      roomId: 'lounge',
      position: { x: -5.4, y: 0, z: 0.4 },
      rotationY: -0.8,
      pose: 'standing-presenting',
      suitColor: 0x24344c,
      accentColor: 0x5fd4e8,
      hairColor: 0x221d1a,
      skinTone: 0xe6c4a6,
      hairStyle: 'sweep',
      hasGlasses: true,
    },
    {
      id: 'an-t1',
      name: 'An',
      role: 'Điều Phối Đối Tác AI',
      specialty: 'Quan hệ khách hàng VIP',
      currentTask: 'Chuẩn bị tài liệu hợp tác dự án Game & Website',
      roomId: 'core',
      position: { x: 4.15, y: 0, z: 0.65 },
      rotationY: 0.55,
      pose: 'standing-presenting',
      suitColor: 0x3b3532,
      accentColor: 0xe8b85c,
      hairColor: 0x2b1f18,
      skinTone: 0xedd1b8,
      hairStyle: 'ponytail',
    },
  ],
};

const FLOOR_2_AI_CORE: FloorConfig = {
  floorNumber: 2,
  division: 'ai-core',
  divisionLabel: 'AI CORE R&D',
  name: 'Phòng AI Training & R&D Lab',
  shortTag: 'Neural Core & Compute',
  areaSqm: 1320,
  zonesCount: 4,
  aiNodes: 256,
  status: 'Đang chạy',
  description:
    'Trái tim công nghệ của TT GROUP với sàn đá slate tối mờ, trụ lõi Neural Core phát sáng giữa trung tâm và hành lang máy chủ GPU.',
  accentHex: '#5fd4e8',
  moodColor: 0x9be8ff,
  rooms: [
    {
      id: 'command',
      name: 'Lõi Neural Core Trung Tâm',
      shortName: 'Neural Core',
      department: 'Lõi Tính Toán',
      description: 'Trụ mô hình mạng nơ-ron phát sáng 3D bao quanh bởi vòng bàn điều khiển.',
      cameraPos: { x: 0.3, y: 1.88, z: -4.2 },
      cameraLookAt: { x: 0.3, y: 1.45, z: 4.4 },
      flyMidPos: { x: 0.3, y: 6.8, z: -1.8 },
      hotspotPos: { x: 0.3, y: 0.15, z: 0.0 },
      hotspotSize: [6.4, 9.8],
    },
    {
      id: 'lounge',
      name: 'Cụm Huấn Luyện Model',
      shortName: 'Training Pod',
      department: 'Nghiên Cứu',
      description: 'Cụm máy trạm theo dõi benchmark reasoning và pipeline RLHF.',
      cameraPos: { x: -3.5, y: 1.82, z: 3.9 },
      cameraLookAt: { x: -7.1, y: 1.35, z: 0.4 },
      flyMidPos: { x: -5.9, y: 6.4, z: 2.0 },
      hotspotPos: { x: -6.0, y: 0.15, z: 1.6 },
      hotspotSize: [5.8, 6.0],
    },
    {
      id: 'studio',
      name: 'Phòng Đánh Giá An Toàn AI',
      shortName: 'Safety Suite',
      department: 'Kiểm Định',
      description: 'Phòng họp kính kiểm duyệt độ chính xác và bảo mật AI.',
      cameraPos: { x: -3.7, y: 1.8, z: -1.5 },
      cameraLookAt: { x: -7.6, y: 1.35, z: -4.0 },
      flyMidPos: { x: -5.9, y: 6.3, z: -3.4 },
      hotspotPos: { x: -6.0, y: 0.15, z: -3.6 },
      hotspotSize: [5.8, 4.8],
    },
    {
      id: 'core',
      name: 'Hành Lang GPU Liquid-Cooled',
      shortName: 'GPU Core',
      department: 'Hạ Tầng Compute',
      description: 'Hai hàng tủ rack kim loại đen viền đồng cùng LED cyan/vàng.',
      cameraPos: { x: 6.4, y: 1.84, z: -4.2 },
      cameraLookAt: { x: 6.4, y: 1.42, z: 4.8 },
      flyMidPos: { x: 6.4, y: 6.6, z: -1.4 },
      hotspotPos: { x: 6.4, y: 0.15, z: -0.2 },
      hotspotSize: [5.4, 10.4],
    },
  ],
  agents: [
    {
      id: 'aris-t2',
      name: 'Dr. Aris',
      role: 'Chief AI Scientist',
      specialty: 'Kiến trúc Neural & Multi-Agent',
      currentTask: 'Giám sát huấn luyện model TT-3DGen v2',
      roomId: 'command',
      position: { x: -1.4, y: 0, z: 0.2 },
      rotationY: 1.5,
      pose: 'standing-presenting',
      suitColor: 0x162233,
      accentColor: 0x5fd4e8,
      hairColor: 0x454b54,
      skinTone: 0xe8c7aa,
      hairStyle: 'slick',
      hasGlasses: true,
    },
  ],
};

const FLOOR_10_CEO: FloorConfig = {
  floorNumber: 10,
  division: 'executive',
  divisionLabel: 'BAN ĐIỀU HÀNH',
  name: 'Phòng Giám Đốc Thành',
  shortTag: 'CEO Penthouse · TT GROUP',
  areaSqm: 1480,
  zonesCount: 4,
  aiNodes: 32,
  status: 'Flagship',
  description:
    'Tầng đỉnh cao nhất của tháp TT GROUP — văn phòng riêng xa hoa của Giám Đốc Thành với bàn đá Nero Marquina đen vân vàng, tường gỗ óc chó và toàn cảnh 360° vịnh biển.',
  accentHex: '#e8b85c',
  moodColor: 0xffe2a8,
  rooms: [
    {
      id: 'command',
      name: 'Bàn Điều Hành Giám Đốc Thành',
      shortName: 'Bàn GĐ Thành',
      department: 'Văn Phòng CEO',
      description: 'Bàn điều hành đá Nero Marquina đen vân vàng và 3 màn hình cong dashboard.',
      cameraPos: { x: 2.05, y: 1.82, z: 3.35 },
      cameraLookAt: { x: 0.35, y: 1.48, z: -1.45 },
      flyMidPos: { x: 1.2, y: 6.8, z: 2.4 },
      hotspotPos: { x: 0.4, y: 0.15, z: 0.2 },
      hotspotSize: [6.4, 9.8],
    },
    {
      id: 'lounge',
      name: 'Executive Sky Lounge',
      shortName: 'Sky Lounge',
      department: 'Tiếp Khách Cao Cấp',
      description: 'Góc kính 2 mặt với sofa kem bouclé và quả cầu hologram TT GROUP.',
      cameraPos: { x: -3.5, y: 1.82, z: 4.1 },
      cameraLookAt: { x: -6.9, y: 1.42, z: 1.2 },
      flyMidPos: { x: -5.9, y: 6.4, z: 2.2 },
      hotspotPos: { x: -6.0, y: 0.15, z: 1.8 },
      hotspotSize: [5.8, 5.8],
    },
    {
      id: 'studio',
      name: 'Phòng Họp Chiến Lược',
      shortName: 'Chiến Lược',
      department: 'Cánh Tây Bắc',
      description: 'Phòng họp ốp gỗ óc chó sọc đứng với bàn hội nghị đá cẩm thạch.',
      cameraPos: { x: -3.7, y: 1.82, z: -1.5 },
      cameraLookAt: { x: -7.5, y: 1.38, z: -4.0 },
      flyMidPos: { x: -5.9, y: 6.3, z: -3.4 },
      hotspotPos: { x: -6.0, y: 0.15, z: -3.5 },
      hotspotSize: [5.8, 4.8],
    },
    {
      id: 'core',
      name: 'Vườn Trên Mây & Quầy Trà',
      shortName: 'Vườn & Bar',
      department: 'Cánh Đông',
      description: 'Quầy trà/bar đá đen kẹp 2 gương halo LED hắt sáng.',
      cameraPos: { x: 6.2, y: 1.84, z: -4.0 },
      cameraLookAt: { x: 6.4, y: 1.42, z: 4.8 },
      flyMidPos: { x: 6.4, y: 6.5, z: -1.4 },
      hotspotPos: { x: 6.4, y: 0.15, z: -0.2 },
      hotspotSize: [5.4, 10.2],
    },
  ],
  agents: [
    {
      id: 'giam-doc-thanh',
      name: 'Giám Đốc Thành',
      role: 'CEO & Founder · TT GROUP',
      specialty: 'Chiến lược Game Studio & Web AI',
      currentTask: 'Kiểm tra thiết kế 7 tầng Khu Lập Trình Game mới',
      roomId: 'command',
      position: { x: 0.4, y: 0, z: -0.9 },
      rotationY: 0,
      pose: 'standing-executive',
      suitColor: 0x0f1928,
      accentColor: 0xf2c86c,
      hairColor: 0x151210,
      skinTone: 0xebd0b5,
      hairStyle: 'slick',
      isDirector: true,
    },
  ],
};

function buildGameFloorConfig(floorNumber: number): FloorConfig {
  const spec = getGameFloorSpecByNumber(floorNumber)!;
  return {
    floorNumber: spec.floorNumber,
    gameFloorId: spec.id,
    mood: spec.mood,
    division: 'game',
    divisionLabel: `GAME STUDIO · ${spec.orderIndex}/7`,
    name: spec.titleVi,
    shortTag: spec.tabLabel,
    areaSqm: spec.areaSqm,
    zonesCount: spec.zones.length,
    aiNodes: spec.aiNodes,
    status: 'Flagship',
    description: spec.description,
    accentHex: spec.accentHex,
    moodColor: new Date().getTime() ? 0xffe4b8 : 0xffffff,
    rooms: spec.zones,
    agents: spec.agents,
  };
}

export const BUILDING_FLOORS: FloorConfig[] = Array.from({ length: TOTAL_FLOORS }, (_, idx) => {
  const fn = idx + 1;
  if (fn === 1) return FLOOR_1_LOBBY;
  if (fn === 2) return FLOOR_2_AI_CORE;
  if (fn === 10) return FLOOR_10_CEO;
  return buildGameFloorConfig(fn);
});

export function getFloorConfig(floorNumber: number): FloorConfig {
  const clamped = Math.max(1, Math.min(TOTAL_FLOORS, Math.round(floorNumber)));
  return BUILDING_FLOORS[clamped - 1];
}

export function getRoomConfig(floorNumber: number, roomId: RoomId): RoomConfig {
  const floor = getFloorConfig(floorNumber);
  return floor.rooms.find((r) => r.id === roomId) ?? floor.rooms[0];
}

export function getAgentConfig(floorNumber: number, agentId: string): AIAgentConfig | null {
  const floor = getFloorConfig(floorNumber);
  return floor.agents.find((a) => a.id === agentId) ?? null;
}
