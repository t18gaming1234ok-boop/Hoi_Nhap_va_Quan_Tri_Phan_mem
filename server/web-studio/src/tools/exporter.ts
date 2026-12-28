import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

function addFolder(zip: JSZip, dirPath: string, prefix: string): void {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) addFolder(zip, full, rel);
    else zip.file(rel, fs.readFileSync(full));
  }
}

export async function exportVersionAsZip(versionDir: string): Promise<Buffer> {
  const zip = new JSZip();
  addFolder(zip, path.join(versionDir, 'dist'), 'dist');
  addFolder(zip, path.join(versionDir, 'deploy'), 'deploy');
  addFolder(zip, path.join(versionDir, 'qa'), 'qa');
  for (const file of ['prd.json', 'design_system.json', 'api_spec.json', 'schema.sql', 'seo_meta.json', 'security_audit.json', 'asset_manifest.json', 'qa_report.json']) {
    const p = path.join(versionDir, file);
    if (fs.existsSync(p)) zip.file(file, fs.readFileSync(p));
  }
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
