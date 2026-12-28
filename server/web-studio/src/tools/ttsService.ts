import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export interface TtsVoiceProfile {
  id: string;
  label: string;
  shortLabel: string;
  role: string;
  gender: 'female' | 'male';
  azureVoice: 'vi-VN-HoaiMyNeural' | 'vi-VN-NamMinhNeural';
  baseRatePct: number;
  pitch: string;
  /** Applied cleanly when falling back to single-voice fast MP3 stream */
  fallbackPlaybackRate: number;
  accent: string;
  sampleText: string;
}

export const TTS_VOICES: readonly TtsVoiceProfile[] = [
  {
    id: 'hoaimy-luxury',
    label: 'Hoài My · Nữ Miền Bắc (Phổ biến #1)',
    shortLabel: 'Hoài My',
    role: 'Thanh lịch · Chuẩn phát thanh viên',
    gender: 'female',
    azureVoice: 'vi-VN-HoaiMyNeural',
    baseRatePct: 6,
    pitch: '+0Hz',
    fallbackPlaybackRate: 1.02,
    accent: '#d4a24c',
    sampleText: 'Chào Giám đốc Thành, tôi là Hoài My, trợ lý điều hành của TT Group.',
  },
  {
    id: 'khanhlinh-fast',
    label: 'Khánh Linh · Nữ Trẻ trung',
    shortLabel: 'Khánh Linh',
    role: 'Năng động · Phản hồi nhanh',
    gender: 'female',
    azureVoice: 'vi-VN-HoaiMyNeural',
    baseRatePct: 14,
    pitch: '+4Hz',
    fallbackPlaybackRate: 1.12,
    accent: '#ec4899',
    sampleText: 'Xin chào sếp! Khánh Linh sẵn sàng nhận lệnh tức thì ạ.',
  },
  {
    id: 'namminh-exec',
    label: 'Nam Minh · Nam Điều hành (Phổ biến #2)',
    shortLabel: 'Nam Minh',
    role: 'Trầm ấm · Đĩnh đạc',
    gender: 'male',
    azureVoice: 'vi-VN-NamMinhNeural',
    baseRatePct: 4,
    pitch: '-2Hz',
    fallbackPlaybackRate: 0.91,
    accent: '#2563eb',
    sampleText: 'Báo cáo Giám đốc Thành, hệ thống TT Group đã sẵn sàng thực thi.',
  },
  {
    id: 'hoangnam-news',
    label: 'Hoàng Nam · Nam Phát thanh viên',
    shortLabel: 'Hoàng Nam',
    role: 'Rõ nét · Dứt khoát',
    gender: 'male',
    azureVoice: 'vi-VN-NamMinhNeural',
    baseRatePct: 14,
    pitch: '+3Hz',
    fallbackPlaybackRate: 0.99,
    accent: '#10b981',
    sampleText: 'Tin nhanh từ Web Studio: bảy phòng ban AI đang trực tuyến.',
  },
] as const;

export const DEFAULT_TTS_VOICE_ID = 'hoaimy-luxury';

const MAX_RAM_ENTRIES = 240;
const EDGE_FAST_TIMEOUT_MS = 1600;
const EDGE_COOLDOWN_MS = 45_000;
const GTTS_TIMEOUT_MS = 2800;
const CACHE_DIR = path.resolve(process.cwd(), '..', '..', 'workspaces', 'web-studio', '_tts_cache');

const ramCache = new Map<string, { buf: Buffer; engine: 'edge-neural' | 'gtts' }>();
const inFlight = new Map<string, Promise<{ buf: Buffer; engine: 'edge-neural' | 'gtts' }>>();
let edgeCooldownUntil = 0;

function ensureCacheDir(): void {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  } catch {
    // RAM cache still works if disk is unavailable
  }
}

export function getVoiceProfile(voiceId?: string): TtsVoiceProfile {
  return TTS_VOICES.find((v) => v.id === voiceId) ?? TTS_VOICES[0];
}

function sanitizeText(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .replace(/&/g, ' và ')
    .replace(/</g, ' ')
    .replace(/>/g, ' ')
    .replace(/"/g, ' ')
    .replace(/'/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 450);
}

function formatRatePct(baseRatePct: number, userRate = 1.0): string {
  const clamped = Math.max(0.75, Math.min(1.5, Number.isFinite(userRate) ? userRate : 1.0));
  const extraPct = Math.round((clamped - 1.0) * 100);
  const total = Math.max(-35, Math.min(60, baseRatePct + extraPct));
  return `${total >= 0 ? '+' : ''}${total}%`;
}

function makeCacheKey(voice: TtsVoiceProfile, rateStr: string, text: string): string {
  const payload = `${voice.azureVoice}|${rateStr}|${voice.pitch}|${text}`;
  return crypto.createHash('sha1').update(payload).digest('hex');
}

function getRam(key: string): { buf: Buffer; engine: 'edge-neural' | 'gtts' } | null {
  const hit = ramCache.get(key);
  if (!hit) return null;
  ramCache.delete(key);
  ramCache.set(key, hit);
  return hit;
}

function setRam(key: string, val: { buf: Buffer; engine: 'edge-neural' | 'gtts' }): void {
  if (ramCache.has(key)) ramCache.delete(key);
  ramCache.set(key, val);
  if (ramCache.size > MAX_RAM_ENTRIES) {
    const oldest = ramCache.keys().next().value;
    if (oldest) ramCache.delete(oldest);
  }
}

function getDisk(key: string): Buffer | null {
  try {
    const p = path.join(CACHE_DIR, `${key}.mp3`);
    if (fs.existsSync(p)) {
      const buf = fs.readFileSync(p);
      if (buf.length > 256) return buf;
    }
  } catch {
    // ignore read error
  }
  return null;
}

function setDisk(key: string, buf: Buffer): void {
  try {
    ensureCacheDir();
    const p = path.join(CACHE_DIR, `${key}.mp3`);
    fs.writeFileSync(p, buf);
  } catch {
    // ignore write error
  }
}

async function synthEdgeNeural(
  voice: TtsVoiceProfile,
  text: string,
  rateStr: string,
  timeoutMs = EDGE_FAST_TIMEOUT_MS
): Promise<Buffer> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: timeoutMs,
    synthesisTimeoutMs: timeoutMs,
  });

  const cleanup = () => {
    try {
      tts.close();
    } catch {
      // ignore close error
    }
  };

  try {
    await tts.setMetadata(voice.azureVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, {
      voiceLocale: 'vi-VN',
    });

    return await new Promise<Buffer>((resolve, reject) => {
      let settled = false;
      const chunks: Buffer[] = [];
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error(`Edge TTS timeout after ${timeoutMs}ms`));
      }, timeoutMs);

      try {
        const { audioStream } = tts.toStream(text, {
          rate: rateStr,
          pitch: voice.pitch,
        });

        audioStream.on('data', (chunk: Buffer) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        audioStream.on('end', () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          cleanup();
          const buf = Buffer.concat(chunks);
          if (buf.length < 256) {
            reject(new Error('Edge TTS returned empty buffer'));
            return;
          }
          resolve(buf);
        });
        audioStream.on('error', (err: Error) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          cleanup();
          reject(err);
        });
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          cleanup();
          reject(err);
        }
      }
    });
  } catch (err) {
    cleanup();
    throw err;
  }
}

function splitForGtts(text: string, maxLen = 180): string[] {
  if (text.length <= maxLen) return [text];
  const sentences = text.split(/(?<=[.!?,;:])\s+/);
  const chunks: string[] = [];
  let cur = '';
  for (const s of sentences) {
    if (!s) continue;
    if ((cur ? `${cur} ${s}` : s).length <= maxLen) {
      cur = cur ? `${cur} ${s}` : s;
    } else {
      if (cur) chunks.push(cur);
      if (s.length <= maxLen) {
        cur = s;
      } else {
        // Hard wrap long unbroken segment on spaces
        const words = s.split(' ');
        cur = '';
        for (const w of words) {
          if ((cur ? `${cur} ${w}` : w).length <= maxLen) {
            cur = cur ? `${cur} ${w}` : w;
          } else {
            if (cur) chunks.push(cur);
            cur = w.slice(0, maxLen);
          }
        }
      }
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

async function synthGoogleFast(text: string): Promise<Buffer> {
  const parts = splitForGtts(text, 180);
  const bufs: Buffer[] = [];
  for (const part of parts) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), GTTS_TIMEOUT_MS);
    try {
      const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=vi&client=tw-ob&q=${encodeURIComponent(part)}`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        signal: ac.signal,
      });
      if (!res.ok) throw new Error(`GTTS HTTP ${res.status}`);
      const arr = await res.arrayBuffer();
      const b = Buffer.from(arr);
      if (b.length < 256) throw new Error('GTTS empty audio');
      bufs.push(b);
    } finally {
      clearTimeout(timer);
    }
  }
  return Buffer.concat(bufs);
}

export interface SynthesizeResult {
  buffer: Buffer;
  voice: TtsVoiceProfile;
  cacheHit: boolean;
  engine: 'edge-neural' | 'gtts';
}

export async function synthesizeVietnamese(
  rawText: string,
  voiceId?: string,
  userRate = 1.0
): Promise<SynthesizeResult> {
  const voice = getVoiceProfile(voiceId);
  const text = sanitizeText(rawText);
  if (!text) {
    throw new Error('Nội dung đọc trống.');
  }

  const rateStr = formatRatePct(voice.baseRatePct, userRate);
  const key = makeCacheKey(voice, rateStr, text);

  const ramHit = getRam(key);
  if (ramHit) return { buffer: ramHit.buf, voice, cacheHit: true, engine: ramHit.engine };

  const diskHit = getDisk(key);
  if (diskHit) {
    setRam(key, { buf: diskHit, engine: 'edge-neural' });
    return { buffer: diskHit, voice, cacheHit: true, engine: 'edge-neural' };
  }

  let pending = inFlight.get(key);
  if (!pending) {
    pending = (async (): Promise<{ buf: Buffer; engine: 'edge-neural' | 'gtts' }> => {
      // Tier 1: Microsoft Azure Neural (skip immediately while in cooldown so voice commands respond in ~200ms!)
      if (Date.now() >= edgeCooldownUntil) {
        try {
          const edgeBuf = await synthEdgeNeural(voice, text, rateStr, EDGE_FAST_TIMEOUT_MS);
          setDisk(key, edgeBuf);
          return { buf: edgeBuf, engine: 'edge-neural' };
        } catch {
          edgeCooldownUntil = Date.now() + EDGE_COOLDOWN_MS;
        }
      }
      // Tier 2: Ultra-reliable ~200ms Vietnamese MP3 TTS so response is NEVER delayed or broken!
      const gBuf = await synthGoogleFast(text);
      return { buf: gBuf, engine: 'gtts' };
    })()
      .then((res) => {
        setRam(key, res);
        return res;
      })
      .finally(() => {
        inFlight.delete(key);
      });
    inFlight.set(key, pending);
  }

  const result = await pending;
  return { buffer: result.buf, voice, cacheHit: false, engine: result.engine };
}

const WARMUP_PHRASES = [
  'Đã chuyển sang toàn cảnh TT Group.',
  'Đã mở phòng Giám đốc Thành.',
  'Đã mở sảnh lễ tân.',
  'Đã mở khu lập trình Web Studio.',
  'Đã mở trung tâm y tế.',
  'Đã mở khu vui chơi giải trí.',
  'Đã đặt lại góc nhìn toàn cảnh.',
  'Đã bật mùa xuân hoa đào rơi.',
  'Đã bật mùa đông tuyết rơi.',
  'Đã bật mùa thu lá vàng rơi.',
  'Đã bật mùa hè nắng ấm.',
  'Đã bật hiệu ứng mưa rào.',
  'Đã chuyển sang đêm sao.',
  'Đã mở bảng điều khiển AI Web Studio.',
  'Đã mở phòng nghiệm thu sản phẩm.',
];

export async function warmUpCommonPhrases(): Promise<void> {
  ensureCacheDir();
  // Try caching genuine Azure Neural voice samples + common commands gently in the background
  for (const voice of TTS_VOICES) {
    const rateStr = formatRatePct(voice.baseRatePct, 1.0);
    const key = makeCacheKey(voice, rateStr, sanitizeText(voice.sampleText));
    if (getDisk(key)) continue;
    try {
      const buf = await synthEdgeNeural(voice, sanitizeText(voice.sampleText), rateStr, 4500);
      setRam(key, { buf, engine: 'edge-neural' });
      setDisk(key, buf);
    } catch {
      // Non-fatal: live endpoint seamlessly falls back to fast ~200ms Vietnamese MP3
    }
  }
  const def = getVoiceProfile(DEFAULT_TTS_VOICE_ID);
  const rateStr = formatRatePct(def.baseRatePct, 1.0);
  for (const phrase of WARMUP_PHRASES) {
    const key = makeCacheKey(def, rateStr, sanitizeText(phrase));
    if (getDisk(key)) continue;
    try {
      const buf = await synthEdgeNeural(def, sanitizeText(phrase), rateStr, 4500);
      setRam(key, { buf, engine: 'edge-neural' });
      setDisk(key, buf);
    } catch {
      // Leave uncached for fast fallback on demand
    }
  }
}

export function closeTtsClients(): void {
  // Per-request WebSocket clients close automatically after each synthesis
}
