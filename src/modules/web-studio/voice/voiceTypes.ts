export interface VoiceProfile {
  id: string;
  label: string;
  shortLabel: string;
  role: string;
  gender: 'female' | 'male';
  accent: string;
  sampleText: string;
  source: 'neural' | 'browser';
  fallbackPlaybackRate?: number;
  browserVoiceName?: string;
}

export interface VoiceSettings {
  enabled: boolean;
  voiceId: string;
  rate: number;
  volume: number;
  autoNarrateStudio: boolean;
  greetingEnabled: boolean;
  continuousListen: boolean;
}

export const DEFAULT_NEURAL_VOICES: VoiceProfile[] = [
  {
    id: 'hoaimy-luxury',
    label: 'Hoài My · Nữ Miền Bắc (Phổ biến #1)',
    shortLabel: 'Hoài My',
    role: 'Thanh lịch · Chuẩn phát thanh viên',
    gender: 'female',
    accent: '#d4a24c',
    sampleText: 'Chào Giám đốc Thành, tôi là Hoài My, trợ lý điều hành của TT Group.',
    fallbackPlaybackRate: 1.02,
    source: 'neural',
  },
  {
    id: 'khanhlinh-fast',
    label: 'Khánh Linh · Nữ Trẻ trung',
    shortLabel: 'Khánh Linh',
    role: 'Năng động · Phản hồi nhanh',
    gender: 'female',
    accent: '#ec4899',
    sampleText: 'Xin chào sếp! Khánh Linh sẵn sàng nhận lệnh tức thì ạ.',
    fallbackPlaybackRate: 1.12,
    source: 'neural',
  },
  {
    id: 'namminh-exec',
    label: 'Nam Minh · Nam Điều hành (Phổ biến #2)',
    shortLabel: 'Nam Minh',
    role: 'Trầm ấm · Đĩnh đạc',
    gender: 'male',
    accent: '#2563eb',
    sampleText: 'Báo cáo Giám đốc Thành, hệ thống TT Group đã sẵn sàng thực thi.',
    fallbackPlaybackRate: 0.91,
    source: 'neural',
  },
  {
    id: 'hoangnam-news',
    label: 'Hoàng Nam · Nam Phát thanh viên',
    shortLabel: 'Hoàng Nam',
    role: 'Rõ nét · Dứt khoát',
    gender: 'male',
    accent: '#10b981',
    sampleText: 'Tin nhanh từ Web Studio: bảy phòng ban AI đang trực tuyến.',
    fallbackPlaybackRate: 0.99,
    source: 'neural',
  },
];

const LEGACY_VOICE_REMAP: Record<string, string> = {
  'hoaimy-fast': 'khanhlinh-fast',
  'hoaimy-warm': 'hoaimy-luxury',
  'namminh-news': 'hoangnam-news',
  'namminh-deep': 'namminh-exec',
};

export function sanitizeVoiceId(raw?: string): string {
  if (!raw || !raw.trim()) return DEFAULT_VOICE_SETTINGS.voiceId;
  const trimmed = raw.trim();
  if (trimmed.startsWith('browser:')) return trimmed;
  if (LEGACY_VOICE_REMAP[trimmed]) return LEGACY_VOICE_REMAP[trimmed];
  if (DEFAULT_NEURAL_VOICES.some((v) => v.id === trimmed)) return trimmed;
  return DEFAULT_VOICE_SETTINGS.voiceId;
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  enabled: true,
  voiceId: 'hoaimy-luxury',
  rate: 1.0,
  volume: 0.92,
  autoNarrateStudio: true,
  greetingEnabled: true,
  continuousListen: false,
};

const STORAGE_KEY = 'tt_voice_settings_v1';

export function loadVoiceSettings(): VoiceSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VOICE_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<VoiceSettings>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_VOICE_SETTINGS.enabled,
      voiceId: sanitizeVoiceId(parsed.voiceId),
      rate:
        typeof parsed.rate === 'number' && Number.isFinite(parsed.rate)
          ? Math.max(0.85, Math.min(1.4, parsed.rate))
          : DEFAULT_VOICE_SETTINGS.rate,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_VOICE_SETTINGS.volume,
      autoNarrateStudio:
        typeof parsed.autoNarrateStudio === 'boolean'
          ? parsed.autoNarrateStudio
          : DEFAULT_VOICE_SETTINGS.autoNarrateStudio,
      greetingEnabled:
        typeof parsed.greetingEnabled === 'boolean'
          ? parsed.greetingEnabled
          : DEFAULT_VOICE_SETTINGS.greetingEnabled,
      continuousListen:
        typeof parsed.continuousListen === 'boolean'
          ? parsed.continuousListen
          : DEFAULT_VOICE_SETTINGS.continuousListen,
    };
  } catch {
    return { ...DEFAULT_VOICE_SETTINGS };
  }
}

export function saveVoiceSettings(settings: VoiceSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
