import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { UploadedAssetMeta } from '../types/schemas.js';
import { readOrInitManifest, writeManifest } from '../agents/uiuxBrandAgent.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STAGING_ROOT = path.resolve(__dirname, '..', '..', '..', '..', 'workspaces', 'web-studio', '_staging');

export const MAX_UPLOAD_BYTES = 60 * 1024 * 1024; // 60 MB

const EXT_KIND_MAP: Record<string, { kind: UploadedAssetMeta['kind']; mime: string }> = {
  '.png': { kind: 'image', mime: 'image/png' },
  '.jpg': { kind: 'image', mime: 'image/jpeg' },
  '.jpeg': { kind: 'image', mime: 'image/jpeg' },
  '.webp': { kind: 'image', mime: 'image/webp' },
  '.svg': { kind: 'image', mime: 'image/svg+xml' },
  '.gif': { kind: 'image', mime: 'image/gif' },
  '.avif': { kind: 'image', mime: 'image/avif' },
  '.mp4': { kind: 'video', mime: 'video/mp4' },
  '.webm': { kind: 'video', mime: 'video/webm' },
  '.mov': { kind: 'video', mime: 'video/quicktime' },
  '.mp3': { kind: 'audio', mime: 'audio/mpeg' },
  '.wav': { kind: 'audio', mime: 'audio/wav' },
  '.ogg': { kind: 'audio', mime: 'audio/ogg' },
  '.m4a': { kind: 'audio', mime: 'audio/mp4' },
  '.aac': { kind: 'audio', mime: 'audio/aac' },
  '.glb': { kind: 'model3d', mime: 'model/gltf-binary' },
  '.gltf': { kind: 'model3d', mime: 'model/gltf+json' },
  '.hdr': { kind: 'model3d', mime: 'application/octet-stream' },
  '.woff2': { kind: 'font', mime: 'font/woff2' },
  '.woff': { kind: 'font', mime: 'font/woff' },
  '.ttf': { kind: 'font', mime: 'font/ttf' },
  '.otf': { kind: 'font', mime: 'font/otf' },
  '.json': { kind: 'data', mime: 'application/json' },
  '.csv': { kind: 'data', mime: 'text/csv' },
  '.md': { kind: 'data', mime: 'text/markdown' },
  '.txt': { kind: 'data', mime: 'text/plain' },
  '.pdf': { kind: 'data', mime: 'application/pdf' },
};

const TEXT_SNIPPET_EXTS = new Set(['.json', '.csv', '.md', '.txt']);

export function sanitizeBatchId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!clean) throw new Error('batchId không hợp lệ.');
  return clean;
}

export function sanitizeFilename(raw: string): string {
  const base = path.basename(raw.replace(/\\/g, '/')).trim();
  const ext = path.extname(base).toLowerCase();
  if (!EXT_KIND_MAP[ext]) {
    throw new Error(`Định dạng tệp không được hỗ trợ (${ext || 'không có đuôi'}). Cho phép: ảnh, video, âm thanh, 3D GLB/GLTF/HDR, font, JSON/CSV/MD/TXT/PDF.`);
  }
  const stem = path
    .basename(base, ext)
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'file';
  return `${stem}${ext}`;
}

function buildMeta(params: {
  absPath: string;
  safeName: string;
  relPath: string;
  url: string;
  overrideMime?: string;
}): UploadedAssetMeta {
  const ext = path.extname(params.safeName).toLowerCase();
  const info = EXT_KIND_MAP[ext] ?? { kind: 'data' as const, mime: 'application/octet-stream' };
  const bytes = fs.statSync(params.absPath).size;
  let textSnippet: string | undefined;
  if (TEXT_SNIPPET_EXTS.has(ext) && bytes <= 64 * 1024) {
    try {
      textSnippet = fs.readFileSync(params.absPath, 'utf8').slice(0, 4000);
    } catch {
      // ignore
    }
  }
  return {
    name: params.safeName,
    path: params.relPath,
    kind: info.kind,
    mimeType: params.overrideMime || info.mime,
    bytes,
    url: params.url,
    textSnippet,
  };
}

export function saveStagedUpload(params: {
  batchId: string;
  filename: string;
  buffer: Buffer;
  mimeType?: string;
}): UploadedAssetMeta {
  if (params.buffer.length === 0) throw new Error('Tệp tải lên đang rỗng.');
  if (params.buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error(`Tệp vượt quá giới hạn tối đa ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`);
  }
  const batch = sanitizeBatchId(params.batchId);
  const safeName = sanitizeFilename(params.filename);
  const dir = path.join(STAGING_ROOT, batch);
  fs.mkdirSync(dir, { recursive: true });
  const abs = path.join(dir, safeName);
  fs.writeFileSync(abs, params.buffer);
  return buildMeta({
    absPath: abs,
    safeName,
    relPath: `assets/${safeName}`,
    url: `/web-studio-builds/_staging/${encodeURIComponent(batch)}/${encodeURIComponent(safeName)}`,
    overrideMime: params.mimeType,
  });
}

export function listStagedUploads(batchId: string): UploadedAssetMeta[] {
  const batch = sanitizeBatchId(batchId);
  const dir = path.join(STAGING_ROOT, batch);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) =>
      buildMeta({
        absPath: path.join(dir, e.name),
        safeName: e.name,
        relPath: `assets/${e.name}`,
        url: `/web-studio-builds/_staging/${encodeURIComponent(batch)}/${encodeURIComponent(e.name)}`,
      })
    );
}

export function deleteStagedUpload(batchId: string, filename: string): boolean {
  const batch = sanitizeBatchId(batchId);
  const safeName = path.basename(filename);
  const abs = path.join(STAGING_ROOT, batch, safeName);
  if (!fs.existsSync(abs)) return false;
  fs.rmSync(abs, { force: true });
  return true;
}

export function copyStagedUploadsToVersion(
  batchId: string,
  versionDir: string,
  projectId: string,
  version: string
): UploadedAssetMeta[] {
  const batch = sanitizeBatchId(batchId);
  const srcDir = path.join(STAGING_ROOT, batch);
  if (!fs.existsSync(srcDir)) return [];

  const assetsDir = path.join(versionDir, 'assets');
  const uploadsDir = path.join(assetsDir, 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  const manifest = readOrInitManifest(versionDir, version);
  const metas: UploadedAssetMeta[] = [];

  for (const e of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!e.isFile()) continue;
    const srcFile = path.join(srcDir, e.name);
    const destRoot = path.join(assetsDir, e.name);
    const destUploads = path.join(uploadsDir, e.name);
    fs.copyFileSync(srcFile, destRoot);
    fs.copyFileSync(srcFile, destUploads);

    const meta = buildMeta({
      absPath: destRoot,
      safeName: e.name,
      relPath: `assets/${e.name}`,
      url: `/web-studio-builds/${encodeURIComponent(projectId)}/${encodeURIComponent(version)}/assets/${encodeURIComponent(e.name)}`,
    });
    metas.push(meta);

    const key = `upload_${e.name.replace(/[^a-zA-Z0-9_]/g, '_')}`;
    manifest.entries[key] = {
      id: key,
      type: meta.kind === 'image' ? 'brand' : 'data',
      path: meta.path,
      mimeType: meta.mimeType,
      bytes: meta.bytes,
      producedBy: '02-uiux-brand',
      tier: 'free',
      description: `Tệp Sếp Thành tải lên (${meta.kind}): ${meta.name}`,
    };
  }

  writeManifest(versionDir, manifest);
  return metas;
}

export function saveProjectUpload(params: {
  versionDir: string;
  projectId: string;
  version: string;
  filename: string;
  buffer: Buffer;
  mimeType?: string;
}): UploadedAssetMeta {
  if (params.buffer.length === 0) throw new Error('Tệp tải lên đang rỗng.');
  if (params.buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error(`Tệp vượt quá giới hạn tối đa ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`);
  }
  const safeName = sanitizeFilename(params.filename);
  const assetsDir = path.join(params.versionDir, 'assets');
  const uploadsDir = path.join(assetsDir, 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  const destRoot = path.join(assetsDir, safeName);
  fs.writeFileSync(destRoot, params.buffer);
  fs.writeFileSync(path.join(uploadsDir, safeName), params.buffer);

  // Mirror directly into built dist/assets so live preview sees newly uploaded media immediately!
  const distAssets = path.join(params.versionDir, 'dist', 'assets');
  if (fs.existsSync(path.join(params.versionDir, 'dist'))) {
    fs.mkdirSync(path.join(distAssets, 'uploads'), { recursive: true });
    fs.writeFileSync(path.join(distAssets, safeName), params.buffer);
    fs.writeFileSync(path.join(distAssets, 'uploads', safeName), params.buffer);
  }

  const meta = buildMeta({
    absPath: destRoot,
    safeName,
    relPath: `assets/${safeName}`,
    url: `/web-studio-builds/${encodeURIComponent(params.projectId)}/${encodeURIComponent(params.version)}/assets/${encodeURIComponent(safeName)}`,
    overrideMime: params.mimeType,
  });

  const manifest = readOrInitManifest(params.versionDir, params.version);
  const key = `upload_${safeName.replace(/[^a-zA-Z0-9_]/g, '_')}`;
  manifest.entries[key] = {
    id: key,
    type: meta.kind === 'image' ? 'brand' : 'data',
    path: meta.path,
    mimeType: meta.mimeType,
    bytes: meta.bytes,
    producedBy: '02-uiux-brand',
    tier: 'free',
    description: `Tệp Sếp Thành tải lên (${meta.kind}): ${meta.name}`,
  };
  writeManifest(params.versionDir, manifest);
  return meta;
}

export function listProjectUploads(versionDir: string, projectId: string, version: string): UploadedAssetMeta[] {
  const uploadsDir = path.join(versionDir, 'assets', 'uploads');
  if (!fs.existsSync(uploadsDir)) return [];
  return fs
    .readdirSync(uploadsDir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) =>
      buildMeta({
        absPath: path.join(uploadsDir, e.name),
        safeName: e.name,
        relPath: `assets/${e.name}`,
        url: `/web-studio-builds/${encodeURIComponent(projectId)}/${encodeURIComponent(version)}/assets/${encodeURIComponent(e.name)}`,
      })
    );
}
