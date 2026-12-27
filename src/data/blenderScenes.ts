import manifestJson from './blenderManifest.json';

export type BlenderSceneKey =
  | 'TT_Campus'
  | 'TT_CEO_Thanh'
  | 'TT_Lobby'
  | 'TT_WebStudio'
  | 'TT_GameStudio'
  | 'TT_Medical'
  | 'TT_Recreation';

export type SceneMood =
  | 'sunset-campus'
  | 'executive-gold'
  | 'ceo-penthouse'
  | 'luxury-lobby'
  | 'web-daylight'
  | 'sunset-gold'
  | 'daylight-coastal'
  | 'dark-studio'
  | 'twilight-city'
  | 'warm-acoustic'
  | 'sunset-vibrant'
  | 'night-executive'
  | 'medical-clean'
  | 'play-neon';

export interface SceneZone {
  id: string;
  title: string;
  subtitle: string;
  anchor: [number, number, number];
  /** Optional target scene to navigate to when clicked on TT_Campus */
  navigateTo?: BlenderSceneKey;
}

export interface BlenderSceneMeta {
  key: BlenderSceneKey;
  slug: string;
  group: 'campus' | 'hq' | 'web' | 'game' | 'amenities';
  tabLabel: string;
  titleVi: string;
  subtitleVi: string;
  modelUrl: string;
  mood: SceneMood;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  minDist: number;
  maxDist: number;
  zones: SceneZone[];
}

interface RawLabel {
  title: string;
  subtitle: string;
  anchor: number[];
}

interface RawManifest {
  scenes: Record<string, { slug: string; modelUrl: string; labels: RawLabel[] }>;
}

const raw = (manifestJson as unknown as RawManifest).scenes;

function buildZones(key: BlenderSceneKey): SceneZone[] {
  const entry = raw[key];
  if (!entry) return [];

  if (key === 'TT_Campus') {
    // Use exact Blender-exported anchors so SVG leaders land precisely on each building!
    return [
      {
        id: 'hq-tower',
        title: 'TÒA TRỤ SỞ TT GROUP',
        subtitle: 'Vào Phòng Giám Đốc Thành →',
        anchor: [-14.0, 31.2, 0.5],
        navigateTo: 'TT_CEO_Thanh',
      },
      {
        id: 'web-studio',
        title: 'KHU LẬP TRÌNH WEB',
        subtitle: 'Web Studio · Tầng 12 →',
        anchor: [-14.0, 23.6, 0.5],
        navigateTo: 'TT_WebStudio',
      },
      {
        id: 'game-studio',
        title: 'KHU LẬP TRÌNH GAME',
        subtitle: 'Game Studio · Tầng 10 →',
        anchor: [-14.0, 17.5, 0.5],
        navigateTo: 'TT_GameStudio',
      },
      {
        id: 'grand-lobby',
        title: 'SẢNH LỄ TÂN',
        subtitle: 'Grand Lobby →',
        anchor: [-17.5, 6.2, 6.2],
        navigateTo: 'TT_Lobby',
      },
      {
        id: 'medical-center',
        title: 'TÒA Y TẾ',
        subtitle: 'Medical Center →',
        anchor: [8.2, 11.2, -11.7],
        navigateTo: 'TT_Medical',
      },
      {
        id: 'recreation',
        title: 'KHU VUI CHƠI',
        subtitle: 'Recreation Zone →',
        anchor: [19.0, 7.6, -1.5],
        navigateTo: 'TT_Recreation',
      },
      {
        id: 'gatehouse',
        title: 'TÒA BẢO VỆ & GIÁM SÁT',
        subtitle: 'Phòng SOC · Barie · Bãi xe tuần tra',
        anchor: [-22.2, 2.5, 16.2],
      },
      {
        id: 'marina',
        title: 'BẾN DU THUYỀN',
        subtitle: 'TT Marina Promenade',
        anchor: [13.0, 1.2, 24.4],
      },
      {
        id: 'metro-station',
        title: 'GA METRO HÀ NỘI',
        subtitle: 'Tuyến trên cao & tàu chạy thực',
        anchor: [-49.0, 13.0, -78.0],
      },
      {
        id: 'ferris-lotus',
        title: 'ĐU QUAY & HỒ SEN',
        subtitle: 'Cầu Thê Húc · Đình bát giác',
        anchor: [106.0, 32.0, -92.0],
      },
      {
        id: 'east-beach',
        title: 'BÃI BIỂN CÁT TRẮNG',
        subtitle: 'Boardwalk & Cầu tàu phía Đông',
        anchor: [96.0, 1.8, -16.0],
      },
    ];
  }

  if (key === 'TT_GameStudio') {
    return [
      { id: 'gs-design', title: '1. GAME DESIGN', subtitle: 'Bàn địa hình 3D & tường cốt truyện', anchor: [-9.0, 1.6, -7.2] },
      { id: 'gs-art', title: '2. GAME ART & 3D', subtitle: '18 trạm Cintiq · tủ maquette', anchor: [-0.3, 1.6, -8.2] },
      { id: 'gs-anim', title: '3. ANIMATION & VFX', subtitle: 'MoCap phông xanh · rigging · dựng phim', anchor: [9.0, 2.6, -7.3] },
      { id: 'gs-eng', title: '4. GAME ENGINEERING', subtitle: 'Pod 3 màn hình · Scrum pod', anchor: [-9.7, 1.6, 0.4] },
      { id: 'gs-server', title: 'SERVER ROOM', subtitle: '10 tủ rack build farm', anchor: [-11.5, 2.2, 6.6] },
      { id: 'gs-audio', title: '5. AUDIO & SOUND', subtitle: 'Mixing console · phòng thu · foley', anchor: [0.7, 1.8, -0.3] },
      { id: 'gs-qa', title: '6. QA & PLAYTEST', subtitle: 'Console lounge · VR bay · racing sim', anchor: [-1.2, 1.4, 7.8] },
      { id: 'gs-prod', title: '7. PRODUCTION & LIVEOPS', subtitle: 'War room & tường analytics', anchor: [9.0, 1.6, 7.4] },
    ];
  }

  if (key === 'TT_Lobby') {
    return [
      { id: 'lb-desk', title: 'QUẦY LỄ TÂN', subtitle: 'Đá cẩm thạch & vách gỗ', anchor: [-2.86, 2.0, -4.44] },
      { id: 'lb-tower', title: 'MÔ HÌNH THÁP 3D', subtitle: 'Vòm kính & đài phun', anchor: [-2.26, 3.6, -0.26] },
      { id: 'lb-gates', title: 'CỔNG SINH TRẮC', subtitle: 'Speed gates', anchor: [3.69, 1.6, -0.93] },
      { id: 'lb-led', title: 'MÀN LED CONG', subtitle: 'Showcase TT GROUP', anchor: [10.83, 3.0, 1.52] },
      { id: 'lb-vip', title: 'VIP LOUNGE', subtitle: 'Khu chờ cao cấp', anchor: [-8.45, 1.4, -6.23] },
      { id: 'lb-cafe', title: 'WELCOME CAFE', subtitle: 'Cà phê đón tiếp', anchor: [5.77, 1.8, 6.36] },
      { id: 'lb-vest', title: 'SẢNH ĐỆM', subtitle: 'Lối vào chính', anchor: [-14.35, 2.6, -0.13] },
    ];
  }

  if (key === 'TT_Medical') {
    return [
      { id: 'md-triage', title: 'TIẾP ĐÓN & PHÂN LOẠI', subtitle: 'Sảnh chờ bệnh nhân', anchor: [-7.06, 1.9, 2.12] },
      { id: 'md-exam', title: 'PHÒNG KHÁM', subtitle: 'Bác sĩ tư vấn', anchor: [-7.63, 1.8, -5.62] },
      { id: 'md-er', title: 'CẤP CỨU', subtitle: 'Giường ICU & xe cấp cứu', anchor: [-0.4, 2.4, -5.81] },
      { id: 'md-ward', title: 'LƯU TRÚ HỒI SỨC', subtitle: '3 giường có rèm', anchor: [7.51, 2.0, -5.5] },
      { id: 'md-nurse', title: 'TRẠM Y TÁ', subtitle: 'Trung tâm điều phối', anchor: [0.28, 1.9, -0.0] },
      { id: 'md-pharm', title: 'NHÀ THUỐC & XÉT NGHIỆM', subtitle: 'Dược phẩm & lab', anchor: [8.19, 2.2, -0.19] },
      { id: 'md-physio', title: 'VẬT LÝ TRỊ LIỆU', subtitle: 'Phục hồi chức năng', anchor: [7.63, 1.5, 5.75] },
    ];
  }

  if (key === 'TT_Recreation') {
    return [
      { id: 'rc-esport', title: 'SÂN KHẤU ESPORTS', subtitle: 'Arcade & racing sim', anchor: [-9.89, 2.6, -6.09] },
      { id: 'rc-pool', title: 'BIDA & BÓNG BÀN', subtitle: 'Billiards · Air hockey', anchor: [-4.0, 1.8, -5.57] },
      { id: 'rc-vr', title: 'VR ARENA', subtitle: '4 giàn đa hướng', anchor: [2.4, 2.8, -5.57] },
      { id: 'rc-golf', title: 'GOLF MÔ PHỎNG', subtitle: 'Indoor golf bay', anchor: [7.31, 3.2, -5.57] },
      { id: 'rc-climb', title: 'VÁCH LEO NÚI', subtitle: 'Bouldering', anchor: [12.29, 3.2, -4.26] },
      { id: 'rc-bar', title: 'BAR BOARD GAME', subtitle: 'Giải khát & trò chơi bàn', anchor: [2.86, 1.9, 2.26] },
      { id: 'rc-dine', title: 'KHU ĂN UỐNG', subtitle: 'Refreshment bar', anchor: [-3.71, 1.4, 5.57] },
      { id: 'rc-massage', title: 'MASSAGE & POD', subtitle: 'Thư giãn', anchor: [9.43, 1.9, 6.61] },
    ];
  }

  if (key === 'TT_WebStudio') {
    return [
      {
        id: 'web-dev-pods',
        title: 'KHU DEV PODS',
        subtitle: '44 chỗ · Full-stack & Frontend',
        anchor: [-9.0, 1.4, 3.0],
      },
      {
        id: 'web-ux-kiosk',
        title: 'UX KIOSK & DEVICE LAB',
        subtitle: 'Kiểm thử đa thiết bị',
        anchor: [-9.9, 1.8, -6.4],
      },
      {
        id: 'web-uiux-lab',
        title: 'PHÒNG UI/UX LAB',
        subtitle: 'Thiết kế giao diện & User Flow',
        anchor: [-1.9, 1.8, -6.7],
      },
      {
        id: 'web-ai-data',
        title: 'PHÒNG AI & DATA',
        subtitle: 'Tích hợp AI & phân tích dữ liệu',
        anchor: [3.5, 1.8, -6.7],
      },
      {
        id: 'web-lead',
        title: 'LEAD OFFICE',
        subtitle: 'Tech Lead · Tường đá cẩm thạch',
        anchor: [9.1, 1.8, -6.4],
      },
      {
        id: 'web-meeting',
        title: 'PHÒNG HỌP KÍNH CONG',
        subtitle: 'Review kiến trúc & sprint',
        anchor: [8.4, 1.6, -1.4],
      },
      {
        id: 'web-cafe',
        title: 'CAFE HUB & BIOPHILIC',
        subtitle: 'Quầy bar đá · Booth thư giãn',
        anchor: [3.6, 1.6, -0.1],
      },
      {
        id: 'web-demo',
        title: 'DEMO LOUNGE & BAN CÔNG',
        subtitle: 'Màn hình cong & sky balcony',
        anchor: [4.5, 1.4, 6.5],
      },
    ];
  }

  if (key === 'TT_CEO_Thanh') {
    return [
      {
        id: 'ceo-office',
        title: 'PHÒNG GIÁM ĐỐC THÀNH',
        subtitle: 'Bàn Walnut & Command Wall 3 màn hình',
        anchor: [-5.0, 1.8, -5.8],
      },
      {
        id: 'ceo-pool',
        title: 'HỒ BƠI VÔ CỰC SKY POOL',
        subtitle: 'Infinity Pool & Sun Deck',
        anchor: [-10.4, 1.0, 0.0],
      },
      {
        id: 'ceo-boardroom',
        title: 'PHÒNG HỌP VIP BOARDROOM',
        subtitle: 'Bàn cẩm thạch 12 ghế da Cognac',
        anchor: [2.0, 1.8, -5.8],
      },
      {
        id: 'ceo-reception',
        title: 'SẢNH LỄ TÂN & MÔ HÌNH THÁP',
        subtitle: 'Reception Marble & TT Tower Vitrine',
        anchor: [0.8, 1.8, 0.4],
      },
      {
        id: 'ceo-bar',
        title: 'QUẦY RƯỢU & CAFE ISLAND',
        subtitle: 'Tủ rượu vang & Bar đá cẩm thạch',
        anchor: [4.5, 1.8, 1.2],
      },
      {
        id: 'ceo-lounge',
        title: 'EXECUTIVE LOUNGE & BAN CÔNG',
        subtitle: 'Tiếp khách VIP & Sky Terrace',
        anchor: [-4.8, 1.5, 5.2],
      },
      {
        id: 'ceo-suite',
        title: 'PRIVATE SUITE & SPA BATH',
        subtitle: 'Phòng nghỉ dưỡng & Bồn tắm cẩm thạch',
        anchor: [8.8, 1.8, -3.5],
      },
    ];
  }

  // Pair Vietnamese titles with English subtitles cleanly (deduplicating separate font entries)
  const seen = new Set<string>();
  const rawLabels = entry.labels;
  const zones: SceneZone[] = [];

  for (let i = 0; i < rawLabels.length; i++) {
    const cur = rawLabels[i];
    if (seen.has(cur.title)) continue;
    // Skip pure English subtitles that were emitted separately right after their Vietnamese title
    if (i > 0 && Math.abs(cur.anchor[0] - rawLabels[i - 1].anchor[0]) < 1.2 && Math.abs(cur.anchor[2] - rawLabels[i - 1].anchor[2]) < 1.2 && cur.title !== cur.title.toUpperCase()) {
      continue;
    }
    // Check if there is a nearby non-uppercase subtitle entry
    let sub = cur.subtitle;
    if (!sub) {
      const match = rawLabels.find(
        (other, j) =>
          j !== i &&
          other.title !== other.title.toUpperCase() &&
          Math.abs(other.anchor[0] - cur.anchor[0]) < 1.8 &&
          Math.abs(other.anchor[2] - cur.anchor[2]) < 1.8
      );
      if (match) sub = match.title;
    }
    // Skip orphaned pure lowercase entries if they matched a parent title
    if (cur.title !== cur.title.toUpperCase() && !cur.subtitle) {
      const hasParent = rawLabels.some(
        (p) =>
          p.title === p.title.toUpperCase() &&
          Math.abs(p.anchor[0] - cur.anchor[0]) < 1.8 &&
          Math.abs(p.anchor[2] - cur.anchor[2]) < 1.8
      );
      if (hasParent) continue;
    }

    seen.add(cur.title);
    zones.push({
      id: `${key.toLowerCase()}-z${zones.length}`,
      title: cur.title,
      subtitle: sub || 'Click để bay vào xem gần',
      anchor: [cur.anchor[0], Math.max(1.2, cur.anchor[1] + 0.6), cur.anchor[2]],
    });
    if (zones.length >= 7) break;
  }

  return zones;
}

// Note: Blender cam (9, -41, 33) -> Three.js Y-up (9, 33, 41)

export const BLENDER_SCENES: BlenderSceneMeta[] = [
  {
    key: 'TT_Campus',
    slug: 'campus',
    group: 'campus',
    tabLabel: 'Campus',
    titleVi: 'TOÀN CẢNH CAMPUS TT GROUP',
    subtitleVi: 'HANOI TECH CITY 320M × 220M · CLICK TÒA NHÀ ĐỂ KHÁM PHÁ',
    modelUrl: '/models/campus.glb',
    mood: 'sunset-campus',
    cameraPos: [-112, 82, 146],
    cameraTarget: [10, 10, -18],
    minDist: 20,
    maxDist: 380,
    zones: buildZones('TT_Campus'),
  },
  {
    key: 'TT_CEO_Thanh',
    slug: 'ceo-thanh',
    group: 'hq',
    tabLabel: 'GĐ Thành',
    titleVi: 'PHÒNG GIÁM ĐỐC THÀNH (CEO PENTHOUSE)',
    subtitleVi: 'BLENDER 3D · 24M × 18M · 9 ULTRA-LUXURY ASSETS',
    modelUrl: '/models/ceo-thanh.glb',
    mood: 'ceo-penthouse',
    cameraPos: [-29.5, 31.5, 34.5],
    cameraTarget: [0.4, 0.6, 0.0],
    minDist: 6,
    maxDist: 68,
    zones: buildZones('TT_CEO_Thanh'),
  },
  {
    key: 'TT_Lobby',
    slug: 'lobby',
    group: 'hq',
    tabLabel: 'Sảnh Lễ Tân',
    titleVi: 'SẢNH ĐÓN TIẾP TT GROUP',
    subtitleVi: 'BLENDER 3D · 24M × 18M · THEO MẶT BẰNG',
    modelUrl: '/models/lobby.glb',
    mood: 'luxury-lobby',
    cameraPos: [-22.2, 25.2, 30.2],
    cameraTarget: [-1.0, 1.0, 0.2],
    minDist: 6,
    maxDist: 68,
    zones: buildZones('TT_Lobby'),
  },
  {
    key: 'TT_WebStudio',
    slug: 'web-studio',
    group: 'web',
    tabLabel: 'Web Studio',
    titleVi: 'KHU LẬP TRÌNH WEB (WEB STUDIO · TẦNG 12)',
    subtitleVi: 'BLENDER 3D · 24M × 18M · THEO MẶT BẰNG LEVEL 12',
    modelUrl: '/models/web-studio.glb',
    mood: 'web-daylight',
    cameraPos: [26.9, 25.3, 27.5],
    cameraTarget: [-0.2, 0.0, 0.4],
    minDist: 6,
    maxDist: 68,
    zones: buildZones('TT_WebStudio'),
  },
  {
    key: 'TT_GameStudio',
    slug: 'game-studio',
    group: 'web',
    tabLabel: 'Game Studio',
    titleVi: 'KHU LẬP TRÌNH GAME (7 PHÒNG BAN · TẦNG 10)',
    subtitleVi: 'BLENDER 3D · 28M × 22M · 616 M² · 27 ASSET',
    modelUrl: '/models/game-studio.glb',
    mood: 'web-daylight',
    cameraPos: [-16.1, 33.4, 39.3],
    cameraTarget: [0.0, 0.0, 0.2],
    minDist: 6,
    maxDist: 80,
    zones: buildZones('TT_GameStudio'),
  },
  {
    key: 'TT_Medical',
    slug: 'medical',
    group: 'amenities',
    tabLabel: 'Y Tế',
    titleVi: 'TRUNG TÂM Y TẾ TT GROUP',
    subtitleVi: 'BLENDER 3D · 22M × 16M · THEO MẶT BẰNG',
    modelUrl: '/models/medical.glb',
    mood: 'medical-clean',
    cameraPos: [-14.6, 24.1, 25.7],
    cameraTarget: [0.0, 0.0, 0.2],
    minDist: 6,
    maxDist: 68,
    zones: buildZones('TT_Medical'),
  },
  {
    key: 'TT_Recreation',
    slug: 'recreation',
    group: 'amenities',
    tabLabel: 'Vui Chơi',
    titleVi: 'KHU VUI CHƠI & GIẢI TRÍ',
    subtitleVi: 'BLENDER 3D · 26M × 20M · THEO MẶT BẰNG',
    modelUrl: '/models/recreation.glb',
    mood: 'play-neon',
    cameraPos: [-15.3, 29.8, 32.0],
    cameraTarget: [0.0, 0.0, 0.4],
    minDist: 6,
    maxDist: 68,
    zones: buildZones('TT_Recreation'),
  },
];

export function getSceneMeta(key: BlenderSceneKey): BlenderSceneMeta {
  return BLENDER_SCENES.find((s) => s.key === key) ?? BLENDER_SCENES[0];
}
