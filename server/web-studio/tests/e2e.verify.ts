import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACES_ROOT = path.resolve(__dirname, '..', '..', '..', 'workspaces', 'web-studio');
const ORIGIN = 'http://127.0.0.1:5173';
const BASE_URL = `${ORIGIN}/api/web-studio`;
const WS_URL = 'ws://127.0.0.1:5173/ws/web-studio';

async function api<T>(p: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${p}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`HTTP ${res.status} on ${p}: ${JSON.stringify(json)}`);
  return json as T;
}

async function main() {
  console.log('=== [E2E] AI Web Studio Acceptance Test (Unified Port 5173 · 7 Agents · 2-Loop QA Cap) ===');

  const rootRes = await fetch(`${ORIGIN}/`);
  assert.equal(rootRes.status, 200, `Expected unified server / HTTP 200, got ${rootRes.status}`);
  const rootHtml = await rootRes.text();
  assert.ok(rootHtml.includes('<html'), 'Root / must serve main web HTML');
  console.log('[PASS] Unified server serves main 3D web HTML at / (port 5173)');

  const health = await api<{ ok: boolean; skillsCount: number; maxQaLoops: number; port: number }>('/health');
  assert.equal(health.ok, true);
  assert.equal(health.port, 5173);
  assert.ok(health.skillsCount >= 60, `Expected >= 60 synced skills, got ${health.skillsCount}`);
  assert.equal(health.maxQaLoops, 2, `Expected MAX_QA_LOOPS=2, got ${health.maxQaLoops}`);
  console.log(`[PASS] Health OK (port ${health.port}) · ${health.skillsCount} skills · MAX_QA_LOOPS=${health.maxQaLoops}`);

  // Verify every department has >= 6 sanitized skills
  const skillsRes = await api<{ ok: boolean; skills: Array<{ department: string; sanitized: boolean }> }>('/skills');
  const deptCounts = new Map<string, number>();
  for (const s of skillsRes.skills) {
    assert.equal(s.sanitized, true);
    deptCounts.set(s.department, (deptCounts.get(s.department) ?? 0) + 1);
  }
  assert.equal(deptCounts.size, 7, 'All 7 departments must have skills');
  for (const [d, count] of deptCounts.entries()) {
    assert.ok(count >= 6, `Department ${d} expected >= 6 skills, got ${count}`);
  }
  console.log(`[PASS] All 7 departments loaded with >= 6 sanitized skills each`);

  // Verify Zalo Secretary bot online & masked token (never exposing raw secret!)
  const zalo = await api<{
    ok: boolean;
    hasToken: boolean;
    maskedToken: string;
    online: boolean;
    botInfo: { display_name: string; account_name: string } | null;
  }>('/zalo/status');
  assert.equal(zalo.ok, true);
  assert.equal(zalo.hasToken, true);
  assert.ok(zalo.maskedToken.includes('****'));
  assert.equal(zalo.online, true);
  assert.equal(zalo.botInfo?.display_name, 'Bot Trợ Lý Của Văn Thành');
  console.log(`[PASS] Zalo Secretary online: ${zalo.botInfo?.display_name} (token masked ${zalo.maskedToken})`);

  // Verify API key save -> persist -> mask -> clear cycle (using imageGen slot, then restoring)
  const testSecret = 'test-key-e2e-9876543210';
  const savedKey = await api<{ ok: boolean; secrets: Record<string, { hasKey: boolean; configured: boolean; masked: string }> }>('/settings/keys', {
    method: 'PUT',
    body: JSON.stringify({ keys: { imageGen: testSecret } }),
  });
  assert.equal(savedKey.secrets.imageGen.configured, true);
  assert.equal(savedKey.secrets.imageGen.hasKey, true);
  assert.ok(!savedKey.secrets.imageGen.masked.includes(testSecret), 'Raw key must NEVER be exposed!');
  const reRead = await api<{ ok: boolean; secrets: Record<string, { hasKey: boolean; configured: boolean; masked: string }> }>('/settings');
  assert.equal(reRead.secrets.imageGen.configured, true);
  await api('/settings/keys', { method: 'PUT', body: JSON.stringify({ keys: { imageGen: '' } }) });
  console.log('[PASS] API Key save -> persist -> mask -> clear OK');

  const settings = await api<{ ok: boolean; secrets: Record<string, { hasKey: boolean; masked: string }> }>('/settings');
  for (const [, v] of Object.entries(settings.secrets)) {
    if (v.hasKey) assert.ok(v.masked.includes('****'));
  }
  const conn = await api<{ ok: boolean }>('/settings/test-connection', {
    method: 'POST',
    body: JSON.stringify({ provider: 'gemini', modelId: 'gemini-3-flash-preview' }),
  });
  assert.equal(conn.ok, true, 'Live Gemini 3 Flash ping must succeed!');
  console.log('[PASS] Settings masking & live Gemini 3 Flash Test Connection OK');

  const seenDepts = new Set<string>();
  const seenGates = new Set<string>();
  const ws = new WebSocket(WS_URL);
  await new Promise<void>((res, rej) => {
    ws.once('open', () => res());
    ws.once('error', rej);
  });
  ws.on('message', (data) => {
    try {
      const m = JSON.parse(String(data)) as { type: string; event?: { department: string; status: string; activeGate: string | null } };
      if (m.type === 'agent_event' && m.event) {
        seenDepts.add(m.event.department);
        if (m.event.status === 'waiting_ceo' && m.event.activeGate) seenGates.add(m.event.activeGate);
      }
    } catch {
      // ignore
    }
  });

  // Create -> GATE_1
  const created = await api<{ project: { id: string; state: string }; artifacts: { prd: { brandName: string } | null } }>('/projects', {
    method: 'POST',
    body: JSON.stringify({
      title: 'TT Cloud Platform',
      prompt: 'Website giới thiệu nền tảng điện toán đám mây & AI doanh nghiệp sang trọng chuẩn công nghệ, có bảng giá tháng/năm, bộ lọc giải pháp và form đăng ký tư vấn.',
      presetTier: 'free',
      runMode: 'step_by_step',
      maxBudgetUsd: 2.0,
    }),
  });
  const id = created.project.id;
  assert.equal(created.project.state, 'GATE_1');
  assert.ok(created.artifacts.prd);
  console.log(`[PASS] Gate 1 reached (${id}, prd.json OK)`);

  // Approve GATE_1 -> GATE_2
  const g1 = await api<{ project: { state: string; versions: Array<{ prototypeUrl: string | null }> } }>(`/projects/${id}/gate`, {
    method: 'POST',
    body: JSON.stringify({ gate: 'GATE_1', decision: 'approve' }),
  });
  assert.equal(g1.project.state, 'GATE_2');
  assert.ok(g1.project.versions[0]?.prototypeUrl);
  console.log('[PASS] Gate 2 reached (Design System + Backend SQL + Prototype)');

  // Approve GATE_2 -> FULL_BUILD -> Playwright Desktop+Mobile QA -> GATE_3
  const g2 = await api<{
    project: { state: string; maxQaLoops: number };
    artifacts: { qaReport: { passed: boolean; desktopOverflow: boolean; mobileOverflow: boolean; consoleErrors: string[]; pageErrors: string[]; screenshots: string[]; interactiveTested: string[] } | null };
  }>(`/projects/${id}/gate`, {
    method: 'POST',
    body: JSON.stringify({ gate: 'GATE_2', decision: 'approve' }),
  });
  assert.equal(g2.project.state, 'GATE_3', `Expected GATE_3, got ${g2.project.state}`);
  assert.equal(g2.project.maxQaLoops, 2);
  assert.ok(g2.artifacts.qaReport?.passed, `QA failed: ${JSON.stringify(g2.artifacts.qaReport)}`);
  assert.equal(g2.artifacts.qaReport.desktopOverflow, false);
  assert.equal(g2.artifacts.qaReport.mobileOverflow, false);
  assert.equal(g2.artifacts.qaReport.consoleErrors.length, 0);
  console.log(`[PASS] Gate 3 reached — Playwright Desktop+Mobile PASS (${g2.artifacts.qaReport.interactiveTested.join(', ')}, 0 errors)`);

  // Surgical Revision v1.0 -> v1.1 (UI color + SEO only — schema.sql & deploy/Dockerfile MUST stay byte-identical!)
  const sqlBefore = fs.readFileSync(path.join(WORKSPACES_ROOT, id, 'v1.0', 'schema.sql'), 'utf8');
  const dockerBefore = fs.readFileSync(path.join(WORKSPACES_ROOT, id, 'v1.0', 'deploy', 'Dockerfile'), 'utf8');

  const rev = await api<{
    project: { activeVersion: string; versions: Array<{ version: string; touchedDepartments: string[]; preservedFiles: string[] }> };
    artifacts: { designSystem: { mood: string } | null; qaReport: { passed: boolean } | null };
  }>(`/projects/${id}/revise`, {
    method: 'POST',
    body: JSON.stringify({ instruction: 'Đổi màu sang theme tối midnight dark và tối ưu lại SEO meta' }),
  });
  assert.equal(rev.project.activeVersion, 'v1.1');
  const v11 = rev.project.versions.find((v) => v.version === 'v1.1')!;
  assert.ok(v11.touchedDepartments.includes('02-uiux-brand'));
  assert.ok(v11.touchedDepartments.includes('03-frontend-web3d'));
  assert.ok(v11.touchedDepartments.includes('07-production-growth'));
  assert.ok(v11.touchedDepartments.includes('06-qa-automation'));
  assert.ok(!v11.touchedDepartments.includes('04-backend-db'), 'Must NOT re-run Backend/DB!');
  assert.ok(!v11.touchedDepartments.includes('05-devops-security'), 'Must NOT re-run DevOps!');
  assert.equal(fs.readFileSync(path.join(WORKSPACES_ROOT, id, 'v1.1', 'schema.sql'), 'utf8'), sqlBefore);
  assert.equal(fs.readFileSync(path.join(WORKSPACES_ROOT, id, 'v1.1', 'deploy', 'Dockerfile'), 'utf8'), dockerBefore);
  assert.equal(rev.artifacts.designSystem?.mood, 'midnight-dark');
  assert.equal(rev.artifacts.qaReport?.passed, true);
  console.log(`[PASS] Surgical Revision v1.0 -> v1.1 OK (touched=[${v11.touchedDepartments.join(', ')}], preserved=${v11.preservedFiles.length} files, mood=midnight-dark)`);

  // Rollback v1.1 -> v1.0
  const rb = await api<{ project: { activeVersion: string } }>(`/projects/${id}/rollback`, {
    method: 'POST',
    body: JSON.stringify({ version: 'v1.0' }),
  });
  assert.equal(rb.project.activeVersion, 'v1.0');
  console.log('[PASS] Rollback v1.1 -> v1.0 OK');

  // Soft Delete (save assets) & Restore
  const del = await api<{ deleted: boolean; permanent: boolean; savedAssets: number }>(`/projects/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ permanent: false, saveAssetsToLibrary: true }),
  });
  assert.equal(del.deleted, true);
  assert.equal(del.permanent, false);
  assert.ok(del.savedAssets >= 2);
  const restored = await api<{ project: { state: string; pendingGate: string | null } }>(`/projects/${id}/restore`, { method: 'POST' });
  assert.equal(restored.project.state, 'GATE_3');
  assert.equal(restored.project.pendingGate, 'GATE_3');
  console.log(`[PASS] Soft Delete (saved ${del.savedAssets} assets) & Restore (pendingGate=GATE_3) OK`);

  // Verify 2 distinct products coexist with zero overwrite
  const second = await api<{ project: { id: string; state: string; versions: Array<{ previewUrl: string | null }> } }>('/projects', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Nike Air E2E Check',
      prompt: 'Website bán giày sneaker Nike Air 3D giao diện sang trọng',
      presetTier: 'free',
      runMode: 'auto_pilot',
      maxBudgetUsd: 1.0,
    }),
  });
  const secondId = second.project.id;
  assert.notEqual(secondId, id);
  const allProjs = await api<{ projects: Array<{ id: string; title: string; versions: Array<{ previewUrl: string | null }> }> }>('/projects?includeTrashed=false');
  const p1 = allProjs.projects.find((p) => p.id === id);
  const p2 = allProjs.projects.find((p) => p.id === secondId);
  assert.ok(p1 && p2, 'Both products must exist simultaneously!');
  const h1 = await fetch(`${ORIGIN}${p1.versions[0]!.previewUrl}`).then((r) => r.text());
  const h2 = await fetch(`${ORIGIN}${p2.versions[0]!.previewUrl}`).then((r) => r.text());
  assert.ok(h1.includes('TT Cloud Platform') && h2.includes('Nike Air E2E Check'), 'Both product HTML builds must be distinct!');
  // Clean up temporary second E2E product so user list stays tidy
  await api(`/projects/${secondId}?permanent=true`, { method: 'DELETE' });
  console.log('[PASS] Multi-product isolation OK (2 separate products, distinct builds, permanent delete OK)');

  ws.close();
  assert.equal(seenDepts.size, 7, `Expected 7 dept WS events, got [${Array.from(seenDepts).join(', ')}]`);
  assert.ok(seenGates.has('GATE_1') && seenGates.has('GATE_2') && seenGates.has('GATE_3'));
  console.log(`[PASS] WebSocket OK: all 7 Web Studio departments & Gates [GATE_1, GATE_2, GATE_3]`);
  console.log(`\n=== ALL AI WEB STUDIO E2E CHECKS PASSED! Demo project ready: ${id} ===`);
}

main().catch((err) => {
  console.error('[E2E FAIL]', err);
  process.exit(1);
});
