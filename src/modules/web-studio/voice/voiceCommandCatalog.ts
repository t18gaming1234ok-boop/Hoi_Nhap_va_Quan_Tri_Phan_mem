import type { BlenderSceneKey } from '../../../data/blenderScenes';

export interface ZoneVoiceTarget {
  scene: BlenderSceneKey;
  zoneId: string;
  label: string;
  keywords: RegExp;
}

/**
 * All 48 verified 3D zones across TT_Campus, TT_CEO_Thanh, TT_WebStudio,
 * TT_Lobby, TT_Medical & TT_Recreation (matched against normalized no-accent Vietnamese).
 * Ordered more-specific phrases first so short tokens never shadow longer ones.
 */
export const ZONE_VOICE_TARGETS: readonly ZoneVoiceTarget[] = [
  // ---- TT_CEO_Thanh (8) ----
  { scene: 'TT_CEO_Thanh', zoneId: 'ceo-ai', label: 'Tường Điều Hành AI', keywords: /(tuong dieu hanh|tuong ai|man hinh cong 2 tang|dieu hanh ai)/ },
  { scene: 'TT_CEO_Thanh', zoneId: 'ceo-pool', label: 'Bể bơi vô cực', keywords: /(be boi|ho boi|vo cuc|san thuong go)/ },
  { scene: 'TT_CEO_Thanh', zoneId: 'ceo-spa', label: 'Phòng tắm Spa Penthouse', keywords: /(phong tam|bon tam|spa penthouse|khu spa)/ },
  { scene: 'TT_CEO_Thanh', zoneId: 'ceo-suite', label: 'Phòng ngủ riêng Giám đốc', keywords: /(phong nghi|phong ngu|giuong king|suite)/ },
  { scene: 'TT_CEO_Thanh', zoneId: 'ceo-vip', label: 'Phòng họp VIP', keywords: /(phong hop vip|phong hop|ban da 10 ghe)/ },
  { scene: 'TT_CEO_Thanh', zoneId: 'ceo-bar', label: 'Đảo Bar & Phòng ăn Penthouse', keywords: /(dao bar|tu ruou|phong an|bar penthouse|quay bar)/ },
  { scene: 'TT_CEO_Thanh', zoneId: 'ceo-tower', label: 'Mô hình Tháp TT Penthouse', keywords: /(mo hinh thap tt|tu kinh trung tam)/ },
  { scene: 'TT_CEO_Thanh', zoneId: 'ceo-office', label: 'Bàn làm việc Giám đốc', keywords: /(ban giam doc|ban oc cho|goc lam viec sep|phong lam viec sep)/ },

  // ---- TT_WebStudio (8) ----
  { scene: 'TT_WebStudio', zoneId: 'ws-ba', label: 'Phòng Product & BA', keywords: /(phong ba|product ba|phan tich nghiep vu|phong product)/ },
  { scene: 'TT_WebStudio', zoneId: 'ws-ux', label: 'Phòng UI/UX & Brand', keywords: /(phong ui|phong ux|ui ux|brand|thiet ke giao dien)/ },
  { scene: 'TT_WebStudio', zoneId: 'ws-fe', label: 'Phòng Frontend & Web 3D', keywords: /(phong frontend|front end|frontend|web 3d|lap trinh giao dien)/ },
  { scene: 'TT_WebStudio', zoneId: 'ws-be', label: 'Phòng Backend & Database', keywords: /(phong backend|back end|backend|database|co so du lieu)/ },
  { scene: 'TT_WebStudio', zoneId: 'ws-ops', label: 'Phòng DevOps & Security', keywords: /(phong devops|dev ops|devops|bao mat|security|ha tang cloud)/ },
  { scene: 'TT_WebStudio', zoneId: 'ws-qa', label: 'Phòng Web QA & Automation', keywords: /(phong qa|kiem thu|automation|qa web)/ },
  { scene: 'TT_WebStudio', zoneId: 'ws-seo', label: 'Phòng Content, SEO & Growth', keywords: /(phong seo|phong content|noi dung|tang truong|growth|marketing)/ },
  { scene: 'TT_WebStudio', zoneId: 'ws-core', label: 'Coffee Core & Vườn đứng', keywords: /(coffee core|pantry|vuon dung|khu ca phe web)/ },

  // ---- TT_Lobby (7) ----
  { scene: 'TT_Lobby', zoneId: 'lb-led', label: 'Màn LED cong Showcase', keywords: /(man led|led cong|showcase)/ },
  { scene: 'TT_Lobby', zoneId: 'lb-gates', label: 'Cổng sinh trắc Speed Gates', keywords: /(cong sinh trac|speed gate|soat ve|cong kiem soat)/ },
  { scene: 'TT_Lobby', zoneId: 'lb-vip', label: 'VIP Lounge sảnh', keywords: /(vip lounge|khu cho cao cap|phong cho vip)/ },
  { scene: 'TT_Lobby', zoneId: 'lb-cafe', label: 'Welcome Cafe', keywords: /(welcome cafe|ca phe sanh|quan ca phe|barista)/ },
  { scene: 'TT_Lobby', zoneId: 'lb-tower', label: 'Mô hình Tháp 3D sảnh', keywords: /(mo hinh thap 3d|dai phun|vom kinh)/ },
  { scene: 'TT_Lobby', zoneId: 'lb-vest', label: 'Sảnh đệm lối vào chính', keywords: /(sanh dem|loi vao chinh)/ },
  { scene: 'TT_Lobby', zoneId: 'lb-desk', label: 'Quầy lễ tân chính', keywords: /(quay le tan|quay don tiep)/ },

  // ---- TT_Medical (7) ----
  { scene: 'TT_Medical', zoneId: 'md-er', label: 'Phòng Cấp cứu ICU', keywords: /(cap cuu|giuong icu|phong icu|xe cap cuu)/ },
  { scene: 'TT_Medical', zoneId: 'md-pharm', label: 'Nhà thuốc & Xét nghiệm', keywords: /(nha thuoc|xet nghiem|duoc pham|phong lab)/ },
  { scene: 'TT_Medical', zoneId: 'md-physio', label: 'Vật lý trị liệu', keywords: /(vat ly tri lieu|phuc hoi chuc nang|tap phuc hoi)/ },
  { scene: 'TT_Medical', zoneId: 'md-nurse', label: 'Trạm Y tá trung tâm', keywords: /(tram y ta|dieu duong|trung tam dieu phoi y te)/ },
  { scene: 'TT_Medical', zoneId: 'md-ward', label: 'Phòng Lưu trú hồi sức', keywords: /(luu tru|hoi suc|giuong benh)/ },
  { scene: 'TT_Medical', zoneId: 'md-triage', label: 'Tiếp đón & Sảnh chờ y tế', keywords: /(phan loai|sanh cho benh nhan|tiep don y te)/ },
  { scene: 'TT_Medical', zoneId: 'md-exam', label: 'Phòng khám bác sĩ', keywords: /(phong kham|bac si tu van)/ },

  // ---- TT_Recreation (8) ----
  { scene: 'TT_Recreation', zoneId: 'rc-esport', label: 'Sân khấu Esports', keywords: /(esports|esport|san khau game|arcade|racing sim|dua xe)/ },
  { scene: 'TT_Recreation', zoneId: 'rc-pool', label: 'Bida & Bóng bàn', keywords: /(bida|bi a|bong ban|air hockey)/ },
  { scene: 'TT_Recreation', zoneId: 'rc-vr', label: 'VR Arena', keywords: /(vr arena|thuc te ao|gian vr|khu vr)/ },
  { scene: 'TT_Recreation', zoneId: 'rc-golf', label: 'Golf mô phỏng', keywords: /(golf|gon mo phong|san golf)/ },
  { scene: 'TT_Recreation', zoneId: 'rc-climb', label: 'Vách leo núi Bouldering', keywords: /(leo nui|vach leo|bouldering)/ },
  { scene: 'TT_Recreation', zoneId: 'rc-bar', label: 'Bar Board Game', keywords: /(board game|tro choi ban|quay bar giai tri)/ },
  { scene: 'TT_Recreation', zoneId: 'rc-dine', label: 'Khu ăn uống giải trí', keywords: /(khu an uong|refreshment|canteen|nha an)/ },
  { scene: 'TT_Recreation', zoneId: 'rc-massage', label: 'Ghế Massage & Pod thư giãn', keywords: /(massage|mat xa|pod thu gian|ghe thu gian)/ },

  // ---- TT_Campus (10) ----
  { scene: 'TT_Campus', zoneId: 'gatehouse', label: 'Tòa Bảo vệ & Giám sát SOC', keywords: /(bao ve|giam sat|phong soc|barie|cong bao ve)/ },
  { scene: 'TT_Campus', zoneId: 'marina', label: 'Bến du thuyền TT Marina', keywords: /(ben du thuyen|du thuyen|marina|ben tau)/ },
  { scene: 'TT_Campus', zoneId: 'metro-station', label: 'Ga Metro Hà Nội', keywords: /(ga metro|metro|tau dien|cau can)/ },
  { scene: 'TT_Campus', zoneId: 'ferris-lotus', label: 'Đu quay & Hồ sen', keywords: /(du quay|ho sen|cau the huc|dinh bat giac|cong vien)/ },
  { scene: 'TT_Campus', zoneId: 'east-beach', label: 'Bãi biển cát trắng', keywords: /(bai bien|cat trang|boardwalk|cau tau|bien phia dong)/ },
  { scene: 'TT_Campus', zoneId: 'hq-tower', label: 'Tòa trụ sở TT Group', keywords: /(toa tru so|thap chinh|tru so chinh)/ },
];

export interface VoiceCommandGroup {
  id: string;
  title: string;
  icon: string;
  commands: string[];
}

export const VOICE_COMMAND_GROUPS: readonly VoiceCommandGroup[] = [
  {
    id: 'scenes',
    title: '6 Khu vực chính & Điều hướng',
    icon: '🏢',
    commands: [
      'Toàn cảnh TT Group',
      'Mở phòng Giám đốc Thành',
      'Mở Sảnh lễ tân',
      'Mở khu Web Studio',
      'Mở trung tâm Y tế',
      'Mở khu Vui chơi',
      'Khu tiếp theo',
      'Khu trước đó',
    ],
  },
  {
    id: 'zones',
    title: 'Bay thẳng tới từng phòng (48 điểm)',
    icon: '🎯',
    commands: [
      'Xem bể bơi vô cực',
      'Xem tường điều hành AI',
      'Tới phòng họp VIP',
      'Tới phòng ngủ riêng Giám đốc',
      'Tới đảo bar Penthouse',
      'Xem phòng Frontend',
      'Xem phòng UI/UX',
      'Xem phòng Backend',
      'Xem phòng DevOps',
      'Xem phòng QA',
      'Xem phòng SEO',
      'Xem màn LED cong',
      'Tới cổng sinh trắc',
      'Tới phòng cấp cứu ICU',
      'Tới nhà thuốc xét nghiệm',
      'Tới sân khấu Esports',
      'Tới VR Arena',
      'Tới golf mô phỏng',
      'Xem vách leo núi',
      'Xem ghế massage',
      'Đến ga Metro Hà Nội',
      'Đến đu quay hồ sen',
      'Đến bãi biển cát trắng',
      'Đến bến du thuyền',
      'Xem tòa bảo vệ',
    ],
  },
  {
    id: 'camera',
    title: 'Điều khiển Camera 3D',
    icon: '🎥',
    commands: [
      'Phóng to',
      'Thu nhỏ',
      'Xoay trái',
      'Xoay phải',
      'Nhìn từ trên cao',
      'Đặt lại góc nhìn',
    ],
  },
  {
    id: 'weather',
    title: 'Thời tiết 4 mùa, Đêm & Gió',
    icon: '🌤️',
    commands: [
      'Bật mùa xuân hoa đào rơi',
      'Bật mùa hè nắng ấm',
      'Bật mùa thu lá vàng rơi',
      'Bật mùa đông tuyết rơi',
      'Bật mưa rào',
      'Bật giông sét',
      'Chuyển đêm sao',
      'Thời tiết mạnh',
      'Thời tiết vừa',
      'Thời tiết nhẹ',
      'Bật gió mạnh',
      'Gió êm dịu',
      'Thời tiết mặc định',
      'Mở bảng thời tiết',
    ],
  },
  {
    id: 'hud',
    title: 'Giao diện Kính & HUD',
    icon: '🪟',
    commands: [
      'Ẩn nhãn 3D',
      'Hiện nhãn 3D',
      'Kính sáng',
      'Kính tối',
      'Kính tự động',
      'Toàn màn hình',
      'Thoát toàn màn hình',
    ],
  },
  {
    id: 'studio-tabs',
    title: 'Mở 6 tab AI Web Studio & Mini-Twin',
    icon: '✨',
    commands: [
      'Mở AI Web Studio',
      'Mở bảng lương',
      'Phát lương toàn bộ nhân viên',
      'Trả lương phòng Frontend',
      'Mở phòng nghiệm thu',
      'Mở cây phiên bản',
      'Mở thùng rác',
      'Mở cài đặt Model',
      'Mở thư ký Zalo',
      'Mở Mini-Twin',
      'Đóng Mini-Twin',
      'Đóng bảng điều khiển',
    ],
  },
  {
    id: 'projects',
    title: 'Vận hành Dự án Web (Gọi API thật)',
    icon: '🚀',
    commands: [
      'Tạo web bán cà phê đặc sản Việt Nam',
      'Danh sách dự án',
      'Báo cáo tiến độ',
      'Duyệt sản phẩm',
      'Sửa web thêm màu vàng gold và hiệu ứng mượt hơn',
      'Tải ZIP dự án',
      'Xóa dự án hiện tại',
      'Khôi phục dự án',
      'Chạy thử 7 phòng',
      'Chuyển gói Free',
      'Chuyển gói Trung',
      'Chuyển gói Cao',
      'Chuyển gói Trả phí',
    ],
  },
  {
    id: 'zalo',
    title: 'Thư ký Zalo Bot',
    icon: '💬',
    commands: [
      'Gửi báo cáo Zalo',
      'Kiểm tra tin nhắn Zalo',
    ],
  },
  {
    id: 'voice-ai',
    title: 'Điều khiển Giọng nói AI & Tiện ích',
    icon: '🎙️',
    commands: [
      'Đổi giọng Hoài My',
      'Đổi giọng Khánh Linh',
      'Đổi giọng Nam Minh',
      'Đổi giọng Hoàng Nam',
      'Đổi giọng nam',
      'Đổi giọng nữ',
      'Đọc nhanh hơn',
      'Đọc chậm lại',
      'Tốc độ mặc định',
      'Âm lượng to hơn',
      'Âm lượng nhỏ lại',
      'Bật nghe liên tục',
      'Tắt nghe liên tục',
      'Hôm nay ngày mấy',
      'Hướng dẫn lệnh',
      'Im lặng',
    ],
  },
];

export const TOTAL_VOICE_COMMANDS = VOICE_COMMAND_GROUPS.reduce(
  (sum, g) => sum + g.commands.length,
  0
);
