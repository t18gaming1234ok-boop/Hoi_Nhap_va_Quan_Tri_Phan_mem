import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

export interface BundleResult {
  ok: boolean;
  entryHtml: string;
  bundlePath: string;
  bundleBytes: number;
  errors: string[];
}

function copyDirRecursive(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const item of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, item.name);
    const d = path.join(dest, item.name);
    if (item.isDirectory()) copyDirRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

export async function bundleWebWorkspace(params: {
  versionDir: string;
  entryTsPath: string;
  cssPath?: string;
  outDirName: 'dist' | 'prototype';
  title: string;
  description: string;
}): Promise<BundleResult> {
  const { versionDir, entryTsPath, cssPath, outDirName, title, description } = params;
  const outDir = path.join(versionDir, outDirName);
  fs.mkdirSync(outDir, { recursive: true });

  const bundleOut = path.join(outDir, 'bundle.js');
  try {
    await esbuild.build({
      entryPoints: [entryTsPath],
      bundle: true,
      outfile: bundleOut,
      format: 'esm',
      platform: 'browser',
      target: ['es2020'],
      minify: outDirName === 'dist',
      sourcemap: false,
      logLevel: 'silent',
    });

    copyDirRecursive(path.join(versionDir, 'assets'), path.join(outDir, 'assets'));
    if (cssPath && fs.existsSync(cssPath)) {
      fs.copyFileSync(cssPath, path.join(outDir, 'styles.css'));
    }
    for (const jf of ['prd.json', 'design_system.json', 'asset_manifest.json', 'seo_meta.json']) {
      const p = path.join(versionDir, jf);
      if (fs.existsSync(p)) fs.copyFileSync(p, path.join(outDir, jf));
    }

    const safeTitle = title.replace(/[<>&"]/g, '');
    const safeDesc = description.replace(/[<>&"]/g, '');
    const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="${safeDesc}" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2310243d'/%3E%3Cpath d='M8 10h16v4h-6v10h-4V14H8z' fill='%23e8b85c'/%3E%3C/svg%3E" />
  <title>${safeTitle} — TT GROUP AI Web Studio</title>
  ${cssPath ? '<link rel="stylesheet" href="./styles.css" />' : ''}
</head>
<body>
  <div id="app"></div>
  <script type="module" src="./bundle.js"></script>
</body>
</html>
`;
    const entryHtml = path.join(outDir, 'index.html');
    fs.writeFileSync(entryHtml, html, 'utf8');
    return {
      ok: true,
      entryHtml,
      bundlePath: bundleOut,
      bundleBytes: fs.statSync(bundleOut).size,
      errors: [],
    };
  } catch (err: unknown) {
    const errors: string[] = [];
    if (err && typeof err === 'object' && 'errors' in err && Array.isArray((err as { errors: unknown[] }).errors)) {
      for (const e of (err as { errors: Array<{ text?: string; location?: { line?: number; column?: number } }> }).errors) {
        const loc = e.location ? `L${e.location.line ?? 0}:C${e.location.column ?? 0} ` : '';
        errors.push(`${loc}${e.text ?? 'Build error'}`);
      }
    } else {
      errors.push(err instanceof Error ? err.message : String(err));
    }
    return { ok: false, entryHtml: path.join(outDir, 'index.html'), bundlePath: bundleOut, bundleBytes: 0, errors };
  }
}
