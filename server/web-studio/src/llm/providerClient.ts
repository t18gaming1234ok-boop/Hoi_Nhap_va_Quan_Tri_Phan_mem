import { getSecretKey } from '../config/settingsStore.js';
import type { DepartmentConfig, ProviderId, SecretKeyName } from '../types/schemas.js';
import { testAntigravityConnection } from './antigravityEngine.js';

export interface LlmResult {
  text: string;
  usedProvider: ProviderId;
  usedModel: string;
  requestedModel: string;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  fallbackUsed: boolean;
  errorNote?: string;
}

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const MODEL_PRICES_PER_1M: Array<{ match: string; input: number; output: number }> = [
  { match: 'free-local', input: 0, output: 0 },
  { match: 'gemini-3.5-flash-lite', input: 0.0, output: 0.0 },
  { match: 'gemini-3.1-flash-lite', input: 0.0, output: 0.0 },
  { match: 'gemini-3-flash-preview', input: 0.0, output: 0.0 },
  { match: 'gemini-nano-banana-3', input: 1.5, output: 9.0 },
  { match: 'gemini-nano-banana-2.1', input: 0.6, output: 3.5 },
  { match: 'gemini-3-pro-image', input: 1.5, output: 9.0 },
  { match: 'gemini-3.1-flash-image', input: 0.5, output: 3.0 },
  { match: 'gemini-3.1-flash-lite-image', input: 0.25, output: 1.5 },
  { match: 'gemini-2.5-flash-image', input: 0.3, output: 2.5 },
  { match: 'gemini-4-neon', input: 2.5, output: 12.0 },
  { match: 'gemini-4-helium', input: 1.25, output: 5.0 },
  { match: 'gemini-4-carbon', input: 0.3, output: 1.2 },
  { match: 'gemini-4-hydrogen', input: 0.1, output: 0.4 },
  { match: 'gemini-3.8-flash', input: 0.25, output: 1.0 },
  { match: 'gemini-3.1-pro', input: 1.25, output: 5.0 },
];

export function estimateCostUsd(modelId: string, promptTokens: number, completionTokens: number): number {
  const lower = modelId.toLowerCase();
  const row = MODEL_PRICES_PER_1M.find((p) => lower.includes(p.match)) ?? { input: 0.2, output: 0.8 };
  return Number(((promptTokens * row.input + completionTokens * row.output) / 1_000_000).toFixed(6));
}

function approxTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export function resolveNanoBananaModel(modelId: string): string {
  const key = modelId.trim().toLowerCase();
  if (key === 'nano-banana-3' || key === 'banana-3') return 'gemini-nano-banana-3';
  if (key === 'nano-banana-2.1' || key === 'banana-2.1') return 'gemini-nano-banana-2.1';
  if (key === 'nano-banana-2' || key === 'banana-2') return 'gemini-3.1-flash-image';
  if (key === 'nano-banana-2-lite' || key === 'banana-lite') return 'gemini-3.1-flash-lite-image';
  if (key === 'nano-banana-pro' || key === 'banana-pro') return 'gemini-3-pro-image';
  if (key === 'nano-banana' || key === 'banana') return 'gemini-2.5-flash-image';
  return modelId.trim() || 'gemini-nano-banana-3';
}

export function resolveGeminiModel(modelId: string): string {
  const key = modelId.trim().toLowerCase();
  if (key.startsWith('gemini-neon')) return 'gemini-4-neon';
  if (key.startsWith('gemini-helium')) return 'gemini-4-helium';
  if (key.startsWith('gemini-carbon')) return 'gemini-4-carbon';
  if (key.startsWith('gemini-hydrogen')) return 'gemini-4-hydrogen';
  if (key === 'gemini-2.0-flash' || key === 'gemini-2.0-flash-lite' || key === 'gemini-2.5-flash') {
    return 'gemini-3-flash-preview';
  }
  if (key === 'gemini-2.5-pro') return 'gemini-3.1-pro-preview';
  return modelId.trim() || 'gemini-3-flash-preview';
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 45000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiSingle(params: {
  modelId: string;
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  maxTokens: number;
  apiKey: string;
  responseMimeType?: string;
  timeoutMs?: number;
}): Promise<{ text: string; promptTokens: number; completionTokens: number }> {
  const { modelId, systemPrompt, userPrompt, temperature, maxTokens, apiKey, responseMimeType, timeoutMs } = params;
  const generationConfig: Record<string, unknown> = {
    temperature,
    maxOutputTokens: maxTokens,
  };
  if (responseMimeType) {
    generationConfig.responseMimeType = responseMimeType;
  }

  const res = await fetchWithTimeout(
    `${GEMINI_BASE}/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig,
      }),
    },
    timeoutMs ?? 45000
  );
  if (!res.ok) {
    const body = (await res.text()).slice(0, 260);
    throw Object.assign(new Error(`HTTP ${res.status}: ${body}`), { status: res.status });
  }
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('\n').trim() ?? '';
  if (!text) throw new Error(`Gemini (${modelId}) trả về nội dung rỗng.`);
  return {
    text,
    promptTokens: json.usageMetadata?.promptTokenCount ?? approxTokens(systemPrompt + userPrompt),
    completionTokens: json.usageMetadata?.candidatesTokenCount ?? approxTokens(text),
  };
}

function buildGeminiCascade(primaryRaw: string, fallbackRaw?: string): string[] {
  const items = [
    resolveGeminiModel(primaryRaw),
    fallbackRaw && !fallbackRaw.includes('free-local') ? resolveGeminiModel(fallbackRaw) : '',
    'gemini-3-flash-preview',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
  ].filter(Boolean);
  return Array.from(new Set(items));
}

export async function invokeDepartmentLlm(
  cfg: DepartmentConfig,
  systemPrompt: string,
  userPrompt: string,
  localFallbackText: () => string,
  options?: { responseMimeType?: string; timeoutMs?: number; forceMaxTokens?: number }
): Promise<LlmResult> {
  const requestedModel = cfg.provider === 'nano-banana' ? 'gemini-3-flash-preview' : resolveGeminiModel(cfg.modelId);
  const apiKey = getSecretKey('gemini');

  if (!apiKey || cfg.provider === 'free-local') {
    const text = localFallbackText();
    return {
      text,
      usedProvider: 'free-local',
      usedModel: 'free-local-fallback',
      requestedModel,
      promptTokens: Math.round(approxTokens(userPrompt) * 0.4),
      completionTokens: Math.round(approxTokens(text) * 0.4),
      costUsd: 0,
      fallbackUsed: true,
      errorNote: apiKey ? 'Đang chọn chế độ offline' : 'Chưa nhập Gemini API Key',
    };
  }

  const cascade =
    cfg.provider === 'nano-banana'
      ? buildGeminiCascade('gemini-3-flash-preview', cfg.fallbackModelId)
      : buildGeminiCascade(cfg.modelId, cfg.fallbackModelId);

  const errors: string[] = [];
  for (let i = 0; i < cascade.length; i++) {
    const candidate = cascade[i];
    try {
      const res = await callGeminiSingle({
        modelId: candidate,
        systemPrompt,
        userPrompt,
        temperature: cfg.temperature,
        maxTokens: options?.forceMaxTokens ?? Math.max(cfg.maxTokens, 8192),
        apiKey,
        responseMimeType: options?.responseMimeType,
        timeoutMs: options?.timeoutMs ?? (i === 0 ? 22000 : 50000),
      });
      const switched = i > 0;
      return {
        text: res.text,
        usedProvider: 'gemini',
        usedModel: candidate,
        requestedModel,
        promptTokens: res.promptTokens,
        completionTokens: res.completionTokens,
        costUsd: estimateCostUsd(candidate, res.promptTokens, res.completionTokens),
        fallbackUsed: switched,
        errorNote: switched ? `${cascade[0]} (${errors[0]?.slice(0, 80) ?? 'fallback'}) → dùng ${candidate}` : undefined,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${candidate}: ${msg.replace(/\s+/g, ' ').slice(0, 120)}`);
    }
  }

  const text = localFallbackText();
  return {
    text,
    usedProvider: 'free-local',
    usedModel: 'free-local-fallback',
    requestedModel,
    promptTokens: Math.round(approxTokens(userPrompt) * 0.35),
    completionTokens: Math.round(approxTokens(text) * 0.35),
    costUsd: 0,
    fallbackUsed: true,
    errorNote: `Toàn bộ cascade Gemini lỗi: ${errors.join(' | ').slice(0, 260)}`,
  };
}

export async function generateNanoBananaImage(params: {
  modelId: string;
  prompt: string;
  apiKey?: string;
  timeoutMs?: number;
}): Promise<{
  buffer: Buffer;
  mimeType: string;
  ext: string;
  usedModel: string;
  costUsd: number;
}> {
  const key = params.apiKey?.trim() || getSecretKey('imageGen') || getSecretKey('gemini');
  if (!key) {
    throw new Error('Chưa có API Key cho Nano Banana (nhập Gemini API Key hoặc Nano Banana Key).');
  }

  const primary = resolveNanoBananaModel(params.modelId);
  const cascade = Array.from(
    new Set([
      primary,
      'gemini-nano-banana-3',
      'gemini-nano-banana-2.1',
      'gemini-3.1-flash-image',
      'gemini-3.1-flash-lite-image',
      'gemini-3-pro-image',
    ])
  );

  let quotaHits = 0;
  let lastErr = '';
  for (const model of cascade) {
    try {
      const res = await fetchWithTimeout(
        `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: params.prompt }] }],
            generationConfig: {
              responseModalities: ['IMAGE', 'TEXT'],
            },
          }),
        },
        params.timeoutMs ?? 45000
      );
      if (!res.ok) {
        const body = (await res.text()).slice(0, 220);
        if (res.status === 429) {
          quotaHits++;
          lastErr = `Nano Banana (${model}) HTTP 429 Quota: Key AI Studio hiện chưa bật Billing cho tạo ảnh.`;
          if (quotaHits >= 2) break;
          continue;
        }
        lastErr = `Nano Banana (${model}) HTTP ${res.status}: ${body}`;
        continue;
      }
      const json = (await res.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              text?: string;
              inlineData?: { mimeType?: string; data?: string };
            }>;
          };
        }>;
      };
      const parts = json.candidates?.[0]?.content?.parts ?? [];
      const imgPart = parts.find((p) => p.inlineData?.data);
      if (!imgPart?.inlineData?.data) {
        lastErr = `Nano Banana (${model}) không trả dữ liệu ảnh.`;
        continue;
      }
      const mimeType = imgPart.inlineData.mimeType || 'image/png';
      const ext = mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
      const costUsd = model.includes('nano-banana-3') || model.includes('3-pro-image') ? 0.13 : model.includes('2.1') ? 0.067 : 0.039;
      return {
        buffer: Buffer.from(imgPart.inlineData.data, 'base64'),
        mimeType,
        ext,
        usedModel: model,
        costUsd,
      };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }

  throw new Error(
    quotaHits >= 2
      ? 'HTTP 429 (Quota = 0): API Key Google AI Studio hiện ở gói Free nên bị khóa tạo ảnh Nano Banana. Hãy bật Billing trên https://aistudio.google.com/ để tạo ảnh PNG thật (hiện tự động dùng Gemini 3 Flash vẽ hero SVG nghệ thuật thay thế).'
      : lastErr || 'Nano Banana không tạo được ảnh.'
  );
}

export async function testProviderConnection(params: {
  provider: ProviderId;
  modelId: string;
  customBaseUrl?: string;
  secretKeyName?: SecretKeyName;
  inlineApiKey?: string;
}): Promise<{ ok: boolean; latencyMs: number; message: string; model: string }> {
  if (params.provider === 'antigravity') {
    return testAntigravityConnection();
  }
  const start = Date.now();
  const key = params.inlineApiKey?.trim()
    ? params.inlineApiKey.trim()
    : params.provider === 'nano-banana'
      ? getSecretKey('imageGen') || getSecretKey('gemini')
      : getSecretKey('gemini');

  if (!key) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      model: params.modelId,
      message: 'Thiếu Gemini API Key. Nhập key ở API Keys Vault bên trên rồi thử lại.',
    };
  }

  if (params.provider === 'nano-banana') {
    const resolved = resolveNanoBananaModel(params.modelId);
    try {
      const res = await fetchWithTimeout(`${GEMINI_BASE}/${encodeURIComponent(resolved)}?key=${encodeURIComponent(key)}`, { method: 'GET' }, 8000);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`);
      return {
        ok: true,
        latencyMs: Date.now() - start,
        model: resolved,
        message: `Key hợp lệ với ${resolved} (${Date.now() - start} ms). Lưu ý: tạo ảnh PNG cần gói có Billing trên Google AI Studio.`,
      };
    } catch (err) {
      return { ok: false, latencyMs: Date.now() - start, model: resolved, message: err instanceof Error ? err.message : String(err) };
    }
  }

  const resolved = resolveGeminiModel(params.modelId);
  try {
    await callGeminiSingle({
      modelId: resolved,
      systemPrompt: 'Reply OK.',
      userPrompt: 'Ping',
      temperature: 0,
      maxTokens: 16,
      apiKey: key,
      timeoutMs: 12000,
    });
    return {
      ok: true,
      latencyMs: Date.now() - start,
      model: resolved,
      message: `Kết nối ${resolved} thành công (${Date.now() - start} ms).`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const hint = msg.includes('429')
      ? ' (Key hiện ở Free Tier — hãy bật Billing để gọi Gemini 4, hệ thống sẽ tự fallback về gemini-3-flash-preview.)'
      : msg.includes('503')
        ? ' (Model đang quá tải tạm thời — hệ thống sẽ tự fallback về gemini-3-flash-preview.)'
        : '';
    return {
      ok: false,
      latencyMs: Date.now() - start,
      model: resolved,
      message: `${msg.slice(0, 180)}${hint}`,
    };
  }
}
