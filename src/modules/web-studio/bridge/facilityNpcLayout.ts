import type { BlenderSceneKey } from '../../../data/blenderScenes';

export type FacilitySceneKey = 'TT_Medical' | 'TT_Recreation' | 'TT_Lobby' | 'TT_CEO_Thanh';

export interface NpcWaypoint {
  pos: [number, number, number];
  /** Yaw in radians when stopped at this waypoint (0 faces +Z, PI faces -Z, +PI/2 faces +X, -PI/2 faces -X). */
  yaw: number;
  clip: 'sit_typing' | 'sit_idle_rest' | 'idle' | 'talk' | 'wave' | 'interact' | 'drink';
  dwellSec: number;
  seated?: boolean;
  statusLabel: string;
}

export interface FacilityNpcDef {
  id: string;
  scene: FacilitySceneKey;
  zoneId: string;
  name: string;
  shortName: string;
  role: string;
  modelUrl: string;
  accent: string;
  initialClip: 'sit_typing' | 'sit_idle_rest' | 'idle' | 'talk' | 'wave' | 'interact' | 'drink';
  waypoints: NpcWaypoint[];
}

export const FACILITY_SCENE_KEYS: FacilitySceneKey[] = [
  'TT_Medical',
  'TT_Recreation',
  'TT_Lobby',
  'TT_CEO_Thanh',
];

export function isFacilityScene(key: BlenderSceneKey): key is FacilitySceneKey {
  return (
    key === 'TT_Medical' ||
    key === 'TT_Recreation' ||
    key === 'TT_Lobby' ||
    key === 'TT_CEO_Thanh'
  );
}

/**
 * Exact, unobstructed Three.js waypoints derived from fc_medical.py, fc_recreation.py, and fc_lobby.py.
 * Strictly clear of baked geometry, counters, beds, glass walls, and static figures.
 */
export const FACILITY_NPCS: FacilityNpcDef[] = [
  // ======================== TT_Medical (5) ========================
  {
    id: 'med-01-doctor',
    scene: 'TT_Medical',
    zoneId: 'md-exam',
    name: 'BS. Minh Quân',
    shortName: 'BS. Quân',
    role: 'Bác sĩ Trưởng · Khám & Cấp cứu',
    modelUrl: '/models/npcs/med-01-doctor.glb',
    accent: '#0284c7',
    initialClip: 'idle',
    waypoints: [
      { pos: [-6.5, 0, -3.94], yaw: Math.PI, clip: 'interact', dwellSec: 5.5, statusLabel: 'Khám bệnh' },
      { pos: [-5.54, 0, -1.75], yaw: Math.PI / 2, clip: 'idle', dwellSec: 1.0, statusLabel: 'Di chuyển' },
      { pos: [-2.94, 0, -1.75], yaw: Math.PI / 2, clip: 'idle', dwellSec: 0.8, statusLabel: 'Di chuyển' },
      { pos: [-0.8, 0, -4.12], yaw: 0.4, clip: 'talk', dwellSec: 6.0, statusLabel: 'Hội chẩn ICU' },
      { pos: [-2.94, 0, -1.75], yaw: -Math.PI / 2, clip: 'idle', dwellSec: 0.8, statusLabel: 'Di chuyển' },
      { pos: [-5.54, 0, -1.75], yaw: -Math.PI / 2, clip: 'idle', dwellSec: 0.8, statusLabel: 'Di chuyển' },
    ],
  },
  {
    id: 'med-02-doctor-f',
    scene: 'TT_Medical',
    zoneId: 'md-ward',
    name: 'BS. Lan Anh',
    shortName: 'BS. Lan',
    role: 'Bác sĩ Điều trị · Hồi sức',
    modelUrl: '/models/npcs/med-02-doctor-f.glb',
    accent: '#0d9488',
    initialClip: 'interact',
    waypoints: [
      { pos: [6.33, 0, -3.5], yaw: Math.PI, clip: 'interact', dwellSec: 6.0, statusLabel: 'Thăm giường 1' },
      { pos: [8.59, 0, -3.62], yaw: Math.PI, clip: 'talk', dwellSec: 5.5, statusLabel: 'Theo dõi BN' },
      { pos: [6.33, 0, -3.5], yaw: -1.1, clip: 'idle', dwellSec: 1.0, statusLabel: 'Đi vòng' },
      { pos: [3.84, 0, -2.06], yaw: -Math.PI / 2, clip: 'wave', dwellSec: 4.5, statusLabel: 'Báo cáo ca' },
    ],
  },
  {
    id: 'med-03-nurse',
    scene: 'TT_Medical',
    zoneId: 'md-nurse',
    name: 'ĐD. Thu Hà',
    shortName: 'Điều dưỡng',
    role: 'Điều dưỡng Trưởng · Trạm Y tá',
    modelUrl: '/models/npcs/med-03-nurse.glb',
    accent: '#0ea5e9',
    initialClip: 'sit_typing',
    waypoints: [
      { pos: [0.28, 0, 0.38], yaw: Math.PI, clip: 'sit_typing', dwellSec: 10.0, seated: true, statusLabel: 'Điều phối' },
      { pos: [0.28, 0, 0.38], yaw: Math.PI, clip: 'sit_idle_rest', dwellSec: 5.0, seated: true, statusLabel: 'Sẵn sàng' },
    ],
  },
  {
    id: 'med-04-lab',
    scene: 'TT_Medical',
    zoneId: 'md-pharm',
    name: 'KTV. Đức Huy',
    shortName: 'Dược & Lab',
    role: 'KTV Xét nghiệm & Nhà thuốc',
    modelUrl: '/models/npcs/med-04-lab.glb',
    accent: '#6366f1',
    initialClip: 'interact',
    waypoints: [
      { pos: [8.76, 0, -1.69], yaw: Math.PI, clip: 'interact', dwellSec: 6.5, statusLabel: 'Phân tích mẫu' },
      { pos: [6.33, 0, 0.44], yaw: Math.PI, clip: 'talk', dwellSec: 5.5, statusLabel: 'Phát thuốc' },
    ],
  },
  {
    id: 'med-05-patient',
    scene: 'TT_Medical',
    zoneId: 'md-triage',
    name: 'Khách khám',
    shortName: 'Khách khám',
    role: 'Tiếp đón & Sảnh chờ bệnh nhân',
    modelUrl: '/models/npcs/med-05-patient.glb',
    accent: '#ec4899',
    initialClip: 'sit_idle_rest',
    waypoints: [
      { pos: [-3.84, 0, 7.06], yaw: Math.PI / 2, clip: 'sit_idle_rest', dwellSec: 9.0, seated: true, statusLabel: 'Chờ lượt khám' },
      { pos: [-5.54, 0, 3.62], yaw: Math.PI, clip: 'talk', dwellSec: 5.0, statusLabel: 'Đăng ký khám' },
      { pos: [-5.54, 0, 4.5], yaw: 0.4, clip: 'idle', dwellSec: 2.0, statusLabel: 'Quay lại ghế' },
    ],
  },

  // ======================== TT_Recreation (5) ========================
  {
    id: 'rec-01-gamer',
    scene: 'TT_Recreation',
    zoneId: 'rc-esport',
    name: 'Esports Pro',
    shortName: 'Esports',
    role: 'Tuyển thủ · Sân khấu Esports',
    modelUrl: '/models/npcs/rec-01-gamer.glb',
    accent: '#8b5cf6',
    initialClip: 'wave',
    waypoints: [
      { pos: [-9.43, 0, -3.65], yaw: 0.62, clip: 'wave', dwellSec: 4.5, statusLabel: 'Khởi động' },
      { pos: [-10.17, 0, -1.39], yaw: -Math.PI / 2, clip: 'interact', dwellSec: 6.0, statusLabel: 'Chơi Arcade' },
    ],
  },
  {
    id: 'rec-02-gamer-f',
    scene: 'TT_Recreation',
    zoneId: 'rc-pool',
    name: 'Game thủ Linh',
    shortName: 'Bida/Arcade',
    role: 'Thành viên · Bida & Arcade',
    modelUrl: '/models/npcs/rec-02-gamer-f.glb',
    accent: '#ec4899',
    initialClip: 'interact',
    waypoints: [
      { pos: [-4.0, 0, -2.09], yaw: Math.PI, clip: 'interact', dwellSec: 6.0, statusLabel: 'Chơi bida' },
      { pos: [-6.8, 0, -1.6], yaw: -Math.PI / 2, clip: 'idle', dwellSec: 1.5, statusLabel: 'Đi dạo' },
      { pos: [-10.97, 0, -1.04], yaw: -Math.PI / 2, clip: 'wave', dwellSec: 5.0, statusLabel: 'Khu Arcade' },
    ],
  },
  {
    id: 'rec-03-arcade',
    scene: 'TT_Recreation',
    zoneId: 'rc-vr',
    name: 'Khang VR',
    shortName: 'VR Arena',
    role: 'Người chơi · VR & Bóng rổ',
    modelUrl: '/models/npcs/rec-03-arcade.glb',
    accent: '#06b6d4',
    initialClip: 'interact',
    waypoints: [
      { pos: [1.31, 0, 0.96], yaw: Math.PI, clip: 'interact', dwellSec: 6.0, statusLabel: 'Ném bóng rổ' },
      { pos: [2.4, 0, -5.22], yaw: 0, clip: 'wave', dwellSec: 5.5, statusLabel: 'Trải nghiệm VR' },
    ],
  },
  {
    id: 'rec-04-athlete',
    scene: 'TT_Recreation',
    zoneId: 'rc-golf',
    name: 'VĐV Mai Chi',
    shortName: 'Golf/Leo núi',
    role: 'Thể thao · Golf & Bouldering',
    modelUrl: '/models/npcs/rec-04-athlete.glb',
    accent: '#10b981',
    initialClip: 'interact',
    waypoints: [
      { pos: [7.31, 0, -2.52], yaw: Math.PI, clip: 'interact', dwellSec: 6.5, statusLabel: 'Đánh golf 3D' },
      { pos: [10.57, 0, -2.96], yaw: Math.PI / 2, clip: 'wave', dwellSec: 5.5, statusLabel: 'Vách leo núi' },
    ],
  },
  {
    id: 'rec-05-bartender',
    scene: 'TT_Recreation',
    zoneId: 'rc-bar',
    name: 'Bartender Nam',
    shortName: 'Bar Game',
    role: 'Pha chế · Bar Board Game',
    modelUrl: '/models/npcs/rec-05-bartender.glb',
    accent: '#f59e0b',
    initialClip: 'talk',
    waypoints: [
      { pos: [1.71, 0, 1.13], yaw: 0, clip: 'interact', dwellSec: 6.0, statusLabel: 'Pha chế' },
      { pos: [3.89, 0, 1.13], yaw: 0, clip: 'talk', dwellSec: 5.5, statusLabel: 'Phục vụ khách' },
    ],
  },

  // ======================== TT_Lobby (5) ========================
  {
    id: 'lob-01-reception',
    scene: 'TT_Lobby',
    zoneId: 'lb-desk',
    name: 'Lễ tân Ngọc',
    shortName: 'Lễ tân',
    role: 'Chuyên viên Lễ tân · Quầy chính',
    modelUrl: '/models/npcs/lob-01-reception.glb',
    accent: '#d9a036',
    initialClip: 'sit_typing',
    waypoints: [
      { pos: [-4.05, 0, -6.09], yaw: 0, clip: 'sit_typing', dwellSec: 9.0, seated: true, statusLabel: 'Đón tiếp' },
      { pos: [-4.05, 0, -6.09], yaw: 0, clip: 'wave', dwellSec: 3.5, seated: true, statusLabel: 'Chào khách' },
    ],
  },
  {
    id: 'lob-02-concierge',
    scene: 'TT_Lobby',
    zoneId: 'lb-vest',
    name: 'Concierge Tuấn',
    shortName: 'Đón tiếp',
    role: 'Chuyên viên Hướng dẫn Sảnh',
    modelUrl: '/models/npcs/lob-02-concierge.glb',
    accent: '#0f233d',
    initialClip: 'wave',
    waypoints: [
      { pos: [-10.71, 0, -0.66], yaw: Math.PI / 2, clip: 'wave', dwellSec: 5.0, statusLabel: 'Chào sảnh đệm' },
      { pos: [-5.24, 0, -0.26], yaw: Math.PI / 2, clip: 'talk', dwellSec: 6.0, statusLabel: 'Giới thiệu tháp' },
    ],
  },
  {
    id: 'lob-03-security',
    scene: 'TT_Lobby',
    zoneId: 'lb-gates',
    name: 'An ninh Hải',
    shortName: 'An ninh',
    role: 'Kiểm soát · Cổng sinh trắc',
    modelUrl: '/models/npcs/lob-03-security.glb',
    accent: '#2563eb',
    initialClip: 'idle',
    waypoints: [
      { pos: [1.07, 0, -0.66], yaw: -Math.PI / 2, clip: 'idle', dwellSec: 6.0, statusLabel: 'Trực cổng' },
      { pos: [5.95, 0, -1.06], yaw: 0.4, clip: 'interact', dwellSec: 5.5, statusLabel: 'Tuần tra' },
    ],
  },
  {
    id: 'lob-04-barista',
    scene: 'TT_Lobby',
    zoneId: 'lb-cafe',
    name: 'Barista Vy',
    shortName: 'Barista',
    role: 'Pha chế · Welcome Cafe',
    modelUrl: '/models/npcs/lob-04-barista.glb',
    accent: '#92400e',
    initialClip: 'interact',
    waypoints: [
      { pos: [5.71, 0, 7.09], yaw: Math.PI, clip: 'interact', dwellSec: 6.5, statusLabel: 'Pha cà phê' },
      { pos: [4.52, 0, 7.09], yaw: Math.PI, clip: 'wave', dwellSec: 4.5, statusLabel: 'Mời khách' },
    ],
  },
  {
    id: 'lob-05-vip',
    scene: 'TT_Lobby',
    zoneId: 'lb-vip',
    name: 'Khách VIP',
    shortName: 'Khách VIP',
    role: 'Đối tác · VIP Lounge & LED',
    modelUrl: '/models/npcs/lob-05-vip.glb',
    accent: '#7c3aed',
    initialClip: 'idle',
    waypoints: [
      { pos: [-7.02, 0, -4.64], yaw: 0.4, clip: 'drink', dwellSec: 6.5, statusLabel: 'VIP Lounge' },
      { pos: [-1.25, 0, 4.24], yaw: Math.PI, clip: 'idle', dwellSec: 4.5, statusLabel: 'Xem mô hình' },
      { pos: [2.92, 0, 2.85], yaw: Math.PI / 2, clip: 'idle', dwellSec: 1.0, statusLabel: 'Tham quan' },
      { pos: [7.5, 0, 2.85], yaw: Math.PI / 2, clip: 'wave', dwellSec: 5.5, statusLabel: 'Xem LED cong' },
    ],
  },
  // ======================== TT_CEO_Thanh (5) ========================
  {
    id: 'ceo-01-thanh',
    scene: 'TT_CEO_Thanh',
    zoneId: 'ceo-office',
    name: 'Giám đốc Thành',
    shortName: 'GĐ Thành',
    role: 'Chủ tịch & CEO · TT Group',
    modelUrl: '/models/npcs/ceo-01-thanh.glb',
    accent: '#d4a24c',
    initialClip: 'sit_typing',
    waypoints: [
      { pos: [-9.75, 0, -6.47], yaw: 0.66, clip: 'sit_typing', dwellSec: 10.0, seated: true, statusLabel: 'Điều hành' },
      { pos: [-9.75, 0, -6.47], yaw: 0.66, clip: 'sit_idle_rest', dwellSec: 5.0, seated: true, statusLabel: 'Duyệt chiến lược' },
    ],
  },
  {
    id: 'ceo-02-secretary',
    scene: 'TT_CEO_Thanh',
    zoneId: 'ceo-office',
    name: 'Thư ký Khánh Linh',
    shortName: 'Thư ký',
    role: 'Thư ký Giám đốc · Lễ tân Penthouse',
    modelUrl: '/models/npcs/ceo-02-secretary.glb',
    accent: '#0ea5e9',
    initialClip: 'sit_typing',
    waypoints: [
      { pos: [5.45, 0, -2.33], yaw: 0, clip: 'sit_typing', dwellSec: 10.0, seated: true, statusLabel: 'Điều phối lịch GĐ' },
      { pos: [5.45, 0, -2.33], yaw: 0, clip: 'sit_idle_rest', dwellSec: 5.0, seated: true, statusLabel: 'Sẵn sàng' },
    ],
  },
  {
    id: 'ceo-03-advisor',
    scene: 'TT_CEO_Thanh',
    zoneId: 'ceo-vip',
    name: 'Cố vấn Hoàng Nam',
    shortName: 'Cố vấn',
    role: 'Cố vấn Chiến lược · Phòng họp VIP',
    modelUrl: '/models/npcs/ceo-03-advisor.glb',
    accent: '#6366f1',
    initialClip: 'sit_idle_rest',
    waypoints: [
      { pos: [-0.49, 0, -8.71], yaw: 0, clip: 'sit_idle_rest', dwellSec: 8.0, seated: true, statusLabel: 'Họp chiến lược' },
      { pos: [-0.49, 0, -8.71], yaw: 0, clip: 'sit_typing', dwellSec: 7.0, seated: true, statusLabel: 'Ghi chú KPI' },
    ],
  },
  {
    id: 'ceo-04-bartender',
    scene: 'TT_CEO_Thanh',
    zoneId: 'ceo-bar',
    name: 'Quản gia Minh Tuấn',
    shortName: 'Quản gia Bar',
    role: 'Quản gia & Lounge Bar · Penthouse',
    modelUrl: '/models/npcs/ceo-04-bartender.glb',
    accent: '#b45309',
    initialClip: 'interact',
    waypoints: [
      { pos: [10.45, 0, 1.9], yaw: 0, clip: 'interact', dwellSec: 6.0, statusLabel: 'Pha chế đồ uống' },
      { pos: [9.51, 0, 1.9], yaw: 0, clip: 'wave', dwellSec: 4.5, statusLabel: 'Phục vụ VIP' },
    ],
  },
  {
    id: 'ceo-05-partner',
    scene: 'TT_CEO_Thanh',
    zoneId: 'ceo-tower',
    name: 'Đối tác VIP',
    shortName: 'Đối tác VIP',
    role: 'Khách mời Chiến lược · Tháp TT & Lounge',
    modelUrl: '/models/npcs/ceo-05-partner.glb',
    accent: '#10b981',
    initialClip: 'idle',
    waypoints: [
      { pos: [0.12, 0, 4.9], yaw: Math.PI, clip: 'idle', dwellSec: 6.0, statusLabel: 'Xem mô hình tháp' },
      { pos: [-2.46, 0, 5.04], yaw: -Math.PI / 2, clip: 'talk', dwellSec: 5.5, statusLabel: 'Trao đổi hợp tác' },
      { pos: [-5.4, 0, 5.04], yaw: 0, clip: 'idle', dwellSec: 5.0, statusLabel: 'Ngắm bể bơi vô cực' },
      { pos: [-2.46, 0, 5.04], yaw: Math.PI / 2, clip: 'idle', dwellSec: 1.0, statusLabel: 'Quay lại lounge' },
    ],
  },
];
